import { writeFileSync } from 'node:fs';
import { people, products, shops } from '../catalog.js';
import { denominations } from '../engine.js';

const symbol = (id, body, box = '0 0 120 120') => `<symbol id="${id}" viewBox="${box}">${body}</symbol>`;
const rect = (x,y,w,h,r,fill,extra='') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const circle = (x,y,r,fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const oval = (x,y,rx,ry,fill) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const path = (data,fill,stroke='none',width=1) => `<path d="${data}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const text = (x,y,size,value,fill='#543c35') => `<text x="${x}" y="${y}" text-anchor="middle" fill="${fill}" font-family="Trebuchet MS,sans-serif" font-size="${size}" font-weight="900">${value}</text>`;
const tint = (hex,mix,amount) => '#' + hex.slice(1).match(/../g).map((n,i)=>Math.round(parseInt(n,16)*(1-amount)+mix[i]*amount).toString(16).padStart(2,'0')).join('');
const dark = (colour, amount=.24) => tint(colour,[66,43,52],amount);
const light = (colour, amount=.66) => tint(colour,[255,255,241],amount);
const shadow = oval(60,107,39,7,'#51333324');
const glint = '#fff9dc9e';
const foil = '#fff9e7';
const greens = ['#54834d','#8ab45c','#b4c878'];
const eanLeft=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const eanParity=['AAAAAA','AABABB','AABBAB','AABBBA','ABAABB','ABBAAB','ABBBAA','ABABAB','ABABBA','ABBABA'];
const invert=pattern=>pattern.replace(/[01]/g,bit=>bit==='0'?'1':'0');
function barcode(value) {
  const digits=[...value].map(Number);
  const left=digits.slice(1,7).map((digit,i)=>eanParity[digits[0]][i]==='A'?eanLeft[digit]:[...invert(eanLeft[digit])].reverse().join('')).join('');
  const right=digits.slice(7).map(digit=>invert(eanLeft[digit])).join('');
  const bars=[...('101'+left+'01010'+right+'101')];
  return rect(0,0,46,18,2,'#fffdf2')+
    bars.map((bit,i)=>bit==='1'?rect(3+i*.42,2,.43,i<3||i>=92||(i>=45&&i<50)?9:8,0,'#4e3e39'):'').join('')+
    text(23,15,4,value);
}
const barcodeAt = (x,y,code,scale=.62) => `<g transform="translate(${x} ${y}) scale(${scale})">${barcode(code)}</g>`;

function foodMotif(item,c,d) {
  const {id,shape} = item;
  if (['juice','mango','jam','lychee'].includes(id)) return circle(55,65,12,c)+circle(66,70,9,d)+path('M55 54q0-8 11-8q-1 7-11 8','#588e55')+oval(51,61,4,3,glint);
  if (['milk','soy','yogurt','berryice','wafer'].includes(id)) return path('M46 68q-8-8 5-12q7 4 9 0q11-5 12 4q6 12-25 15z','#fffdf2')+circle(69,59,4,'#f37983')+circle(52,75,4,c);
  if (['sardines','beans','corn'].includes(id)) return oval(60,70,17,9,c)+[0,1,2,3,4].map(i=>oval(46+i*7,66+i%2*4,4,3,d)).join('')+path('M46 58q16-10 29 0','none',d,2);
  if (['rice','flour','biscuits','cereal','cookies','crackers'].includes(id)) return [0,1,2].map(i=>circle(49+i*9,67+i%2*3,8,i===1?d:c)+circle(47+i*9,66+i%2*3,1.3,foil)).join('');
  if (['chocolate','cheese','sandwich','chocice'].includes(id)) return rect(45,57,31,20,4,d)+path('M55 58v18m11-18v18m-20-9h28','none',c,2)+path('M48 60h22','none',glint,2);
  if (shape==='tub') return circle(60,68,13,c)+path('M52 68q4-12 13-8','none',glint,3);
  return path('M44 70q12-16 33-7l-7 13q-13 3-26-6z',c)+path('M50 69q10-9 20-4','none',glint,3);
}

function packageArt(item) {
  const {shape,colour:c,label,barcode:code} = item;
  const d=dark(c), l=light(c), labelSize=label.length>9?7:label.length>7?8:10;
  let body;
  switch(shape) {
    case 'carton':
      body=path('M30 28L41 15h45l9 17v65l-13 9H31Z',d)+path('M31 29h50v76H31Z',c)+path('M31 29L42 17h43l-4 12Z',l)+path('M31 81q22-17 50-7v31H31Z',l)+rect(41,12,43,7,2,d)+rect(64,22,12,7,2,foil)+rect(33,32,3,63,1,glint);
      break;
    case 'bottle':
    case 'oil':
      body=path('M51 21h18v13q0 5 11 12q8 5 8 17v29q0 12-10 13H42q-10-1-10-13V63q0-9 8-15q11-7 11-14z',l)+path('M34 60q10-8 24-3q17 5 28-1v38q0 9-10 10H44q-10-1-10-12z',c)+path('M43 48q-8 7-6 29v14','none',glint,4)+rect(34,53,52,30,5,d)+rect(38,56,44,25,5,foil)+rect(49,16,22,13,3,d)+path('M53 19v7m5-7v7m6-7v7','none',glint,1.4);
      return body+text(60,72,labelSize,label)+barcodeAt(50,87,code,.55)+path('M43 97h32','none',glint,2);
    case 'can':
    case 'jar':
      body=rect(31,33,58,66,9,c)+oval(60,98,28,6,d)+rect(31,43,58,46,3,l)+path('M37 45v43','none',glint,4)+oval(60,34,29,8,shape==='can'?'#b9a39d':d)+oval(60,32,25,5,shape==='can'?'#efe3d4':c)+oval(62,32,9,3,shape==='can'?'#a38279':l)+path('M84 49v39','none',d,3);
      break;
    case 'tub':
    case 'cup':
      body=path('M24 44h72l-8 48q-4 11-28 12q-24-1-28-12z',c)+path('M30 60q25-9 60 0l-5 29q-23 12-50 0z',l)+oval(60,46,37,11,d)+oval(60,40,36,8,c)+oval(60,38,30,4,l)+path('M37 54l6 35','none',glint,3);
      return body+text(60,68,labelSize,label)+barcodeAt(48,82,code,.54)+path('M46 96q14 5 29 0','none',glint,2);
    case 'bread':
      body=path('M51 16l-6-7q11-6 31 1l-6 8l16 12q12 15 13 51l-8 22H28q-10-6-9-28q3-35 22-47z','#f3d7a4')+path('M37 42q16-10 33-7q18 8 21 49l-6 15H34q-12-4-10-23q1-18 13-34z','#bd7747')+path('M39 46q18-15 33-8q13 15 15 45l-8 12H38q-12-4-11-16q0-22 12-33z',l)+path('M30 40q13-13 25-15m-16 8q-15 21-14 46m55-42q14 18 16 47','none','#fff5d9b8',3)+path('M25 58q35-13 66-3l4 21q-34-12-72 4z',c)+rect(51,16,20,5,2,d);
      return body+text(59,68,labelSize,label)+barcodeAt(48,84,code,.62);
    case 'eggs':
      return path('M14 66l16-18h59l17 18l-7 28l-13 9H33L19 92z','#b48164')+[0,1,2,3,4,5].map(i=>oval(37+(i%3)*22,52+Math.floor(i/3)*16,12,17,i%2?'#f2c698':'#dfa977')).join('')+path('M12 68l16 2l11 11l10-8h22l10 8l11-11l16-2l-7 25l-16 13H35L19 92z',c)+path('M19 72l19 15h44l20-15L95 94l-12 7H35L23 91z',l)+text(61,94,9,label)+barcodeAt(28,94,code,.42);
    case 'pouch':
    case 'sack':
      body=path('M24 19l7 13l-4 34l-6 31l9 7h60l8-8l-7-33l-2-31l6-13z',d)+path('M30 24h60l-5 19l6 47q-30 12-62 1l6-51z',c)+path('M33 48q25-14 54-2l3 30q-27 10-59 1z',l)+path('M28 22h63m-61 77h60M37 32l-4 22m51 15l6 17','none',glint,2);
      break;
    default:
      body=path('M26 27l12-10h56v75l-11 10H26z',d)+path('M27 27l13-9h54l-12 9z',l)+rect(26,27,56,75,3,c)+path('M30 49q24-15 48 0v31q-21 10-48 0z',l)+path('M30 31v64m55-64l5-5','none',glint,2);
      if(shape==='bar'||shape==='sandwich') body=`<g transform="rotate(-12 60 60) translate(0 15) scale(1 .78)">${body}</g>`;
      break;
  }
  return body+text(58,53,labelSize,label)+foodMotif(item,c,d)+barcodeAt(45,84,code,.62);
}

function produceArt(item) {
  const {shape,colour:c}=item;
  const d=dark(c), l=light(c);
  const leaf=path('M57 39Q59 22 83 22q-5 19-26 17Z',greens[1])+path('M58 36l17-10','none',greens[0],2);
  const stem=path('M60 47q-4-16 3-27','none','#74483b',5);
  const speckles=Array.from({length:14},(_,i)=>circle(39+i*11%44,57+i*13%30,i%2?1.1:1.5,d)).join('');
  switch(shape) {
    case 'apple':
    case 'tomato':
      return path('M58 42Q35 29 23 50Q10 76 35 99q13 12 25 2q14 10 29-3q22-23 12-49q-9-18-43-7Z',d)+path('M57 42q-24-10-33 11q-7 25 16 44q10 7 20 0q14 5 23-4q18-18 12-40q-6-18-38-11Z',c)+oval(35,56,8,11,glint)+(shape==='tomato'?path('M60 34l10 9l17 1l-13 7l4 6l-17-5l-18 6l6-11l-13-4l18-3z',greens[0]):stem+leaf);
    case 'citrus':
      return circle(60,71,36,d)+circle(58,67,33,c)+oval(41,53,8,9,glint)+speckles+leaf;
    case 'banana':
      return path('M18 72q22 29 58 20q23-8 20-55l8-12l-7-7l-13 14q-4 38-27 42q-19 3-33-11z',d)+path('M12 62q32 28 61 11q15-12 17-41l7-11l-9-5l-10 14q-4 32-27 34q-19 0-30-12z',c)+path('M24 64q42 24 62-23M39 85q30 16 48-11','none',l,3)+path('M15 60l10 6m67-45l7 4','none','#80694a',4);
    case 'carrot':
      return path('M59 40q-12-20-4-27q9 7 11 21q2-22 15-25q8 10-9 30q13-13 26-9q-1 12-26 19z',greens[0])+path('M48 45q18-14 31 1q7 14-42 59q-10 6-6-7q2-42 17-53z',c)+path('M49 53l-9 23m15-15l16 3m-27 9l12 4m-17 9l8 3','none',d,3);
    case 'leaf':
      return [0,1,2,3,4,5,6].map(i=>`<g transform="rotate(${26*i-78} 60 92)">${path('M59 100Q45 86 39 68q-10-11 0-17q-6-12 9-16q14-20 26 0q16 7 11 22q4 14-10 24z',i%2?c:greens[2],greens[0],1.6)}${path('M59 88V47m1 20l11-9m-12 6l-10-8','none',greens[0],2)}</g>`).join('');
    case 'melon':
      return path('M21 49h78q-3 47-39 54Q24 97 21 49Z','#5d8f55')+path('M25 51h70q-5 38-35 45Q31 90 25 51Z','#f4e4ba')+path('M30 52h60q-6 34-30 39q-25-6-30-39Z',c)+[40,50,60,70,80].map((x,i)=>oval(x,63+i%2*11,1.9,4,'#6f4340')).join('');
    case 'mango':
    case 'pear':
      return path(shape==='pear'?'M56 31q16-6 23 19q5 10 14 20q12 34-30 37q-40 2-40-22q-1-12 14-30q8-21 19-24z':'M49 36q27-11 43 6q20 30 0 48q-20 21-48 12q-28-8-22-35q3-16 27-31z',c)+oval(42,63,8,12,glint)+leaf+stem;
    case 'grapes':
      return leaf+[[42,51],[64,48],[82,53],[36,69],[58,69],[78,70],[45,86],[68,88],[58,100]].map(([x,y],i)=>circle(x,y,13,i%2?c:d)+oval(x-4,y-4,4,3,glint)).join('');
    case 'dragon':
      return path('M30 44l11 3l12-14l12 6l17-7l2 16l16 7l-9 13l7 16l-15 7l-7 12l-19-4l-14 7l-8-12l-16-8l8-15l-7-14z',d)+oval(60,70,30,33,c)+path('M37 60l-8-13l17 7m33 9l18-6l-14 15M63 45l4-9l6 15m-21 37l-8 14l17-12','none',greens[1],4);
    case 'pineapple':
      return path('M50 45q-21-14-16-23q8 3 18 13q-9-24 1-24l9 22l7-24q12-3 5 19l15-6q-1 16-19 24Z',greens[0])+rect(32,39,56,65,22,c)+path('M34 60l36 41m-29-56l44 47m-26-52l26 31M34 78l36-36m-27 53l43-43m-27 51l27-29','none',d,2.7);
    default:
      return path('M22 83L73 35q16-12 26 3q9 15-5 26l-47 35q-23 14-29-1q-4-7 4-15z',c)+path('M27 89l50-44','none',glint,5)+speckles;
  }
}

function treatArt({shape,colour:c}) {
  const d=dark(c),l=light(c);
  switch(shape){
    case 'muffin':return path('M30 64h60l-10 35H40z',c)+path('M36 69l8 27m3-27l6 29m4-29l4 29m8-29l-2 29m13-29l-6 28','none',d,2)+path('M25 65q-6-10 5-17q0-12 14-16q9-14 22-9q14 1 19 16q16 5 12 23q-8 14-72 3z','#dda066')+circle(45,47,4,d)+circle(64,37,4,d)+circle(79,51,5,d)+oval(39,40,4,5,glint);
    case 'croissant':return path('M12 85q4-40 30-53q22-12 44 5q18 17 22 43q-12-14-30-12q-18-6-39 0q-18 3-27 17z',c)+path('M32 67q-5-14 13-31m5 30q-5-22 10-36m9 36q11-14 0-36m14 39q7-11 0-27','none',d,5)+path('M27 65q10-30 42-30','none',glint,3);
    case 'cake':return path('M19 66l44-32l38 15l-2 39l-49 18l-31-13z',d)+path('M18 64l31 13l52-26l-38-18z',l)+path('M19 74l31 13l50-24m-79 21l29 13l49-23','none','#fff2bd',5)+circle(60,49,6,'#ef9886');
    case 'pop':return rect(56,80,9,28,4,'#c89461')+rect(36,21,48,67,22,c)+path('M48 40v30m13-36v38m12-30v27','none',l,4);
    default:return path('M33 63h54L62 108z','#db9d57')+path('M40 66l30 27m-19-26l26 17m-13-17l18 8m-8-8l-24 18m30-16l-25 26','none','#b97948',1.8)+path('M34 67q-15-9 1-24q1-24 26-27q22 0 25 28q20 20-1 23z',c)+path('M46 39q3-11 16-13','none',l,5);
  }
}

function toyArt({shape,colour:c}) {
  const d=dark(c),l=light(c);
  switch(shape){
    case 'bear':
    case 'doll': return circle(38,33,14,d)+circle(82,33,14,d)+oval(60,78,27,29,c)+oval(34,86,12,17,d)+oval(86,86,12,17,d)+circle(60,49,29,c)+oval(60,57,15,10,l)+circle(49,46,3,'#4f3535')+circle(71,46,3,'#4f3535')+oval(60,53,5,3,d)+path('M54 60q6 6 12 0','none',d,2)+path('M53 76l-8-9v16zm13 0l9-9v16z','#ed827e');
    case 'ball': return circle(60,64,41,d)+circle(58,61,37,c)+path('M26 56q26 16 52-24q14 11 17 22q-32 37-66 20z',l)+oval(43,41,9,5,glint);
    case 'kite':return path('M60 76q-12 19 14 23t-8 12','none',d,3)+path('M60 12l36 28l-36 50L24 40z',c)+path('M60 12v78L24 40z',l)+path('M60 12l36 28H24z','#f6c973')+path('M60 12v78M24 40h72','none',d,2);
    case 'duck':return path('M23 69q17 7 24-2q-11-30 7-40q25-10 31 16l16 4q8 5-1 12l-16 4q20 30-20 37Q27 103 18 82z',c)+path('M83 46l19 3q7 8-17 13z','#e78a49')+circle(72,44,3,d)+oval(58,81,18,9,l);
    case 'blocks':return rect(19,61,39,39,5,c)+rect(62,61,39,39,5,'#f4ab73')+rect(41,21,40,39,5,'#a6be7e')+text(39,89,22,'A',l)+text(81,89,22,'B',foil)+text(61,49,22,'C',foil);
    case 'drum':return rect(24,39,72,55,12,c)+oval(60,92,36,9,d)+path('M29 50l14 37l16-35l17 35l15-37','none',l,4)+oval(60,43,37,12,d)+oval(60,40,33,8,l)+path('M41 42l38-26m-33-1l30 24','none','#9c654c',5);
    default:return path(shape==='car'?'M17 76L22 62l19-5l11-18h26l14 19l13 8v24H16z':'M18 55h23V29h32v18h12v15h17v28H18z',c)+rect(52,45,23,15,3,l)+rect(21,75,80,14,3,d)+circle(37,90,13,'#594758')+circle(83,90,13,'#594758')+circle(37,90,6,l)+circle(83,90,6,l);
  }
}

const packages = new Set(['carton','bottle','oil','can','jar','tub','cup','bread','eggs','box','pouch','sack','bar','sandwich']);
const treats = new Set(['muffin','croissant','cake','pop','cone']);
const productArt = products.map(item => {
  const rendered = packages.has(item.shape) ? packageArt(item) : (treats.has(item.shape) ? treatArt(item) : item.shops.includes('toy') ? toyArt(item) : produceArt(item)) + barcodeAt(76,94,item.barcode,.5);
  return symbol(item.id, shadow+rendered);
});

function face(person,cashier) {
  const {skin,hair,shirt,style,scarf} = person;
  const sd=dark(skin,.27);
  const prefix=`${cashier?'cashier':'person'}-${person.id}`;
  const shade=(key,top,bottom)=>`<linearGradient id="${prefix}-${key}" x1="0" y1="0" x2=".25" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;
  const fill=key=>`url(#${prefix}-${key})`;
  const young=['nina','jo','sara','mei'].includes(person.id);
  const head=style==='hijab'
    ? path('M45 89Q37 61 53 35Q73 6 105 8q47-1 57 45l7 50l-12 34h-34l-11-18l-24 20H50l-10-20z',fill('scarf'))+path('M47 78q16-34 54-46q37 6 61 37q-7-49-41-53q-45-11-74 62z',light(scarf,.27))
    : path('M45 88Q34 42 57 22q17-16 43-15q50-4 64 38l-8 46z',hair)
    + (style==='buns'?circle(52,26,19,hair)+circle(148,26,19,hair):style==='curls'?[0,1,2,3,4].map(i=>circle(50+i*24,27-i%2*12,16,hair)).join(''):'');
  const fringe=style==='hijab'?'':path(style==='bob'?'M43 78q-5-48 32-60q48-19 74 17q17 20 13 63q-9-16-13-34q-35-7-57-29q-14 28-43 34l-3 21z':style==='crop'?'M45 77q-9-41 22-56q26-13 61-7q31 8 32 55q-20-3-30-26q-35 23-80 23z':'M46 78Q34 33 65 24q28-17 58-8q34 10 38 58l-12-12q-14-3-25-22q-30 19-65 16l-7 21z',hair)+path('M58 38q17-18 46-17','none',light(hair,.16),4);
  const eyes=[74,126].map(x=>oval(x,80,7,9,'#503435')+circle(x-2,77,2.1,'#fff9e7')+path(`M${x-9} 66q9-6 18 0`,'none',dark(sd,.44),2.5)).join('');
  const apron=cashier?path('M66 142l13-3l5 32h32l7-32l12 3l9 66H56z','#8daf8d')+path('M74 179h52v23H74z','#aac8a1')+rect(111,157,22,10,3,'#fff0d0')+text(122,164,5,person.name)+path('M71 175h58m-58 29h58','none','#c7daaf',1.2)+circle(81,171,2.5,'#e6d096')+circle(119,171,2.5,'#e6d096'):path('M73 139q27 24 56 0','none',light(shirt,.48),5);
  return symbol(prefix,
    `<defs>${shade('skin',light(skin,.19),skin)}${shade('shirt',light(shirt,.14),dark(shirt,.16))}${shade('scarf',light(scarf||shirt,.18),dark(scarf||shirt,.13))}</defs>`+
    oval(100,208,75,9,'#4328241c')+
    path('M29 207l9-41q5-18 32-24l20-9h20l20 9q28 3 34 25l7 40z',fill('shirt'))+
    path('M31 208q-4-23 8-37q9-9 18 3l-3 34zm138 0q5-23-8-37q-9-9-18 3l3 34z',skin)+
    rect(87,114,26,31,10,sd)+head+oval(48,86,10,14,skin)+oval(152,86,10,14,skin)+
    path(young?'M51 56Q65 32 100 32q35 0 49 24v37q-3 39-49 44q-46-5-49-44z':'M51 54Q66 31 100 30q34 1 49 24v40q-3 44-49 48q-44-4-49-48z',fill('skin'))+
    path('M51 91q9 38 49 43q38-4 49-43q1 43-49 50q-50-6-49-50Z',sd)+fringe+
    oval(64,95,9,4,'#eb8f7a')+oval(136,95,9,4,'#eb8f7a')+eyes+
    [0,1,2].map(i=>circle(61+i*3,92+i%2*2,.65,dark(skin,.25))+circle(133+i*3,92+i%2*2,.65,dark(skin,.25))).join('')+
    path('M100 84q-5 7 0 9','none',sd,2.5)+path('M87 104q13 8 26 0q-1 15-13 15q-10-1-13-15Z','#774742')+path('M91 106q10 4 18 0v4H91Z','#fff1dd')+
    (style==='hijab'?path('M46 89q8 29 30 39q23 10 42 0q21-10 34-34q-4 33-22 44q-23 19-62 1Z',dark(scarf,.1)): '')+apron,
    '0 0 200 214');
}

