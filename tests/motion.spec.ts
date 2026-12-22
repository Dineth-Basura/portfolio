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

test('the liquid keeps its colour while the opaque header covers part of it',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/');await expect(page.locator('.liquid-flood canvas').first()).toHaveClass(/is-live/);
 await page.evaluate(()=>scrollTo({top:300,behavior:'instant'}));await page.waitForTimeout(1200);
 const shot=(await page.screenshot({clip:{x:10,y:300,width:40,height:40}})).toString('base64');
 const red=await page.evaluate(async data=>{const image=new Image();image.src=`data:image/png;base64,${data}`;await image.decode();const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const context=canvas.getContext('2d')!;context.drawImage(image,0,0,1,1);return context.getImageData(0,0,1,1).data[0];},shot);
 expect(red).toBeGreaterThan(180);
});

test('the name is written on, and is complete at once when motion is off',async({page})=>{
 await page.goto('/');const stroke=page.locator('.signature mask path').last();
 await expect(page.getByRole('heading',{level:1})).toHaveText(/Dineth Basura/);
 await expect(stroke).toHaveCSS('animation-name','write');await expect(stroke).toHaveCSS('stroke-dashoffset','0px',{timeout:8000});
 await page.locator('.motion-toggle').click();await page.reload();await expect(stroke).toHaveCSS('animation-name','none');await expect(stroke).toHaveCSS('stroke-dashoffset','0px');
});

test('scrolling writes the section titles and turns the first project covers',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/');
 const title=page.locator('#projects h2');const cover=page.locator('.project-turn').first();
 const progress=(target:typeof title)=>target.evaluate(element=>Number(element.getAnimations()[0]?.effect?.getComputedTiming().progress??-1));
 const place=(target:typeof title,at:number)=>target.evaluate((element,at)=>scrollTo({top:scrollY+element.getBoundingClientRect().top-innerHeight*at,behavior:'instant'}),at);
 await place(title,.95);await expect.poll(()=>progress(title)).toBeLessThan(.4);
 await place(title,.4);await expect.poll(()=>progress(title)).toBe(1);
 await place(cover,.8);await expect.poll(()=>progress(cover)).toBeGreaterThan(0);const before=await progress(cover);
 await place(cover,.1);await expect.poll(()=>progress(cover)).toBeGreaterThan(before+.2);
});
