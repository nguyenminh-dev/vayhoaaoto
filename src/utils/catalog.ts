import type {Item,Product} from './content';
export function normalize(s:string){return s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d').trim();}
export function searchText(i:Item){return normalize([i.code,i.name,...i.tags].join(' '));}
export function price(p:Item,days:number){if(!('referencePrice' in p)||p.referencePrice===null||!p.priceUpdatedAt||!Number.isFinite(Date.parse(p.priceUpdatedAt))||Date.now()-Date.parse(p.priceUpdatedAt)>days*86400000)return '';return p.referencePrice.toLocaleString('vi-VN')+'đ';}
export function primary(p:Product){return p.affiliateLinks.find(l=>l.platform===p.primaryMarketplace)||p.affiliateLinks[0];}
