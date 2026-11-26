import { people, shops } from './catalog.js';
import { Checkout, denominations, format, generateOrder, levelLimit, makeChange, modes } from './engine.js';
import { effect, music, speak, spokenMoney, stopVoice, unlockAudio } from './audio.js';
import { loadStorage, newProfile } from './storage.js';
import { words } from './text.js';

const root=document.querySelector('#game');
const announcer=document.querySelector('#announcer');
const storage=await loadStorage();
const state=storage.state;
const settings=state.settings;
let screen='home', overlay='', mode='free', shopId='mini', checkout=null;
let feedback='', hinted=null, draft=null, parentIndex=state.active, resetArmed=false, gateError=false;
let inspectedSlot=null, paying=false, receiving=false;
let departing=false, entering=false, earned=false, explored='', drag=null, recentTouch=null, suppressClick=false, lastTick=Date.now(), scannerFlash=false;
const profile=()=>state.profiles[state.active];
const text=(key,...args)=>words(settings.language,key,...args);
const translated=item=>item[settings.language];
const money=sen=>format(sen);
const day=()=>new Date().toLocaleDateString('en-CA');
const limited=()=>profile().limit>0 && (profile().stats.days[day()]??0)>=profile().limit*60;
const escapeHTML=value=>String(value).replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const stickerArt=['star','croissant','cone','apple','bear','basket'];
const save=()=>storage.save(state).catch(()=>{ announcer.textContent=text('storage'); });
const art=(id,css='')=>`<svg class="art ${css}" aria-hidden="true"><use href="./assets/art.svg#${id}"/></svg>`;
const glyphs={
  back:'M15 18l-6-6 6-6M9 12h11',
  volume:'M4 10v4h4l5 4V6l-5 4H4m12-1a4 4 0 010 6m2-8a7 7 0 010 10',
  muted:'M4 10v4h4l5 4V6l-5 4H4m12 0 5 5m0-5-5 5',
  pause:'M9 6v12m6-12v12',
  shop:'M4 10l2-5h12l2 5M5 11v8h14v-8M9 19v-5h6v5M4 10c1 4 5 4 8 0 3 4 7 4 8 0',
  people:'M12 12a3 3 0 100-6 3 3 0 000 6zm-5 6v-2a5 5 0 0110 0v2H7z',
  gear:'M12 8a4 4 0 100 8 4 4 0 000-8zm0-5v2m0 14v2m9-9h-2M5 12H3m16-7-2 2M7 17l-2 2m14 0-2-2M7 7 5 5',
  help:'M9 9a3 3 0 116 0c0 2-3 2-3 4m0 4v.01',
  full:'M5 10V5h5m4 0h5v5m0 4v5h-5m-4 0H5v-5',
  lock:'M8 10V8a4 4 0 018 0v2m-9 0h10v9H7z',
  check:'M5 12l4 4 10-9',
  undo:'M8 7l-4 4 4 4m-4-4h10a4 4 0 014 4v2',
  close:'M7 7l10 10M17 7 7 17',
  light:'M9 18h6m-5 3h4m-5-5c0-2-3-3-3-7a6 6 0 0112 0c0 4-3 5-3 7'
};
const icon=id=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${glyphs[id]}"/></svg>`;
const btn=(action,label,style='',inner=label,extra='')=>`<button type="button" data-action="${action}" class="btn ${style}" aria-label="${escapeHTML(label)}" ${extra}>${inner}</button>`;
const iconButton=(action,label,graphic)=>btn(action,label,'icon-button',icon(graphic),`title="${escapeHTML(label)}"`);
const svgMoney=value=>art(`money-${value}`);
const denomination=value=>value<100?`${value} sen`:`RM${value/100}`;
const market=`<div class="market-photo"></div>`;

function setScreen(next) {
  if (screen==='game') tick();
  screen=next;
  overlay='';
  lastTick=Date.now();
  stopVoice();
  music(settings,next==='game');
  render();
}

function heading(title, back='home') {
  return `<header class="menu-heading">${iconButton(back,text('back'),'back')}<h1>${title}</h1>${art('logo')}</header>`;
}

function navigation() {
  return `<nav class="home-nav">${btn('album',text('album'),'soft',art('star')+text('album'))}${btn('parents',text('parents'),'soft',icon('people')+text('parents'))}${iconButton('settings',text('settings'),'gear')}${iconButton('fullscreen',text('full'),'full')}</nav>`;
}

