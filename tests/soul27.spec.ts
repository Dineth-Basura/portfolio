import {expect,test} from '@playwright/test';
import soul27 from '../src/data/soul27.json' with {type:'json'};

const devices={
 windows:{userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',file:soul27.windows.url},
 android:{userAgent:'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36',file:soul27.releases[0].apk},
};
for(const [name,{userAgent,file}] of Object.entries(devices))test(`Get Soul27 offers the right file on ${name}`,async({browser,baseURL})=>{
 const page=await browser.newPage({userAgent,baseURL});await page.goto('/soul27/');
 await expect(page.getByRole('link',{name:'Get Soul27'})).toHaveAttribute('href',file);
 await expect(page.getByRole('link',{name:'Download APK'})).toHaveAttribute('href',soul27.releases[0].apk);
 await expect(page.getByRole('link',{name:'Windows installer'})).toHaveAttribute('href',soul27.windows.url);
 await page.close();
});
