import { z } from 'zod';
export function affiliateValid(url: string, platform: string) {
  try {
    const u = new URL(url);
    const domains = platform === 'shopee' ? ['shopee.vn','shope.ee'] : platform === 'tiktok' ? ['tiktok.com'] : [];
    return u.protocol === 'https:' && !u.username && !u.password && !u.port && domains.some(d => u.hostname === d || u.hostname.endsWith('.'+d));
  } catch { return false; }
}
const link = z.object({platform:z.enum(['shopee','tiktok']),url:z.string(),label:z.string().optional()}).refine(x=>affiliateValid(x.url,x.platform));
const nonempty = z.string().trim().min(1);
const video = z.string().refine(url=>affiliateValid(url,'tiktok')).nullable();
const base = z.object({id:nonempty,code:nonempty,name:nonempty,stylingNote:z.string(),description:z.string(),images:z.array(nonempty),pinned:z.boolean(),publishedAt:z.string(),tags:z.array(z.string())});
export const productSchema = base.extend({categoryId:z.string(),referencePrice:z.number().int().nonnegative().nullable(),priceUpdatedAt:z.string().nullable(),affiliateLinks:z.array(link),primaryMarketplace:z.enum(['shopee','tiktok']),tiktokVideoUrl:video});
export const lookSchema = base.extend({productIds:z.array(z.string()).min(1),tiktokVideoUrl:video});
export const snapshotSchema = z.object({schemaVersion:z.literal(1),contentVersion:z.string(),publishedAt:z.string(),demo:z.boolean().default(false),settings:z.record(z.string(),z.union([z.string(),z.number(),z.boolean()])),categories:z.array(z.object({id:z.string(),name:z.string()})),products:z.array(productSchema),looks:z.array(lookSchema)}).superRefine((s,c)=>{
  const codes=new Set<string>(), ids=new Set<string>();
  for(const x of [...s.products,...s.looks]) {
    if(codes.has(x.code.toUpperCase()) || ids.has(x.id)) c.addIssue({code:'custom',message:'Trùng mã hoặc ID: '+x.code});
    codes.add(x.code.toUpperCase()); ids.add(x.id);
  }
  for(const p of s.products) {
    if(!s.categories.some(x=>x.id===p.categoryId)) c.addIssue({code:'custom',message:'Danh mục không hợp lệ: '+p.code});
  }
  for(const l of s.looks) if(l.productIds.some(id=>!s.products.some(p=>p.id===id))) c.addIssue({code:'custom',message:'Sản phẩm không tồn tại: '+l.code});
});
export type Snapshot=z.infer<typeof snapshotSchema>;
export type Product=z.infer<typeof productSchema>;
export type Look=z.infer<typeof lookSchema>;
export type Item=Product|Look;
export {normalize,searchText,price,primary} from './catalog';
