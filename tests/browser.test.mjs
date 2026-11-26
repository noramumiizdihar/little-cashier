import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { after, before, test } from 'node:test';
import { generateOrder, makeChange } from '../engine.js';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PACKAGE || 'playwright');
const local = 'http://localhost:3175/little-cashier/';
const url = process.env.TEST_URL || local;
const captures = process.env.SCREENSHOT_DIRECTORY;
let server, browser;
const issues=[];
before(async()=>{
  if(!process.env.TEST_URL) {
    server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,PORT:'3175'},stdio:['ignore','ignore','inherit']});
    for(let i=0;i<80;i++){
      if(await fetch(url).then(r=>r.ok).catch(()=>false)) break;
      if(server.exitCode!==null||i===79) throw Error('Game test server did not start');
      await new Promise(resolve=>setTimeout(resolve,100));
    }
  }
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,headless:true,args:['--no-sandbox']});
  if(captures) await mkdir(captures,{recursive:true});
});
after(async()=>{
  await browser?.close();
  if(server && server.exitCode===null) {server.kill();await once(server,'exit');}
  assert.deepEqual(issues,[]);
});

async function open(viewport, touch=false) {
  const context=await browser.newContext({viewport,hasTouch:touch,deviceScaleFactor:1,isMobile:touch,reducedMotion:'reduce'});
  const page=await context.newPage();
  page.setDefaultTimeout(7000);
  page.on('pageerror',err=>issues.push(err.message));
  page.on('console',message=>{if(message.type()==='error') issues.push(message.text());});
  page.on('response',response=>{if(response.status()>=400) issues.push(response.status()+' '+response.url());});
  await page.goto(url);
  await page.locator('.home').waitFor({state:'attached'});
  return {context,page};
}
const button=(page,action)=>page.locator(`button[data-action="${action}"]`);
const token=(page,value)=>page.locator(`.money-key[data-value="${value}"]`);
const widthHeight=viewport=>viewport.width+'×'+viewport.height;
const screenshot=(page,name)=>captures?page.screenshot({path:`${captures}/${name}.png`,animations:'disabled'}):Promise.resolve();

async function start(page,mode,shop='mini') {
  await button(page,'play').click();
  await button(page,'difficulty').and(page.locator(`[data-mode="${mode}"]`)).click();
  await button(page,'shop').and(page.locator(`[data-shop="${shop}"]`)).click();
}
async function fit(page) {
  const result=await page.evaluate(()=>{
    const nodes=[...document.querySelectorAll('.game-layout,.list,.scene,.task,.drawer,.tray,.game-head,.tray-actions,.compartments')];
    const clipped=nodes.flatMap(node=>{
      const b=node.getBoundingClientRect(), css=getComputedStyle(node);
      return b.width>0&&b.height>0&&b.left>=0&&b.top>=0&&b.right<=innerWidth+.2&&b.bottom<=innerHeight+.2&&css.visibility==='visible'
        ?[]:[{name:node.className,rect:b.toJSON(),visibility:css.visibility}];
    });
    return {clipped,viewport:[innerWidth,innerHeight],scroll:document.scrollingElement.scrollHeight,scrollY};
  });
  assert.ok(!result.clipped.length && Math.abs(result.scroll-result.viewport[1])<=1 && result.scrollY===0,
    JSON.stringify(result));
}

async function scan(page,touch=false) {
  const products=button(page,'item');
  const count=await products.count();
  for(let i=0;i<count;i++){
    if(touch) await products.first().tap();
    else await products.first().click();
  }
}
async function pay(page) {
  await button(page,'accept').last().click();
  await page.locator('.is-open').waitFor();
}
async function pack(page) {
  await page.locator('.stage-pack').waitFor();
  await scan(page);
  await button(page,'print').click();
  await page.getByRole('dialog').waitFor();
}
async function finish(page,order) {
  await scan(page);
  await pay(page);
  for(const value of makeChange(order.change,order.drawer)) await token(page,value).click();
  await button(page,'give').click();
  await pack(page);
}
async function drag(page,selector,drop,touch) {
  const source=await page.locator(selector).first().boundingBox();
  const target=await page.locator(drop).boundingBox();
  const a={x:Math.round(source.x+source.width/2),y:Math.round(source.y+source.height/2)};
  const b={x:Math.round(target.x+target.width/2),y:Math.round(target.y+target.height*.72)};
  if(touch) {
    const session=await page.context().newCDPSession(page);
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});
    for(let i=1;i<=8;i++) await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x+(b.x-a.x)*i/8,y:a.y+(b.y-a.y)*i/8}]});
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await session.detach();
  } else {
    await page.mouse.move(a.x,a.y);
    await page.mouse.down();
    await page.mouse.move(b.x,b.y,{steps:10});
    await page.mouse.up();
  }
  await page.waitForTimeout(125);
}

