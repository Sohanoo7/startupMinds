import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const out=fileURLToPath(new URL('./screenshots/',import.meta.url));
await mkdir(out,{recursive:true});
const browser=await chromium.launch();
try {
 const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1,colorScheme:'light'});
 await page.goto('http://localhost:3100/demo',{waitUntil:'networkidle'});
 for(const role of ['Investor','Founder','Reviewer']){
  const b=page.getByRole('group',{name:'Demo role'}).getByRole('button',{name:role});
  await b.click();
  await page.waitForTimeout(500);
  if(await b.getAttribute('aria-pressed')!=='true') throw Error('Role preview did not switch: '+role);
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:path.join(out,'demo-'+role.toLowerCase()+'.png'),fullPage:true,animations:'disabled'});
 }
} finally {await browser.close();}
