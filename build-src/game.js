// ===== 콩콩펫 블록: 저장, 소리 =====
const $=id=>document.getElementById(id);
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};

// 저장 규칙: 새 버전이 나와도 기록·하트·배경은 그대로 둬요.
// DATA_VER의 숫자는 그 부분의 저장 형식이에요. 형식을 바꾸면 그 숫자만 올리면 그 부분만 새로 시작해요.
//  rec: 최고 기록·기록표, prog: 하트·지운 줄·배경, run: 하다 만 판(이어서 하기)
const DATA_VER={rec:1,prog:1,run:1};
const MODES=['relax','chal'];
let resetMsg='';
const SAVE=(function load(){
 let s=LS.get('kongBlock.save',null);if(!s||typeof s!=='object')s={};
 const dv=s.dv&&typeof s.dv==='object'?s.dv:{};const lost=[];
 const fresh=!s.dv;
 if(dv.rec!==DATA_VER.rec){if(!fresh&&s.recs)lost.push('기록표');s.recs=null}
 if(dv.prog!==DATA_VER.prog){if(!fresh&&s.lines)lost.push('하트와 배경');s.hearts=null;s.lines=0;s.theme=0}
 if(!s.recs||typeof s.recs!=='object')s.recs={};
 for(const m of MODES)if(!Array.isArray(s.recs[m]))s.recs[m]=[];
 if(!s.hearts||typeof s.hearts!=='object')s.hearts={};
 s.lines=Math.max(0,+s.lines||0);s.theme=Math.max(0,Math.min(5,+s.theme||0));s.plays=Math.max(0,+s.plays||0);
 s.dv=Object.assign({},DATA_VER);
 if(lost.length)resetMsg=`새 버전이라 ${lost.join(', ')}만 처음부터 다시 시작해요.`;
 return s})();
const saveAll=()=>LS.set('kongBlock.save',SAVE);saveAll();
const OPT=Object.assign({music:true,sound:true,btn:null,guided:false},LS.get('kongBlock.opt',{})||{});
const saveOpt=()=>LS.set('kongBlock.opt',OPT);
if(OPT.btn==null)OPT.btn=('ontouchstart' in window)||navigator.maxTouchPoints>0;

// 콩콩펫런에서 지어 준 이름과 진화 모습을 가져와요 (같은 주소에서 열 때)
const GR_NAMES=LS.get('geckoRun.names',{})||{},GR_CTOP=LS.get('geckoRun.ctop',{})||{},GR_FORM=LS.get('geckoRun.form',{})||{};
const BASE_NAME={crested:'크레스티드',leopard:'레오파드',fattail:'펫테일',cat:'고양이',dog:'강아지',snake:'꼬마 뱀',bean:'콩이'};
const nameOf=id=>{const v=GR_NAMES[id];return typeof v==='string'&&v.trim()?v.trim().slice(0,8):BASE_NAME[id]};
const formOf=id=>{if(!EVO[id])return 0;const v=+GR_CTOP[id]||0,st=v>=3000?2:v>=1000?1:0,f=GR_FORM[id];return typeof f==='number'&&f>=0&&f<=st?f:st};

// 배경: 지운 줄이 쌓이면 하나씩 열려요
const THEMES=[
 {name:'꽃밭',need:0,c1:'#ffe1ec',c2:'#fff4dc',fr:'#ff7fa8',board:'#fff6f9',cell:'#ffe3ee',deco:'flower'},
 {name:'모래 언덕',need:30,c1:'#ffefc0',c2:'#ffe3c2',fr:'#e09a2a',board:'#fffaee',cell:'#f9e8c4',deco:'sun'},
 {name:'버섯 숲',need:80,c1:'#dff2d0',c2:'#fbf3dd',fr:'#5b9e4e',board:'#f7fcf2',cell:'#e1f0d3',deco:'leaf'},
 {name:'다락방',need:150,c1:'#ebe3ff',c2:'#fff0f6',fr:'#8a74d6',board:'#f9f6ff',cell:'#e8e0fb',deco:'heart'},
 {name:'공원',need:250,c1:'#d4edff',c2:'#eaffe0',fr:'#3887d1',board:'#f4faff',cell:'#dcecfb',deco:'cloud'},
 {name:'별빛 밤',need:400,c1:'#3b3f7a',c2:'#6a5aa8',fr:'#5a4fb0',board:'#2c2f5e',cell:'#363a6e',deco:'star',dark:1}];
const themeOpen=i=>SAVE.lines>=THEMES[i].need;
function applyTheme(){const t=THEMES[SAVE.theme],r=document.documentElement.style;r.setProperty('--c1',t.c1);r.setProperty('--c2',t.c2);r.setProperty('--fr',t.fr);document.querySelector('meta[name=theme-color]').content=t.fr;bgCache=null}