function cash(value) {
  if(value<100){
    const gold=value===20||value===50;
    const c=gold?'#edc365':'#d9d9d5', rim=gold?'#aa7939':'#858897', ink=gold?'#775728':'#515660';
    const size={5:.81,10:.9,20:.96,50:1}[value];
    return symbol(`money-${value}`,`<g transform="translate(50 43) scale(${size}) translate(-50 -43)">`+oval(51,57,34,30,'#38262655')+circle(50,46,34,rim)+circle(50,43,32,c)+circle(50,43,27,light(c,.35))+
      `<circle cx="50" cy="43" r="26" fill="none" stroke="${rim}" stroke-width="1.7" stroke-dasharray="1 2"/>`+
      path('M26 49q-4-21 12-27m35 15q2 16-13 26','none',c,2)+text(50,47,23,value,ink)+text(50,60,8,'SEN',ink)+text(50,28,5,'MALAYSIA',ink)+'</g>','0 0 100 82');
  }
  const colors={100:'#6eaee4',500:'#7cbb8b',1000:'#dd8185',2000:'#f4aa6b',5000:'#72bdaf',10000:'#ac91c6'};
  const c=colors[value], d=dark(c,.4),l=light(c,.55);
  const width={100:.85,500:.88,1000:.90,2000:.94,5000:.97,10000:1}[value];
  return symbol(`money-${value}`,`<g transform="translate(80 0) scale(${width} 1) translate(-80 0)">`+rect(4,8,152,73,7,'#352a2f55')+rect(3,4,154,73,7,c)+rect(7,8,146,65,5,l,`stroke="${d}" stroke-width="1.2"`)+
    Array.from({length:7},(_,i)=>path(`M8 ${26+i*5}q37-32 77 0t66-7`,'none',c,1)).join('')+
    oval(112,43,23,25,c)+oval(112,43,19,21,l)+path('M98 55q3-9 10-9v-6q-5-3-4-10q4-6 10-4q7 2 6 10l3 4l-5 2v5q7 1 10 8Z',d)+path('M103 31q-1-8 11-9q9 2 8 9z',d)+
    text(44,21,7,'MALAYSIA',d)+text(47,48,25,`RM${value/100}`,d)+text(47,62,7,'PLAY MONEY',d)+text(133,68,5,'EDUCATIONAL',d)+
    path('M143 17l4 4l-4 4l-4-4z',d)+'</g>','0 0 160 84');
}