function home() {
  const p=profile();
  return `<main class="home">${market}<div class="home-wash"></div>
    <div class="home-top">${btn('profiles',p.name,'profile-chip',art('person-'+p.avatar)+`<span>${escapeHTML(p.name)}</span>`)}
      <span class="star-chip">${art('star')}${p.stars}</span></div>
    <div class="welcome"><div class="brand"><div class="brand-mark">${art('logo')}</div><p>KEDAI SI CILIK</p><h1>Little<br>Cashier<span>.</span></h1></div>
      <p class="welcome-copy">${text('subtitle')}</p>
      ${btn('play',text('play'),'primary play-button',art('basket')+text('play'))}
      ${checkout && checkout.stage!=='done' ? btn('resume',text('resume'),'soft resume-button') : ''}
    </div>
    <div class="hero-counter"><div class="hero-cashier">${art('cashier-'+p.avatar)}</div>
      ${art('register','hero-register')}${art('milk','hero-milk')}${art('apple','hero-apple')}${art('bread','hero-bread')}<div class="hero-wood"></div>
    </div>
    ${navigation()}</main>`;
}

function profiles() {
  return `<main class="menu-page">${heading(text('profiles'))}
    <div class="menu-cards players">${state.profiles.map((p,i)=>btn('choose-profile',p.name,`choice player ${i===state.active?'chosen':''}`,art('cashier-'+p.avatar)+`<strong>${escapeHTML(p.name)}</strong><span>${text('starCount',p.stars)}</span>`,`data-index="${i}"`)).join('')}</div>
    <div class="profile-form"><label>${text('name')}<input id="player-name" maxlength="18" autocomplete="off" value="${escapeHTML(draft.name)}"></label><div class="avatar-picks" aria-label="${text('avatar')}">${people.map(person=>btn('avatar',person.name,`avatar-pick ${draft.avatar===person.id?'chosen':''}`,art('person-'+person.id),`data-avatar="${person.id}" aria-pressed="${draft.avatar===person.id}"`)).join('')}</div>${btn('save-profile',text('save'),'primary')}</div>
    </main>`;
}

function difficulty() {
  return `<main class="menu-page">${heading(text('difficulty'))}
  <div class="menu-cards difficulties">${modes.map((value,i)=>{
    const level=profile().levels[value];
    return btn('difficulty',text(value),`choice difficulty-${value}`,art(['basket','apple','money-500','register'][i])+
      `<strong>${text(value)}</strong><span>${text(value+'Info')}</span>${level?`<small>${level>levelLimit?text('allLevels'):text('nextLevel',level)}</small>`:''}`,`data-mode="${value}"`);
  }).join('')}</div></main>`;
}

function shopsMenu() {
  return `<main class="menu-page">${heading(text('shop'),'play')}
    <div class="menu-cards shops">${shops.map(shop=>{
      const locked=profile().stars<shop.stars;
      return btn('shop',translated(shop),`choice shop-card ${locked?'locked':''}`,
        `${art('shop-'+shop.id)}<strong>${translated(shop)}</strong>${locked?`<small>${icon('lock')}${text('locked',shop.stars)}</small>`:''}`,`data-shop="${shop.id}" ${locked?'disabled':''}`);
    }).join('')}</div></main>`;
}

const accessories=[{key:'accessory',art:'bow',stars:4},{key:'badge',art:'badge',stars:10}];
const decorations=[{key:'decoration',art:'plant',stars:8},{key:'bunting',art:'bunting',stars:13}];
const rewardItems=[...accessories,...decorations];

function album() {
  const p=profile();
  const row=(item,action)=>{
    const title=text(item.art);
    return `<div class="reward">${art(item.art)}<strong>${title}</strong>${p.stars>=item.stars
      ?btn('toggle-reward',text(p[item.key]?'removeReward':action),'soft',text(p[item.key]?'removeReward':action),`data-reward="${item.key}"`)
      :`<small>${text('locked',item.stars)}</small>`}</div>`;
  };
  return `<main class="menu-page">${heading(text('album'))}<div class="album-sides">
    <section><h2>${text('stickers')}</h2><div class="sticker-grid">${stickerArt.map((id,i)=>`<div class="sticker ${p.stickers.includes(i)?'collected':''}">${art(id)}<strong>${text('sticker'+(i+1))}</strong><small>${text('starCount',i*3+1)}</small></div>`).join('')}</div></section>
    <section><h2>${text('accessories')}</h2>${accessories.map(item=>row(item,'equip')).join('')}
    <h2>${text('decorations')}</h2>${decorations.map(item=>row(item,'place')).join('')}</section></div></main>`;
}

function settingsContent() {
  return `<div class="settings-list"><label>${text('language')}<select id="language"><option value="ms" ${settings.language==='ms'?'selected':''}>Bahasa Melayu</option><option value="en" ${settings.language==='en'?'selected':''}>English</option></select></label>
    ${[['music','music'],['sfx','sfx'],['voice','voice']].map(([key,label])=>`<label>${text(label)}<input type="range" data-volume="${key}" min="0" max="1" step="0.05" value="${settings[key]}"></label>`).join('')}</div>`;
}