let ac=null,master=null;
function actx(){if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=1;master.connect(ac.destination)}if(ac.state==='suspended')ac.resume();return ac}
function tone(f1,f2,dur,type,vol,delay){if(!OPT.sound||!audioOk)return;try{actx();const t=ac.currentTime+(delay||0),o=ac.createOscillator(),g=ac.createGain();o.type=type||'triangle';o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(vol||.1,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(master);o.start(t);o.stop(t+dur+.02)}catch(e){}}
const sfx={
 tap(){tone(700,900,.06,'triangle',.07)},
 move(){tone(520,560,.04,'triangle',.05)},
 rot(){tone(640,980,.07,'sine',.09)},
 no(){tone(220,180,.08,'square',.03)},
 lock(){tone(260,140,.09,'triangle',.14)},
 drop(){tone(420,90,.14,'triangle',.18);tone(160,60,.12,'sine',.18)},
 hold(){tone(500,800,.08,'sine',.1);tone(800,600,.08,'sine',.08,.07)},
 clear(n){const b=[0,523,587,659,784][n]||784;[0,4,7,12].slice(0,n+1).forEach((s,i)=>tone(b*Math.pow(2,s/12),b*Math.pow(2,s/12)*1.01,.16,'triangle',.13,i*.06))},
 big(){[0,4,7,12,16,19].forEach((s,i)=>tone(523*Math.pow(2,s/12),523*Math.pow(2,s/12)*1.02,.15,'triangle',.12,i*.05))},
 lvl(){[0,7,12].forEach((s,i)=>tone(660*Math.pow(2,s/12),660*Math.pow(2,s/12),.14,'sine',.12,i*.08))},
 over(){[7,4,0,-5].forEach((s,i)=>tone(392*Math.pow(2,s/12),392*Math.pow(2,s/12)*.98,.26,'triangle',.11,i*.18))}
};
// 배경음악: 직접 만든 곡을 코드로 연주해요 (음악 파일 없음)
const SONGS={
 home:{bpm:96,wave:'triangle',drum:0,ch:[[60,64,67],[57,60,64],[53,57,60],[55,59,62]],bass:[36,33,29,31],
  mel:[72,0,74,76,0,79,76,0,74,0,72,0,69,0,0,0,69,0,72,74,0,76,74,0,72,0,71,0,67,0,0,0]},
 a:{bpm:112,wave:'square',drum:1,ch:[[62,65,69],[60,64,67],[58,62,65],[60,64,67]],bass:[38,36,34,36],
  mel:[74,0,77,0,81,79,77,0,76,0,72,0,76,79,0,0,74,0,70,74,77,0,76,74,72,0,76,0,79,0,0,0,
       81,0,79,77,79,0,76,0,77,0,74,72,74,0,0,0,70,0,74,77,76,0,72,76,74,0,0,0,74,0,0,0]},
 b:{bpm:120,wave:'square',drum:1,ch:[[65,69,72],[64,67,72],[62,65,69],[64,67,71]],bass:[41,36,38,43],
  mel:[77,0,72,0,77,79,81,0,79,0,76,0,72,0,0,0,74,0,77,81,79,0,77,76,74,0,79,0,76,0,0,0,
       81,84,0,81,79,0,77,0,76,79,0,76,74,0,72,0,74,0,77,0,76,0,74,0,77,0,0,0,77,0,0,0]}};
let mTimer=null,mSong=null,mGain=null,mStep=0,mNext=0,noise=null,audioOk=false,wantSong='home',mRate=1;
function music(name){wantSong=name;if(!audioOk)return;if(!OPT.music){musicStop();return}if(mSong===SONGS[name]&&mTimer)return;musicStop();try{actx()}catch(e){return}
 mSong=SONGS[name];mGain=ac.createGain();mGain.gain.setValueAtTime(.0001,ac.currentTime);mGain.gain.linearRampToValueAtTime(.08,ac.currentTime+.5);mGain.connect(master);mStep=0;mNext=ac.currentTime+.1;mTimer=setInterval(mSched,25)}
function musicStop(){if(mTimer)clearInterval(mTimer);mTimer=null;mSong=null;if(mGain){const g=mGain;try{g.gain.setTargetAtTime(0,ac.currentTime,.08)}catch(e){}setTimeout(()=>{try{g.disconnect()}catch(e){}},600)}mGain=null}
function mSched(){if(!mSong||!mGain)return;const dt=60/(mSong.bpm*mRate)/2;if(mNext<ac.currentTime-.3)mNext=ac.currentTime+.05;while(mNext<ac.currentTime+.15){mPlay(mSong,mStep,mNext,dt);mStep=(mStep+1)%mSong.mel.length;mNext+=dt}}
function mNote(m,t,dur,type,vol){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=440*Math.pow(2,(m-69)/12);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(mGain);o.start(t);o.stop(t+dur+.05)}
function mHit(t,kind){if(kind==='k'){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(45,t+.12);g.gain.setValueAtTime(.8,t);g.gain.exponentialRampToValueAtTime(.0001,t+.15);o.connect(g).connect(mGain);o.start(t);o.stop(t+.17);return}
 if(!noise){noise=ac.createBuffer(1,ac.sampleRate*.08|0,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const n=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();n.buffer=noise;f.type='highpass';f.frequency.value=kind==='s'?1800:7000;g.gain.setValueAtTime(kind==='s'?.35:.2,t);g.gain.exponentialRampToValueAtTime(.0001,t+(kind==='s'?.08:.04));n.connect(f).connect(g).connect(mGain);n.start(t)}
function mPlay(s,st,t,dt){const bar=(st>>3)%4,b=st&7,m=s.mel[st];
 if(m)mNote(m,t,dt*1.5,s.wave,s.wave==='square'?.2:.5);
 if(b===0)for(const n of s.ch[bar])mNote(n-12,t,dt*7.5,'sine',.16);
 if(b%2===0)mNote(s.bass[bar],t,dt*1.6,'triangle',.6);
 if(s.drum){if(b===0||b===4)mHit(t,'k');if(b===2||b===6)mHit(t,'s');if(b%2)mHit(t,'h')}
}
function unlockAudio(){if(audioOk)return;audioOk=true;try{actx()}catch(e){}music(wantSong)}
addEventListener('pointerdown',unlockAudio,{capture:true});addEventListener('keydown',unlockAudio,{capture:true});

// ===== 친구 블록 =====
// 블록 모양마다 친구 한 마리. 색은 친구가 좋아하는 젤리 색이에요.
const FP={
 bean:{b:'#ff9ec4',d:'#e0679a',l:'#ffe0ee',p:'#fff'},
 dog:{b:'#7cc3f2',d:'#3f8fcf',l:'#dff1ff',p:'#2f6ea3'},
 snake:{b:'#7fd6a4',d:'#3fa36c',l:'#ddf7e7',p:'#2f8a57'},
 cat:{b:'#b9a2f0',d:'#7f66cc',l:'#efe8ff',p:'#6a52b8'},
 crested:{b:'#ffa36b',d:'#e0743a',l:'#ffe6d4',p:'#b9541f'},
 leopard:{b:'#ffd84d',d:'#d9a514',l:'#fff6c9',p:'#6b4a1a'},
 fattail:{b:'#d19a6a',d:'#9c6a3f',l:'#f6e3c8',p:'#fff3df'}};
const FIDS=['bean','dog','snake','cat','crested','leopard','fattail'];
// 모양: N칸 상자 안의 칸 좌표, h = 얼굴이 있는 칸
const SH={
 bean:{N:3,c:[[0,1],[1,1],[2,1]],h:1},
 dog:{N:2,c:[[0,0],[0,1],[1,1]],h:0},
 snake:{N:4,c:[[0,1],[1,1],[2,1],[3,1]],h:3},
 cat:{N:2,c:[[0,0],[1,0],[0,1],[1,1]],h:1,norot:1},
 crested:{N:3,c:[[0,1],[1,1],[2,1],[1,0]],h:3},
 leopard:{N:3,c:[[1,0],[2,0],[0,1],[1,1]],h:1,mir:1},
 fattail:{N:3,c:[[0,0],[0,1],[1,1],[2,1]],h:0,mir:1}};
const COLS=9,ROWS=18,HID=3,TR=ROWS+HID;

const DPR=()=>Math.min(window.devicePixelRatio||1,2);
const TC=new Map();
function tileImg(key,S,draw){const k=key+'|'+S;let cv=TC.get(k);if(!cv){cv=document.createElement('canvas');cv.width=cv.height=Math.max(6,Math.round(S));draw(cv.getContext('2d'),cv.width);TC.set(k,cv)}return cv}
// 한 칸 그리기: 말랑 젤리 + 친구 무늬, 얼굴 칸에는 얼굴
function jelly(c,S,f,head,mood){
 const P=FP[f],m=S*.05,w=S-2*m,r=S*.3;
 c.fillStyle=P.d;rr(c,m,m+S*.05,w,w-S*.05,r);c.fill();
 const g=c.createLinearGradient(0,m,0,S-m);g.addColorStop(0,P.l);g.addColorStop(.45,P.b);g.addColorStop(1,P.b);
 c.fillStyle=g;rr(c,m,m,w,w-S*.07,r);c.fill();
 c.save();rr(c,m,m,w,w-S*.07,r);c.clip();c.fillStyle=P.p;
 if(f==='leopard'){c.globalAlpha=.75;for(const[x,y,s]of[[.28,.3,.07],[.7,.25,.06],[.55,.62,.075],[.22,.7,.055],[.8,.68,.05]])el(c,x*S,y*S,s*S,s*S)}
 else if(f==='fattail'&&!head){c.globalAlpha=.85;rr(c,m,S*.44,w,S*.16,S*.08);c.fill()}
 else if(f==='snake'){c.globalAlpha=.35;for(const[x,y]of[[.3,.35],[.7,.35],[.5,.62],[.3,.82],[.7,.82]]){c.beginPath();c.moveTo(x*S,(y-.08)*S);c.lineTo((x+.08)*S,y*S);c.lineTo(x*S,(y+.08)*S);c.lineTo((x-.08)*S,y*S);c.fill()}}
 else if(f==='crested'){c.globalAlpha=.6;for(const x of[.3,.5,.7])el(c,x*S,S*.2,S*.05,S*.05)}
 else if(f==='cat'&&!head){c.globalAlpha=.4;for(const x of[.35,.5,.65]){c.fillRect(x*S-S*.025,m,S*.05,S*.2)}}
 else if(f==='dog'&&!head){c.globalAlpha=.35;el(c,S*.5,S*.6,S*.12,S*.1);for(const[x,y]of[[.33,.4],[.45,.33],[.57,.33],[.69,.4]])el(c,x*S,y*S,S*.05,S*.055)}
 else if(f==='bean'&&!head){c.globalAlpha=.8;star5(c,S*.68,S*.36,S*.09)}
 c.restore();
 c.fillStyle='rgba(255,255,255,.7)';el(c,S*.32,S*.24,S*.15,S*.07,-.5);
 if(head)face(c,S,f,mood);
}
function star5(c,x,y,r){c.beginPath();for(let i=0;i<10;i++){const q=i%2?r*.45:r,a=-Math.PI/2+i*Math.PI/5;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}c.closePath();c.fill()}
function face(c,S,f,mood){
 const P=FP[f],k=S/40;c.save();c.scale(k,k);
 // 귀·볏
 if(f==='cat'){c.fillStyle=P.d;for(const d of[-1,1]){c.beginPath();c.moveTo(20+d*15,4);c.lineTo(20+d*13,15);c.lineTo(20+d*6,9);c.fill()}}
 if(f==='dog'){c.fillStyle=P.d;el(c,6,17,4,8,.35);el(c,34,17,4,8,-.35)}
 if(f==='crested'){c.fillStyle=P.d;for(const x of[10,30]){c.beginPath();c.moveTo(x-4,11);c.lineTo(x,6);c.lineTo(x+4,11);c.fill()}}
 if(f==='bean'){c.fillStyle='#6fcf7a';el(c,20,5,5,3,-.4)}
 if(f==='snake'){c.strokeStyle='#e5484d';c.lineWidth=1.6;c.lineCap='round';ln(c,20,30,20,35);ln(c,20,35,17,37);ln(c,20,35,23,37)}
 const ey=18;c.lineCap='round';
 if(mood==='happy'){c.strokeStyle='#3b2414';c.lineWidth=2.4;for(const x of[13,27]){c.beginPath();c.arc(x,ey+1,3.2,Math.PI*1.1,Math.PI*1.9);c.stroke()}}
 else if(mood==='worry'){c.strokeStyle='#3b2414';c.lineWidth=2.2;ln(c,10,ey-4,16,ey-6.5);ln(c,24,ey-6.5,30,ey-4);c.fillStyle='#3b2414';el(c,13,ey+2,2,2.4);el(c,27,ey+2,2,2.4);c.fillStyle='#7cc6ff';el(c,33,12,1.8,3)}
 else if(mood==='sleep'){c.strokeStyle='#3b2414';c.lineWidth=2.2;for(const x of[13,27]){c.beginPath();c.arc(x,ey-1,3,Math.PI*.1,Math.PI*.9);c.stroke()}}
 else{c.fillStyle='#3b2414';el(c,13,ey,3.2,3.6);el(c,27,ey,3.2,3.6);c.fillStyle='#fff';el(c,14.2,ey-1.4,1.2,1.2);el(c,28.2,ey-1.4,1.2,1.2)}
 c.fillStyle='rgba(255,100,120,.45)';el(c,8.5,ey+6,3.6,2.4);el(c,31.5,ey+6,3.6,2.4);
 c.strokeStyle='#3b2414';c.lineWidth=1.8;
 if(mood==='worry'){c.beginPath();c.moveTo(16,27);c.quadraticCurveTo(20,24,24,27);c.stroke()}
 else{c.beginPath();c.arc(17.5,24,2.5,.1,Math.PI-.1);c.stroke();c.beginPath();c.arc(22.5,24,2.5,.1,Math.PI-.1);c.stroke()}
 c.restore();
}
const tile=(f,head,mood,S)=>tileImg(f+(head?'H':'')+(mood||''),S,(c,s)=>jelly(c,s,f,head,mood));

// 콩이: 콩콩펫 블록에만 나오는 분홍 젤리콩 친구
function beanBody(c,t,run,mode,P){
 const hop=run?Math.abs(Math.sin(t*.3))*8:0;c.save();c.translate(0,-hop);
 c.fillStyle=P.d;el(c,-10,-3+hop,7,4);el(c,12,-3+hop,7,4);
 c.fillStyle=P.b;el(c,0,-26,26,24,-.15);c.fillStyle=P.l;el(c,-8,-38,10,5,-.5);
  c.translate(-20,-48);face(c,40,'bean',mode);c.restore();
}
const CROP={crested:[0,-30,140],leopard:[0,-30,140],fattail:[-4,-28,140],cat:[8,-36,130],dog:[10,-36,134],snake:[-6,-20,140],bean:[0,-30,80]};
function body(c,id,sz,t,run,mode){
 const [cx,,w]=CROP[id],s=sz/w;c.save();c.scale(s,s);c.translate(-cx,0);
 if(id==='bean')beanBody(c,t,run,mode,FP.bean);
 else{const pal=EVO[id][formOf(id)].p;if(pal.ol){c.shadowColor='rgba(110,80,50,.55)';c.shadowBlur=3}
  if(id==='cat')cat(c,t,run,mode,pal);else if(id==='dog')dog(c,t,run,mode,pal);else if(id==='snake')snake(c,t+20,run,mode,pal);else gecko(c,id,t,run,mode,pal)}
 c.restore();
}

// ===== 게임 규칙 =====
let G=null; // 지금 판
function newBag(){const b=FIDS.slice();for(let i=b.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[b[i],b[j]]=[b[j],b[i]]}return b.map(t=>({t,m:SH[t].mir?Math.random()<.5:false}))}
function pull(){if(G.bag.length<2)G.bag.push(...newBag());G.queue.push(G.bag.shift())}
function makePiece(q){const s=SH[q.t];let c=s.c.map(([x,y])=>[q.m?s.N-1-x:x,y]);return{t:q.t,m:q.m,N:s.N,c,h:s.h,x:0,y:0,rot:0}}
function cellsOf(p,x,y,c){return(c||p.c).map(([a,b])=>[x+a,y+b])}
function fits(p,x,y,c){for(const[a,b]of cellsOf(p,x,y,c)){if(a<0||a>=COLS||b>=TR)return false;if(b>=0&&G.grid[b][a])return false}return true}
function spawn(q){const p=makePiece(q);p.x=Math.floor((COLS-p.N)/2);const minY=Math.min(...p.c.map(v=>v[1]));p.y=HID-minY;
 if(!fits(p,p.x,p.y)){p.y--;if(!fits(p,p.x,p.y)){p.y--;if(!fits(p,p.x,p.y))return null}}
 return p}
function gravity(){const L=G.mode==='relax'?Math.min(G.level,3):G.level;return Math.max(.05,.9*Math.pow(.8,L-1))}
function newGame(mode){
 G={mode,grid:Array.from({length:TR},()=>new Array(COLS).fill(null)),bag:[],queue:[],hold:null,holdUsed:false,cur:null,
  score:0,lines:0,level:1,combo:-1,fall:0,lockT:0,lockN:0,clearing:null,over:false,gained:{},pieces:0,lowest:0};
 for(let i=0;i<3;i++)pull();
 next();SAVE.plays++;saveAll();
}
function next(q){
 const n=q||G.queue.shift();if(!q)pull();
 const p=spawn(n);if(!p){gameOver();return}
 G.cur=p;G.fall=0;G.lockT=0;G.lockN=0;G.lowest=p.y;G.holdUsed=!!q&&G.holdUsed;hudNext();
}
function dropY(p){let y=p.y;while(fits(p,p.x,y+1))y++;return y}
function grounded(){return !fits(G.cur,G.cur.x,G.cur.y+1)}
function touchLock(){if(grounded()&&G.lockN<15){G.lockT=0;G.lockN++}}
function move(dx){if(!G.cur)return false;if(fits(G.cur,G.cur.x+dx,G.cur.y)){G.cur.x+=dx;touchLock();sfx.move();return true}return false}
function rotate(dir){
 const p=G.cur;if(!p)return;if(SH[p.t].norot){sfx.rot();p.wig=.25;return}
 const N=p.N,nc=p.c.map(([x,y])=>dir>0?[N-1-y,x]:[y,N-1-x]);
 for(const[kx,ky]of[[0,0],[-1,0],[1,0],[0,-1],[-1,-1],[1,-1],[-2,0],[2,0],[0,1]]){
  if(fits(p,p.x+kx,p.y+ky,nc)){p.c=nc;p.x+=kx;p.y+=ky;p.rot=(p.rot+dir+4)%4;touchLock();sfx.rot();p.wig=.18;return}}
 sfx.no();
}
function soft(){if(!G.cur)return;if(fits(G.cur,G.cur.x,G.cur.y+1)){G.cur.y++;G.fall=0;G.score+=1;if(G.cur.y>G.lowest){G.lowest=G.cur.y;G.lockN=0}hud()}}
function hard(){if(!G.cur)return;const y=dropY(G.cur),d=y-G.cur.y;G.score+=d*2;G.cur.y=y;shake=Math.min(6,2+d*.3);
 for(const[a,b]of cellsOf(G.cur,G.cur.x,G.cur.y))if(b>=HID&&Math.random()<.6)puff(a,b);
 sfx.drop();lock()}
function holdIt(){if(!G.cur||G.holdUsed){sfx.no();return}const q={t:G.cur.t,m:G.cur.m};const h=G.hold;G.hold=q;G.holdUsed=true;sfx.hold();
 if(h)next(h);else next();G.holdUsed=true;hudNext()}
function lock(){
 const p=G.cur;let top=false;
 for(const[[a,b],i]of cellsOf(p,p.x,p.y).map((v,i)=>[v,i])){if(b<0){top=true;continue}G.grid[b][a]={f:p.t,h:i===p.h,born:now};if(b<HID)top=true}
 G.cur=null;G.pieces++;
 const rows=[];for(let r=0;r<TR;r++)if(G.grid[r].every(v=>v))rows.push(r);
 if(rows.length){
  G.combo++;const n=rows.length;
  let pts=[0,100,300,600,1000][n]*G.level;if(G.combo>0)pts+=50*G.combo*G.level;
  // 같은 친구로만 꽉 채운 줄: 단짝 보너스
  let pal=0;for(const r of rows){const f=G.grid[r][0].f;if(G.grid[r].every(v=>v.f===f))pal++}
  if(pal)pts+=500*pal*G.level;
  for(const r of rows)for(const v of G.grid[r])G.gained[v.f]=(G.gained[v.f]||0)+1;
  G.clearing={rows,t:0};
  const empty=G.grid.every((row,r)=>rows.includes(r)||row.every(v=>!v));
  if(empty)pts+=2000*G.level;
  G.score+=pts;G.lines+=n;
  const cy=(rows.reduce((a,b)=>a+b,0)/n-HID+.5);
  floatText(`+${pts.toLocaleString()}`,COLS/2,cy);
  const msg=empty?'싹 비웠다!':n>=4?'콩콩 대박!':n===3?'와르르!':n===2?'두 줄 쏙!':'';
  const extra=[pal?'단짝 보너스!':'',G.combo>0?`연속 ${G.combo+1}번!`:''].filter(Boolean).join(' ');
  if(msg||extra)banner(msg+(msg&&extra?'\n':'')+extra,1100);
  if(n>=4||empty)sfx.big();else sfx.clear(n);
  for(const r of rows)for(let a=0;a<COLS;a++){burst(a,r,FP[G.grid[r][a].f].b,3)}
  happyT=1.2;
 }else{G.combo=-1;sfx.lock();if(top){gameOver();return}next()}
 hud();saveRun();
}
function finishClear(){
 const rows=G.clearing.rows;G.clearing=null;
 G.grid=G.grid.filter((_,r)=>!rows.includes(r));while(G.grid.length<TR)G.grid.unshift(new Array(COLS).fill(null));
 const nl=Math.floor(G.lines/10)+1;if(nl>G.level){G.level=nl;setTimeout(()=>{banner(`${G.level}단계!`,1000);sfx.lvl()},250);mRate=Math.min(1.35,1+(G.level-1)*.03)}
 if(G.grid.slice(0,HID).some(r=>r.some(v=>v))){gameOver();return}
 hud();next();saveRun();
}
function gameOver(){
 G.over=true;G.cur=null;hud();sfx.over();clearRun();
 const rec={s:G.score,l:G.lines,lv:G.level,d:new Date().toISOString().slice(0,10)};
 const list=SAVE.recs[G.mode];const prevBest=list.length?list[0].s:0;list.push(rec);list.sort((a,b)=>b.s-a.s);list.length=Math.min(list.length,10);
 const before=THEMES.filter((_,i)=>themeOpen(i)).length;
 SAVE.lines+=G.lines;for(const k in G.gained)SAVE.hearts[k]=(SAVE.hearts[k]||0)+G.gained[k];saveAll();
 const after=THEMES.filter((_,i)=>themeOpen(i)).length;
 setTimeout(()=>{
  $('goScore').textContent=`${G.score.toLocaleString()}점`;
  $('goInfo').textContent=`${G.mode==='relax'?'느긋하게':'도전'} · ${G.lines}줄 · ${G.level}단계`+(prevBest&&G.score<=prevBest?` · 최고 ${prevBest.toLocaleString()}점`:'');
  $('goNew').style.display=G.score>prevBest&&G.score>0?'':'none';
  const box=$('goHearts');box.innerHTML='';
  const ids=FIDS.filter(k=>G.gained[k]);
  if(!ids.length)box.innerHTML='<p class="note">이번엔 아무도 못 갔어요. 다음엔 한 줄을 꽉 채워 봐요!</p>';
  for(const k of ids)box.appendChild(heartChip(k,'♥ '+G.gained[k]));
  $('goTheme').textContent=after>before?`새 배경 "${THEMES[after-1].name}"이(가) 열렸어요!`:'';
  open('over');$('goAgain').focus({preventScroll:true});
 },700);
}

// 하다 만 판 저장 (앱을 닫아도 이어서 할 수 있게)
function saveRun(){if(!G||G.over)return;const enc=G.grid.map(r=>r.map(v=>v?(v.h?v.f.toUpperCase():v.f)+'':'').join(','));
 LS.set('kongBlock.run',{rv:DATA_VER.run,mode:G.mode,grid:enc,queue:G.queue,bag:G.bag,hold:G.hold,holdUsed:G.holdUsed,cur:G.cur?{t:G.cur.t,m:G.cur.m}:null,score:G.score,lines:G.lines,level:G.level,combo:G.combo,gained:G.gained,pieces:G.pieces,d:Date.now()})}
function clearRun(){LS.del('kongBlock.run')}
function loadRun(){const r=LS.get('kongBlock.run',null);if(!r||r.rv!==DATA_VER.run||!MODES.includes(r.mode)||!Array.isArray(r.grid)||r.grid.length!==TR)return null;
 try{const okq=q=>q&&SH[q.t]&&typeof q.m==='boolean';
  const grid=r.grid.map(s=>{const a=String(s).split(',');if(a.length!==COLS)throw 0;return a.map(x=>{if(!x)return null;const f=x.toLowerCase();if(!FP[f])throw 0;return{f,h:x!==f,born:-9}})});
  if(!Array.isArray(r.queue)||r.queue.length<3||!r.queue.every(okq)||!Array.isArray(r.bag)||!r.bag.every(okq))throw 0;
  return{r,grid}}catch(e){clearRun();return null}}
function resumeRun(){const L=loadRun();if(!L)return false;const r=L.r;
 G={mode:r.mode,grid:L.grid,bag:r.bag,queue:r.queue,hold:r.hold&&SH[r.hold.t]?r.hold:null,holdUsed:!!r.holdUsed,cur:null,score:+r.score||0,lines:+r.lines||0,level:Math.max(1,+r.level||1),combo:+r.combo||-1,fall:0,lockT:0,lockN:0,clearing:null,over:false,gained:r.gained&&typeof r.gained==='object'?r.gained:{},pieces:+r.pieces||0,lowest:0};
 mRate=Math.min(1.35,1+(G.level-1)*.03);
 if(r.cur&&SH[r.cur.t])next(r.cur);else next();return true}

// ===== 화면 크기 =====
const app=$('app'),bd=$('bd'),bctx=bd.getContext('2d'),cvH=$('cvHold'),cvN=$('cvNext');
let CS=30,land=true;
function layout(){
 const W=innerWidth,H=innerHeight;land=W>=H*1.05;
 app.className=(land?'land':'port')+(OPT.btn?'':' nobtn');
 const sw=Math.round(Math.max(120,Math.min(230,W*.2)));
 const pb=land?Math.round(Math.max(50,Math.min(84,sw/2-6,(H-60)/7))):Math.round(Math.max(50,Math.min(78,(W-60)/6.6,H*.085)));
 app.style.setProperty('--sw',sw+'px');app.style.setProperty('--pb',pb+'px');
 // 미리보기 캔버스
 const r=DPR();
 const hw=land?sw-28:Math.min((W-32)/3.25-16,140),hh=land?Math.min(hw*.62,90):Math.min(hw*.7,76);
 sizeCv(cvH,hw,hh);
 if(land){const nw=sw-28;sizeCv(cvN,nw,Math.min(nw*1.7,H*.42))}else sizeCv(cvN,hw,hh);
 requestAnimationFrame(()=>{
  const b=$('board').getBoundingClientRect();
  CS=Math.max(10,Math.floor(Math.min(b.width/COLS,b.height/ROWS)));
  bd.style.width=CS*COLS+'px';bd.style.height=CS*ROWS+'px';bd.width=Math.round(CS*COLS*r);bd.height=Math.round(CS*ROWS*r);
  TC.clear();bgCache=null;hudNext();
 });
}
function sizeCv(cv,w,h){const r=DPR();cv.style.width=Math.round(w)+'px';cv.style.height=Math.round(h)+'px';cv.width=Math.round(w*r);cv.height=Math.round(h*r)}
addEventListener('resize',()=>{clearTimeout(layout.t);layout.t=setTimeout(layout,60)});

// ===== 그리기 =====
let now=0,shake=0,happyT=0,parts=[],floats=[],bgCache=null;
function moodNow(){if(G&&G.over)return'sleep';if(happyT>0)return'happy';if(G){for(let r=HID;r<HID+4;r++)if(G.grid[r].some(v=>v))return'worry'}return''}
function boardBg(){
 const r=DPR(),w=bd.width,h=bd.height;if(bgCache&&bgCache.width===w&&bgCache.height===h)return bgCache;
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');c.scale(r,r);const t=THEMES[SAVE.theme],S=CS;
 c.fillStyle=t.board;rr(c,0,0,COLS*S,ROWS*S,S*.4);c.fill();
 c.fillStyle=t.cell;for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){rr(c,x*S+S*.12,y*S+S*.12,S*.76,S*.76,S*.25);c.fill()}
 // 무늬
 c.globalAlpha=t.dark?.35:.22;c.fillStyle=t.fr;c.strokeStyle=t.fr;
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(let i=0;i<14;i++){const x=rnd()*COLS*S,y=rnd()*ROWS*S,s=S*(.25+rnd()*.25);
  if(t.deco==='star'){c.globalAlpha=.75;c.fillStyle='#fff3a8';star5(c,x,y,s*.5);c.globalAlpha=.35}
  else if(t.deco==='heart'){c.beginPath();c.moveTo(x,y+s*.35);c.bezierCurveTo(x-s,y-s*.3,x-s*.3,y-s*.9,x,y-s*.3);c.bezierCurveTo(x+s*.3,y-s*.9,x+s,y-s*.3,x,y+s*.35);c.fill()}
  else if(t.deco==='flower'){for(let k=0;k<5;k++){const a=k*1.2566;el(c,x+Math.cos(a)*s*.4,y+Math.sin(a)*s*.4,s*.28,s*.28)}}
  else if(t.deco==='leaf'){el(c,x,y,s*.5,s*.25,rnd()*3)}
  else if(t.deco==='cloud'){el(c,x,y,s*.6,s*.3);el(c,x+s*.4,y-s*.15,s*.35,s*.3)}
  else{el(c,x,y,s*.3,s*.3)}}
 c.globalAlpha=1;bgCache=cv;return cv}
function drawBoard(dt){
 const r=DPR(),c=bctx,S=CS;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,bd.width,bd.height);
 const sx=shake>0?(Math.random()-.5)*shake:0,sy=shake>0?(Math.random()-.5)*shake:0;
 c.drawImage(boardBg(),0,0);
 c.setTransform(r,0,0,r,sx*r,sy*r);
 if(!G)return;
 const mood=moodNow(),ts=Math.round(S*r);
 // 위험 표시
 if(mood==='worry'&&!G.over){c.fillStyle=`rgba(255,90,110,${.10+.07*Math.sin(now*.006)})`;rr(c,0,0,COLS*S,S*4,S*.4);c.fill()}
 const cl=G.clearing,ck=cl?Math.min(1,cl.t/.42):0;
 for(let y=HID;y<TR;y++){const clr=cl&&cl.rows.includes(y);
  for(let x=0;x<COLS;x++){const v=G.grid[y][x];if(!v)continue;const px=x*S,py=(y-HID)*S;
   if(clr){const k=1-ck,sz=S*(1+.15*Math.sin(ck*Math.PI))*k;if(sz<1)continue;c.globalAlpha=Math.max(0,k);c.drawImage(tile(v.f,v.h,'happy',ts),px+(S-sz)/2,py+(S-sz)/2,sz,sz);c.globalAlpha=1}
   else{const age=(now-v.born)/1000,sq=age<.2?1-.12*Math.sin(age/.2*Math.PI):1;
    c.drawImage(tile(v.f,v.h,mood,ts),px+S*(1-1/sq)/2,py+S*(1-sq),S/sq,S*sq)}}}
 if(cl){c.fillStyle=`rgba(255,255,255,${.6*(1-ck)})`;for(const y of cl.rows){rr(c,0,(y-HID)*S,COLS*S,S,S*.3);c.fill()}}
 const p=G.cur;
 if(p&&!G.over){
  // 그림자: 떨어질 자리
  const gy=dropY(p);
  if(gy!==p.y){c.globalAlpha=.28;for(const[a,b]of cellsOf(p,p.x,gy))if(b>=HID)c.drawImage(tile(p.t,false,'',ts),a*S,(b-HID)*S,S,S);c.globalAlpha=1;
   c.strokeStyle=FP[p.t].d;c.lineWidth=Math.max(1.5,S*.06);c.setLineDash([S*.15,S*.12]);for(const[a,b]of cellsOf(p,p.x,gy))if(b>=HID){rr(c,a*S+S*.1,(b-HID)*S+S*.1,S*.8,S*.75,S*.25);c.stroke()}c.setLineDash([])}
  const wig=p.wig>0?Math.sin(p.wig*40)*p.wig*.4:0;if(p.wig>0)p.wig-=dt;
  const lk=grounded()?G.lockT/.5:0;
  const cx=(p.x+p.N/2)*S,cy=(p.y-HID+p.N/2)*S;c.save();c.translate(cx,cy);c.rotate(wig);c.translate(-cx,-cy);
  for(const[[a,b],i]of cellsOf(p,p.x,p.y).map((v,i)=>[v,i]))if(b>=HID){c.drawImage(tile(p.t,i===p.h,mood==='worry'?'worry':'',ts),a*S,(b-HID)*S,S,S);
   if(lk>0){c.fillStyle=`rgba(255,255,255,${.35*lk})`;rr(c,a*S+S*.05,(b-HID)*S+S*.05,S*.9,S*.85,S*.3);c.fill()}}
  c.restore();
 }
 // 반짝이·하트
 for(const q of parts){const k=q.t/q.life;c.globalAlpha=Math.max(0,1-k);c.fillStyle=q.col;
  if(q.heart){const s=q.r;c.beginPath();c.moveTo(q.x,q.y+s*.35);c.bezierCurveTo(q.x-s,q.y-s*.3,q.x-s*.3,q.y-s*.9,q.x,q.y-s*.3);c.bezierCurveTo(q.x+s*.3,q.y-s*.9,q.x+s,q.y-s*.3,q.x,q.y+s*.35);c.fill()}
  else star5(c,q.x,q.y,q.r)}
 c.globalAlpha=1;
 c.textAlign='center';c.textBaseline='middle';
 for(const f of floats){const k=f.t/1.1;c.globalAlpha=Math.max(0,1-k*k);c.font=`${Math.round(S*.75)}px Jua, sans-serif`;c.lineWidth=S*.16;c.strokeStyle='#fff';c.fillStyle=THEMES[SAVE.theme].fr;const y=(f.y-k*1.2)*S;c.strokeText(f.txt,f.x*S,y);c.fillText(f.txt,f.x*S,y)}
 c.globalAlpha=1;
}
function burst(x,y,col,n){const cx=(x+.5)*CS,cy=(y-HID+.5)*CS;for(let i=0;i<n;i++){const a=Math.random()*6.28,v=60+Math.random()*180;parts.push({x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v-140,t:0,life:.6+Math.random()*.4,col:Math.random()<.4?'#ff6b9a':col,r:CS*(.12+Math.random()*.12),heart:Math.random()<.45})}}
function puff(x,y){parts.push({x:(x+.5)*CS,y:(y-HID+.9)*CS,vx:(Math.random()-.5)*60,vy:-40,t:0,life:.35,col:'rgba(255,255,255,.9)',r:CS*.12,heart:false})}
function floatText(txt,x,y){floats.push({txt,x,y,t:0})}
let bannerT=0;function banner(txt,ms){const b=$('banner');b.innerHTML=txt.split('\n').map(s=>`<div>${s}</div>`).join('');b.classList.add('on');clearTimeout(bannerT);bannerT=setTimeout(()=>b.classList.remove('on'),ms||900)}
function drawMini(cv,q,label,dim){
 const r=DPR(),c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);if(!q)return;
 const w=cv.width/r,h=cv.height/r;c.setTransform(r,0,0,r,0,0);
 const p=makePiece(q),xs=p.c.map(v=>v[0]),ys=p.c.map(v=>v[1]),pw=Math.max(...xs)-Math.min(...xs)+1,ph=Math.max(...ys)-Math.min(...ys)+1;
 const S=Math.min((w-8)/Math.max(pw,3),(h-20)/Math.max(ph,2),CS*1.1);
 const ox=(w-pw*S)/2-Math.min(...xs)*S,oy=(h-16-ph*S)/2-Math.min(...ys)*S;
 c.globalAlpha=dim?.4:1;
 p.c.forEach(([a,b],i)=>c.drawImage(tile(p.t,i===p.h,'',Math.round(S*r)),ox+a*S,oy+b*S,S,S));
 c.globalAlpha=1;c.fillStyle='#7a5a40';c.font='13px Jua, sans-serif';c.textAlign='center';c.textBaseline='bottom';c.fillText(label||nameOf(q.t),w/2,h-1);
}
function drawNext(){
 const r=DPR(),c=cvN.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cvN.width,cvN.height);if(!G)return;
 const w=cvN.width/r,h=cvN.height/r;c.setTransform(r,0,0,r,0,0);
 const n=land?3:1,slot=h/n;
 for(let i=0;i<n;i++){const q=G.queue[i];if(!q)continue;const p=makePiece(q),xs=p.c.map(v=>v[0]),ys=p.c.map(v=>v[1]),pw=Math.max(...xs)-Math.min(...xs)+1,ph=Math.max(...ys)-Math.min(...ys)+1;
  const big=i===0?1:.75,S=Math.min((w-10)/Math.max(pw,3),(slot-20)/Math.max(ph,2),CS*1.1)*big;
  const ox=(w-pw*S)/2-Math.min(...xs)*S,oy=i*slot+(slot-16-ph*S)/2-Math.min(...ys)*S;
  c.globalAlpha=i===0?1:.75;p.c.forEach(([a,b],j)=>c.drawImage(tile(p.t,j===p.h,'',Math.round(S*r)),ox+a*S,oy+b*S,S,S));c.globalAlpha=1;
  c.fillStyle='#7a5a40';c.font='13px Jua, sans-serif';c.textAlign='center';c.textBaseline='bottom';c.fillText(nameOf(q.t),w/2,(i+1)*slot-1)}
}
function hudNext(){if(!G)return;drawNext();drawMini(cvH,G.hold,G.hold?nameOf(G.hold.t)+(G.holdUsed?' (다음에)':''):'',G.holdUsed);if(!G.hold){const c=cvH.getContext('2d'),r=DPR();c.setTransform(r,0,0,r,0,0);c.fillStyle='#b8a090';c.font='14px Jua, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('비어 있어요',cvH.width/r/2,cvH.height/r/2)}}
function hud(){if(!G)return;$('sc').textContent=G.score.toLocaleString();$('lv').textContent=G.level;$('ln').textContent=G.lines}

// ===== 한 프레임 =====
const inp={dir:0,das:0,arr:0,down:false,dsT:0};
const DAS=.17,ARR=.05,SOFT=.035;
function step(dt){
 if(shake>0)shake=Math.max(0,shake-dt*25);if(happyT>0)happyT-=dt;
 for(const q of parts){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=420*dt}parts=parts.filter(q=>q.t<q.life);
 for(const f of floats)f.t+=dt;floats=floats.filter(f=>f.t<1.1);
 if(!G||G.over||paused())return;
 if(G.clearing){G.clearing.t+=dt;if(G.clearing.t>=.45)finishClear();return}
 if(!G.cur)return;
 if(inp.dir){inp.das+=dt;if(inp.das>=DAS){inp.arr+=dt;while(inp.arr>=ARR){inp.arr-=ARR;if(!move(inp.dir))break}}}
 if(inp.down){inp.dsT+=dt;while(inp.dsT>=SOFT){inp.dsT-=SOFT;soft()}}
 if(!G.cur)return;
 if(grounded()){G.lockT+=dt;if(G.lockT>=.5||G.lockN>=15&&G.lockT>=.1){lock();return}}
 else{G.lockT=0;G.fall+=dt;const g=gravity();while(G.fall>=g){G.fall-=g;if(fits(G.cur,G.cur.x,G.cur.y+1)){G.cur.y++;if(G.cur.y>G.lowest){G.lowest=G.cur.y;G.lockN=0}}else break}}
}
const paused=()=>document.querySelector('.ov.on')!==null;

// ===== 조작: 키보드 =====
function act(k,on){
 if(!G||G.over||paused())return;
 if(k==='L'||k==='R'){const d=k==='L'?-1:1;if(on){move(d);inp.dir=d;inp.das=0;inp.arr=0}else if(inp.dir===d)inp.dir=0;return}
 if(k==='D'){if(on){inp.down=true;inp.dsT=0;soft()}else inp.down=false;return}
 if(!on)return;
 if(k==='U')rotate(1);else if(k==='Z')rotate(-1);else if(k==='S')hard();else if(k==='H')holdIt();
}
const KEYMAP={ArrowLeft:'L',ArrowRight:'R',ArrowDown:'D',ArrowUp:'U',KeyX:'U',KeyZ:'Z',Space:'S',KeyC:'H',ShiftLeft:'H',ShiftRight:'H',KeyA:'L',KeyD:'R',KeyS:'D',KeyW:'U'};
addEventListener('keydown',e=>{
 if(e.code==='Escape'||e.code==='KeyP'){if($('o-pause').classList.contains('on'))resume();else if(!paused())pause();e.preventDefault();return}
 const k=KEYMAP[e.code];if(!k)return;if(paused()||!G||G.over)return;e.preventDefault();if(e.repeat)return;act(k,true)});
addEventListener('keyup',e=>{const k=KEYMAP[e.code];if(k)act(k,false)});
addEventListener('blur',()=>{inp.dir=0;inp.down=false});

// ===== 조작: 화면 단추 =====
for(const b of document.querySelectorAll('.pb')){const k=b.dataset.k;let id=null;
 b.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;try{b.setPointerCapture(id)}catch(_){}b.classList.add('on');act(k,true)});
 const up=e=>{if(id!==e.pointerId)return;id=null;b.classList.remove('on');act(k,false)};
 b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up);
 b.addEventListener('contextmenu',e=>e.preventDefault());
}
// ===== 조작: 판 위에서 손가락 =====
// 톡 = 돌리기, 옆으로 끌기 = 움직이기, 아래로 천천히 = 내리기, 아래로 휙 = 쿵!, 위로 휙 = 주머니
let gest=null;
bd.addEventListener('pointerdown',e=>{if(!G||G.over||paused())return;e.preventDefault();try{bd.setPointerCapture(e.pointerId)}catch(_){}
 gest={id:e.pointerId,x0:e.clientX,y0:e.clientY,lx:e.clientX,ly:e.clientY,t0:performance.now(),moved:false,soft:0,hist:[[e.clientY,performance.now()]]}});
