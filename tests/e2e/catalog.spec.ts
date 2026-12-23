import {test,expect} from '@playwright/test';
test('browse catalog, filters and detail',async({page})=>{
 await page.goto('/');
 await expect(page.locator('.card:visible')).toHaveCount(12);
 await page.getByRole('button',{name:'Xem thêm'}).click();
 await expect(page.locator('.card:visible')).toHaveCount(15);
 await page.getByRole('textbox',{name:'Tìm sản phẩm'}).fill('vay hoa nang tho');
 await expect(page.locator('.card:visible')).toHaveCount(1);
 await page.getByRole('button',{name:'Xem Váy hoa nàng thơ'}).click();
 await expect(page.getByRole('dialog')).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await page.getByRole('button',{name:'Xóa tìm kiếm'}).click();
 await page.getByRole('button',{name:'Váy trắng',exact:true}).click();
 await expect(page.locator('.card:visible')).toHaveCount(2);
 await page.getByRole('textbox',{name:'Tìm sản phẩm'}).fill('zzzzz');
 await expect(page.locator('#empty')).toBeVisible();
});
test('deep link look and responsive catalog',async({page})=>{
 await page.goto('/?look=LOOK001');
 await expect(page.getByRole('dialog')).toBeVisible();
 await page.getByRole('button',{name:'Đóng'}).click();
 for(const width of [320,375,390,430,768,1440]){
  await page.setViewportSize({width,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 }
});