function parents() {
  const p=state.profiles[parentIndex], s=p.stats;
  const transactions=s.first+s.retried;
  const stats=[['completed',s.completed],['correctCount',s.first],['incorrectCount',s.retried],['accuracy',transactions?Math.round(100*s.first/transactions)+'%':'—'],['attempts',transactions?(s.attempts/transactions).toFixed(1):'—'],['time',text('minutes',Math.floor(s.seconds/60))]];
  const mistakes=Object.entries(s.denominations).sort((a,b)=>b[1]-a[1]).slice(0,6);
  return `<main class="menu-page">${heading(text('parents'))}<div class="parent-layout">
    <section><label class="parent-select">${text('profile')}<select id="parent-profile">${state.profiles.map((player,i)=>`<option value="${i}" ${i===parentIndex?'selected':''}>${escapeHTML(player.name)}</option>`).join('')}</select></label><h2>${text('stats')}</h2>
      <dl class="stats">${stats.map(([key,value])=>`<div><dt>${text(key)}</dt><dd>${value}</dd></div>`).join('')}</dl></section>
    <section class="parent-actions"><strong>${text('denominations')}</strong><p>${mistakes.map(([value,count])=>denomination(Number(value))+' × '+count).join(' · ')||text('none')}</p>
      <label>${text('limit')} <input id="daily-limit" type="number" min="0" max="240" step="1" value="${p.limit}"><small>${text('unlimited')}</small></label>
      ${resetArmed?`<strong>${text('confirmReset')}</strong><div class="inline">${btn('confirm-reset',text('confirm'),'danger')}${btn('cancel-reset',text('cancel'),'soft')}</div>`:btn('arm-reset',text('clearProgress'),'danger')}</section></div></main>`;
}

function taskCopy() {
  const {stage,order}=checkout;
  if (stage==='scan') return ['scanTitle','scanHelp',['scan']];
  if (stage==='pay') return ['payTitle','payHelp',['total',order.total,'paid',order.paid]];
  if (stage==='change') {
    if (!order.change) return ['exactTitle','exactHelp',['exact']];
    if (mode==='free'||mode==='easy') return ['cashTitle','cashHelp',['change',order.change]];
    return ['cashTitle','cashThink',['think']];
  }
  if (stage==='pack') return ['packTitle','packHelp',['correct','pack']];
  if (stage==='receipt') return ['receiptTitle','receiptHelp',['receipt']];
  return ['doneTitle','doneHelp',['done']];
}

function instruction() {
  const [title,help,tokens]=taskCopy();
  const {order,stage}=checkout;
  const message=stage==='pay'?`${text('totalSpoken',spokenMoney(order.total,settings.language))} ${text('paidSpoken',spokenMoney(order.paid,settings.language))}`
    :stage==='change' && order.change && (mode==='free'||mode==='easy')
      ? `${text(help)} ${text('changeSpoken',spokenMoney(order.change,settings.language))}` : `${text(title)} ${text(help)}`;
  speak(message,settings,tokens);
}

function list() {
  const groups=new Map();
  for (const line of checkout.order.lines) {
    const group=groups.get(line.product.barcode)??{...line,count:0,scanned:0};
    group.count++;
    group.scanned+=Number(checkout.scanned.has(line.slot));
    groups.set(line.product.barcode,group);
  }
  return `<aside class="panel list"><div class="panel-title">${art('basket')}<h2>${text('basket')}</h2></div>
    <div class="list-scroll" tabindex="0" aria-label="${text('basket')}">${[...groups.values()].map(({slot,product,price,count,scanned})=>{
      const complete=scanned===count;
      const classes=`list-row ${complete?'scanned':''}`;
      const quantity=count>1?` <small>×${count}</small>`:'';
      const content=`${art(product.id)}<span>${translated(product)}${quantity}</span><b>${money(price)}</b><i>${complete?icon('check'):''}</i>`;
      return mode==='free'?btn('inspect',translated(product),classes,content,`data-slot="${slot}"`):`<div class="${classes}">${content}</div>`;
    }).join('')}</div><footer>${text('scanned',checkout.scanned.size,checkout.order.lines.length)}</footer></aside>`;
}

