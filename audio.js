import { voiceIndex } from './voice-index.js';

let context;
let timer;
let narrator;
const clips = new Map();
let sequence = 0;
const sound = {
  scan:[[1540,0,.075],[1915,.085,.065]], drawer:[[100,0,.10],[66,.11,.18],[152,.21,.09]],
  coin:[[1910,0,.08],[2670,.035,.105]], note:[[347,0,.045],[289,.03,.07]],
  pack:[[211,0,.085],[244,.06,.11]], receipt:[[162,0,.06],[166,.07,.08],[182,.16,.11],[261,.28,.065]],
  happy:[[523,0,.14],[659,.12,.14],[784,.24,.16],[1047,.37,.26]]
};
function tone(hz, delay, duration, volume, type='sine') {
  if (!context || !volume) return;
  const oscillator=context.createOscillator();
  const envelope=context.createGain();
  const time=context.currentTime+delay;
  oscillator.type=type;
  oscillator.frequency.value=hz;
  envelope.gain.setValueAtTime(0.001,time);
  envelope.gain.linearRampToValueAtTime(volume,time+.015);
  envelope.gain.exponentialRampToValueAtTime(.001,time+duration);
  oscillator.connect(envelope).connect(context.destination);
  oscillator.start(time);
  oscillator.stop(time+duration);
}
export function unlockAudio() {
  const AudioContext=window.AudioContext ?? window.webkitAudioContext;
  if (AudioContext) {
    context ??= new AudioContext();
    if (context.state==='suspended') context.resume().catch(()=>{});
  }
}
export function effect(name, prefs) {
  const notes=sound[name]??[];
  for (const [hz, offset, length] of notes) tone(hz,offset,length,prefs.sfx*.22,name==='scan'?'sine':'triangle');
}
export function music(prefs, playing) {
  clearInterval(timer);
  if (!playing || !prefs.music) return;
  const phrase=[392,0,494,523,0,659,587,0,440,0,523,587,0,659,523,0];
  let index=0;
  timer=setInterval(()=>{
    if (document.hidden) return;
    const beat=index++%phrase.length;
    if (phrase[beat]) tone(phrase[beat],0,.32,prefs.music*.08);
    if (beat%4===0) tone([196,165,220,175][beat/4],0,.85,prefs.music*.11);
  },280);
}
export function stopVoice() {
  sequence++;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  if (narrator) {
    try { narrator.stop(); } catch {}
  }
  narrator = undefined;
}
const msSmall=['kosong','satu','dua','tiga','empat','lima','enam','tujuh','lapan','sembilan','sepuluh','sebelas'];
function numberMS(n) {
  if (n<12) return msSmall[n];
  if (n<20) return `${msSmall[n-10]} belas`;
  if (n<100) return `${msSmall[Math.floor(n/10)]} puluh${n%10?' '+numberMS(n%10):''}`;
  return `${n<200?'seratus':numberMS(Math.floor(n/100))+' ratus'}${n%100?' '+numberMS(n%100):''}`;
}
export function spokenMoney(value,lang) {
  const ringgit=Math.floor(value/100), sen=value%100;
  const number=lang==='ms'?numberMS:n=>n;
  return [ringgit?`${number(ringgit)} ringgit`:'',sen||!ringgit?`${number(sen)} sen`:''].filter(Boolean).join(lang==='ms'?' dan ':' and ');
}
function numbers(n, lang) {
  if (lang === 'ms') {
    if (n<12 || n===100) return ['n'+n];
    if (n<20) return ['n'+(n-10),'belas'];
    if (n<100) return ['n'+Math.floor(n/10),'puluh',...(n%10?numbers(n%10,lang):[])];
    return [...(n<200?['n100']:[...numbers(Math.floor(n/100),lang),'ratus']),...(n%100?numbers(n%100,lang):[])];
  }
  if (n<20) return ['n'+n];
  if (n<100) return ['n'+(n-n%10),...(n%10?numbers(n%10,lang):[])];
  return [...numbers(Math.floor(n/100),lang),'hundred',...(n%100?numbers(n%100,lang):[])];
}
function amountTokens(amount,lang) {
  const ringgit=Math.floor(amount/100), sen=amount%100;
  return [...(ringgit?[...numbers(ringgit,lang),'ringgit']:[]),...(ringgit&&sen?['and']:[]),...(sen||!ringgit?[...numbers(sen,lang),'sen']:[])];
}
function clipsFor(locale) {
  if (!clips.has(locale)) {
    const decoded=fetch(new URL(`./assets/voice-${locale}.mp3`,import.meta.url))
      .then(response=>response.arrayBuffer()).then(buffer=>context.decodeAudioData(buffer))
      .catch(()=>{ clips.delete(locale); return null; });
    clips.set(locale, decoded);
  }
  return clips.get(locale);
}
export function speak(message, prefs, tokens=[]) {
  stopVoice();
  if (!prefs.voice) return;
  const locale=prefs.language;
  const voice=window.speechSynthesis?.getVoices().find(v=>v.localService && v.lang.toLowerCase().startsWith(locale));
  if (voice) {
    const utterance=new SpeechSynthesisUtterance(message);
    utterance.voice=voice;
    utterance.lang=voice.lang;
    utterance.rate=.86;
    utterance.volume=prefs.voice;
    speechSynthesis.speak(utterance);
    return;
  }
  if (!context || !tokens.length) return;
  const id=sequence;
  clipsFor(locale).then(buffer=>{
    if (!buffer || sequence!==id) return;
    const files=tokens.flatMap(token=>typeof token==='number'?amountTokens(token,locale):[token]);
    const volume=context.createGain();
    volume.gain.value=prefs.voice;
    volume.connect(context.destination);
    const next=()=>{
      if (sequence!==id || !files.length) { volume.disconnect(); return; }
      const bounds=voiceIndex[locale][files.shift()];
      if (!bounds) { next(); return; }
      narrator=context.createBufferSource();
      narrator.buffer=buffer;
      narrator.connect(volume);
      narrator.onended=next;
      narrator.start(0,...bounds);
    };
    next();
  });
}
