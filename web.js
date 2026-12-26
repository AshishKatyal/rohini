// Lets the app run on any website: voice and saving pictures use the browser's own features.
// There is no AI here, so questions are answered by the app's built-in guide.
window.claude={use:async name=>({dictation:mic,tts:voice,downloads:()=>({save:async({filename,data})=>{const a=document.createElement('a'),u=URL.createObjectURL(data);a.href=u;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(u),5000)}})})[name]?.()??null};
function mic(){const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return null;const h={};let r=null;const tell=(state,reason)=>h.state?.({state,reason});
  return{onPartial:f=>h.partial=f,onFinal:f=>h.final=f,onState:f=>h.state=f,
    start:({language}={})=>new Promise((ok,no)=>{const me=r=new R;let live=false,why='stopped';me.lang=language==='hi'?'hi-IN':language||'en-IN';me.continuous=me.interimResults=true;tell('starting');
      me.onstart=()=>{live=true;tell('listening');ok()};
      me.onresult=e=>{let g='';for(let i=e.resultIndex;i<e.results.length;i++){const x=e.results[i];x.isFinal?h.final?.({text:x[0].transcript+' '}):g+=x[0].transcript}h.partial?.({text:g})};
      me.onerror=e=>{why=({'not-allowed':'not_granted','service-not-allowed':'not_granted','no-speech':'stopped',aborted:'stopped','language-not-supported':'unavailable','audio-capture':'unavailable'})[e.error]||'failed'};
      me.onend=()=>{if(r===me)r=null;if(live)tell('idle',why);else no({code:why})};
      try{me.start()}catch{r=null;no({code:'failed'})}}),
    stop:async()=>{r?.stop()}}}
function voice(){const s=window.speechSynthesis;if(!s)return null;let on=()=>{},left=0,run=0;
  return{onState:f=>on=f,
    add:async lines=>{const mine=run;for(const{text,rate}of lines)for(const t of text.match(/[^.!?।]+[.!?।]*\s*/g)||[text]){if(!t.trim())continue;const u=new SpeechSynthesisUtterance(t),l=/[\u0900-\u097f]/.test(t)?'hi':'en',v=s.getVoices().filter(v=>v.lang.toLowerCase().startsWith(l));
        u.lang=l==='hi'?'hi-IN':'en-IN';u.voice=v.find(v=>/in$/i.test(v.lang))||v[0]||null;u.rate=rate||1;left++;
        u.onstart=()=>{if(mine===run)on({state:'speaking'})};u.onend=u.onerror=()=>{if(mine===run&&!--left)on({state:'idle',reason:'completed'})};s.speak(u)}},
    stop:async()=>{run++;left=0;s.cancel();on({state:'idle',reason:'stopped'})},pause:async()=>{s.pause();on({state:'paused'})},resume:async()=>{s.resume();on({state:'speaking'})},setRate:async()=>{}}}
// Installing the app: a button where the browser offers it, and a short tip on iPhone and iPad
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
{let ask=null;const el=i=>document.getElementById(i),show=(i,on)=>{const e=el(i);if(e)e.hidden=!on};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;show('install',true)});
addEventListener('appinstalled',()=>{ask=null;show('install',false)});
document.addEventListener('click',async e=>{if(e.target.id!=='install'||!ask)return;const a=ask;ask=null;show('install',false);a.prompt()});
const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
if(ios&&!matchMedia('(display-mode:standalone)').matches&&!navigator.standalone)addEventListener('DOMContentLoaded',()=>show('iosTip',true))}
