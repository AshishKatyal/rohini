// Panchang, day timings and muhurat rules. All times are ms; places are {lat,lon,tz}.
const YOGA=['Vishkambha,Priti,Ayushman,Saubhagya,Shobhana,Atiganda,Sukarma,Dhriti,Shula,Ganda,Vriddhi,Dhruva,Vyaghata,Harshana,Vajra,Siddhi,Vyatipata,Variyana,Parigha,Shiva,Siddha,Sadhya,Shubha,Shukla,Brahma,Indra,Vaidhriti','विष्कंभ,प्रीति,आयुष्मान,सौभाग्य,शोभन,अतिगंड,सुकर्मा,धृति,शूल,गंड,वृद्धि,ध्रुव,व्याघात,हर्षण,वज्र,सिद्धि,व्यतीपात,वरीयान,परिघ,शिव,सिद्ध,साध्य,शुभ,शुक्ल,ब्रह्म,इंद्र,वैधृति'].map(s=>s.split(','));
const KAR=['Bava,Balava,Kaulava,Taitila,Gara,Vanija,Vishti (Bhadra),Shakuni,Chatushpada,Naga,Kimstughna','बव,बालव,कौलव,तैतिल,गर,वणिज,विष्टि (भद्रा),शकुनि,चतुष्पाद,नाग,किंस्तुघ्न'].map(s=>s.split(','));
const MASA=['Chaitra,Vaishakha,Jyeshtha,Ashadha,Shravana,Bhadrapada,Ashwin,Kartik,Margashirsha,Pausha,Magha,Phalguna','चैत्र,वैशाख,ज्येष्ठ,आषाढ़,श्रावण,भाद्रपद,आश्विन,कार्तिक,मार्गशीर्ष,पौष,माघ,फाल्गुन'].map(s=>s.split(','));
const CHO={Udveg:['उद्वेग',0],Char:['चर',1],Labh:['लाभ',2],Amrit:['अमृत',2],Kaal:['काल',0],Shubh:['शुभ',2],Rog:['रोग',0]};
const CHO_D=['Udveg','Char','Labh','Amrit','Kaal','Shubh','Rog'],CHO_N=['Shubh','Amrit','Char','Rog','Kaal','Labh','Udveg'];
const DAY0=['Udveg','Amrit','Rog','Labh','Shubh','Char','Kaal'],NIGHT0=['Shubh','Char','Kaal','Udveg','Amrit','Rog','Labh'];
const RAHU=[8,2,7,5,6,4,3],YAMA=[5,4,3,2,1,7,6],GULI=[7,6,5,4,3,2,1];
const karIdx=k=>k===0?10:k>56?k-50:(k-1)%7;
const sidL=(b,t)=>mod(lon(b,t)-ayan(t)),elo=t=>mod(lon('Moon',t)-lon('Sun',t)),yog=t=>mod(sidL('Moon',t)+sidL('Sun',t)),NW=360/27;
const dateIn=(t,tz)=>new Date(t+tzOffset(tz,t)).toISOString().slice(0,10);
const addDays=(d,n)=>new Date(Date.parse(d+'T00:00Z')+n*DAY).toISOString().slice(0,10);
// The part of f (an angle rising over time) running at t, and when it ends
function part(f,w,t){const i=Math.floor(f(t)/w+1e-9),g=mod((i+1)*w);let a=t,b=t;do{a=b;b+=36e5}while(diff(f(b),g)<0&&b-t<2*DAY);for(let k=0;k<18;k++){const c=(a+b)/2;diff(f(c),g)<0?a=c:b=c}return{i,end:b}}
function sunTimes(date,pl){const o=new Astronomy.Observer(pl.lat,pl.lon,0),t0=toUTC(date,'00:00',pl.tz),s=(b,d,t)=>{const r=Astronomy.SearchRiseSet(b,o,d,new Date(t),1.2);return r&&r.date.getTime()};
  const rise=s('Sun',1,t0),set=rise&&s('Sun',-1,rise),next=set&&s('Sun',1,set);return next&&set-rise<DAY?{rise,set,next,wd:new Date(date+'T00:00Z').getUTCDay(),moon:s('Moon',1,t0)}:null}
function slots(S){const d=(S.set-S.rise)/8,n=(S.next-S.set)/8,seg=k=>[S.rise+(k-1)*d,S.rise+k*d],a=CHO_D.indexOf(DAY0[S.wd]),b=CHO_N.indexOf(NIGHT0[S.wd]),m=(S.set-S.rise)/15;
  return{rahu:seg(RAHU[S.wd]),yama:seg(YAMA[S.wd]),guli:seg(GULI[S.wd]),abhi:S.wd===3?null:[S.rise+7*m,S.rise+8*m],
    day:Array.from({length:8},(_,i)=>({n:CHO_D[(a+i)%7],a:S.rise+i*d,b:S.rise+(i+1)*d})),night:Array.from({length:8},(_,i)=>({n:CHO_N[(b+i)%7],a:S.set+i*n,b:S.set+(i+1)*n}))}}
function lunarMonth(t){const e=elo(t),back=Astronomy.SearchMoonPhase(0,new Date(t-(e/12.19+1.5)*DAY),4)||Astronomy.SearchMoonPhase(0,new Date(t-31*DAY),40),nm0=back.date.getTime(),nx=Astronomy.SearchMoonPhase(0,new Date(nm0+25*DAY),10).date.getTime();
  const s=signOf(sidL('Sun',nm0)),adh=signOf(sidL('Sun',nx))===s,m=(s+1)%12;return{south:m,north:e>=180&&!adh?(m+1)%12:m,adh}}