bd.addEventListener('pointermove',e=>{if(!gest||e.pointerId!==gest.id||!G||!G.cur)return;
 const step=CS*.85;let dx=e.clientX-gest.lx;
 while(Math.abs(dx)>=step){const d=Math.sign(dx);move(d);gest.lx+=d*step;dx-=d*step;gest.moved=true}
 const dy=e.clientY-gest.ly;
 if(dy>=CS&&Math.abs(e.clientY-gest.y0)>Math.abs(e.clientX-gest.x0)){const n=Math.floor(dy/CS);for(let i=0;i<n;i++)soft();gest.ly+=n*CS;gest.moved=true;gest.soft+=n}
 if(Math.abs(e.clientX-gest.x0)>8||Math.abs(e.clientY-gest.y0)>8)gest.moved=true;
 gest.hist.push([e.clientY,performance.now()]);if(gest.hist.length>6)gest.hist.shift()});
function gestEnd(e){if(!gest||e.pointerId!==gest.id)return;const g=gest;gest=null;if(!G||G.over||paused()||!G.cur)return;
 const t=performance.now(),dt=t-g.t0,dx=e.clientX-g.x0,dy=e.clientY-g.y0;
 const h0=g.hist[0],vy=(e.clientY-h0[0])/Math.max(1,t-h0[1]);
 if(!g.moved&&dt<350){const b=bd.getBoundingClientRect();rotate(e.clientX-b.left<b.width*.3?-1:1);return}
 if(vy>.9&&dy>CS*1.2&&Math.abs(dy)>Math.abs(dx)*1.5){hard();return}
 if(vy<-.8&&dy<-CS*1.5&&Math.abs(dy)>Math.abs(dx)*1.5){holdIt();return}}