function scene() {
  const {order,stage}=checkout;
  const shop=shops.find(item=>item.id===shopId);
  const customer=people[(order.customer+Number(people[order.customer].id===profile().avatar))%people.length];
  const items=order.lines.filter(line=>stage==='scan'?!checkout.scanned.has(line.slot):!checkout.packed.has(line.slot) && ['pay','change','pack'].includes(stage));
  const active=stage==='scan'||stage==='pack';
  const shopBackground=shopId==='mini'?market:art('shop-'+shopId,'shop-background');
  const tender=[...new Set(order.payment)].map(value=>{
    const count=order.payment.filter(item=>item===value).length;
    return `<span class="tender-stack">${svgMoney(value)}${count>1?`<small>×${count}</small>`:''}</span>`;
  }).join('');
  const bubbles=stage==='pay'?btn('accept',text('take'),'payment-bubble',tender+`<b>${money(order.paid)}</b>`,`title="${order.payment.map(denomination).join(' + ')}"`):stage==='done'?`<div class="thanks-bubble">${text('thanks')}</div>`:'';
  const register=art('register')+`<output>${money(checkout.subtotal)}</output>`;
  return `<section class="scene ${departing?'departing':''} ${entering?'entering':''} ${paying?'paying':''} ${receiving?'receiving':''} stage-${stage}" style="--shop:${shop.colour}" aria-label="${text('counter')}">
    ${shopBackground}${profile().bunting?art('bunting','scene-bunting'):''}<div class="scene-light"></div><div class="shop-sign">${icon('shop')}${translated(shop)}</div>
    <div class="character customer">${art('person-'+customer.id)}</div>
    <div class="character cashier">${art('cashier-'+profile().avatar)}${profile().accessory?art('bow','worn-bow'):''}${profile().badge?art('badge','worn-badge'):''}</div>
    ${bubbles}${paying?`<div class="tender-transfer">${svgMoney(order.payment[0])}</div>`:''}${receiving&&order.change?`<div class="change-transfer">${svgMoney(checkout.tray[0])}</div>`:''}${profile().decoration?art('plant','scene-plant'):''}
    <div class="belt"><div class="belt-seam"></div></div><div class="wood-front"></div>
    ${mode==='free'?btn('register',text('register'),'register register-button',register):`<div class="register" aria-label="${text('register')}">${register}</div>`}
    <div class="scanner ${scannerFlash?'flash':''}" data-drop="scan" aria-label="${text('scanner')}">${art('scanner')}<span>${text('scannerHelp')}</span></div>
    <div class="bag ${stage==='pack'?'bag-active':''}" data-drop="pack" aria-label="${text('bag')}">${art('bag')}</div>
    <div class="groceries ${items.length>5?'many':''}" style="--items:${items.length}">
      ${items.map(line=>`<button type="button" class="product" data-action="item" data-slot="${line.slot}" data-draggable="${active?'item':''}" aria-label="${translated(line.product)} ${money(line.price)}" title="${translated(line.product)} · ${line.product.barcode}" ${active?'':'disabled'}>${art(line.product.id)}</button>`).join('')}
    </div>
    ${stage==='done'?art('star','scene-star'):''}
    </section>`;
}

function task() {
  const {stage,order}=checkout;
  const [title,help]=taskCopy();
  const guided=mode==='easy'||mode==='free';
  const paid=['change','pack','receipt','done'].includes(stage);
  const details=`<dl class="order-details"><div><dt>${text('total')}</dt><dd>${money(checkout.subtotal)}</dd></div>
    ${stage!=='scan'&&order.payable!==order.total?`<div class="rounding" title="${text('rounded')}"><dt>${text('payable')}</dt><dd>${money(order.payable)}</dd></div>`:''}
    <div><dt>${text('paid')}</dt><dd>${stage==='scan'?'—':money(order.paid)}</dd></div>
    ${paid&&guided?`<div class="change-line"><dt>${text('change')}</dt><dd>${money(order.change)}</dd></div>`:''}</dl>`;
  const actions={
    pay:()=>btn('accept',text('take'),'primary'),
    change:()=>btn('hint',text('hint'),'soft hint',icon('light')+text('hint')),
    receipt:()=>btn('print',text('print'),'primary',art('receipt')+text('print')),
    done:()=>btn('next',text('next'),'primary')
  };
  return `<aside class="panel task"><div class="panel-title"><span class="task-icon">${art('receipt')}</span><h2>${text('task')}</h2>${iconButton('speak',text('speak'),'volume')}</div>
    <div class="task-instruction"><strong>${text(title)}</strong><p>${text(help)}</p></div>${details}
    <div class="task-actions">${actions[stage]?.()??''}</div>
    <p class="feedback" role="status">${feedback}</p></aside>`;
}