function panchang(date,pl){const S=sunTimes(date,pl);if(!S)return null;const t=S.rise;
  return{...S,...slots(S),tithi:part(elo,12,t),nak:part(x=>sidL('Moon',x),NW,t),yoga:part(yog,NW,t),kar:part(elo,6,t),month:lunarMonth(t),moonS:signOf(sidL('Moon',t)),sunS:signOf(sidL('Sun',t))}}
// Muhurat: nakshatras, weekdays (0 Sunday) and, where custom asks, solar months (sidereal Sun sign)
const MUH={
marriage:{n:['Marriage','विवाह'],k:[3,4,9,11,12,14,16,18,20,25,26],d:[1,3,4,5],s:[0,1,2,7,9,10],comb:1},
engagement:{n:['Engagement','सगाई'],k:[2,3,4,9,10,11,12,14,16,18,19,20,24,25,26],d:[1,3,4,5]},
home:{n:['Moving into a new home','गृह प्रवेश'],k:[3,4,11,13,16,20,25,26],d:[1,3,4,5,6],s:[0,1,9,10]},
business:{n:['Starting a business','व्यापार की शुरुआत'],k:[0,3,4,7,11,12,13,16,20,21,25,26],d:[1,3,4,5]},
vehicle:{n:['Buying a vehicle','वाहन खरीदना'],k:[0,3,4,6,7,12,13,14,16,21,22,23,26],d:[1,3,4,5]},
travel:{n:['Travel','यात्रा'],k:[0,4,6,7,12,16,21,22,26],d:[1,3,4,5]},
study:{n:['Starting a course','पढ़ाई की शुरुआत'],k:[0,4,5,6,7,12,13,14,21,22,23,26],d:[1,3,4,5]}};
const SHOOL=[3,0,1,1,2,3,0]; // direction to avoid, by weekday: 0 East 1 North 2 South 3 West
function muhurat(kind,from,days,pl,moon){const M=MUH[kind],out=[];
  for(let q=0;q<days;q++){const date=addDays(from,q),wd=new Date(date+'T00:00Z').getUTCDay();if(!M.d.includes(wd))continue;
    const S=sunTimes(date,pl);if(!S)continue;const mid=(S.rise+S.set)/2;
    if(M.s&&!M.s.includes(signOf(sidL('Sun',mid))))continue;
    if(M.comb&&(Math.abs(diff(lon('Jupiter',mid),lon('Sun',mid)))<11||Math.abs(diff(lon('Venus',mid),lon('Sun',mid)))<10))continue;
    const X=slots(S),ok=t=>{const e=elo(t),ti=Math.floor(e/12),y=Math.floor(yog(t)/NW),k=Math.floor(sidL('Moon',t)/NW);
      return M.k.includes(k)&&![3,8,13].includes(ti%15)&&ti!==29&&karIdx(Math.floor(e/6))!==6&&y!==16&&y!==26&&{k,ti}};
    let best=null;for(const c of X.day){const g=CHO[c.n][1];if(g<2||(c.a<X.rahu[1]-1e3&&c.b>X.rahu[0]+1e3)||c.b<Date.now())continue;const a=ok(c.a+6e4),b=ok(c.b-6e4);if(!a||!b||a.k!==b.k)continue;
      let sc=60;const why=[],tara=moon==null?null:mod(a.k-Math.floor(moon/NW),27)%9+1,cb=moon==null?null:mod(signOf(sidL('Moon',c.a))-signOf(moon),12)+1;
      if(tara&&[3,5,7].includes(tara))sc-=18;else if(tara)sc+=14;if([4,8,12].includes(cb))sc-=18;else if(cb)sc+=14;
      const ab=X.abhi&&c.a<X.abhi[1]&&c.b>X.abhi[0];if(ab)sc+=5;if(a.ti<15)sc+=4;if(c.n==='Amrit')sc+=3;
      if(!best||sc>best.sc)best={sc:Math.min(sc,100),date,wd,a:c.a,b:c.b,c:c.n,k:a.k,ti:a.ti,tara:tara&&![3,5,7].includes(tara),cb:cb&&![4,8,12].includes(cb),ab,rahu:X.rahu}}
    if(best)out.push(best)}
  return out.sort((x,y)=>y.sc-x.sc||x.a-y.a)}
// Vedic strength of the seven planets, for the remedies page
const EXALT={Sun:0,Moon:1,Mars:9,Mercury:5,Jupiter:3,Venus:11,Saturn:6},COMB={Moon:12,Mars:17,Mercury:14,Jupiter:11,Venus:10,Saturn:15};
function strength(c){const S=c.sid,base=signOf(S.Asc??S.Moon);return Object.keys(EXALT).map(p=>{const s=signOf(S[p]),h=mod(s-base,12)+1,w=[];let v=3;
  if(s===EXALT[p]){v+=2;w.push('ex')}else if(s===mod(EXALT[p]+6,12)){v-=2;w.push('deb')}else if(SIGNS[s].r===p){v+=1;w.push('own')}
  if(p!=='Sun'&&Math.abs(diff(S[p],S.Sun))<COMB[p]){v-=1;w.push('comb')}if([6,8,12].includes(h)){v-=1;w.push('h'+h)}else if([1,4,5,7,9,10].includes(h)){v+=.5;w.push('h'+h)}
  return{p,s,h,v:Math.max(1,Math.min(5,v)),w}})}
