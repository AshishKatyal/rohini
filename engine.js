// Sky maths. Positions come from astronomy-engine; the rest is standard chart geometry.
const R=Math.PI/180,mod=(x,m=360)=>((x%m)+m)%m,diff=(a,b)=>mod(a-b+180)-180,DAY=864e5;
const BODIES=['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto'];
function lon(body,ms){
  if(body==='Node')return mod(125.04452-1934.136261*(ms-946728e6)/DAY/36525);
  const t=Astronomy.MakeTime(new Date(ms));
  const v=Astronomy.RotateVector(Astronomy.Rotation_EQJ_ECT(t),Astronomy.GeoVector(body,t,true));
  return mod(Math.atan2(v.y,v.x)/R);
}
const speed=(b,ms)=>diff(lon(b,ms+216e5),lon(b,ms-216e5))*2;
const ayan=ms=>23.85306+(ms-946728e6)/DAY/365.25*50.29/3600; // Lahiri
// Offset of an IANA zone at an instant, in ms, using the browser's historical zone data
function tzOffset(tz,ms){
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'}).formatToParts(new Date(ms)).map(x=>[x.type,x.value]));
  return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)-Math.floor(ms/1000)*1000;
}
function toUTC(date,time,tz){
  const wall=Date.parse(date+'T'+time+':00Z');let u=wall-tzOffset(tz,wall);
  return wall-tzOffset(tz,u);
}
function angles(ms,lat,lng){
  const t=Astronomy.MakeTime(new Date(ms)),e=Astronomy.e_tilt(t).tobl*R,ra=mod(Astronomy.SiderealTime(t)*15+lng)*R,L=lat*R;
  return{asc:mod(Math.atan2(Math.cos(ra),-(Math.sin(ra)*Math.cos(e)+Math.tan(L)*Math.sin(e)))/R),mc:mod(Math.atan2(Math.sin(ra),Math.cos(ra)*Math.cos(e))/R),e,ra:ra/R};
}
function cusps(sys,A,lat){
  if(sys==='whole')return Array.from({length:12},(_,i)=>mod(Math.floor(A.asc/30)*30+i*30));
  if(sys==='equal'||Math.abs(lat)>65)return Array.from({length:12},(_,i)=>mod(A.asc+i*30));
  const c=(off,f)=>{let r=A.ra+off,l=0;for(let i=0;i<40;i++){l=Math.atan2(Math.sin(r*R),Math.cos(r*R)*Math.cos(A.e));
    const d=Math.asin(Math.sin(A.e)*Math.sin(l));r=A.ra+off+f*Math.asin(Math.max(-1,Math.min(1,Math.tan(lat*R)*Math.tan(d))))/R}return mod(l/R)};
  const h=[];h[0]=A.asc;h[9]=A.mc;h[10]=c(30,1/3);h[11]=c(60,2/3);h[1]=c(120,2/3);h[2]=c(150,1/3);
  h[3]=mod(h[9]+180);h[4]=mod(h[10]+180);h[5]=mod(h[11]+180);h[6]=mod(h[0]+180);h[7]=mod(h[1]+180);h[8]=mod(h[2]+180);return h;
}
const houseOf=(l,c)=>{for(let i=0;i<12;i++){if(mod(l-c[i])<mod(c[(i+1)%12]-c[i]))return i+1}return 1};
function chart(p,sys='placidus'){
  const ms=toUTC(p.date,p.unknown?'12:00':p.time,p.tz),pos={},retro={},house={};
  for(const b of[...BODIES,'Node']){pos[b]=lon(b,ms);retro[b]=b!=='Node'&&speed(b,ms)<0}
  let c=null,A=null;
  if(!p.unknown){A=angles(ms,p.lat,p.lon);pos.Asc=A.asc;c=cusps(sys,A,p.lat);for(const b in pos)house[b]=houseOf(pos[b],c);house.Asc=1}
  const ay=ayan(ms),sid={};for(const b in pos)sid[b]=mod(pos[b]-ay);
  sid.Rahu=sid.Node;sid.Ketu=mod(sid.Node+180);
  return{ms,pos,retro,house,cusps:c,mc:A&&A.mc,sid,ay,aspects:aspects(pos,pos,true)};
}
function aspects(a,b,natal){
  const out=[],ka=Object.keys(a),kb=Object.keys(b);
  ka.forEach((x,i)=>kb.forEach((y,j)=>{if(natal&&j<=i)return;
    const d=Math.abs(diff(a[x],b[y]));
    for(const s of ASPECTS){const orb=Math.abs(d-s.a),lum=/Sun|Moon/.test(x+y),max=natal?(s.a===60?4:lum?8:6):(s.a===60?1.5:2.5);
      if(orb<=max)out.push({x,y,s,orb,max})}}));
  return out.sort((p,q)=>p.orb/p.max-q.orb/q.max);
}
const sky=ms=>Object.fromEntries([...BODIES,'Node'].map(b=>[b,lon(b,ms)]));
const WT={Sun:.7,Moon:0,Mercury:.7,Venus:.8,Mars:1,Jupiter:1.3,Saturn:1.4,Uranus:1.2,Neptune:1.1,Pluto:1.2,Node:.7};
function transits(ch,ms,sk){
  const T=Object.fromEntries(Object.entries(sk||sky(ms)).filter(e=>e[0]!=='Moon')),N={};
  for(const k in ch.pos)if(!/Uranus|Neptune|Pluto|Node/.test(k))N[k]=ch.pos[k];
  return aspects(T,N).map(a=>({...a,score:WT[a.x]*(1.2-a.orb/a.max)*(/Sun|Moon|Asc/.test(a.y)?1.25:1)})).sort((a,b)=>b.score-a.score);
}
function peak(tr,ch,ms){let best=ms,bo=99;for(let d=-120;d<=120;d++){const o=Math.abs(Math.abs(diff(lon(tr.x,ms+d*DAY),ch.pos[tr.y]))-tr.s.a)+Math.abs(d)*1e-3;if(o<bo){bo=o;best=ms+d*DAY}}return best}
const signOf=l=>Math.floor(l/30),dm=l=>{const m=Math.floor((l%30)*60+1e-6);return Math.floor(m/60)+'°'+String(m%60).padStart(2,'0')+'′'};
const nak=l=>{const w=360/27,i=Math.floor(l/w);return{i,n:NAK[i],pada:Math.floor((l%w)/(w/4))+1,f:(l%w)/w}};
const navamsa=l=>Math.floor(mod(l*9)/30);
function dashas(ch){
  const Y=365.25*DAY,k=nak(ch.sid.Moon);let i=k.i%9,t=ch.ms-k.f*DASHA[i][1]*Y;const out=[];
  for(let j=0;j<9;j++){const[n,y]=DASHA[(i+j)%9],sub=[];let s=t;
    for(let q=0;q<9;q++){const[m,z]=DASHA[(i+j+q)%9],e=s+y*z/120*Y;sub.push({n:m,a:s,b:e});s=e}
    out.push({n,a:t,b:t+y*Y,sub});t+=y*Y}
  return out;
}
const dashaAt=(ds,ms)=>{const m=ds.find(d=>ms>=d.a&&ms<d.b);return m&&{m,s:m.sub.find(d=>ms>=d.a&&ms<d.b)}};
const moonAge=ms=>mod(lon('Moon',ms)-lon('Sun',ms));
const phaseName=a=>$L(['New Moon','Waxing crescent','First quarter','Waxing gibbous','Full Moon','Waning gibbous','Last quarter','Waning crescent'],['अमावस्या','बढ़ता चंद्र','बढ़ता आधा चंद्र','लगभग पूरा, बढ़ता चंद्र','पूर्णिमा','लगभग पूरा, घटता चंद्र','घटता आधा चंद्र','घटता चंद्र'])[Math.floor(mod(a+22.5)/45)];
const tithi=a=>{const n=Math.floor(a/12),q=$L('Pratipada,Dwitiya,Tritiya,Chaturthi,Panchami,Shashthi,Saptami,Ashtami,Navami,Dashami,Ekadashi,Dwadashi,Trayodashi,Chaturdashi','प्रतिपदा,द्वितीया,तृतीया,चतुर्थी,पंचमी,षष्ठी,सप्तमी,अष्टमी,नवमी,दशमी,एकादशी,द्वादशी,त्रयोदशी,चतुर्दशी').split(',');return(n<15?$L('Shukla ','शुक्ल '):$L('Krishna ','कृष्ण '))+(n===14?$L('Purnima','पूर्णिमा'):n===29?$L('Amavasya','अमावस्या'):q[n%15])};
function match(a,b){
  const ma=signOf(a.sid.Moon),mb=signOf(b.sid.Moon),na=nak(a.sid.Moon).i,nb=nak(b.sid.Moon).i,la=SIGNS[ma].r,lb=SIGNS[mb].r;
  const rel=(x,y)=>FRIEND[x][0].includes(y)?2:FRIEND[x][1].includes(y)?0:1,r=rel(la,lb)+'-'+rel(lb,la);
  const mai=la===lb?5:{'2-2':5,'2-1':4,'1-2':4,'1-1':3,'2-0':1,'0-2':1,'1-0':.5,'0-1':.5,'0-0':0}[r];
  const g=[GANA[na],GANA[nb]].sort().join(''),gan={DD:6,MM:6,RR:6,DM:5,DR:1,MR:0}[g];
  const d=mod(mb-ma,12),bh=[1,11,4,8,5,7].includes(d)?0:7;
  const nd=i=>[0,1,2,2,1,0][i%6],na2=nd(na)===nd(nb)?0:8,GN={D:$L('Deva','देव'),M:$L('Manushya','मनुष्य'),R:$L('Rakshasa','राक्षस')};
  return[{n:$L('Nadi','नाड़ी'),got:na2,of:8,t:$L('Body rhythm','शरीर की लय'),d:na2?$L('Your natural rhythms differ, which tradition prefers.','आप दोनों की लय अलग है, जिसे परंपरा अच्छा मानती है।'):$L('Same rhythm. Tradition asks for care here, and many families check for exceptions.','लय एक जैसी है। परंपरा यहाँ सावधानी कहती है, और कई परिवार इसके अपवाद देखते हैं।')},
   {n:$L('Bhakoot','भकूट'),got:bh,of:7,t:$L('Emotional give and take','भावनाओं का लेन-देन'),d:bh?$L('Your Moon signs sit at a comfortable distance.','आपकी चंद्र राशियाँ अच्छी दूरी पर हैं।'):$L('Your Moon signs sit at an awkward distance, so moods may miss each other.','आपकी चंद्र राशियों की दूरी कठिन है, इसलिए मन का मेल कभी-कभी छूट सकता है।')},
   {n:$L('Gana','गण'),got:gan,of:6,t:$L('Temperament','स्वभाव'),d:GN[GANA[na]]+$L(' with ',' और ')+GN[GANA[nb]]+$L('. ','। ')+(gan>4?$L('You react to life in a similar way.','जीवन के प्रति आपका रवैया मिलता-जुलता है।'):$L('You react to life differently, so agree on how to argue.','जीवन के प्रति रवैया अलग है, इसलिए बहस के नियम पहले तय कर लीजिए।'))},
   {n:$L('Graha Maitri','ग्रह मैत्री'),got:mai,of:5,t:$L('Friendship of minds','मन की मित्रता'),d:la===lb?$L('Both Moons answer to '+la+', so you think alike.','दोनों के चंद्र का स्वामी '+nm(la)+' है, इसलिए सोच मिलती है।'):$L(la+' and '+lb+' rule your Moons and '+(mai>3?'get on well.':mai>2?'are neutral to each other.':'don’t agree easily.'),'आपके चंद्र के स्वामी '+nm(la)+' और '+nm(lb)+(mai>3?' की आपस में अच्छी बनती है।':mai>2?' एक-दूसरे के प्रति तटस्थ हैं।':' आसानी से सहमत नहीं होते।'))}];
}
function events(y,m,ch){
  const a=new Date(y,m,1).getTime(),b=new Date(y,m+1,1).getTime(),out=[];
  let q=Astronomy.SearchMoonQuarter(new Date(a));
  while(q.time.date.getTime()<b){const t=q.time.date.getTime(),L=signOf(lon('Moon',t));
    out.push({t,k:'Moon',n:$L(['New Moon','First quarter','Full Moon','Last quarter'][q.quarter]+' in '+SIGNS[L].d,SIGNS[L].d+' में '+['अमावस्या','बढ़ता आधा चंद्र','पूर्णिमा','घटता आधा चंद्र'][q.quarter]),d:[$L('Good for beginnings and quiet planning.','नई शुरुआत और शांत योजना के लिए अच्छा।'),$L('Time to act on what you began.','जो शुरू किया है उस पर कदम उठाने का समय।'),$L('Feelings and results come into view.','भावनाएँ और नतीजे सामने आते हैं।'),$L('Finish, tidy and let go.','काम पूरा कीजिए, समेटिए और जाने दीजिए।')][q.quarter],big:q.quarter%2===0});q=Astronomy.NextMoonQuarter(q)}
  const ecl=(e,s)=>{const t=(e.peak).date.getTime();if(t>=a&&t<b)out.push({t,k:s,n:$L((e.kind[0].toUpperCase()+e.kind.slice(1))+(s==='Sun'?' solar':' lunar')+' eclipse',({total:'पूर्ण ',partial:'आंशिक ',annular:'वलयाकार ',penumbral:'उपच्छाया '}[e.kind]||'')+(s==='Sun'?'सूर्य ग्रहण':'चंद्र ग्रहण')),d:$L('A bigger turning point than an ordinary Moon. Visibility depends on where you are.','आम पूर्णिमा या अमावस्या से बड़ा मोड़। ग्रहण दिखेगा या नहीं, यह आपकी जगह पर निर्भर है।'),big:1})};
  ecl(Astronomy.SearchLunarEclipse(new Date(a)),'Moon');ecl(Astronomy.SearchGlobalSolarEclipse(new Date(a)),'Sun');
  const root=(f,x,z)=>{const s=f(x)>0;for(let i=0;i<22;i++){const c=(x+z)/2;(f(c)>0)===s?x=c:z=c}return x};
  for(const p of BODIES){if(p==='Moon')continue;let l0=lon(p,a),v0=speed(p,a);
    for(let t=a;t<b;t+=DAY){const e=Math.min(t+DAY,b),l1=lon(p,e),v1=speed(p,e);
      if(signOf(l0)!==signOf(l1)){const edge=diff(l1,l0)>0?signOf(l1)*30:signOf(l0)*30,w=root(x=>diff(lon(p,x),edge),t,e);out.push({t:w,k:p,n:$L(p+' enters '+SIGNS[signOf(l1)].d,nm(p)+' का '+SIGNS[signOf(l1)].d+' में प्रवेश'),d:$L(PLANETS[p].dom.replace('Your','Our')+' turn '+SIGNS[signOf(l1)].is+'.',THEME[p]+' का ढंग अब सबके लिए '+SIGNS[signOf(l1)].is+' है।')})}
      if(v0>0!==v1>0){const w=root(x=>speed(p,x),t,e);out.push({t:w,k:p,n:$L(p+(v1<0?' turns retrograde':' turns direct'),nm(p)+(v1<0?' वक्री होता है':' फिर सीधा चलता है')),d:v1<0?$L('Review and redo matters of '+THEME[p]+'.','इन बातों को दोबारा देखिए और सुधारिए: '+THEME[p]+'।'):$L('Delays in this area begin to ease.','इस क्षेत्र की देरी अब कम होने लगती है।'),big:p==='Mercury'})}
      if(ch&&/Mars|Jupiter|Saturn|Uranus|Neptune|Pluto/.test(p))for(const n of['Sun','Moon','Asc','Venus','Mars'])if(n in ch.pos)for(const s of ASPECTS)for(const sg of s.a%180?[1,-1]:[1]){
        const g=mod(ch.pos[n]+sg*s.a),x0=diff(l0,g),x1=diff(l1,g);if(x0>0!==x1>0&&Math.abs(x0)<5)out.push({t:root(x=>diff(lon(p,x),g),t,e),k:p,you:1,n:linkS(p,s,n),d:fxS(p,s,n)})}
      l0=l1;v0=v1}}
  return out.sort((x,y)=>x.t-y.t);
}