function drawer() {
  const {order,stage,tray}=checkout;
  const open=stage==='change';
  const guidance=mode==='free'?makeChange(order.change-checkout.selected,order.drawer)?.[0]:null;
  return `<div class="cash-area ${open?'is-open':''} ${paying?'drawer-opening':''}">
    <section class="drawer" aria-label="${text('drawer')}"><div class="drawer-heading"><h2>${text('drawer')}</h2><span>${open?'':explored||(mode==='free'?text('explore'):text('closed'))}</span></div>
      <div class="compartments">${[100,500,1000,2000,5000,10000,50,20,10,5].map(value=>{
        const canAdd=open&&order.drawer.includes(value);
        const explore=mode==='free'&&stage==='scan';
        return btn('money',denomination(value),`money-key ${value<100?'coin':'note'} ${(hinted||guidance)===value&&open?'glow':''}`,svgMoney(value)+`<small>${denomination(value)}</small>`,`data-value="${value}" data-draggable="${canAdd?'money':''}" ${canAdd||explore?'':'disabled'}`);
      }).join('')}</div>
    </section>
    <section class="tray" data-drop="money" aria-label="${text('tray')}">
      <div class="tray-heading"><h2>${text('tray')}</h2><output>${money(checkout.selected)}</output></div>
      <div class="tray-money" aria-label="${text('tray')}">${tray.map((value,i)=>btn('remove',text('remove',denomination(value)),'tray-item',svgMoney(value),`data-index="${i}" ${open?'':'disabled'}`)).join('')}</div>
      <div class="tray-actions">${btn('undo',text('undo'),'soft',icon('undo'),`title="${text('undo')}" ${open&&tray.length?'':'disabled'}`)}${btn('clear',text('clear'),'soft',icon('close'),`title="${text('clear')}" ${open&&tray.length?'':'disabled'}`)}
      ${btn('give',text('give'),'primary give',text('give'),open?'':'disabled')}</div>
    </section></div>`;
}

function gameplay() {
  const star=profile().stars, p=profile();
  return `<main class="game-layout"><header class="game-head">
    <div class="game-brand"><div class="brand-mark">${art('logo')}</div><div><b>Little Cashier</b><small>KEDAI SI CILIK</small></div></div>
    <div class="head-profile">${art('person-'+p.avatar)}<span>${escapeHTML(p.name)}</span></div>
    <div class="head-level">${text(mode)}${mode==='free'?'':`<small>${text('level',checkout.order.level)}</small>`}</div>
    <span class="star-chip">${art('star')}${star}</span>
    <div class="head-actions">${iconButton('settings',text('volume'),'volume')}${iconButton('pause',text('pause'),'pause')}</div>
    </header>
    <div class="checkout-layout">${list()}${scene()}${task()}</div>${drawer()}
  </main>`;
}

function dialog(title,content,close=true) {
  return `<div class="veil"><section class="dialog" role="dialog" aria-modal="true" aria-label="${title}">
    <header><h1>${title}</h1>${close?iconButton('dismiss',text('cancel'),'close'):''}</header>${content}</section></div>`;
}
function receipt() {
  const {order}=checkout;
  return `<div class="receipt-slip"><b>Kedai Si Cilik</b><span>${text('thanks')}</span>
    <ul>${order.lines.map(line=>`<li><span>${translated(line.product)}</span><b>${money(line.price)}</b></li>`).join('')}</ul>
    <div>${text('total')} <b>${money(order.total)}</b></div>
    ${order.payable===order.total?'':`<div>${text('payable')} <b>${money(order.payable)}</b></div>`}
    <div>${text('paid')} <b>${money(order.paid)}</b></div><div>${text('change')} <b>${money(order.change)}</b></div></div>`;
}
function modal() {
  if (overlay==='settings') return dialog(text('settings'),settingsContent());
  if (overlay==='pause') return dialog(text('paused'),`<div class="modal-buttons">${btn('dismiss',text('resume'),'primary')}${btn('home',text('home'),'soft')}${btn('fullscreen',text('full'),'soft')}</div>`);
  if (overlay==='gate') return dialog(text('gate'),`<form id="parent-gate"><label>${text('gatePrompt')}<input id="gate-answer" inputmode="numeric" autocomplete="off" required></label>
     <p role="status">${gateError?text('incorrectGate'):''}</p><button class="btn primary" type="submit">${text('enter')}</button></form>`);
  if (overlay==='inspect') {
    const {product,price}=checkout.order.lines[inspectedSlot];
    return dialog(translated(product),`<div class="inspect-item">${art(product.id)}<div><strong>${money(price)}</strong><span>${text('barcode')} ${product.barcode}</span></div></div>`);
  }
  if (overlay==='receipt') return dialog(text('receipt'),`${receipt()}<div class="receipt-reward">${art('star')}<span>${earned?text('earned'):text('thanks')}</span></div>${btn('next',text('next'),'primary receipt-next')}`);
  if (overlay==='limit') return dialog(text('limitTitle'),`<p>${text('limitHelp')}</p>${btn('home',text('home'),'primary')}`,false);
  return '';
}

