// Rebuild the narration sprites with FFmpeg Flite for English and eSpeak NG for Malay.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const english = {
  scan:'Tap or drag the groceries to the scanner', pay:'Take the payment', change:'Choose money from the drawer',
  think:'Work out how much change to give', exact:'Exact payment. Give the empty tray', pack:'Pack the groceries into the bag',
  receipt:'Print the receipt', done:'Thank you, cashier', correct:'Well done. The change is right', total:'The purchase total is',
  paid:'The customer gives', hint:'Try this money next', over:'That is too much. Try taking some out',
  under:'That is too little. Try adding some', ringgit:'ring it', sen:'sen', and:'and', hundred:'hundred',
};
const malay = {
  scan:'Jom imbas barang pelanggan', pay:'Terima bayaran', change:'Pulangkan baki',
  think:'Berapa baki yang perlu dipulangkan', exact:'Bayaran tepat. Tiada baki. Serahkan dulang kosong', pack:'Masukkan setiap barang ke dalam beg',
  receipt:'Cetak resit', done:'Terima kasih', correct:'Bagus. Baki kamu betul', total:'Jumlah harga ialah',
  paid:'Pelanggan beri', hint:'Cuba wang ini', over:'Baki terlebih. Cuba keluarkan sedikit',
  under:'Baki belum cukup. Cuba tambah lagi', ringgit:'ringgit', sen:'sen', and:'dan',
  puluh:'puluh', belas:'belas', ratus:'ratus', n100:'seratus', n10:'sepuluh', n11:'sebelas'
};
const em=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
const tens=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
const mm=['kosong','satu','dua','tiga','empat','lima','enam','tujuh','lapan','sembilan'];
em.forEach((word,i)=>english['n'+i]=word);
tens.slice(2).forEach((word,i)=>english['n'+(i+2)*10]=word);
mm.forEach((word,i)=>malay['n'+i]=word);

function ffmpeg(args) {
  const result=spawnSync('ffmpeg',['-hide_banner','-loglevel','error',...args],{maxBuffer:8*1024*1024,timeout:20000});
  if(result.status!==0) throw new Error(String(result.stderr));
  return result.stdout;
}
function malaySource(phrase) {
  const dir=mkdtempSync(join(tmpdir(),'cashier-malay-'));
  const file=join(dir,'clip.wav');
  const result=spawnSync(process.env.ESPEAK_BIN||'espeak-ng',['-v','ms','-s','148','-p','54','-w',file,phrase]);
  if(result.status!==0) {
    rmSync(dir,{recursive:true,force:true});
    throw new Error(result.error?.message||String(result.stderr));
  }
  return {dir,args:['-i',file]};
}
const index={};
for (const [language,phrases] of Object.entries({en:english,ms:malay})) {
  const clips=[];
  const positions={};
  let elapsed=0;
  for (const [key,phrase] of Object.entries(phrases)) {
    const source = language==='ms'?malaySource(phrase):{args:['-f','lavfi','-i',`flite=voice=slt:text='${phrase}'`]};
    let clip;
    try {
      clip=ffmpeg([...source.args,'-af','silenceremove=start_periods=1:start_threshold=-48dB:stop_periods=1:stop_duration=0.15:stop_threshold=-48dB','-f','s16le','-ac','1','-ar','16000','-']);
    } finally { if(source.dir) rmSync(source.dir,{recursive:true,force:true}); }
    const duration=clip.length/32000;
    positions[key]=[+(elapsed.toFixed(4)),+(duration.toFixed(4))];
    clips.push(clip,Buffer.alloc(1920));
    elapsed+=duration+.06;
  }
  const dir=mkdtempSync(join(tmpdir(),'cashier-audio-'));
  try {
    const raw=join(dir,'voice.pcm');
    writeFileSync(raw,Buffer.concat(clips));
    ffmpeg(['-y','-f','s16le','-ac','1','-ar','16000','-i',raw,'-codec:a','libmp3lame','-b:a','24k',`assets/voice-${language}.mp3`]);
  } finally { rmSync(dir,{recursive:true,force:true}); }
  index[language]=positions;
}
writeFileSync('voice-index.js','export const voiceIndex = '+JSON.stringify(index,null,2)+';\n');