bd.addEventListener('pointerup',gestEnd);bd.addEventListener('pointercancel',e=>{if(gest&&e.pointerId===gest.id)gest=null});

// ===== 화면들 =====
const OVS=['home','pause','over','theme','rec','guide'];
let backTo='home';
function open(name){$('o-'+name).classList.add('on');inp.dir=0;inp.down=false}
function closeAll(){for(const o of OVS)$('o-'+o).classList.remove('on')}
function go(name){closeAll();open(name);if(name==='home'){music('home');renderHome()}if(name==='theme')renderThemes();if(name==='rec')renderRec(recMode)}
function startGame(mode){closeAll();applyTheme();mRate=1;parts=[];floats=[];newGame(mode);hud();hudNext();saveRun();music(mode==='relax'?'a':'b')}
function play(mode){sfx.tap();resetMsg='';clearRun();if(!OPT.guided){OPT.guided=true;saveOpt();guideThen=()=>startGame(mode);openGuide();return}startGame(mode)}
function pause(){if(!G||G.over||paused())return;saveRun();open('pause');setTexts();$('pGo').focus({preventScroll:true})}
function resume(){$('o-pause').classList.remove('on');lastT=performance.now()}
function setTexts(){const m=OPT.music?'음악 켜짐':'음악 꺼짐',s=OPT.sound?'효과음 켜짐':'효과음 꺼짐';$('hMus').textContent=$('pMus').textContent=m;$('hSnd').textContent=$('pSnd').textContent=s;$('hBtn').textContent=OPT.btn?'단추 보임':'단추 숨김'}
function toggleMusic(){OPT.music=!OPT.music;saveOpt();if(OPT.music){audioOk=true;const w=wantSong;wantSong='';music(w)}else musicStop();setTexts()}
function toggleSound(){OPT.sound=!OPT.sound;saveOpt();setTexts();sfx.tap()}
function heartChip(k,txt){const d=document.createElement('div');d.className='hc';const cv=document.createElement('canvas');d.appendChild(cv);const s=document.createElement('div');s.textContent=txt;d.appendChild(s);
 requestAnimationFrame(()=>{const r=DPR(),w=34*r;cv.width=cv.height=w;cv.getContext('2d').drawImage(tile(k,true,'',Math.round(w)),0,0)});return d}
