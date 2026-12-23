import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { GoogleAuth } from 'google-auth-library';
import { z } from 'zod';
import { snapshotSchema, type Snapshot } from '../src/utils/content';

const tabs = ['Products','ProductImages','AffiliateLinks','Categories','Looks','LookItems','Settings'];
const exportSchema = z.object({
  spreadsheetId: z.string().regex(/^[\w-]{10,}$/),
  readAt: z.string().refine(value => Number.isFinite(Date.parse(value))),
  tabs: z.record(z.string(), z.array(z.array(z.union([z.string(),z.number(),z.boolean(),z.null()])))),
});
export type SheetExport = z.infer<typeof exportSchema>;

async function readLiveSheet(env: NodeJS.ProcessEnv): Promise<SheetExport> {
  if (!env.GOOGLE_SPREADSHEET_ID || !env.GOOGLE_SERVICE_ACCOUNT_JSON) throw new Error('Missing Google Sheets credentials or spreadsheet ID');
  let credentials;
  try { credentials=JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON); } catch { throw new Error('Invalid Google service account JSON'); }
  const auth = new GoogleAuth({credentials,scopes:['https://www.googleapis.com/auth/spreadsheets.readonly']});
  const client = await auth.getClient();
  const spreadsheetId = env.GOOGLE_SPREADSHEET_ID;
  if (!/^[\w-]{10,}$/.test(spreadsheetId)) throw new Error('Invalid spreadsheet ID');
  const query = new URLSearchParams({valueRenderOption:'UNFORMATTED_VALUE',dateTimeRenderOption:'SERIAL_NUMBER'});
  for (const name of tabs) query.append('ranges',`${name}!A:Z`);
  const response = await client.request<{valueRanges:{values:SheetExport['tabs'][string]}[]}>({url:`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${query}`});
  const values = Object.fromEntries(tabs.map((name,index)=>[name,response.data.valueRanges[index]?.values || []]));
  return exportSchema.parse({spreadsheetId,readAt:new Date().toISOString(),tabs:values});
}

export async function normalizeSheetExport(data: SheetExport): Promise<Snapshot> {
  const validated=exportSchema.parse(data);
  const code=await readFile('integrations/google-sheets/apps-script/Code.gs','utf8');
  // The checked-in Apps Script is trusted application code. Cells enter only as data.
  const cms = runInNewContext(`${code}\n;({HEADERS,normalizeContent})`,{
    Utilities:{computeDigest:(_algorithm: string,value: string)=>Array.from(createHash('sha256').update(value).digest()),DigestAlgorithm:{SHA_256:'SHA_256'},Charset:{UTF_8:'UTF_8'}},
  }) as { HEADERS:Record<string,string>; normalizeContent(book:unknown,now:string):unknown };
  const values:Record<string,unknown[][]>={};
  const dateColumns=['PriceUpdatedAt','PublishedAt','UpdatedAt'];
  for(const name of tabs){
    const header=cms.HEADERS[name].split(',');
    const source=validated.tabs[name];
    if(!source || header.some((column,index)=>source[0]?.[index]!==column)) throw new Error(`Invalid or missing sheet tab ${name}`);
    values[name]=[header,...source.slice(1).map(row=>header.map((column,index)=>{
      const value=row[index]??'';
      if(dateColumns.includes(column)&& typeof value==='number') return new Date((value-25569)*86400000).toISOString();
      return value;
    }))];
  }
  const book={getSheetByName:(name:string)=>({getDataRange:()=>({getValues:()=>values[name]})})};
  return snapshotSchema.parse(cms.normalizeContent(book,validated.readAt));
}

export async function loadLocalSheet(env:NodeJS.ProcessEnv) {
  // A connector export is an explicit local-only adapter for users without service account credentials.
  // The exported sheet must have been read from Google Sheets, with the exact tab headers and values.
  const data=env.GOOGLE_SERVICE_ACCOUNT_JSON
    ? await readLiveSheet(env)
    : exportSchema.parse(JSON.parse(await readFile(env.GOOGLE_SHEET_EXPORT_FILE||'.cache/live-sheet-export.json','utf8')));
  if(env.GOOGLE_SPREADSHEET_ID && data.spreadsheetId!==env.GOOGLE_SPREADSHEET_ID) throw new Error('Local export spreadsheet ID mismatch');
  return {snapshot:await normalizeSheetExport(data),spreadsheetId:data.spreadsheetId,readAt:data.readAt};
}
