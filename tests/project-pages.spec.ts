import {test,expect} from '@playwright/test';

test('every project is on the page at once and filters narrow the list',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
 const visible=page.locator('.project:visible');
 await expect(visible).toHaveCount(13);expect(new Set(await visible.locator('h3').allTextContents()).size).toBe(13);
 const filters=page.locator('.project-filters button');let total=0;
 for(const button of (await filters.all()).slice(1)){await button.click();await expect(button).toHaveAttribute('aria-pressed','true');total+=await visible.count();}
 expect(total).toBe(13);
 await filters.first().click();await expect(visible).toHaveCount(13);
});

test('credentials filter by type',async({page})=>{
 await page.goto('/');const rows=page.locator('[data-credential]:visible');const all=await rows.count();
 await page.getByRole('button',{name:'Certifications',exact:true}).click();const certifications=await rows.count();
 await page.getByRole('button',{name:'Training',exact:true}).click();expect(certifications+await rows.count()).toBe(all);
 await page.locator('#certifications').getByRole('button',{name:'All',exact:true}).click();await expect(rows).toHaveCount(all);
});