function render() {
  const views={home,profiles,difficulty,shops:shopsMenu,album,parents,game:gameplay};
  document.documentElement.lang=settings.language;
  document.querySelector('#rotate-title').textContent=text('rotate');
  document.querySelector('#rotate-copy').textContent=text('landscape');
  const previous=document.activeElement;
  const oldScroll=[...root.querySelectorAll('.list-scroll,.tray-money')].map(node=>[node.scrollTop,node.scrollLeft]);
  const restoreFocus=previous?.matches(':focus-visible') && root.contains(previous) && previous.dataset.action;
  const identity=restoreFocus?previous.getAttribute('aria-label'):null;
  root.innerHTML=views[screen]()+modal();
  root.querySelector('main').inert=Boolean(overlay);
  root.setAttribute('aria-busy','false');
  for (const [index,node] of [...root.querySelectorAll('.list-scroll,.tray-money')].entries()) {
    if (oldScroll[index]) [node.scrollTop,node.scrollLeft]=oldScroll[index];
  }
  if (identity) {
    const target=[...root.querySelectorAll('[data-action]')].find(node=>!node.disabled&&node.getAttribute('aria-label')===identity&&!node.closest('[inert]'));
    if (target) target.focus({preventScroll:true});
  }
}

function showOverlay(name) {
  tick();
  overlay=name;
  stopVoice();
  music(settings,screen==='game'&&!name);
  render();
  if (name) root.querySelector('.dialog button,.dialog input')?.focus({preventScroll:true});
}

