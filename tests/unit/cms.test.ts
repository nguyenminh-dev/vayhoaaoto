import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { snapshotSchema } from '../../src/utils/content';

const source = readFileSync('integrations/google-sheets/apps-script/Code.gs','utf8');
const context = {
  MimeType:{PLAIN_TEXT:"text/plain"},
  Utilities: { computeDigest: (_algorithm: string, value: string | Uint8Array) => Array.from(createHash('sha256').update(value).digest()), DigestAlgorithm:{SHA_256:'SHA_256'},Charset:{UTF_8:'UTF_8'} }
};
const cms = runInNewContext(source+'\n;({ HEADERS, normalizeContent, validateContent, contentDigest, createPublishedSnapshot })',context);
const date = '2026-12-23T00:00:00.000Z';
function fixture() {
  const rows:Record<string,unknown[][]>={
    Categories:[['dress','Váy hoa',1,true]],
    Products:[['p1','V001','Váy hoa','','','dress','drive-file-1',189000,date,'https://shopee.vn/fixture','','shopee','','hoa',true,true,'Ready',date,0,'',''],['p2','V002','Draft','','','dress','',0,'','','','shopee','','',false,true,'Draft','','','','']],
    Looks:[], ProductImages:[], AffiliateLinks:[], LookItems:[], Settings:[]
  };
  const book={ getSheetByName:(name:string)=>({getDataRange:()=>({getValues:()=>[cms.HEADERS[name].split(','),...(rows[name]||[])]})}) };
  return {rows,book};
}
describe('Google Sheets CMS normalization',()=>{
  it('maps ready products, excludes draft and matches frontend schema',()=>{
    const snapshot=cms.normalizeContent(fixture().book,date);
    expect(snapshot.products).toHaveLength(1);
    expect(snapshot.products[0].code).toBe('V001');
    expect(snapshotSchema.safeParse(snapshot).success).toBe(true);
    expect(cms.normalizeContent(fixture().book,'2026-12-24T00:00:00Z').contentVersion).toBe(snapshot.contentVersion);
  });
  it('rejects duplicate codes even in draft',()=>{
    const data=fixture(); data.rows.Products[1][1]='v001';
    expect(()=>cms.normalizeContent(data.book,date)).toThrow('Trùng mã');
  });
  it('rejects spoofed marketplace and accepts missing optional media and link',()=>{
    const data=fixture(); data.rows.Products[0][9]='https://shopee.vn.evil.example/fixture';
    expect(()=>cms.normalizeContent(data.book,date)).toThrow('Link không hợp lệ');
    data.rows.Products[0][9]='https://shopee.vn/fixture';
    data.rows.Products[0][6]='';
    data.rows.Products[0][9]='';
    const snapshot=cms.normalizeContent(data.book,date);
    expect(snapshot.products[0].images).toEqual([]);
    expect(snapshot.products[0].affiliateLinks).toEqual([]);
    expect(snapshotSchema.safeParse(snapshot).success).toBe(true);
  });
  it('writes immutable snapshot and an approved pointer with exact digest',()=>{
    const snapshot=cms.normalizeContent(fixture().book,date);
    const files:Record<string,{id:string,content:string}>={};
    function asFile(name:string){const stored=files[name];return {getId:()=>stored.id,getBlob:()=>({getBytes:()=>Buffer.from(stored.content)}),setContent:(value:string)=>{stored.content=value;}};}
    const folder={getFilesByName:(name:string)=>{let available=Boolean(files[name]);return {hasNext:()=>available,next:()=>{available=false;return asFile(name);}};},createFile:(name:string,content:string)=>{files[name]={id:name,content};return asFile(name);}};
    cms.createPublishedSnapshot(folder,snapshot);
    const pointer=JSON.parse(files['approved.json'].content);
    expect(pointer.contentVersion).toBe(snapshot.contentVersion);
    expect(pointer.digest).toBe(createHash('sha256').update(files[pointer.snapshotFileId].content).digest('hex'));
    const original=files[pointer.snapshotFileId].content;
    cms.createPublishedSnapshot(folder,{...snapshot,publishedAt:'2026-12-24T00:00:00Z'});
    expect(files[pointer.snapshotFileId].content).toBe(original);
  });
  it('excludes inactive published product',()=>{
    const data=fixture(); data.rows.Products[0][15]=false; data.rows.Products[0][16]='Published';
    expect(cms.normalizeContent(data.book,date).products).toHaveLength(0);
  });
});