function renderHome(){applyTheme();setTexts();
 const L=loadRun();$('hResume').style.display=L?'':'none';
 if(L)$('hResumeInfo').textContent=`${L.r.mode==='relax'?'느긋하게':'도전'} · ${(+L.r.score||0).toLocaleString()}점 · ${+L.r.lines||0}줄`;
 const n=$('hNote');n.classList.toggle('warn',!!resetMsg);
 n.textContent=resetMsg||(SAVE.lines?`지금까지 ${SAVE.lines}줄을 지웠어요`+nextThemeTxt():'친구 블록을 쌓아서 한 줄을 꽉 채우면 친구가 하트를 남기고 집에 가요');
 const box=$('hearts');box.innerHTML='';for(const k of FIDS)box.appendChild(heartChip(k,'♥ '+(SAVE.hearts[k]||0)));
}
function nextThemeTxt(){const i=THEMES.findIndex((_,j)=>!themeOpen(j));return i<0?' · 배경을 모두 모았어요!':` · ${THEMES[i].need-SAVE.lines}줄 더 지우면 "${THEMES[i].name}" 배경이 열려요`}
$('hRelax').onclick=()=>play('relax');$('hChal').onclick=()=>play('chal');
$('hResume').onclick=()=>{sfx.tap();resetMsg='';closeAll();applyTheme();parts=[];floats=[];if(resumeRun()){hud();hudNext();music(G.mode==='relax'?'a':'b');pause()}else go('home')};
$('hTheme').onclick=()=>{sfx.tap();go('theme')};$('hRec').onclick=()=>{sfx.tap();go('rec')};$('hHelp').onclick=()=>{sfx.tap();guideThen=()=>go('home');openGuide()};
$('hMus').onclick=toggleMusic;$('hSnd').onclick=toggleSound;$('pMus').onclick=toggleMusic;$('pSnd').onclick=toggleSound;
$('hBtn').onclick=()=>{OPT.btn=!OPT.btn;saveOpt();setTexts();layout();sfx.tap()};
$('bPause').onclick=()=>{sfx.tap();pause()};
$('pGo').onclick=()=>{sfx.tap();resume()};
$('pRe').onclick=()=>{sfx.tap();const m=G.mode;startGame(m)};
$('pHome').onclick=()=>{sfx.tap();saveRun();G=null;go('home')};
$('goAgain').onclick=()=>{sfx.tap();startGame(G.mode)};
$('goHome').onclick=()=>{sfx.tap();G=null;go('home')};
for(const b of document.querySelectorAll('[data-back]'))b.onclick=()=>{sfx.tap();go('home')};
function renderThemes(){const box=$('thList');box.innerHTML='';$('thNote').textContent=`지금까지 지운 줄: ${SAVE.lines}줄`;
 THEMES.forEach((t,i)=>{const b=document.createElement('button');b.type='button';b.className='th'+(i===SAVE.theme?' sel':'');b.style.background=`linear-gradient(160deg,${t.c1},${t.c2})`;b.style.borderColor=t.fr;if(t.dark)b.style.color='#fff';
  const ok=themeOpen(i);b.innerHTML=`${ok?'':'🔒 '}${t.name}<small style="${t.dark?'color:#e8e0ff':''}">${ok?(i===SAVE.theme?'지금 배경':'고르기'):`${t.need}줄 지우면 열려요`}</small>`;
  if(!ok)b.disabled=true;else b.onclick=()=>{SAVE.theme=i;saveAll();applyTheme();renderThemes();sfx.tap()};box.appendChild(b)})}