function start() {
  if (limited()) { showOverlay('limit'); return; }
  const level=mode==='free'?profile().free:Math.min(profile().levels[mode],levelLimit);
  checkout=new Checkout(generateOrder(mode,level,shopId));
  feedback=''; hinted=null; explored=''; earned=false; departing=false; entering=true;
  setScreen('game');
  setTimeout(()=>{ entering=false; },650);
  instruction();
}
function setFeedback(message) {
  feedback=message;
  announcer.textContent=message;
}
function appendMoney(value) {
  if (!checkout.add(value)) {
    if (mode!=='free'||checkout.stage!=='scan') return;
    explored=denomination(value);
    speak(spokenMoney(value,settings.language),settings,[value]);
  } else {
    hinted=null;
    setFeedback('');
    effect(value<100?'coin':'note',settings);
    speak(spokenMoney(value,settings.language),settings,[value]);
  }
  render();
  document.querySelector('.tray-money')?.lastElementChild?.scrollIntoView({block:'nearest',inline:'nearest'});
}
function item(slot) {
  const stage=checkout.stage;
  if (stage==='scan'&&checkout.scan(slot)) {
    effect('scan',settings);
    scannerFlash=true;
    render();
    setTimeout(()=>{ scannerFlash=false;root.querySelector('.scanner')?.classList.remove('flash'); },280);
    if (checkout.stage!==stage) instruction();
  }
  if (stage==='pack'&&checkout.pack(slot)) {
    effect('pack',settings);
    setFeedback('');
    render();
    if (checkout.stage!==stage) instruction();
  }
}
function accept() {
  if (!checkout.accept()) return;
  paying=true;
  setTimeout(()=>{ paying=false;root.querySelector('.tender-transfer')?.remove();root.querySelector('.drawer-opening')?.classList.remove('drawer-opening'); },520);
  effect('drawer',settings);
  render();
  instruction();
}
function give() {
  const result=checkout.submit();
  if (result===null) return;
  if (result===0) {
    receiving=true;
    setTimeout(()=>{ receiving=false;root.querySelector('.change-transfer')?.remove(); },520);
    effect('happy',settings);
    setFeedback(text('correct'));
    hinted=null;
    render();
    instruction();
    return;
  }
  const directed=mode==='free'||mode==='easy';
  const value=Math.abs(checkout.selected-checkout.order.change);
  setFeedback(text(result>0?(directed?'over':'overThink'):(directed?'under':'underThink'),money(value)));
  if (mode==='free') hinted=makeChange(checkout.order.change-checkout.selected,checkout.order.drawer)?.[0];
  speak(feedback,settings,[result>0?'over':'under']);
  render();
}
function hint() {
  const remaining=checkout.order.change-checkout.selected;
  if (remaining<=0) {
    setFeedback(remaining<0?text('overThink'):text('give'));
    speak(feedback,settings,[remaining<0?'over':'exact']);
  } else {
    hinted=makeChange(remaining,checkout.order.drawer)?.[0];
    if (hinted) {
      setFeedback(denomination(hinted));
      speak(spokenMoney(hinted,settings.language),settings,['hint',hinted]);
    }
  }
  render();
}
function recordTransaction() {
  const p=profile(), s=p.stats, order=checkout.order;
  const errors=checkout.errors.length;
  const firstCompletion=mode==='free'||p.levels[mode]===order.level;
  if (firstCompletion) {
    p.stars++;
    if (mode==='free') p.free++;
    else { p.levels[mode]++; s.completed++; }
    p.stickers=stickerArt.flatMap((_,i)=>p.stars>=i*3+1?[i]:[]);
    earned=true;
  }
  s.first+=Number(errors===0);
  s.retried+=Number(errors>0);
  s.attempts+=1+errors;
  for (const attempt of checkout.errors) {
    for (const value of attempt.values) s.denominations[value]=(s.denominations[value]??0)+1;
  }
  save();
}
function printReceipt() {
  if (!checkout.finish()) return;
  recordTransaction();
  setFeedback('');
  showOverlay('receipt');
  effect('receipt',settings);
  instruction();
}
function nextCustomer() {
  if (departing) return;
  overlay='';
  if (mode!=='free'&&profile().levels[mode]>levelLimit) { checkout=null; setScreen('difficulty'); return; }
  departing=true;
  render();
  setTimeout(()=>{
    departing=false;
    if (screen==='game') start();
  },420);
}
function editProfile() {
  draft={name:profile().name,avatar:profile().avatar};
  setScreen('profiles');
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else {
      await document.documentElement.requestFullscreen?.({navigationUI:'hide'});
      await window.screen.orientation?.lock?.('landscape');
    }
  } catch {}
}
const actions={
  home:()=>setScreen('home'),
  play:()=>setScreen('difficulty'),
  profiles:editProfile,
  'choose-profile':data=>{
    const index=Number(data.index);
    if (index!==state.active) {
      checkout=null;
      state.active=index;
      save();
    }
    editProfile();
  },
  avatar:data=>{
    draft.name=document.querySelector('#player-name').value;
    draft.avatar=data.avatar;
    render();
  },
  'save-profile':()=>{
    const p=profile();
    p.name=document.querySelector('#player-name').value.trim()||p.name;
    p.avatar=draft.avatar;
    save();
    setScreen('home');
  },
  difficulty:data=>{mode=data.mode; checkout=null; setScreen('shops'); },
  shop:data=>{shopId=data.shop; start(); },
  resume:()=>{if (limited()) showOverlay('limit'); else {setScreen('game'); instruction();}},
  album:()=>setScreen('album'),
  'toggle-reward':data=>{
    const reward=rewardItems.find(item=>item.key===data.reward);
    const p=profile();
    if (!reward||p.stars<reward.stars) return;
    p[reward.key]=!p[reward.key];
    save();
    render();
  },
  fullscreen,
  settings:()=>showOverlay('settings'),
  parents:()=>{gateError=false;showOverlay('gate');},
  pause:()=>showOverlay('pause'),
  dismiss:()=>showOverlay(''),
  'arm-reset':()=>{resetArmed=true;render();},
  'cancel-reset':()=>{resetArmed=false;render();},
  'confirm-reset':()=>{
    const p=state.profiles[parentIndex];
    state.profiles[parentIndex]={...newProfile(p.name,p.avatar),limit:p.limit};
    if (parentIndex===state.active) checkout=null;
    resetArmed=false;
    save();
    render();
  },
  item:data=>item(Number(data.slot)),
  inspect:data=>{inspectedSlot=Number(data.slot);showOverlay('inspect');},
  register:()=>{
    const total=checkout.subtotal;
    speak(text('totalSpoken',spokenMoney(total,settings.language)),settings,['total',total]);
    const register=root.querySelector('.register');
    register.classList.add('register-read');
    setTimeout(()=>register.classList.remove('register-read'),360);
  },
  money:data=>appendMoney(Number(data.value)),
  remove:data=>{checkout.remove(Number(data.index));setFeedback('');hinted=null;render();},
  undo:()=>{checkout.undo();setFeedback('');hinted=null;render();},
  clear:()=>{checkout.clear();setFeedback('');hinted=null;render();},
  speak:instruction, accept, give, hint,
  print:printReceipt,
  next:nextCustomer
};
root.addEventListener('click',event=>{
  const button=event.target.closest('[data-action]');
  if (!button||button.disabled||button.closest('[inert]')) return;
  const compatibilityTouch=event.pointerType==='touch'||event.sourceCapabilities?.firesTouchEvents;
  if (suppressClick || (compatibilityTouch && recentTouch && event.detail && performance.now()-recentTouch.time<400 && Math.hypot(event.clientX-recentTouch.x,event.clientY-recentTouch.y)<8)) return;
  unlockAudio();
  actions[button.dataset.action]?.(button.dataset);
});
root.addEventListener('submit',event=>{
  if (event.target.id!=='parent-gate') return;
  event.preventDefault();
  if (Number(document.querySelector('#gate-answer').value)===43) {
    parentIndex=state.active;resetArmed=false;setScreen('parents');
  } else {gateError=true;showOverlay('gate');document.querySelector('#gate-answer').focus();}
});
root.addEventListener('input',event=>{
  const volume=event.target.dataset.volume;
  if (volume) {
    unlockAudio();
    settings[volume]=Number(event.target.value);
    if (volume==='music') music(settings,true);
    if (volume==='sfx') effect('coin',settings);
    if (volume==='voice') speak(text('correct'),settings,['correct']);
  }
});
root.addEventListener('change',event=>{
  const input=event.target;
  if (input.id==='language') {settings.language=input.value;stopVoice();save();render();}
  if (input.dataset.volume) save();
  if (input.id==='parent-profile') {parentIndex=Number(input.value);resetArmed=false;render();}
  if (input.id==='daily-limit') {
    const p=state.profiles[parentIndex];
    p.limit=Math.round(Math.max(0,Math.min(240,Number(input.value)||0)));
    input.value=p.limit;
    save();
  }
});
document.addEventListener('keydown',event=>{
  if (event.key!=='Escape') return;
  if (overlay&&overlay!=='limit') showOverlay('');
  else if (screen==='game'&&!overlay) showOverlay('pause');
});
root.addEventListener('pointerdown',event=>{
  if (drag || event.button!==0 || !event.isPrimary) return;
  const source=event.target.closest('button[data-action]');
  if (!source||source.disabled||source.closest('[inert]')||(!source.dataset.draggable&&event.pointerType!=='touch')) return;
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,source,clone:null,moved:false};
});
document.addEventListener('pointermove',event=>{
  if (!drag||drag.id!==event.pointerId) return;
  if (Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>7) drag.moved=true;
  if (!drag.clone && drag.moved && drag.source.dataset.draggable) {
    drag.clone=drag.source.querySelector('svg').cloneNode(true);
    drag.clone.classList.add('drag-ghost');
    document.body.append(drag.clone);
    const target=drag.source.dataset.draggable==='money'?'money':checkout.stage;
    root.querySelector(`[data-drop="${target}"]`)?.classList.add('drag-target');
  }
  if (drag.clone) {
    event.preventDefault();
    drag.clone.style.transform=`translate(${event.clientX}px,${event.clientY}px) translate(-50%, -50%)`;
  }
},{passive:false});
function endDrag(event) {
  if (!drag||event.pointerId!==drag.id) return;
  const {clone,source,moved}=drag;
  drag=null;
  root.querySelector('.drag-target')?.classList.remove('drag-target');
  clone?.remove();
  if (event.type!=='pointerup'||overlay) return;
  if (event.pointerType==='touch') {
    recentTouch={time:performance.now(),x:event.clientX,y:event.clientY};
    if (!moved && document.elementFromPoint(event.clientX,event.clientY)?.closest('button')===source) {
      unlockAudio();
      actions[source.dataset.action]?.(source.dataset);
    }
  } else if (clone) {
    suppressClick=true;
    setTimeout(()=>{suppressClick=false;},80);
  }
  if (!clone) return;
  const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-drop]')?.dataset.drop;
  unlockAudio();
  if (target==='money'&&source.dataset.draggable==='money') appendMoney(Number(source.dataset.value));
  if ((target==='scan'||target==='pack')&&source.dataset.draggable==='item'&&checkout.stage===target) item(Number(source.dataset.slot));
}
document.addEventListener('pointerup',endDrag);
document.addEventListener('pointercancel',endDrag);

function tick() {
  const now=Date.now();
  const elapsed=Math.floor(Math.min(5000,now-lastTick)/1000);
  if (!elapsed) return;
  lastTick=now;
  if (screen==='game'&&!overlay&&!document.hidden&&!matchMedia('(orientation: portrait)').matches) {
    const stats=profile().stats;
    stats.seconds+=elapsed;
    stats.days[day()]=(stats.days[day()]??0)+elapsed;
    save();
  }
}
setInterval(()=>{
  tick();
  if (screen==='game'&&!overlay&&limited()) showOverlay('limit');
},3000);
document.addEventListener('visibilitychange',()=>{lastTick=Date.now();if(document.hidden)stopVoice();});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{});
render();
if (storage.temporary) announcer.textContent=text('storage');
