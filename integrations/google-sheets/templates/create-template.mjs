import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { Workbook, SpreadsheetFile, FileBlob } from '@oai/artifact-tool';
const root = new URL('../apps-script/Code.gs',import.meta.url);
const code = await readFile(root,'utf8');
const {HEADERS,DEFAULT_SETTINGS,DEFAULT_CATEGORIES,GUIDE}=runInNewContext(code+'\n;({HEADERS,DEFAULT_SETTINGS,DEFAULT_CATEGORIES,GUIDE})');
const wb=Workbook.create();
const values={Categories:DEFAULT_CATEGORIES,Settings:Object.entries(DEFAULT_SETTINGS).map(([k,v])=>[k,v,'']),Guide:GUIDE.map(v=>[v]),PublishControl:[[false,false,'','','','Idle','','',false]]};
for(const [name,columns] of Object.entries(HEADERS)){
  const sheet=wb.worksheets.add(name);
  const headers=columns.split(',');
  const header=sheet.getRangeByIndexes(0,0,1,headers.length);
  header.values=[headers]; header.format.fill='#987564'; header.format.font.color='#FFFFFF'; header.format.font.bold=true; header.format.rowHeight=28;
  sheet.freezePanes.freezeRows(1);
  sheet.getRangeByIndexes(0,0,Math.max(2,(values[name]?.length||0)+1),headers.length).format.columnWidth=22;
  for(const [index,row] of (values[name]||[]).entries()) sheet.getRangeByIndexes(index+1,0,1,row.length).values=[row];
  if(name==='Guide') sheet.getRange('A1:A9').format.columnWidth=120;
  if(name==='Settings'){sheet.getRange('A1:A20').format.columnWidth=32;sheet.getRange('B1:B20').format.columnWidth=65;sheet.getRange('B1:B20').format.wrapText=true;}
  for(const [key,items] of Object.entries({Status:['Draft','Ready','Published','Archived'],PrimaryMarketplace:['shopee','tiktok'],Platform:['shopee','tiktok']})) {
    const col=headers.indexOf(key); if(col>=0) sheet.getRangeByIndexes(1,col,99,1).dataValidation={rule:{type:'list',values:items}};
  }
}
const output=new URL('cms-template.xlsx',import.meta.url).pathname;
await (await SpreadsheetFile.exportXlsx(wb)).save(output);
const reloaded=await SpreadsheetFile.importXlsx(await FileBlob.load(output));
for(const [name,columns] of Object.entries(HEADERS)){
  const headers=columns.split(',');
  const read=reloaded.worksheets.getItem(name).getRangeByIndexes(0,0,1,headers.length).values[0];
  if(JSON.stringify(read)!==JSON.stringify(headers)) throw Error('Header mismatch '+name);
}
console.log('Verified all '+Object.keys(HEADERS).length+' worksheet headers');