function shopDetails(shop) {
  const drawn=(id,x,y,size)=>`<use href="#${id}" x="${x}" y="${y}" width="${size}" height="${size}"/>`;
  if (shop.id==='bakery') {
    return rect(502,104,120,82,8,'#795247')+rect(513,115,98,56,4,'#513e3d')+
      oval(562,144,34,22,'#f1c57a')+drawn('croissant',535,111,56)+drawn('muffin',582,155,42)+rect(531,175,62,8,3,'#bf8c60');
  }
  if (shop.id==='ice') {
    return rect(473,206,165,99,13,'#c3a5d1')+rect(481,212,149,42,10,'#d7eae8')+
      [485,524,567,602].map((x,i)=>drawn(['vanilla','berryice','pandanice','chocice'][i],x,210,36)).join('')+
      path('M482 253h147m-83-37v34','none','#9dbdb9',3)+drawn('cone',523,249,51)+drawn('pop',575,252,43);
  }
  if (shop.id==='fruit') {
    return [166,215,264].map((y,i)=>path(`M480 ${y}h163l-12 42H490Z`,'#bd906b')+
        [484,522,558,595].map((x,j)=>drawn([['banana','orange','mango','pineapple'],['apple','pear','grapes','dragon'],['melon','tomato','lime','carrot']][i][j],x,y-14,45)).join('')+
        rect(486,y+23,148,12,4,'#dda77c')).join('');
  }
  if (shop.id==='toy') {
    return path('M476 95q80 55 165 0','none','#6b8595',2)+
      ['#e98e8f','#edd277','#9bc0a6','#bc9ad0','#e6aa78'].map((c,i)=>path(`M${486+i*29} ${105+Math.round(Math.sin(i*Math.PI/4)*20)}l24 8l-16 18Z`,c)).join('')+
      drawn('kite',530,118,71)+drawn('bear',477,185,86)+drawn('train',539,206,95);
  }
  if (shop.id==='supermarket') {
    return rect(479,122,162,184,11,'#69a6a0')+rect(485,132,151,160,8,'#ecf1e8')+
      [140,185,230].map((y,i)=>[488,533,580].map((x,j)=>drawn([['water','lychee','juice'],['cheese','yogurt','milk'],['tea','soy','vanilla']][i][j],x,y,50)).join('')+rect(486,y+42,149,5,2,'#9ec6bc')).join('')+
      path('M558 134v161m5-91h9m-26 0h9','none','#55938e',3);
  }
  return '';
}

