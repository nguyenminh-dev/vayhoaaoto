import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
test('actual sheet content renders without errors',async({page})=>{
 const snapshot=JSON.parse(await readFile('src/data/generated/snapshot.json','utf8'));
 const errors:string[]=[];
 page.on('pageerror',error=>errors.push(error.message));
 const response=await page.goto('/');
 expect(response?.status()).toBe(200);
 await expect(page.getByRole('heading',{level:1})).toHaveText(snapshot.settings.brand_display_name);
 for(const category of snapshot.categories) await expect(page.getByRole('button',{name:category.name,exact:true})).toBeVisible();
 if(!snapshot.products.length&&!snapshot.looks.length){await expect(page.locator('#empty')).toBeVisible();await expect(page.locator('.card')).toHaveCount(0);}
 await expect(page.getByText('Dữ liệu minh họa',{exact:false})).toHaveCount(0);
 for(const width of [320,375,390,430,768,1440]){
  await page.setViewportSize({width,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 }
 expect(errors).toEqual([]);
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:'docs/screenshots/local-mobile.png',fullPage:true});
 await page.setViewportSize({width:1440,height:900});
 await page.screenshot({path:'docs/screenshots/local-desktop.png',fullPage:true});
});