let recMode='relax';
for(const b of document.querySelectorAll('.tabs button'))b.onclick=()=>{recMode=b.dataset.m;renderRec(recMode);sfx.tap()};
function renderRec(m){for(const b of document.querySelectorAll('.tabs button'))b.classList.toggle('sel',b.dataset.m===m);
 const list=SAVE.recs[m],tb=$('recBody');tb.innerHTML='';
 list.forEach((r,i)=>{const tr=document.createElement('tr');for(const v of[i+1,(+r.s).toLocaleString(),r.l,r.lv,String(r.d||'').slice(5).replace('-','/')]){const td=document.createElement('td');td.textContent=v;tr.appendChild(td)}tb.appendChild(tr)});
 $('recNote').textContent=list.length?`이 기기에서 한 ${SAVE.plays}판 중 좋은 기록 10개예요`:'아직 기록이 없어요. 한 판 해 볼까요?'}

// ===== 놀이 방법 =====
const GUIDE=[
 {t:'친구 블록이 떨어져요',x:'콩콩펫런 친구들이 젤리 블록이 되어 위에서 내려와요.\n옆으로 옮기고 돌려서 빈칸 없이 차곡차곡 쌓아요.',a:'fall'},
 {t:'한 줄을 꽉 채우면',x:'가로 한 줄이 꽉 차면 친구들이 하트를 남기고 집에 가요.\n여러 줄을 한 번에 지울수록 점수가 많아요. 꼬마 뱀으로 네 줄을 지우면 "콩콩 대박!"',a:'clear'},
 {t:'손가락으로 하는 법',x:'판을 톡: 돌리기 (왼쪽 끝을 톡 하면 반대로)\n옆으로 끌기: 움직이기 · 아래로 끌기: 천천히 내리기\n아래로 휙: 쿵! · 위로 휙: 주머니에 넣기\n아래 단추로도 할 수 있어요.',a:'touch'},
 {t:'키보드로 하는 법',x:'← → 움직이기 · ↑ 또는 X 돌리기 · Z 반대로 돌리기\n↓ 천천히 내리기 · 스페이스 쿵!\nC 주머니 · P 또는 Esc 잠깐 멈춤',a:'keys'},
 {t:'주머니와 그림자',x:'지금 친구를 주머니에 넣어 두었다가 나중에 꺼낼 수 있어요.\n점선 그림자는 친구가 떨어질 자리예요.\n맨 위까지 꽉 차면 끝! 줄을 많이 지우면 새 배경이 열려요.',a:'hold'}];
