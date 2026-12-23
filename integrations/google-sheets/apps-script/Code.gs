const HEADERS = {
  Products: 'ProductId,Code,Name,StylingNote,Description,CategoryId,CoverImage,ReferencePrice,PriceUpdatedAt,ShopeeAffiliateUrl,TikTokAffiliateUrl,PrimaryMarketplace,TikTokVideoUrl,Tags,Pinned,Active,Status,PublishedAt,SortOrder,UpdatedAt,ValidationMessage',
  ProductImages: 'ProductId,ImageSource,AltText,SortOrder,Active',
  AffiliateLinks: 'LinkId,ProductId,Platform,Url,Label,IsPrimary,Active',
  Categories: 'CategoryId,Name,SortOrder,Active',
  Looks: 'LookId,Code,Title,StylingNote,Description,CoverImage,TikTokVideoUrl,Pinned,Active,Status,PublishedAt,SortOrder',
  LookItems: 'LookId,ProductId,SortOrder,Active',
  Settings: 'Key,Value,Description',
  PublishControl: 'PublishRequested,AutoPublish,LastRequestedAt,LastValidatedAt,LastPublishedAt,LastDeploymentStatus,LastError,PublishedVersion,PendingChanges',
  PublishLogs: 'PublishId,RequestedAt,CompletedAt,ContentVersion,ProductCount,LookCount,ValidationStatus,BuildStatus,DeploymentStatus,ErrorMessage',
  Guide: 'Hướng dẫn'
};
const DEFAULT_SETTINGS = {
  brand_name: 'Váy Hoa Áo Tơ Studio', brand_display_name: 'Váy Hoa Áo Tơ', tagline: 'Mặc đẹp theo cách của nàng ♡', avatar_image: '',
  tiktok_url: 'https://www.tiktok.com/@vayhoaaoto.studio?lang=vi-VN', instagram_url: '', facebook_url: '',
  featured_type: 'product', featured_code: '', featured_badge_enabled: false, featured_in_feed: true, initial_page_size: 12,
  price_max_age_days: 30, auto_publish_enabled: false, site_url: '', affiliate_disclosure: 'Website có chứa liên kết tiếp thị liên kết. Chúng tôi có thể nhận hoa hồng khi bạn mua hàng qua các liên kết này.',
  footer_message: 'Một chút dịu dàng dành riêng cho nàng ♡'
};
const DEFAULT_CATEGORIES = [['dress','Váy hoa',1,true],['white','Váy trắng',2,true],['top','Áo kiểu',3,true],['skirt','Chân váy',4,true],['set','Set đồ',5,true],['accessory','Phụ kiện',6,true]];
const GUIDE = ['Thêm sản phẩm trong Products, điền mã, tên, danh mục, ảnh Drive, link affiliate.', 'Ảnh Drive: tải ảnh vào thư mục ảnh đã cấp quyền đọc cho service account. Dán link file hoặc mã file vào CoverImage.', 'Thêm ảnh khác trong ProductImages, thêm link khác trong AffiliateLinks.', 'Chọn Active và Ready khi muốn đăng. Draft để lưu nháp; bỏ Active hoặc chọn Archived để ẩn.', 'Chọn Pinned để ghim. Trong Settings, nhập featured_code và featured_type để chọn outfit.', 'Giá tham khảo nhập số nguyên VND và ngày cập nhật. Giá hết hạn sẽ tự ẩn.', 'Trong PublishControl chọn PublishRequested để duyệt nội dung. Xem LastError và PublishLogs khi gặp lỗi.', 'Approved nghĩa là đã lưu snapshot. Chủ shop chạy deploy trên Cloudflare Pages. Published chỉ sau khi kiểm tra phiên bản website.'];
function initializeSpreadsheet() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', book.getId());
  for (const [name, columns] of Object.entries(HEADERS)) {
    const sheet = book.getSheetByName(name) || book.insertSheet(name);
    const headers = columns.split(',');
    if (sheet.getLastRow() && sheet.getRange(1, 1, 1, headers.length).getValues()[0].join(',') !== columns) throw Error('Sai cấu trúc tab ' + name);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setBackground('#987564').setFontColor('#ffffff').setFontWeight('bold').setWrap(true);
    sheet.setFrozenRows(1);
    for (const column of ['Active','Pinned','IsPrimary','PublishRequested','AutoPublish']) {
      const index = headers.indexOf(column);
      if (index >= 0) sheet.getRange(2,index+1,sheet.getMaxRows()-1).setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().setAllowInvalid(false).build());
    }
    for (const [column, values] of Object.entries({Status:['Draft','Ready','Published','Archived'],PrimaryMarketplace:['shopee','tiktok'],Platform:['shopee','tiktok']})) {
      const index = headers.indexOf(column);
      if (index >= 0) sheet.getRange(2,index+1,sheet.getMaxRows()-1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(values,true).setAllowInvalid(false).build());
    }
    for (const column of ['ProductId','LookId','LinkId','UpdatedAt','ValidationMessage','PublishedAt']) {
      const index = headers.indexOf(column);
      if (index >= 0 && (column.endsWith('At') || column==='ValidationMessage' || index===0 && ['Products','Looks','AffiliateLinks'].includes(name))) {
        const description = 'Hệ thống: '+column;
        if (!sheet.getProtections(SpreadsheetApp.ProtectionType.RANGE).some(p=>p.getDescription()===description)) sheet.getRange(2,index+1,sheet.getMaxRows()-1).protect().setDescription(description).setWarningOnly(true);
      }
    }
    for (const column of ['ReferencePrice','SortOrder']) {
      const index = headers.indexOf(column);
      if (index >= 0) sheet.getRange(2,index+1,sheet.getMaxRows()-1).setNumberFormat('0');
    }
    if (!['Settings','Guide','PublishControl'].includes(name) && !sheet.getFilter()) sheet.getRange(1,1,sheet.getMaxRows(),headers.length).createFilter();
    if (name === 'Products') {
      const categoryRange = (book.getSheetByName('Categories') || book.insertSheet('Categories')).getRange('A2:A');
      sheet.getRange('F2:F').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(categoryRange,true).setAllowInvalid(false).build());
    }
  }
  const seeds = {Categories:DEFAULT_CATEGORIES, Settings:Object.entries(DEFAULT_SETTINGS).map(([k,v])=>[k,v,'']), Guide:GUIDE.map(v=>[v]), PublishControl:[[false,false,'','','','Idle','','',false]]};
  for (const [name,values] of Object.entries(seeds)) {
    const sheet = book.getSheetByName(name);
    if (sheet.getLastRow()===1) sheet.getRange(2,1,values.length,values[0].length).setValues(values);
  }
}
function rows(book,name) {
  const [headers,...data] = book.getSheetByName(name).getDataRange().getValues();
  return data.map((row,index)=>({...Object.fromEntries(headers.map((key,i)=>[key,row[i]])),_row:index+2})).filter(row=>Object.entries(row).some(([key,value])=>key!=='_row'&&value!==''&&value!==false&&value!==undefined&&value!==null));
}
function text(value) { return String(value ?? '').trim(); }
function dateValue(value) {
  if (!value) return null;
  const valueDate = new Date(value);
  if (!Number.isFinite(valueDate.getTime())) throw Error('Ngày không hợp lệ');
  return valueDate.toISOString();
}
function validUrl(value,platform) {
  const pattern = platform==='shopee' ? /^https:\/\/([a-z0-9-]+\.)*(shopee\.vn|shope\.ee)(?:\/|\?|$)/i : /^https:\/\/([a-z0-9-]+\.)*tiktok\.com(?:\/|\?|$)/i;
  return ['shopee','tiktok'].includes(platform)&&pattern.test(value)&&!/[\s\\]/.test(value);
}
function validImage(value) { return /^[\w-]{10,}$/.test(value) || /^https:\/\/[a-z0-9.-]+(?:\/|\?)[^\s\\]+$/i.test(value); }
function fail(message,item) { throw Error((item?item+': ':'')+message); }
function normalizeContent(book, now = new Date().toISOString()) {
  const active = row=>row.Active===true;
  const ready = row=>active(row)&&['Ready','Published'].includes(row.Status);
  const sorted = (a,b)=>Number(a.SortOrder||0)-Number(b.SortOrder||0);
  const productRows = rows(book,'Products');
  const lookRows = rows(book,'Looks');
  const linkRows = rows(book,'AffiliateLinks');
  const codes = new Set(), ids = new Set();
  for (const [list,idColumn] of [[productRows,'ProductId'],[lookRows,'LookId'],[linkRows,'LinkId']]) {
    for (const row of list) {
      const id = text(row[idColumn]); const code = text(row.Code).toUpperCase();
      if (id && ids.has(id)) fail('Trùng ID',code||id);
      if (code && codes.has(code)) fail('Trùng mã',code);
      if (id) ids.add(id); if (code) codes.add(code);
    }
  }
  const categories = rows(book,'Categories').filter(active).sort(sorted).map(r=>({id:text(r.CategoryId),name:text(r.Name)}));
  const images = rows(book,'ProductImages').filter(active).sort(sorted);
  const links = linkRows.filter(active);
  const items = rows(book,'LookItems').filter(active).sort(sorted);
  const base = (r,id,name)=>({id:text(id),code:text(r.Code),name:text(name),stylingNote:text(r.StylingNote),description:text(r.Description),images:[text(r.CoverImage)].filter(Boolean),pinned:r.Pinned===true,publishedAt:dateValue(r.PublishedAt)||now,tags:text(r.Tags).split(',').map(s=>s.trim()).filter(Boolean),tiktokVideoUrl:text(r.TikTokVideoUrl)||null});
  const products = productRows.filter(ready).sort(sorted).map(r=>{
    const extra = links.filter(l=>l.ProductId===r.ProductId);
    const affiliateLinks = [[r.ShopeeAffiliateUrl,'shopee'],[r.TikTokAffiliateUrl,'tiktok']].filter(([url])=>text(url)).map(([url,platform])=>({url:text(url),platform}));
    affiliateLinks.push(...extra.map(l=>({url:text(l.Url),platform:text(l.Platform).toLowerCase(),label:text(l.Label)})));
    const primary = extra.filter(l=>l.IsPrimary===true);
    if (primary.length>1 || primary.length&&r.PrimaryMarketplace&&text(r.PrimaryMarketplace).toLowerCase()!==text(primary[0].Platform).toLowerCase()) fail('Link chính bị trùng hoặc xung đột',r.Code);
    if (primary.length) affiliateLinks.sort((a,b)=>Number(b.url===primary[0].Url)-Number(a.url===primary[0].Url));
    const primaryMarketplace = text(r.PrimaryMarketplace||primary[0]?.Platform||affiliateLinks[0]?.platform||'tiktok').toLowerCase();
    return {...base(r,r.ProductId,r.Name),categoryId:text(r.CategoryId),referencePrice:r.ReferencePrice===''?null:Number(r.ReferencePrice),priceUpdatedAt:dateValue(r.PriceUpdatedAt),primaryMarketplace,affiliateLinks,images:[text(r.CoverImage),...images.filter(i=>i.ProductId===r.ProductId).map(i=>text(i.ImageSource))].filter(Boolean)};
  });
  const looks = lookRows.filter(ready).sort(sorted).map(r=>({...base(r,r.LookId,r.Title),productIds:items.filter(i=>i.LookId===r.LookId).map(i=>text(i.ProductId))}));
  for (const row of [...images,...links,...items]) if (!productRows.some(p=>p.ProductId===row.ProductId)) fail('ID sản phẩm không tồn tại',row.ProductId);
  for (const row of items) if (!lookRows.some(l=>l.LookId===row.LookId)) fail('ID set đồ không tồn tại',row.LookId);
  const settings = {...DEFAULT_SETTINGS};
  for (const row of rows(book,'Settings')) if (Object.prototype.hasOwnProperty.call(DEFAULT_SETTINGS,row.Key)) settings[row.Key]=row.Value;
  delete settings.auto_publish_enabled;
  const snapshot = {schemaVersion:1,contentVersion:'',publishedAt:now,demo:false,settings,categories,products,looks};
  validateContent(snapshot);
  snapshot.contentVersion = contentDigest(snapshot);
  return snapshot;
}
function canonical(value) {
  if (Array.isArray(value)) return '['+value.map(canonical).join(',')+']';
  if (value && typeof value==='object') return '{'+Object.keys(value).sort().map(key=>JSON.stringify(key)+':'+canonical(value[key])).join(',')+'}';
  return JSON.stringify(value);
}
function contentDigest(snapshot) {
  const {contentVersion,publishedAt,...content}=snapshot;
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,canonical(content),Utilities.Charset.UTF_8);
  return bytes.map(byte=>('0'+(byte&255).toString(16)).slice(-2)).join('');
}
function validateContent(snapshot) {
  const codes=new Set(), ids=new Set(), categories=new Set();
  for (const c of snapshot.categories) {
    if (!c.id||!c.name||categories.has(c.id)) fail('Danh mục thiếu dữ liệu hoặc trùng',c.id);
    categories.add(c.id);
  }
  for (const item of [...snapshot.products,...snapshot.looks]) {
    if (!item.id||!item.code||!item.name||!item.images.every(validImage)||codes.has(item.code.toUpperCase())||ids.has(item.id)) fail('Thiếu dữ liệu, ảnh không hợp lệ hoặc trùng mã',item.code);
    if (item.tiktokVideoUrl&&!validUrl(item.tiktokVideoUrl,'tiktok')) fail('Video TikTok không hợp lệ',item.code);
    codes.add(item.code.toUpperCase()); ids.add(item.id);
  }
  for (const p of snapshot.products) {
    if (!categories.has(p.categoryId)) fail('Thiếu danh mục',p.code);
    if (p.affiliateLinks.length&&!p.affiliateLinks.some(l=>l.platform===p.primaryMarketplace)) fail('Không có link trên sàn chính',p.code);
    for (const link of p.affiliateLinks) if (!validUrl(link.url,link.platform)) fail('Link không hợp lệ',p.code);
    if (p.referencePrice!==null&&(!Number.isSafeInteger(p.referencePrice)||p.referencePrice<0)) fail('Giá không hợp lệ',p.code);
  }
  for (const l of snapshot.looks) if (!l.productIds.length||new Set(l.productIds).size!==l.productIds.length||l.productIds.some(id=>!snapshot.products.some(p=>p.id===id))) fail('Set đồ thiếu hoặc trùng sản phẩm',l.code);
  const s = snapshot.settings;
  if (s.featured_code && !((s.featured_type==='product'?snapshot.products:s.featured_type==='look'?snapshot.looks:[]).some(i=>i.code===s.featured_code))) fail('Outfit nổi bật không tồn tại');
  for (const key of ['initial_page_size','price_max_age_days']) if (!Number.isSafeInteger(s[key])||s[key]<1) fail('Setting không hợp lệ',key);
  if (s.avatar_image&&!validImage(s.avatar_image)) fail('Ảnh đại diện không hợp lệ');
  if (s.tiktok_url&&!validUrl(s.tiktok_url,'tiktok')) fail('Link TikTok không hợp lệ');
  for (const [key,domain] of [['instagram_url','instagram.com'],['facebook_url','facebook.com']]) {
    if (s[key] && !(new RegExp('^https://([a-z0-9-]+\\.)*'+domain.replace('.','\\.')+'(?:/|\\?|$)','i')).test(s[key])) fail('Link mạng xã hội không hợp lệ',key);
  }
}
function assignSystemValues(book) {
  const date=new Date();
  for (const [name,idColumn] of [['Products','ProductId'],['Looks','LookId'],['AffiliateLinks','LinkId']]) {
    const sheet=book.getSheetByName(name), headers=HEADERS[name].split(',');
    for (const row of rows(book,name)) {
      if (!row[idColumn]) sheet.getRange(row._row,1).setValue(Utilities.getUuid());
      if (['Products','Looks'].includes(name)&&row.Active===true&&['Ready','Published'].includes(row.Status)&&!row.PublishedAt) sheet.getRange(row._row,headers.indexOf('PublishedAt')+1).setValue(date);
    }
  }
}
function createPublishedSnapshot(folder,snapshot) {
  const versionFiles=folder.getFilesByName(snapshot.contentVersion+'.json');
  const existing=versionFiles.hasNext()?versionFiles.next():null;
  if (versionFiles.hasNext()) fail('Trùng file snapshot');
  const versioned=existing||folder.createFile(snapshot.contentVersion+'.json',JSON.stringify(snapshot),MimeType.PLAIN_TEXT);
  const bytes=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,versioned.getBlob().getBytes());
  const digest=bytes.map(byte=>('0'+(byte&255).toString(16)).slice(-2)).join('');
  const json=JSON.stringify({schemaVersion:1,contentVersion:snapshot.contentVersion,snapshotFileId:versioned.getId(),digest});
  const files=folder.getFilesByName('approved.json');
  if (files.hasNext()) {
    const file=files.next();
    if (files.hasNext()) fail('Có nhiều approved.json');
    file.setContent(json);
  } else folder.createFile('approved.json',json,MimeType.PLAIN_TEXT);
}
function writePublishLog(book,snapshot,status,error) {
  book.getSheetByName('PublishLogs').appendRow([Utilities.getUuid(),new Date(),new Date(),snapshot?.contentVersion||'',snapshot?.products.length||0,snapshot?.looks.length||0,snapshot?'Valid':'Failed','',status,error||'']);
}
function checkDeploymentStatus(book,props) {
  const control=book.getSheetByName('PublishControl');
  if (control.getRange('F2').getValue()!=='Approved') return;
  const site=props.getProperty('PUBLIC_SITE_URL');
  if (!site) return;
  const response=UrlFetchApp.fetch(site.replace(/\/$/,'')+'/content-version.json?verify='+Date.now(),{muteHttpExceptions:true});
  if (response.getResponseCode()!==200) return;
  const report=JSON.parse(response.getContentText());
  const version=report.contentVersion;
  if (report.mode!=='production'||version!==control.getRange('H2').getValue()) return;
  let current;
  try { current=normalizeContent(book); } catch (_) { /* New edits may be invalid; deployed version is still verified. */ }
  if (current?.contentVersion===version) for (const name of ['Products','Looks']) {
    const sheet=book.getSheetByName(name), column=HEADERS[name].split(',').indexOf('Status')+1;
    for (const row of rows(book,name)) if (row.Active===true&&row.Status==='Ready') sheet.getRange(row._row,column).setValue('Published');
  }
  control.getRange('E2').setValue(new Date());
  control.getRange('F2').setValue('Published');
  control.getRange('I2').setValue(current?.contentVersion!==version);
  const logs=book.getSheetByName('PublishLogs');
  const logRows=rows(book,'PublishLogs').filter(row=>row.ContentVersion===version);
  if (logRows.length) {
    const row=logRows[logRows.length-1]._row;
    logs.getRange(row,3).setValue(new Date());
    logs.getRange(row,8,1,2).setValues([['Verified','Published']]);
  }
}
function processPublishRequests() {
  const lock=LockService.getScriptLock(); if (!lock.tryLock(1000)) return;
  try {
    const props=PropertiesService.getScriptProperties(), book=SpreadsheetApp.openById(props.getProperty('SPREADSHEET_ID'));
    const control=book.getSheetByName('PublishControl');
    try { checkDeploymentStatus(book,props); } catch (_) { control.getRange('G2').setValue('Chưa xác minh được phiên bản website'); }
    if (control.getRange('A2').getValue()!==true && !processAutoPublish(book)) return;
    control.getRange('C2').setValue(new Date());
    let snapshot;
    try {
      assignSystemValues(book);
      book.getSheetByName('Products').getRange('U2:U').clearContent();
      snapshot=normalizeContent(book);
      control.getRange('D2').setValue(new Date());
      const folder=DriveApp.getFolderById(props.getProperty('GOOGLE_SNAPSHOT_FOLDER_ID'));
      createPublishedSnapshot(folder,snapshot);
      const status='Approved';
      control.getRange('F2:I2').setValues([[status,'',snapshot.contentVersion,false]]);
      writePublishLog(book,snapshot,status,'');
    } catch (e) {
      const message=String(e.message).replace(/https?:\/\/\S+/g,'[URL]').slice(0,200);
      for (const row of rows(book,'Products')) if (row.Code && message.startsWith(String(row.Code)+':')) book.getSheetByName('Products').getRange(row._row,21).setValue(message);
      control.getRange('F2:G2').setValues([['Failed',message]]);
      writePublishLog(book,snapshot,'Failed',message);
    }
    control.getRange('A2').setValue(false);
  } finally { lock.releaseLock(); }
}
function processAutoPublish(book) {
  const control=book.getSheetByName('PublishControl');
  const enabled=rows(book,'Settings').some(row=>row.Key==='auto_publish_enabled'&&row.Value===true);
  if (!enabled||control.getRange('B2').getValue()!==true||control.getRange('I2').getValue()!==true) return false;
  const lastEdit=Number(PropertiesService.getScriptProperties().getProperty('LAST_EDIT_AT')||0);
  if (!lastEdit||Date.now()-lastEdit<5*60*1000) return false;
  return ['Products','Looks'].some(name=>rows(book,name).some(row=>row.Status==='Ready'&&row.Active===true));
}
function onEdit(event) {
  const name=event.range.getSheet().getName();
  if (!['Products','ProductImages','AffiliateLinks','Categories','Looks','LookItems','Settings'].includes(name)) return;
  PropertiesService.getScriptProperties().setProperty('LAST_EDIT_AT',String(Date.now()));
  event.source.getSheetByName('PublishControl').getRange('I2').setValue(true);
  if (event.range.getRow()<2) return;
  const idColumn={Products:'ProductId',Looks:'LookId',AffiliateLinks:'LinkId'}[name];
  if (idColumn) {
    const sheet=event.range.getSheet();
    for (const row of rows(event.source,name)) if (row._row>=event.range.getRow()&&row._row<event.range.getRow()+event.range.getNumRows()&&!row[idColumn]) sheet.getRange(row._row,1).setValue(Utilities.getUuid());
  }
  if (name!=='Products') return;
  const sheet=event.range.getSheet();
  sheet.getRange(event.range.getRow(),20,event.range.getNumRows(),1).setValue(new Date());
}
function installTrigger() {
  if (!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='processPublishRequests')) ScriptApp.newTrigger('processPublishRequests').timeBased().everyMinutes(5).create();
}