function shopArt(shop, index) {
  const row = (y,start,count,spacing) => {
    const items=products.filter(item=>item.shops.includes(shop.id));
    return Array.from({length:count},(_,i)=>`<use href="#${items[(i*7+y+index)%items.length].id}" x="${start+i*spacing}" y="${y}" width="63" height="63"/>`).join('');
  };
  const trim=dark(shop.colour,.29), bright=light(shop.colour,.48);
  return symbol(`shop-${shop.id}`,
    rect(0,0,660,380,0,shop.wall)+rect(0,304,660,76,0,'#e9c1a1')+path('M0 340h660M0 367h660m-550-61l-50 74m180-74l-23 74m97-74v74m89-74l26 74m89-74l53 74','none','#d7aa91',2)+
    rect(0,0,660,50,0,trim)+Array.from({length:12},(_,i)=>path(`M${55*i} 0h55v42q-28 19-55 0z`,i%2?bright:shop.colour)).join('')+
    rect(18,84,150,226,14,trim)+rect(26,94,134,199,9,bright)+rect(190,89,271,223,14,'#ae775b')+rect(198,99,255,200,8,'#f1d2a5')+
    row(99,27,3,42)+row(157,27,3,42)+row(215,27,3,42)+row(99,198,6,40)+row(157,198,6,40)+row(215,198,6,40)+
    [154,211,269].map(y=>rect(21,y,144,8,3,trim)+rect(192,y,269,8,3,'#ba8762')).join('')+
    rect(486,85,154,162,16,'#bf9276')+rect(491,90,144,150,12,'#e5f0e0')+circle(594,122,20,'#fae4a7')+
    path('M491 197q30-36 69-14q35-43 75-12v69H491Z','#a9c9a2')+path('M564 90v155m-73-77h144','none','#bf9276',7)+
    path('M482 260h157l-11 54H493Z',trim)+row(228,484,4,39)+rect(485,270,150,19,4,bright)+
    shopDetails(shop)+rect(240,43,180,41,12,'#fff0d2',`stroke="${trim}" stroke-width="3"`)+text(330,69,16,shop.en.toUpperCase(),trim)+
    path('M627 310q-22-32-41-30q12-22 36 7q3-21 7-48q21 7 8 49q15-20 23-16v31Z','#72966b')+path('M608 307h50l-8 36h-32z','#c37f67'),
    '0 0 660 380');
}

