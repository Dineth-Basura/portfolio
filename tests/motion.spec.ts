import {test,expect} from '@playwright/test';

test('one switch pauses every animation, persists, and yields to reduced motion',async({page})=>{
 await page.goto('/');const wave=page.locator('.wave path').first();const toggle=page.locator('.motion-toggle');
 await expect(wave).toHaveCSS('animation-name','pour');
 await toggle.click();await expect(toggle).toHaveAttribute('aria-pressed','true');await expect(wave).toHaveCSS('animation-name','none');
 await page.reload();await expect(wave).toHaveCSS('animation-name','none');
 await toggle.click();await expect(wave).toHaveCSS('animation-name','pour');
 await page.emulateMedia({reducedMotion:'reduce'});await expect(toggle).toBeHidden();await expect(wave).toHaveCSS('animation-name','none');
});

test('header takes the copper only while a flooded band is underneath',async({page})=>{
 await page.goto('/');const header=page.locator('.site-header');await expect(header).toHaveAttribute('data-flooded','');
 await page.locator('#skills').evaluate(e=>e.scrollIntoView({behavior:'instant'}));await expect(header).not.toHaveAttribute('data-flooded','');
 await page.setViewportSize({width:1280,height:560});await page.locator('#contact').evaluate(e=>e.scrollIntoView({behavior:'instant'}));await page.mouse.wheel(0,90);await expect(header).toHaveAttribute('data-flooded','');
});

test('copper stays copper while the opaque header covers part of it',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/');await expect(page.locator('.liquid-flood canvas').first()).toHaveClass(/is-live/);
 await page.evaluate(()=>scrollTo({top:300,behavior:'instant'}));await page.waitForTimeout(1200);
 const shot=(await page.screenshot({clip:{x:10,y:300,width:40,height:40}})).toString('base64');
 const red=await page.evaluate(async data=>{const image=new Image();image.src=`data:image/png;base64,${data}`;await image.decode();const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const context=canvas.getContext('2d')!;context.drawImage(image,0,0,1,1);return context.getImageData(0,0,1,1).data[0];},shot);
 expect(red).toBeGreaterThan(180);
});
