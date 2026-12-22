import {test,expect} from '@playwright/test';

test('one switch pauses every animation, persists, and yields to reduced motion',async({page})=>{
 await page.goto('/');const wave=page.locator('.wave-front').first();const toggle=page.locator('.motion-toggle');
 await expect(wave).toHaveCSS('animation-name','pour');
 await toggle.click();await expect(toggle).toHaveAttribute('aria-pressed','true');await expect(wave).toHaveCSS('animation-name','none');
 await page.reload();await expect(wave).toHaveCSS('animation-name','none');
 await toggle.click();await expect(wave).toHaveCSS('animation-name','pour');
 await page.emulateMedia({reducedMotion:'reduce'});await expect(toggle).toBeHidden();await expect(wave).toHaveCSS('animation-name','none');
});

test('header takes the copper only while a flooded band is underneath',async({page})=>{
 await page.goto('/');const header=page.locator('.site-header');await expect(header).toHaveAttribute('data-flooded','');
 await page.locator('#skills').evaluate(e=>e.scrollIntoView({behavior:'instant'}));await expect(header).not.toHaveAttribute('data-flooded','');
 await page.evaluate(()=>scrollTo({top:document.body.scrollHeight,behavior:'instant'}));await expect(header).toHaveAttribute('data-flooded','');
});
