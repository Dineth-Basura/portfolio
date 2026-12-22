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

test('listed projects show their picture and lift it on hover and keyboard focus',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/');
 const row=page.locator('.project-row').first();const cover=row.locator('.project-cover');
 await expect(cover).toBeVisible();await expect(cover).toHaveCSS('transform','none');await row.hover();await expect(cover).not.toHaveCSS('transform','none');
 await page.mouse.move(0,0);await expect(cover).toHaveCSS('transform','none');
 await row.locator('h3 a').focus();await page.keyboard.press('Tab');await expect(cover).not.toHaveCSS('transform','none');
});