for (const [width,height] of [[640,360],[800,360],[844,390],[915,412],[1024,768],[1366,768]]) {
  const viewport={width,height};
  test('landscape checkout '+widthHeight(viewport),async()=>{
    const {context,page}=await open(viewport,true);
    try {
      if(width===1366) await screenshot(page,'01-main-menu');
      await start(page,width>=1024?'hard':'free');
      if(width===844) await screenshot(page,'02-mobile-scan');
      if(width===1024) await screenshot(page,'03-tablet-checkout');
      if(width===1366) await screenshot(page,'07-wide-checkout');
      await fit(page);
      assert.equal(await page.locator('.compartments button').count(),10);
      const sceneAssets=await page.locator('.scene .art use').count();
      assert.ok(sceneAssets>=7);
      await scan(page,true);
      await pay(page);
      await fit(page);
      if(width===640) await screenshot(page,'04-small-phone-drawer');
    } finally {await context.close();}
  });
}

test('touch drag scans and packs, change supports repeated notes, drag, remove, undo, reset, feedback and receipt',async()=>{
  const {context,page}=await open({width:844,height:390},true);
  try {
    await start(page,'free');
    await drag(page,'.product','[data-drop="scan"]',true);
    assert.equal(await page.locator('.list-row.scanned').count(),1);
    await button(page,'item').tap();
    assert.equal(await page.locator('.list-row.scanned').count(),2);
    await pay(page);
    await drag(page,'.note[data-value="500"]','[data-drop="money"]',true);
    assert.equal(await page.locator('.tray-heading output').textContent(),'RM5.00');
    await button(page,'give').tap();
    assert.match(await page.locator('.feedback').textContent(),/RM3.00/);
    await token(page,100).tap();
    await token(page,100).tap();
    await button(page,'remove').nth(1).tap();
    assert.equal(await page.locator('.tray-heading output').textContent(),'RM6.00');
    await button(page,'undo').tap();
    assert.equal(await page.locator('.tray-heading output').textContent(),'RM5.00');
    await button(page,'clear').tap();
    assert.equal(await page.locator('.tray-heading output').textContent(),'RM0.00');
    for(let i=0;i<8;i++) await token(page,100).tap();
    assert.equal(await button(page,'remove').count(),8);
    await screenshot(page,'05-mobile-change');
    await button(page,'give').tap();
    await drag(page,'.product','[data-drop="pack"]',true);
    assert.equal(await button(page,'item').count(),1);
    await pack(page);
    assert.match(await page.locator('.receipt-slip').textContent(),/RM7.00/);
    assert.equal(await page.locator('.star-chip').textContent(),'1');
    await screenshot(page,'06-receipt');
    await button(page,'next').last().tap();
    await page.locator('.stage-scan').waitFor();
    await button(page,'pause').tap();
    await page.getByRole('button',{name:'Menu utama',exact:true}).click();
    await page.reload();
    await page.locator('.home').waitFor({state:'attached'});
    assert.equal(await page.locator('.star-chip').textContent(),'1');
  } finally {await context.close();}
});

test('exact payment, mouse dragging and cash rounding use the actual register amounts',async()=>{
  const {context,page}=await open({width:915,height:412});
  try {
    await start(page,'easy');
    await drag(page,'.product','[data-drop="scan"]',false);
    await pay(page);
    assert.match(await page.locator('.task-instruction').textContent(),/Bayaran tepat/);
    assert.equal(await button(page,'remove').count(),0);
    await button(page,'give').click();
    await pack(page);
    assert.match(await page.locator('.receipt-slip').textContent(),/RM0.00/);
    await page.reload();
    await start(page,'medium');
    await scan(page);
    assert.match(await page.locator('.order-details').textContent(),/RM16.58/);
    assert.match(await page.locator('.rounding').textContent(),/RM16.60/);
    await pay(page);
    await token(page,100).click();
    await button(page,'give').click();
    assert.match(await page.locator('.feedback').textContent(),/Cuba lagi/);
    await button(page,'clear').click();
    await button(page,'hint').click();
    assert.equal(await page.locator('.money-key.glow').count(),1);
    for(const amount of [100,100,100,20,20]) await token(page,amount).click();
    await button(page,'give').click();
    await pack(page);
    assert.match(await page.locator('.receipt-slip').textContent(),/RM3.40/);
  } finally {await context.close();}
});