let gp=0,guideThen=null;
function openGuide(){gp=0;open('guide');drawGuide();$('gNext').focus({preventScroll:true})}
function gPage(d){gp+=d;if(gp<0)gp=0;sfx.tap();if(gp>=GUIDE.length){$('o-guide').classList.remove('on');const f=guideThen;guideThen=null;if(f)f();return}drawGuide()}
function drawGuide(){const g=GUIDE[gp];$('gTitle').textContent=g.t;$('gText').textContent=g.x;$('gPrev').style.visibility=gp?'visible':'hidden';$('gNext').textContent=gp===GUIDE.length-1?'알겠어요!':'다음'}
$('gPrev').onclick=()=>gPage(-1);$('gNext').onclick=()=>gPage(1);
function drawGuideArt(T){if(!$('o-guide').classList.contains('on'))return;const cv=$('gArt'),r=DPR(),w=cv.clientWidth,h=cv.clientHeight;if(!w)return;if(cv.width!==Math.round(w*r)){cv.width=w*r;cv.height=h*r}
 const c=cv.getContext('2d');c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h);const S=Math.min(26,h/6),a=GUIDE[gp].a,ts=Math.round(S*r),ph=(T/1000)%3;
 const ox=w/2-4.5*S,oy=h-S*1.2-4*S;
 c.fillStyle='#fdf2ea';rr(c,ox-4,oy-4,9*S+8,5*S+8,10);c.fill();
 const base=[['fattail','leopard','leopard','cat','cat','dog','bean','bean','bean'],['fattail','fattail','leopard','leopard','cat','cat','dog','dog',null]];
 const full=a==='clear'?ph<1.6:false;
 base.forEach((row,j)=>row.forEach((f,i)=>{if(!f&&!(a==='clear'&&ph<1.6&&j===1&&i===8))return;let ff=f||'snake';const y=oy+(3+j)*S;
  if(a==='clear'&&j===1&&ph>=1.6){const k=Math.min(1,(ph-1.6)/.4);if(k>=1)return;c.globalAlpha=1-k;c.drawImage(tile(ff,i===4,'happy',ts),ox+i*S,y,S,S);c.globalAlpha=1;return}
  c.drawImage(tile(ff,i===0||i===3,'',ts),ox+i*S,y,S,S)}));
 if(a==='clear'&&ph>=1.6){c.fillStyle='#ff6b9a';c.font=`${S}px Jua`;c.textAlign='center';c.fillText('♥ ♥ ♥',w/2,oy+S*2.2)}
 if(a==='clear'&&ph<1.6){const yy=oy+Math.min(4,ph*4)*S;for(let k=0;k<4;k++)c.drawImage(tile('snake',k===3,'',ts),ox+8*S,yy-k*S,S,S)}
 if(a==='fall'||a==='touch'||a==='keys'||a==='hold'){const x=ox+(a==='fall'?Math.floor(ph)%3:2)*S,y=oy+Math.min(1,ph/2)*S;
  const cells=[[1,0],[0,1],[1,1],[2,1]];cells.forEach(([i,j],k)=>c.drawImage(tile('crested',k===0,'',ts),x+i*S,y+j*S,S,S));
  if(a!=='fall'){c.globalAlpha=.25;cells.forEach(([i,j])=>c.drawImage(tile('crested',false,'',ts),ox+2*S+i*S,oy+S+j*S,S,S));c.globalAlpha=1}}
 if(a==='touch'){const fx=ox+3.5*S+Math.sin(T*.003)*S*1.5,fy=oy+S;c.fillStyle='rgba(255,255,255,.85)';c.strokeStyle='#7a5a40';c.lineWidth=2;c.beginPath();c.arc(fx,fy,S*.45,0,7);c.fill();c.stroke()}
 if(a==='keys'){c.fillStyle='#7a5a40';c.font=`${S*.8}px Jua`;c.textAlign='center';c.fillText('← ↑ →  스페이스',w/2,oy-S*.2+S*0.2)}
 if(a==='hold'){c.font=`${S}px sans-serif`;c.textAlign='left';c.fillText('👝',ox-S*1.6,oy+S)}}