const ui = [
  symbol('logo',path('M24 44h72l-6 58H30z','#e9ac74')+path('M30 46h60l-4 45H34z','#f9cc9b')+path('M42 48V34a18 18 0 0 1 36 0v14','none','#825046',6)+path('M60 55l5 10l11 2l-8 8l2 11l-10-5l-10 5l2-11l-8-8l11-2z','#ed9069')+path('M33 51l4 25','none','#ffe3b0',4)),
  symbol('basket',path('M15 58h90l-13 42H28z','#c6755a')+path('M13 59h94v11H13z','#e3936f')+path('M39 57l13-22m29 22L68 35M34 74l6 18m12-18l2 18m14-18l-2 18m20-18l-6 18','none','#f7c59c',4)),
  symbol('bag',path('M25 37h70l9 68H16z','#bc805a')+path('M25 37h59l5 68H16z','#e6b782')+path('M43 47V34q0-17 17-17q16 0 16 17v13','none','#8f634e',5)+path('M27 51l-6 47M82 49l4 50','none','#f2cba0',2)+circle(57,75,13,'#a4b384')+path('M51 76l5 5l7-11','none','#fff4d7',3)),
  symbol('scanner',path('M12 70h95l12 18v9H4v-9Z','#5b5557')+path('M12 70h95l11 17H4Z','#827679')+rect(26,73,68,11,6,'#442f40')+rect(35,77,49,3,2,'#f3908a')+path('M11 90h101','none','#a29898',2)+circle(104,78,3,'#96c784')),
  symbol('register',path('M16 79h88l13 22v12H3v-12Z','#7b6968')+path('M16 79h88l13 21H4Z','#a69188')+rect(24,86,71,10,3,'#66575a')+path('M29 90h60','none','#cec2a1',2)+path('M40 71h41v12H40z','#5e5656')+rect(14,19,93,54,11,'#5b5156')+rect(20,24,81,40,7,'#8eae92')+rect(24,28,73,32,5,'#304e47')+path('M25 29h66L65 58H25z','#3e6256')+circle(96,67,2,'#c4d79a')),
  symbol('receipt',path('M33 16h54v91l-7-6l-7 6l-7-6l-7 6l-7-6l-7 6l-7-6l-5 6z','#fff1d9','#c18b72',3)+path('M45 35h30m-30 13h30m-30 13h24m-24 14h30m-30 13h17','none','#b89680',2.3)),
  symbol('star',path('M60 9l15 31l35 5l-25 25l6 35l-31-16l-31 16l6-35l-25-25l35-5Z','#f4bc5e','#c88a48',5)+path('M47 44l13-27l8 18M26 48l15-3','none','#fff0b7',5)),
  symbol('bow',path('M53 51Q22 9 16 35q-7 32 9 40q11 7 31-15m11-9q31-42 37-16q7 32-9 40q-11 7-31-15L87 96l-16-3l-11 8l-5-37l-13 35l-10-10l-14 3z','#e68da7')+circle(60,55,13,'#f4aec1')),
  symbol('plant',path('M58 79q-34-24-46-18q2-30 21-22q17 7 25 25q-12-37-4-52q26 9 12 48q24-35 43-18q-5 22-44 37Z','#8cb37d')+path('M31 73h58l-8 35H40Z','#da957d')+path('M31 75h58v9H31Z','#eba98c')),
  symbol('badge',path('M40 68l-9 37l24-12l6 15l12-35z','#ce7662')+circle(59,48,36,'#d0a16a')+circle(59,46,30,'#f7dd93')+path('M59 25l6 14l16 1l-12 10l4 16l-14-8l-14 8l4-16l-12-10l16-1Z','#ce875e')),
  symbol('bunting',path('M5 18q56 42 110 0','none','#88604c',3)+path('M14 24l21 11l-16 17z','#e38685')+path('M39 37l23 3l-12 24z','#eaaa68')+path('M65 40l24-7l-6 28z','#8db798')+path('M91 33l21-13l-1 28z','#a894c6'),'0 0 120 75'),
  symbol('phone',rect(31,13,58,94,12,'#9f6f62')+rect(37,22,46,68,4,'#ffe4b2')+circle(60,98,3,'#ffe4b2')+path('M14 53q-5 38 16 45m-2-13l3 14l-14-1','none','#d18e74',4))
];

const all = [...productArt, ...people.flatMap(person=>[face(person,false),face(person,true)]), ...denominations.map(cash), ...shops.map(shopArt), ...ui];
writeFileSync(new URL('../assets/art.svg',import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg">${all.join('\n')}</svg>\n`);
const icon = size => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 120 120">${rect(0,0,120,120,26,'#f9dfb7')}${circle(60,60,43,'#edac90')}${ui[0].replace('<symbol id="logo" viewBox="0 0 120 120">','<g>').replace('</symbol>','</g>')}</svg>`;
writeFileSync(new URL('../assets/icon.svg',import.meta.url), icon(512));