test('profiles, custom avatars, settings, rewards, shop unlocks and protected dashboard survive reload',async()=>{
  const {context,page}=await open({width:1024,height:600});
  try {
    await button(page,'profiles').click();
    await button(page,'choose-profile').nth(1).click();
    await page.locator('#player-name').fill('Lil & co.');
    await button(page,'avatar').and(page.locator('[data-avatar="iman"]')).click();
    await button(page,'save-profile').click();
    assert.equal(await button(page,'profiles').textContent(),'Lil & co.');
    await button(page,'settings').click();
    await page.locator('#language').selectOption('en');
    for (const [key,value] of [['music','0'],['sfx','0.3'],['voice','0']]) {
      const slider=page.locator(`[data-volume="${key}"]`);
      await slider.fill(value);
      await slider.dispatchEvent('change');
    }
    await button(page,'dismiss').click();
    await start(page,'free');
    for(let level=1;level<=3;level++){
      await finish(page,generateOrder('free',level));
      await button(page,'next').last().click();
      await page.locator('.stage-scan').waitFor();
    }
    await button(page,'pause').click();
    await page.getByRole('button',{name:'Main menu',exact:true}).click();
    await button(page,'album').click();
    assert.equal(await page.locator('.sticker.collected').count(),1);
    await button(page,'home').click();
    await button(page,'play').click();
    await button(page,'difficulty').first().click();
    assert.equal(await button(page,'shop').and(page.locator('[data-shop="bakery"]')).isEnabled(),true);
    assert.equal(await button(page,'shop').and(page.locator('[data-shop="toy"]')).isEnabled(),false);
    await button(page,'shop').and(page.locator('[data-shop="bakery"]')).click();
    assert.equal(await page.locator('.scene .shop-background use').getAttribute('href'),'./assets/art.svg#shop-bakery');
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    assert.equal(await button(page,'profiles').textContent(),'Lil & co.');
    assert.equal(await page.locator('.star-chip').textContent(),'3');
    await button(page,'settings').click();
    assert.equal(await page.locator('[data-volume="music"]').inputValue(),'0');
    assert.equal(await page.locator('[data-volume="sfx"]').inputValue(),'0.3');
    assert.equal(await page.locator('[data-volume="voice"]').inputValue(),'0');
    await button(page,'dismiss').click();
    await button(page,'parents').click();
    await page.locator('#gate-answer').fill('42');
    await page.getByRole('button',{name:'Enter',exact:true}).click();
    assert.match(await page.locator('#parent-gate').textContent(),/Try again/);
    await page.locator('#gate-answer').fill('43');
    await page.getByRole('button',{name:'Enter',exact:true}).click();
    assert.match(await page.locator('.stats').textContent(),/100%/);
    await page.locator('#daily-limit').fill('5');
    await page.locator('#daily-limit').press('Tab');
    assert.equal(await page.locator('#daily-limit').inputValue(),'5');
    await button(page,'arm-reset').click();
    await button(page,'cancel-reset').click();
    await button(page,'home').click();
    await button(page,'profiles').click();
    await button(page,'choose-profile').first().click();
    await button(page,'save-profile').click();
    assert.equal(await page.locator('.star-chip').textContent(),'0');
  } finally {await context.close();}
});

test('portrait rotates, install manifest is configured, and a cached reload is playable offline',async()=>{
  const {context,page}=await open({width:390,height:844});
  try {
    assert.equal(await page.locator('#rotate').isVisible(),true);
    await page.setViewportSize({width:844,height:390});
    assert.equal(await page.locator('#rotate').isVisible(),false);
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
    const manifest=await page.evaluate(async()=>fetch(document.querySelector('link[rel=manifest]').href).then(r=>r.json()));
    assert.equal(manifest.orientation,'landscape');
    assert.equal(manifest.display,'standalone');
    assert.ok(manifest.icons.some(icon=>icon.sizes==='192x192'));
    assert.ok(manifest.icons.some(icon=>icon.sizes==='512x512'&&icon.purpose.includes('maskable')));
    assert.equal(await page.evaluate(async()=>{
      const audio=new AudioContext();
      try {
        for(const lang of ['ms','en']) {
          const data=await caches.match('./assets/voice-'+lang+'.mp3');
          if(!data || (await audio.decodeAudioData(await data.arrayBuffer())).duration<5) return false;
        }
        return true;
      } finally {await audio.close();}
    }),true);
    await context.setOffline(true);
    await page.reload();
    await start(page,'free');
    await finish(page,generateOrder('free',1));
    assert.equal(await page.locator('.star-chip').textContent(),'1');
  } finally {await context.close();}
});