// ===== 처음 화면 그림: 친구들 행진 =====
const ha=$('homeArt');
function drawHome(T){if(!$('o-home').classList.contains('on'))return;const r=DPR(),w=ha.clientWidth,h=ha.clientHeight;if(!w)return;if(ha.width!==Math.round(w*r)){ha.width=w*r;ha.height=h*r}
 const c=ha.getContext('2d');c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h);
 const sz=Math.min(h*.75,w/6),gap=sz*1.15,total=FIDS.length*gap,t=T/16;
 // 떨어지는 작은 블록
 const S=sz*.32,ts=Math.round(S*r);for(let i=0;i<6;i++){const x=(i*0.17+.04)*w,y=((T*.00004*(1+i*.2)+i*.37)%1)*h*1.2-S;c.globalAlpha=.35;c.drawImage(tile(FIDS[i],true,'',ts),x,y,S,S)}c.globalAlpha=1;
 for(let i=0;i<FIDS.length;i++){let x=((T*.05+i*gap)%(total))-gap*.5;if(x>w+gap)continue;c.save();c.translate(x+sz*.5,h*.92);body(c,FIDS[i],sz,t+i*7,true,'');c.restore()}
}

// ===== 시작 =====
let lastT=performance.now();
function loop(T){const dt=Math.min(.05,(T-lastT)/1000);lastT=T;now=T;step(dt);drawBoard(dt);drawHome(T);drawGuideArt(T);requestAnimationFrame(loop)}
document.addEventListener('visibilitychange',()=>{if(document.hidden){saveRun();if(G&&!G.over&&!paused())pause();if(ac)ac.suspend()}else if(ac)ac.resume()});
addEventListener('pagehide',saveRun);
layout();applyTheme();renderHome();setTexts();requestAnimationFrame(loop);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{TC.clear();hudNext()});
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
