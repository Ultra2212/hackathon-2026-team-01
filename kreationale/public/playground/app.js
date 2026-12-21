/* Math Playground app: state, views, lessons, bosses, placement, tools and arcade. Content lives in content.js. */
{
const M=window.MP,WORLDS=M.WORLDS;
const $=id=>document.getElementById(id);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dash=s=>String(s).replace(/(^|[\s(,:])-(?=\d|\()/g,'$1−');
const disp=v=>typeof v==='number'?dash(Number.isInteger(v)?(Math.abs(v)>=10000?v.toLocaleString('en-US'):String(v)):String(+v.toFixed(2))):dash(v);
const ds=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>ds(new Date());
const yday=()=>{const d=new Date();d.setDate(d.getDate()-1);return ds(d)};
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

/* ---------- state ---------- */
const KEY='mathplay-v3';
const fresh=()=>({name:'',placed:false,grade:'',unlocked:0,xp:0,coins:100,done:{},best:{},boss:{},facts:{},streak:0,last:'',scores:[],owned:['none','ocean','rainbow'],hat:'none',skin:'ocean',pal:'rainbow',style:'auto',uname:'',wk:null,wpts:0,lw:null,lwpts:0,prized:{},dex:{},chests:{},gp:{lvl:1,xp:0},pets:[],pet:-1,quests:{},guard:{},bag:{},caught:[],daily:null,moves:[],tradeHr:-1,cdex:{},bookPaid:{},arcade:{}});
let S=fresh();
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s)S=Object.assign(fresh(),s)}catch(e){}
S.style='auto';
// Keep solo cosmetics and username separate from the signed-in view.
let soloProfile=null;
const save=()=>{try{
  const state=soloProfile?{...S,uname:soloProfile.uname,
    owned:S.owned.filter(id=>!isPrize(id)).concat(soloProfile.prizes),
    hat:soloProfile.hat}:S;
  localStorage.setItem(KEY,JSON.stringify(state))
}catch(e){}};
const RANKS=[[0,'Number Newbie'],[200,'Counting Cub'],[500,'Times Table Tamer'],[900,'Fraction Fan'],[1400,'Equation Explorer'],[2000,'Algebra Ace'],[2800,'Trig Tracker'],[3800,'Calculus Captain']];
const rankI=x=>RANKS.reduce((a,r,i)=>x>=r[0]?i:a,0);
function toast(t,up){const d=document.createElement('div');d.textContent=t;if(up)d.className='up';$('toast').appendChild(d);setTimeout(()=>d.remove(),up?4200:2600)}
function gain(xp,why){if(xp<=0)return;const r0=rankI(S.xp),c=Math.round(xp/2);S.xp+=xp;S.coins+=c;rollWeek();S.wpts+=xp;save();toast(`+${xp} XP and +${c} coins for ${why}`);const r1=rankI(S.xp);if(r1>r0)toast(`Rank up! You are now a ${RANKS[r1][1]}`,true);top()}
const streakNow=()=>(S.last===today()||S.last===yday())?S.streak:0;

/* ---------- progress model ---------- */
const cur=()=>Math.min(S.unlocked,WORLDS.length-1);
const wOpen=w=>w<=S.unlocked;
const lvOpen=(w,i)=>wOpen(w)&&(w<S.unlocked||i===0||!!S.done[WORLDS[w].lv[i-1].id]||!!S.done[WORLDS[w].lv[i].id]);
const bossOpen=w=>wOpen(w)&&(w<S.unlocked||WORLDS[w].lv.every(l=>S.done[l.id]));
const wDone=w=>WORLDS[w].lv.filter(l=>S.done[l.id]).length+(S.boss[w]?1:0);
const wTotal=w=>WORLDS[w].lv.length+1;
function nextUp(){for(let w=cur();w<WORLDS.length;w++){if(!wOpen(w))return null;const i=WORLDS[w].lv.findIndex((l,j)=>lvOpen(w,j)&&!S.done[l.id]);if(i>=0)return{w,i};if(!S.boss[w]&&bossOpen(w))return{w,boss:true}}return null}
const factsKnown=()=>Object.keys(S.facts).length;
function memorize(a,b){const n0=factsKnown();S.facts[a+'x'+b]=1;S.facts[b+'x'+a]=1;save();const n1=factsKnown();if(n0<144&&n1===144){gain(300,'memorising the whole chart')}}

/* ---------- style ---------- */
let ctxW=null;
function applyStyle(){const auto=ctxW!=null?WORLDS[ctxW].style:(S.unlocked>=3?'teen':'kid');const st=auto;document.documentElement.dataset.style=st;document.documentElement.dataset.theme=st==='kid'?'light':'dark';document.documentElement.dataset.skin=st==='kid'?S.skin:'ocean';return st}

/* ---------- art ---------- */
const INK='#13213c';let SPN=0;
const BODY='M68 238C50 180 74 104 146 76c32-12 62-10 82 2l30 8c3 6-8 13-26 15-12 3-22 9-30 17-14 52-48 96-96 122Z',FIN='M122 90c-4-28 6-46 20-54 0 18 6 30 14 34Z',FLIP='M150 150c-10 22-32 34-46 32 14-10 26-24 34-38Z',TAIL='M70 232c-22 8-38 2-50 10 16-24 32-32 46-32ZM78 236c4 18-2 30-10 40 22-10 30-26 26-42Z';
const HATS={none:'',
 party:`<path d="M188 70 206 18 230 66Z" fill="#ef5a4c" stroke="${INK}" stroke-width="3"/><path d="M196 48l18 4M201 34l12 3" stroke="#f7c45c" stroke-width="5"/><circle cx="206" cy="16" r="7" fill="#f7c45c" stroke="${INK}" stroke-width="3"/>`,
 shades:`<path d="M182 78h22v10a8 8 0 0 1-8 8h-6a8 8 0 0 1-8-8zM210 76h22v10a8 8 0 0 1-8 8h-6a8 8 0 0 1-8-8z" fill="${INK}"/><path d="M204 80h6" stroke="${INK}" stroke-width="4"/>`,
 crown:`<path d="M184 70l-4-34 16 16 12-24 12 24 16-16-4 34z" fill="#f7c45c" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="208" cy="58" r="5" fill="#ef5a4c"/>`,
 trident:`<g stroke="${INK}" stroke-width="3" stroke-linejoin="round" fill="#ffd34d"><path d="M203 70V20h10v50z"/><path d="M186 58V30l-5-10h9l4 10v28zM230 58V30l5-10h-9l-4 10v28z"/><path d="M208 2l-8 18h16z"/><path d="M182 74l4-16h44l4 16z"/></g><circle cx="208" cy="66" r="4" fill="#3d8bea"/>`,
 pearl:`<path d="M182 72l-2-26 14 12 14-22 14 22 14-12-2 26z" fill="#dfe7ef" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><g fill="#fff" stroke="${INK}" stroke-width="2"><circle cx="208" cy="34" r="6"/><circle cx="180" cy="44" r="4.5"/><circle cx="236" cy="44" r="4.5"/></g><circle cx="208" cy="62" r="4" fill="#f6a6d8"/>`,
 starfish:`<path d="M208 18l7 17 18 1-14 12 5 18-16-10-16 10 5-18-14-12 18-1z" fill="#d9894a" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><g fill="#f3c08e"><circle cx="208" cy="34" r="2"/><circle cx="203" cy="44" r="2"/><circle cx="213" cy="44" r="2"/></g>`,
 wizard:`<path d="M186 70 222 4 226 70Z" fill="#5b3cc4" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M176 72c10-4 50-6 62 2" stroke="${INK}" stroke-width="3" fill="#5b3cc4"/><path d="m210 42 3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1z" fill="#f7c45c"/>`};
function dolphin(hat,cls=''){const id='dl'+(++SPN);return`<svg viewBox="0 0 280 290" role="img" aria-label="Dolphin guide"><defs><clipPath id="${id}"><path d="${BODY}"/></clipPath></defs><g class="${cls}"><path d="${BODY}" fill="#2566c0"/><g clip-path="url(#${id})"><path d="${BODY}" fill="#3d8bea" transform="translate(-9 -6)"/><path d="M80 200C90 150 120 110 170 90" stroke="#7fbaf5" stroke-width="10" fill="none" stroke-linecap="round" opacity=".55"/></g><path d="${BODY}" fill="none" stroke="${INK}" stroke-width="3"/><path d="M100 226c22-24 58-70 82-108 10-10 30-15 54-19-20 5-34 12-42 22-16 50-52 92-90 110Z" fill="#eaf6ff"/><g fill="#2f74cc" stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="${FIN}"/><path d="${FLIP}"/><path d="${TAIL}"/></g><circle cx="204" cy="86" r="7.5" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="205" cy="86.5" r="5" fill="#3a2a5a"/><circle cx="205.5" cy="87" r="3" fill="${INK}"/><circle cx="203" cy="83.5" r="1.8" fill="#fff"/><ellipse cx="214" cy="104" rx="7" ry="3.5" fill="#ff8fa8" opacity=".5"/><path d="M220 98q14 6 30-4" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M150 92c10-8 24-12 40-10" stroke="#9fd0ff" stroke-width="4" fill="none" stroke-linecap="round"/>${HATS[hat]||''}</g><g fill="#9fd3f3" stroke="${INK}" stroke-width="2"><ellipse cx="96" cy="272" rx="70" ry="12" fill="#bfe4f8"/><circle cx="36" cy="250" r="7"/><circle cx="160" cy="258" r="6"/><circle cx="248" cy="60" r="5"/></g></svg>`}
let sid=0;
function scene(deep=0){const id='s'+(sid++);let s=`<svg class="scene" viewBox="0 0 600 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${['#1f6aa0','#164f80','#0c2c50'][deep]}"/><stop offset=".6" stop-color="${['#0b2a4c','#081f3a','#050f20'][deep]}"/><stop offset="1" stop-color="#02070f"/></linearGradient><linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cdeeff" stop-opacity="${.32-deep*.1}"/><stop offset="1" stop-color="#cdeeff" stop-opacity="0"/></linearGradient><linearGradient id="${id}d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f9cc2"/><stop offset=".5" stop-color="#2b5378"/><stop offset="1" stop-color="#0e2238"/></linearGradient></defs><rect width="600" height="360" fill="url(#${id}a)"/>`;
  [[120,60],[230,40],[340,70],[470,50],[560,30]].forEach(([x,w])=>s+=`<path d="M${x} 0h${w}l${80+w} 360h-${w*3}z" fill="url(#${id}r)"/>`);
  let a=7+deep;for(let i=0;i<70;i++){a=a*16807%2147483647;const x=a%600;a=a*16807%2147483647;const y=a%360;a=a*16807%2147483647;s+=`<circle cx="${x}" cy="${y}" r="${(a%25)/10+.4}" fill="#d9f2ff" opacity="${.12+(a%30)/100}"/>`}
  s+=`<g transform="translate(560 250) scale(-.34 .34)" opacity=".45"><path d="${BODY}" fill="url(#${id}d)"/><path d="${FIN}${FLIP}${TAIL}" fill="#1a3552"/></g>`;
  s+=`<g transform="translate(330 30) scale(.98)"><path d="${BODY}" fill="url(#${id}d)"/><path d="${FIN}" fill="#24476a"/><path d="${FLIP}" fill="#16324f"/><path d="${TAIL}" fill="#16324f"/><path d="M150 92c10-8 24-12 40-10" stroke="#a9d4f5" stroke-opacity=".5" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="204" cy="86" r="3.5" fill="#061423"/></g>`;
  s+=`<path d="M0 330c80-18 150 6 230-6s170-26 250-8 90 12 120 6V360H0z" fill="#030a14"/></svg>`;return s}
const MON=[
`<svg viewBox="0 0 120 100" aria-hidden="true"><path d="M30 40l8-16 8 10 8-14 8 14 8-10 8 16z" fill="#f7c45c" stroke="${INK}" stroke-width="2"/><ellipse cx="60" cy="62" rx="36" ry="24" fill="#ef5a4c" stroke="${INK}" stroke-width="3"/><circle cx="14" cy="42" r="12" fill="#ef5a4c" stroke="${INK}" stroke-width="3"/><circle cx="106" cy="42" r="12" fill="#ef5a4c" stroke="${INK}" stroke-width="3"/><path d="M8 36l10 4M112 36l-10 4" stroke="${INK}" stroke-width="3"/><circle cx="48" cy="56" r="6" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="72" cy="56" r="6" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="49" cy="57" r="2.5" fill="${INK}"/><circle cx="71" cy="57" r="2.5" fill="${INK}"/><path d="M50 72q10-6 20 0" stroke="${INK}" stroke-width="3" fill="none"/><path d="M28 78l-10 14M40 84l-6 14M92 78l10 14M80 84l6 14" stroke="${INK}" stroke-width="4"/></svg>`,
`<svg viewBox="0 0 140 100" aria-hidden="true"><g stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M14 58 0 34l8 26-8 24z" fill="#7d97b3"/><path d="M62 36 78 8l8 30z" fill="#7d97b3"/><path d="M10 60C30 30 92 24 132 52 104 74 50 82 10 60Z" fill="#9db3c9"/><path d="M34 64c30 8 64 4 90-8-24 18-60 24-90 8z" fill="#eef4fa"/><path d="M70 66 60 84l20-12z" fill="#7d97b3"/></g><circle cx="110" cy="46" r="4.5" fill="${INK}"/><path d="M102 60l4 6 4-6 4 6 4-6 4 5" stroke="${INK}" stroke-width="2" fill="#fff"/><g font-size="13" font-weight="800" fill="${INK}"><text x="40" y="52">7×8</text></g></svg>`,
`<svg viewBox="0 0 120 100" aria-hidden="true"><g stroke="${INK}" stroke-width="3" fill="#8a5bd6"><path d="M30 60c-10 14-24 18-26 32 10-6 22-10 30-22M46 66c-4 14-8 22-4 32 6-8 10-18 12-28M74 66c4 14 8 22 4 32-6-8-10-18-12-28M90 60c10 14 24 18 26 32-10-6-22-10-30-22"/><path d="M60 8c26 0 38 20 38 40 0 16-16 26-38 26S22 64 22 48C22 28 34 8 60 8z"/></g><circle cx="46" cy="46" r="8" fill="#f7c45c" stroke="${INK}" stroke-width="2"/><circle cx="74" cy="46" r="8" fill="#f7c45c" stroke="${INK}" stroke-width="2"/><path d="M42 46h8M70 46h8" stroke="${INK}" stroke-width="4"/><path d="M50 62q10 6 20 0" stroke="${INK}" stroke-width="3" fill="none"/></svg>`,
`<svg viewBox="0 0 150 100" aria-hidden="true"><defs><linearGradient id="hh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7f97ad"/><stop offset="1" stop-color="#2c3f52"/></linearGradient></defs><path d="M8 56 0 30l14 24-12 30z" fill="#3b5167"/><path d="M60 38 74 10l10 30z" fill="#3b5167"/><path d="M10 58C40 36 96 34 118 44c-20 16-66 28-108 14Z" fill="url(#hh)"/><path d="M112 34h30a4 4 0 0 1 0 10l-14 4-14-4z" fill="#56708a"/><circle cx="144" cy="39" r="2.5" fill="#d8f3ff"/><path d="M70 62 56 82l22-14z" fill="#2c3f52"/><path d="M30 56c26 6 56 4 80-6" stroke="#b9cde0" stroke-opacity=".5" stroke-width="2" fill="none"/></svg>`,
`<svg viewBox="0 0 130 100" aria-hidden="true"><defs><radialGradient id="glow"><stop offset="0" stop-color="#e6ffff"/><stop offset=".4" stop-color="#7ef3ff" stop-opacity=".8"/><stop offset="1" stop-color="#7ef3ff" stop-opacity="0"/></radialGradient></defs><circle cx="108" cy="16" r="16" fill="url(#glow)"/><path d="M64 34C70 8 104 4 108 16" stroke="#4b5a74" stroke-width="2.5" fill="none"/><path d="M22 60C22 34 58 24 88 38c22 10 22 40 0 50-26 12-66 6-66-28z" fill="#1e2940"/><path d="M8 58 22 50 22 72z" fill="#141d30"/><path d="M58 70c14 8 30 8 42-2" stroke="#e8edf5" stroke-width="2" fill="none"/><path d="M60 70l4 8 4-7 4 8 4-8 4 8 4-8 4 7 4-8" stroke="#e8edf5" stroke-width="1.6" fill="none"/><circle cx="80" cy="46" r="5" fill="#d9fbff"/><circle cx="80" cy="46" r="2" fill="#0b1220"/></svg>`,
`<svg viewBox="0 0 160 100" aria-hidden="true"><defs><linearGradient id="lv" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0f2a3d"/><stop offset="1" stop-color="#2e5f74"/></linearGradient></defs><path d="M6 80C30 96 50 50 76 60s40 34 62 10" stroke="url(#lv)" stroke-width="18" fill="none" stroke-linecap="round"/><path d="M30 76l-2-14M52 64l2-14M76 56l2-14M98 68l4-12M118 74l6-10" stroke="#5f9fb4" stroke-width="3"/><path d="M128 62c8-14 22-16 30-8-4 10-16 16-30 8z" fill="#2e5f74"/><circle cx="148" cy="57" r="3" fill="#ffd36e"/><path d="M146 66l8 2" stroke="#ffd36e" stroke-width="1.5"/></svg>`];
const GL_COL=['#3db0e8','#ff7a6b','#22a06b','#1d4f86','#123a63','#0b1830'];
function glyph(sym,w){const teen=WORLDS[w].style==='teen',bg=teen?'#0f2238':GL_COL[w],fg=teen?'#7dd3fc':'#fff',fs=sym.length>3?13:sym.length>2?16:sym.length>1?19:24;return`<svg class="gl" viewBox="0 0 52 46" aria-hidden="true"><rect x="1" y="1" width="50" height="44" rx="${teen?8:12}" fill="${bg}" ${teen?'stroke="#2a4a6e"':''}/><text x="26" y="${23+fs*.36}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="${fg}" font-family="Plus Jakarta Sans,Inter,sans-serif">${esc(sym)}</text></svg>`}
const WBG=['linear-gradient(135deg,#5cc8f5,#2386d1)','linear-gradient(135deg,#ff9a7a,#dd4f78)','linear-gradient(135deg,#3fbf88,#18735a)','linear-gradient(135deg,#1e5d96,#0b2a4f)','linear-gradient(135deg,#123a63,#06162c)','linear-gradient(135deg,#0b1830,#010409)'];

const WAVES=`<svg class="waves" viewBox="0 0 2400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30${Array.from({length:16},(_,i)=>` Q${i*150+75} ${i%2?44:16} ${i*150+150} 30`).join('')}V60H0Z" fill="#fff" opacity=".22"/><path d="M0 40${Array.from({length:12},(_,i)=>` Q${i*200+100} ${i%2?50:30} ${i*200+200} 40`).join('')}V60H0Z" fill="#fff" opacity=".18"/></svg>`;
function ocean(inner,w,extra=''){const deep=WORLDS[w]&&WORLDS[w].style==='teen';return`<div class="ocean ${deep?'deep':''} ${w>=5?'abyss':''} ${extra?'hasbub':''}">${WAVES}<img class="odol" src="dolphin.jpg" alt="">${Array.from({length:6},(_,i)=>`<i class="orise" style="left:${8+i*13}%;animation-delay:${i*900}ms"></i>`).join('')}${extra}<div class="oin">${inner}</div></div>`}

/* ---------- top bar ---------- */
/* ---------- music and sound effects (synthesised in the browser, original tunes) ---------- */
const SND={ctx:null,master:null,mus:null,sfx:null,timer:null,step:0,next:0,track:null,started:false};
const sndPref=()=>{S.snd=S.snd||{music:true,sfx:true,vol:.6};return S.snd};
function sndInit(){if(SND.ctx)return SND.ctx;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;const c=new AC();SND.ctx=c;SND.master=c.createGain();SND.master.connect(c.destination);SND.mus=c.createGain();SND.mus.connect(SND.master);SND.sfx=c.createGain();SND.sfx.connect(SND.master);
  const comp=c.createDynamicsCompressor();SND.master.disconnect();SND.master.connect(comp);comp.connect(c.destination);sndVol();return c}
function sndVol(){if(!SND.ctx)return;const p=sndPref();SND.master.gain.value=p.vol;SND.mus.gain.value=p.music?.32:0;SND.sfx.gain.value=p.sfx?.9:0}
const nf=m=>440*Math.pow(2,(m-69)/12);
function tone(t,m,d,{type='square',g=.2,dest,a=.005,slide=0,det=0}={}){const c=SND.ctx,o=c.createOscillator(),v=c.createGain();o.type=type;o.frequency.setValueAtTime(nf(m),t);if(slide)o.frequency.exponentialRampToValueAtTime(nf(m+slide),t+d);if(det)o.detune.value=det;
  v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+a);v.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(v);v.connect(dest||SND.mus);o.start(t);o.stop(t+d+.05)}
let NOISE=null;function noise(t,d,g,hp=6000,dest){const c=SND.ctx;if(!NOISE){NOISE=c.createBuffer(1,c.sampleRate*.5,c.sampleRate);const x=NOISE.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1}
  const s=c.createBufferSource(),f=c.createBiquadFilter(),v=c.createGain();s.buffer=NOISE;f.type='highpass';f.frequency.value=hp;v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(f);f.connect(v);v.connect(dest||SND.mus);s.start(t);s.stop(t+d+.02)}
function kick(t){const c=SND.ctx,o=c.createOscillator(),v=c.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(45,t+.14);v.gain.setValueAtTime(.55,t);v.gain.exponentialRampToValueAtTime(.001,t+.18);o.connect(v);v.connect(SND.mus);o.start(t);o.stop(t+.2)}
/* tracks: 16th-note grid, 4 bars of 16 steps; chords as midi roots */
const TRACKS={
 joy:{bpm:128,chords:[[60,64,67],[67,71,74],[69,72,76],[65,69,72]],bass:[48,43,45,41],
   mel:[72,-1,76,79,-1,76,74,-1,72,-1,74,76,-1,74,72,-1, 71,-1,74,79,-1,74,71,-1,74,-1,76,74,-1,71,67,-1, 72,-1,76,81,-1,79,76,-1,74,-1,76,79,-1,81,79,-1, 77,-1,76,74,-1,72,74,-1,76,-1,74,72,-1,-1,-1,-1],lead:'square',arp:'triangle'},
 orbit:{bpm:116,chords:[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],bass:[45,41,36,43],
   mel:[69,-1,-1,72,-1,-1,76,-1,74,-1,72,-1,71,-1,72,-1, 65,-1,-1,69,-1,-1,72,-1,74,-1,72,-1,69,-1,-1,-1, 64,-1,-1,67,-1,-1,72,-1,76,-1,79,-1,76,-1,74,-1, 74,-1,-1,71,-1,-1,67,-1,71,-1,74,-1,79,-1,-1,-1],lead:'sawtooth',arp:'square'}};
function musicSched(){const c=SND.ctx,T=TRACKS[SND.track];if(!T)return;const sp=60/T.bpm/4;
  while(SND.next<c.currentTime+.25){const s=SND.step%64,bar=Math.floor(s/16),b=s%16,t=SND.next,ch=T.chords[bar];
    if(b%4===0)kick(t);if(b%4===2)noise(t,.05,.12);if(b===4||b===12)noise(t,.12,.18,1800);
    if(b%2===0)tone(t,T.bass[bar]+(b%8===6?12:0),sp*1.8,{type:'triangle',g:.32});
    tone(t,ch[b%3]+12,sp*.9,{type:T.arp,g:.05});
    const m=T.mel[s];if(m>0){let L=1;while(T.mel[(s+L)%64]===-1&&L<4)L++;tone(t,m,sp*L*.95,{type:T.lead,g:SND.track==='orbit'?.07:.09,det:SND.track==='orbit'?7:0});if(SND.track==='orbit')tone(t,m,sp*L*.95,{type:'sawtooth',g:.05,det:-7})}
    SND.next+=sp;SND.step++}}
function musicPlay(track){const p=sndPref();if(!p.music||!sndInit())return musicStop();if(SND.ctx.state==='suspended')SND.ctx.resume();if(SND.track===track&&SND.timer)return;
  SND.track=track;SND.step=0;SND.next=SND.ctx.currentTime+.08;clearInterval(SND.timer);SND.timer=setInterval(musicSched,60);musicSched()}
function musicStop(){clearInterval(SND.timer);SND.timer=null;SND.track=null}
function musicForView(){if(!SND.started)return;const t=location.hash==='#blocks'?'orbit':'joy';musicPlay(t)}
function sfx(k){const p=sndPref();if(!p.sfx||!sndInit())return;const c=SND.ctx;if(c.state==='suspended')c.resume();const t=c.currentTime+.01,d=SND.sfx;
  if(k==='right'){tone(t,76,.12,{type:'square',g:.18,dest:d});tone(t+.08,79,.12,{type:'square',g:.18,dest:d});tone(t+.16,84,.28,{type:'triangle',g:.25,dest:d});noise(t+.16,.25,.06,8000,d)}
  else if(k==='wrong'){tone(t,62,.16,{type:'sawtooth',g:.09,dest:d,slide:-2});tone(t+.14,57,.3,{type:'sawtooth',g:.09,dest:d,slide:-3})}
  else if(k==='coin'){tone(t,83,.07,{type:'square',g:.12,dest:d});tone(t+.06,88,.2,{type:'square',g:.12,dest:d})}
  else if(k==='level'){[72,76,79,84,88].forEach((m,i)=>tone(t+i*.09,m,.25,{type:'square',g:.13,dest:d}))}
  else if(k==='hit'){noise(t,.18,.35,900,d);tone(t,45,.18,{type:'square',g:.2,dest:d,slide:-12})}
  else if(k==='click'){tone(t,84,.04,{type:'triangle',g:.08,dest:d})}}
function sndBtn(){const p=sndPref(),on=p.music||p.sfx;return`<button class="av snd" id="sndq" aria-label="${on?'Mute sound':'Turn sound on'}" title="${on?'Mute':'Sound on'}">${on?'🔊':'🔇'}</button>`}
function sndToggleAll(){const p=sndPref(),on=p.music||p.sfx;p.music=p.sfx=!on;save();sndVol();if(p.music){SND.started=true;musicForView()}else musicStop();top();if(location.hash==='#profile')vProfile()}
addEventListener('pointerdown',()=>{if(SND.started)return;SND.started=true;if(sndPref().music)musicForView();else sndInit()},{capture:true});
addEventListener('hashchange',()=>setTimeout(musicForView,0));
function top(){
  $('top').innerHTML=`<span class="pill" title="Daily streak"><svg viewBox="0 0 24 24"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9z" fill="#ff8a3d"/></svg>${streakNow()} day streak</span><span class="pill" title="Experience"><svg viewBox="0 0 24 24"><path d="m12 2 3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21l1.5-7L2 9.3l7-.8z" fill="#f7c45c"/></svg>${S.xp} XP · ${RANKS[rankI(S.xp)][1]}</span><span class="pill" title="Coins"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#f7c45c" stroke="#c88a0a" stroke-width="2"/></svg>${S.coins}</span>${sndBtn()}<button class="av" data-go="profile" aria-label="Settings">${esc((S.uname||S.name||'E')[0].toUpperCase())}</button>`;const sq=$('sndq');if(sq)sq.onclick=sndToggleAll;
}

/* ---------- shared rows ---------- */
function lvRow(w,i){const l=WORLDS[w].lv[i],d=!!S.done[l.id],o=lvOpen(w,i);return`<li><button class="jrow ${d?'done':o?'open':''}" data-learn="${w}.${i}" ${o?'':'disabled'}><span class="dot">${d?'✓':''}</span>${glyph(l.sym,w)}<span class="jt"><b>Level ${i+1}: ${esc(l.t)}</b><small>${esc(l.d)}</small></span><span class="chip">${d?'✓ Completed':o?'Start':'Locked'}</span></button></li>`}
function bossRow(w){const B=WORLDS[w].boss,d=!!S.boss[w],o=bossOpen(w);return`<li><button class="jrow ${d?'done':o?'open':''}" data-boss="${w}" ${o?'':'disabled'}><span class="dot">${d?'✓':''}</span><span class="gl" style="display:grid;place-items:center">${MON[w].replace('<svg','<svg style="width:46px;height:40px"')}</span><span class="jt"><b>Boss: ${esc(B.n)}</b><small>${w<WORLDS.length-1?'Beat it to open '+WORLDS[w+1].n:'The final boss'}</small></span><span class="chip">${d?'✓ Beaten':o?'Fight':'Locked'}</span></button></li>`}
const ring=(pct)=>`<svg class="ring" viewBox="0 0 80 80"><circle cx="40" cy="40" r="32" fill="none" stroke="var(--line)" stroke-width="10"/><circle cx="40" cy="40" r="32" fill="none" stroke="var(--acc)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(pct/100*201).toFixed(1)} 201" transform="rotate(-90 40 40)"/><text x="40" y="46" text-anchor="middle" font-weight="800" font-size="17" fill="currentColor">${pct}%</text></svg>`;
const ARC=[['×','Times-table chart','Memorise 12 × 12','chart'],['60s','Speed quiz','Beat your high score','quiz'],['✿','Times circle','Art from times tables','circle'],['½','Fraction pizza','Which slice is bigger?','pizza'],['2,3,5','Prime hunt','Find all 25 primes','primes']];
const arcade=()=>ARC.map(([s,t,d,go],i)=>`<button class="cc" data-go="${go}">${glyph(s,[1,0,2,1,2][i]).replace('class="gl"','class="gl" style="width:64px;height:56px"')}<b>${t}</b><small>${d}</small><span class="arr">→</span></button>`).join('');

/* ---------- views ---------- */
function vHome(){
  const st=applyStyle(),w=cur(),W=WORLDS[w],nx=nextUp(),pct=Math.round(wDone(w)/wTotal(w)*100),stk=streakNow(),dn=S.last===today();
  let cT,cD,cB;if(!nx){cT='Journey complete!';cD='You beat every world. Keep your streak going with the daily challenge.';cB='<button class="btn" data-daily>Daily challenge →</button>'}
  else if(nx.boss){cT=WORLDS[nx.w].boss.n;cD=`Boss battle! Beat it to open ${WORLDS[nx.w+1]?WORLDS[nx.w+1].n:'the end of the journey'}.`;cB=`<button class="btn" data-boss="${nx.w}">Fight →</button>`}
  else{const l=WORLDS[nx.w].lv[nx.i];cT=l.t;cD=`World ${nx.w+1}, level ${nx.i+1}. ${l.d}${/[.?!]$/.test(l.d)?'':'.'}`;cB=`<button class="btn" data-learn="${nx.w}.${nx.i}">Continue →</button>`}
  const nr=rankI(S.xp),nxr=RANKS[nr+1];
  $('v-home').innerHTML=`<div class="card mapcard home-map"><div class="mh"><div><h1>${S.uname||S.name?'Welcome back, '+esc(S.uname||S.name)+'!':'Welcome back!'}</h1><p class="mut">Pick a world on the map. Each island is a grade band, and beating its boss opens the next one.</p></div><div class="cont"><span class="k">Continue learning</span><h2>${esc(cT)}</h2><p class="mut">${esc(cD)}</p>${cB}</div></div>${islandMap('home')}</div>
  <div class="home"><div>
   <div class="row2"><div class="card"><h3>Daily challenge</h3><div class="flame" style="margin:10px 0"><svg viewBox="0 0 24 24"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9z" fill="#ff8a3d"/><path d="M12 12c1 2 3 3 3 5a3 3 0 0 1-6 0c0-1 1-2 1-3 1 1 2 0 2-2z" fill="#ffd166"/></svg><div><span class="bignum">${stk}</span> <b>day streak</b><br><small>${dn?'Done for today. Come back tomorrow!':stk?'Play today to keep it going':'Play today to start a streak'}</small></div></div><button class="btn" data-daily ${dn?'disabled':''}>${dn?'Completed today ✓':'Play today\'s 5 questions'}</button><p class="mut" style="margin:10px 0 0;font-size:13px">The Kreationale tutor goes step by step on every question.</p></div>
   <div class="card"><h3>Your rank</h3><p style="margin:10px 0 8px"><span class="bignum">${S.xp}</span> <small>XP · ${RANKS[nr][1]}</small></p><div class="bar"><i style="width:${nxr?((S.xp-RANKS[nr][0])/(nxr[0]-RANKS[nr][0])*100):100}%"></i></div><p class="mut" style="margin-top:10px">${nxr?`${nxr[0]-S.xp} XP until ${nxr[1]}`:'Top rank reached!'}</p></div></div>
   <div class="sech"><h3>Arcade</h3><button class="link" data-go="courses">All worlds →</button></div><div class="tiles">${arcade()}</div></div>
   <aside class="card"><h2>Courses</h2><p class="mut">World ${w+1}: ${esc(W.n)} · ${esc(W.band)}</p>
    <div class="ov">${ring(pct)}<div><b>World progress</b><br><small>${wDone(w)} of ${wTotal(w)} stops completed</small></div><button class="btn" data-go="world-${w+1}">Open world →</button></div>
    <h3>Math journey</h3><p class="mut">Work through the levels at your own pace. Beat the boss to dive deeper.</p>
    <ul class="jr">${W.lv.map((_,i)=>lvRow(w,i)).join('')}${bossRow(w)}</ul></aside></div>`;
  bindMap($('v-home'),w=>{if(!wOpen(w))return toast(`${WORLDS[w].n} is locked. Beat the boss of World ${w} to open it, or retake the placement quiz.`);go('world-'+(w+1))});
}
function vCourses(){
  applyStyle();
  $('v-courses').innerHTML=`${ocean(`<h1>Courses</h1><p style="max-width:52ch">Six worlds take you from counting all the way to calculus, following what school teaches. The deeper you dive, the harder the math. Pass a level with 8 out of 10, then beat each world's boss to unlock the next.</p>`,Math.min(cur(),2))}
  <div class="dive" style="margin-top:20px">${WORLDS.map((W,w)=>{const o=wOpen(w),d=wDone(w),t=wTotal(w);return`<div class="depth"><div class="dlab">${W.depth}</div></div><button class="wcard ${o?'':'lock'}" style="background:${WBG[w]}" data-go="world-${w+1}"><div><span class="tag">${esc(W.band)}</span><h3 style="margin-top:8px">World ${w+1}: ${esc(W.n)}</h3><p>${esc(W.d)}</p><div class="bar"><i style="width:${d/t*100}%"></i></div><small style="color:#fff;opacity:.85">${d} of ${t} stops · ${W.lv.length} levels and a boss</small></div><span class="btn ${o?'':'ghost'}">${o?(d===t?'Review':d?'Continue':'Start'):'Locked'}</span></button>`}).join('')}</div>
  <p class="note">Not sure where to start? <button class="link" data-go="placement">Take the placement quiz</button></p>`;
}
let WV=0;
function vWorld(){
  ctxW=WV;const st=applyStyle(),W=WORLDS[WV],o=wOpen(WV);
  $('v-world').innerHTML=`${ocean(`<button class="link" data-go="courses">← All worlds</button><h1>World ${WV+1}: ${esc(W.n)}</h1><p><b>${esc(W.band)}</b> · ${W.depth} deep</p><p>${esc(W.d)}</p><p>${wDone(WV)} of ${wTotal(WV)} stops completed${o?'':'. Beat the boss of World '+WV+' to unlock this world, or take the placement quiz.'}</p>`,WV)}
  <div class="lgrid">${W.lv.map((l,i)=>{const op=lvOpen(WV,i),b=S.best[l.id]||0,d=S.done[l.id];return`<button class="lcard" data-learn="${WV}.${i}" ${op?'':'disabled'}>${glyph(l.sym,WV)}<span><small>Level ${i+1}${d?' · completed':op?'':' · locked'}</small><b style="display:block">${esc(l.t)}</b><small>${esc(l.d)}</small><br><span class="stars" aria-label="${b} of 10 best">${d?'★'.repeat(b>=10?3:b>=9?2:1)+'☆'.repeat(b>=10?0:b>=9?1:2):''}</span></span></button>`}).join('')}</div>
  <div class="card bosscard">${MON[WV]}<div><small>World boss</small><h2>${esc(W.boss.n)}</h2><p class="mut">${W.boss.chart?'This shark attacks with times-table facts. Every fact you answer fills in your chart. ':''}Answer ${W.boss.hp} questions before the ${W.boss.time}-second clock runs out. You have 3 hearts.</p></div><button class="btn" data-boss="${WV}" ${bossOpen(WV)?'':'disabled'}>${S.boss[WV]?'Fight again':bossOpen(WV)?'Fight':'Finish all levels first'}</button></div>`;
}
let L=null;
function vProgress(){
  applyStyle();const i=rankI(S.xp),nx=RANKS[i+1],L2={add:'+ and −',mul:'×',div:'÷',mix:'Mix'};
  $('v-progress').innerHTML=`<h1>Your progress</h1><div class="two" style="margin-top:18px"><div class="card"><h3>Rank</h3><p style="margin:8px 0"><span class="bignum">${RANKS[i][1]}</span></p><div class="bar"><i style="width:${nx?((S.xp-RANKS[i][0])/(nx[0]-RANKS[i][0])*100):100}%"></i></div><p class="mut">${nx?`${S.xp} XP. ${nx[0]-S.xp} more to become a ${nx[1]}.`:`${S.xp} XP. You reached the top rank!`}</p><div class="ladder" style="margin-top:14px">${RANKS.map((r,j)=>`<div class="${j<=i?'got':''} ${j===i?'now':''}"><span>${r[1]}</span><span>${r[0].toLocaleString('en-US')} XP</span></div>`).join('')}</div></div>
  <div style="display:grid;gap:20px"><div class="card"><h3>Worlds</h3>${WORLDS.map((W,w)=>`<div class="wp"><span>${w+1}. ${esc(W.n)}</span><div class="bar"><i style="width:${wDone(w)/wTotal(w)*100}%"></i></div><small>${wOpen(w)?wDone(w)+' / '+wTotal(w):'Locked'}</small></div>`).join('')}<p class="mut">${S.placed?`Placement: started in World ${(S.placeW||0)+1}${S.grade?' ('+esc(S.grade)+')':''}.`:'No placement quiz taken yet.'}</p></div>
  <div class="card"><h3>Times-table chart</h3><p style="margin:8px 0"><span class="bignum">${factsKnown()}</span> <small>of 144 facts memorised</small></p><div class="bar"><i style="width:${factsKnown()/144*100}%"></i></div><button class="btn" style="margin-top:12px" data-go="chart">Practise the chart →</button></div>
  <div class="card"><h3>Speed quiz high scores</h3><div style="overflow-x:auto"><table><thead><tr><th>#</th><th class="n">Score</th><th>Mode</th><th>Date</th></tr></thead><tbody>${S.scores.length?S.scores.map((s,j)=>`<tr><td>${j+1}</td><td class="n"><b>${s.s}</b></td><td>${L2[s.l]||''}</td><td>${esc(s.d)}</td></tr>`).join(''):'<tr><td colspan="4" class="mut">No scores yet. Play a speed quiz!</td></tr>'}</tbody></table></div><button class="btn" style="margin-top:12px" data-go="quiz">Beat your best →</button></div></div></div>`;
}
const SHOP=[{id:'none',ty:'hat',n:'No hat',p:0},{id:'party',ty:'hat',n:'Party hat',p:60},{id:'shades',ty:'hat',n:'Cool shades',p:90},{id:'crown',ty:'hat',n:'Golden crown',p:150},{id:'wizard',ty:'hat',n:'Wizard hat',p:250},{id:'trident',ty:'hat',n:'Golden Trident',p:0,ex:'1st place'},{id:'pearl',ty:'hat',n:'Pearl Crown',p:0,ex:'2nd place'},{id:'starfish',ty:'hat',n:'Bronze Starfish',p:0,ex:'3rd place'},
 {id:'ocean',ty:'skin',n:'Ocean theme',p:0,c:['#d6edfb','#f7c45c','#3d8bea']},{id:'sunset',ty:'skin',n:'Sunset theme',p:120,c:['#ffe2d3','#ff9f5a','#e0577a']},{id:'kelp',ty:'skin',n:'Kelp forest theme',p:120,c:['#d7f3e2','#f2cf4a','#1f9d74']},
 {id:'rainbow',ty:'pal',n:'Rainbow circle',p:0,c:['#ef5a4c','#f7c45c','#3d8bea']},{id:'neon',ty:'pal',n:'Neon circle',p:70,c:['#ff2bd6','#00e5ff','#b6ff00']},{id:'deep',ty:'pal',n:'Deep sea circle',p:70,c:['#0b6bcb','#33c3f0','#9be7ff']}];
const STIT={hat:'Dolphin hats (playful style)',skin:'Colour themes (playful style)',pal:'Times-circle colours'};
function vShop(){applyStyle();
  $('v-shop').innerHTML=`<div class="row" style="justify-content:space-between"><h1>Rewards shop</h1><span class="pill" style="font-size:18px">${S.coins} coins</span></div><p class="mut">You earn 1 coin for every 2 XP. Spend them on hats for your dolphin, colour themes and times-circle colours.</p>`+
  ['hat','skin','pal'].map(ty=>`<div class="sech"><h3>${STIT[ty]}</h3></div><div class="shop">${SHOP.filter(x=>x.ty===ty).map(x=>{const own=S.owned.includes(x.id),eq=S[ty]===x.id;const pv=ty==='hat'?dolphin(x.id):`<div class="sw">${x.c.map(c=>`<i style="background:${c}"></i>`).join('')}</div>`;
   const b=eq?'<button class="btn ghost" disabled>Equipped</button>':x.ex&&!own?`<button class="btn ghost" data-go="leaderboard">Win ${x.ex} on the leaderboard</button>`:own?`<button class="btn ghost" data-eq="${x.id}">Equip</button>`:S.coins>=x.p?`<button class="btn" data-buy="${x.id}">Buy for ${x.p} coins</button>`:`<button class="btn" disabled>Need ${x.p-S.coins} more coins</button>`;return`<div class="card item ${x.ex?'excl':''}"><div class="pv">${pv}</div><b>${x.n}</b>${x.ex?'<small>Leaderboard exclusive</small>':''}${b}</div>`}).join('')}</div>`).join('');
}
function vProfile(){applyStyle();
  $('v-profile').innerHTML=`<h1>Settings</h1><div class="card" style="margin-top:18px;display:grid;gap:22px;max-width:640px">
  <div><h3>Username</h3><p class="mut">Shown on the leaderboard. Use 3 to 16 letters, numbers or _. Don't use your real name.</p><form class="typed" id="unf2" style="justify-content:flex-start"><input id="nm" maxlength="16" autocomplete="off" aria-label="Username" value="${esc(S.uname)}" style="font-size:18px"><button class="btn">Save</button></form><p class="msg" id="unmsg2" style="text-align:left"></p></div>
  <div><h3>Music and sounds</h3><p class="mut">Upbeat background music, plus sounds for right and wrong answers.</p><div class="sndset"><label class="sw"><input type="checkbox" id="smus" ${sndPref().music?'checked':''}><span></span>Background music</label><label class="sw"><input type="checkbox" id="ssfx" ${sndPref().sfx?'checked':''}><span></span>Sound effects</label><label class="vol">Volume <input type="range" id="svol" min="0" max="1" step="0.05" value="${sndPref().vol}" aria-label="Volume"></label><button class="btn ghost" id="stest" style="min-height:36px">Test sounds</button></div></div>
  <div><h3>Placement quiz</h3><p class="mut">Retake it to find a better starting world. Your XP and coins stay.</p><button class="btn ghost" data-go="placement">Retake placement quiz</button></div>
  <div><h3>Start fresh</h3><p class="mut">Clears XP, coins, levels, streak, high scores, chart and shop items saved in this browser.</p><div class="row"><button class="btn ghost" id="rs1">Reset all progress</button><button class="btn" id="rs2" hidden style="background:var(--bad);color:#fff">Yes, reset everything</button></div></div>
  <p class="note">Progress is saved in this browser only.</p></div>`;
  $('unf2').onsubmit=async e=>{
    e.preventDefault();
    const message=$('unmsg2');
    if(await saveUsername($('nm').value.trim(),message))message.textContent='Saved!'
  };
  $('smus').onchange=e=>{sndPref().music=e.target.checked;save();sndVol();if(e.target.checked){SND.started=true;musicForView()}else musicStop();top()};
  $('ssfx').onchange=e=>{sndPref().sfx=e.target.checked;save();sndVol();top()};
  $('svol').oninput=e=>{sndPref().vol=+e.target.value;save();sndVol()};
  $('stest').onclick=()=>{sfx('right');setTimeout(()=>sfx('wrong'),700)};
  $('rs1').onclick=()=>{$('rs2').hidden=false};
  $('rs2').onclick=()=>{const n=S.name,u=S.uname,pz=S.prized,ow=S.owned.filter(x=>PRIZES.some(p=>p.id===x));S=fresh();S.name=n;S.uname=u;S.prized=pz;S.owned.push(...ow);save();top();location.hash='placement';location.reload()};
}


/* ---------- animated visuals for questions ---------- */
WORLDS.forEach(W=>W.lv.forEach(l=>{const g=l.g;l.g=(...a)=>{const q=g(...a);q.lid=l.id;return q}}));
const dl=(i,step=45,base=0)=>`style="animation-delay:${base+i*step}ms"`;
const fishI=(x,y,c,cls='',d='')=>`<g class="pa ${cls}" ${d}><g transform="translate(${x} ${y})"><path d="M8 0 15-6V6Z" fill="${c}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><ellipse rx="10" ry="7" fill="${c}" stroke="${INK}" stroke-width="1.5"/><circle cx="-4" cy="-2" r="1.8" fill="${INK}"/></g></g>`;
function vCount(a,b,op,miss){const n=op==='+'?a+b:a,per=Math.min(10,n),rows=Math.ceil(n/per),W=per*32+24,H=rows*30+16;let s='';
  for(let k=0;k<n;k++){const x=22+(k%per)*32+(k%per>=5?6:0),y=18+Math.floor(k/per)*30;
    if(op==='+')s+=k<a?fishI(x,y,'#ff9a3d','',dl(k,50)):miss?`<g class="pa" ${dl(k,50,300)}><circle cx="${x}" cy="${y}" r="10" fill="none" stroke="var(--mut)" stroke-width="2" stroke-dasharray="4 3"/><text x="${x}" y="${y+5}" text-anchor="middle" font-size="13" font-weight="800" fill="var(--mut)">?</text></g>`:fishI(x,y,'#3d8bea','',dl(k,50,350));
    else s+=fishI(x,y,'#ff9a3d',k>=a-b?'away':'',k>=a-b?`style="animation-delay:${k*40}ms,${a*40+500+(k-a+b)*120}ms"`:dl(k,40))}
  return`<svg viewBox="0 0 ${W} ${H}" style="max-width:${Math.min(W*1.5,460)}px" class="va" role="img" aria-label="${a} ${op==='+'?'plus':'take away'} ${b}">${s}</svg>`}
function vLine(a,b,op,lo,hi,step){const W=440,X=v=>20+(v-lo)/(hi-lo)*(W-40),e=op==='+'?a+b:a-b;let s=`<path d="M10 70H${W-10}" stroke="var(--ink)" stroke-width="2.5"/>`;
  for(let v=lo;v<=hi;v+=step)s+=`<path d="M${X(v)} 64v12" stroke="var(--ink)" stroke-width="2"/><text x="${X(v)}" y="94" text-anchor="middle" font-size="12" fill="var(--mut)">${dash(String(v))}</text>`;
  const x1=X(a),x2=X(e),mid=(x1+x2)/2,hgt=Math.min(56,Math.abs(x2-x1)/2+12);
  s+=`<circle cx="${x1}" cy="70" r="7" fill="#ff9a3d" stroke="${INK}" stroke-width="2"/><path class="drw" d="M${x1} 64Q${mid} ${64-hgt*1.6} ${x2} 64" stroke="var(--blue)" stroke-width="3.5" fill="none" stroke-linecap="round"/><text class="pa" ${dl(0,0,900)} x="${mid}" y="${Math.max(14,64-hgt*0.8-6)}" text-anchor="middle" font-size="15" font-weight="800" fill="var(--blue)">${op==='+'?'+':'−'}${b}</text><g class="pa" ${dl(0,0,1100)}><circle cx="${x2}" cy="70" r="9" fill="var(--acc)" stroke="${INK}" stroke-width="2"/><text x="${x2}" y="75" text-anchor="middle" font-size="12" font-weight="800" fill="${INK}">?</text></g>`;
  return`<svg viewBox="0 0 ${W} 104" class="va" role="img" aria-label="Number line jump from ${a}">${s}</svg>`}
function vArray(a,b){const c=Math.max(a,b),r=Math.min(a,b),sz=Math.min(26,300/c),W=c*sz+60,H=r*sz+40;let s='';
  for(let i=0;i<r;i++)for(let j=0;j<c;j++)s+=`<circle class="pa" ${dl(i*c+j,22)} cx="${50+j*sz+sz/2}" cy="${14+i*sz+sz/2}" r="${sz*.36}" fill="${['#ff9a3d','#3d8bea','#3fbf6a','#e0577a'][i%4]}" stroke="${INK}" stroke-width="1.2"/>`;
  s+=`<text x="42" y="${14+r*sz/2+4}" text-anchor="end" font-size="13" font-weight="800" fill="var(--mut)">${r} rows</text><text x="${50+c*sz/2}" y="${H-6}" text-anchor="middle" font-size="13" font-weight="800" fill="var(--mut)">${c} in each row</text>`;
  return`<svg viewBox="0 0 ${W} ${H}" style="max-width:${Math.min(W*1.3,440)}px" class="va" role="img" aria-label="${r} rows of ${c}">${s}</svg>`}
function vArea(a,b){const sp=n=>n>=10&&n%10?[n-n%10,n%10]:[n],A=sp(a),B=sp(b),W=380,H=220,cols=['#ffd9a8','#cfe6ff','#d4f5df','#f9d0dd'];let s='',x=40,k=0;
  A.forEach(av=>{const w=(W-50)*av/a;let y=30;B.forEach(bv=>{const h=(H-40)*bv/b;s+=`<g class="pa" ${dl(k,250)}><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${cols[k%4]}" stroke="${INK}" stroke-width="2"/><text x="${x+w/2}" y="${y+h/2+5}" text-anchor="middle" font-size="${Math.max(11,Math.min(16,w/5))}" font-weight="800" fill="${INK}">${av} × ${bv}</text></g>`;y+=h;k++});
    s+=`<text x="${x+w/2}" y="22" text-anchor="middle" font-size="14" font-weight="800" fill="var(--ink)">${av}</text>`;x+=w});
  let y=30;B.forEach(bv=>{const h=(H-40)*bv/b;s+=`<text x="32" y="${y+h/2+5}" text-anchor="end" font-size="14" font-weight="800" fill="var(--ink)">${bv}</text>`;y+=h});
  return`<svg viewBox="0 0 ${W} ${H}" style="max-width:340px" class="va" role="img" aria-label="Area model for ${a} times ${b}">${s}</svg>`}
function vGroups(n,g){const q=Math.floor(n/g),rem=n%g,cw=Math.min(100,420/Math.min(g,4)),per=Math.min(g,4),rows=Math.ceil(g/per),inner=Math.ceil(Math.sqrt(q||1)),ds=Math.min(22,(cw-24)/inner),bh=inner*ds+26,W=per*cw+10,H=rows*(bh+12)+(rem?36:6);let s='';
  for(let i=0;i<g;i++){const bx=6+(i%per)*cw,by=6+Math.floor(i/per)*(bh+12);s+=`<rect x="${bx}" y="${by}" width="${cw-10}" height="${bh}" rx="14" fill="var(--soft)" stroke="var(--line)" stroke-width="2"/>`}
  for(let k=0;k<q*g;k++){const i=k%g,j=Math.floor(k/g),bx=6+(i%per)*cw,by=6+Math.floor(i/per)*(bh+12),x=bx+(cw-10)/2-(inner*ds)/2+(j%inner)*ds+ds/2,y=by+13+Math.floor(j/inner)*ds+ds/2;s+=`<circle class="pa" ${dl(k,35)} cx="${x}" cy="${y}" r="${ds*.38}" fill="#3d8bea" stroke="${INK}" stroke-width="1"/>`}
  for(let k=0;k<rem;k++)s+=`<circle class="pa" ${dl(q*g+k,35,200)} cx="${16+k*16}" cy="${H-16}" r="6" fill="#ef5a4c" stroke="${INK}" stroke-width="1"/>`;
  if(rem)s+=`<text x="${24+rem*16}" y="${H-11}" font-size="13" font-weight="700" fill="var(--mut)">left over</text>`;
  return`<svg viewBox="0 0 ${W} ${H}" style="max-width:${Math.min(W*1.2,440)}px" class="va" role="img" aria-label="${n} shared into ${g} groups">${s}</svg>`}
function vFrac(list,op){const W=400,bh=34;let s='',y=8;list.forEach(([n,d],i)=>{s+=`<text x="4" y="${y+bh/2+6}" font-size="16" font-weight="800" fill="var(--ink)">${n}/${d}</text>`;for(let k=0;k<d;k++){const w=(W-60)/d;s+=`<rect x="${56+k*w}" y="${y}" width="${w}" height="${bh}" fill="${k<n?['#ff9a3d','#3d8bea','#3fbf6a'][i]:'var(--card)'}" stroke="${INK}" stroke-width="1.5" class="${k<n?'pa':''}" ${k<n?dl(k+i*6,90):''}/>`}y+=bh+(op&&i===0?26:14);if(op&&i===0)s+=`<text x="${W/2}" y="${y-8}" text-anchor="middle" font-size="18" font-weight="800" fill="var(--mut)">${op}</text>`});
  return`<svg viewBox="0 0 ${W} ${y}" class="va" role="img" aria-label="Fraction bars">${s}</svg>`}
function vHundred(n){let s='';for(let k=0;k<100;k++){const x=(k%10)*22,y=Math.floor(k/10)*22;s+=`<rect x="${x+1}" y="${y+1}" width="20" height="20" rx="3" fill="${k<n?'var(--blue)':'var(--soft)'}" stroke="var(--line)" class="${k<n?'pa':''}" ${k<n?dl(k,12):''}/>`}return`<svg viewBox="0 0 222 222" style="max-width:220px" class="va" role="img" aria-label="${n} out of 100 shaded">${s}</svg>`}
function vRound(n,u){const lo=Math.floor(n/u)*u,hi=lo+u,W=440,X=v=>30+(v-lo)/(hi-lo)*(W-60);const f=v=>v.toLocaleString('en-US');
  return`<svg viewBox="0 0 ${W} 100" class="va" role="img" aria-label="${n} between ${lo} and ${hi}"><path d="M20 60H${W-20}" stroke="var(--ink)" stroke-width="2.5"/>${[lo,lo+u/2,hi].map((v,i)=>`<path d="M${X(v)} ${i===1?52:48}v${i===1?16:24}" stroke="${i===1?'var(--mut)':'var(--ink)'}" stroke-width="2.5" ${i===1?'stroke-dasharray="3 3"':''}/><text x="${X(v)}" y="92" text-anchor="middle" font-size="13" font-weight="${i===1?600:800}" fill="${i===1?'var(--mut)':'var(--ink)'}">${f(v)}${i===1?' (halfway)':''}</text>`).join('')}<g class="slide" style="--from:${X(lo)-X(n)}px"><circle cx="${X(n)}" cy="60" r="8" fill="#ff9a3d" stroke="${INK}" stroke-width="2"/><text x="${X(n)}" y="38" text-anchor="middle" font-size="15" font-weight="800" fill="var(--ink)">${f(n)}</text></g></svg>`}
function vBalance(L,R){return`<svg viewBox="0 0 400 190" class="va" role="img" aria-label="Balance: ${esc(L)} equals ${esc(R)}"><path d="M200 70v100M160 176h80" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/><g class="tilt"><path d="M60 70h280" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/><circle cx="200" cy="70" r="7" fill="var(--acc)" stroke="${INK}" stroke-width="2"/><path d="M80 70l-26 50M80 70l26 50M320 70l-26 50M320 70l26 50" stroke="var(--mut)" stroke-width="2"/><path d="M38 120h84a42 14 0 0 1-84 0zM278 120h84a42 14 0 0 1-84 0z" fill="var(--acc2)" stroke="${INK}" stroke-width="2"/><rect x="18" y="86" width="124" height="30" rx="8" fill="#ff9a3d" stroke="${INK}" stroke-width="2"/><text x="80" y="107" text-anchor="middle" font-size="15" font-weight="800" fill="${INK}">${esc(dash(L))}</text><rect x="258" y="86" width="124" height="30" rx="8" fill="#3d8bea" stroke="${INK}" stroke-width="2"/><text x="320" y="107" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">${esc(dash(R))}</text></g></svg>`}
const CMAP={red:'#ef5a4c',blue:'#3d8bea',green:'#3fbf6a',yellow:'#f7c45c',white:'#f4f7fb',black:'#2a3346',purple:'#8a5bd6',orange:'#ff9a3d'};
function vMarbles(list){let s='<path d="M120 40q-90 10-90 90 0 60 90 60t90-60q0-80-90-90z" fill="var(--soft)" stroke="var(--ink)" stroke-width="3"/><path d="M90 40q30-14 60 0" stroke="var(--ink)" stroke-width="3" fill="none"/>',k=0;const tot=list.reduce((a,b)=>a+b[1],0),per=Math.ceil(Math.sqrt(tot*1.4)),r=Math.min(14,70/per);
  list.forEach(([c,n])=>{for(let i=0;i<n;i++,k++){const x=120-(per-1)*r+(k%per)*r*2,y=160-Math.floor(k/per)*r*2;s+=`<circle class="pa drop" ${dl(k,90)} cx="${x}" cy="${y}" r="${r-1.5}" fill="${CMAP[c]}" stroke="${INK}" stroke-width="1.5"/>`}});
  return`<svg viewBox="0 0 240 200" style="max-width:220px" class="va" role="img" aria-label="Bag of marbles">${s}</svg>`}
const vCoins=n=>`<svg viewBox="0 0 ${n*80} 80" style="max-width:${n*80}px" class="va" role="img" aria-label="${n} coins">${Array.from({length:n},(_,i)=>`<g class="flip" style="animation-delay:${i*200}ms;transform-origin:${40+i*80}px 40px"><circle cx="${40+i*80}" cy="40" r="30" fill="#f7c45c" stroke="#c88a0a" stroke-width="4"/><text x="${40+i*80}" y="48" text-anchor="middle" font-size="22" font-weight="800" fill="#8a5a00">H/T</text></g>`).join('')}</svg>`;
const vCircle=(r,u,diam)=>`<svg viewBox="0 0 240 200" style="max-width:240px" class="va" role="img" aria-label="Circle with ${diam?'diameter':'radius'} ${r}"><circle class="drw" cx="120" cy="100" r="80" fill="var(--sea)" stroke="var(--blue)" stroke-width="4"/><path class="pa" ${dl(0,0,900)} d="M${diam?40:120} 100H200" stroke="#ef5a4c" stroke-width="4"/><circle cx="120" cy="100" r="5" fill="${INK}"/><text class="pa" ${dl(0,0,1100)} x="${diam?120:160}" y="92" text-anchor="middle" font-size="15" font-weight="800" fill="#ef5a4c">${diam?'d':'r'} = ${r} ${esc(u)}</text></svg>`;
function vSquare(n){const k=Math.round(Math.sqrt(n));if(k*k!==n||k>12)return'';const sz=Math.min(22,200/k);let s='';for(let i=0;i<k*k;i++)s+=`<rect class="pa" ${dl(i,15)} x="${(i%k)*sz+30}" y="${Math.floor(i/k)*sz+4}" width="${sz-2}" height="${sz-2}" rx="3" fill="#3d8bea"/>`;
  return`<svg viewBox="0 0 ${k*sz+40} ${k*sz+30}" style="max-width:${Math.min(240,k*sz*1.5+60)}px" class="va" role="img" aria-label="${n} squares in a square">${s}<text x="${30+k*sz/2}" y="${k*sz+24}" text-anchor="middle" font-size="13" font-weight="800" fill="var(--mut)">? across</text><text x="24" y="${k*sz/2+8}" text-anchor="end" font-size="13" font-weight="800" fill="var(--mut)">?</text></svg>`}
function vBars(vals,lab){const mx=Math.max(...vals),W=Math.max(200,vals.length*56+20),H=170;return`<svg viewBox="0 0 ${W} ${H}" style="max-width:${Math.min(440,W*1.2)}px" class="va" role="img" aria-label="Bar chart">${vals.map((v,i)=>{const h=(H-50)*Math.abs(v)/mx,x=20+i*56;return`<rect class="gro" ${dl(i,120)} x="${x}" y="${H-28-h}" width="40" height="${h}" rx="6" fill="${['#3d8bea','#ff9a3d','#3fbf6a','#e0577a','#8a5bd6','#f7c45c'][i%6]}"/><text class="pa" ${dl(i,120,300)} x="${x+20}" y="${H-34-h}" text-anchor="middle" font-size="13" font-weight="800" fill="var(--ink)">${lab?lab(v,i):v}</text>`}).join('')}<path d="M10 ${H-28}H${W-10}" stroke="var(--ink)" stroke-width="2"/></svg>`}
function vStairs(n){const sz=Math.min(24,300/n);let s='',k=0;for(let c=1;c<=n;c++)for(let r=0;r<c;r++,k++)s+=`<rect class="pa" ${dl(k,18)} x="${10+(c-1)*sz}" y="${10+(n-1-r)*sz}" width="${sz-2}" height="${sz-2}" rx="3" fill="${['#3d8bea','#ff9a3d','#3fbf6a'][c%3]}"/>`;return`<svg viewBox="0 0 ${n*sz+20} ${n*sz+20}" style="max-width:${Math.min(300,n*sz*1.4+20)}px" class="va" role="img" aria-label="Staircase of blocks">${s}</svg>`}
const NUMS=t=>(t.replace(/−/g,'-').replace(/(\d),(?=\d{3})/g,'$1').match(/-?\d+(\.\d+)?/g)||[]).map(Number);
function autoArt(q){if(q.art)return q.art;const id=q.lid,t=((q.big?q.big+' ':'')+q.p).replace(/−/g,'-').replace(/(\d),(?=\d{3})/g,'$1');let m;
 try{
  if(['add20','sub20','add100','money'].includes(id)){let a,b,op,miss=false;
    if((m=/(\d+)\s*\+\s*\?\s*=\s*(\d+)/.exec(t))){a=+m[1];b=+m[2]-a;op='+';miss=true}
    else if((m=/(\d+)\s*-\s*\?\s*=\s*(\d+)/.exec(t))){a=+m[1];b=a-+m[2];op='-'}
    else if((m=/(\d+)\s*([+-])\s*(\d+)/.exec(t))){a=+m[1];op=m[2];b=+m[3]}
    else if(/\?/.test(t.replace(/\?$/,'').replace(/\?\s*$/,'')))return'';
    else{const n=NUMS(t);if(n.length>=2){a=n[0];b=n[1];op=/away|left|buy|spend|eat|gave|give|fewer|lost/i.test(t)?'-':'+'}}
    if(a==null||op==='-'&&b>a)return'';
    if((op==='+'?a+b:a)<=20)return vCount(a,b,op,miss);
    const hi=Math.ceil(Math.max(a,op==='+'?a+b:a)/10)*10,lo=Math.max(0,Math.floor(Math.min(a,op==='+'?a:a-b)/10)*10-10);return vLine(a,b,op,lo,hi+(hi-lo<=40?0:0),hi-lo>60?20:10)}
  if(id==='int'&&(m=/(-?\d+)\s*([+-])\s*\(?(-?\d+)\)?/.exec(t))){let a=+m[1],b=+m[3],op=m[2];if(b<0){b=-b;op=op==='+'?'-':'+'}const e=op==='+'?a+b:a-b;if(Math.max(Math.abs(a),Math.abs(e))>12)return'';return vLine(a,b,op,-12,12,2)}
  if(['mult2','chart','div','longdiv'].includes(id)){
    if((m=/\?\s*×\s*(\d+)\s*=\s*(\d+)/.exec(t))&&+m[2]<=60)return vGroups(+m[2],+m[1]);
    if((m=/(\d+)\s*÷\s*(\d+)/.exec(t))&&+m[1]<=60&&+m[2]<=8)return vGroups(+m[1],+m[2]);
    if((m=/(\d+)\s*×\s*(\d+)/.exec(t))){const a=+m[1],b=+m[2];if(a<=12&&b<=12)return vArray(a,b);if(a<100&&b<100)return vArea(a,b)}}
  if(['fracadd','fracs'].includes(id)){const fs=[...t.matchAll(/(\d+)\/(\d+)/g)].map(x=>[+x[1],+x[2]]).filter(([n,d])=>d<=12&&n<=d);if(fs.length===2&&!/\?/.test(t.split('=')[1]||''))return vFrac(fs,/\+/.test(t)?'+':/-\s*\d+\//.test(t)?'−':'')}
  if(id==='dec'&&(m=/(\d+)\/100\b/.exec(t)))return vHundred(+m[1]);
  if(id==='round'&&(m=/Round (\d+) to the nearest (10|100|1000)\b/.exec(t)))return vRound(+m[1],+m[2]);
  if(id==='pct'&&(m=/(\d+)%/.exec(t))&&+m[1]<=100)return vHundred(+m[1]);
  if(['eq','solve'].includes(id)&&(m=/Solve for x:\s*(.+?)\s*=\s*(.+)$/.exec(q.p)))return vBalance(m[1],m[2]);
  if(id==='prob'){const ms=[...t.matchAll(/(\d+) (red|blue|green|yellow|white|black|purple|orange)/g)].map(x=>[x[2],+x[1]]);if(ms.length&&ms.reduce((a,b)=>a+b[1],0)<=20)return vMarbles(ms);if(/coin/i.test(t)){const k=/three times|3 times/i.test(t)?3:/twice|two/i.test(t)?2:1;return vCoins(k)}}
  if(id==='geo2'&&(m=/(radius|diameter) (\d+(?:\.\d+)?) ?(\w+)/.exec(t)))return vCircle(+m[2],m[3],m[1]==='diameter');
  if(id==='expo'&&(m=/√(\d+)/.exec(t)))return vSquare(+m[1]);
  if(id==='stats'){const n=NUMS(t.split(/scored|were|are|:/).slice(1).join(' ')).filter(x=>x>=0);if(n.length>=3&&n.length<=8)return vBars(n)}
  if(id==='seq'&&(m=/1 \+ 2 \+ 3 \+ \.\.\. \+ (\d+)/.exec(t))&&+m[1]<=12)return vStairs(+m[1]);
  if(id==='sys'&&(m=/\$(\d+) to join plus \$(\d+) a month\. Gym B charges \$(\d+) to join plus \$(\d+)/.exec(t))){const[fa,pa,fb,pb]=m.slice(1).map(Number),ans=(fb-fa)/(pa-pb),xm=Math.max(6,Math.ceil(ans*1.6)),ym=Math.ceil(Math.max(fa+pa*xm,fb+pb*xm)*1.1/10)*10,ys=Math.ceil(ym/6/10)*10;
    return M.plot({fns:[{f:x=>fa+pa*x,c:'#ff9a3d'},{f:x=>fb+pb*x,c:'#3d8bea'}],xr:[-.3,xm],yr:[-ym*.05,ym],step:xm>12?2:1,lab:xm>12?4:2,ystep:ys,ylab:ys*2}).replace('class="plot"','class="plot dl"')+`<p class="leg"><i style="background:#ff9a3d"></i>Gym A <i style="background:#3d8bea"></i>Gym B</p>`}
  if(id==='growth'&&(m=/\$(\d+) and (loses|gains|grows) (\d+)%/.exec(t))){const p=+m[1],r=(m[2]==='loses'?-1:1)*+m[3]/100;return vBars([p,p*(1+r),p*(1+r)**2,p*(1+r)**3].map(Math.round),(v,i)=>i?'Year '+i:'$'+v)}
 }catch(e){}return''}

/* ---------- celebration effects ---------- */
function burst(el,n=18){if(reduce||!el)return;const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,C=['#f7c45c','#3d8bea','#ef5a4c','#3fbf6a','#e0577a','#8a5bd6'];
  for(let i=0;i<n;i++){const d=document.createElement('i'),a=Math.random()*Math.PI*2,v=60+Math.random()*90;d.className='cf';d.style.cssText=`left:${cx}px;top:${cy}px;background:${C[i%6]};--dx:${Math.cos(a)*v}px;--dy:${Math.sin(a)*v-40}px;--rot:${Math.random()*720-360}deg;${i%3?'border-radius:50%':''}`;document.body.appendChild(d);setTimeout(()=>d.remove(),1000)}}
function floatTxt(el,txt,col){if(!el)return;const r=el.getBoundingClientRect(),d=document.createElement('b');d.className='ftxt';d.textContent=txt;d.style.cssText=`left:${r.left+r.width/2}px;top:${r.top+r.height*.3}px;color:${col||'var(--ok)'}`;document.body.appendChild(d);setTimeout(()=>d.remove(),1200)}
function rain(){if(reduce)return;const C=['#f7c45c','#3d8bea','#ef5a4c','#3fbf6a','#e0577a','#8a5bd6'];for(let i=0;i<80;i++){const d=document.createElement('i');d.className='cf rain';d.style.cssText=`left:${Math.random()*100}vw;top:-20px;background:${C[i%6]};animation-delay:${Math.random()*900}ms;animation-duration:${1600+Math.random()*1400}ms;--rot:${Math.random()*900}deg;${i%2?'border-radius:50%':''}`;document.body.appendChild(d);setTimeout(()=>d.remove(),4200)}}
function anim(el,cls){if(!el||reduce)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)}

/* ---------- question renderer ---------- */
const PRAISE=['Nice!','Correct!','Yes!','Great work!','Spot on!'];
function check(raw,q){const t=raw.replace(/[−–]/g,'-').replace(/[^0-9./-]/g,'');if(!t)return null;let v;if(t.includes('/')){const[a,b]=t.split('/').map(Number);v=a/b}else v=Number(t);if(!isFinite(v))return false;return Math.abs(v-q.a)<=(q.tol||1e-6)}
function qView(box,q,done,auto,opt={}){
  const u=q.unit==='$'?'':q.unit?` ${q.unit}`:'';
  const art=autoArt(q);anim(box,'qin');
  box.innerHTML=`${art?`<div class="art" title="Tap to replay">${art}</div>`:''}<p class="prompt">${esc(dash(q.p))}</p>${q.big?`<div class="big ${q.big.length>11?'long':''}">${esc(dash(q.big))}</div>`:''}${q.input?`<form class="typed"><input aria-label="Your answer" placeholder="Your answer" autocomplete="off" inputmode="text"><button class="btn">Check</button></form>`:`<div class="ans">${q.o.map(o=>`<button type="button" data-v="${esc(String(o))}">${esc(disp(o))}</button>`).join('')}</div>`}<p class="msg" aria-live="polite"></p><p class="why"></p><div class="row nx" style="justify-content:center;margin-top:10px"></div>`;
  let doneOnce=false;
  const finish=(ok,el)=>{if(doneOnce)return;doneOnce=true;sfx(ok?'right':'wrong');if(ok){burst(el);anim(el,'pop')}else anim(el,'shake');if(opt.onResult)opt.onResult(ok,el);const ans=(q.unit==='$'?'$':'')+disp(q.a)+u;document.dispatchEvent(new CustomEvent('kre:result',{detail:{box,q,ok,ans}}));box.querySelector('.msg').textContent=ok?PRAISE[ri(0,4)]:`Not quite. The answer is ${ans}.`;if(!ok&&q.ex)box.querySelector('.why').textContent=dash(q.ex);
    if(!opt.manual&&(auto||ok))setTimeout(()=>done(ok),ok?650:1600);else{const n=box.querySelector('.nx');n.innerHTML=`<button class="btn">${opt.next||'Next →'}</button>`;const b=n.firstChild;b.onclick=()=>done(ok);b.focus()}};
  if(q.input){const f=box.querySelector('form'),inp=f.querySelector('input');f.onsubmit=e=>{e.preventDefault();if(doneOnce)return;const ok=check(inp.value,q);if(ok===null)return;inp.classList.add(ok?'r':'w');inp.readOnly=true;finish(ok,inp)};if(matchMedia('(pointer:fine)').matches&&!opt.still)inp.focus()}
  else box.querySelector('.ans').onclick=e=>{const b=e.target.closest('button');if(!b||doneOnce)return;const ok=b.dataset.v===String(q.a);b.classList.add(ok?'r':'w');if(!ok){const c=[...box.querySelectorAll('.ans button')].find(x=>x.dataset.v===String(q.a));if(c)c.classList.add('r')}finish(ok,b)};
  const ar=box.querySelector('.art');if(ar&&!q.art)ar.onclick=()=>{ar.innerHTML=art};
  /* Kreationale tutor: announce the question so the hint panel can mount. The tutor module seals the answer before it drafts anything. */
  if(opt.tutor){box.dataset.kq='1';box._kq={box,q,ctx:opt.tutor};document.dispatchEvent(new CustomEvent('kre:question',{detail:box._kq}))}else{delete box.dataset.kq;box._kq=null}
}

/* ---------- play engine ---------- */
let P=null;
function seeded(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function stopP(){if(P){clearInterval(P.timer);P=null}}
function startLesson(w,i){stopP();L={w,i,tab:'practice'};LP=null;go('learn')}
function startBoss(w){stopP();const W=WORLDS[w],B=W.boss;P={m:'boss',w,t:`Boss battle: ${B.n}`,k:0,res:[],hp:B.hp,max:B.hp,hearts:3,time:B.time,tmax:B.time,r:Math.random,gen:B.chart?r=>W.lv[0].g(r,true,S.facts):r=>W.lv[M.ri(r,0,W.lv.length-1)].g(r,r()<.6,S.facts)};begin()}
function startDaily(){if(S.last===today())return;stopP();let h=0;for(const c of today())h=h*31+c.charCodeAt(0)|0;const pool=[];WORLDS.forEach((W,w)=>{if(wOpen(w))W.lv.forEach((l,i)=>{if(lvOpen(w,i))pool.push(l)})});
  P={m:'daily',w:cur(),t:`Daily challenge, ${new Date().toLocaleDateString(undefined,{month:'long',day:'numeric'})}`,n:5,k:0,res:[],r:seeded(h),gen:r=>{const l=pool[M.ri(r,0,pool.length-1)];P.l=l;return l.g(r,false,{})}};begin()}
function begin(){ctxW=P.w;applyStyle();$('pCard').hidden=false;$('pRes').hidden=true;$('plT').textContent=P.t;$('plM').innerHTML='';
  if(location.hash!=='#play')location.hash='play';else show();nextQ();
  if(P.m==='boss'){const me=P;P.timer=setInterval(()=>{if(P!==me)return clearInterval(me.timer);P.time-=.25;meter();if(P.time<=0&&!P.busy)finish(false)},250)}}
function meter(){
  if(P.m!=='boss'){$('plM').innerHTML=`<div class="dots">${Array.from({length:P.n},(_,i)=>`<i class="${P.res[i]===1?'r':P.res[i]===0?'w':i===P.k?'c':''}"></i>`).join('')}</div>`;return}
  if(!$('mon'))$('plM').innerHTML=`<div class="boss"><div id="mon">${MON[P.w]}</div><div><b>${esc(WORLDS[P.w].boss.n)}</b><div class="hp"><i id="hpb"></i></div><div class="row" style="justify-content:space-between"><div class="hearts" id="hrt"></div><small id="tleft"></small></div><div class="bar tbar" style="margin-top:6px"><i id="tbb"></i></div></div></div>`;
  $('hpb').style.width=(P.hp/P.max*100)+'%';$('tbb').style.width=Math.max(0,P.time/P.tmax*100)+'%';$('tleft').textContent=Math.max(0,Math.ceil(P.time))+'s left';
  $('hrt').innerHTML=[0,1,2].map(i=>`<svg viewBox="0 0 24 24"><path d="M12 21 3 12a5 5 0 0 1 9-6 5 5 0 0 1 9 6z" fill="${i<P.hearts?'#e5483a':'var(--line)'}"/></svg>`).join('');
}
function nextQ(){const me=P;P.q=P.gen(P.r);P.busy=false;meter();qView($('qbox'),P.q,ok=>{if(P===me)answered(ok)},P.m==='boss',P.m==='daily'&&P.l?{tutor:{title:P.l.t,learn:P.l.learn,example:P.l.ex}}:{});}
function answered(ok){
  P.busy=true;P.res.push(ok?1:0);P.k++;if(ok&&P.q.fact)memorize(...P.q.fact);
  if(P.m==='boss'){if(ok){P.hp--;const m=$('mon');if(m&&!reduce){m.classList.remove('shake');void m.offsetWidth;m.classList.add('shake')}}else P.hearts--;meter();
    if(P.hp<=0)return finish(true);if(P.hearts<=0||P.time<=0)return finish(false)}
  else if(P.k>=P.n)return finish();
  nextQ();
}
function finish(win){
  clearInterval(P.timer);const right=P.res.filter(x=>x).length;let h,line,xp=0,btns='';const W=WORLDS[P.w];
  if(P.m==='lesson'){const l=W.lv[P.i],pass=right>=8,first=pass&&!S.done[l.id];if(pass)S.done[l.id]=1;S.best[l.id]=Math.max(S.best[l.id]||0,right);xp=right*10+(first?50:0);
    h=pass?(right===10?'Perfect score!':'Level complete!'):'Almost there!';line=pass?(first?'You unlocked the next stop. +50 XP bonus.':'Great practice.'):'You need 8 out of 10 to pass. Read the worked example again, then have another go.';
    const nx=nextUp();btns=pass&&nx?(nx.boss?`<button class="btn" data-boss="${nx.w}">Fight the ${esc(WORLDS[nx.w].boss.n)} →</button>`:`<button class="btn" data-learn="${nx.w}.${nx.i}">Next: ${esc(WORLDS[nx.w].lv[nx.i].t)} →</button>`):`<button class="btn" data-practice>Try again</button>`;}
  else if(P.m==='boss'){const first=win&&!S.boss[P.w];if(win){S.boss[P.w]=1;S.unlocked=Math.max(S.unlocked,Math.min(P.w+1,WORLDS.length-1))}xp=win?(first?200:60):right*5;
    h=win?`You beat the ${W.boss.n}!`:`The ${W.boss.n} got away`;line=win?(first&&WORLDS[P.w+1]?`World ${P.w+2}: ${WORLDS[P.w+1].n} is now open!`:first?'You finished the whole journey, from counting to calculus!':'Victory again!'):(P.time<=0?'Time ran out. Practise the levels and try again!':'You ran out of hearts. Practise and try again!');
    btns=win&&WORLDS[P.w+1]?`<button class="btn" data-go="world-${P.w+2}">Dive into ${esc(WORLDS[P.w+1].n)} →</button>`:`<button class="btn" data-boss="${P.w}">${win?'Fight again':'Try again'}</button>`}
  else{S.streak=S.last===yday()?S.streak+1:1;S.last=today();xp=100+right*10;h='Daily challenge done!';line=`Your streak is now ${S.streak} day${S.streak>1?'s':''}. See you tomorrow!`;btns='<button class="btn" data-go="home">Back home</button>'}
  save();$('pCard').hidden=true;$('pRes').hidden=false;
  const pic=P.m==='boss'?MON[P.w].replace('<svg','<svg style="width:130px"'):(applyStyle()==='teen'?'':dolphin(S.hat).replace('<svg','<svg style="width:150px"'));
  $('pRes').innerHTML=`${pic}<h2>${esc(h)}</h2><div class="bignum">${right} right${P.m==='lesson'?' of 10':''}</div><p class="mut">${esc(line)}</p><p><b>+${xp} XP</b></p><div class="row">${btns}<button class="btn ghost" data-go="world-${P.w+1}">Back to world</button></div>`;
  if((P.m==='boss'&&win)||P.m==='daily'||(P.m==='lesson'&&right>=8))setTimeout(rain,100);
  const m=P.m;P=null;gain(xp,m==='lesson'?'the lesson':m==='boss'?'the boss battle':'the daily challenge');
}
$('plQuit').onclick=()=>{const w=P?P.w:cur();stopP();go('world-'+(w+1))};

/* ---------- placement ---------- */
const GRADES=[['Kindergarten to 2nd grade','About ages 5 to 8',0],['3rd to 5th grade','About ages 8 to 11',1],['6th to 8th grade','About ages 11 to 14',2],['9th or 10th grade','Algebra 1 and Geometry',3],['11th or 12th grade','Algebra 2, Trig and Pre-calc',4],['College or adult','Ready for calculus',5]];
let PL=null;
function vPlacement(){ctxW=null;applyStyle();const v=$('v-placement');
  if(!PL||PL.step==='grade'){PL={step:'grade'};v.innerHTML=`<div class="card"><h1>Let's find your starting point</h1><p class="mut" style="max-width:60ch">Pick your grade, then answer a few quick questions. We'll check how far you can go and start you in the right world. You can still visit earlier worlds to practise.</p><div class="grades">${GRADES.map(([t,d,w])=>`<button data-grade="${w}"><b>${t}</b><small>${d}</small></button>`).join('')}</div><p class="note"><button class="link" data-placeskip>Skip, and start from the very beginning</button></p></div>`;return}
  if(PL.step==='quiz'){const W=WORLDS[PL.w];v.innerHTML=`<div class="card"><div class="ph"><div><small>Placement quiz · question ${PL.total+1}</small><h2>Checking World ${PL.w+1}: ${esc(W.n)}</h2><small>${esc(W.band)}</small></div><div class="dots">${[0,1,2].map(i=>`<i class="${PL.res[i]===1?'r':PL.res[i]===0?'w':i===PL.res.length?'c':''}"></i>`).join('')}</div></div><div id="plq"></div></div>`;
    const lv=W.lv[M.ri(Math.random,0,W.lv.length-1)];qView($('plq'),lv.g(Math.random,false,{}),ok=>{PL.res.push(ok?1:0);PL.total++;if(PL.res.length<3)return vPlacement();placeRound()},true);return}
  const w=PL.place,W=WORLDS[w];ctxW=w;applyStyle();v.innerHTML=`<div class="card" style="text-align:center"><small>Placement result</small><h1 style="margin:6px 0">Start in World ${w+1}: ${esc(W.n)}</h1><p class="mut">${esc(W.band)}. ${esc(W.d)}</p><div class="wcard" style="background:${WBG[w]};text-align:left;margin:18px 0"><div><span class="tag">${W.depth} deep</span><h3 style="margin-top:8px">${W.lv.length} levels and a boss</h3><p>${W.lv.map(l=>esc(l.t)).join(' · ')}</p></div></div><div class="row" style="justify-content:center"><button class="btn" data-go="world-${w+1}">Start World ${w+1} →</button>${w>0?'<button class="btn ghost" data-go="courses">See all worlds</button>':''}</div><p class="note">Worlds before this one stay open for practice.</p></div>`;
}
function placeRound(){const pass=PL.res.filter(x=>x).length>=2;PL.rounds++;
  if(pass){PL.best=Math.max(PL.best,PL.w);if(PL.w<WORLDS.length-1&&PL.rounds<4){PL.w++;PL.res=[];return vPlacement()}}
  else if(PL.best<0&&PL.w>0&&PL.rounds<4){PL.w--;PL.res=[];return vPlacement()}
  const place=PL.best<0?0:Math.min(PL.best+1,WORLDS.length-1);PL.step='done';PL.place=place;S.placed=true;const earned=WORLDS.reduce((a,_,w)=>S.boss[w]?Math.min(w+1,WORLDS.length-1):a,0);S.unlocked=Math.max(place,earned);S.placeW=place;S.grade=PL.grade;save();top();gain(50,'finishing the placement quiz');vPlacement();
}

/* ---------- tools ---------- */
function explorer(el,sl,draw){el.innerHTML=`<div class="tf"></div><p class="read"></p><div class="ctl">${sl.map(s=>`<label for="x-${s.id}">${s.l} <b id="xv-${s.id}">${s.v}</b></label><input type="range" id="x-${s.id}" min="${s.min}" max="${s.max}" step="${s.st}" value="${s.v}">`).reduce((a,c,i)=>a+`<div>${c}</div>`,'')}</div>`;
  const up=()=>{const v={};sl.forEach(s=>{v[s.id]=+$('x-'+s.id).value;$('xv-'+s.id).textContent=dash(String(v[s.id]))});const o=draw(v);el.querySelector('.tf').innerHTML=o.svg;el.querySelector('.read').textContent=dash(o.read)};
  el.oninput=up;up()}
const TOOLS={
 chart(el){let mode='study';const draw=()=>{const k=factsKnown();el.innerHTML=`<div class="row" style="justify-content:space-between"><div class="seg">${['study','memory'].map(m=>`<button data-mode="${m}" class="${mode===m?'on':''}">${m==='study'?'Study mode':'Memory mode'}</button>`).join('')}</div>${mode==='memory'?'<button class="btn ghost" data-rand>Quiz me on a random box</button>':''}</div><p class="mut" style="margin:10px 0 6px">${mode==='study'?'Point at a box to light up its row and column.':'Tap a ? box and type its answer. Facts you get right stay filled in.'} <b>${k} of 144</b> memorised.</p><div class="bar" style="margin-bottom:10px"><i style="width:${k/144*100}%"></i></div><div class="tt" role="grid">${(()=>{let h='<span class="hd">×</span>';for(let j=1;j<=12;j++)h+=`<span class="hd">${j}</span>`;for(let i=1;i<=12;i++){h+=`<span class="hd">${i}</span>`;for(let j=1;j<=12;j++){const kn=S.facts[i+'x'+j];h+=mode==='memory'&&!kn?`<button class="q" data-i="${i}" data-j="${j}" aria-label="${i} times ${j}">?</button>`:`<span class="${kn?'me':''}" data-i="${i}" data-j="${j}">${i*j}</span>`}}return h})()}</div>`};
  const open=c=>{const i=+c.dataset.i,j=+c.dataset.j,inp=document.createElement('input');inp.inputMode='numeric';inp.setAttribute('aria-label',`${i} times ${j}`);c.replaceWith(inp);inp.focus();let doneI=false;const ck=()=>{if(doneI)return;if(!inp.value.trim()){return}doneI=true;if(+inp.value===i*j){memorize(i,j);const rowDone=[...Array(12)].every((_,x)=>S.facts[i+'x'+(x+1)]);draw();if(rowDone)toast(`Row ${i} memorised!`)}else{const s=document.createElement('span');s.className='bad';s.textContent=i*j;inp.replaceWith(s);setTimeout(draw,1100)}};inp.onkeydown=e=>{if(e.key==='Enter')ck();if(e.key==='Escape')draw()};inp.onblur=ck};
  el.onclick=e=>{const m=e.target.closest('[data-mode]');if(m){mode=m.dataset.mode;return draw()}if(e.target.closest('[data-rand]')){const qs=[...el.querySelectorAll('.tt .q')];if(qs.length)open(qs[Math.floor(Math.random()*qs.length)]);else toast('You know the whole chart!',true);return}const c=e.target.closest('.tt .q');if(c)open(c)};
  el.onpointerover=e=>{if(mode!=='study')return;const c=e.target.closest('[data-i]');el.querySelectorAll('.tt .hl').forEach(x=>x.classList.remove('hl'));if(!c)return;el.querySelectorAll('.tt [data-i]').forEach(x=>{if((x.dataset.i===c.dataset.i&&+x.dataset.j<=+c.dataset.j)||(x.dataset.j===c.dataset.j&&+x.dataset.i<=+c.dataset.i))x.classList.add('hl')})};draw()},
 pizza(el){explorer(el,[{id:'n',l:'Slices you take',min:0,max:12,st:1,v:3},{id:'d',l:'Slices in the pizza',min:1,max:12,st:1,v:8}],v=>{const n=Math.min(v.n,v.d);return{svg:`<div style="display:flex;justify-content:center">${M.pizza(n,v.d,200)}</div>`,read:`${n}/${v.d} = ${M.fr(n,v.d)} in simplest form = ${(n/v.d).toFixed(3).replace(/\.?0+$/,'')||0} = ${Math.round(n/v.d*100)}%`}})},
 slope(el){explorer(el,[{id:'m',l:'Slope m',min:-3,max:3,st:.5,v:1},{id:'b',l:'Starting value b',min:-4,max:4,st:1,v:1}],({m,b})=>({svg:M.plot({fns:[{f:x=>m*x+b}],pts:[[0,b,'start ('+M.neg(b)+')']],lines:[[0,b,1,b,'var(--acc)'],[1,b,1,b+m,'var(--acc)']]}),read:`y = ${m}x + ${b}. For every 1 step right, the line goes ${m>=0?'up':'down'} ${Math.abs(m)}.`}))},
 parabola(el){explorer(el,[{id:'a',l:'Stretch a',min:-2,max:2,st:.5,v:1},{id:'h',l:'Shift right h',min:-4,max:4,st:1,v:1},{id:'k',l:'Shift up k',min:-4,max:4,st:1,v:-2}],({a,h,k})=>{a=a||.5;const n=-k/a;return{svg:M.plot({fns:[{f:x=>a*(x-h)**2+k}],pts:[[h,k,'vertex']]}),read:`y = ${a}(x − ${h})² + ${k}. Vertex (${h}, ${k}), opens ${a>0?'up':'down'}, ${n>0?'2 roots':n===0?'1 root':'no real roots'}.`}})},
 growth(el){explorer(el,[{id:'p',l:'Start',min:100,max:1000,st:100,v:500},{id:'r',l:'Growth per step (%)',min:-30,max:100,st:5,v:50}],({p,r})=>{const f=t=>p*(1+r/100)**t,top=Math.max(p,f(10))*1.1,ys=Math.pow(10,Math.floor(Math.log10(top/4)))*(top/4/Math.pow(10,Math.floor(Math.log10(top/4)))>5?5:top/4/Math.pow(10,Math.floor(Math.log10(top/4)))>2?2:1);return{svg:M.plot({fns:[{f}],xr:[-.5,10.5],yr:[-top*.05,top],step:1,lab:2,ystep:ys}),read:`After 10 steps: ${Math.round(f(10)).toLocaleString('en-US')}. ${r>0?'Each step multiplies by '+(1+r/100):'Shrinking by '+Math.abs(r)+'% each step'}.`}})},
 sine(el){explorer(el,[{id:'A',l:'Amplitude A (volume)',min:.5,max:3,st:.5,v:2},{id:'B',l:'Frequency B (pitch)',min:.5,max:4,st:.5,v:1}],({A,B})=>({svg:M.plot({fns:[{f:x=>A*Math.sin(B*x)}],xr:[0,12.6],yr:[-4,4],step:1}),read:`y = ${A} sin(${B}x). Amplitude ${A}, period 2π ÷ ${B} ≈ ${(2*Math.PI/B).toFixed(2)}. Bigger B squeezes the waves: a higher note.`}))},
 tangent(el){explorer(el,[{id:'x',l:'Point x',min:-2.5,max:2.5,st:.1,v:1}],({x})=>({svg:M.plot({fns:[{f:t=>t*t}],lines:[[x-3,x*x-6*x,x+3,x*x+6*x]],pts:[[x,x*x,'slope '+(2*x).toFixed(1)]],xr:[-4,4],yr:[-2,10]}),read:`f(x) = x². At x = ${x.toFixed(1)}, the tangent slope f'(x) = 2x = ${(2*x).toFixed(1)}.`}))},
 riemann(el){explorer(el,[{id:'n',l:'Number of rectangles',min:1,max:40,st:1,v:4}],({n})=>{const f=x=>.5*x*x+1;let s=0;const w=4/n;for(let i=0;i<n;i++)s+=f(i*w+w/2)*w;return{svg:M.plot({fns:[{f}],rects:{f,a:0,b:4,n},xr:[-.5,5],yr:[-.5,10]}),read:`${n} rectangle${n>1?'s':''} estimate the area as ${s.toFixed(3)}. The exact area is 14.667.`}})}
};
function vChart(){ctxW=1;applyStyle();$('v-chart').innerHTML=`<button class="link" data-go="home">← Home</button><div class="card"><h1>Times-table chart</h1><p class="mut">Learn every fact from 1 × 1 to 12 × 12. Fill the whole chart for 300 XP. The Times Table Shark in World 2 attacks with these facts.</p><div class="tool" id="chartbox"></div></div>`;TOOLS.chart($('chartbox'))}


/* ---------- level page: Learning / Videos / Practice tabs ---------- */
const ICO={book:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H3zM21 5h-7a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h7z"/></svg>',
 play:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="4"/><path d="M10 9v6l5-3z" fill="currentColor"/></svg>',
 pencil:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M13 7l4 4"/></svg>',
 calc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="2" width="14" height="20" rx="3"/><rect x="8" y="5" width="8" height="4" rx="1"/><path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 17h.01M12 17h.01M15.5 17h.01" stroke-width="3" stroke-linecap="round"/></svg>',
 bulb:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c1 1 1 2 1 3h6c0-1 0-2 1-3A6 6 0 0 0 12 3z"/></svg>'};
const sentences=html=>{const d=document.createElement('div');d.innerHTML=html;return d.textContent.replace(/\s+/g,' ').trim().split(/(?<=[.!?])\s+(?=[A-Z0-9(−-])/).filter(s=>s.length>1)};
let LP=null,VP=null;
function lpNew(){const l=WORLDS[LP.w].lv[LP.i];LP.q=l.g(Math.random,false,S.facts);LP.peek=false}
function lpStart(){LP={w:L.w,i:L.i,k:0,res:[],missed:[],help:false,fin:null};lpNew()}
function stopVid(){if(VP){clearTimeout(VP.timer);VP.playing=false}try{speechSynthesis.cancel()}catch(e){}}
function vLearn(){
  if(!L){go('home');return}ctxW=L.w;const st=applyStyle(),W=WORLDS[L.w],l=W.lv[L.i],b=S.best[l.id]||0,pct=S.done[l.id]?100:b*10;L.tab=L.tab||'learn';
  $('v-learn').innerHTML=`${ocean(`<div class="lvh"><button class="back" data-go="world-${L.w+1}" aria-label="Back to World ${L.w+1}">←</button><div class="lvt"><span class="lvpill">Level ${L.i+1}</span><h1>${esc(l.t)}</h1><p class="mut">${esc(l.d)} · World ${L.w+1}: ${esc(W.n)}</p></div><div class="lvp"><small>Your Progress</small><div class="bar"><i style="width:${pct}%"></i></div><b>${pct}%</b></div></div>`,L.w,L.tab==='practice'&&st!=='teen'?'<div class="obub">Stuck? The <b>tutor</b> under each problem goes step by step and keeps the answer sealed.</div>':'')}
  <div class="ltabs" role="tablist">${[['learn','Learning / Reading',ICO.book],['video','Videos',ICO.play],['practice','Practice Problems',ICO.pencil]].map(([k,t,ic])=>`<button role="tab" aria-selected="${L.tab===k}" class="${L.tab===k?'on':''}" data-tab="${k}">${ic}${t}</button>`).join('')}</div><div id="tabbox"></div>`;
  $('v-learn').querySelector('.ltabs').onclick=e=>{const t=e.target.closest('[data-tab]');if(!t)return;stopVid();L.tab=t.dataset.tab;vLearn()};
  const box=$('tabbox');box.onclick=e=>{const t=e.target.closest('[data-tab2]');if(t){stopVid();L.tab=t.dataset.tab2;vLearn();window.scrollTo(0,0)}};
  if(L.tab==='learn'){box.innerHTML=`<div class="card"><p style="font-size:17px;max-width:70ch;margin-top:0">${l.learn}</p><div class="exbox"><b>Worked example.</b> ${l.ex}</div>${l.tool?`<div class="tool" id="toolbox"></div>`:''}</div><div class="card"><div class="pph"><span class="pico">${ICO.bulb}</span><div><h2>Try one with the tutor</h2><p class="mut">A warm-up that does not count. The tutor goes step by step and keeps the answer sealed.</p></div></div><div id="lgq"></div></div><div class="card row" style="justify-content:space-between"><div><h3>Ready?</h3><p class="mut">Watch the video lesson, or jump straight into 10 practice problems. Get 8 right to pass.${b?` Your best: ${b} of 10.`:''}</p></div><div class="row"><button class="btn ghost" data-tab2="video">${ICO.play.replace('<svg','<svg width="20"')} Watch video</button><button class="btn" data-tab2="practice">Practice problems →</button></div></div>`;
    if(l.tool&&TOOLS[l.tool])TOOLS[l.tool]($('toolbox'));
    /* Kreationale tutor: a warm-up question inside the lesson, with the step by step panel. */
    const warm=still=>{const b=$('lgq');if(b&&L&&L.tab==='learn')qView(b,l.g(Math.random,false,S.facts),()=>warm(false),false,{manual:true,still,next:'Try another →',tutor:{title:l.t,learn:l.learn,example:l.ex}})};warm(true)}
  else if(L.tab==='video')renderVideo(box,W,l,st);
  else{if(!LP||LP.w!==L.w||LP.i!==L.i)lpStart();renderPractice(box,l,st)}
}
function apples(a,b,minus){const ap=(x,y,c,cross)=>`<g transform="translate(${x} ${y})"><circle r="11" fill="${c}" stroke="${INK}" stroke-width="2"/><path d="M0-11q3-6 8-6" stroke="#1f7a3a" stroke-width="3" fill="none"/>${cross?`<path d="M-12-12 12 12" stroke="${INK}" stroke-width="3"/>`:''}</g>`;
  const n=minus?a:a+b,per=10,rows=Math.ceil(n/per);let s='';for(let k=0;k<n;k++){const x=18+(k%per)*28+(k%per>=5?8:0),y=18+Math.floor(k/per)*30;s+=ap(x,y,minus?'#ef5a4c':k<a?'#ef5a4c':'#3fbf6a',minus&&k>=a-b)}
  return`<svg viewBox="0 0 ${Math.min(n,per)*28+18} ${rows*30+8}" style="max-width:${Math.min(n,per)*28+18}px;width:100%" role="img" aria-label="${a} ${minus?'take away':'and'} ${b}">${s}</svg>`}
function howPanel(l){const q=LP.q;let steps=sentences(q.ex||l.ex);const ans=(q.unit==='$'?'$':'')+disp(q.a);if(!steps.join(' ').includes(disp(q.a)))steps.push(`So the answer is ${ans}${q.unit&&q.unit!=='$'?' '+q.unit:''}.`);
  const m=/(\d+)\s*([+−-])\s*(\d+)/.exec((q.big||q.p||'').replace('?',''));let vis='';if(m&&LP.w===0){const a=+m[1],c=+m[3];if(a+c<=20&&a<=20&&!(m[2]!=='+'&&c>a))vis=`<div class="howvis">${apples(a,c,m[2]!=='+')}</div>`}
  return`<aside class="card how" aria-label="How to solve"><div class="hh"><span class="hi">${ICO.bulb}</span><h3>How to Solve</h3><button class="x" data-howx aria-label="Close">×</button></div><p class="hq"><b>${esc(l.t)} example:</b> ${esc(dash(q.big||q.p))}</p><ol class="steps">${steps.map((s,i)=>`<li style="animation-delay:${i*600}ms"><span>${i+1}</span><p>${esc(dash(s))}</p>${i===0&&vis?vis:''}</li>`).join('')}</ol><p class="mut" style="font-size:13px">This question is now a worked example, so it won't count toward your score.</p><button class="btn" data-similar style="width:100%">Try a Similar Problem</button></aside>`}
function renderPractice(box,l,st){
  if(LP.fin){const f=LP.fin;box.innerHTML=`<div class="card res">${st==='teen'?'':dolphin(S.hat).replace('<svg','<svg style="width:150px"')}<div class="stars3">${[0,1,2].map(i=>`<span class="${i<(f.right>=10?3:f.right>=9?2:f.right>=8?1:0)?'on':''}" style="animation-delay:${300+i*350}ms">★</span>`).join('')}</div><h2>${esc(f.h)}</h2><div class="bignum">${f.right} of 10 right</div><p class="mut">${esc(f.line)}</p><p><b>+${f.xp} XP</b></p><div class="row" style="justify-content:center">${f.btns}<button class="btn ghost" data-again>Practice again</button><button class="btn ghost" data-tab2="learn">Review the lesson</button></div></div>`;
    box.querySelector('[data-again]').onclick=()=>{lpStart();vLearn()};
    /* Kreationale tutor: go over the missed questions one step at a time. */
    const rv=document.createElement('div');box.append(rv);rv.dataset.krev='1';rv._krev={box:rv,items:LP.missed||[]};document.dispatchEvent(new CustomEvent('kre:review',{detail:rv._krev}));return}
  box.innerHTML=`<div class="lvgrid ${LP.help?'open':''}"><div class="card pp"><div class="pph"><span class="pico">${ICO.calc}</span><div><h2>Practice Problems</h2><p class="mut">Solve the problems below. Get 8 of 10 right to pass. The tutor under each problem goes step by step.</p></div><button class="btn" data-how ${LP.help?'disabled':''}>How to Solve →</button></div>
   <div class="qnum"><span class="qn">${LP.k+1}.</span><div id="lpq"></div></div>
   <div class="ppf"><b>${LP.k+1} / 10</b><div class="dots">${Array.from({length:10},(_,i)=>`<i class="${LP.res[i]===1?'r':LP.res[i]===0?'w':LP.res[i]===2?'h':i===LP.k?'c':''}"></i>`).join('')}</div></div></div>
   ${LP.help?howPanel(l):''}</div>`;
  const me=LP;qView($('lpq'),LP.q,ok=>{if(LP!==me)return;if(ok&&LP.q.fact)memorize(...LP.q.fact);LP.res.push(LP.peek?2:ok?1:0);if(!ok)LP.missed.push({q:LP.q,ans:(LP.q.unit==='$'?'$':'')+disp(LP.q.a)+(LP.q.unit&&LP.q.unit!=='$'?' '+LP.q.unit:'')});LP.k++;LP.help=false;if(LP.k>=10)lpFinish(l);else lpNew();vLearn()},false,{manual:true,next:'Next Problem →',tutor:{title:l.t,learn:l.learn,example:l.ex},onResult:(ok,el)=>{if(ok&&!LP.peek){LP.combo=(LP.combo||0)+1;floatTxt(el,'+10 XP');if(LP.combo>=3)setTimeout(()=>floatTxt($('lpq'),`🔥 ${LP.combo} in a row!`,'#ff8a3d'),250);anim(document.querySelector('.odol'),'hop')}else LP.combo=0}});
  box.onclick=e=>{const t=e.target;if(t.closest('[data-tab2]')){stopVid();L.tab=t.closest('[data-tab2]').dataset.tab2;return vLearn()}
    if(t.closest('[data-how]')){LP.help=true;LP.peek=true;vLearn()}else if(t.closest('[data-howx]')){LP.help=false;vLearn()}else if(t.closest('[data-similar]')){LP.help=false;lpNew();vLearn()}};
}
function lpFinish(l){const right=LP.res.filter(x=>x===1).length,pass=right>=8,first=pass&&!S.done[l.id];if(pass)S.done[l.id]=1;S.best[l.id]=Math.max(S.best[l.id]||0,right);const xp=right*10+(first?50:0);
  const nx=nextUp(),justOpen=first&&Object.keys(S.done).length===2;
  const btns=pass&&nx?(nx.boss?`<button class="btn" data-boss="${nx.w}">Fight the ${esc(WORLDS[nx.w].boss.n)} →</button>`:`<button class="btn" data-learn="${nx.w}.${nx.i}">Next: ${esc(WORLDS[nx.w].lv[nx.i].t)} →</button>`):'';
  LP.fin={right,xp,btns:(justOpen?'<button class="btn" data-go="game">Play Ocean Quest →</button>':'')+btns,h:pass?(right===10?'Perfect score!':'Level complete!'):'Almost there!',line:pass?(justOpen?'You finished 2 lessons, so Ocean Quest is now unlocked!':first?'You unlocked the next stop. +50 XP bonus.':'Great practice.'):`You need 8 out of 10 to pass.${LP.res.includes(2)?' Questions you opened How to Solve on don\'t count.':''} Review the lesson, then try again.`};
  save();gain(xp,'the lesson');if(pass)setTimeout(rain,100)}
function renderVideo(box,W,l,st){
  const slides=[{h:l.t,t:`${W.band} · Level ${L.i+1}. Let's learn how this works, step by step.`,title:true},...sentences(l.learn).map(t=>({h:'Learn',t})),...sentences(l.ex).map((t,i)=>({h:'Worked example',t,ex:i})),{h:'Your turn!',t:'Now try the practice problems. You need 8 out of 10 to pass. You\'ve got this!',end:true}];
  if(!VP||VP.id!==l.id)VP={id:l.id,i:0,playing:false,speak:false,timer:null};VP.slides=slides;
  box.innerHTML=`<div class="card"><div class="vid" style="background:${WBG[L.w]}">${st==='teen'?scene(Math.max(0,L.w-3)):''}<div class="vin" id="vin"></div>${st==='teen'?'':`<div class="vdol">${dolphin(S.hat,'bob')}</div>`}<div class="vcount" id="vcount"></div></div>
   <div class="vbar" id="vbar">${slides.map((_,i)=>`<button data-vs="${i}" aria-label="Part ${i+1}"></button>`).join('')}</div>
   <div class="row vctl"><button class="btn" id="vplay"></button><button class="btn ghost" id="vprev" aria-label="Previous part">◀</button><button class="btn ghost" id="vnext" aria-label="Next part">▶</button><label class="row" style="gap:8px;font-weight:700"><input type="checkbox" id="vspk" ${VP.speak?'checked':''}> Read aloud</label></div></div>
   <div class="card"><h3>More videos on ${esc(l.t)}</h3><p class="mut">Want another explanation? These open in a new tab.</p><div class="row"><a class="btn ghost" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(l.t+' math lesson '+W.band)}">${ICO.play.replace('<svg','<svg width="20"')} Search YouTube</a><a class="btn ghost" target="_blank" rel="noopener" href="https://www.khanacademy.org/search?page_search_query=${encodeURIComponent(l.t)}">Khan Academy</a><button class="btn" data-tab2="practice">Practice problems →</button></div></div>`;
  const show=()=>{const s=slides[VP.i];$('vin').innerHTML=`<div class="vsl ${s.title?'tt1':''}">${s.title?glyph(l.sym,L.w).replace('class="gl"','class="gl" style="width:84px;height:74px"'):`<small>${esc(s.h)}</small>`}<p>${esc(dash(s.t))}</p>${s.end?'<button class="btn" data-tab2="practice">Start practice →</button>':''}</div>`;
    $('vcount').textContent=`${VP.i+1} / ${slides.length}`;$('vbar').querySelectorAll('button').forEach((b,i)=>b.className=i<VP.i?'d':i===VP.i?'c':'');$('vplay').textContent=VP.playing?'❚❚ Pause':VP.i===slides.length-1?'↻ Replay':'▶ Play';
    clearTimeout(VP.timer);try{speechSynthesis.cancel()}catch(e){}if(!VP.playing)return;
    const adv=()=>{if(!VP.playing||$('vin')==null)return;if(VP.i<slides.length-1){VP.i++;show()}else{VP.playing=false;show()}};
    if(VP.speak&&window.speechSynthesis){try{const u=new SpeechSynthesisUtterance((s.title?s.h+'. ':'')+s.t.replace(/−/g,'minus ').replace(/×/g,' times ').replace(/÷/g,' divided by '));u.rate=.95;u.onend=()=>{VP.timer=setTimeout(adv,500)};speechSynthesis.speak(u);return}catch(e){}}
    VP.timer=setTimeout(adv,Math.max(3200,s.t.split(' ').length*380))};
  $('vplay').onclick=()=>{if(!VP.playing&&VP.i===slides.length-1)VP.i=0;VP.playing=!VP.playing;show()};
  $('vprev').onclick=()=>{VP.i=Math.max(0,VP.i-1);show()};$('vnext').onclick=()=>{VP.i=Math.min(slides.length-1,VP.i+1);show()};
  $('vbar').onclick=e=>{const b=e.target.closest('[data-vs]');if(b){VP.i=+b.dataset.vs;show()}};
  $('vspk').onchange=e=>{VP.speak=e.target.checked;show()};show();
}

/* ---------- weekly leaderboard ---------- */
const DAY=864e5,weekNo=()=>Math.floor((Date.now()/DAY+3)/7),weekEnd=w=>(w*7+4)*DAY;
function rollWeek(){const w=weekNo();if(S.wk!==w){if(S.wk!=null){S.lw=S.wk;S.lwpts=S.wpts||0}S.wk=w;S.wpts=0}}
const PRIZES=[{id:'trident',n:'Golden Trident',p:'1st place'},{id:'pearl',n:'Pearl Crown',p:'2nd place'},{id:'starfish',n:'Bronze Starfish',p:'3rd place'}];
const LB={db:null,uid:null,rows:[],state:'loading',ro:false,live:false};
const BADW=['fuck','shit','bitch','cunt','nigg','fag','slut','whore','porn','penis','vagina','nazi','dick','rape'];
function nameErr(n){if(!/^[A-Za-z0-9_]{3,16}$/.test(n))return'Use 3 to 16 letters, numbers or _ with no spaces.';const s=n.toLowerCase().replace(/[0-9_]/g,c=>({0:'o',1:'i',3:'e',4:'a',5:'s',7:'t',_:''})[c]??c);if(BADW.some(b=>s.includes(b)))return'Please pick a friendlier username.';
  if(LB.rows.some(r=>r.id!==LB.uid&&String(r.name).toLowerCase()===n.toLowerCase()))return'That username is taken. Try another one.';return''}
const clean=r=>({id:r.id,name:String(r.name||'').slice(0,16),week:+r.week||0,pts:Math.max(0,+r.pts||0),lw:+r.lw||0,lwpts:Math.max(0,+r.lwpts||0),hat:HATS[r.hat]!=null?r.hat:'none',t:+r.t||0,lt:+r.lt||0});
function board(w){return LB.rows.map(r=>({...r,t:r.week===w?r.t:r.lt,score:r.week===w?r.pts:r.lw===w?r.lwpts:0})).filter(r=>r.score>0&&r.name).sort((a,b)=>b.score-a.score||a.t-b.t)}
const isPrize=id=>PRIZES.some(p=>p.id===id);
function applyAccount(data){
  if(!soloProfile)soloProfile={uname:S.uname,hat:S.hat,prizes:S.owned.filter(isPrize)};
  S.uname=data.nickname||'';
  if($('nm')&&document.activeElement!==$('nm'))$('nm').value=S.uname;
  const prefix=data.uid+':';
  const awards=Object.entries(S.prized).filter(([key])=>key.startsWith(prefix)).map(([,place])=>place);
  S.owned=S.owned.filter(id=>!isPrize(id));
  PRIZES.forEach((p,i)=>{if(awards.includes(i+1))S.owned.push(p.id)});
  const lw=weekNo()-1,key=prefix+lw;
  if(S.prized[key]==null){
    const k=board(lw).findIndex(r=>r.id===data.uid);
    const prize=PRIZES[k];
    S.prized[key]=prize?k+1:0;
    if(prize){
      if(!S.owned.includes(prize.id))S.owned.push(prize.id);
      toast(`You came ${prize.p} on last week's leaderboard! You won the ${prize.n}.`,true)
    }
  }
  S.hat=S.marketHats?.[data.uid]??(isPrize(soloProfile.hat)?'none':soloProfile.hat);
  if(!S.owned.includes(S.hat))S.hat='none';
  save();top();
  if(location.hash==='#shop')vShop()
}
async function saveUsername(name,message){
  const problem=nameErr(name);
  if(problem){message.textContent=problem;return false}
  if(LB.client){
    if(LB.pending){message.textContent='Please wait for the account update.';return false}
    LB.pending=true;
    try{
      const {data,error}=await LB.client.rpc('set_market_username',{player:name});
      if(error?.code==='23505'){message.textContent='That username is taken.';return false}
      if(error||data!==name)throw error;
      if(LB.account)LB.account.nickname=data;
      const own=LB.rows.find(r=>r.id===LB.uid);
      if(own)own.name=data
    }catch{
      message.textContent='Could not confirm the username. Refresh and try again.';
      return false
    }finally{LB.pending=false}
  }
  S.uname=name;save();top();return true
}
function refreshLB(){if(location.hash==='#leaderboard')vRanks()}
async function market(args={},onFailure){
  if(LB.pending)return;
  LB.pending=true;
  try{
    const {data,error}=await LB.client.rpc('playground_market',args);
    if(error&&onFailure){onFailure(error);return}
    if(error?.message==='Check answer, challenge or cooldown')return toast('Wait 10 seconds between answers or refresh for the current question.');
    if(error?.message==='Daily limit reached')return toast('Daily ranked limit reached. Try again after midnight UTC.');
    if(error?.code==='23505')return toast('That username is taken.');
    if(error||!data)throw error;
    LB.uid=data.uid;LB.account=data;LB.rows=data.players.map(clean);
    LB.live=true;LB.state='ok';applyAccount(data);
    return data
  }catch{
    if(onFailure){onFailure(null);return}
    LB.state='err';
    toast('Could not confirm the update. Refresh to check your account.')
  }finally{LB.pending=false;refreshLB()}
}
window.addEventListener('market-ready',event=>{
  if(event.detail?.db){
    LB.db=event.detail.db;LB.uid=event.detail.uid;LB.ro=false;
    // Restoring a session may finish after the solo world was drawn.
    if(BL&&!BL.net){
      BL.W=bGen();BL.edits={};BL.dirty=true;
      bNet()
    }
  }
  LB.client=window.playgroundSupabase;
  market()
});
(async()=>{
  LB.client=window.playgroundSupabase;
  if(!LB.client&&window.claude?.use){
    try{
      const [db,user]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);
      if(db&&user){
        const uid=await user.id(),ro=user.can&&await user.can('data.write')===false;
        if(LB.client)return;
        LB.uid=uid;LB.db=db;LB.ro=ro;
        if(db.rpc)LB.client=db}
    }catch{if(!LB.client)LB.ro=true}
  }
  if(LB.client)await market();
  else{LB.state='off';refreshLB()}
})();
function left(ms){const h=Math.max(0,Math.floor(ms/36e5)),d=Math.floor(h/24);return d?`${d} day${d>1?'s':''} ${h%24} hr`:`${h} hr ${Math.floor(ms/6e4)%60} min`}
function vRanks(){applyStyle();rollWeek();const w=weekNo(),b=board(w),me=b.findIndex(r=>r.id===LB.uid),lb=board(w-1).slice(0,3),reset=new Date(weekEnd(w));
  const mini=h=>dolphin(h).replace('<svg','<svg class="mini"');
  const st={loading:'Loading the leaderboard…',slow:'Can\'t reach the leaderboard right now. Your points are still counted here.',err:'The leaderboard stopped updating. Reload the page to try again.',off:'Online rankings require a signed-in market account. Your weekly solo XP stays here.'}[LB.state];
  const rows=b.slice(0,10).map((r,i)=>`<li class="${r.id===LB.uid?'me':''}"><span class="rk r${i+1}">${i+1}</span>${mini(r.hat)}<b>${esc(r.name)}${r.id===LB.uid?' (you)':''}</b><span class="pts">${r.score.toLocaleString('en-US')} pts</span></li>`).join('');
  $('v-leaderboard').innerHTML=`<h1>Leaderboard</h1><p class="mut" style="max-width:66ch">Each correct ranked answer earns 10 points, 5 market coins and a gem. Wait 10 seconds between answers. Up to 100 rewards per UTC day. Solo XP stays local. The board resets every week, on ${reset.toLocaleString(undefined,{weekday:'long',hour:'numeric',minute:'2-digit'})} your time. The top 3 win an exclusive accessory for their dolphin that you can't buy in the shop.</p>
  <div class="two lbw"><div class="card"><div class="row" style="justify-content:space-between"><h2>This week</h2><span class="pill">Resets in ${left(weekEnd(w)-Date.now())}</span></div>
   ${st&&LB.state!=='ok'?`<p class="mut">${st}</p>`:''}${LB.ro?'<p class="mut">You can see the board but can\'t join it. Ask the person who shared this page to give you Contributor access.</p>':''}
   ${LB.state==='ok'?(rows?`<ol class="lb">${rows}</ol>`:'<p class="mut" style="margin-top:12px">No scores yet this week. Answer a ranked question to take first place!</p>'):''}
   ${me>=10?`<ol class="lb" start="${me+1}"><li class="me"><span class="rk">${me+1}</span>${mini(S.hat)}<b>${esc(S.uname)} (you)</b><span class="pts">${b[me].score} pts</span></li></ol>`:''}</div>
  <div style="display:grid;gap:20px;align-content:start"><div class="card"><h3>You</h3>${S.uname?`<p style="margin:8px 0"><span class="bignum">${(LB.client?(b[me]?.score||0):(S.wpts||0)).toLocaleString('en-US')}</span> <small>points this week${me>=0?' · rank #'+(me+1):''}</small></p><p class="mut">Playing as <b>${esc(S.uname)}</b>. <button class="link" data-go="profile">Change username</button></p>`:
    `<p class="mut">Pick a username to join. Don't use your real name.</p><form class="typed" id="unf" style="justify-content:flex-start"><input id="unin" maxlength="16" placeholder="e.g. MathShark42" autocomplete="off" aria-label="Username" style="font-size:18px"><button class="btn">Join</button></form><p class="msg" id="unmsg" style="text-align:left"></p>`}</div>
   ${LB.client?`<div class="card"><button class="link" id="rankRefresh">Refresh rankings</button>
   ${LB.account&&S.uname?`<form class="typed" id="rankAnswer"><label>${LB.account.a} × ${LB.account.b}
   <input type="number" required min="4" max="144"></label><button class="btn">Check</button></form>`:''}</div>`:''}
   <div class="card"><h3>Weekly prizes</h3><div class="prz">${PRIZES.map(x=>`<div>${dolphin(x.id).replace('<svg','<svg class="pv"')}<b>${x.n}</b><small>${x.p}${S.owned.includes(x.id)?' · you own it':''}</small></div>`).join('')}</div></div>
   <div class="card"><h3>Last week's champions</h3>${lb.length?`<ol class="lb">${lb.map((r,i)=>`<li><span class="rk r${i+1}">${i+1}</span>${mini(PRIZES[i].id)}<b>${esc(r.name)}</b><span class="pts">${r.score} pts</span></li>`).join('')}</ol>`:'<p class="mut">No champions yet. This could be you!</p>'}</div></div></div>`;
  if($('rankRefresh'))$('rankRefresh').onclick=()=>market();
  if($('rankAnswer'))$('rankAnswer').onsubmit=e=>{
    e.preventDefault();
    const answer=+e.target.querySelector('input').value;
    if(answer!==LB.account.a*LB.account.b)return toast('Try again.');
    market({action:'score',question:LB.account.challenge,answer,player:S.uname})
  };
  const f=$('unf');if(f)f.onsubmit=async e=>{
    e.preventDefault();
    if(await saveUsername($('unin').value.trim(),$('unmsg'))){
      toast(`Welcome to the leaderboard, ${S.uname}!`);vRanks()
    }
  };
}

/* ---------- Ocean Quest game ---------- */
const eyeS=(x,y,r,ir,look=-1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="${x+look*r*.25}" cy="${y+r*.1}" r="${r*.62}" fill="${ir}"/><circle cx="${x+look*r*.3}" cy="${y+r*.12}" r="${r*.36}" fill="${INK}"/><circle cx="${x+look*r*.05-r*.25}" cy="${y-r*.28}" r="${r*.24}" fill="#fff"/>`;
const sp={
 fish(c,c2,o={}){const id='sf'+(++SPN),ry=o.tall?24:o.slim?13:18,top=40-ry,bot=40+ry,body=`M18 40C18 ${top+2} 36 ${top} 52 ${top}C70 ${top} 82 ${top+8} 82 40C82 ${bot-8} 70 ${bot} 52 ${bot}C36 ${bot} 18 ${bot-2} 18 40Z`;
  let sc='';for(let r=0;r<5;r++)for(let k=0;k<6;k++){const x=40+k*8+(r%2)*4,y=top+6+r*(ry*2-8)/4;sc+=`<path d="M${x-3} ${r1(y)}q3 4 6 0" stroke="${shd(c,-.35)}" stroke-width="1.1" fill="none" opacity=".55"/>`}
  const rays=(pts)=>pts.map(([a,b,x2,y2])=>`<path d="M${a} ${b}L${x2} ${y2}" stroke="${shd(c2,-.35)}" stroke-width="1.1"/>`).join('');
  return`<svg viewBox="0 0 100 80" aria-hidden="true"><defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs><g stroke-linejoin="round">${o.spiky?`<path d="M30 ${top+4} 24 ${top-8}M42 ${top}l-2-12M56 ${top}l2-12M68 ${top+3}l5-11M30 ${bot-4}l-6 12M44 ${bot}l-2 12M58 ${bot}l2 12M70 ${bot-3}l5 11" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`:''}
   <path d="M78 40 97 ${o.fork?16:22}Q91 40 97 ${o.fork?64:58}Z" fill="${c2}" stroke="${INK}" stroke-width="2.5"/>${rays([[80,40,95,22],[80,40,93,31],[80,40,93,49],[80,40,95,58]])}
   <path d="M40 ${top+2}Q50 ${top-(o.tall?16:12)} 70 ${top+4}Z" fill="${c2}" stroke="${INK}" stroke-width="2.5"/>${rays([[46,top+1,50,top-9],[54,top+1,58,top-8],[62,top+2,64,top-4]])}
   <path d="${body}" fill="${c}"/><g clip-path="url(#${id})"><ellipse cx="50" cy="${bot+2}" rx="40" ry="${ry*.75}" fill="${shd(c,.55)}"/><ellipse cx="56" cy="${top-4}" rx="40" ry="${ry*.55}" fill="${shd(c,-.3)}" opacity=".55"/>${sc}${o.stripes?`<path d="M38 ${top}v${ry*2}M60 ${top}v${ry*2}" stroke="${INK}" stroke-width="9"/><path d="M38 ${top}v${ry*2}M60 ${top}v${ry*2}" stroke="${c2}" stroke-width="6"/>`:''}<ellipse cx="40" cy="${top+ry*.45}" rx="14" ry="${ry*.22}" fill="#fff" opacity=".35"/></g><path d="${body}" fill="none" stroke="${INK}" stroke-width="2.5"/>
   <path d="M34 ${top+6}Q28 40 34 ${bot-6}" stroke="${shd(c,-.45)}" stroke-width="1.8" fill="none"/>
   <path d="M50 44q4 12 16 6q-6-2-8-8z" fill="${c2}" stroke="${INK}" stroke-width="2"/><path d="M53 46l7 4M55 44l6 3" stroke="${shd(c2,-.35)}" stroke-width="1"/>${o.sword?`<path d="M20 37 0 40 20 43Z" fill="${shd(c2,.2)}" stroke="${INK}" stroke-width="2"/>`:''}</g>
   ${o.lure?`<path d="M34 ${top+2}Q30 4 13 9" stroke="${INK}" stroke-width="2" fill="none"/><circle cx="13" cy="9" r="11" fill="#bff7ff" opacity=".3" class="glow"/><circle cx="13" cy="9" r="5.5" fill="#dffcff" stroke="#6fd8e8" stroke-width="1.5"/>`:''}
   ${eyeS(29,35,6,o.teeth?'#e24a3a':shd(c2,-.2))}<path d="M23 ${o.teeth?27:28}q6-3 11 1" stroke="${INK}" stroke-width="1.8" fill="none" opacity="${o.teeth?1:.0}"/>
   ${o.teeth?'<path d="M18 46h12" stroke="'+INK+'" stroke-width="2"/><path d="M19 46l2.5 4 2.5-4 2.5 4 2.5-4" stroke="#fff" stroke-width="1.4" fill="#fff"/>':'<path d="M19 46q4 4 9 0" stroke="'+INK+'" stroke-width="2" fill="none"/><ellipse cx="34" cy="45" rx="3.5" ry="2" fill="#ff8fa8" opacity=".55"/>'}</svg>`},
 crab(c){const id='sc'+(++SPN),leg=(x,y,dx,dy,f)=>`<path d="M${x} ${y}l${dx} ${dy}l${f*5} 12" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M${x} ${y}l${dx} ${dy}l${f*5} 12" stroke="${c}" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${x+dx}" cy="${y+dy}" r="2" fill="${shd(c,.4)}"/>`;
  const claw=(x,f)=>`<path d="M${50+f*18} 46Q${50+f*30} 40 ${x} 34" stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M${50+f*18} 46Q${50+f*30} 40 ${x} 34" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M${x-f*2} 36C${x-f*12} 30 ${x-f*12} 14 ${x+f*2} 8C${x+f*6} 14 ${x+f*2} 20 ${x+f*10} 20C${x+f*12} 30 ${x+f*6} 38 ${x-f*2} 36Z" fill="${c}" stroke="${INK}" stroke-width="2.4"/><path d="M${x+f*2} 8L${x+f*3} 18" stroke="${INK}" stroke-width="1.6"/><path d="M${x-f*7} 30C${x-f*8} 22 ${x-f*5} 16 ${x-f*2} 13" stroke="#fff" stroke-width="2" opacity=".55" fill="none" stroke-linecap="round"/>`;
  const shell='M22 54C22 40 36 36 50 36S78 40 78 54C78 64 66 70 50 70S22 64 22 54Z';
  return`<svg viewBox="0 0 100 80" aria-hidden="true"><defs><clipPath id="${id}"><path d="${shell}"/></clipPath></defs>${leg(30,60,-10,4,-1)}${leg(34,64,-8,6,-1)}${leg(70,60,10,4,1)}${leg(66,64,8,6,1)}${claw(12,-1)}${claw(88,1)}
   <path d="M42 40V24M58 40V24" stroke="${INK}" stroke-width="5"/><path d="M42 40V24M58 40V24" stroke="${c}" stroke-width="2.5"/>
   <path d="${shell}" fill="${c}"/><g clip-path="url(#${id})"><ellipse cx="50" cy="72" rx="34" ry="12" fill="${shd(c,-.3)}"/><ellipse cx="44" cy="42" rx="18" ry="6" fill="${shd(c,.35)}"/>${[[34,50],[62,48],[48,46],[56,58],[40,60]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.4" fill="${shd(c,-.25)}"/><circle cx="${x-.6}" cy="${y-.6}" r="1" fill="${shd(c,.4)}"/>`).join('')}</g><path d="${shell}" fill="none" stroke="${INK}" stroke-width="2.5"/><path d="M26 50q4-3 8 0t8 0M58 50q4-3 8 0t8 0" stroke="${shd(c,-.4)}" stroke-width="1.4" fill="none"/>
   ${eyeS(42,22,5.5,'#3a2a1a',0)}${eyeS(58,22,5.5,'#3a2a1a',0)}<path d="M43 59q7 5 14 0" stroke="${INK}" stroke-width="2.2" fill="none"/><ellipse cx="36" cy="58" rx="3.5" ry="2" fill="#ff8fa8" opacity=".6"/><ellipse cx="64" cy="58" rx="3.5" ry="2" fill="#ff8fa8" opacity=".6"/></svg>`},
 jelly(c){const id='sj'+(++SPN),bell='M18 46Q18 6 50 6T82 46Q74 50 66 46T50 48 34 46 18 46Z';
  return`<svg viewBox="0 0 100 80" aria-hidden="true"><defs><clipPath id="${id}"><path d="${bell}"/></clipPath></defs><g class="sway slow"><g stroke="${shd(c,-.15)}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".7"><path d="M24 46q-4 12 2 20t-2 12M32 48q3 10-1 18t1 12M68 48q-3 10 1 18t-1 12M76 46q4 12-2 20t2 12"/></g>
   <g stroke-linecap="round" fill="none"><path d="M40 48q-6 10 0 18t-2 12" stroke="${INK}" stroke-width="7"/><path d="M40 48q-6 10 0 18t-2 12" stroke="${shd(c,.3)}" stroke-width="4.5"/><path d="M60 48q6 10 0 18t2 12" stroke="${INK}" stroke-width="7"/><path d="M60 48q6 10 0 18t2 12" stroke="${shd(c,.3)}" stroke-width="4.5"/><path d="M50 48q-3 12 2 20" stroke="${INK}" stroke-width="6"/><path d="M50 48q-3 12 2 20" stroke="${shd(c,.45)}" stroke-width="3.5"/></g></g>
   <circle cx="50" cy="30" r="34" fill="${c}" opacity=".18" class="glow"/><path d="${bell}" fill="${c}" opacity=".95"/><g clip-path="url(#${id})"><ellipse cx="50" cy="48" rx="34" ry="12" fill="${shd(c,-.25)}" opacity=".7"/><path d="M28 44Q30 18 50 16T72 44" fill="${shd(c,.35)}" opacity=".6"/>${[30,40,50,60,70].map((x,i)=>`<circle cx="${x}" cy="${36-Math.abs(i-2)*3}" r="2.4" fill="#fff" opacity=".7" class="glow" style="animation-delay:${-i*.3}s"/>`).join('')}<path d="M26 22Q36 8 52 9" stroke="#fff" stroke-width="4" fill="none" opacity=".65" stroke-linecap="round"/></g><path d="${bell}" fill="none" stroke="${INK}" stroke-width="2.5"/>
   ${eyeS(41,30,4.5,'#3a2a4a',0)}${eyeS(59,30,4.5,'#3a2a4a',0)}<path d="M46 37q4 3 8 0" stroke="${INK}" stroke-width="2" fill="none"/><ellipse cx="34" cy="36" rx="3.5" ry="2" fill="#ff8fa8" opacity=".6"/><ellipse cx="66" cy="36" rx="3.5" ry="2" fill="#ff8fa8" opacity=".6"/></svg>`},
 octo(c,c2,o={}){const id='so'+(++SPN),arm=(d,f)=>`<path d="${d}" stroke="${INK}" stroke-width="11" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${c}" stroke-width="7.5" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${shd(c,.5)}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-dasharray="1 5" transform="translate(${f} 2)"/>`;
  return`<svg viewBox="0 0 100 80" aria-hidden="true"><defs><clipPath id="${id}"><ellipse cx="50" cy="30" rx="25" ry="25"/></clipPath></defs><g stroke-linejoin="round">${o.ears?`<path d="M28 24Q4 12 10 38Q20 34 28 32Z" fill="${c}" stroke="${INK}" stroke-width="2.5"/><path d="M72 24Q96 12 90 38Q80 34 72 32Z" fill="${c}" stroke="${INK}" stroke-width="2.5"/><path d="M14 30q6-4 12-2M86 30q-6-4-12-2" stroke="${shd(c,-.3)}" stroke-width="1.6" fill="none"/>`:''}
   ${arm('M32 46C22 54 14 62 12 72c4 2 8-2 8-6',2)}${arm('M68 46C78 54 86 62 88 72c-4 2-8-2-8-6',-2)}${arm('M40 50C36 60 34 68 38 76',1)}${arm('M60 50C64 60 66 68 62 76',-1)}${arm('M50 52C50 62 48 70 50 77',0)}
   <ellipse cx="50" cy="30" rx="25" ry="25" fill="${c}"/><g clip-path="url(#${id})"><ellipse cx="54" cy="58" rx="30" ry="16" fill="${shd(c,-.3)}"/><ellipse cx="42" cy="14" rx="14" ry="9" fill="${shd(c,.4)}" opacity=".8"/>${[[34,14,3],[62,10,2.6],[68,22,2],[30,26,2]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c2}" stroke="${shd(c2,-.4)}" stroke-width=".8"/>`).join('')}</g><ellipse cx="50" cy="30" rx="25" ry="25" fill="none" stroke="${INK}" stroke-width="2.5"/></g>
   ${eyeS(40,32,6.5,'#ffd36e',0)}${eyeS(60,32,6.5,'#ffd36e',0)}<path d="M33 25q7-4 13 0M54 25q7-4 13 0" stroke="${shd(c,-.5)}" stroke-width="1.8" fill="none"/><path d="M46 44q4 3 8 0" stroke="${INK}" stroke-width="2" fill="none"/><ellipse cx="32" cy="41" rx="4" ry="2.2" fill="#ff8fa8" opacity=".6"/><ellipse cx="68" cy="41" rx="4" ry="2.2" fill="#ff8fa8" opacity=".6"/></svg>`},
 eel(c,c2,o={}){const id='se'+(++SPN),b='M94 64C80 74 70 50 56 56S36 74 26 52';
  return`<svg viewBox="0 0 100 80" aria-hidden="true"><path d="${b}" stroke="${shd(c2,-.1)}" stroke-width="22" fill="none" stroke-linecap="round" stroke-dasharray="3 3" opacity=".9" transform="translate(0 -4)"/><path d="${b}" stroke="${INK}" stroke-width="17" fill="none" stroke-linecap="round"/><path d="${b}" stroke="${c}" stroke-width="12.5" fill="none" stroke-linecap="round"/><path d="${b}" stroke="${shd(c,.5)}" stroke-width="4" fill="none" stroke-linecap="round" transform="translate(0 3.5)"/><path d="${b}" stroke="${shd(c,-.35)}" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="2 7" transform="translate(0 -2.5)"/>
   ${o.frill?`<g stroke-linecap="round">${[[30,28,24,18],[36,26,34,15],[42,28,44,17],[27,34,18,28]].map(([a,b2,x,y])=>`<path d="M${a} ${b2}L${x} ${y}" stroke="${INK}" stroke-width="6"/><path d="M${a} ${b2}L${x} ${y}" stroke="${c2}" stroke-width="3.5"/>`).join('')}</g>`:''}
   <defs><clipPath id="${id}"><path d="M8 42Q8 22 28 24T42 44Q36 58 22 56T8 42Z"/></clipPath></defs><path d="M8 42Q8 22 28 24T42 44Q36 58 22 56T8 42Z" fill="${c}"/><g clip-path="url(#${id})"><ellipse cx="24" cy="58" rx="22" ry="9" fill="${shd(c,.45)}"/><ellipse cx="30" cy="24" rx="14" ry="6" fill="${shd(c,-.3)}" opacity=".6"/>${[[30,34],[36,40],[26,30]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.8" fill="${shd(c,-.35)}"/>`).join('')}</g><path d="M8 42Q8 22 28 24T42 44Q36 58 22 56T8 42Z" fill="none" stroke="${INK}" stroke-width="2.5"/><path d="M36 36q-4 6 0 12" stroke="${shd(c,-.45)}" stroke-width="1.6" fill="none"/>
   ${eyeS(22,36,5,o.teeth?'#e24a3a':'#ffd36e')}${o.teeth?`<path d="M9 47h16" stroke="${INK}" stroke-width="2.2"/><path d="M10 47l2.5 4 2.5-4 2.5 4 2.5-4 2.5 4" stroke="#fff" stroke-width="1.3" fill="#fff"/>`:`<path d="M10 46q6 5 12 1" stroke="${INK}" stroke-width="2" fill="none"/>`}</svg>`}};
const CRE=[
 [['Clownfish','fish','#ff8a3d','#fff',{stripes:1}],['Hermit Crab','crab','#e5734a'],['Moon Jelly','jelly','#f6a6d8']],
 [['Pufferfish','fish','#f7d154','#d89c1e',{spiky:1,tall:1}],['Lionfish','fish','#ef6a5a','#fff',{spiky:1,stripes:1}],['Reef Octopus','octo','#a46ad8','#f7c45c']],
 [['Moray Eel','eel','#5fa35a','#2f6b2c'],['Spider Crab','crab','#d9822b'],['Barracuda','fish','#b8c7d4','#6e8597',{slim:1,teeth:1,fork:1}]],
 [['Swordfish','fish','#4a7fc1','#2a4f86',{sword:1,fork:1}],['Box Jelly','jelly','#7de3f4'],['Giant Octopus','octo','#d2553f','#f7c45c']],
 [['Viperfish','fish','#2d3b55','#16213a',{lure:1,teeth:1}],['Gulper Eel','eel','#262c3a','#4b5a74',{teeth:1}],['Vampire Squid','octo','#8a2433','#e24a5a',{ears:1}]],
 [['Frilled Shark','eel','#6d5a4a','#a58c74',{frill:1,teeth:1}],['Dumbo Octopus','octo','#f0a8b8','#fff',{ears:1}],['Ghost Jelly','jelly','#e8f1ff']]];
const creSvg=(w,k)=>{const c=CRE[w][k];return sp[c[1]](c[2],c[3],c[4]||{})};

/* ---------- island art (original) ---------- */
const DECO={
 palm:()=>`<g class="sway"><path d="M0 0C2-14 0-28 6-40" stroke="#8a5a2b" stroke-width="5" fill="none" stroke-linecap="round"/><g fill="#3fae5a" stroke="#256b3a" stroke-width="1.2"><path d="M6-40c-10-6-22-2-26 6 10-6 18-6 26-6z"/><path d="M6-40c10-8 22-6 28 2-10-4-18-4-28-2z"/><path d="M6-40c-4-10-14-16-22-14 10 2 16 8 22 14z"/><path d="M6-40c6-10 16-14 24-10-10 0-18 4-24 10z"/></g><circle cx="5" cy="-38" r="3" fill="#7a4a1a"/></g>`,
 hut:()=>`<path d="M-14 0v-16h28V0z" fill="#e8c38c" stroke="#8a5a2b" stroke-width="1.5"/><path d="M-19-14 0-30l19 16z" fill="#c9773b" stroke="#7a4214" stroke-width="1.5"/><rect x="-4" y="-10" width="8" height="10" fill="#7a4a1a"/>`,
 star:()=>`<path d="M0-8l2 5 5 0-4 3 2 5-5-3-5 3 2-5-4-3 5 0z" fill="#ff8a5c" stroke="#b5502a" stroke-width=".8"/>`,
 shell:()=>`<path d="M-5 0a5 5 0 0 1 10 0z" fill="#ffe1d0" stroke="#c98b6b" stroke-width="1"/><path d="M0 0v-5M-3 0l1-4M3 0l-1-4" stroke="#c98b6b" stroke-width=".7"/>`,
 umbrella:()=>`<path d="M0 0V-26" stroke="#7a4a1a" stroke-width="2"/><path d="M-16-24a16 9 0 0 1 32 0z" fill="#ef5a4c"/><path d="M-6-24a6 9 0 0 1 12 0" fill="#fff"/>`,
 coral:()=>`<g class="sway" fill="none" stroke="#ff6f91" stroke-width="4" stroke-linecap="round"><path d="M0 0V-18M0-10l-8-8M0-14l8-10M-8-18l-2-8M8-24l4-6"/></g>`,
 coral2:()=>`<path d="M0 0C-14-6-16-24-6-30 0-34 8-34 12-28 18-20 12-4 0 0z" fill="#ffa24c" stroke="#c96b1c" stroke-width="1.5"/><path d="M0 0V-26M0-12l-7-10M0-16l8-8" stroke="#c96b1c" stroke-width="1" fill="none"/>`,
 anem:()=>`<g class="sway">${[-8,-4,0,4,8].map(d=>`<path d="M0 0Q${d} -8 ${d*1.4} -14" stroke="#c86bff" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="${d*1.4}" cy="-14" r="2" fill="#ffd1ff"/>`).join('')}</g>`,
 shellhouse:()=>`<path d="M-16 0C-18-20-6-36 4-36 14-30 18-14 14 0z" fill="#ffd6c2" stroke="#c98b6b" stroke-width="1.5"/><path d="M-10-6c4-10 10-18 18-20M-12-14c6-6 12-10 18-10" stroke="#e2a68a" stroke-width="1.5" fill="none"/><circle cx="2" cy="-18" r="3" fill="#7dd3fc" stroke="#c98b6b"/><path d="M-4 0v-8a4 4 0 0 1 8 0v8z" fill="#9a5a3a"/>`,
 kelp:()=>`<g class="sway slow"><path d="M0 0C-6-14 6-24 0-40S6-60 2-70" stroke="#2f8f4a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M0-20c6-2 10 0 12 4M1-38c-6-2-10 0-12 4M2-56c6-2 9 1 10 5" stroke="#4fb86a" stroke-width="5" fill="none" stroke-linecap="round"/></g>`,
 rock:()=>`<path d="M-12 0c-2-8 2-14 10-16 8 0 14 4 14 12 0 4-2 4-4 4z" fill="#8f9bab" stroke="#5d6878" stroke-width="1.5"/><path d="M-4-12c3-1 6 0 8 2" stroke="#c4ccd6" stroke-width="2" fill="none"/>`,
 log:()=>`<path d="M-16 0v-14h32V0z" fill="#9a6a3a" stroke="#5e3b17" stroke-width="1.5"/><path d="M-20-12 0-26l20 14z" fill="#3f8f4a" stroke="#255b2c" stroke-width="1.5"/><rect x="-4" y="-9" width="8" height="9" fill="#5e3b17"/>`,
 ship:()=>`<path d="M-24-6h44l-8 8h-30z" fill="#8a5a2b" stroke="#4a2c10" stroke-width="1.5" transform="rotate(-10)"/><path d="M-2-6V-40" stroke="#5e3b17" stroke-width="3"/><path d="M-1-38 16-30-1-20z" fill="#f4efe2" stroke="#b8ae94"/><path d="M-12-16h20" stroke="#5e3b17" stroke-width="2"/>`,
 buoy:()=>`<g class="bobi"><path d="M-6 0h12l-3-14h-6z" fill="#ef5a4c" stroke="#8a2a20" stroke-width="1.2"/><path d="M-4-6h8" stroke="#fff" stroke-width="3"/><circle cy="-17" r="3" fill="#ffd36e"/></g>`,
 dock:()=>`<path d="M-18 0l18-9 18 9-18 9z" fill="#b07a45" stroke="#6e4620" stroke-width="1.2"/><path d="M-9 4.5l18-9M-0 9l18-9" stroke="#6e4620" stroke-width=".8"/>`,
 crate:()=>`<rect x="-7" y="-12" width="14" height="12" fill="#c7955a" stroke="#7a4a1a" stroke-width="1.5"/><path d="M-7-12l14 12M7-12-7 0" stroke="#7a4a1a"/>`,
 crystal:()=>`<g class="glow"><path d="M-8 0l-3-14 5-8 4 22zM0 0l-2-26 7-6 3 32zM6 0l4-16 6 4-4 12z" fill="#7ef3ff" stroke="#2bb5d8" stroke-width="1.2" opacity=".95"/><ellipse cx="0" cy="-2" rx="16" ry="5" fill="#7ef3ff" opacity=".25"/></g>`,
 cave:()=>`<path d="M-20 0c0-22 10-30 20-30s20 8 20 30z" fill="#3a4a64" stroke="#1d2738" stroke-width="2"/><path d="M-10 0c0-12 4-16 10-16s10 4 10 16z" fill="#070d18"/>`,
 vent:()=>`<path d="M-8 0l3-22h10l3 22z" fill="#2a2333" stroke="#120e18" stroke-width="1.5"/><ellipse cx="0" cy="-22" rx="5" ry="2" fill="#ff7a2e"/>${[0,1,2].map(i=>`<circle class="vb" style="animation-delay:${i*700}ms" cx="0" cy="-24" r="${3-i*.5}" fill="#9aa3b5" opacity=".7"/>`).join('')}`,
 portal:()=>`<ellipse cx="0" cy="-16" rx="12" ry="16" fill="none" stroke="#b98cff" stroke-width="4" class="glow"/><ellipse cx="0" cy="-16" rx="7" ry="11" fill="#5b3cc4" opacity=".7"/>`,
 bone:()=>`<path d="M-12-2h22M-8-2v-5M-4-2v-6M0-2v-6M4-2v-5" stroke="#e8e2d0" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="-3" r="3.5" fill="#e8e2d0"/>`,
 lighthouse:()=>`<path d="M-10 0l3-46h14l3 46z" fill="#fff" stroke="#8a2a20" stroke-width="1.5"/><path d="M-9-14h18l-1-10h-16zM-7-34h14l-1-8h-12z" fill="#ef5a4c"/><rect x="-7" y="-54" width="14" height="8" fill="#ffd36e" stroke="#8a2a20"/><path d="M-9-54 0-62l9 8z" fill="#ef5a4c" stroke="#8a2a20"/><path class="beam" d="M0-50l70-14v28z" fill="#fff6b0" opacity=".35"/>`,
 flag:()=>`<path d="M0 0V-30" stroke="#5e3b17" stroke-width="2"/><path d="M0-30h16l-4 5 4 5H0z" fill="#3d8bea"/>`
};
const ITH=[
 {n:'Shallow Reef',top:['#f6dc93','#f0d084'],side:'#c99a5b',side2:'#a97a45',deco:['palm','hut','palm','umbrella','star','shell','palm','star']},
 {n:'Coral Garden',top:['#ffcfd5','#ffc0c8'],side:'#d27a8c',side2:'#b45f72',deco:['coral','shellhouse','coral2','anem','coral','coral2','anem','shell']},
 {n:'Kelp Forest',top:['#86d892','#77cc84'],side:'#4f8f55',side2:'#3d7343',deco:['kelp','log','kelp','kelp','rock','kelp','kelp','rock']},
 {n:'Open Ocean',top:['#cdd9e4','#c0cedb'],side:'#7d8fa3',side2:'#64768a',deco:['ship','dock','buoy','crate','rock','buoy','crate']},
 {n:'Deep Trench',top:['#62799b','#58708f'],side:'#33445e',side2:'#26344a',deco:['crystal','cave','crystal','rock','crystal','crystal']},
 {n:'The Abyss',top:['#4c425b','#433a51'],side:'#2a2333',side2:'#1e1826',deco:['vent','portal','vent','bone','vent','bone']},
 {n:'Dolphin Bay',top:['#9be08a','#8fd67e'],side:'#c99a5b',side2:'#a97a45',deco:['lighthouse','palm','hut','flag','palm','dock']}];
const ISL=[{x:230,y:430,w:0},{x:205,y:225,w:1},{x:470,y:120,w:2},{x:770,y:180,w:3},{x:800,y:410,w:4},{x:540,y:530,w:5},{x:500,y:320,w:6}];
function island(I,r=2.4){const T=ITH[I.w],cells=[],has=new Set();let a=17+I.w*97;const rnd=()=>(a=a*16807%2147483647)/2147483647;
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)if(i*i+j*j<=r*r+rnd()*2.2){cells.push([i,j]);has.add(i+','+j)}
  cells.sort((p,q)=>(p[0]+p[1])-(q[0]+q[1]));const Th=16;let s=`<ellipse class="foam" cx="${I.x}" cy="${I.y+Th/2+4}" rx="${r*34+26}" ry="${r*17+20}" fill="#d7f3ff" opacity=".55"/>`;
  cells.forEach(([i,j])=>{const x=I.x+(i-j)*22,y=I.y+(i+j)*11;if(!has.has((i+1)+','+j))s+=`<path d="M${x+22} ${y}L${x} ${y+11}V${y+11+Th}L${x+22} ${y+Th}Z" fill="${T.side}"/>`;if(!has.has(i+','+(j+1)))s+=`<path d="M${x-22} ${y}L${x} ${y+11}V${y+11+Th}L${x-22} ${y+Th}Z" fill="${T.side2}"/>`;
    s+=`<path d="M${x} ${y-11}L${x+22} ${y}L${x} ${y+11}L${x-22} ${y}Z" fill="${T.top[(i+j+4)%2]}"/>`});
  const spots=cells.filter(([i,j])=>Math.abs(i)+Math.abs(j)<=r+.5).map(([i,j])=>[I.x+(i-j)*22,I.y+(i+j)*11]);const ds=[];
  T.deco.forEach((d,k)=>{const p=spots[Math.floor(rnd()*spots.length)];if(p)ds.push([p[0]+(rnd()-.5)*10,p[1]+(rnd()-.5)*6,d])});
  if(I.w===6)ds[0]=[I.x,I.y-4,'lighthouse'];
  ds.sort((p,q)=>p[1]-q[1]).forEach(([x,y,d])=>s+=`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${DECO[d]()}</g>`);return s}
function islandMap(mode){const W=1000,H=640,gid='isea'+mode;let s=`<svg class="imap" viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of the six ocean worlds"><defs><radialGradient id="${gid}" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#6fd0f5"/><stop offset=".7" stop-color="#3aa6e0"/><stop offset="1" stop-color="#1f6fb0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#${gid})"/>`;
  s+=`<g class="iwaves" opacity=".35">${Array.from({length:14},(_,i)=>`<path d="M${(i*137)%W} ${30+(i*71)%(H-40)}q8-6 16 0t16 0" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" style="animation-delay:${-i*600}ms"/>`).join('')}</g>`;
  const hub=ISL[6];ISL.slice(0,6).forEach(I=>{const mx=(I.x+hub.x)/2+(I.y-hub.y)*.15,my=(I.y+hub.y)/2-(I.x-hub.x)*.1;s+=`<path d="M${hub.x} ${hub.y+20}Q${mx} ${my} ${I.x} ${I.y+20}" stroke="#fff" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round" fill="none" opacity="${wOpen(I.w)?.85:.35}"/>`});
  const order=[...ISL].sort((a,b)=>a.y-b.y);
  order.forEach(I=>{const w=I.w,hubI=w===6,open=hubI||(mode==='game'?isleOpen(w):wOpen(w)),done=!hubI&&wDone(w)===wTotal(w),here=!hubI&&w===cur();
    const enter=mode==='game'&&!hubI?isleOpen(w):open;
    s+=`<g class="isl ${open?'':'locked'} ${hubI?'hub':''}" ${hubI?'':`data-isl="${w}" tabindex="0" role="button" aria-label="${esc(ITH[w].n)}${open?'':' (locked)'}"`} style="animation-delay:${-w*700}ms">${island(I,hubI?2.1:2.5)}`;
    if(!hubI){const lw=150,ly=I.y+70;s+=`<g class="sign"><rect x="${I.x-lw/2}" y="${ly}" width="${lw}" height="${mode==='game'?40:46}" rx="12" fill="#fff" stroke="#13213c" stroke-opacity=".15"/><text x="${I.x}" y="${ly+18}" text-anchor="middle" font-size="14" font-weight="800" fill="#13213c">${w+1}. ${esc(ITH[w].n)}</text>`+
      (mode==='game'?`<text x="${I.x}" y="${ly+33}" text-anchor="middle" font-size="11" fill="#5f6f89">${enter?(S.guard&&S.guard[w]?'Guardian beaten ★':esc(ISLE[w].t)+' →'):`Beat the ${GUARD[w-1][0]} first`}</text>`:`<rect x="${I.x-50}" y="${ly+28}" width="100" height="7" rx="4" fill="#e2e9f2"/><rect x="${I.x-50}" y="${ly+28}" width="${100*wDone(w)/wTotal(w)}" height="7" rx="4" fill="#f7c45c"/>`)+`</g>`;
      if(!open)s+=`<g transform="translate(${I.x} ${I.y-20})"><circle r="18" fill="#13213c" opacity=".8"/><path d="M-6-2v-4a6 6 0 0 1 12 0v4" stroke="#fff" stroke-width="2.5" fill="none"/><rect x="-8" y="-2" width="16" height="12" rx="2" fill="#fff"/></g>`;
      if(done)s+=`<text x="${I.x+60}" y="${I.y-40}" font-size="26" fill="#f7c45c" stroke="#8a5a00" stroke-width="1">★</text>`;
      if(here&&mode!=='game')s+=`<g transform="translate(${I.x} ${I.y-60})"><g class="pin"><path d="M0 22-12 0a14 14 0 1 1 24 0z" fill="#f7c45c" stroke="#13213c" stroke-width="2"/><text y="4" text-anchor="middle" font-size="11" font-weight="800" fill="#13213c">YOU</text></g></g>`}
    else s+=`<text x="${I.x}" y="${I.y+64}" text-anchor="middle" font-size="13" font-weight="800" fill="#fff" style="paint-order:stroke;stroke:#1f6fb0;stroke-width:4px">Dolphin Bay</text>`;
    s+=`</g>`});
  s+=`<g class="jumper"><g transform="scale(.16)"><path d="${BODY}" fill="#3d8bea" stroke="#13213c" stroke-width="6"/><path d="${FIN}${FLIP}${TAIL}" fill="#2f74cc"/></g></g>`;
  s+=`<g class="clouds">${[[80,60],[620,40],[880,90]].map(([x,y],i)=>`<g class="cloud" style="animation-delay:${-i*9}s"><ellipse cx="${x}" cy="${y}" rx="46" ry="16" fill="#fff" opacity=".85"/><ellipse cx="${x+24}" cy="${y-10}" rx="26" ry="16" fill="#fff" opacity=".85"/><ellipse cx="${x-22}" cy="${y-6}" rx="20" ry="12" fill="#fff" opacity=".85"/></g>`).join('')}</g></svg>`;
  return s}
function bindMap(el,fn){el.querySelectorAll('[data-isl]').forEach(g=>{const go2=()=>fn(+g.dataset.isl);g.addEventListener('click',go2);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go2()}})})}

/* ---------- Ocean Quest: explore, quests, pets, guardians ---------- */
const GW=34,GH=24,VW=12,VH=8,gameOpen=()=>Object.keys(S.done).length>=2;
const NPCN=['Shelly the Turtle','Captain Coral','Old Kelpbeard','Navigator Gull','Professor Glow','The Abyss Keeper'];
const GUARD=[['Reef Guardian','crab','#d8432f'],['Coral Queen','octo','#e0577a','#ffd36e'],['Kelp Serpent','eel','#2f8f4a','#9be08a',{frill:1}],['Storm Marlin','fish','#2a4f86','#9fd0ff',{sword:1,fork:1}],['Lantern Leviathan','fish','#1a2236','#7ef3ff',{lure:1,teeth:1}],['Abyss Wyrm','eel','#3a2a4a','#ff7a2e',{frill:1,teeth:1}]];
const guardSvg=w=>{const g=GUARD[w];return sp[g[1]](g[2],g[3]||'#fff',g[4]||{}).replace('aria-hidden="true">','aria-hidden="true"><ellipse cx="50" cy="40" rx="46" ry="36" fill="#ffd36e" opacity=".18" class="glow"/>').replace(/<\/svg>$/,'<path d="M40 2l4 7 6-8 6 8 4-7 2 11H38z" fill="#f7c45c" stroke="#13213c" stroke-width="1.8" stroke-linejoin="round" transform="translate(0 -2)"/><circle cx="50" cy="6" r="1.8" fill="#ef5a4c"/></svg>')};
const SPELLS=[{id:'blast',n:'Bubble Blast',lv:1,dmg:[18,24],d:'18 to 24 damage'},{id:'slap',n:'Tail Slap',lv:1,dmg:[30,38],hard:true,d:'30 to 38 damage, harder question'},{id:'heal',n:'Healing Song',lv:2,heal:40,d:'Restore 40 health'},{id:'wave',n:'Tidal Wave',lv:3,dmg:[40,50],hard:true,d:'40 to 50 damage, harder question'},{id:'shield',n:'Shell Shield',lv:4,shield:1,d:'Block the next attack'},{id:'storm',n:'Whirlpool',lv:6,dmg:[60,75],hard:true,d:'60 to 75 damage, harder question'}];
const gp=()=>S.gp||(S.gp={lvl:1,xp:0});const pMax=()=>100+(gp().lvl-1)*15,needXP=()=>60*gp().lvl;
/* ---------- v8: detailed hand-drawn zone art (original) ---------- */
const hsh=(x,y,s=0)=>{let h=(x*374761393+y*668265263+s*1442695041)|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296};
const shd=(c,a)=>{const n=parseInt(c.slice(1),16),t=a<0?0:255,p=Math.abs(a),f=v=>Math.round(v+(t-v)*p);return'#'+((1<<24)|(f(n>>16)<<16)|(f(n>>8&255)<<8)|f(n&255)).toString(16).slice(1)};
const r1=v=>Math.round(v*10)/10;
const dia=(x,y,hx,hy)=>`M${r1(x)} ${r1(y-hy)}L${r1(x+hx)} ${r1(y)}L${r1(x)} ${r1(y+hy)}L${r1(x-hx)} ${r1(y)}Z`;
const BIO=[
 {g:['#f4dc9e','#efd391','#e9cb86'],gr:['#8fd06a','#80c35c','#71b450'],pa:['#f3ead6','#e6dbc2','#d8cbae'],cl:['#d9a868','#b5834c','#8e6136'],grass:.56,fl:['#ff6f91','#fff3c4','#ffb347'],speck:'#cfa964',sea:['#5fd0f2','#2a96d6'],shal:'#a6f2ee',pool:'#47c6e8',lily:1},
 {g:['#ffd9d2','#fbcdc7','#f5c1bb'],gr:['#97dbab','#84cc99','#71bb88'],pa:['#fff6ef','#f6e6dc','#e9d3c6'],cl:['#de8f9c','#bb6a7b','#954d5d'],grass:.42,fl:['#ff6f91','#ffd36e','#ffffff'],speck:'#e3a49b',sea:['#76d6f3','#3593d2'],shal:'#b8f3ef',pool:'#58cdea',lily:1},
 {g:['#bb905e','#ae8453','#a0784a'],gr:['#66b454','#58a548','#4a943d'],pa:['#d6b080','#c8a171','#b79062'],cl:['#7f8c50','#606d3b','#48532c'],grass:.72,fl:['#c8a0ff','#ffffff','#ffd36e'],speck:'#7d5a35',sea:['#56c0c4','#24838f'],shal:'#8fe3d1',pool:'#3cb5ad',lily:1},
 {g:['#c6ccd3','#b9c0c8','#adb4bd'],gr:['#93c77c','#83b96d','#72a85f'],pa:['#cfa16a','#c0915b','#ae814d'],cl:['#8f9ba8','#6f7b89','#545f6c'],grass:.2,fl:['#ff7a6b','#ffffff','#ffd36e'],speck:'#8a929c',sea:['#3a90cb','#1a5690'],shal:'#7cc6e8',pool:'#3a8fc9',cobble:1,plank:1},
 {g:['#5a6d91','#526589','#4a5c80'],gr:['#2fa08e','#28917f','#208070'],pa:['#93afd4','#84a0c7','#7591b8'],cl:['#3b4b68','#2c3952','#1f2a3d'],grass:.34,fl:['#7ef3ff','#b6fffb','#c9a0ff'],speck:'#33425e',sea:['#1c4775','#0a203d'],shal:'#2c6c9c',pool:'#2a78b8',cobble:1,glow:1},
 {g:['#41384d','#3a3245','#332c3d'],gr:['#5e4079','#51376b','#452e5c'],pa:['#544767','#4a3e5b','#40354f'],cl:['#2f2739','#231d2b','#18131f'],grass:.3,fl:['#ff7a2e','#ffb35c','#c9a0ff'],speck:'#231d2b',sea:['#1c1633','#07050f'],shal:'#33264f',pool:'#ff6a2a',cobble:1,lava:1,glow:1}];
const LEAF=['#46ab4c','#ff8fb0','#3d9a45','#58a64a','#2fb5a0','#7a4fa0'],ROCKC=['#dcbb7e','#eab3a9','#8c9a86','#9aa4ae','#62759a','#4d4260'];
const shad=(rx,ry,x=0,y=0)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#1a1020" opacity=".24"/>`;
function leafy(pts,c){let s='';[...pts].sort((p,q)=>p[1]-q[1]).forEach(([x,y,r],i)=>{s+=`<circle cx="${x}" cy="${r1(y+r*.16)}" r="${r1(r+1.8)}" fill="${shd(c,-.62)}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${shd(c,-.14)}"/>`;
  for(let k=0;k<7;k++){const an=k/7*6.283+i*.7,lx=r1(x+Math.cos(an)*r*.7),ly=r1(y+Math.sin(an)*r*.7),up=Math.sin(an)<.1&&Math.cos(an)<.4;s+=`<ellipse cx="${lx}" cy="${ly}" rx="${r1(r*.38)}" ry="${r1(r*.2)}" transform="rotate(${Math.round(an*57.3+90)} ${lx} ${ly})" fill="${up?shd(c,.2):shd(c,-.32)}"/>`}
  s+=`<circle cx="${r1(x-r*.26)}" cy="${r1(y-r*.3)}" r="${r1(r*.42)}" fill="${c}"/><circle cx="${r1(x-r*.38)}" cy="${r1(y-r*.46)}" r="${r1(r*.17)}" fill="${shd(c,.38)}"/>`});return s}
/* iso building helpers: footprint half-width hx (half-height hx/2), ground point at 0,0 */
const FL=(hx,u,v)=>[r1(-hx+hx*u),r1(hx/2*u-v)],FR=(hx,u,v)=>[r1(hx*u),r1(hx/2-hx/2*u-v)];
const quad=(P,hx,u0,u1,v0,v1)=>`M${P(hx,u0,v0)}L${P(hx,u1,v0)}L${P(hx,u1,v1)}L${P(hx,u0,v1)}Z`;
function walls(hx,H,c,tex){const hy=hx/2,ol=shd(c,-.65);let s=`<path d="M${-hx} 0L0 ${hy}V${hy-H}L${-hx} ${-H}Z" fill="${shd(c,-.05)}" stroke="${ol}" stroke-width="1.6" stroke-linejoin="round"/><path d="M0 ${hy}L${hx} 0V${-H}L0 ${hy-H}Z" fill="${shd(c,-.3)}" stroke="${ol}" stroke-width="1.6" stroke-linejoin="round"/>`;
  if(tex==='log'||tex==='stone'){const st=tex==='log'?6:7;for(let v=st,r=0;v<H;v+=st,r++){s+=`<path d="M${FL(hx,0,v)}L${FL(hx,1,v)}M${FR(hx,0,v)}L${FR(hx,1,v)}" stroke="${shd(c,-.45)}" stroke-width="${tex==='log'?1.6:1}"/>`;
    if(tex==='log')s+=`<circle cx="0" cy="${r1(hy-v+st/2)}" r="3" fill="${shd(c,.25)}" stroke="${ol}" stroke-width="1"/>`;
    else[.12,.42,.72].forEach(u=>{const uu=u+(r%2?.14:0);s+=`<path d="M${FL(hx,uu,v-st)}L${FL(hx,uu,v)}M${FR(hx,uu,v-st)}L${FR(hx,uu,v)}" stroke="${shd(c,-.45)}" stroke-width="1"/>`})}}
  if(tex==='plank')for(let u=.1;u<1;u+=.12)s+=`<path d="M${FL(hx,u,0)}L${FL(hx,u,H)}M${FR(hx,u,0)}L${FR(hx,u,H)}" stroke="${shd(c,-.4)}" stroke-width="1"/>`;
  return s}
function door(hx,c='#7a4626'){return`<path d="${quad(FL,hx,.56,.82,0,24)}" fill="${shd(c,-.25)}" stroke="#2b1a10" stroke-width="1.6"/><path d="${quad(FL,hx,.6,.78,0,21)}" fill="${c}"/><circle cx="${FL(hx,.75,11)[0]}" cy="${FL(hx,.75,11)[1]}" r="1.4" fill="#ffd36e"/>`}
function win(P,hx,u0,u1,v0,v1){const m=(u0+u1)/2,mv=(v0+v1)/2;return`<path d="${quad(P,hx,u0,u1,v0,v1)}" fill="#ffd877" stroke="#3a2414" stroke-width="2"/><path d="${quad(P,hx,u0,u1,v0,v1)}" fill="#fff6c8" opacity=".6" class="glow"/><path d="M${P(hx,m,v0)}L${P(hx,m,v1)}M${P(hx,u0,mv)}L${P(hx,u1,mv)}" stroke="#3a2414" stroke-width="1.4"/>`}
function roof(hx,H,rh,o,c,mode,c2){const hy=hx/2,L=[-hx-o,-H],F=[0,r1(hy+o/2-H)],R=[hx+o,-H],A=[0,-H-rh],lp=(p,q,t)=>[r1(p[0]+(q[0]-p[0])*t),r1(p[1]+(q[1]-p[1])*t)],cR=shd(c,-.28),ol=shd(c,-.7);
  let s=`<path d="M${L}L${F}L${A}Z" fill="${c}"/><path d="M${F}L${R}L${A}Z" fill="${cR}"/>`;
  if(mode==='straw'){[[L,F,c],[F,R,cR]].forEach(([p,q,cc])=>{for(let k=0;k<=16;k++){const a=lp(p,q,k/16),b=lp(a,A,.45+hsh(k,3)*.4);s+=`<path d="M${a}L${b}" stroke="${shd(cc,-.3)}" stroke-width="1.6"/><path d="M${lp(a,A,.1)}L${lp(a,A,.3)}" stroke="${shd(cc,.25)}" stroke-width="1.2"/>`}});
    let z='';for(let k=0;k<=24;k++){const t=k/24,p=t<.5?lp(L,F,t*2):lp(F,R,t*2-1);z+=(k?'L':'M')+`${p[0]} ${r1(p[1]+(k%2?5:1))}`}s+=`<path d="${z}" fill="none" stroke="${shd(c,-.45)}" stroke-width="2" stroke-linejoin="round"/>`}
  if(mode==='shingle')for(let k=1;k<7;k++){const t=k/7;s+=`<path d="M${lp(L,A,t)}L${lp(F,A,t)}L${lp(R,A,t)}" stroke="${shd(c,-.45)}" stroke-width="1.4" fill="none"/><path d="M${lp(L,A,t)}L${lp(F,A,t)}L${lp(R,A,t)}" stroke="${shd(c,.25)}" stroke-width="1" stroke-dasharray="5 4" fill="none" transform="translate(0 2)"/>`}
  if(mode==='stripe'){for(let i=0;i<8;i++){const p=i<4?L:F,q=i<4?F:R,j=i%4;s+=`<path d="M${lp(p,q,j/4)}L${lp(p,q,(j+1)/4)}L${A}Z" fill="${i%2?(i<4?c2:shd(c2,-.2)):(i<4?c:cR)}"/>`}
    let z='';for(let k=0;k<=16;k++){const t=k/16,p=t<.5?lp(L,F,t*2):lp(F,R,t*2-1),n=t<.5?lp(L,F,(k+1)/16*2):lp(F,R,(k+1)/16*2-1);if(k<16)z+=`M${p}Q${r1((p[0]+n[0])/2)} ${r1((p[1]+n[1])/2+7)} ${n}`}s+=`<path d="${z}" fill="${shd(c2,-.1)}" stroke="${ol}" stroke-width="1.2"/>`}
  if(mode==='moss'){for(let k=1;k<6;k++){const t=k/6;s+=`<path d="M${lp(L,A,t)}L${lp(F,A,t)}L${lp(R,A,t)}" stroke="${shd(c,-.4)}" stroke-width="1.4" fill="none"/>`}
    for(let k=0;k<=12;k++){const t=k/12,p=t<.5?lp(L,F,t*2):lp(F,R,t*2-1);s+=`<path d="M${p[0]-3} ${p[1]}q3 ${6+hsh(k,9)*6} 6 0z" fill="${shd(c,.12)}"/>`}}
  return s+`<path d="M${L}L${F}L${R}L${A}Z" fill="none" stroke="${ol}" stroke-width="2" stroke-linejoin="round"/><path d="M${F}L${A}" stroke="${shd(c,.35)}" stroke-width="1.5"/>`}
const smoke=(x,y)=>[0,1,2].map(i=>`<circle class="smk" style="animation-delay:${i*1.1}s" cx="${x}" cy="${y}" r="${5-i}" fill="#eef2f7" opacity=".8"/>`).join('');
function chimney(x,y,c){return`<path d="M${x-6} ${y}V${y-20}H${x+6}V${y}Z" fill="${shd(c,-.15)}" stroke="#2b1d12" stroke-width="1.4"/><path d="M${x-8} ${y-20}h16v-4h-16z" fill="${shd(c,-.35)}" stroke="#2b1d12" stroke-width="1.4"/>${smoke(x,y-26)}`}
const barrel=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})">${shad(11,4,0,1)}<path d="M-9 0C-11-8-11-16-9-24H9C11-16 11-8 9 0Z" fill="#a8693a" stroke="#3a2214" stroke-width="1.5"/><path d="M-3 0C-4-8-4-16-3-24M3 0C4-8 4-16 3-24" stroke="#7d4a24" stroke-width="1.2"/><path d="M-10-6H10M-10-18H10" stroke="#5d6470" stroke-width="2.5"/><ellipse cx="0" cy="-24" rx="9" ry="3.5" fill="#c58a52" stroke="#3a2214" stroke-width="1.5"/><path d="M-7-12C-7-16-7-19-6-22" stroke="#d9a06a" stroke-width="2" fill="none"/></g>`;
const crate=(x,y,s=1,c='#c08a50')=>`<g transform="translate(${x} ${y}) scale(${s})">${walls(14,18,c,'plank')}<path d="${dia(0,-18,14,7)}" fill="${shd(c,.18)}" stroke="${shd(c,-.65)}" stroke-width="1.6"/><path d="M${FL(14,0,0)}L${FL(14,1,18)}M${FR(14,0,0)}L${FR(14,1,18)}" stroke="${shd(c,-.5)}" stroke-width="2"/></g>`;
const flowerPt=(x,y,c,r=2.6)=>`<g transform="translate(${x} ${y})">${[0,72,144,216,288].map(a=>`<ellipse cy="${-r}" rx="${r*.7}" ry="${r}" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="${r*.55}" fill="#ffd36e"/></g>`;
function crys(x,h,wd,ang,c){const t=-h-wd*1.5;return`<g transform="rotate(${ang} ${x} 0)"><path d="M${x-wd} 0L${x} 3L${x} ${t}L${x-wd} ${-h}Z" fill="${shd(c,.25)}" stroke="${shd(c,-.6)}" stroke-width="1.3" stroke-linejoin="round"/><path d="M${x} 3L${x+wd} 0L${x+wd} ${-h}L${x} ${t}Z" fill="${shd(c,-.2)}" stroke="${shd(c,-.6)}" stroke-width="1.3" stroke-linejoin="round"/><path d="M${x-wd*.55} ${-h*.2}V${-h*.85}" stroke="#fff" stroke-opacity=".75" stroke-width="1.6" stroke-linecap="round"/></g>`}
const CORALBR='M0 0C-1-18 2-30-2-44M-1-22C-10-28-14-38-12-50M0-30C10-36 14-46 12-58M-2-44C-8-52-6-62-10-70M-2-44C2-54 6-60 4-72M12-58C18-62 20-70 18-76M-12-50C-18-54-20-60-18-66';
const coralTree=c=>`<path d="${CORALBR}" stroke="${shd(c,-.55)}" stroke-width="10" stroke-linecap="round" fill="none"/><path d="${CORALBR}" stroke="${c}" stroke-width="7" stroke-linecap="round" fill="none"/><path d="${CORALBR}" stroke="${shd(c,.35)}" stroke-width="2.2" stroke-linecap="round" fill="none" transform="translate(-1.5 -1)"/>${[[-10,-70],[4,-72],[18,-76],[-18,-66]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4.5" fill="${shd(c,.55)}" stroke="${shd(c,-.45)}" stroke-width="1.2"/>`).join('')}`;
const ZD={
 palm:{h:140,s:w=>{let t='';for(let i=0;i<9;i++){const u=i/9,v=(i+1)/9,X=q=>q*q*14,w0=6.5-u*2.4,w1=6.5-v*2.4;t+=`<path d="M${r1(X(u)-w0)} ${r1(-u*82)}L${r1(X(v)-w1)} ${r1(-v*82+1.5)}L${r1(X(v)+w1)} ${r1(-v*82+1.5)}L${r1(X(u)+w0)} ${r1(-u*82)}Z" fill="${i%2?'#b07a42':'#9a6634'}" stroke="#4a2c10" stroke-width="1"/>`}
  const c=w===1?'#3fbf7a':'#43a84a',cx=14,cy=-82,fr=(dx,dy,col)=>`<path d="M${cx} ${cy}Q${r1(cx+dx*.45)} ${cy+dy-20} ${cx+dx} ${cy+dy}Q${r1(cx+dx*.5)} ${r1(cy+dy*.5-3)} ${cx} ${cy}Z" fill="${col}" stroke="${shd(col,-.55)}" stroke-width="1.3" stroke-linejoin="round"/><path d="M${cx} ${cy}Q${r1(cx+dx*.45)} ${cy+dy-17} ${cx+dx} ${cy+dy}" stroke="${shd(col,.35)}" stroke-width="1" fill="none"/>`;
  return shad(22,8,8,2)+`<g class="sw2">${t}${[[-30,2],[34,-2],[-8,-24],[20,-22]].map(d=>fr(...d,shd(c,-.28))).join('')}<circle cx="10" cy="-78" r="4.5" fill="#7a4a1a" stroke="#3a2210"/><circle cx="18" cy="-77" r="4.5" fill="#8a5a2a" stroke="#3a2210"/><circle cx="14" cy="-73" r="4.5" fill="#6e4214" stroke="#3a2210"/>${[[-42,14],[44,16],[-26,30],[28,30],[2,22]].map(d=>fr(...d,c)).join('')}</g>`}},
 bush:{h:80,s:w=>{const c=LEAF[w===1?0:w];let f='';[[-12,-22],[6,-30],[15,-12],[-3,-12],[-19,-9]].forEach(([x,y],i)=>f+=flowerPt(x,y,BIO[w].fl[i%2]));return shad(27,9,0,2)+leafy([[-14,-12,11],[13,-13,11],[0,-24,13],[-6,-5,10],[9,-4,9]],c)+f}},
 rock:{h:70,s:w=>{const c=ROCKC[w],m=w===2?'#6fae4a':w===4?'#3fd8c8':0;return shad(24,8,0,3)+`<path d="M-21 2L-23-10L-12-25L4-29L19-20L23-4L12 7L-8 8Z" fill="${shd(c,-.35)}" stroke="${shd(c,-.7)}" stroke-width="1.6" stroke-linejoin="round"/><path d="M-23-10L-12-25L4-29L19-20L8-12L-8-10Z" fill="${shd(c,.18)}"/><path d="M-23-10L-8-10L-8 8L-21 2Z" fill="${c}"/><path d="M-8-10L8-12L12 7L-8 8Z" fill="${shd(c,-.18)}"/><path d="M-11-22L2-26M8-20l6 3" stroke="${shd(c,.5)}" stroke-width="2" stroke-linecap="round"/><path d="M2-6l4 7M-16-4l3 5" stroke="${shd(c,-.55)}" stroke-width="1.2"/>`+(m?`<path d="M-21-11C-16-22-6-30 6-29C14-27 18-22 19-20C12-21 6-17 0-18C-8-19-14-12-21-11Z" fill="${m}" ${w===4?'class="glow"':''}/><path d="M-14-14v4M-6-17v5M4-20v4" stroke="${m}" stroke-width="2" stroke-linecap="round"/>`:'')}},
 tree:{h:140,s:w=>shad(26,9,0,2)+`<path d="M-7 2C-6-14-5-30-4-46H4C5-30 6-14 8 2C3 0-2 4-7 2Z" fill="#7a4a26" stroke="#3a2214" stroke-width="1.6"/><path d="M-1-6V-42M3-10V-30" stroke="#5a3418" stroke-width="1.8"/><path d="M-5-8V-36" stroke="#a06a3e" stroke-width="1.6"/>`+`<g class="sw2">`+leafy([[-17,-58,15],[17,-60,15],[0,-78,18],[-9,-95,13],[10,-93,12],[0,-52,13]],LEAF[w])+`</g>`},
 bigtree:{h:240,s:w=>{const c=LEAF[w];return shad(62,22,0,6)+`<path d="M-17 6C-26 8-34 6-40 11M18 6C28 6 34 10 41 8M-5 6C-7 12-11 15-16 18M7 6 11 17" stroke="#5e3a1f" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M-18 6C-15-22-13-54-11-80H11C13-54 15-22 19 6C10 2 4 8 0 4C-6 8-11 2-18 6Z" fill="#8b5a33" stroke="#3a2214" stroke-width="2"/><path d="M-6-8C-5-30-4-52-4-74M5-4C6-30 5-54 4-74M-1-20V-46" stroke="#5e3a1f" stroke-width="2.4" fill="none"/><path d="M-13-12C-12-34-10-58-9-74" stroke="#b07b4a" stroke-width="3" fill="none"/><path d="M-6-64C-18-74-28-82-36-92M6-66C17-76 26-84 34-94" stroke="#6e4426" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="2" cy="-30" rx="4" ry="6" fill="#3a2214"/>`+`<g class="sw2">`+leafy([[-44,-104,23],[42,-108,23],[0,-132,28],[-24,-136,21],[26,-138,21],[-52,-84,17],[50,-86,17],[-18,-96,22],[20,-98,22],[0,-160,19],[-36,-124,16],[38,-128,16]],c)+(w===2?[[-30,-96],[20,-120],[40,-100],[-6,-150]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.5" fill="#ff7a4a" stroke="#7a2a10"/>`).join(''):'')+`</g>`}},
 mush:{h:80,s:w=>{const m=(x,y,r,c)=>`<path d="M${x-r*.35} ${y}C${x-r*.3} ${y-r*.7} ${x+r*.3} ${y-r*.7} ${x+r*.35} ${y}Z" fill="#f4ead6" stroke="#5a4030" stroke-width="1.2"/><path d="M${x-r} ${y-r*.5}C${x-r} ${y-r*1.7} ${x+r} ${y-r*1.7} ${x+r} ${y-r*.5}Q${x} ${y-r*.2} ${x-r} ${y-r*.5}Z" fill="${c}" stroke="${shd(c,-.6)}" stroke-width="1.4"/><circle cx="${r1(x-r*.4)}" cy="${r1(y-r)}" r="${r1(r*.16)}" fill="#fff"/><circle cx="${r1(x+r*.3)}" cy="${r1(y-r*1.2)}" r="${r1(r*.12)}" fill="#fff"/><circle cx="${r1(x+r*.6)}" cy="${r1(y-r*.75)}" r="${r1(r*.1)}" fill="#fff"/><path d="M${r1(x-r*.6)} ${r1(y-r*1.1)}Q${r1(x-r*.2)} ${r1(y-r*1.45)} ${r1(x+r*.2)} ${r1(y-r*1.35)}" stroke="#fff" stroke-opacity=".55" stroke-width="1.5" fill="none"/>`;
  const c=w>=4?'#3fd8c8':'#e2483a';return shad(24,8,0,3)+(w>=4?'<ellipse cx="0" cy="-8" rx="26" ry="16" fill="#7ef3ff" opacity=".22" class="glow"/>':'')+m(-12,-2,9,shd(c,-.12))+m(11,0,8,c)+m(0,5,14,c)}},
 stump:{h:80,s:w=>shad(24,8,0,3)+`<path d="M-15 0V-18A15 7.5 0 0 1 15-18V0A15 7.5 0 0 1-15 0Z" fill="#8a5a33" stroke="#3a2214" stroke-width="1.6"/><path d="M-8 4V-14M0 6V-12M8 4V-14" stroke="#6a4024" stroke-width="2"/><ellipse cx="0" cy="-18" rx="15" ry="7.5" fill="#d6aa72" stroke="#3a2214" stroke-width="1.6"/><ellipse cx="0" cy="-18" rx="10" ry="5" fill="none" stroke="#a87a48"/><ellipse cx="0" cy="-18" rx="4.5" ry="2.2" fill="none" stroke="#a87a48"/><path d="M-15-17C-11-25-3-22 1-26 6-23 12-25 15-17" stroke="#6fbf55" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M14 2c6-8 14-10 20-8-6 2-12 6-14 12zM-14 2c-6-6-12-6-18-4 6 2 10 6 12 9z" fill="#4f9e44" stroke="#2e6a2a" stroke-width="1"/>`},
 coraltree:{h:120,s:w=>shad(20,7,0,2)+`<g class="sw2">${coralTree('#ff6f91')}</g>`},
 fan:{h:110,s:w=>{const c='#b46bff';let m='';for(let i=0;i<9;i++){const a=(-160+i*17.5)*Math.PI/180;m+=`<path d="M0-6L${r1(Math.cos(a)*30)} ${r1(-40+Math.sin(a)*36)}" stroke="${shd(c,-.35)}" stroke-width="1.4"/>`}
  for(let k=1;k<4;k++)m+=`<path d="M${-k*8} ${-18-k*6}Q0 ${-30-k*14} ${k*8} ${-18-k*6}" stroke="${shd(c,-.35)}" stroke-width="1.2" fill="none"/>`;
  return shad(20,7,0,2)+`<g class="sw2"><path d="M0-4C-34-16-38-70-2-80C34-74 34-18 0-4Z" fill="${c}" stroke="${shd(c,-.6)}" stroke-width="2"/><path d="M-4-12C-26-24-28-62-6-72" stroke="${shd(c,.35)}" stroke-width="3" fill="none" stroke-linecap="round"/>${m}<path d="M0 2V-8" stroke="#7a4aa0" stroke-width="4" stroke-linecap="round"/></g>`}},
 clam:{h:80,s:w=>shad(26,8,0,3)+`<path d="M-22-12Q-26-44 0-46Q26-44 22-12L16-18 10-12 4-18-2-12-8-18-14-12Z" fill="#f2b7d6" stroke="#8a3a6a" stroke-width="1.6" stroke-linejoin="round"/><path d="M0-14V-44M-10-14-14-40M10-14 14-40M-18-14-22-30M18-14 22-30" stroke="#d58ab4" stroke-width="1.5"/><ellipse cx="0" cy="-7" rx="21" ry="8" fill="#3fc4e4"/><ellipse cx="0" cy="-7" rx="14" ry="5" fill="#7ee6f6"/><circle cx="2" cy="-10" r="6" fill="#fff" stroke="#c9b8d8" stroke-width="1.2"/><circle cx="2" cy="-10" r="10" fill="#fff" opacity=".35" class="glow"/><circle cx="0" cy="-12" r="2" fill="#fff"/><path d="M-25 0Q-25-10-19-12L-13-6-7-12-1-6 5-12 11-6 17-12Q25-10 25 0Q0 10-25 0Z" fill="#e8a0c8" stroke="#8a3a6a" stroke-width="1.6" stroke-linejoin="round"/><path d="M-16 2-13-6M-4 4-1-6M8 4 11-6" stroke="#c27aa4" stroke-width="1.4"/>`},
 shellhut:{h:210,s:w=>shad(64,20,0,10)+`<path d="M-58 12C-68-30-42-92 6-106C36-112 62-86 58-40C56-10 42 10 22 20C-10 28-46 26-58 12Z" fill="#ffd9c6" stroke="#8a4a3a" stroke-width="2.4"/><path d="M-48 2C-52-40-28-82 8-94M-32 14C-38-30-18-68 14-76M-14 20C-18-20 0-50 26-54M8 20C6-6 20-28 38-30" stroke="#eaa58c" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M-52-20C-50-50-34-76-10-90" stroke="#fff3ea" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>${[[-44,-62],[-26,-86],[-2,-102],[24,-104],[44,-88]].map(([x,y])=>`<path d="M${x-5} ${y+3}L${x} ${y-9}L${x+5} ${y+3}Z" fill="#ffc7b0" stroke="#8a4a3a" stroke-width="1.4" stroke-linejoin="round"/>`).join('')}<path d="M32-100l18-26 4 24z" fill="#ffc7b0" stroke="#8a4a3a" stroke-width="1.8" stroke-linejoin="round"/><path d="M22 20C46 14 62-10 58-40C52-20 42-4 22 8Z" fill="#ff9fb5" stroke="#8a4a3a" stroke-width="1.8"/><path d="M-24 26V2A12 12 0 0 1 0 2V26Z" fill="#8a4a2a" stroke="#4a2414" stroke-width="2.4"/><path d="M-12 26V-8" stroke="#6a3418" stroke-width="1.5"/><circle cx="-5" cy="14" r="1.8" fill="#ffd36e"/>${[[-30,-42,8],[8,-62,7]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd877" stroke="#8a4a3a" stroke-width="2.6"/><circle cx="${x}" cy="${y}" r="${r}" fill="#fff6c8" opacity=".6" class="glow"/><path d="M${x} ${y-r}v${r*2}M${x-r} ${y}h${r*2}" stroke="#8a4a3a" stroke-width="1.6"/>`).join('')}<path d="M-46 22h14v8h-14zM6 24h14v8H6z" fill="#c26a3a" stroke="#4a2414" stroke-width="1.4"/>${flowerPt(-42,18,'#ff6f91',3)}${flowerPt(-36,16,'#ffd36e',3)}${flowerPt(12,20,'#fff',3)}${flowerPt(18,18,'#ff6f91',3)}<path d="M-4-80l5 2 3-5 1 6 5 2-5 2-1 5-3-5-5 1 3-4z" fill="#ff8a5c" stroke="#b5502a"/>`},
 bigcoral:{h:210,s:w=>shad(60,20,0,8)+`<g transform="translate(-22 4) scale(1.7)" class="sw2">${coralTree('#ff9a3c')}</g><g transform="translate(30 6) scale(1.25)" class="sw2">${coralTree('#c86bff')}</g><path d="M-40 18C-50 6-42-12-24-12-6-14 4 2-2 16-12 26-32 26-40 18Z" fill="#ff7fa6" stroke="#8a2a4a" stroke-width="2"/><path d="M-38 10C-32 4-26 14-20 6S-8 10-4 4M-36 16C-28 12-22 20-14 14" stroke="#c84a74" stroke-width="2" fill="none"/>${flowerPt(30,20,'#ffd36e',3)}`},
 thatch:{h:200,s:w=>{const hx=46,H=32;return shad(64,22,0,10)+walls(hx,H,'#d6a466','plank')+door(hx)+win(FR,hx,.35,.65,12,24)+roof(hx,H,54,12,'#e4b65c','straw')+barrel(46,12,.9)+`<path d="M-40 6l-6 14M-36 8l2 14" stroke="#7a4a1a" stroke-width="2"/><path d="M${FL(hx,.3,H)[0]} ${FL(hx,.3,H)[1]+12}v10" stroke="#3a2214" stroke-width="1.4"/><path d="M${FL(hx,.3,H)[0]-4} ${FL(hx,.3,H)[1]+22}h8l-1 6h-6z" fill="#ffd36e" stroke="#3a2214" class="glow"/><g transform="translate(-58 18)">${crate(0,0,.8)}</g>`}},
 stall:{h:170,s:w=>{const hx=40,c2=w===3?'#3d8bea':'#ef5a4c',goods=w===3?['#9fc3dc','#7fb0d4','#c4d8e8']:['#ff8a5c','#ffd36e','#8fd06a'];let g='';for(let i=0;i<7;i++){const u=.15+i*.11;const p=FL(hx,u,17),q=FR(hx,u,17);g+=`<ellipse cx="${p[0]}" cy="${p[1]-2}" rx="5" ry="3" fill="${goods[i%3]}" stroke="#3a2214" stroke-width="1"/><ellipse cx="${q[0]}" cy="${q[1]-2}" rx="5" ry="3" fill="${goods[(i+1)%3]}" stroke="#3a2214" stroke-width="1"/>`}
  const post=(x,y)=>`<path d="M${x} ${y}V${y-58}" stroke="#6e4426" stroke-width="4"/>`;
  return shad(56,18,0,8)+post(-40,0)+post(0,-20)+walls(hx,16,'#b07a45','plank')+`<path d="${dia(0,-16,hx,hx/2)}" fill="#d6a466" stroke="#5a3a1a" stroke-width="1.6"/>`+g+post(40,0)+post(0,20)+`<g transform="translate(0 -46)">${roof(hx,0,26,10,'#ffffff','stripe',c2)}</g>`+barrel(52,10,.8)+crate(-50,14,.75)}},
 cabin:{h:200,s:w=>{const hx=44,H=34;return shad(62,20,0,10)+walls(hx,H,'#9a6a3e','log')+door(hx,'#6a3a1e')+win(FR,hx,.35,.65,12,25)+roof(hx,H,46,10,'#5d8a3c','moss')+chimney(26,-H-22,'#8a8a8a')+`<g transform="translate(-54 16)">${ZD.stump.s(2)}</g>`+barrel(50,14,.8)}},
 cottage:{h:210,s:w=>{const hx=44,H=36;return shad(62,20,0,10)+walls(hx,H,'#d9d0bd','stone')+door(hx,'#3a6aa8')+win(FR,hx,.3,.7,13,27)+`<path d="${quad(FR,hx,.28,.72,11,13)}" fill="#8a5a2a"/>${flowerPt(FR(hx,.38,12)[0],FR(hx,.38,12)[1],'#ff6f91',2.4)}${flowerPt(FR(hx,.62,12)[0],FR(hx,.62,12)[1],'#ffd36e',2.4)}`+roof(hx,H,48,10,'#4f6f99','shingle')+chimney(-24,-H-20,'#b9b0a0')+barrel(52,12,.85)+barrel(60,20,.75)+`<path d="M-56 24V-10" stroke="#3a2a1a" stroke-width="3"/><path d="M-64-14h16v10h-16z" fill="#c08a50" stroke="#3a2214" stroke-width="1.5"/><path d="M-60-9h8" stroke="#3a2214" stroke-width="1.5"/>`}},
 barrels:{h:70,s:w=>barrel(-8,-2)+barrel(9,2)+barrel(-1,8,.9)},
 crates:{h:80,s:w=>shad(22,8,0,3)+crate(-6,-2)+crate(10,6,.85)+crate(-4,-20,.75)},
 lamp:{h:120,s:w=>`<ellipse cx="0" cy="0" rx="26" ry="10" fill="#ffd877" opacity=".25" class="glow"/>`+shad(8,3)+`<path d="M-5 0h10l-2-6h-6zM0-6V-70" stroke="#2b2f3a" stroke-width="3.5" fill="#2b2f3a"/><path d="M0-70h10" stroke="#2b2f3a" stroke-width="3"/><path d="M10-70v4" stroke="#2b2f3a" stroke-width="1.5"/><path d="M5-66h10l-2 12h-6z" fill="#ffd877" stroke="#2b2f3a" stroke-width="1.6"/><circle cx="10" cy="-60" r="10" fill="#fff3a8" opacity=".35" class="glow"/><path d="M4-66l6-5 6 5z" fill="#2b2f3a"/>`},
 crystals:{h:110,s:w=>`<ellipse cx="0" cy="-4" rx="30" ry="12" fill="#7ef3ff" opacity=".22" class="glow"/>`+shad(22,7,0,3)+crys(-12,22,6,-18,'#5fe0ff')+crys(12,26,7,14,'#9a8cff')+crys(0,40,9,0,'#7ef3ff')+crys(-4,14,5,-30,'#b6fffb')+crys(8,12,5,32,'#5fe0ff')},
 bigcrystal:{h:220,s:w=>`<ellipse cx="0" cy="0" rx="70" ry="26" fill="#7ef3ff" opacity=".2" class="glow"/>`+shad(54,18,0,6)+crys(-34,40,10,-22,'#9a8cff')+crys(34,46,11,18,'#5fe0ff')+crys(0,96,18,0,'#7ef3ff')+crys(-16,56,12,-8,'#b6fffb')+crys(18,30,9,30,'#9a8cff')+`<g class="bobi">${crys(-48,14,5,-10,'#b6fffb').replace('rotate','translate(0 -90) rotate')}${crys(50,12,5,12,'#7ef3ff').replace('rotate','translate(0 -110) rotate')}</g>`},
 pillar:{h:130,s:w=>shad(20,7,0,3)+walls(11,58,'#7d8fb0','stone')+`<path d="M-11-58L-6-64L0-58L4-66L11-58L0-52Z" fill="#9aaacb" stroke="#2c3952" stroke-width="1.5" stroke-linejoin="round"/><path d="M-6-20l3-10 4 6" stroke="#2c3952" stroke-width="1.4" fill="none"/><path d="M${FR(11,.5,30)}l0 10m-3-5h6" stroke="#7ef3ff" stroke-width="2.4" class="glow"/><path d="M-18 4l5-6 6 4-3 5zM14 6l5-4 4 4-4 4z" fill="#7d8fb0" stroke="#2c3952" stroke-width="1.2"/><path d="M-11-40C-16-30-14-18-11-10" stroke="#2fa08e" stroke-width="3" fill="none" stroke-linecap="round"/>`},
 ruin:{h:200,s:w=>{const col=(x,y)=>`<g transform="translate(${x} ${y})">${walls(12,80,'#7d8fb0','stone')}</g>`;return shad(60,18,0,8)+`<ellipse cx="0" cy="-40" rx="26" ry="38" fill="#7ef3ff" opacity=".14" class="glow"/>`+col(-40,0)+col(40,0)+`<path d="M-56-80L-46-86H56L46-80Z" fill="#9aaacb" stroke="#2c3952" stroke-width="1.6"/><path d="M-56-80H46V-68H-56Z" fill="#6f81a3" stroke="#2c3952" stroke-width="1.6"/><path d="M46-80L56-86V-74L46-68Z" fill="#53648a" stroke="#2c3952" stroke-width="1.6"/>${[-40,-20,0,20].map(x=>`<path d="M${x} -76h6m-3-3v6" stroke="#7ef3ff" stroke-width="2" class="glow"/>`).join('')}<path d="M-30 14l8-8 10 5-4 8zM16 16l10-4 6 7-8 4z" fill="#7d8fb0" stroke="#2c3952" stroke-width="1.4"/><path d="M-50-60C-56-40-52-20-48-6M48-64C54-44 50-24 46-8" stroke="#2fa08e" stroke-width="4" fill="none" stroke-linecap="round"/><g transform="translate(-6 22) scale(.6)">${ZD.mush.s(4)}</g>`}},
 spire:{h:140,s:w=>`<ellipse cx="0" cy="0" rx="20" ry="8" fill="#ff7a2e" opacity=".18" class="glow"/>`+shad(20,7,0,3)+`<path d="M-16 4L-12-30-4-60 2-96 8-56 14-34 18 2Z" fill="#3a2f4a" stroke="#0f0b16" stroke-width="2" stroke-linejoin="round"/><path d="M2-96-4-60-12-30-16 4 0 6Z" fill="#54446a"/><path d="M-6-52-2-40-8-24M8-40 4-26 10-12" stroke="#ff7a2e" stroke-width="2" fill="none" class="glow"/><path d="M-22 6-18-8-12 4ZM16 6 22-10 26 4Z" fill="#3a2f4a" stroke="#0f0b16" stroke-width="1.5"/>`},
 lava:{h:100,s:w=>shad(26,8,0,3)+`<path d="M-26 4L-12-22H12L26 4Z" fill="#3a2f4a" stroke="#0f0b16" stroke-width="2"/><path d="M-26 4L-12-22H0L-4 6Z" fill="#54446a"/><ellipse cx="0" cy="-22" rx="12" ry="4" fill="#ff7a2e" class="glow"/><path d="M-6-22C-8-14-4-8-10 2M5-22C8-12 4-6 10 3" stroke="#ff9a3c" stroke-width="3" fill="none" stroke-linecap="round" class="glow"/>${[0,1,2].map(i=>`<circle class="vb" style="animation-delay:${i*700}ms" cx="${i*3-3}" cy="-26" r="${4-i}" fill="#9a8aa5" opacity=".7"/>`).join('')}`},
 ribs:{h:90,s:w=>shad(28,8,0,3)+`<path d="M-28 2C-14 6 14 6 28 0" stroke="#d9d2bf" stroke-width="5" stroke-linecap="round" fill="none"/>${[-20,-8,4,16].map((x,i)=>`<path d="M${x} 3C${x-10} -16 ${x-4} ${-32+i*3} ${x+8} ${-36+i*4}" stroke="#e8e2d0" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M${x} 3C${x-10} -16 ${x-4} ${-32+i*3} ${x+8} ${-36+i*4}" stroke="#a8a090" stroke-width="1.2" fill="none" transform="translate(1.5 1)"/>`).join('')}`},
 gate:{h:210,s:w=>shad(60,18,0,8)+`<ellipse cx="0" cy="-54" rx="30" ry="46" fill="#5b3cc4" opacity=".85"/><g class="spin" style="transform-origin:0 -54px"><ellipse cx="0" cy="-54" rx="24" ry="38" fill="none" stroke="#b98cff" stroke-width="3" stroke-dasharray="14 8"/><ellipse cx="0" cy="-54" rx="14" ry="24" fill="none" stroke="#e7d6ff" stroke-width="2" stroke-dasharray="8 6"/></g><ellipse cx="0" cy="-54" rx="34" ry="50" fill="#b98cff" opacity=".2" class="glow"/><path d="M-50 10L-46-70C-40-110 40-110 46-70L50 10H34L30-66C26-92-26-92-30-66L-34 10Z" fill="#3a2f4a" stroke="#0f0b16" stroke-width="2.4" stroke-linejoin="round"/><path d="M-46-70C-40-110 40-110 46-70" stroke="#54446a" stroke-width="5" fill="none"/>${[[-40,-40],[40,-40],[-38,-6],[38,-6],[0,-98]].map(([x,y])=>`<path d="M${x-3} ${y}h6m-3-4v8" stroke="#ff7a2e" stroke-width="2" class="glow"/>`).join('')}`},
 bones:{h:180,s:w=>shad(66,18,0,8)+`<path d="M-62 10C-30-6 30-6 64 8" stroke="#d9d2bf" stroke-width="8" stroke-linecap="round" fill="none"/>${[-46,-26,-6,14,34].map((x,i)=>`<path d="M${x} 4C${x-18} -40 ${x-6} ${-74+i*6} ${x+16} ${-82+i*9}" stroke="#a8a090" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M${x} 4C${x-18} -40 ${x-6} ${-74+i*6} ${x+16} ${-82+i*9}" stroke="#ece6d6" stroke-width="6" stroke-linecap="round" fill="none"/>`).join('')}<path d="M52 6C60-14 84-14 88 2 86 14 64 16 52 6Z" fill="#e8e2d0" stroke="#8a8270" stroke-width="2"/><circle cx="72" cy="-2" r="4" fill="#231d2b"/>`}
};
const ZWALL=[['palm','bush','rock','bush'],['coraltree','fan','clam','bush'],['tree','bush','mush','stump'],['barrels','crates','lamp','rock'],['crystals','pillar','mush','rock'],['spire','lava','ribs','rock']];
const ZLAND=[['thatch','stall'],['shellhut','bigcoral'],['cabin','bigtree'],['cottage','stall'],['ruin','bigcrystal'],['gate','bones']];
const ZSMALL=[['star','shell','star'],['anem','shell','star'],['shell','star'],['shell','crate'],['crystal','shell'],['bone','bone']];
/* textured ground: cells Map "x,y" -> 'g' ground | 'gr' grass | 'pa' path | 'wa' water */
function groundSvg(w,cells,isoF,CH=60){const B=BIO[w],K=(x,y)=>cells.get(x+','+y),pick=(a,x,y,s)=>a[Math.floor(hsh(x,y,s)*a.length)],deep=w>=3;
  let cl='',base='',wat='',lip='',grs='',pth='',tf='';
  const T=[...cells.keys()].map(k=>k.split(',').map(Number)).sort((p,q)=>(p[0]+p[1])-(q[0]+q[1]));
  T.forEach(([x,y])=>{const k=K(x,y),[px,py]=isoF(x,y);
    if(!K(x+1,y)||!K(x,y+1)){const sides=[];if(!K(x,y+1))sides.push([[px-32,py],[px,py+16],B.cl[1],-1]);if(!K(x+1,y))sides.push([[px,py+16],[px+32,py],B.cl[2],1]);
      sides.forEach(([a,b,c,dir])=>{cl+=`<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}V${b[1]+CH}L${a[0]} ${a[1]+CH}Z" fill="${c}"/>`;
        [18,40].forEach((d,i)=>{if(d<CH-4){const m1=r1((a[0]+b[0])/2),m2=r1((a[1]+b[1])/2+d+(hsh(x,y,i+3)-.5)*8);cl+=`<path d="M${a[0]} ${r1(a[1]+d+hsh(x,y,i)*6)}Q${m1} ${m2} ${b[0]} ${r1(b[1]+d+hsh(x+1,y,i)*6)}" stroke="${shd(c,-.28)}" stroke-width="1.4" fill="none"/>`}});
        for(let i=0;i<3;i++){const t=.2+hsh(x,y,i+5)*.6,sx=a[0]+(b[0]-a[0])*t,sy=a[1]+(b[1]-a[1])*t+10+hsh(y,x,i)*(CH-20);cl+=`<ellipse cx="${r1(sx)}" cy="${r1(sy)}" rx="${r1(4+hsh(x,y,i+9)*4)}" ry="3" fill="${shd(c,i?.12:-.2)}" stroke="${shd(c,-.4)}" stroke-width=".8"/>`}
        cl+=`<path d="M${a[0]} ${a[1]+3}L${b[0]} ${b[1]+3}" stroke="${shd(c,.25)}" stroke-width="2"/>`;
        if(k==='gr')for(let i=0;i<4;i++){const t=(i+.5)/4,dx=a[0]+(b[0]-a[0])*t,dy=a[1]+(b[1]-a[1])*t,L=4+hsh(x,y,i+20)*9;cl+=`<path d="M${r1(dx-4)} ${r1(dy-1)}q4 ${r1(L*2)} 8 0z" fill="${B.gr[2]}"/>`}});
      if(!deep||B.glow)cl+='';}
    if(k==='wa'){wat+=`<path d="${dia(px,py,32.5,16.5)}" fill="${shd(B.pool,-.42)}"/><path d="${dia(px,py+3,29,14.5)}" fill="${B.pool}"/>`;
      if(!K(x-1,y)||K(x-1,y)!=='wa')wat+=`<path d="M${px-32} ${py}L${px} ${py-16}L${px} ${py-10}L${px-28} ${py+4}Z" fill="${shd(B.cl[1],-.1)}"/>`;
      if(!K(x,y-1)||K(x,y-1)!=='wa')wat+=`<path d="M${px} ${py-16}L${px+32} ${py}L${px+28} ${py+4}L${px} ${py-10}Z" fill="${shd(B.cl[2],-.05)}"/>`;
      if(B.lava)wat+=`<path d="${dia(px,py+3,22,11)}" fill="#ffb35c" class="glow"/><path d="M${px-14} ${py+2}l8 3 6-4 9 4" stroke="#7a2a10" stroke-width="2" fill="none"/>`;
      else{wat+=`<path class="shim" style="animation-delay:${-hsh(x,y,2)*1.6}s" d="M${px-12} ${py+2}q4-2 8 0t8 0M${px+2} ${py+9}q4-2 8 0" stroke="#fff" stroke-opacity=".75" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
        if(B.lily&&hsh(x,y,4)<.75){const lx=px+(hsh(x,y,5)-.5)*26,ly=py+3+(hsh(x,y,6)-.5)*10;wat+=`<path d="M${r1(lx)} ${r1(ly)}l7-1.5A8 4.5 0 1 1 ${r1(lx+7)} ${r1(ly+2)}Z" fill="#6cc24a" stroke="#2e7a2a" stroke-width="1"/><path d="M${r1(lx-4)} ${r1(ly-1)}h5" stroke="#9be07a" stroke-width="1"/>`+(hsh(x,y,7)<.45?flowerPt(r1(lx-2),r1(ly-3),w===2?'#c8a0ff':'#ff8fc0',2.4):'')}}
      return}
    base+=`<path d="${dia(px,py,32.6,16.6)}" fill="${pick(B.g,x,y,1)}"/>`;
    if(B.cobble&&k!=='pa'){[[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]].forEach(([i,j],n)=>{const cx=px+(i-j)*16+(hsh(x,y,n)-.5)*3,cy=py+(i+j)*8+(hsh(y,x,n)-.5)*2,c=pick(B.g,x*2+i,y*2+j,7);base+=`<ellipse cx="${r1(cx)}" cy="${r1(cy+1.4)}" rx="12.5" ry="6.2" fill="${shd(c,-.35)}"/><ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="12" ry="5.8" fill="${c}"/><path d="M${r1(cx-8)} ${r1(cy-1)}q5-4 11-3" stroke="${shd(c,.3)}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`})}
    else for(let i=0;i<3;i++)base+=`<ellipse cx="${r1(px+(hsh(x,y,i+30)-.5)*40)}" cy="${r1(py+(hsh(x,y,i+40)-.5)*16)}" rx="${r1(1+hsh(x,y,i+50)*1.6)}" ry="1" fill="${B.speck}" opacity=".7"/>`;
    if(k==='gr'){const c=pick(B.gr,x,y,2),nb=[[x+1,y,[px+32,py],[px,py+16],1],[x,y+1,[px,py+16],[px-32,py],1],[x-1,y,[px,py-16],[px-32,py],0],[x,y-1,[px,py-16],[px+32,py],0]];
      grs+=`<path d="${dia(px,py,32.6,16.6)}" fill="${c}"/>`;
      nb.forEach(([nx,ny,a,b,front])=>{const nk=K(nx,ny);if(!nk||nk==='gr')return;[.17,.5,.83].forEach(t=>{const sx=r1(a[0]+(b[0]-a[0])*t),sy=r1(a[1]+(b[1]-a[1])*t);if(front)lip+=`<ellipse cx="${sx}" cy="${r1(sy+3.4)}" rx="7.5" ry="5" fill="${shd(B.gr[2],-.4)}"/>`;grs+=`<ellipse cx="${sx}" cy="${sy}" rx="7.5" ry="5" fill="${c}"/>`})});
      for(let i=0;i<3;i++){const tx=r1(px+(hsh(x,y,i+60)-.5)*36),ty=r1(py+(hsh(x,y,i+70)-.5)*14);tf+=`<path d="M${tx} ${ty}l-3-6M${tx} ${ty}l0-7M${tx} ${ty}l3-6" stroke="${hsh(x,y,i+80)<.5?shd(c,-.28):shd(c,.25)}" stroke-width="1.6" stroke-linecap="round"/>`}
      if(hsh(x,y,90)<.22)tf+=flowerPt(r1(px+(hsh(x,y,91)-.5)*30),r1(py+(hsh(x,y,92)-.5)*10),pick(B.fl,x,y,93),2.3)}
    if(k==='pa'){const C=B.pa;
      if(B.plank){pth+=`<path d="${dia(px,py,32.6,16.6)}" fill="${shd(C[0],-.4)}"/>`;for(let i=0;i<4;i++){const t0=i/4,t1=(i+1)/4,P=(t,u)=>[r1(px-32*t+32*u),r1(py-16+16*t+16*u)];
          const c=pick(C,x*4+i,y,3);pth+=`<path d="M${P(t0,0)}L${P(t0,1)}L${P(t1-.03,1)}L${P(t1-.03,0)}Z" fill="${c}"/><path d="M${P(t0+.05,0)}L${P(t0+.05,1)}" stroke="${shd(c,.25)}" stroke-width="1"/><circle cx="${P(t0+.12,.12)[0]}" cy="${P(t0+.12,.12)[1]}" r=".9" fill="#3a2414"/><circle cx="${P(t0+.12,.88)[0]}" cy="${P(t0+.12,.88)[1]}" r=".9" fill="#3a2414"/>`}}
      else{const big=hsh(x,y,12)<.3,sl=big?[[0,0,29,14.5]]:[[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]].map(([i,j])=>[(i-j)*16,(i+j)*8,13.5,6.8]);
        sl.forEach(([dx,dy,hx,hy],n)=>{const c=pick(C,x*3+n,y*5+n,4),cx=r1(px+dx+(hsh(x,y,n+13)-.5)*2),cy=r1(py+dy+(hsh(x,y,n+17)-.5)*1.5);pth+=`<path d="${dia(cx,cy+2,hx,hy)}" fill="${shd(c,-.38)}"/><path d="${dia(cx,cy,hx,hy)}" fill="${c}"/><path d="M${r1(cx-hx)} ${cy}L${cx} ${r1(cy-hy)}L${r1(cx+hx)} ${cy}" stroke="${shd(c,.4)}" stroke-width="1.2" fill="none" stroke-linejoin="round"/>`+(hsh(x,y,n+21)<.25?`<path d="M${r1(cx-4)} ${r1(cy-1)}l3 2 4-1" stroke="${shd(c,-.3)}" stroke-width="1" fill="none"/>`:'')})
        if(B.lava&&hsh(x,y,25)<.5)pth+=`<path d="M${px-10} ${py-3}l6 4 5-3 8 5" stroke="#ff7a2e" stroke-width="1.6" fill="none" class="glow"/>`;
        if(B.glow&&!B.lava&&hsh(x,y,26)<.35)pth+=`<path d="M${px-4} ${py}h8M${px} ${py-3}v6" stroke="#7ef3ff" stroke-width="1.6" class="glow"/>`}}
  });
  return cl+base+wat+lip+grs+pth+tf}

const ZFLOOR=[['#f3dc9c','#ead08a'],['#ffd9dd','#f8cbd1'],['#9fd9a8','#92cf9c'],['#9fc3dc','#93b8d3'],['#4d6488','#455b7d'],['#3a3149','#332b40']];
let G=null;
function genZone(w){let a=331+w*977;const rnd=()=>(a=a*16807%2147483647)/2147483647,wall=new Map(),water=new Set(),small=[],start=[1,GH-2],big=new Set();
  const key=(x,y)=>x+','+y,free=(x,y)=>x>=0&&y>=0&&x<GW&&y<GH&&!wall.has(key(x,y))&&!water.has(key(x,y));
  const reach=()=>{const seen=new Set([key(...start)]),st=[start];while(st.length){const[x,y]=st.pop();[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy])=>{const k=key(x+dx,y+dy);if(free(x+dx,y+dy)&&!seen.has(k)){seen.add(k);st.push([x+dx,y+dy])}})}return seen};
  const nfree=()=>{let n=0;for(let x=0;x<GW;x++)for(let y=0;y<GH;y++)if(free(x,y))n++;return n};
  const bw=()=>rnd()<.35?ZWALL[w][Math.floor(rnd()*4)]:'_';for(let x=0;x<GW;x++){wall.set(key(x,0),bw());wall.set(key(x,GH-1),bw())}for(let y=0;y<GH;y++){wall.set(key(0,y),bw());wall.set(key(GW-1,y),bw())}
  const far=(x,y)=>Math.abs(x-start[0])+Math.abs(y-start[1])>=4;
  let li=0;for(let t=0;t<120&&li<8;t++){const x=2+Math.floor(rnd()*(GW-5)),y=2+Math.floor(rnd()*(GH-5)),cs=[[x,y],[x+1,y],[x,y+1],[x+1,y+1]];
    if(x>GW-8&&y<6)continue;if(!cs.every(([u,v])=>free(u,v)&&far(u,v)))continue;
    if([...big].some(k=>{const[bx,by]=k.split(',').map(Number);return Math.abs(bx-x)<4&&Math.abs(by-y)<4}))continue;
    cs.forEach(([u,v],i)=>wall.set(key(u,v),i?'_':ZLAND[w][li%2]));
    if(reach().size<nfree()){cs.forEach(([u,v])=>wall.delete(key(u,v)));continue}big.add(key(x,y));li++}
  for(let p=0;p<6;p++){let x=3+Math.floor(rnd()*(GW-6)),y=2+Math.floor(rnd()*(GH-4));const n=4+Math.floor(rnd()*5);
    for(let i=0;i<n;i++){if(free(x,y)&&far(x,y)&&!(x>GW-7&&y<5)){const k=key(x,y);water.add(k);if(reach().size<nfree())water.delete(k)}const d=[[1,0],[-1,0],[0,1],[0,-1]][Math.floor(rnd()*4)];x=Math.max(2,Math.min(GW-3,x+d[0]));y=Math.max(2,Math.min(GH-3,y+d[1]))}}
  for(let t=0;t<75;t++){const x=1+Math.floor(rnd()*(GW-2)),y=1+Math.floor(rnd()*(GH-2)),k=key(x,y);if(!far(x,y)||!free(x,y))continue;wall.set(k,ZWALL[w][Math.floor(rnd()*4)]);if(reach().size<nfree())wall.delete(k)}
  const vn=(x,y)=>{const S=4.5,gx=x/S,gy=y/S,ix=Math.floor(gx),iy=Math.floor(gy),sm=t=>t*t*(3-2*t),u=sm(gx-ix),v=sm(gy-iy),h=(i,j)=>hsh(i,j,w+50);return(h(ix,iy)*(1-u)+h(ix+1,iy)*u)*(1-v)+(h(ix,iy+1)*(1-u)+h(ix+1,iy+1)*u)*v};
  const grass=new Set();for(let x=0;x<GW;x++)for(let y=0;y<GH;y++)if(!water.has(key(x,y))&&vn(x,y)>1-BIO[w].grass)grass.add(key(x,y));
  const path=new Set(),route=(tx,ty)=>{const prev=new Map([[key(...start),null]]),q=[start];let best=start,bd=1e9;while(q.length){const[x,y]=q.shift(),d=Math.abs(x-tx)+Math.abs(y-ty);if(d<bd){bd=d;best=[x,y]}
      for(const[dx,dy]of(x+y)%2?[[1,0],[0,-1],[-1,0],[0,1]]:[[0,-1],[1,0],[0,1],[-1,0]]){const nx=x+dx,ny=y+dy,k=key(nx,ny);if(free(nx,ny)&&!prev.has(k)){prev.set(k,[x,y]);q.push([nx,ny])}}}
    let c=best;while(c){path.add(key(...c));c=prev.get(key(...c))}};
  route(GW-3,2);[...big].forEach(k=>{const[x,y]=k.split(',').map(Number);route(x,y+2)});
  for(let t=0;t<80;t++){const x=1+Math.floor(rnd()*(GW-2)),y=1+Math.floor(rnd()*(GH-2));if(free(x,y)&&!path.has(key(x,y)))small.push([x,y,ZSMALL[w][Math.floor(rnd()*ZSMALL[w].length)],rnd()])}
  return{wall,water,small,start,free,rnd,key,big,grass,path}}
function emptyCell(Z,ok){for(let t=0;t<400;t++){const x=1+Math.floor(Math.random()*(GW-2)),y=1+Math.floor(Math.random()*(GH-2));if(Z.free(x,y)&&ok(x,y))return[x,y]}return null}
function gOcc(x,y,skip){return(G.p.x===x&&G.p.y===y)||G.ents.some(e=>e!==skip&&e.alive!==false&&e.x===x&&e.y===y)}
function startZone(w){if(G)clearInterval(G.tick);const Z=genZone(w);G={w,Z,p:{x:Z.start[0],y:Z.start[1],f:1},trail:{x:Z.start[0],y:Z.start[1]},ents:[],b:null,dlg:null};
  const far=(x,y)=>Math.abs(x-Z.start[0])+Math.abs(y-Z.start[1])>4;
  const put=(o,ok=far)=>{const c=emptyCell(Z,(x,y)=>ok(x,y)&&!gOcc(x,y));if(c){o.x=c[0];o.y=c[1];G.ents.push(o)}};
  put({t:'npc'},(x,y)=>Math.abs(x-Z.start[0])+Math.abs(y-Z.start[1])<=4&&Math.abs(x-Z.start[0])+Math.abs(y-Z.start[1])>=2);
  put({t:'exit'},(x,y)=>x===1&&y===GH-2?false:Math.abs(x-Z.start[0])+Math.abs(y-Z.start[1])===1);
  put({t:'guard'},(x,y)=>x>GW-6&&y<6);
  for(let i=0;i<5;i++)put({t:'chest',i});
  for(let k=0;k<4;k++)put({t:'folk',k});if(traderHere())put({t:'trader'});G.fresh=true;
  for(let i=0;i<15;i++)put({t:'cr',k:i%3,lvl:1+w*2+Math.floor(Math.random()*3),alive:true,id:i});
  G.tick=setInterval(gTick,1200)}
function gTick(){if(!G||G.b||G.dlg||location.hash!=='#game'||!$('gworld'))return;G.ents.forEach(c=>{if(c.t!=='cr')return;if(!c.alive){if(Date.now()>c.back){const p=emptyCell(G.Z,(x,y)=>Math.abs(x-G.p.x)+Math.abs(y-G.p.y)>4&&!gOcc(x,y));if(p){c.x=p[0];c.y=p[1];c.alive=true;c.lvl=1+G.w*2+Math.floor(Math.random()*3)}}return}
  if(Math.random()<.45)return;const d=[[1,0],[-1,0],[0,1],[0,-1]][Math.floor(Math.random()*4)],nx=c.x+d[0],ny=c.y+d[1];if(!G.Z.free(nx,ny)||gOcc(nx,ny,c)||(nx===G.trail.x&&ny===G.trail.y))return;if(d[0])c.f=d[0];c.x=nx;c.y=ny});drawEnts()}
const TW=64,THh=32,OX=GH*32+40,OY=70,WX=(GW+GH)*32+80,WY=OY+(GW+GH)*16+90,VWp=620,VHp=392;
const iso=(x,y)=>[OX+(x-y)*32,OY+(x+y)*16];
const boxCss=(cx,bot,w,h,z)=>`left:${(cx-w/2)/WX*100}%;top:${(bot-h)/WY*100}%;width:${w/WX*100}%;height:${h/WY*100}%;z-index:${z}`;
const SPR={pl:[74,76,-0],cr:[70,56],npc:[70,56],guard:[130,104],exit:[70,70],chest:[56,46],petf:[54,44],folk:[62,70],trader:[68,82]};
function eStyle(t,x,y){const[cx,cy]=iso(x,y),[w,h]=SPR[t]||SPR.cr;return boxCss(cx,cy+(t==='pl'?8:6),w,h,(x+y)*10+6)}
function camera(){const w=$('gworld');if(!w)return;const[cx,cy]=iso(G.p.x,G.p.y),tx=Math.max(0,Math.min(WX-VWp,cx-VWp/2)),ty=Math.max(0,Math.min(WY-VHp,cy-30-VHp/2));w.style.transform=`translate(${-tx/WX*100}%,${-ty/WY*100}%)`}
function drawEnts(){const m=$('gworld');if(!m)return;const mp=$('gmp');if(mp){mp.setAttribute('cx',G.p.x-G.p.y+GH);mp.setAttribute('cy',(G.p.x+G.p.y)/2+.5)}const pe=m.querySelector('.pl');pe.style.cssText=eStyle('pl',G.p.x,G.p.y);pe.querySelector('svg').style.transform=G.p.f<0?'scaleX(-1)':'';
  const pt=m.querySelector('.petf');if(pt){pt.style.cssText=eStyle('petf',G.trail.x,G.trail.y);const ps=pt.querySelector('.bobw>svg');if(ps)ps.style.transform=G.p.f>0?'scaleX(-1)':''}
  G.ents.forEach((e,i)=>{const el=m.querySelector(`[data-e="${i}"]`);if(!el)return;el.style.cssText=eStyle(e.t,e.x,e.y);el.hidden=e.alive===false;if(e.t==='cr'){const s=el.querySelector('.bobw>svg');if(s)s.style.transform=e.f>0?'scaleX(-1)':''}if(e.t==='chest')el.classList.toggle('open',S.chests[G.w+'-'+e.i]===today())});camera()}
const ZSEA=[['#7fd8f7','#3aa6e0'],['#86d6f2','#3c9bd6'],['#5fc3c9','#2a8a9a'],['#3a8fc9','#1d5a92'],['#1d4a78','#0b2240'],['#1a1530','#07050f']];
const ZCLIFF=[['#c99a5b','#a97a45'],['#d27a8c','#b45f72'],['#4f8f55','#3d7343'],['#7d8fa3','#64768a'],['#33445e','#26344a'],['#2a2333','#1e1826']];
function zoneSvg(){const w=G.w,Z=G.Z,B=BIO[w],deep=w>=3;
  let s=`<svg class="gbg" viewBox="0 0 ${WX} ${WY}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="zsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${B.sea[0]}"/><stop offset="1" stop-color="${B.sea[1]}"/></linearGradient><pattern id="zcau" width="140" height="70" patternUnits="userSpaceOnUse"><path d="M-10 18q18-10 35 0t35 0 35 0 35 0 35 0M-40 52q18-10 35 0t35 0 35 0 35 0 35 0" stroke="#fff" stroke-opacity="${deep?.07:.2}" stroke-width="2" fill="none"/></pattern></defs><rect width="${WX}" height="${WY}" fill="url(#zsea)"/><rect class="zcau" x="-140" y="-70" width="${WX+280}" height="${WY+140}" fill="url(#zcau)"/>`;
  const[ax,ay]=iso(0,0),[bx,by]=iso(GW-1,0),[cx2,cy2]=iso(GW-1,GH-1),[dx,dy]=iso(0,GH-1),ring=(e,f,o,c,cls='')=>`<path ${cls} d="M${ax} ${ay-16-e*.5}L${bx+32+e} ${by}L${cx2} ${cy2+16+f}L${dx-32-e} ${dy}Z" fill="${c}" opacity="${o}"/>`;
  s+=ring(90,130,deep?.25:.35,B.shal)+ring(50,96,deep?.35:.5,B.shal)+ring(16,72,deep?.1:.55,'#fff','class="zfoam"');
  let a=7+w;const rn=()=>(a=a*16807%2147483647)/2147483647;
  for(let i=0;i<26;i++){const x=rn()*WX,y=rn()*WY;s+=`<path class="zw" style="animation-delay:${-i*300}ms" d="M${x.toFixed(0)} ${y.toFixed(0)}q10-7 20 0t20 0" stroke="#fff" stroke-opacity="${deep?.12:.45}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`}
  [[70,90],[WX-110,110],[90,WY-150],[WX-140,WY-110],[WX/2+380,40]].forEach(([x,y],i)=>s+=`<g transform="translate(${x} ${y}) scale(${1.1+i%2*.4})"><ellipse rx="34" ry="12" cy="2" fill="#fff" opacity="${deep?.1:.4}" class="zfoam"/>${ZD.rock.s(w)}</g>`);
  const cells=new Map();for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const k=x+','+y;cells.set(k,Z.water.has(k)?'wa':Z.path.has(k)?'pa':Z.grass.has(k)?'gr':'g')}
  s+=groundSvg(w,cells,iso,64);
  Z.small.forEach(([x,y,d])=>{const[px,py]=iso(x,y);s+=`<g transform="translate(${px} ${py+4}) scale(.7)">${DECO[d]()}</g>`});
  if(B.glow)for(let i=0;i<14;i++)s+=`<circle class="glow" style="animation-delay:${-i*400}ms" cx="${r1(rn()*WX)}" cy="${r1(rn()*WY)}" r="${r1(2+rn()*3)}" fill="${B.lava?'#ffb35c':'#7ef3ff'}" opacity=".55"/>`;
  s+='</svg>';
  [...Z.wall.entries()].filter(([k,d])=>d!=='_').forEach(([k,d])=>{const[x,y]=k.split(',').map(Number),A=ZD[d];if(!A)return;
    if(Z.big.has(k)){const[px,py]=iso(x+.5,y+.5),W2=180,H2=A.h;s+=`<div class="ob big" style="${boxCss(px,py+30,W2,H2,(x+y+2)*10+5)}"><svg viewBox="${-W2/2} ${-H2+30} ${W2} ${H2}" aria-hidden="true">${A.s(w)}</svg></div>`}
    else{const[px,py]=iso(x,y),W2=100,H2=A.h;s+=`<div class="ob" style="${boxCss(px,py+14,W2,H2,(x+y)*10+5)}"><svg viewBox="${-W2/2} ${-H2+14} ${W2} ${H2}" aria-hidden="true">${A.s(w)}</svg></div>`}});
  return s}
const turtle=c=>{const id='st'+(++SPN),sh='M18 46C18 24 34 16 50 16S80 24 80 46Z';return`<svg viewBox="0 0 100 80" aria-hidden="true"><g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"><path d="M22 48Q8 52 6 64Q18 64 28 54Z" fill="#7cc874"/><path d="M74 48Q90 50 96 60Q84 64 70 54Z" fill="#7cc874"/><path d="M30 52Q26 66 20 72Q32 72 38 56Z" fill="#6cb864"/><path d="M66 52Q70 66 76 72Q64 72 58 56Z" fill="#6cb864"/><path d="M14 44q-8 0-10 4 6 2 12 0z" fill="#7cc874"/>
  <path d="M78 40C80 26 98 24 98 38C98 48 88 50 82 48Z" fill="#8fd08a"/></g><path d="M86 30q6-2 10 2" stroke="#b8e8b0" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <defs><clipPath id="${id}"><path d="${sh}"/></clipPath></defs><path d="M14 46Q50 58 84 46Q84 54 50 58Q16 54 14 46Z" fill="#e8d8a0" stroke="${INK}" stroke-width="2.4"/><path d="${sh}" fill="#5aa35a"/><g clip-path="url(#${id})"><ellipse cx="54" cy="50" rx="40" ry="12" fill="#3d7a3d"/><ellipse cx="40" cy="24" rx="22" ry="8" fill="#8fd08a" opacity=".6"/><g fill="#78c06e" stroke="#2e6a2e" stroke-width="1.8"><path d="M40 22h20l6 10-6 10H40l-6-10z"/><path d="M22 34l10-2 4 8-6 6H20z"/><path d="M78 34l-10-2-4 8 6 6h10z"/><path d="M36 18l4 4h20l4-4c-8-3-20-3-28 0z"/></g></g><path d="${sh}" fill="none" stroke="${INK}" stroke-width="2.5"/>
  ${eyeS(89,34,4.5,'#3a2a1a',1)}<path d="M86 42q5 3 10-1" stroke="${INK}" stroke-width="2" fill="none"/><ellipse cx="85" cy="39" rx="2.6" ry="1.6" fill="#ff8fa8" opacity=".6"/>
  <path d="M80 26C78 14 92 10 96 18L94 22C90 18 84 20 82 28Z" fill="${c}" stroke="${INK}" stroke-width="2"/><path d="M80 26q8-6 16-4" stroke="${shd(c,-.4)}" stroke-width="2" fill="none"/>
  <g class="exq"><circle cx="70" cy="6" r="8" fill="#f7c45c" stroke="${INK}" stroke-width="2"/><text x="70" y="10.5" text-anchor="middle" font-size="12" font-weight="900" fill="${INK}">!</text></g></svg>`};
const chestSvg=()=>`<svg viewBox="0 0 60 50" aria-hidden="true"><ellipse cx="30" cy="45" rx="24" ry="5" fill="#000" opacity=".25"/><path d="M8 22h44v20a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z" fill="#9a5a26" stroke="#2b1a10" stroke-width="2"/><path d="M8 30h44M8 37h44" stroke="#6e3c16" stroke-width="1.5"/><path d="M12 22v23M48 22v23" stroke="#e2b24a" stroke-width="4"/><path d="M12 22v23M48 22v23" stroke="#8a5a10" stroke-width="1" transform="translate(2 0)"/><g class="lid"><path d="M7 23C7 8 53 8 53 23z" fill="#b8702e" stroke="#2b1a10" stroke-width="2"/><path d="M12 22C12 12 16 10 18 9.5M48 22c0-10-4-12-6-12.5" stroke="#e2b24a" stroke-width="4" fill="none"/><path d="M14 16c8-6 24-7 34-2" stroke="#d89a5a" stroke-width="2" fill="none"/></g><rect x="25" y="20" width="10" height="11" rx="2" fill="#f7c45c" stroke="#2b1a10" stroke-width="1.6"/><circle cx="30" cy="25" r="1.6" fill="#2b1a10"/><path d="M30 26v3" stroke="#2b1a10" stroke-width="1.4"/><path class="glow" d="M50 6l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="#fff6b0"/></svg>`;
const exitSvg=()=>`<svg viewBox="0 0 70 70" aria-hidden="true"><ellipse cx="34" cy="62" rx="26" ry="6" fill="#000" opacity=".22"/><path d="M8 50c4 10 44 10 52 0l-4-6H12z" fill="#b5703a" stroke="#2b1a10" stroke-width="2"/><path d="M12 44h44" stroke="#e0a060" stroke-width="2"/><path d="M14 50c10 4 30 4 40 0" stroke="#7a4420" stroke-width="1.5" fill="none"/><path d="M40 44V12" stroke="#5a3418" stroke-width="3"/><path d="M41 14l20 8-20 8z" fill="#f4efe2" stroke="#8a7a5a" stroke-width="1.5"/><path d="M22 46V20" stroke="#5a3418" stroke-width="3.5"/><path d="M6 18h30l6 6-6 6H6z" fill="#d9a466" stroke="#2b1a10" stroke-width="2"/><text x="21" y="28" text-anchor="middle" font-size="9" font-weight="900" fill="#3a2214">MAP</text></svg>`;
const FOLK=[{n:'Ollie the Otter',tips:['Stuck on a word problem? Draw a quick picture of it first.','Estimate before you calculate, so you can tell if an answer is way off.','Check a subtraction by adding your answer back. You should get the number you started with.','Multiplying by 10 slides every digit one place to the left.','When fractions have the same bottom number, just add the top numbers.']},
 {n:'Pinch the Hermit Crab',tips:['A negative times a negative makes a positive. Two wrongs make a right, just this once!','Slope is rise over run: how far up, divided by how far across.','Whatever you do to one side of an equation, do to the other side too.','Area is length times width. Perimeter is the walk all the way around.','To find a percent of something, turn the percent into a decimal and multiply.']},
 {n:'Captain Gull',tips:['Read the question twice. The second time, circle the numbers and the question word.','A right angle is exactly 90 degrees, like the corner of a book.','When you divide by a fraction, flip it and multiply instead.','Order of operations: brackets, exponents, then multiply and divide, then add and subtract.','Big numbers? Break them into tens and ones, then add the pieces.']},
 {n:'Stella the Starfish',tips:['Practice a little every day. Your brain grows like coral!','The area of a triangle is half of base times height.','Even numbers end in 0, 2, 4, 6 or 8.','A derivative tells you how fast something is changing right now.','Mistakes are fine. Each wrong answer shows you what to practice next.']}];
const folkSvg=k=>k===2?`<svg viewBox="0 0 70 80" aria-hidden="true"><ellipse cx="35" cy="75" rx="16" ry="4" fill="#000" opacity=".22"/><path d="M28 64l-4 10h8M42 64l4 10h-8" stroke="#f2a03a" stroke-width="3" fill="none" stroke-linejoin="round"/><path d="M18 46C14 30 26 20 38 22C52 24 58 36 54 52C50 66 24 68 18 46Z" fill="#fff" stroke="#13213c" stroke-width="2.2"/><path d="M50 34C62 36 66 48 60 58C54 54 50 46 50 34Z" fill="#9aa8b8" stroke="#13213c" stroke-width="2"/><path d="M54 40l6 4M54 46l6 3" stroke="#6d7a8a" stroke-width="1.4"/><path d="M22 58c6 6 20 6 28 0" stroke="#d8dee6" stroke-width="4" fill="none"/><circle cx="34" cy="24" r="13" fill="#fff" stroke="#13213c" stroke-width="2.2"/><path d="M20 26L4 30L20 32Z" fill="#f7c45c" stroke="#13213c" stroke-width="1.8" stroke-linejoin="round"/><path d="M20 29l-8 1" stroke="#ef5a4c" stroke-width="1.6"/><circle cx="28" cy="21" r="4" fill="#fff" stroke="#13213c" stroke-width="1.6"/><circle cx="27" cy="21.5" r="2.2" fill="#13213c"/><circle cx="26" cy="20" r=".8" fill="#fff"/><path d="M20 12h28l-4-6H24z" fill="#1d3a6a" stroke="#13213c" stroke-width="1.8"/><path d="M18 13h32" stroke="#13213c" stroke-width="2.6"/><path d="M30 8h8" stroke="#f7c45c" stroke-width="2"/><path d="M30 40l4 6 4-6" stroke="#3d8bea" stroke-width="3" fill="none"/></svg>`
 :k===3?`<svg viewBox="0 0 70 80" aria-hidden="true"><ellipse cx="35" cy="74" rx="20" ry="5" fill="#000" opacity=".22"/><path d="M35 10L43 32 66 32 48 46 55 70 35 56 15 70 22 46 4 32 27 32Z" fill="#ff8a5c" stroke="#7a2a10" stroke-width="2.4" stroke-linejoin="round"/><path d="M35 16L40 32M35 16 30 32M58 34 44 40M12 34l14 6M50 64 40 50M20 64l10-14" stroke="#ffb38a" stroke-width="2" fill="none" stroke-linecap="round"/>${[[35,22],[52,36],[18,36],[46,58],[24,58],[35,40]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.6" fill="#ffe1c8"/>`).join('')}<circle cx="29" cy="40" r="4.5" fill="#fff" stroke="#13213c" stroke-width="1.6"/><circle cx="41" cy="40" r="4.5" fill="#fff" stroke="#13213c" stroke-width="1.6"/><circle cx="29.5" cy="40.5" r="2.4" fill="#13213c"/><circle cx="41.5" cy="40.5" r="2.4" fill="#13213c"/><circle cx="28.5" cy="39" r=".9" fill="#fff"/><circle cx="40.5" cy="39" r=".9" fill="#fff"/><path d="M31 47q4 3 8 0" stroke="#13213c" stroke-width="1.8" fill="none"/><path d="M27 30h16v-3a8 3 0 0 0-16 0z" fill="#fff" stroke="#13213c" stroke-width="1.4"/><path d="M26 30h18" stroke="#13213c" stroke-width="2"/><rect x="45" y="44" width="12" height="14" rx="1.5" fill="#fff6dc" stroke="#13213c" stroke-width="1.4" transform="rotate(12 51 51)"/><path d="M48 48h6M48 51h6M48 54h4" stroke="#3d8bea" stroke-width="1" transform="rotate(12 51 51)"/></svg>`
 :k===0?`<svg viewBox="0 0 70 80" aria-hidden="true"><ellipse cx="35" cy="74" rx="18" ry="5" fill="#000" opacity=".22"/><path d="M50 66c14 2 18-8 12-14" stroke="#7a4a26" stroke-width="7" stroke-linecap="round" fill="none"/><ellipse cx="35" cy="54" rx="17" ry="20" fill="#9a6034" stroke="#2b1a10" stroke-width="2"/><path d="M24 50c0-8 22-8 22 0v18H24z" fill="#3d8bea" stroke="#1d3a6a" stroke-width="1.6"/><path d="M28 56h14" stroke="#9fd0ff" stroke-width="1.6"/><ellipse cx="35" cy="56" rx="9" ry="11" fill="#e8c9a0" opacity=".0"/><circle cx="35" cy="26" r="16" fill="#9a6034" stroke="#2b1a10" stroke-width="2"/><circle cx="22" cy="14" r="5" fill="#9a6034" stroke="#2b1a10" stroke-width="2"/><circle cx="48" cy="14" r="5" fill="#9a6034" stroke="#2b1a10" stroke-width="2"/><ellipse cx="35" cy="32" rx="10" ry="7" fill="#e8c9a0"/><circle cx="29" cy="24" r="2.4" fill="#13213c"/><circle cx="41" cy="24" r="2.4" fill="#13213c"/><circle cx="29.8" cy="23.2" r=".8" fill="#fff"/><circle cx="41.8" cy="23.2" r=".8" fill="#fff"/><ellipse cx="35" cy="29" rx="3" ry="2" fill="#3a2214"/><path d="M32 33q3 2 6 0M26 30l-7-1M26 32l-7 2M44 30l7-1M44 32l7 2" stroke="#3a2214" stroke-width="1" fill="none"/><path d="M18 52c-6 4-6 10-2 12M52 52c6 4 6 10 2 12" stroke="#9a6034" stroke-width="6" stroke-linecap="round"/><path d="M54 62l8-4 2 6-8 2z" fill="#9fd0ff" stroke="#1d3a6a" stroke-width="1.2"/><path d="M22 10l13-6 13 6-13 2z" fill="#ef5a4c" stroke="#7a1a10" stroke-width="1.4"/></svg>`
 :`<svg viewBox="0 0 80 70" aria-hidden="true"><ellipse cx="40" cy="64" rx="22" ry="5" fill="#000" opacity=".22"/><path d="M28 50C22 26 40 10 56 16c14 6 14 26 6 36z" fill="#f2c9a0" stroke="#7a4a26" stroke-width="2"/><path d="M34 46c-2-14 8-24 18-22M42 50c0-10 6-16 14-16" stroke="#c98b5a" stroke-width="2.4" fill="none"/><path d="M56 16c4-6 10-8 12-4-2 4-6 6-10 6z" fill="#f2c9a0" stroke="#7a4a26" stroke-width="1.6"/><path d="M14 56l-4 8M20 58l-2 8M50 58l4 8M58 56l6 6" stroke="#c0392b" stroke-width="3" stroke-linecap="round"/><ellipse cx="30" cy="52" rx="16" ry="9" fill="#e0533f" stroke="#6a1a10" stroke-width="2"/><path d="M14 46c-8-4-10-12-4-16 4 6 8 8 12 8z" fill="#e0533f" stroke="#6a1a10" stroke-width="1.8"/><path d="M44 44c8-6 14-4 16 2-6 0-10 2-12 6z" fill="#e0533f" stroke="#6a1a10" stroke-width="1.8"/><path d="M24 44V34M34 44V34" stroke="#6a1a10" stroke-width="2"/><circle cx="24" cy="32" r="4" fill="#fff" stroke="#6a1a10" stroke-width="1.5"/><circle cx="34" cy="32" r="4" fill="#fff" stroke="#6a1a10" stroke-width="1.5"/><circle cx="25" cy="32" r="2" fill="#13213c"/><circle cx="35" cy="32" r="2" fill="#13213c"/><path d="M25 56q5 3 10 0" stroke="#6a1a10" stroke-width="1.6" fill="none"/><path d="M20 30c4-8 14-8 18 0z" fill="#3a6aa8" stroke="#13213c" stroke-width="1.4"/><path d="M18 30h22" stroke="#13213c" stroke-width="2"/></svg>`;
function folkTalk(e){const F=FOLK[e.k],t=F.tips[(e.n=(e.n||0)+1)%F.tips.length];G.dlg=`<div class="row" style="gap:12px;flex-wrap:nowrap"><div style="width:70px;flex:none">${folkSvg(e.k)}</div><p><b>${esc(F.n)}:</b> "${esc(t)}"</p></div><div class="row"><button class="btn" data-dlg="x">Thanks!</button></div>`;vGame()}
function gMini(){const Z=G.Z,B=BIO[G.w],m=(x,y)=>[r1(x-y+GH),r1((x+y)/2+.5)];let c='';
  Z.water.forEach(k=>{const[x,y]=k.split(',').map(Number),[px,py]=m(x,y);c+=`<path d="${dia(px,py,1,.5)}" fill="${B.pool}"/>`});
  Z.path.forEach(k=>{const[x,y]=k.split(',').map(Number),[px,py]=m(x,y);c+=`<path d="${dia(px,py,1,.5)}" fill="${B.pa[0]}"/>`});
  Z.big.forEach(k=>{const[x,y]=k.split(',').map(Number),[px,py]=m(x+.5,y+.5);c+=`<rect x="${px-1}" y="${py-1}" width="2" height="2" fill="#7a4a26"/>`});
  const gd=G.ents.find(e=>e.t==='guard'),[gx,gy]=gd?m(gd.x,gd.y):[0,-9];
  return`<div class="gmini" aria-hidden="true"><svg viewBox="-1 -1 ${GW+GH+2} ${(GW+GH)/2+3}"><path d="M${GH} 0L${GW+GH} ${GW/2}L${GW} ${(GW+GH)/2}L0 ${GH/2}Z" fill="${B.gr[1]}" stroke="#fff" stroke-width=".5"/>${c}<text x="${gx}" y="${gy+1}" font-size="3.2" text-anchor="middle" fill="#f7c45c" stroke="#13213c" stroke-width=".4">★</text>${(()=>{const t=G.ents.find(e=>e.t==='trader'&&e.alive!==false);if(!t)return'';const[tx,ty]=m(t.x,t.y);return`<circle cx="${tx}" cy="${ty}" r="1.4" fill="#b98cff" stroke="#fff" stroke-width=".4"/>`})()}<circle id="gmp" r="1.3" fill="#ef5a4c" stroke="#fff" stroke-width=".5"/></svg></div>`}
function gHud(){const P0=gp(),w=G.w,q=quest(w);return`<div class="ghud"><div class="hcard"><div class="hav">${dolphin(S.hat)}</div><div class="hinfo"><b>${esc(S.uname||S.name||'Explorer')}</b><small>Explorer Lv ${P0.lvl}</small><div class="hbar hp" title="Health"><i style="width:100%"></i><span>${pMax()} HP</span></div><div class="hbar xp" title="Explorer XP"><i style="width:${P0.xp/needXP()*100}%"></i><span>${P0.xp}/${needXP()} XP</span></div></div></div>
  <div class="hright"><div class="hrow"><span class="hcoin"><i></i>${S.coins}</span><button class="hbtn" data-hp="bag" aria-label="Bag" title="Bag">🎒</button><button class="hbtn" data-hp="book" aria-label="Collection book" title="Collection book">📖</button><button class="hbtn" data-hp="daily" aria-label="Daily quests" title="Daily quests">⭐${daily().q.some(q=>q.got>=q.need&&!q.claimed)?'<i class="dot"></i>':''}</button><button class="hbtn" data-hud="map" aria-label="Back to the island map" title="Island map"><svg viewBox="0 0 24 24"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="#f4e2b8" stroke="#3a2214" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 4v14M15 6v14" stroke="#3a2214" stroke-width="1.4"/><path d="M5 12l3-2 3 3 2-1" stroke="#ef5a4c" stroke-width="1.6" fill="none"/></svg></button></div>
  ${G.ents.some(e=>e.t==='trader'&&e.alive!==false)?'<div class="htrader">✦ A mysterious trader is on this island!</div>':''}<div class="hquest"><small>Quest</small><b>${q.done?'Talk to '+esc(NPCN[w].split(' ')[0]):'Beat '+Math.min(q.got,q.need)+'/'+q.need+' '+esc(CRE[w][q.k][0])+(q.need>1?'s':'')}</b></div></div></div>${G.fresh?`<div class="ztitle"><small>Island ${w+1} · ${esc(ISLE[w].t)}</small><b>${esc(ITH[w].n)}</b></div>`:''}<div class="glight ${w>=3?'dark':''}"></div>${gMini()}${w<3?Array.from({length:8},(_,i)=>`<i class="petal" style="left:${(i*37)%100}%;animation-delay:${-i*1.7}s;animation-duration:${9+i%4*2}s;background:${BIO[w].fl[i%3]}"></i>`).join(''):''}`}
/* ---------- v10: loot, bag, collection book, catching, daily quests, mysterious trader ---------- */
const LOOT=[[['sunstone','Sunstone','gem','#ffb347'],['sandpearl','Sand Pearl','pearl','#fff1d0'],['anchor','Old Anchor Charm','relic','#d9a85a']],
 [['coralruby','Coral Ruby','gem','#ff5a7a'],['pinkpearl','Pink Pearl','pearl','#ffc8dc'],['comb','Mermaid Comb','relic','#ff8fb0']],
 [['kelpemerald','Kelp Emerald','gem','#3fcf6a'],['greenpearl','Green Pearl','pearl','#c8f0c0'],['totem','Driftwood Totem','relic','#a8743f']],
 [['seasapphire','Sea Sapphire','gem','#3d7bea'],['stormpearl','Storm Pearl','pearl','#d6e2f0'],['compass','Captain\'s Compass','relic','#c9a15a']],
 [['abysscrystal','Abyss Crystal','gem','#5fe0ff'],['glowpearl','Glow Pearl','pearl','#bff7ff'],['idol','Lantern Idol','relic','#7ef3ff']],
 [['emberopal','Ember Opal','gem','#ff7a2e'],['blackpearl','Black Pearl','pearl','#4a3f5a'],['wyrmscale','Wyrm Scale','relic','#b98cff']]];
const ITEM={};LOOT.forEach((L,w)=>L.forEach(([id,n,t,c])=>ITEM[id]={id,n,t,c,w}));
const ELEM=[['Sun','#ffb347'],['Coral','#ff6f91'],['Leaf','#3fcf6a'],['Storm','#3d7bea'],['Crystal','#5fe0ff'],['Ember','#ff7a2e']];
const PRICE={gem:5,pearl:9,relic:35};const itemPrice=id=>PRICE[ITEM[id].t]*(ITEM[id].w+1);
function itemSvg(id){const I=ITEM[id],c=I.c;if(I.t==='gem')return`<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="36" rx="11" ry="2.5" fill="#000" opacity=".2"/><path d="M8 15 14 7h12l6 8-12 18z" fill="${c}" stroke="#13213c" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 15h24M14 7l2 8 4 18M26 7l-2 8-4 18M16 15 20 7l4 8" stroke="${shd(c,-.4)}" stroke-width="1.1" fill="none"/><path d="M8 15 14 7h12l6 8z" fill="#fff" opacity=".35"/><path d="M12 12l2-3" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`;
  if(I.t==='pearl')return`<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 26C5 16 35 16 35 26C35 32 5 32 5 26Z" fill="#e8b8d0" stroke="#13213c" stroke-width="1.6"/><path d="M6 25c6 3 22 3 28 0" stroke="#c98bab" stroke-width="1.2" fill="none"/><circle cx="20" cy="20" r="9" fill="${c}" stroke="#13213c" stroke-width="1.8"/><circle cx="20" cy="22" r="8" fill="${shd(c,-.15)}" opacity=".5"/><circle cx="17" cy="17" r="3" fill="#fff" opacity=".9"/><circle cx="20" cy="20" r="13" fill="${c}" opacity=".18" class="glow"/></svg>`;
  return`<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="${c}" opacity=".18" class="glow"/><circle cx="20" cy="20" r="12" fill="${shd(c,-.15)}" stroke="#13213c" stroke-width="1.8"/><circle cx="20" cy="20" r="8.5" fill="none" stroke="${shd(c,.4)}" stroke-width="1.4" stroke-dasharray="2 2"/>${[`<path d="M20 13v14M15 18h10M16 25q4 4 8 0" stroke="#13213c" stroke-width="1.8" fill="none"/>`,`<path d="M14 15h12v4H14zM15 19v8M18 19v8M21 19v8M24 19v8" stroke="#13213c" stroke-width="1.5" fill="none"/>`,`<path d="M20 12v16M16 16l4-4 4 4M16 22h8" stroke="#13213c" stroke-width="1.8" fill="none"/>`,`<path d="M20 12l3 8-3 8-3-8z" fill="#ef5a4c" stroke="#13213c" stroke-width="1.2"/>`,`<path d="M16 14h8l-1 10h-6zM18 24v4h4v-4" stroke="#13213c" stroke-width="1.6" fill="#fff6b0"/>`,`<path d="M13 22c4-10 10-10 14 0-4-4-10-4-14 0z" fill="#13213c"/>`][I.w]}</svg>`}
function addItem(id,n=1){S.bag[id]=(S.bag[id]||0)+n;if(ITEM[id].t!=='relic')dq('gems',n)}
function rollLoot(w,guard){const L=LOOT[w],got=[];if(guard)got.push([L[0][0],3],[L[1][0],2],[L[2][0],1]);else{const r=Math.random();got.push([L[0][0],1+(Math.random()<.25?1:0)]);if(r<.38)got.push([L[1][0],1]);if(r<.1)got.push([L[2][0],1])}got.forEach(([id,n])=>addItem(id,n));save();return got}
const lootChips=got=>`<div class="loot">${got.map(([id,n],i)=>`<span class="lchip ${ITEM[id].t}" style="animation-delay:${i*180}ms">${itemSvg(id)}<b>${n>1?n+'× ':''}${esc(ITEM[id].n)}</b><small>${ITEM[id].t==='relic'?'Rare relic!':ITEM[id].t}</small></span>`).join('')}</div>`;
/* daily quests */
const DQT=[{id:'beat',t:n=>`Beat ${n} sea creatures`,n:[4,6]},{id:'right',t:n=>`Answer ${n} battle questions right`,n:[8,12]},{id:'catch',t:n=>`Catch ${n} creature${n>1?'s':''} with a net`,n:[1,2]},{id:'chest',t:n=>`Open ${n} treasure chests`,n:[2,3]},{id:'gems',t:n=>`Collect ${n} gems or pearls`,n:[5,8]},{id:'sell',t:n=>`Sell ${n} caught creature${n>1?'s':''}`,n:[1,1]}];
function daily(){const d=today();if(!S.daily||S.daily.day!==d){let a=([...d].reduce((x,c)=>(x*31+c.charCodeAt(0))%2147483646,7))+1;const rn=()=>(a=a*16807%2147483647)/2147483647,pool=DQT.map(q=>[rn(),q]).sort((p,q)=>p[0]-q[0]).slice(0,3).map(p=>p[1]);
  S.daily={day:d,q:pool.map(q=>({id:q.id,need:q.n[0]+Math.floor(rn()*(q.n[1]-q.n[0]+1)),got:0,claimed:false})),bonus:false};save()}return S.daily}
function dq(id,n=1){if(!n)return;const D=daily();D.q.forEach(q=>{if(q.id===id&&q.got<q.need){q.got=Math.min(q.need,q.got+n);if(q.got>=q.need)toast(`Daily quest done: ${DQT.find(t=>t.id===id).t(q.need)}! Claim your reward.`,true)}});save()}
const topW=()=>{let w=0;for(let i=0;i<6;i++)if(WORLDS[i].lv.some(l=>S.done[l.id]))w=i;return w};
function dailyHtml(){const D=daily();return`<ul class="dql">${D.q.map((q,i)=>{const T=DQT.find(t=>t.id===q.id),done=q.got>=q.need;return`<li class="${q.claimed?'claimed':''}"><span><b>${esc(T.t(q.need))}</b><div class="bar"><i style="width:${q.got/q.need*100}%"></i></div><small>${q.got} of ${q.need} · reward 40 coins and a pearl</small></span>${q.claimed?'<em>✓ Claimed</em>':`<button class="btn ${done?'':'ghost'}" data-dq="${i}" ${done?'':'disabled'}>Claim</button>`}</li>`}).join('')}</ul>${D.bonus?'<p class="mut">✓ Bonus relic claimed. New quests tomorrow!</p>':`<p class="mut">Finish all 3 for a bonus: a rare relic and 60 coins.</p>`}`}
function claimDaily(i){const D=daily(),q=D.q[i];if(!q||q.claimed||q.got<q.need)return;q.claimed=true;S.coins+=40;const p=LOOT[topW()][1][0];addItem(p);let msg=`+40 coins and a ${ITEM[p].n}!`;
  if(!D.bonus&&D.q.every(x=>x.claimed)){D.bonus=true;S.coins+=60;const r=LOOT[Math.floor(Math.random()*(topW()+1))][2][0];addItem(r);msg+=` Bonus: +60 coins and a ${ITEM[r].n}!`}save();top();toast(msg,true)}
/* trader */
const hourNo=()=>Math.floor(Date.now()/36e5),traderHere=()=>S.tradeHr!==hourNo(),minsLeft=()=>60-new Date().getMinutes();
const traderSvg=()=>`<svg viewBox="0 0 70 84" aria-hidden="true"><ellipse cx="35" cy="80" rx="20" ry="4" fill="#000" opacity=".25"/><circle cx="35" cy="44" r="30" fill="#b98cff" opacity=".18" class="glow"/><path d="M16 78C14 56 20 30 35 16C50 30 56 56 54 78Z" fill="#4a2f7a" stroke="#13213c" stroke-width="2.2" stroke-linejoin="round"/><path d="M22 78C22 60 26 44 35 34C44 44 48 60 48 78" fill="#5b3c96"/><path d="M35 16C30 22 26 28 24 38C30 34 40 34 46 38C44 28 40 22 35 16Z" fill="#3a2460" stroke="#13213c" stroke-width="2"/><ellipse cx="35" cy="40" rx="9" ry="7" fill="#120a20"/><circle cx="31" cy="40" r="2" fill="#ffd36e" class="glow"/><circle cx="39" cy="40" r="2" fill="#ffd36e" class="glow"/>${[[24,56],[44,62],[30,70],[40,50]].map(([x,y])=>`<path d="M${x} ${y-2}l1 2 2 .5-2 .5-1 2-1-2-2-.5 2-.5z" fill="#ffd36e"/>`).join('')}<path d="M52 50v18" stroke="#6e4426" stroke-width="2.5"/><path d="M48 50h8l-1 8h-6z" fill="#7ef3ff" stroke="#13213c" stroke-width="1.6" class="glow"/><path d="M12 56c-4 2-6 10-2 14l8-2z" fill="#a8743f" stroke="#13213c" stroke-width="1.6"/><circle cx="14" cy="62" r="2" fill="#ff5a7a"/><circle cx="12" cy="67" r="1.6" fill="#5fe0ff"/><path d="M28 14l7-10 7 10" fill="#4a2f7a" stroke="#13213c" stroke-width="2"/></svg>`;
const moveFor=(w)=>({dmg:[32+w*7,40+w*7]});
const allMoves=()=>[...SPELLS,...(S.moves||[]).map(m=>({...m,d:`${m.dmg[0]} to ${m.dmg[1]} damage · ${ELEM[m.w][0]} power`,lv:1,craft:1}))];
/* modal panels */
let GP=null;
function closePanel(){GP=null;const m=$('gmodal');if(m)m.remove()}
function openPanel(name,arg){GP={name,arg:arg||GP&&GP.name===name&&GP.arg||null};let m=$('gmodal');if(!m){m=document.createElement('div');m.id='gmodal';m.className='gmodal';document.body.appendChild(m);m.onclick=e=>{if(e.target===m)closePanel()}}
  m.innerHTML=`<div class="gmcard card" role="dialog" aria-modal="true">${panelHtml(name)}</div>`;const c=m.firstChild;
  c.querySelectorAll('[data-pn]').forEach(b=>b.onclick=()=>openPanel(b.dataset.pn,b.dataset.arg));
  const x=c.querySelector('[data-close]');if(x)x.onclick=closePanel;
  c.querySelectorAll('[data-sell]').forEach(b=>b.onclick=()=>{const id=b.dataset.sell;if(!S.bag[id])return;S.bag[id]--;if(!S.bag[id])delete S.bag[id];S.coins+=itemPrice(id);save();top();toast(`Sold a ${ITEM[id].n} for ${itemPrice(id)} coins.`);openPanel('bag','items')});
  c.querySelectorAll('[data-sellc]').forEach(b=>b.onclick=()=>{const i=+b.dataset.sellc,cr=S.caught[i];if(!cr)return;const v=crValue(cr);S.caught.splice(i,1);S.coins+=v;dq('sell');save();top();toast(`Sold the ${cr.n} for ${v} coins.`);openPanel('bag','caught')});
  c.querySelectorAll('[data-petc]').forEach(b=>b.onclick=()=>{const i=+b.dataset.petc,cr=S.caught[i];if(!cr)return;S.caught.splice(i,1);S.pets.push({n:cr.n,w:cr.w,k:cr.k,lvl:cr.lvl});if(S.pet==null||S.pet<0)S.pet=S.pets.length-1;save();toast(`The ${cr.n} joined your team!`,true);openPanel('bag','caught');if(location.hash==='#game'&&G&&!G.b)vGame()});
  c.querySelectorAll('[data-forget]').forEach(b=>b.onclick=()=>{S.moves.splice(+b.dataset.forget,1);save();openPanel(GP.name,GP.arg)});
  c.querySelectorAll('[data-dq]').forEach(b=>b.onclick=()=>{claimDaily(+b.dataset.dq);openPanel('daily');if(location.hash==='#game'&&G&&!G.b&&!G.home)vGame()});
  c.querySelectorAll('[data-relic]').forEach(b=>b.onclick=()=>openPanel('trader',b.dataset.relic));
  const f=c.querySelector('#forge');if(f)f.onsubmit=e=>{e.preventDefault();forge(GP.arg,c.querySelector('#mvname').value.trim(),c)}}
const crValue=cr=>15+cr.lvl*4+cr.w*10;
const bagCount=t=>Object.entries(S.bag).filter(([id])=>ITEM[id]&&ITEM[id].t===t).reduce((a,[,n])=>a+n,0);
function panelHtml(name){const tabs=`<div class="pnav"><button data-pn="bag" class="${name==='bag'?'on':''}">🎒 Bag</button><button data-pn="book" class="${name==='book'?'on':''}">📖 Collection</button><button data-pn="daily" class="${name==='daily'?'on':''}">⭐ Daily quests</button><button class="x" data-close aria-label="Close">✕</button></div>`;
  if(name==='trader'){const rel=Object.entries(S.bag).filter(([id,n])=>ITEM[id]&&ITEM[id].t==='relic'&&n>0),sel=GP.arg&&S.bag[GP.arg]?GP.arg:rel[0]&&rel[0][0],g=bagCount('gem'),p=bagCount('pearl'),ok=sel&&g>=3&&p>=2&&(S.moves||[]).length<6;
    return`<div class="pnav"><b style="flex:1">The Mysterious Trader</b><button class="x" data-close aria-label="Close">✕</button></div><div class="trade"><div class="tport">${traderSvg()}</div><div><p><i>"Psst... Bring me <b>3 gems</b>, <b>2 pearls</b> and <b>1 relic</b>, and I'll forge you a brand-new attack. The relic decides its power. I only stay for one deal each hour."</i></p>
     <p class="need"><span class="${g>=3?'okc':'noc'}">Gems: ${g} / 3</span><span class="${p>=2?'okc':'noc'}">Pearls: ${p} / 2</span><span class="${sel?'okc':'noc'}">Relics: ${rel.reduce((a,[,n])=>a+n,0)}</span></p>
     ${rel.length?`<h4>Pick a relic</h4><div class="relics">${rel.map(([id,n])=>{const w=ITEM[id].w,m=moveFor(w);return`<button class="rlc ${id===sel?'on':''}" data-relic="${id}">${itemSvg(id)}<b>${esc(ITEM[id].n)} ×${n}</b><small style="color:${ELEM[w][1]}">${ELEM[w][0]} attack · ${m.dmg[0]} to ${m.dmg[1]} damage</small></button>`}).join('')}</div>`:'<p class="mut">You have no relics yet. Relics are rare drops from creatures, guardians and chests, or a bonus for finishing all your daily quests.</p>'}
     ${(S.moves||[]).length>=6?'<p class="msg">You know 6 crafted attacks. Forget one in your bag to learn another.</p>':''}
     <form id="forge" class="row" style="margin-top:12px"><input id="mvname" maxlength="20" placeholder="Name your attack, e.g. Pearl Cannon" aria-label="Attack name" ${ok?'':'disabled'}><button class="btn" ${ok?'':'disabled'}>Forge attack ✦</button></form><p class="msg" id="fmsg"></p></div></div>`}
  if(name==='bag'){const tab=GP.arg||'items',items=Object.entries(S.bag).filter(([id,n])=>ITEM[id]&&n>0).sort((a,b)=>ITEM[a[0]].w-ITEM[b[0]].w);
    return tabs+`<div class="ptabs"><button data-pn="bag" data-arg="items" class="${tab==='items'?'on':''}">Loot (${items.reduce((a,[,n])=>a+n,0)})</button><button data-pn="bag" data-arg="caught" class="${tab==='caught'?'on':''}">Caught creatures (${S.caught.length})</button><button data-pn="bag" data-arg="moves" class="${tab==='moves'?'on':''}">Crafted attacks (${(S.moves||[]).length})</button></div>`+
     (tab==='items'?(items.length?`<div class="bagg">${items.map(([id,n])=>`<div class="bi ${ITEM[id].t}">${itemSvg(id)}<b>${esc(ITEM[id].n)}</b><small>×${n} · ${ITEM[id].t} · ${ITEMW(id)}</small><button class="btn ghost" data-sell="${id}">Sell for ${itemPrice(id)}</button></div>`).join('')}</div><p class="mut">Gems, pearls and relics are used by the Mysterious Trader to forge new attacks. Keep some!</p>`:'<p class="mut">Your bag is empty. Beat creatures, open chests and finish daily quests to find gems, pearls and relics.</p>')
     :tab==='caught'?(S.caught.length?`<ul class="dex">${S.caught.map((c,i)=>`<li>${creSvg(c.w,c.k)}<span><b>${esc(c.n)}</b><small>Lv ${c.lvl} · from ${esc(ITH[c.w].n)}</small></span><button class="btn ghost" data-petc="${i}">Make pet</button><button class="btn" data-sellc="${i}">Sell for ${crValue(c)}</button></li>`).join('')}</ul>`:'<p class="mut">No caught creatures yet. In a battle, weaken a creature, then use Throw Net. The weaker it is, the better your chance.</p>')
     :((S.moves||[]).length?`<ul class="dex">${S.moves.map((m,i)=>`<li><span class="elem" style="background:${ELEM[m.w][1]}">✦</span><span><b>${esc(m.n)}</b><small>${ELEM[m.w][0]} attack · ${m.dmg[0]} to ${m.dmg[1]} damage</small></span><button class="btn ghost" data-forget="${i}">Forget</button></li>`).join('')}</ul>`:'<p class="mut">No crafted attacks yet. Find the Mysterious Trader on an island to forge one.</p>'))}
  if(name==='book'){let tot=0,got=0;const pages=WORLDS.slice(0,6).map((W0,w)=>{const cs=CRE[w].map((c,k)=>{const n=c[0],b=S.dex[n]||0,ca=(S.cdex||{})[n]||0;tot++;if(b||ca)got++;return`<div class="bk ${b||ca?'':'unk'}"><div class="bks">${creSvg(w,k)}</div><b>${b||ca?esc(n):'???'}</b><small>${b||ca?`Beaten ${b} · Caught ${ca}`:'Not found yet'}</small></div>`}).join(''),gd=S.guard[w];
     const full=CRE[w].every(c=>(S.cdex||{})[c[0]]);return`<div class="bpage"><h4>${w+1}. ${esc(ITH[w].n)} ${full?'<span class="pill">Page complete ★</span>':''}</h4><div class="bkrow">${cs}<div class="bk ${gd?'':'unk'} gdn"><div class="bks">${guardSvg(w)}</div><b>${gd?esc(GUARD[w][0]):'Guardian ???'}</b><small>${gd?'Defeated ★':'Not defeated'}</small></div></div><small class="mut">Catch all three creatures to complete this page: +150 coins and a ${esc(LOOT[w][2][1])}.</small></div>`}).join('');
    return tabs+`<p><b>${got} of ${tot}</b> creatures found</p><div class="bar"><i style="width:${got/tot*100}%"></i></div>${pages}`}
  if(name==='daily')return tabs+`<h3>Today's quests</h3>${dailyHtml()}<p class="mut">New quests every day at midnight.</p>`;return''}
const ITEMW=id=>esc(ITH[ITEM[id].w].n);
function bookCheck(w){S.cdex=S.cdex||{};S.bookPaid=S.bookPaid||{};if(!S.bookPaid[w]&&CRE[w].every(c=>S.cdex[c[0]])){S.bookPaid[w]=1;S.coins+=150;addItem(LOOT[w][2][0]);toast(`Collection page complete: ${ITH[w].n}! +150 coins and a ${LOOT[w][2][1]}.`,true)}}
function forge(rid,name,c){const msg=c.querySelector('#fmsg');name=name.replace(/\s+/g,' ');if(!/^[A-Za-z0-9 '!-]{3,20}$/.test(name)){msg.textContent='Use 3 to 20 letters, numbers or spaces.';return}
  const low=name.toLowerCase().replace(/[^a-z]/g,'');if(BADW.some(b=>low.includes(b))){msg.textContent='Please pick a friendlier name.';return}
  if(!S.bag[rid]||bagCount('gem')<3||bagCount('pearl')<2)return;const w=ITEM[rid].w,use=(t,n)=>{const ids=Object.keys(S.bag).filter(id=>ITEM[id]&&ITEM[id].t===t).sort((a,b)=>(ITEM[b].w===w)-(ITEM[a].w===w)||S.bag[b]-S.bag[a]);for(const id of ids){while(n&&S.bag[id]){S.bag[id]--;n--}if(!S.bag[id])delete S.bag[id]}};
  use('gem',3);use('pearl',2);S.bag[rid]--;if(!S.bag[rid])delete S.bag[rid];S.moves=S.moves||[];S.moves.push({id:'c'+Date.now(),n:name,w,...moveFor(w)});S.tradeHr=hourNo();save();
  if(G)G.ents=G.ents.filter(e=>e.t!=='trader');closePanel();toast(`You learned ${name}! The trader vanishes in a puff of purple smoke...`,true);rain();if(location.hash==='#game'&&G&&!G.b&&!G.home)vGame()}
function vGame(){const pick=S.gpick==='ocean'?'ocean':S.gpick?'blocks':(cur()>=3?'blocks':'ocean');if(pick==='blocks'&&!(G&&G.b))return go('blocks');vGame0();if(!(G&&G.b)){const v=$('v-game'),d=document.createElement('div');d.className='gswitch';d.innerHTML='<button class="on">🐬 Ocean Quest <small>ages 5 to 14</small></button><button data-gs="blocks">⛏ Blocklands <small>Algebra 1 and up · multiplayer</small></button>';d.querySelector('[data-gs]').onclick=()=>{S.gpick='blocks';save();go('blocks')};v.prepend(d)}}
/* ---------- Blocklands: shared block-building sandbox for Algebra 1 and up (original game, original art) ---------- */
const BW=96,BD=96,BH=40,SEA=6,BSPX=48.5,BSPY=86.5;
const BT=[null,
 {n:'Grass',h:.6,drop:2},{n:'Dirt',h:.5},{n:'Stone',h:1.5,tier:1,drop:4},{n:'Cobblestone',h:1.6,tier:1},{n:'Log',h:1.2},{n:'Leaves',h:.3,drop:0,see:1},
 {n:'Planks',h:1},{n:'Sand',h:.5},{n:'Water',h:99,liquid:1,see:1},{n:'Coal ore',h:2,tier:1,drop:'coal'},{n:'Iron ore',h:2.2,tier:2,drop:'rawiron'},{n:'Gold ore',h:2.4,tier:3,drop:'gold'},
 {n:'Crystal ore',h:2.6,tier:3,drop:'gem'},{n:'Bedrock',h:999},{n:'Glass',h:.3,see:1},{n:'Brick',h:1.8,tier:1},{n:'Torch',h:.1,deco:1,light:1},{n:'Flower',h:.1,deco:1,drop:17-17+18},{n:'Lantern',h:.5,deco:1,light:1},
 {n:'Stone bricks',h:1.8,tier:1},{n:'Plaster',h:1},{n:'Dark beam',h:1.2},{n:'Roof tiles',h:1},{n:'Slate',h:1.4,tier:1},{n:'Gravel',h:.6},{n:'Snow',h:.4},{n:'Pine needles',h:.3,drop:0,see:1},{n:'Hay bale',h:.5},{n:'Farmland',h:.5,drop:2},{n:'Wheat',h:.1,deco:1},{n:'Yellow banner',h:.4}];
BT[18].drop=18;
const blName=id=>typeof id==='number'||/^\d+$/.test(id)?BT[+id].n:BITEM[id]||id;
let BL=null;
/* --- pixel textures --- */
function bTex(id,face){const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');let a=id*97+(face==='top'?13:0);const rn=()=>(a=a*16807%2147483647)/2147483647;
  const fill=(cols,alpha=1)=>{for(let i=0;i<16;i++)for(let j=0;j<16;j++){x.globalAlpha=alpha;x.fillStyle=cols[Math.floor(rn()*cols.length)];x.fillRect(i,j,1,1)}x.globalAlpha=1};
  const specks=(cols,n,sz=2)=>{for(let k=0;k<n;k++){const i=Math.floor(rn()*(16-sz)),j=Math.floor(rn()*(16-sz));x.fillStyle=cols[k%cols.length];x.fillRect(i,j,sz,sz-(k%2));x.fillStyle='#00000040';x.fillRect(i+sz-1,j+1,1,sz-1)}};
  const STONE=['#8a8f98','#7f848d','#959aa2','#868b94'],DIRT=['#8b5a35','#7d5030','#93623b','#86562f'];
  switch(id){
   case 1:if(face==='top')fill(['#5fb043','#56a33c','#68bb4a','#4e9a37']);else{fill(DIRT);x.fillStyle='#5fb043';x.fillRect(0,0,16,3);for(let i=0;i<16;i++)if(rn()<.5){x.fillRect(i,3,1,1+Math.floor(rn()*2))}}break;
   case 2:fill(DIRT);specks(['#6b4426','#a0714a'],6,1);break;
   case 3:fill(STONE);specks(['#6f747c','#a3a8af'],7,2);break;
   case 4:fill(['#7d828a','#8b9098']);x.strokeStyle='#5c6068';for(let k=0;k<7;k++){const i=Math.floor(rn()*12),j=Math.floor(rn()*12);x.fillStyle=['#9aa0a8','#868b93'][k%2];x.fillRect(i,j,5,4);x.strokeRect(i+.5,j+.5,5,4)}break;
   case 5:if(face==='top'){fill(['#b8874e','#a87a45']);x.strokeStyle='#7a5530';for(let r=2;r<8;r+=2){x.strokeRect(8-r+.5,8-r+.5,r*2-1,r*2-1)}}else{fill(['#6b4a2b','#5e4026','#76532f']);x.fillStyle='#4a3220';for(let i=1;i<16;i+=4)x.fillRect(i,0,1,16)}break;
   case 6:fill(['#3f8a34','#357a2c','#4a9a3d','#2f6e27']);for(let k=0;k<10;k++){x.clearRect(Math.floor(rn()*16),Math.floor(rn()*16),1,1)}specks(['#5cb04a'],5,1);break;
   case 7:fill(['#c49a5c','#b88f53','#cfa565']);x.fillStyle='#8a6538';for(let j=3;j<16;j+=4)x.fillRect(0,j,16,1);for(let j=0;j<4;j++){x.fillRect((j*7)%16,j*4,1,3)}break;
   case 8:fill(['#e8d59a','#dfca8c','#efdca6','#d9c385']);break;
   case 9:fill(['#3f86d8','#3a7ccc','#4a92e2'],.78);x.fillStyle='#ffffff55';x.fillRect(2,3,4,1);x.fillRect(9,9,5,1);break;
   case 10:fill(STONE);specks(['#1f1f22','#2b2b30'],8,2);break;
   case 11:fill(STONE);specks(['#d8a77a','#c48d5e'],8,2);break;
   case 12:fill(STONE);specks(['#ffd84a','#f2b81f'],8,2);break;
   case 13:fill(STONE);specks(['#5ff0ff','#2bc7e0'],8,2);break;
   case 14:fill(['#2a2a2e','#3a3a40','#1f1f22','#4a4a50']);break;
   case 15:x.fillStyle='#d8f2ff33';x.fillRect(0,0,16,16);x.strokeStyle='#e8f8ff';x.strokeRect(.5,.5,15,15);x.fillStyle='#ffffffaa';x.fillRect(3,3,1,3);x.fillRect(4,3,2,1);break;
   case 16:fill(['#b24a36','#a4422f','#bf543e']);x.fillStyle='#d8cfc0';for(let j=3;j<16;j+=4){x.fillRect(0,j,16,1);for(let i=(j%8===3?2:6);i<16;i+=8)x.fillRect(i,j-3,1,3)}break;
   case 20:fill(STONE);x.fillStyle='#5c6068';for(const j of[7,15])x.fillRect(0,j,16,1);x.fillRect(7,0,1,7);x.fillRect(15,0,1,7);x.fillRect(3,8,1,7);x.fillRect(11,8,1,7);x.fillStyle='#a8adb5';for(const j of[0,8])x.fillRect(0,j,16,1);break;
   case 21:fill(['#ece4d2','#e4dcc8','#f2ebdb','#e8dfcb']);specks(['#d6cdb8'],4,1);break;
   case 22:if(face==='top'){fill(['#4a3322','#3f2b1d']);x.strokeStyle='#2c1e14';for(let r=2;r<8;r+=2)x.strokeRect(8-r+.5,8-r+.5,r*2-1,r*2-1)}else{fill(['#4a3322','#3f2b1d','#553a27']);x.fillStyle='#2c1e14';for(let i=2;i<16;i+=5)x.fillRect(i,0,1,16)}break;
   case 23:fill(['#a4492f','#b4553a','#963f28']);x.fillStyle='#6e2a1a';for(let j=3;j<16;j+=4){x.fillRect(0,j,16,1);for(let i=(j%8===3?0:4);i<16;i+=8)x.fillRect(i,j-3,1,3)}x.fillStyle='#c8664a';for(let j=0;j<16;j+=4)x.fillRect(0,j,16,1);break;
   case 24:fill(['#4a5568','#3f4a5c','#56627a']);x.fillStyle='#2c3442';for(let j=3;j<16;j+=4){x.fillRect(0,j,16,1);for(let i=(j%8===3?2:6);i<16;i+=8)x.fillRect(i,j-3,1,3)}x.fillStyle='#6a7790';for(let j=0;j<16;j+=4)x.fillRect(1,j,14,1);break;
   case 25:fill(['#9a948a','#8a847a','#a8a296','#7d776d']);specks(['#6a655c','#b8b2a6'],8,1);break;
   case 26:if(face==='top')fill(['#f4f8ff','#e8f0fb','#ffffff','#dfe9f7']);else{fill(STONE);x.fillStyle='#f4f8ff';x.fillRect(0,0,16,3);for(let i=0;i<16;i++)if(rn()<.5)x.fillRect(i,3,1,1+Math.floor(rn()*3))}break;
   case 27:fill(['#24502f','#1d4428','#2c5c36','#173a22']);for(let k=0;k<12;k++)x.clearRect(Math.floor(rn()*16),Math.floor(rn()*16),1,1);specks(['#3c7444'],5,1);break;
   case 28:if(face==='top'){fill(['#d9b44a','#cfa63c','#e2c05a']);x.strokeStyle='#a88428';x.strokeRect(2.5,2.5,11,11)}else{fill(['#d9b44a','#cfa63c','#e2c05a']);x.fillStyle='#b8922e';for(let i=1;i<16;i+=3)x.fillRect(i,0,1,16);x.fillStyle='#8a3a22';x.fillRect(0,4,16,2);x.fillRect(0,11,16,2)}break;
   case 29:if(face==='top'){fill(['#5a3a22','#4e321d','#644127']);x.fillStyle='#3a2414';for(let j=1;j<16;j+=4)x.fillRect(0,j,16,1)}else fill(DIRT);break;
   case 31:fill(['#f2c230','#e6b520']);x.fillStyle='#2a3f8a';x.fillRect(6,2,4,12);x.fillRect(3,6,10,4);x.fillStyle='#c99a10';x.fillRect(0,15,16,1);break;
  }return c}
function bSprite(id){const c=document.createElement('canvas');c.width=32;c.height=32;const x=c.getContext('2d');x.imageSmoothingEnabled=false;
  if(BT[id].deco){if(id===17){x.fillStyle='#6b4a2b';x.fillRect(15,14,2,12);x.fillStyle='#ffcf4a';x.fillRect(14,10,4,4);x.fillStyle='#fff3b0';x.fillRect(15,11,2,2)}
    else if(id===30){x.fillStyle='#b89a3a';for(const i of[10,13,16,19,22])x.fillRect(i,14+(i%3),1,14-(i%3));x.fillStyle='#e8c95a';for(const i of[10,13,16,19,22]){x.fillRect(i-1,10+(i%3),3,5)}x.fillStyle='#fff2a8';for(const i of[13,19])x.fillRect(i,11+(i%3),1,2)}
    else if(id===18){x.fillStyle='#3f8a34';x.fillRect(15,18,2,10);x.fillRect(12,22,3,2);[['#ff6f91',13,12],['#ffd36e',16,10],['#ff6f91',18,13],['#fff',16,14]].forEach(([c2,i,j])=>{x.fillStyle=c2;x.fillRect(i,j,3,3)})}
    else{x.fillStyle='#3a3f4a';x.fillRect(11,8,10,2);x.fillRect(12,22,8,2);x.fillStyle='#ffd877';x.fillRect(12,10,8,12);x.fillStyle='#fff6c8';x.fillRect(14,12,4,8);x.fillStyle='#3a3f4a';x.fillRect(15,4,2,4)}return c}
  const t=bTex(id,'top'),s=bTex(id,'side');
  x.setTransform(1,.5,-1,.5,16,0);x.drawImage(t,0,0);
  x.setTransform(1,.5,0,1,0,8);x.drawImage(s,0,0);x.fillStyle='#000';x.globalAlpha=.18;x.fillRect(0,0,16,16);x.globalAlpha=1;
  x.setTransform(1,-.5,0,1,16,16);x.drawImage(s,0,0);x.fillStyle='#000';x.globalAlpha=.36;x.fillRect(0,0,16,16);x.globalAlpha=1;x.setTransform(1,0,0,1,0,0);
  if(!BT[id].see){x.strokeStyle='#ffffff38';x.lineWidth=1;x.beginPath();x.moveTo(.5,8.5);x.lineTo(16,.5);x.lineTo(31.5,8.5);x.stroke();x.strokeStyle='#00000030';x.beginPath();x.moveTo(.5,8.5);x.lineTo(16,16.5);x.lineTo(31.5,8.5);x.moveTo(16,16.5);x.lineTo(16,32);x.stroke()}return c}
/* --- world --- */
const bIdx=(x,y,z)=>x+y*BW+z*BW*BD;
function bGen(){const W=new Uint8Array(BW*BD*BH);let a=1234567;const rn=()=>(a=a*16807%2147483647)/2147483647;
  const vn=(x,y,s,sd)=>{const gx=x/s,gy=y/s,ix=Math.floor(gx),iy=Math.floor(gy),sm=t=>t*t*(3-2*t),u=sm(gx-ix),v=sm(gy-iy),h=(i,j)=>hsh(i,j,sd);return(h(ix,iy)*(1-u)+h(ix+1,iy)*u)*(1-v)+(h(ix,iy+1)*(1-u)+h(ix+1,iy+1)*u)*v};
  const I=(x,y,z)=>x+y*BW+z*BW*BD,inb=(x,y,z)=>x>=0&&y>=0&&z>=0&&x<BW&&y<BD&&z<BH,set=(x,y,z,b)=>{if(inb(x,y,z))W[I(x,y,z)]=b},get=(x,y,z)=>inb(x,y,z)?W[I(x,y,z)]:0;
  const T=10,TH=14,X0=28,X1=68,Y0=34,Y1=72,sm=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  /* terrain: rolling hills, snowy mountains to the north, sea around the edge, a flat town plateau */
  const HM=new Int16Array(BW*BD);
  for(let x=0;x<BW;x++)for(let y=0;y<BD;y++){const d=Math.hypot(x-48,(y-50)*1.05);let h=9+vn(x,y,22,1)*6+vn(x,y,7,2)*2.2-Math.max(0,d-38)*.9;
    const mt=Math.max(0,30-y)/30,ridge=1-Math.abs(vn(x,y,11,3)*2-1);h+=mt*mt*(14+ridge*16+vn(x,y,5,4)*4);
    const dx=Math.max(X0-6-x,0,x-X1-6),dy=Math.max(Y0-6-y,0,y-Y1-6),k=sm(Math.hypot(dx,dy)/9);h=T+(h-T)*k;
    if(x>=36&&x<=60&&y>=34&&y<=50)h=TH;
    const ld=Math.hypot(x-82,y-74);if(ld<7)h=Math.min(h,SEA-1+ld*.35);
    HM[x+y*BW]=Math.max(2,Math.min(BH-6,Math.floor(h)))}
  for(let x=0;x<BW;x++)for(let y=0;y<BD;y++){const h=HM[x+y*BW];let steep=0;for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1]]){const q=HM[Math.min(BW-1,Math.max(0,x+i))+Math.min(BD-1,Math.max(0,y+j))*BW];steep=Math.max(steep,h-q)}
    for(let z=0;z<=h;z++){let b=z===0?14:3;if(z>h-4&&z>0){b=h<=SEA+1?8:z===h?(h>=26?26:steep>2&&h>16?3:1):(h>=22||steep>2&&h>16?3:2)}
      if(b===3&&z<h-2){const r=hsh(x*31+z,y*17,9);if(r<.035)b=10;else if(r<.055&&z<14)b=11;else if(r<.064&&z<8)b=12;else if(r<.069&&z<5)b=13}W[I(x,y,z)]=b}
    for(let z=h+1;z<=SEA;z++)W[I(x,y,z)]=9}
  /* caves (outside the town) */
  for(let k=0;k<9;k++){let x=6+rn()*84,y=6+rn()*26+(k%2?50:0),z=4+rn()*6,dx=rn()-.5,dy=rn()-.5;for(let s=0;s<50;s++){for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let l=0;l<=1;l++){const X=Math.round(x+i),Y=Math.round(y+j),Z=Math.round(z+l);if(X>0&&Y>0&&X<BW-1&&Y<BD-1&&Z>1&&Z<HM[X+Y*BW]-2&&!(X>=X0-3&&X<=X1+3&&Y>=Y0-3&&Y<=Y1+3))W[I(X,Y,Z)]=0}x+=dx;y+=dy;z+=(rn()-.5)*.6;dx+=(rn()-.5)*.4;dy+=(rn()-.5)*.4;const m=Math.hypot(dx,dy)||1;dx/=m;dy/=m}}
  const top=(x,y)=>HM[x+y*BW],road=(x,y,b=25)=>{const z=top(x,y);if(get(x,y,z)!==9)set(x,y,z,b)};
  const box=(x0,y0,z0,x1,y1,z1,b)=>{for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)set(x,y,z,b)};
  const cone=(cx,cy,z0,r,b)=>{for(let l=0;r-l>=0;l++){const rr=r-l;for(let i=-rr;i<=rr;i++)for(let j=-rr;j<=rr;j++)if(Math.abs(i)===rr||Math.abs(j)===rr||rr===0)set(cx+i,cy+j,z0+l,b)}};
  /* roads */
  for(let y=50;y<=Y1+1;y++)for(let x=46;x<=50;x++)road(x,y,x===46||x===50?4:25);
  for(let x=X0+2;x<=X1-2;x++)for(let y=59;y<=61;y++)road(x,y);
  for(let y=Y1+2;y<BD-3;y++){const c=48+Math.round(Math.sin(y/5)*2);for(let x=c-2;x<=c+2;x++)road(x,y)}
  /* castle hill terrace, steps and keep */
  for(let x=36;x<=60;x++)for(let y=34;y<=50;y++)if(x===36||x===60||y===50)for(let z=T;z<=TH;z++)set(x,y,z,20);
  for(let x=46;x<=50;x++)for(let s=0;s<=4;s++){const y=50+s,zt=TH-s;for(let z=T+1;z<=zt;z++)set(x,y,z,20);set(x,y,zt,25);for(let z=zt+1;z<=TH+3;z++)set(x,y,z,0)}
  for(let x=37;x<=59;x++)for(let y=35;y<=49;y++)set(x,y,TH,(x+y)%2?25:4);
  const kx0=40,kx1=56,ky0=37,ky1=46,kz=TH+1;
  for(let x=kx0;x<=kx1;x++)for(let y=ky0;y<=ky1;y++)for(let z=kz;z<=kz+11;z++){const edge=x===kx0||x===kx1||y===ky0||y===ky1;if(edge){const win=(z===kz+2||z===kz+3||z===kz+7||z===kz+8)&&((x-kx0)%3===2||(y-ky0)%3===2)&&!((x===kx0||x===kx1)&&(y===ky0||y===ky1));set(x,y,z,win?15:20)}else if(z===kz+5)set(x,y,z,7);else if(z===kz+11)set(x,y,z,24)}
  for(let x=kx0;x<=kx1;x++)for(let y=ky0;y<=ky1;y++)if((x===kx0||x===kx1||y===ky0||y===ky1)&&(x+y)%2===0)set(x,y,kz+12,20);
  for(let x=47;x<=49;x++)for(let z=kz;z<=kz+2;z++)set(x,ky1,z,0);set(48,ky1,kz+3,0);
  set(46,ky1+1,kz+1,19);set(50,ky1+1,kz+1,19);set(46,ky1+1,kz,22);set(50,ky1+1,kz,22);
  for(const[tx,ty]of[[kx0,ky0],[kx1,ky0],[kx0,ky1],[kx1,ky1]]){box(tx-2,ty-2,kz,tx+2,ty+2,kz+15,20);for(let z=kz+3;z<=kz+13;z+=4){set(tx,ty+2,z,15);set(tx+2,ty,z,15);set(tx,ty-2,z,15);set(tx-2,ty,z,15)}cone(tx,ty,kz+16,3,24)}
  box(46,40,kz+12,50,44,kz+17,20);for(let z=kz+13;z<=kz+16;z+=3){set(48,44,z,15);set(48,40,z,15);set(46,42,z,15);set(50,42,z,15)}cone(48,42,kz+18,3,24);box(48,42,kz+22,48,42,BH-1,22);set(49,42,BH-1,31);set(50,42,BH-1,31);set(49,42,BH-2,31);
  /* town wall with corner towers and a gatehouse */
  for(let x=X0;x<=X1;x++)for(let y=Y0;y<=Y1;y++){const ring=x<=X0+1||x>=X1-1||y<=Y0+1||y>=Y1-1;if(!ring)continue;for(let z=T;z<=T+6;z++)set(x,y,z,20);const outer=x===X0||x===X1||y===Y0||y===Y1;if(outer&&(x+y)%2===0)set(x,y,T+7,20)}
  for(const[tx,ty]of[[X0,Y0],[X1,Y0],[X0,Y1],[X1,Y1]]){box(tx-3,ty-3,T,tx+3,ty+3,T+10,20);for(let z=T+3;z<=T+8;z+=5){set(tx,ty+3,z,15);set(tx+3,ty,z,15);set(tx,ty-3,z,15);set(tx-3,ty,z,15)}cone(tx,ty,T+11,4,24);box(tx,ty,T+16,tx,ty,T+18,22);set(tx+1,ty,T+18,31);set(tx+1,ty,T+17,31)}
  box(43,Y1-2,T,53,Y1+2,T+11,20);for(const gx of[43,53]){cone(gx,Y1,T+12,2,24)}for(let x=44;x<=52;x+=2)set(x,Y1+2,T+12,20);
  for(let x=46;x<=50;x++)for(let y=Y1-2;y<=Y1+2;y++)for(let z=T+1;z<=T+4;z++)set(x,y,z,0);for(let x=47;x<=49;x++)for(let y=Y1-2;y<=Y1+2;y++)set(x,y,T+5,0);
  set(45,Y1+3,T+1,22);set(45,Y1+3,T+2,19);set(51,Y1+3,T+1,22);set(51,Y1+3,T+2,19);set(48,Y1+3,T+9,31);set(48,Y1+3,T+8,31);
  for(let y=Y1+4;y<=Y1+8;y++)for(let x=46;x<=50;x++)road(x,y);
  /* well at the crossroads */
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){set(48+i,60+j,T+1,i||j?20:9);if(!i&&!j){set(48,60,T,9)}}set(47,59,T+2,22);set(49,61,T+2,22);set(47,61,T+2,22);set(49,59,T+2,22);box(47,59,T+3,49,61,T+3,23);set(48,60,T+4,23);
  /* street lanterns */
  for(let y=53;y<=Y1-4;y+=5){for(const x of[45,51]){if(y>=58&&y<=62)continue;set(x,y,T+1,22);set(x,y,T+2,19)}}
  /* timber-framed houses */
  const house=(x0,y0,w,d,hh,roof,door)=>{const x1=x0+w-1,y1=y0+d-1;box(x0,y0,T,x1,y1,T,7);
    for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=T+1;z<=T+hh;z++){const edge=x===x0||x===x1||y===y0||y===y1;if(!edge){set(x,y,z,0);continue}const corner=(x===x0||x===x1)&&(y===y0||y===y1);const band=z===T+hh||z===T+1&&hh>4||hh>4&&z===T+4;
      const win=!corner&&!band&&(z===T+2||z===T+3||hh>4&&(z===T+6||z===T+7))&&((x===x0||x===x1)?(y-y0)%3===1:(x-x0)%3===1);set(x,y,z,corner||band?22:win?15:21)}
    if(hh>4)box(x0+1,y0+1,T+4,x1-1,y1-1,T+4,7);
    const [dx,dy]=door;for(let z=T+1;z<=T+2;z++)set(dx,dy,z,0);
    for(let l=0;;l++){const ya=y0-1+l,yb=y1+1-l,z=T+hh+1+l;if(ya>yb)break;for(let x=x0-1;x<=x1+1;x++){set(x,ya,z,roof);set(x,yb,z,roof)}if(ya<yb-1)for(let y=ya+1;y<=yb-1;y++){set(x0,y,z,21);set(x1,y,z,21)}if(ya>=yb-1)break}
    if(hsh(x0,y0,5)<.5){const cx=x1-1,cy=y0+1;for(let z=T+hh+1;z<=T+hh+Math.ceil(d/2)+2;z++)set(cx,cy,z,16)}};
  const HS=[[30,52,7,6,4,23],[38,52,6,5,7,24],[53,52,6,5,4,24],[60,52,6,6,7,23],[30,63,7,6,7,23],[38,63,6,5,4,23],[53,63,6,6,7,23],[61,63,5,6,4,24]];
  HS.forEach(([x0,y0,w,d,hh,r])=>{const dy=y0+d-1<59?y0+d-1:y0,dx=x0+Math.floor(w/2);house(x0,y0,w,d,hh,r,[dx,dy])});
  /* farms south of the wall */
  for(const[fx0,fx1]of[[28,43],[53,68]])for(let x=fx0;x<=fx1;x++)for(let y=Y1+5;y<=Y1+17;y++){const z=top(x,y);if(z<=SEA||Math.abs(z-T)>3)continue;if((y-Y1)%5===0){set(x,y,z,9);continue}set(x,y,z,29);if(hsh(x,y,21)<.8)set(x,y,z+1,30)}
  for(let k=0;k<8;k++){const x=30+Math.floor(rn()*36),y=Y1+4+Math.floor(rn()*15);if(x>=45&&x<=51)continue;const z=top(x,y);if(get(x,y,z)!==9){set(x,y,z+1,28);if(rn()<.4)set(x,y,z+2,28)}}
  /* trees: pines on hills and mountains, round oaks in the meadows */
  const busy=(x,y)=>x>=X0-4&&x<=X1+4&&y>=Y0-4&&y<=Y1+18;
  for(let x=3;x<BW-3;x++)for(let y=3;y<BD-3;y++){if(busy(x,y))continue;const h=top(x,y),b0=get(x,y,h);if(b0!==1&&b0!==26&&!(b0===3&&h<24))continue;const r=hsh(x,y,77);
    if(r<(h>13?.05:.022)&&h+10<BH&&h<27){const th=4+Math.floor(hsh(x,y,8)*3);for(let z=h+1;z<=h+th;z++)set(x,y,z,5);const ct=h+th+1;
      for(let l=-3;l<=2;l++){const z=ct+l,rr=l<=-2?2:l<=0?1:l===1?1:0;for(let i=-rr;i<=rr;i++)for(let j=-rr;j<=rr;j++){if(rr===2&&Math.abs(i)===2&&Math.abs(j)===2)continue;if(!get(x+i,y+j,z))set(x+i,y+j,z,27)}}
      if(h>=24)set(x,y,ct+2,26)}
    else if(r>.985&&h<14&&h+8<BH){for(let z=h+1;z<=h+4;z++)set(x,y,z,5);for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)for(let z=h+3;z<=h+6;z++){if(Math.abs(i)+Math.abs(j)+(z-h-4)*1.2>3.2)continue;if(!get(x+i,y+j,z))set(x+i,y+j,z,6)}}
    else if(r>.93&&r<.975&&b0===1&&!get(x,y,h+1))set(x,y,h+1,18)}
  return W}
const bGet=(x,y,z)=>x<0||y<0||z<0||x>=BW||y>=BD||z>=BH?(z<0?14:0):BL.W[bIdx(x,y,z)];
const bSolid=b=>b&&!BT[b].liquid&&!BT[b].deco;
const bOpaque=b=>b&&!BT[b].see&&!BT[b].deco;
/* --- state --- */
const BCOL=['#3d8bea','#ef5a4c','#3fbf6a','#f7c45c','#b46bff','#ff8a3d','#2bc7c9','#ff6fae'];
function bSave(){const p=BL.p;S.bl={x:p.x,y:p.y,z:p.z,yaw:BL.yaw,pitch:BL.pitch,en:BL.en,sl:BL.sl.map(q=>q&&[q.id,q.n,q.d,q.en]),arm:BL.arm.map(q=>q&&[q.id,1,q.d,q.en]),off:BL.off&&[BL.off.id,BL.off.n,BL.off.d,BL.off.en],sel:BL.sel,ko:BL.ko||0};if(!BL.net)S.blEdits=BL.edits;save()}
function bInit(){if(BL)return;if(S.blV!==2){S.blV=2;S.bl=null;S.blEdits=null}const sv=S.bl||{};BL={W:bGen(),edits:{},hp:sv.hp??20,en:sv.en??60,sl:Array(36).fill(null),arm:[null,null,null,null],off:null,sel:sv.sel||0,ko:Math.max(0,Math.min(5,sv.ko|0)),mobs:[],arrows:[],others:{},chat:[],keys:{},mine:null,streak:0,net:false,spr:{},lastPos:0,lastSent:'',t:performance.now()};
  for(let i=1;i<BT.length;i++)BL.spr[i]=bSprite(i);
  const un=a=>{if(!Array.isArray(a)||!bValidId(a[0]))return null;const o={id:bN(a[0]),n:Math.max(1,Math.min(64,a[1]|0))};const I=bInfo(o.id);if(I.dur)o.d=Math.max(1,Math.min(I.dur,a[2]??I.dur));const en=bEnOk(a[3]);if(en&&I.dur)o.en=en;return o};
  if(Array.isArray(sv.sl)){BL.sl=Array.from({length:36},(_,i)=>un(sv.sl[i]));BL.arm=Array.from({length:4},(_,i)=>un((sv.arm||[])[i]));BL.off=un(sv.off)}
  else if(sv.inv){const hot=sv.hot||[];hot.forEach((id,i)=>{if(id!=null&&bValidId(id)&&sv.inv[id]){const I=bInfo(id);BL.sl[i]={id:bN(id),n:I.tool?1:Math.min(64,sv.inv[id])};if(I.dur)BL.sl[i].d=I.dur}});Object.entries(sv.inv).forEach(([id,n])=>{if(bValidId(id)&&!hot.some(h=>h==id))bAdd(id,bInfo(id).tool?1:n)})}
  else{[['pick1',1],['axe1',1],['sword1',1],[7,8],[17,4],['apple',2]].forEach(([id,n])=>bAdd(id,n))}
  const top=(x,y)=>{for(let z=BH-1;z>=0;z--)if(bSolid(bGet(x,y,z)))return z+1;return 1};
  BL.p={x:sv.x??BSPX,y:sv.y??BSPY,z:sv.z??top(Math.floor(BSPX),Math.floor(BSPY)),vz:0,f:1};BL.top=top;BL.fp=S.blView!=='iso';BL.myL=bLookOf('#3d8bea',S.uname||'me');bArmLook();BL.yaw=sv.yaw??-Math.PI/2;BL.pitch=sv.pitch??.08;
  if(S.blEdits&&!LB.db)Object.entries(S.blEdits).forEach(([k,b])=>{const[x,y,z]=k.split('_').map(Number);BL.W[bIdx(x,y,z)]=b;BL.edits[k]=b});
  bVillInit();bBotsInit();bAhInit();bNet()}
function bNet(){const db=LB.db,uid=LB.uid;if(!db||!uid||BL.net)return;BL.net=true;BL.uid=uid;BL.col=BCOL[Math.floor(hsh(uid.length,uid.charCodeAt(uid.length-1),3)*BCOL.length)];BL.myL=bLookOf(BL.col,S.uname||uid);bArmLook();BL.tJoin=Date.now();BL.hitSeen={};
  if($('bChatI')&&!LB.ro)$('bChatI').placeholder='Press T to chat';
  BL.syncing=new Set(['blocks','pos','hits','chat']);
  const watch=(name,apply)=>db.collection(name).onSnapshot(snapshot=>{
    apply(snapshot);BL.syncing.delete(name)
  },()=>{
    BL.syncing.add(name);
    toast('Shared world sync interrupted. Refresh if it does not reconnect.')
  });
  try{watch('blocks',s=>{s.docs.forEach(d=>{if(!d.exists)return;if(!d.id.startsWith('v2_'))return;const v=d.data(),k=d.id.slice(3),[x,y,z]=k.split('_').map(Number);if(![x,y,z].every(Number.isInteger)||typeof v.b!=='number'||!BT[v.b]&&v.b!==0)return;if(x<0||y<0||z<1||x>=BW||y>=BD||z>=BH)return;BL.W[bIdx(x,y,z)]=v.b;BL.edits[k]=v.b});BL.dirty=true});
    watch('pos',s=>{const active=new Set(s.docs.map(d=>d.id));for(const id in BL.others)if(!active.has(id))delete BL.others[id];s.docs.forEach(d=>{if(!d.exists||d.id===uid)return;const v=d.data();if(![v.x,v.y,v.z].every(Number.isFinite))return;const o=BL.others[d.id]||(BL.others[d.id]={rx:v.x,ry:v.y,rz:v.z});Object.assign(o,{x:v.x,y:v.y,z:v.z,f:v.f,yw:typeof v.yw==='number'?v.yw:null,n:String(v.n||'Player').slice(0,16),c:BCOL.includes(v.c)?v.c:'#3d8bea',t:v.t||0});const ar=String(v.ar||'0000').slice(0,4).split('').map(c=>'igc'.includes(c)?c:0);if(!o.L||o.L.c!==o.c||o.L.ar.join()!==ar.join())o.L={...bLookOf(o.c,o.n),ar}})});
    watch('hits',s=>s.docs.forEach(d=>{if(d.exists&&d.id!==uid)bReceiveHit(d.id,d.data())}));
    watch('chat',s=>{const all=[];s.docs.forEach(d=>{if(!d.exists)return;const v=d.data();(Array.isArray(v.m)?v.m:[]).forEach(m=>{if(m&&typeof m.x==='string')all.push({n:String(v.n||'Player').slice(0,16),x:m.x.slice(0,140),t:+m.t||0,me:d.id===uid})})});all.sort((a,b)=>a.t-b.t);BL.chat=all.slice(-40);bChatDraw()})}catch{toast('Could not connect to the shared world. Reload to retry.')}}
function bReceiveHit(id,v){
  if(v.to!==BL.uid||!Number.isFinite(v.t)||v.t<=Math.max(BL.tJoin,BL.hitSeen[id]||0))return;
  BL.hitSeen[id]=v.t;
  if(location.hash!=='#blocks'||document.hidden||Date.now()-v.t>8000)return;
  bHurt(Math.max(1,Math.min(8,+v.dmg||1)),'player',String(v.n||'A player').slice(0,16));
  if(Number.isFinite(+v.kx)&&Number.isFinite(+v.ky))bKnock(Math.max(-1,Math.min(1,+v.kx)),Math.max(-1,Math.min(1,+v.ky)))
}
document.addEventListener('visibilitychange',()=>{if(BL&&!document.hidden)BL.tJoin=Date.now()});

// Commit local costs and drops only after the server confirms the edit.
// Keep the held stack available but prevent overlapping inventory actions.
async function bEdit(changes,cost,commit){
  if(BL.editPending)return;
  if(BL.net&&(LB.ro||BL.syncing.has('blocks')))return toast('Wait for shared building access and world sync.');
  BL.editPending=true;
  try{
    if(BL.net){
      const rows=changes.map(([x,y,z,b])=>({id:`v2_${x}_${y}_${z}`,data:{b,t:Date.now()}}));
      try{
        if(LB.db.writeBlocks)await LB.db.writeBlocks(rows);
        else for(const row of rows)await LB.db.collection('blocks').doc(row.id).set(row.data)
      }catch{
        BL.mdown=false;
        toast('Could not confirm the block edit. Check the world before retrying.');
        return
      }
    }
    for(const [x,y,z,b] of changes){
      BL.W[bIdx(x,y,z)]=b;
      BL.edits[`${x}_${y}_${z}`]=b
    }
    BL.dirty=true;
    BL.en=Math.max(0,BL.en-cost);
    commit();
    bSave();bHud();sfx('click')
  }finally{BL.editPending=false}
}
function bPush(){if(!BL.net||LB.ro)return;const p=BL.p,now=Date.now(),yw=+(BL.fp?BL.yaw:(BL.myYaw||0)).toFixed(1),sig=[p.x.toFixed(1),p.y.toFixed(1),p.z.toFixed(1),yw].join();if(sig===BL.lastSent&&now-BL.lastPos<10000)return;if(now-BL.lastPos<600)return;BL.lastPos=now;BL.lastSent=sig;
  LB.db.collection('pos').doc(BL.uid).set({x:+p.x.toFixed(2),y:+p.y.toFixed(2),z:+p.z.toFixed(2),f:p.f,yw,ar:(BL.myL.ar||[]).map(c=>c||0).join(''),n:S.uname||'Player',c:BL.col,t:now}).catch(()=>{})}
/* --- inventory --- */
function bSpend(n,what){if(BL.en<n){bNoEnergy(what);return false}BL.en=Math.max(0,BL.en-n);bHud();return true}
function bNoEnergy(what){const now=Date.now();if(now-(BL.nw||0)<2500)return;BL.nw=now;toast(`Not enough energy to ${what}. Solve math problems to recharge ⚡`);const r=$('bRecharge');if(r){r.classList.remove('pulse');void r.offsetWidth;r.classList.add('pulse')}}
/* --- view --- */
function vBlocks(){ctxW=null;document.documentElement.dataset.style='teen';const v=$('v-blocks');bInit();BL.tJoin=Date.now();
  v.innerHTML=`<div class="gswitch"><button data-gs="ocean">🐬 Ocean Quest <small>ages 5 to 14</small></button><button class="on">⛏ Blocklands <small>Algebra 1 and up · multiplayer</small></button></div>
  <div class="bl${BL.fp?' fp':''}" id="blw"><canvas id="blc" tabindex="0" aria-label="Blocklands world. Use W A S D to move, click to mine, right-click to build."></canvas>
   <div class="bhud tl"><div class="ben" title="Energy is your health too: hits, running and actions use it"><b>⚡</b><div class="benbar"><i id="bEnBar"></i></div><span id="bEnTxt"></span></div><button class="bbtn rech" id="bRecharge">⚡ Recharge with math</button></div>
   <div class="bhud tr"><span class="bclock" id="bClock"></span><span class="bon" id="bOnline"></span><button class="bbtn" id="bView" title="Switch view (V)">${BL.fp?'🗺 Angled view':'👁 First person'}</button><button class="bbtn" id="bHelpB" title="How to play">?</button></div><div class="bhud mr"><button class="bbtn" id="bInvB" title="Inventory (E)">🎒 Bag</button><button class="bbtn" id="bCraftB" title="Crafting (C)">🛠 Craft</button><button class="bbtn" id="bShopB" title="Trading post">🪙 Shop</button><button class="bbtn" id="bAhB" title="Auction house (/ah)">🏛 Auction</button></div>
   <div class="bhotw"><div class="boff" id="bOff"></div><div class="bhot" id="bHot"></div></div><div class="bmode"><button id="bMode" class="bbtn">⛏ Mine</button><button class="bbtn" id="bJump">Jump</button></div>
   <div class="bchat" id="bChat"><div class="bmsgs" id="bMsgs"></div><form id="bChatF"><input id="bChatI" maxlength="140" placeholder="${BL.net&&!LB.ro?'Press T to chat':'Chat with the bots (sign in to chat with players)'}" aria-label="Chat message" autocomplete="off"><button class="bbtn">Send</button></form></div>
   <div class="bpanel" id="bPanel" hidden></div><div class="bdark" id="bDark"></div></div>
  <p class="mut" style="font-size:13px;margin-top:8px">First person: click the world to look around with the mouse (Esc frees the mouse), W A S D to move, Space to jump, hold left-click to mine at the crosshair, right-click to place. On touch screens, drag the left side to walk and the right side to look. Press V to switch to the angled view. 1 to 9 or the mouse wheel pick a hotbar slot. E opens your inventory, C opens crafting, F swaps your hand with your offhand, right-click armor or food to use it. T opens chat, and /ah opens the auction house. Every action costs ⚡ energy. Solve math problems to recharge.</p>`;
  v.querySelector('[data-gs]').onclick=()=>{S.gpick='ocean';save();go('game')};
  const cv=$('blc');BL.cv=cv;BL.ctx=cv.getContext('2d');bResize();bHud();bChatDraw();bBind();
  if(!BL.loop){const tick=t=>{if(location.hash!=='#blocks'||!$('blc')){BL.loop=null;bSave();return}BL.loop=requestAnimationFrame(tick);bStep(t)};BL.loop=requestAnimationFrame(tick)}
  if(BL.ko)bKOPanel();else if(!S.blSeen){S.blSeen=1;save();bHelp()}}
function bResize(){const cv=BL.cv,r=cv.parentNode.getBoundingClientRect(),dp=Math.min(2,devicePixelRatio||1);cv.width=Math.round(r.width*dp);cv.height=Math.round(r.height*dp);BL.dp=dp;BL.Z=Math.round(Math.min(2.4,Math.max(1.2,r.width/600))*4)/4*dp}
addEventListener('resize',()=>{if(BL&&BL.cv&&$('blc'))bResize()});
function bHud(){if(!$('bHot'))return;
  $('bEnBar').style.width=BL.en+'%';$('bEnTxt').textContent=Math.ceil(BL.en)+' / 100';$('bEnBar').parentNode.classList.toggle('low',BL.en<15);
  $('bHot').innerHTML=BL.sl.slice(0,9).map((s,i)=>bSlotHtml(s,'hs:'+i,i===BL.sel?'on':'').replace('</button>',`<small>${i+1}</small></button>`)).join('');
  $('bHot').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{BL.sel=+b.dataset.k.slice(3);bHud()});$('bOff').innerHTML=bSlotHtml(BL.off,'offh','');$('bOff').title='Offhand (F to swap)';
  const on=Object.values(BL.others).filter(o=>Date.now()-o.t<20000).length;$('bOnline').textContent=(BL.net?BL.syncing?.size?'Connecting…':`👥 ${on+1} online`:'👤 Solo')+` · 🤖 ${(BL.bots||[]).length} bots`}
function bChatDraw(){const m=$('bMsgs');if(!m)return;m.innerHTML=BL.chat.concat(BL.botChat||[]).sort((a,b)=>a.t-b.t).slice(-8).map(c=>`<p class="${c.me?'me':c.sys?'sys':c.bot?'bot':''}"><b>${esc(c.n)}:</b> ${esc(c.x)}</p>`).join('')||'<p class="sys">Say hi to other builders!</p>';m.scrollTop=m.scrollHeight}
async function bSendChat(txt){txt=txt.replace(/\s+/g,' ').trim().slice(0,140);if(!txt)return;if(txt[0]==='/')return bCmd(txt);const low=txt.toLowerCase().replace(/[^a-z]/g,'');if(BADW.some(b=>low.includes(b)))return toast('Please keep chat friendly.');
  if(!BL.net||LB.ro){BL.botChat.push({n:S.uname||'You',x:txt,t:Date.now(),me:true});bChatDraw();bBotHear(txt);return}bBotHear(txt);
  const now=Date.now();if(now-(BL.lastChat||0)<1500)return toast('Slow down a little!');BL.lastChat=now;BL.myChat=(BL.myChat||[]).concat({x:txt,t:now}).slice(-15);
  try{await LB.db.collection('chat').doc(BL.uid).set({n:S.uname||'Player',m:BL.myChat})}catch(e){toast('Message could not be sent. Check your connection and sign-in.')}}
function bBind(){const cv=BL.cv;
  const pt=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*BL.dp,(e.clientY-r.top)*BL.dp]};
  cv.onpointermove=e=>{if(BL.fp){if(e.pointerType==='mouse'){if(BL.locked||e.buttons)bLook(e.movementX||0,e.movementY||0)}else if(BL.drag){if(BL.drag[3]==='move'){const dx=e.clientX-BL.drag[0],dy=e.clientY-BL.drag[1];BL.touchMove=Math.hypot(dx,dy)>12?[dx,dy]:null}else{bLook((e.clientX-BL.drag[4])*1.6,(e.clientY-BL.drag[5])*1.6);BL.drag[4]=e.clientX;BL.drag[5]=e.clientY;if(Math.hypot(e.clientX-BL.drag[0],e.clientY-BL.drag[1])>10)BL.drag[6]=1}}return}
    BL.mouse=pt(e);if(BL.drag&&e.pointerType!=='mouse'){const dx=e.clientX-BL.drag[0],dy=e.clientY-BL.drag[1];BL.touchMove=Math.hypot(dx,dy)>18?[dx,dy]:null}};
  cv.onpointerdown=e=>{cv.focus();if(BL.fp){if(e.pointerType==='mouse'){if(!BL.locked&&cv.requestPointerLock){try{const q=cv.requestPointerLock();if(q&&q.catch)q.catch(()=>{})}catch(er){}}if(e.button===2)bPlace();else{BL.mdown=true;bAttack()}}else{const r=cv.getBoundingClientRect();BL.drag=[e.clientX,e.clientY,Date.now(),e.clientX-r.left<r.width*.4?'move':'look',e.clientX,e.clientY,0]}return}
    BL.mouse=pt(e);if(e.pointerType!=='mouse'){BL.drag=[e.clientX,e.clientY,Date.now()];return}if(e.button===2)bPlace();else{BL.mdown=true;bAttack()||null}};
  cv.onpointerup=e=>{BL.mdown=false;BL.mine=null;if(BL.drag){const tap=Date.now()-BL.drag[2]<300&&!BL.touchMove&&!BL.drag[6];BL.drag=null;BL.touchMove=null;if(tap){BL.mouse=pt(e);if(BL.tmode==='build')bPlace();else if(!bAttack()){BL.tapMine=Date.now()+1500;BL.mdown=true;setTimeout(()=>{if(BL.tapMine&&Date.now()>=BL.tapMine-20){BL.mdown=false;BL.tapMine=0}},1500)}}}};
  cv.onpointerleave=()=>{BL.mdown=false;BL.mine=null};cv.oncontextmenu=e=>e.preventDefault();
  cv.onkeydown=e=>{const k=e.key.toLowerCase();if(BL.ko){if(k!=='tab')e.preventDefault();return}if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','shift'].includes(k)){e.preventDefault();BL.keys[k]=true}if(/^[1-9]$/.test(k)){BL.sel=+k-1;bHud()}if(k==='e')bInvOpen('inv');if(k==='c')bInvOpen('craft');if(k==='f'&&!BL.editPending){const h=BL.sl[BL.sel];BL.sl[BL.sel]=BL.off;BL.off=h;bHud();bSave()}if(k==='/'){e.preventDefault();const ci=$('bChatI');ci.value='/';ci.focus()}if(k==='t'||k==='enter'){e.preventDefault();$('bChatI').focus()}if(k==='r')bRecharge();if(k==='v')bView()};
  cv.onwheel=e=>{e.preventDefault();BL.sel=(BL.sel+(e.deltaY>0?1:8))%9;bHud()};
  if(!BL.plc){BL.plc=1;document.addEventListener('pointerlockchange',()=>{BL.locked=!!BL.cv&&document.pointerLockElement===BL.cv})}
  $('bView').onclick=bView;
  cv.onkeyup=e=>{BL.keys[e.key.toLowerCase()]=false};cv.onblur=()=>{BL.keys={}};
  $('bRecharge').onclick=bRecharge;$('bCraftB').onclick=()=>bInvOpen('craft');$('bInvB').onclick=()=>bInvOpen('inv');$('bShopB').onclick=()=>bShop();$('bAhB').onclick=()=>bAH();$('bHelpB').onclick=bHelp;
  $('bMode').onclick=()=>{BL.tmode=BL.tmode==='build'?'mine':'build';$('bMode').textContent=BL.tmode==='build'?'🧱 Build':'⛏ Mine'};
  $('bJump').onclick=()=>{BL.wantJump=true};
  $('bChatF').onsubmit=e=>{e.preventDefault();const i=$('bChatI');bSendChat(i.value);i.value='';cv.focus()};
  $('bChatI').onkeydown=e=>{if(e.key==='Escape'){e.target.blur();cv.focus()}e.stopPropagation()};cv.focus()}
/* --- panels: recharge (math), crafting, help --- */
function bView(){BL.fp=!BL.fp;S.blView=BL.fp?'fp':'iso';save();if(!BL.fp&&document.pointerLockElement)document.exitPointerLock();const b=$('bView');if(b)b.textContent=BL.fp?'🗺 Angled view':'👁 First person';$('blw').classList.toggle('fp',BL.fp);BL.mdown=false;BL.mine=null;BL.cv.focus()}
function bPanel(html,force){if(BL.ko&&!force){const d=document.createElement('div');d.innerHTML=html;return d}if(BL.pmode)bInvReturn();if(document.pointerLockElement)document.exitPointerLock();BL.mdown=false;BL.keys={};const p=$('bPanel');p.hidden=false;p.className='bpanel';p.innerHTML=`<button class="bx" aria-label="Close">✕</button>`+html;p.querySelector('.bx').onclick=bClose;p.tabIndex=-1;p.onkeydown=e=>{const k=e.key.toLowerCase();if(e.target.tagName==='INPUT')return;if(BL.ko)return;if(k==='escape'||(k==='e'&&BL.pmode==='inv')||(k==='c'&&BL.pmode==='craft')){e.preventDefault();bClose()}};setTimeout(()=>{if(!p.hidden&&!p.contains(document.activeElement))p.focus()},0);return p}
function bClose(){if(BL.ko)return;if(BL.pmode){bInvReturn();bSave()}const p=$('bPanel');if(p){p.hidden=true;p.innerHTML='';p.className='bpanel'}if(BL.cv)BL.cv.focus()}
function bRecharge(){const ws=cur()>=5?[4,5]:cur()>=4?[3,4]:[3],W=WORLDS[ws[Math.floor(Math.random()*ws.length)]],lv=W.lv[Math.floor(Math.random()*W.lv.length)],q=lv.g(Math.random,Math.random()<.3,S.facts);
  const p=bPanel(`<h3>⚡ Recharge</h3><p class="mut">Each right answer gives +12 energy, plus +2 for every answer in your streak (up to +8). Streak: ${BL.streak}</p><small class="mut">${esc(W.n)} · ${esc(lv.t)}</small><div id="bq"></div>`);
  qView(p.querySelector('#bq'),q,ok=>{if(ok){BL.streak++;const g=12+Math.min(8,(BL.streak-1)*2);BL.en=Math.min(100,BL.en+g);toast(`+${g} energy ⚡`);dq&&dq('right')}else BL.streak=0;bHud();bSave();if(BL.en<100)bRecharge();else{toast('Energy full! Go build.',true);bClose()}},false,{manual:false})}
function bHelp(){bPanel(`<h3>Welcome to Blocklands</h3><ul class="bhelp"><li><b>Energy ⚡ is everything.</b> It is your health too. Walking drains it slowly, sprinting (hold Shift) drains it faster, and mining, building, crafting and swinging all cost some. Getting hit takes energy away.</li><li><b>Recharge by doing math.</b> Press ⚡ Recharge (or R). Each right answer gives +12 energy, and streaks give more. Food helps too: apple +6, meat +8, bread +10.</li><li><b>Lose a duel, do the math.</b> If another player or a bot drains your energy to zero, you must answer 5 math questions to get back in.</li><li><b>Mine and build.</b> Hold left-click to mine. Right-click places the selected block.</li><li><b>Animals and monsters.</b> Pigs, cows, sheep, chickens and rabbits roam the meadows by day and drop meat, wool, leather and feathers. At night Shamblers, Bone archers, Cave spiders and Gloomers come out. Light torches or stay inside the walls.</li><li><b>Villagers trade.</b> Right-click a villager in town. Mira the librarian sells enchanted books: put a book and a tool or armor in the crafting grid to enchant it.</li><li><b>Multiplayer.</b> Everyone who opens this site shares one world. Be kind!</li><li><b>Practice bots 🤖.</b> PixelPanda, NovaBuilds, Mathlete42 and CraftyKai are pretend players. Say hi, or ask them a sum like 12*7.</li><li><b>Keys.</b> WASD move, Shift sprint, Space jump, E inventory, C crafting, F offhand, R recharge, V view, / commands.</li></ul><button class="btn">Let's build</button>`).querySelector('.btn').onclick=bClose}
/* --- actions --- */
function bPick(){if(BL.fp)return bPickFP();if(!BL.mouse)return null;const[mx,my]=BL.mouse,{cx,cy,Z}=BL.cam,sx=(mx-cx)/Z,sy=(my-cy)/Z;
  const u=sx/16;let z=BL.maxZ-.001,v=(sy+z*16)/8,X=(u+v)/2,Y=(v-u)/2,prev=null;
  for(let i=0;i<BL.maxZ*25;i++){const x=Math.floor(X),y=Math.floor(Y),zz=Math.floor(z);if(zz<0)break;const b=bCut(x,y,zz)?0:bGet(x,y,zz);
    if(b&&!BT[b].liquid&&!(BT[b].deco&&prev===null&&false)){const d=BT[b].deco;return{x,y,z:zz,b,px:prev?prev[0]:x,py:prev?prev[1]:y,pz:prev?prev[2]:zz+1,deco:d}}
    if(!prev||prev[0]!==x||prev[1]!==y||prev[2]!==zz)prev=[x,y,zz];X-=.04;Y-=.04;z-=.04}return null}
function bCut(x,y,z){const P=BL.p,pz=Math.floor(P.z+.01),d=(x+y)-(Math.floor(P.x)+Math.floor(P.y));return z>=pz+2&&d>=-1&&d<=18&&Math.abs((x-y)-(Math.floor(P.x)-Math.floor(P.y)))<=Math.max(3,d*.7)}
function bReach(t){const p=BL.p;return Math.hypot(t.x+.5-p.x,t.y+.5-p.y,(t.z+.5-p.z)*.7)<=5.5}
function bAttack(){if(BL.ko||BL.editPending)return true;if(!BL.fp&&!BL.mouse)return false;for(const m of BL.mobs){const h=bMobH(m);if(BL.fp?bAimAtH(m,h*.55):bIsoAim(m,Math.max(12,h*16)))return bHitMob(m)}return bPvp()}
function bPlace(){if(BL.ko||BL.editPending||BL.pmode)return;const vv=bVillAt();if(vv)return bTrade(vv);const h=bHeld();if(!h)return;const I=bInfo(h.id);
  if(I.kind==='armor'){const old=BL.arm[I.slot];BL.arm[I.slot]=h;BL.sl[BL.sel]=old;bArmLook();sfx('coin');toast(`You put on the ${blName(h.id).toLowerCase()}.`);bHud();return bSave()}
  if(I.kind==='food'){if(BL.en>=100)return toast('Your energy is already full.');h.n--;if(h.n<=0)BL.sl[BL.sel]=null;BL.en=Math.min(100,BL.en+I.en);toast(`+${I.en} energy ⚡`);sfx('right');bHud();return bSave()}
  if(I.kind!=='block')return;const id=h.id,t=bPick();if(!t||!bReach(t))return;
  if(BT[t.b].deco)return;const X=t.px,Y=t.py,z=t.pz;if(z>=BH||z<1||X<0||Y<0||X>=BW||Y>=BD)return;const cb=bGet(X,Y,z);if(cb&&!BT[cb].liquid)return;if(BT[id].deco&&!bSolid(bGet(X,Y,z-1)))return toast('Put that on top of a solid block.');
  const p=BL.p;if(bSolid(id)&&X<p.x+BPR&&X+1>p.x-BPR&&Y<p.y+BPR&&Y+1>p.y-BPR&&z<p.z+BPH&&z+1>p.z)return;
  if(BL.en<1)return bNoEnergy('build');
  const slot=BL.sel;
  return bEdit([[X,Y,z,id]],1,()=>{if(--h.n<=0)BL.sl[slot]=null})
}
const BPICKB=new Set([3,4,10,11,12,13,15,16,19,20,24]),BAXEB=new Set([5,6,7,22,27]),BSHOVB=new Set([1,2,8,25,26,29,28]);
function bMineStep(dt){if(!BL.mdown||BL.ko||BL.editPending||BL.pmode){BL.mine=null;return}const t=bPick();if(!t||!bReach(t)||t.b===14){BL.mine=null;return}const B=BT[t.b];
  if(!BL.mine||BL.mine.x!==t.x||BL.mine.y!==t.y||BL.mine.z!==t.z)BL.mine={...t,p:0};
  const h=bHeld(),I=h&&bInfo(h.id),want=BPICKB.has(t.b)?'pick':BAXEB.has(t.b)?'axe':BSHOVB.has(t.b)?'shov':null,ptier=bTier('pick');
  if((B.tier||0)>ptier){if(!BL.mine.warned){BL.mine.warned=1;toast(B.tier===1?'Hold a pickaxe to mine that.':B.tier===2?'Hold a stone pickaxe or better for iron.':'Hold an iron pickaxe or better for that.')}return}
  const sp=(I&&I.tool&&I.kind===want?[1,2,4,6,9][I.tier]:want==='pick'?.35:1)*(1+.5*bEnLv(h,'eff'));BL.mine.p+=dt*sp/B.h;
  if(BL.mine.p<1)return;
  const cost=Math.min(5,Math.max(1,Math.ceil(B.h*1.5)));
  if(BL.en<cost){BL.mine.p=.99;return bNoEnergy('mine')}
  BL.mine=null;
  const changes=[[t.x,t.y,t.z,0]],above=bGet(t.x,t.y,t.z+1);
  if(above&&BT[above].deco)changes.push([t.x,t.y,t.z+1,0]);
  return bEdit(changes,cost,()=>{
    if(I&&I.tool)bWear(h);
    const d=B.drop??t.b;
    if(t.b===6){if(Math.random()<.12)bAdd('apple')}
    else if(d!==0){
      bAdd(d);
      if(typeof d==='string'&&Math.random()<bEnLv(h,'luck')*.33){bAdd(d);toast('Lucky! Extra '+blName(d).toLowerCase())}
    }
    if(changes.length>1)bAdd(above)
  })
}
/* --- simulation --- */
const bDay=()=>{const c=(Date.now()/1000)%480/480;return c};
const bNight=()=>{const c=bDay();return c<.55?0:c<.62?(c-.55)/.07:c<.93?1:(1-c)/.07};
function bStep(t){const dt=Math.min(.05,(t-BL.t)/1000);BL.t=t;const p=BL.p,k=BL.keys;
  if($('bPanel')&&!$('bPanel').hidden&&!BL.mdown){}
  let mx=0,my=0;if(k.w||k.arrowup){mx-=1;my-=1}if(k.s||k.arrowdown){mx+=1;my+=1}if(k.a||k.arrowleft){mx-=1;my+=1}if(k.d||k.arrowright){mx+=1;my-=1}
  if(BL.touchMove){const[dx,dy]=BL.touchMove;mx+=dx/16+dy/8;my+=dy/8-dx/16}
  if(BL.fp){let fw=(k.w?1:0)-(k.s?1:0),st=(k.d?1:0)-(k.a?1:0);if(BL.touchMove){st+=Math.max(-1,Math.min(1,BL.touchMove[0]/40));fw+=Math.max(-1,Math.min(1,-BL.touchMove[1]/40))}
    mx=Math.cos(BL.yaw)*fw+Math.sin(BL.yaw)*st;my=Math.sin(BL.yaw)*fw-Math.cos(BL.yaw)*st;if(k.arrowleft)BL.yaw+=2.2*dt;if(k.arrowright)BL.yaw-=2.2*dt;if(k.arrowup)BL.pitch=Math.min(1.45,BL.pitch+1.6*dt);if(k.arrowdown)BL.pitch=Math.max(-1.45,BL.pitch-1.6*dt)}
  if(BL.ko){mx=0;my=0}const m=Math.hypot(mx,my);BL.moving=!!m;const spr=!!(k.shift&&BL.en>0&&m);BL.sprint=spr;if(m){BL.myYaw=Math.atan2(my,mx);const inW=BT[bGet(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z+.01))]?.liquid;BL.en=Math.max(0,BL.en-dt*(spr?1.1:.4));const sp=(inW?2.2:BL.en<=0?2.4:spr?6.4:4.2)*dt/m;bMove(mx*sp,0);bMove(0,my*sp);p.f=mx-my>=0?1:-1}
  if(BL.kb){bMove(BL.kb[0]*dt,BL.kb[1]*dt);BL.kb[0]*=.82;BL.kb[1]*=.82;if(Math.abs(BL.kb[0])+Math.abs(BL.kb[1])<.2)BL.kb=null}
  bVert(dt,k);if((BL.ahT=(BL.ahT||0)+dt)>5){BL.ahT=0;bAhTick()}
  if(p.z<-5){p.x=BSPX;p.y=BSPY;p.z=BL.top(Math.floor(BSPX),Math.floor(BSPY))}
  bMineStep(dt);bMobs(dt);bVills(dt);bBots(dt);
  Object.values(BL.others).forEach(o=>{const a=Math.min(1,dt*8);o.mv=Math.hypot(o.x-o.rx,o.y-o.ry)>.04;o.rx+=(o.x-o.rx)*a;o.ry+=(o.y-o.ry)*a;o.rz+=(o.z-o.rz)*a});
  if((BL.hudT=(BL.hudT||0)+dt)>.5){BL.hudT=0;bHud();const c=bDay(),hh=Math.floor((c*24+6)%24);$('bClock').textContent=(bNight()>.5?'🌙 ':'☀️ ')+`${(hh%12)||12}:00 ${hh<12?'AM':'PM'}`;bPush()}
  bDraw()}
/* ===== creatures: peaceful animals by day, hostile mobs at night (original designs) ===== */
const BMOB={pig:{n:'Pig',hp:8,sp:1.1,peace:1,drop:[['meat',1,2]]},cow:{n:'Cow',hp:10,sp:.9,peace:1,drop:[['meat',1,2],['leather',0,2]]},sheep:{n:'Sheep',hp:8,sp:1,peace:1,drop:[['wool',1,3],['meat',0,1]]},chicken:{n:'Chicken',hp:4,sp:1.3,peace:1,drop:[['feather',1,2],['meat',0,1]]},rabbit:{n:'Rabbit',hp:3,sp:2.2,peace:1,drop:[['leather',0,1],['meat',0,1]]},
  shambler:{n:'Shambler',hp:20,sp:1.5,dmg:3,drop:[['bone',0,2],['coal',0,1]]},archer:{n:'Bone archer',hp:16,sp:1.6,dmg:2.5,ranged:1,drop:[['bone',1,2],['string',0,1]]},spider:{n:'Cave spider',hp:14,sp:2.7,dmg:2.5,climb:1,drop:[['string',1,2]]},gloomer:{n:'Gloomer',hp:10,sp:1.7,dmg:2,drop:[['coal',0,2]]}};
const BPEACE=['pig','cow','sheep','chicken','rabbit'],BHOST=['shambler','archer','spider','gloomer'];
const bInTown=(x,y)=>x>=27&&x<=69&&y>=33&&y<=73;
function bWalk(m,dx,dy,climb){const nx=m.x+dx,ny=m.y+dy,z=Math.floor(m.z+.01),X=Math.floor(nx),Y=Math.floor(ny);if(X<1||Y<1||X>=BW-1||Y>=BD-1)return false;
  const free=zz=>!bSolid(bGet(X,Y,zz))&&!bSolid(bGet(X,Y,zz+1));if(free(z)){m.x=nx;m.y=ny;return true}if(free(z+1)&&!bSolid(bGet(Math.floor(m.x),Math.floor(m.y),z+2))){m.x=nx;m.y=ny;m.z=z+1;return true}if(climb&&free(z+2)){m.x=nx;m.y=ny;m.z=z+2;return true}return false}
function bFall(m,dt){const z=Math.floor(m.z+.01);if(m.z>1&&!bSolid(bGet(Math.floor(m.x),Math.floor(m.y),Math.ceil(m.z-.01)-1))){m.z=Math.max(z-1,m.z-dt*7);if(bSolid(bGet(Math.floor(m.x),Math.floor(m.y),Math.floor(m.z))))m.z=Math.floor(m.z)+1}if(BT[bGet(Math.floor(m.x),Math.floor(m.y),Math.floor(m.z))]?.liquid)m.z+=dt*2}
function bSpawnAt(k,x,y){const z=BL.top(x,y);const D=BMOB[k];BL.mobs.push({k,x:x+.5,y:y+.5,z,hp:D.hp,hit:0,cd:1+Math.random(),ph:Math.random()*6,yaw:Math.random()*6.28,mv:false,wait:Math.random()*3,flee:0})}
function bMobs(dt){const n=bNight(),p=BL.p;
  BL.mobs=BL.mobs.filter(m=>{if(m.dead)return false;const D=BMOB[m.k];if(!D)return false;const d=Math.hypot(m.x-p.x,m.y-p.y);if(D.peace)return d<44;return d<44&&!(n<.2&&Math.random()<dt*.4)});
  const nP=BL.mobs.filter(m=>BMOB[m.k].peace).length,nH=BL.mobs.length-nP;
  if(n<.5&&nP<8&&Math.random()<dt*.6){const a=Math.random()*6.28,d=12+Math.random()*12,x=Math.floor(p.x+Math.cos(a)*d),y=Math.floor(p.y+Math.sin(a)*d);
    if(x>2&&y>2&&x<BW-3&&y<BD-3&&!bInTown(x,y)){const z=BL.top(x,y);if(z>SEA+1&&bGet(x,y,z-1)===1){const k=BPEACE[Math.floor(Math.random()*BPEACE.length)],c=1+Math.floor(Math.random()*3);for(let i=0;i<c;i++){const xx=x+i%2,yy=y+(i>>1);if(bGet(xx,yy,BL.top(xx,yy)-1)===1)bSpawnAt(k,xx,yy)}}}}
  if(n>.6&&nH<5&&Math.random()<dt*.22){const a=Math.random()*6.28,d=10+Math.random()*7,x=Math.floor(p.x+Math.cos(a)*d),y=Math.floor(p.y+Math.sin(a)*d);
    if(x>2&&y>2&&x<BW-3&&y<BD-3){const z=BL.top(x,y);if(z>SEA&&!bLitAt(x,y,z))bSpawnAt(BHOST[Math.floor(Math.random()*BHOST.length)],x,y)}}
  BL.mobs.forEach(m=>{const D=BMOB[m.k],dx=p.x-m.x,dy=p.y-m.y,d=Math.hypot(dx,dy)||.01;m.hit=Math.max(0,m.hit-dt*20);m.cd-=dt;let vx=0,vy=0,sp=D.sp;
    if(m.kx){if(!bWalk(m,m.kx*dt,m.ky*dt,1)){m.kx=0;m.ky=0}m.kx*=.85;m.ky*=.85;if(Math.abs(m.kx)+Math.abs(m.ky)<.2)m.kx=m.ky=0}
    if(D.peace){if(m.flee>0){m.flee-=dt;vx=-dx/d;vy=-dy/d;sp*=2.2}else{m.wait-=dt;if(m.wait<=0){if(m.tx==null||Math.random()<.4){m.tx=m.x+(Math.random()-.5)*8;m.ty=m.y+(Math.random()-.5)*8;m.wait=2+Math.random()*3}else{m.tx=null;m.wait=1+Math.random()*4}}
      if(m.tx!=null){const ex=m.tx-m.x,ey=m.ty-m.y,l=Math.hypot(ex,ey);if(l<.3)m.tx=null;else{vx=ex/l;vy=ey/l}}}}
    else if(d<15&&!BL.ko){if(D.ranged){if(d<5){vx=-dx/d;vy=-dy/d}else if(d>8){vx=dx/d;vy=dy/d}else{vx=-dy/d*.6;vy=dx/d*.6}m.yaw=Math.atan2(dy,dx);
        if(m.cd<=0&&d<14){m.cd=2;const tz=p.z+1.2-(m.z+1.5),fl=d/14;(BL.arrows=BL.arrows||[]).push({x:m.x,y:m.y,z:m.z+1.5,vx:dx/fl,vy:dy/fl,vz:tz/fl+3.5*fl,t:0})}}
      else if(d>1){vx=dx/d;vy=dy/d}
      if(!D.ranged&&d<1.2&&Math.abs(m.z-p.z)<1.5&&m.cd<=0){m.cd=1.1;bHurt(D.dmg,'mob',D.n);bKnock(dx/d,dy/d)}}
    m.mv=!!(vx||vy);if(m.mv){if(!(D.ranged&&d>=5&&d<=8&&!m.flee))m.yaw=Math.atan2(vy,vx);m.ph+=dt*sp*5;if(!bWalk(m,vx*sp*dt,vy*sp*dt,D.climb)&&D.peace)m.tx=null}else if(m.k==='gloomer')m.ph+=dt*3;bFall(m,dt)});
  (BL.arrows||[]).forEach(a=>{a.t+=dt;a.vz-=7*dt;a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=a.vz*dt;if(bSolid(bGet(Math.floor(a.x),Math.floor(a.y),Math.floor(a.z))))a.dead=1;
    else if(Math.abs(a.x-p.x)<.45&&Math.abs(a.y-p.y)<.45&&a.z>p.z&&a.z<p.z+1.9){a.dead=1;bHurt(2.5,'mob','Bone archer')}});BL.arrows=(BL.arrows||[]).filter(a=>!a.dead&&a.t<3)}
function bMobH(m){return bModelOf({mob:1,k:m.k}).hb}
function bHitMob(m){if(!bSpend(1,'attack'))return true;const D=BMOB[m.k],dx=m.x-BL.p.x,dy=m.y-BL.p.y,l=Math.hypot(dx,dy)||1;m.hp-=bSword();bWear(bHeld());m.hit=6;m.kx=dx/l*5;m.ky=dy/l*5;sfx('hit');if(D.peace)m.flee=4;
  if(m.hp<=0){m.dead=true;const got=[];D.drop.forEach(([id,a,b])=>{let c=a+Math.floor(Math.random()*(b-a+1));if(c>0){bAdd(id,c);got.push(`${c} ${blName(id).toLowerCase()}`)}});if(!D.peace){S.coins+=1;save();top()}toast(`${D.n} defeated!${got.length?' You got '+got.join(', ')+'.':''}`);bSave()}return true}
/* ===== villagers and trades ===== */
const BVILL=[['librarian','Mira',44,57,'#e8b48a',0],['smith','Oskar',52,57,'#c68a5e',1],['farmer','Fenna',44,63,'#f1c9a5',0],['mason','Bram',52,63,'#8d5a3b',1],['shepherd','Lotte',48,55,'#e8b48a',0]];
const BTRADE={librarian:[[{c:30},'book_eff'],[{c:30},'book_sharp'],[{c:35},'book_unb'],[{c:35},'book_prot'],[{c:45},'book_luck'],[{leather:3,feather:2},'book_unb'],[{wool:4,string:2},'book_prot']],
  smith:[[{coal:4},{c:6}],[{rawiron:3},{c:12}],[{c:40},'pick3'],[{c:40},'sword3'],[{c:60},'chest_i'],[{gem:2,iron:2},'sword4'],[{c:12},'repair']],
  farmer:[[{c:6},'bread',3],[{c:8},'apple',4],[{30:8},{c:6}],[{c:10},'meat',3],[{feather:4},{c:6}]],
  mason:[[{c:12},20,16],[{c:12},23,16],[{c:10},15,8],[{c:14},21,16],[{4:16},{c:5}]],
  shepherd:[[{wool:4},{c:8}],[{leather:3},{c:9}],[{bone:4},{c:6}],[{string:3},{c:5}],[{c:8},31,2],[{c:10},28,4]]};
function bVillInit(){BL.vill=BVILL.map(([prof,n,x,y,skin,beard])=>({prof,n,hx:x+.5,hy:y+.5,x:x+.5,y:y+.5,z:BL.top(x,y),skin,beard,yaw:Math.PI/2,wait:Math.random()*3,ph:0}))}
function bVills(dt){const p=BL.p;(BL.vill||[]).forEach(v=>{const dx=p.x-v.x,dy=p.y-v.y,d=Math.hypot(dx,dy);v.mv=false;
  if(d<4){v.yaw=Math.atan2(dy,dx);v.tx=null;bFall(v,dt);return}v.wait-=dt;if(v.wait<=0){v.wait=2+Math.random()*4;v.tx=v.tx==null?v.hx+(Math.random()-.5)*5:null;v.ty=v.hy+(Math.random()-.5)*5}
  if(v.tx!=null){const ex=v.tx-v.x,ey=v.ty-v.y,l=Math.hypot(ex,ey);if(l<.3)v.tx=null;else{v.yaw=Math.atan2(ey,ex);v.mv=true;v.ph+=dt*4;if(!bWalk(v,ex/l*.8*dt,ey/l*.8*dt))v.tx=null}}bFall(v,dt)})}
function bVillAt(){for(const v of BL.vill||[]){if(BL.fp?bAimAtH(v,1.2):bIsoAim(v,34))return v}return null}
const bCostTxt=c=>Object.entries(c).map(([k,n])=>k==='c'?`🪙 ${n}`:`${n}× ${esc(blName(bN(k)))}`).join(' + ');
const bCostIcons=c=>Object.entries(c).map(([k,n])=>k==='c'?`<span class="tcoin">🪙${n}</span>`:`<span class="tit"><img src="${bIcon(bN(k))}" alt="">${n>1?`<b>${n}</b>`:''}</span>`).join('');
function bTrade(v){if(BL.editPending)return toast('Finishing block edit…');const T=BTRADE[v.prof],P=BPROF[v.prof];
  const rows=T.map((t,i)=>{const[cost,out,n=1]=t,ok=Object.entries(cost).every(([k,c])=>k==='c'?S.coins>=c:bHas(k,c));const outH=out==='repair'?`<span class="tit">🔧</span>`:typeof out==='object'?bCostIcons(out):`<span class="tit"><img src="${bIcon(bN(out))}" alt="">${n>1?`<b>${n}</b>`:''}</span>`;
    const outT=out==='repair'?'Repair the tool in your hand':typeof out==='object'?bCostTxt(out):`${n>1?n+'× ':''}${blName(bN(out))}`;
    return`<div class="trow${ok?'':' no'}"><div class="tgive">${bCostIcons(cost)}</div><span class="tarr">➜</span><div class="tget">${outH}</div><div class="tname"><b>${esc(outT)}</b><small>for ${esc(bCostTxt(cost))}</small></div><button class="btn sm" data-tr="${i}" ${ok?'':'disabled'}>Trade</button></div>`}).join('');
  const hi={librarian:'Books hold old magic. Put one on a tool in the crafting grid.',smith:'Good steel never lets you down.',farmer:'Fresh food keeps your energy up!',mason:'Stone lasts forever, friend.',shepherd:'My sheep are the fluffiest in the land.'}[v.prof];
  const p=bPanel(`<div class="vhead"><canvas id="bVc" width="72" height="96"></canvas><div><h3>${esc(v.n)} the ${esc(P[0])}</h3><p class="mut">"${esc(hi)}"</p><p><b>🪙 ${S.coins} coins</b></p></div></div><div class="trades">${rows}</div>`);
  const c=p.querySelector('#bVc');if(c){const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(bIsoBody({vill:1,prof:v.prof,skin:v.skin,beard:v.beard,yw:Math.PI/4+.35,mv:0}),32,62,64,90,0,0,72,101)}
  p.querySelectorAll('[data-tr]').forEach(b=>b.onclick=()=>{const[cost,out,n=1]=T[+b.dataset.tr];if(!Object.entries(cost).every(([k,c])=>k==='c'?S.coins>=c:bHas(k,c)))return;
    if(out==='repair'){const h=bHeld(),I=h&&bInfo(h.id);if(!h||!I.dur)return toast('Hold a tool or armor piece first.');if(h.d>=I.dur)return toast('That is already in perfect shape.');h.d=I.dur}
    Object.entries(cost).forEach(([k,c])=>{if(k==='c')S.coins-=c;else bTake(k,c)});
    if(out!=='repair'){if(typeof out==='object')Object.entries(out).forEach(([k,c])=>{if(k==='c')S.coins+=c;else bAdd(k,c)});else bAdd(out,n)}
    save();top();sfx('coin');toast(`Traded with ${v.n}!`);bSave();bHud();bTrade(v)})}
/* ===== enchanted books ===== */
const BENCH={eff:['Efficiency','mines faster'],sharp:['Sharpness','hits harder'],unb:['Unbreaking','wears out slower'],prot:['Protection','takes less energy from hits'],luck:['Lucky','finds extra ore']};
const bEnFits=(k,I)=>k==='unb'?!!I.dur:k==='prot'?I.kind==='armor':k==='eff'?['pick','axe','shov'].includes(I.kind):k==='sharp'?['sword','axe'].includes(I.kind):k==='luck'?I.kind==='pick':false;
const bEnOk=en=>{if(!en||typeof en!=='object'||Array.isArray(en))return undefined;const o={};Object.keys(BENCH).forEach(k=>{const v=en[k]|0;if(v>=1&&v<=3)o[k]=v});return Object.keys(o).length?o:undefined};
const bEnLv=(s,k)=>s&&s.en&&s.en[k]||0;
const bEnTxt=en=>Object.entries(en||{}).map(([k,v])=>BENCH[k][0]+' '+['','I','II','III'][v]).join(', ');
function bEnchMatch(){const g=(BL.cg||[]).filter(Boolean);if(g.length!==2)return null;const bk=g.find(s=>/^book_/.test(s.id)),it=g.find(s=>s!==bk);if(!bk||!it)return null;const k=bk.id.slice(5),I=bInfo(it.id);if(!bEnFits(k,I))return null;const lv=bEnLv(it,k);if(lv>=3)return null;
  return{it,bk,out:{id:it.id,n:1,d:it.d,en:{...(it.en||{}),[k]:lv+1}}}}
/* ===== knocked out: energy hit zero ===== */
function bKO(src,who){if(BL.ko)return;BL.en=0;BL.kb=null;const p=BL.p;
  if(src==='player'||src==='bot'){BL.ko=5;bSys(`${who||'Someone'} won a duel against ${S.uname||'you'}`);bSave();bKOPanel()}
  else{p.x=BSPX;p.y=BSPY;p.z=BL.top(Math.floor(BSPX),Math.floor(BSPY));p.vz=0;BL.en=30;BL.prot=Date.now()+5000;toast(src==='fall'?'You ran out of energy from that fall and woke up at spawn.':`The ${who||'creature'} wore you out! You woke up at spawn with 30 energy.`,true);bSave();bHud()}}
function bKOPanel(){if(!BL.ko||!$('bPanel'))return;const ws=cur()>=5?[4,5]:cur()>=4?[3,4]:[3],W=WORLDS[ws[Math.floor(Math.random()*ws.length)]],lv=W.lv[Math.floor(Math.random()*W.lv.length)],q=lv.g(Math.random,Math.random()<.3,S.facts),done=5-BL.ko;
  const p=bPanel(`<h3>💫 You lost the duel</h3><p class="mut">Your energy ran out. Answer 5 math questions correctly to get back into the game.</p><div class="kodots">${[0,1,2,3,4].map(i=>`<i class="${i<done?'on':''}"></i>`).join('')}</div><small class="mut">${esc(W.n)} · ${esc(lv.t)}</small><div id="bq"></div>`,true);const x=p.querySelector('.bx');if(x)x.remove();
  qView(p.querySelector('#bq'),q,ok=>{if(ok){BL.ko--;dq&&dq('right')}bSave();if(BL.ko>0)return bKOPanel();BL.ko=0;const P=BL.p;P.x=BSPX;P.y=BSPY;P.z=BL.top(Math.floor(BSPX),Math.floor(BSPY));P.vz=0;BL.en=50;BL.prot=Date.now()+5000;bSave();bClose();bHud();toast('You\'re back! 50 energy and 5 seconds of protection.',true)},false,{manual:false})}
function bLitAt(x,y,z){for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)for(let l=-2;l<=2;l++){const b=bGet(x+i,y+j,z+l);if(b&&BT[b].light)return true}return false}
/* ===== Blocklands items: tools, armor, food (original pixel art) ===== */
const BTN=['','Wooden','Stone','Iron','Crystal'],BKN={pick:'pickaxe',axe:'axe',shov:'shovel',sword:'sword'},BAN={helm:'Helmet',chest:'Chestplate',legs:'Leggings',boots:'Boots'},BAM={i:'Iron',g:'Gold',c:'Crystal'},BAC={i:'#c9ced6',g:'#f2c94c',c:'#4fe0f0'};
const BARMP={i:[2,6,5,2],g:[2,5,3,1],c:[3,8,6,3]},BARMD={i:200,g:110,c:520},BTOOLD=[0,60,130,250,1500],BASL=['helm','chest','legs','boots'];
const bN=id=>typeof id==='string'&&/^\d+$/.test(id)?+id:id;
function bInfo(id){id=bN(id);if(typeof id==='number')return{kind:'block'};let m=/^(pick|axe|shov|sword)([1-4])$/.exec(id);if(m)return{kind:m[1],tool:1,tier:+m[2],dur:BTOOLD[+m[2]]};
  m=/^(helm|chest|legs|boots)_([igc])$/.exec(id);if(m){const s=BASL.indexOf(m[1]);return{kind:'armor',slot:s,mat:m[2],pts:BARMP[m[2]][s],dur:Math.round(BARMD[m[2]]*[.8,1.2,1.1,.9][s])}}
  if(id==='apple')return{kind:'food',en:6};if(id==='bread')return{kind:'food',en:10};if(id==='meat')return{kind:'food',en:8};if(/^book_/.test(id))return{kind:'book',ench:id.slice(5)};return{kind:'mat'}}
const BITEM={coal:'Coal',rawiron:'Raw iron',iron:'Iron bar',gold:'Gold bar',gem:'Crystal',stick:'Stick',apple:'Apple',bread:'Bread',meat:'Cooked meat',leather:'Leather',wool:'Wool',feather:'Feather',bone:'Bone',string:'String',book_eff:'Book: Efficiency',book_sharp:'Book: Sharpness',book_unb:'Book: Unbreaking',book_prot:'Book: Protection',book_luck:'Book: Lucky'};
for(let t=1;t<=4;t++)for(const k in BKN)BITEM[k+t]=BTN[t]+' '+BKN[k];for(const s in BAN)for(const m in BAM)BITEM[s+'_'+m]=BAM[m]+' '+BAN[s].toLowerCase();
const bValidId=id=>{id=bN(id);return typeof id==='number'?Number.isInteger(id)&&id>0&&id<BT.length:Object.prototype.hasOwnProperty.call(BITEM,id)};
const BMAT=['',7,4,'iron','gem'];
const BREC=[['Planks ×4',{7:4},{5:1}],['Sticks ×4',{stick:4},{7:2}],['Torches ×4',{17:4},{stick:1,coal:1}],['Iron bar',{iron:1},{rawiron:1,coal:1}],['Glass ×2',{15:2},{8:2,coal:1}],['Brick ×2',{16:2},{4:2,8:1}],['Lantern',{19:1},{iron:1,17:1}],['Bread',{bread:1},{30:3}],
 ['Stone bricks ×4',{20:4},{4:4}],['Plaster ×4',{21:4},{8:2,4:1}],['Dark beam ×2',{22:2},{5:1,coal:1}],['Roof tiles ×4',{23:4},{16:2}],['Slate ×4',{24:4},{4:3,coal:1}],['Hay bale',{28:1},{30:4}]];
for(let t=1;t<=4;t++){const m=BMAT[t];BREC.push([BITEM['pick'+t],{['pick'+t]:1},{[m]:3,stick:2}],[BITEM['axe'+t],{['axe'+t]:1},{[m]:3,stick:2}],[BITEM['shov'+t],{['shov'+t]:1},{[m]:1,stick:2}],[BITEM['sword'+t],{['sword'+t]:1},{[m]:2,stick:1}])}
for(const m of['i','g','c']){const mt={i:'iron',g:'gold',c:'gem'}[m];BASL.forEach((s,i)=>BREC.push([BITEM[s+'_'+m],{[s+'_'+m]:1},{[mt]:[5,8,7,4][i]}]))}
const BPRICE={meat:3,leather:4,wool:3,feather:2,bone:2,string:2,book_eff:15,book_sharp:15,book_unb:17,book_prot:17,book_luck:22,coal:3,rawiron:5,iron:8,gold:12,gem:25,stick:0,apple:4,bread:6,1:1,2:1,3:1,4:1,5:2,7:1,8:1,15:2,16:2,17:1,18:1,19:6,20:2,21:2,22:3,23:2,24:2,25:1,26:1,28:5,29:1,30:2,31:4};
function bValue(s){if(!s)return 0;const I=bInfo(s.id);let v;if(I.tool)v=[0,3,6,20,60][I.tier]*({sword:.8,shov:.5}[I.kind]||1);else if(I.kind==='armor')v={i:[35,55,50,30],g:[50,80,70,40],c:[100,160,140,80]}[I.mat][I.slot];else v=BPRICE[s.id]??1;if(s.d!=null&&I.dur)v*=Math.max(.1,s.d/I.dur);return Math.max(0,Math.round(v))}
/* --- item icons: drawn pixel by pixel on an 18x18 grid, then outlined --- */
const BTP={1:['#5e4026','#8a6538','#b88f53','#d8b47a'],2:['#4a4e56','#6f747c','#959aa2','#c0c4ca'],3:['#7d838c','#b9bec6','#e2e6ec','#ffffff'],4:['#0f8a9c','#2bc7e0','#7af2ff','#e0feff'],g:['#a07810','#d9a820','#ffd84a','#fff3b0']};
function bItemCanvas(id){const k=document.createElement('canvas');k.width=k.height=18;const x=k.getContext('2d'),P=(i,j,c)=>{if(i<0||j<0||i>15||j>15)return;x.fillStyle=c;x.fillRect(i+1,j+1,1,1)};
  const line=(x0,y0,x1,y1,c)=>{let dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1,e=dx+dy;for(;;){P(x0,y0,c);if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx}if(e2<=dx){e+=dx;y0+=sy}}};
  const handle=(x1,y1)=>{line(1,15,x1,y1,'#8a6538');line(2,15,x1+1,y1,'#5e4026');P(1,14,'#b88f53')};
  const I=bInfo(id);
  if(I.tool){const C=BTP[I.tier];
    if(I.kind==='pick'){handle(11,5);for(let t=-1;t<=1.001;t+=.05){const px=11+t*3.6+(1-t*t)*1.3,py=4+t*3.6-(1-t*t)*1.3;P(Math.round(px),Math.round(py),C[1]);P(Math.round(px-.7),Math.round(py+.7),C[0]);P(Math.round(px+.6),Math.round(py-.6),t>-.6&&t<.5?C[3]:C[2])}}
    else if(I.kind==='axe'){handle(10,6);const w=[2,3,4,4,5,5,4,3];for(let j=0;j<8;j++)for(let i=0;i<w[j];i++){const xx=10+i-1,yy=j;P(xx,yy,i===w[j]-1?C[3]:i===w[j]-2?C[2]:C[1])}P(9,1,C[0]);P(9,2,C[0]);P(9,3,C[0]);P(9,4,C[0])}
    else if(I.kind==='shov'){handle(9,7);for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){const u=(i-j)*.707,v=(i+j)*.707;if(Math.abs(u)<=3.6&&Math.abs(v)<=2.2){const xx=12+i,yy=4+j;P(xx,yy,v<-1.2?C[3]:v>1.1?C[0]:u>1.6?C[2]:C[1])}}}
    else{line(6,9,14,1,C[2]);line(7,9,14,2,C[1]);line(6,8,13,1,C[3]);P(14,1,C[3]);line(3,8,7,12,'#6b4a2b');line(4,8,8,12,'#3b2a1a');line(1,14,5,10,'#8a6538');line(2,14,5,11,'#5e4026');P(0,15,'#b88f53');P(1,15,'#5e4026')}
    return bOutline(k)}
  if(I.kind==='armor'){const C=I.mat==='g'?BTP.g:I.mat==='c'?BTP[4]:BTP[3],R=(i0,j0,w,h,c)=>{for(let i=i0;i<i0+w;i++)for(let j=j0;j<j0+h;j++)P(i,j,c)};
    if(I.slot===0){R(4,3,8,1,C[2]);R(3,4,10,2,C[1]);R(2,6,12,5,C[1]);R(5,8,6,3,'transparent');x.clearRect(6,9,6,3);R(4,4,3,1,C[3]);R(3,6,2,3,C[2]);R(12,6,1,5,C[0]);R(2,11,3,1,C[0]);R(11,11,3,1,C[0])}
    else if(I.slot===1){R(1,2,5,3,C[1]);R(10,2,5,3,C[1]);R(3,4,10,10,C[1]);R(1,5,2,4,C[1]);R(13,5,2,4,C[1]);x.clearRect(7,3,4,2);R(4,5,2,8,C[2]);R(2,2,3,1,C[3]);R(11,5,1,9,C[0]);R(3,13,10,1,C[0]);R(7,6,2,6,C[2])}
    else if(I.slot===2){R(3,2,10,3,C[1]);R(3,5,4,10,C[1]);R(9,5,4,10,C[1]);R(3,2,10,1,C[3]);R(4,5,1,9,C[2]);R(10,5,1,9,C[2]);R(6,5,1,10,C[0]);R(12,5,1,10,C[0])}
    else{R(2,7,4,5,C[1]);R(1,11,6,3,C[1]);R(10,7,4,5,C[1]);R(9,11,6,3,C[1]);R(2,7,1,4,C[3]);R(10,7,1,4,C[3]);R(1,13,6,1,C[0]);R(9,13,6,1,C[0])}
    return bOutline(k)}
  const R=(i0,j0,w,h,c)=>{x.fillStyle=c;x.fillRect(i0+1,j0+1,w,h)};
  if(id==='stick'){line(3,13,12,4,'#8a6538');line(4,13,13,4,'#5e4026')}
  else if(id==='coal'){R(4,5,8,7,'#2a2a2e');R(5,4,6,9,'#2a2a2e');R(5,5,3,2,'#4a4a52');R(9,9,2,2,'#111');R(6,10,2,1,'#3a3a40')}
  else if(id==='rawiron'){R(4,5,8,7,'#b07a50');R(5,4,6,9,'#b07a50');R(5,5,3,2,'#d8a77a');R(9,8,2,2,'#8a5a38');R(6,10,2,2,'#c48d5e')}
  else if(id==='iron'||id==='gold'){const C=id==='gold'?BTP.g:BTP[3];R(3,6,11,5,C[1]);R(4,5,9,1,C[2]);R(2,10,12,2,C[0]);R(4,6,7,1,C[3]);R(12,6,1,4,C[0])}
  else if(id==='gem'){R(5,2,6,2,'#7af2ff');R(3,4,10,3,'#2bc7e0');R(4,7,8,2,'#1fa5b8');R(5,9,6,2,'#1fa5b8');R(6,11,4,2,'#0f8a9c');R(7,13,2,1,'#0f8a9c');R(5,4,2,2,'#e0feff');R(6,2,2,1,'#ffffff')}
  else if(id==='apple'){R(4,5,9,8,'#d8382c');R(3,6,11,6,'#d8382c');R(5,13,7,1,'#a8261c');R(4,6,2,3,'#ff7a6a');R(11,7,2,5,'#a8261c');R(8,2,1,3,'#5e4026');R(9,2,3,2,'#4caf50')}
  else if(id==='bread'){R(2,6,13,6,'#c88a3c');R(3,5,11,1,'#d89a4c');R(2,11,13,2,'#8a5a22');R(4,7,2,1,'#f0c27a');R(8,7,2,1,'#f0c27a');R(12,7,1,1,'#f0c27a');R(3,6,10,1,'#e8b060')}
  else if(id==='meat'){R(3,5,10,7,'#9a4a2a');R(4,4,8,9,'#9a4a2a');R(5,5,5,3,'#c8683a');R(4,10,8,2,'#6a2a1a');R(11,3,3,2,'#f0ece0');R(12,2,2,1,'#f0ece0')}
  else if(id==='leather'){R(3,3,10,10,'#a8683a');R(2,5,12,6,'#a8683a');R(4,4,3,2,'#c8884a');R(3,11,10,1,'#7a4a2a');R(10,6,2,3,'#7a4a2a')}
  else if(id==='wool'){R(3,4,10,9,'#f4f4ee');R(2,6,12,5,'#f4f4ee');R(4,5,2,2,'#ffffff');R(9,9,3,2,'#d8d8d0');R(3,12,10,1,'#c8c8c0')}
  else if(id==='feather'){line(3,13,12,2,'#e8e8e0');line(4,13,13,3,'#ffffff');line(5,10,10,3,'#ffffff');line(6,12,12,5,'#d8d8d0');line(2,14,4,12,'#8a8a8a')}
  else if(id==='bone'){line(3,12,12,3,'#ecead8');line(4,12,13,3,'#d8d6c4');R(2,11,3,3,'#ecead8');R(11,2,3,3,'#ecead8')}
  else if(id==='string'){line(2,12,6,4,'#e8e8f0');line(6,4,10,12,'#e8e8f0');line(10,12,14,4,'#d0d0dc')}
  else if(/^book_/.test(id)){const cc={eff:'#3a8ae0',sharp:'#e04a3a',unb:'#8a5ae0',prot:'#3ab06a',luck:'#e0b030'}[id.slice(5)]||'#8a5ae0';R(3,2,10,13,'#5a3a2a');R(4,2,9,12,cc);R(4,13,9,1,'#f0e8d0');R(5,4,6,1,'#ffffff80');R(6,6,4,4,'#ffe08a');R(7,7,2,2,cc);R(12,3,1,10,'#00000040')}
  return bOutline(k)}
const BICON={};
function bIcon(id){id=bN(id);if(BICON[id])return BICON[id];const c=typeof id==='number'?bSprite(id):bItemCanvas(id);BICON[id]=c.toDataURL();return BICON[id]}
/* ===== slot inventory ===== */
const bMaxStack=id=>{const I=bInfo(id);return I.tool||I.kind==='armor'||I.kind==='book'?1:64};
const bHas=(id,n=1)=>{id=bN(id);let c=0;BL.sl.forEach(s=>{if(s&&s.id===id)c+=s.n});return c>=n};
const bCount=id=>{id=bN(id);let c=0;BL.sl.forEach(s=>{if(s&&s.id===id)c+=s.n});return c};
function bAdd(id,n=1,d,en){id=bN(id);const mx=bMaxStack(id),I=bInfo(id);let left=n;
  if(mx>1)for(let i=0;i<36&&left;i++){const s=BL.sl[i];if(s&&s.id===id&&s.n<mx){const a=Math.min(left,mx-s.n);s.n+=a;left-=a}}
  for(let i=0;i<36&&left;i++){if(!BL.sl[i]){const a=Math.min(left,mx);BL.sl[i]={id,n:a};if(I.dur)BL.sl[i].d=d??I.dur;if(en)BL.sl[i].en=en;left-=a}}
  if(left>0)toast('Your inventory is full.');bHud();return n-left}
function bTake(id,n=1){id=bN(id);const order=[...Array(27).keys()].map(i=>35-i).concat([8,7,6,5,4,3,2,1,0]);for(const i of order){const s=BL.sl[i];if(!n)break;if(s&&s.id===id){const a=Math.min(n,s.n);s.n-=a;n-=a;if(s.n<=0)BL.sl[i]=null}}bHud()}
const bHeld=()=>BL.sl[BL.sel];
const bTier=k=>{const s=bHeld(),I=s&&bInfo(s.id);return I&&I.kind===(k||'pick')?I.tier:0};
function bWear(s,where){if(!s||s.d==null)return;if(Math.random()<bEnLv(s,'unb')*.25)return;s.d--;if(s.d<=0){toast(`Your ${blName(s.id).toLowerCase()} broke!`);sfx('wrong');if(where==='arm'){const i=BL.arm.indexOf(s);if(i>=0)BL.arm[i]=null;bArmLook()}else{const i=BL.sl.indexOf(s);if(i>=0)BL.sl[i]=null;if(BL.off===s)BL.off=null}}bHud()}
const bSword=()=>{const s=bHeld(),I=s&&bInfo(s.id);if(!I)return 2;const sh=bEnLv(s,'sharp')*1.5;if(I.kind==='sword')return[0,4,5,6,8][I.tier]+sh;if(I.kind==='axe')return[0,3,4,5,7][I.tier]+sh;return I.tool?2:1};
const bArmPts=()=>BL.arm.reduce((a,s)=>a+(s?bInfo(s.id).pts:0),0);
function bArmLook(){BL.myL={...BL.myL,ar:BL.arm.map(s=>s?s.id.slice(-1):0)}}
function bHurt(d,src,who){if(BL.ko||Date.now()<(BL.prot||0)&&src!=='fall')return;let dmg=d;if(src!=='fall'){const pr=BL.arm.reduce((a,q)=>a+bEnLv(q,'prot'),0);dmg=d*(1-Math.min(.8,bArmPts()*.04))*(1-Math.min(.5,pr*.06));BL.arm.forEach(q=>q&&bWear(q,'arm'))}const e=Math.max(1,Math.round(dmg*2));BL.en=Math.max(0,BL.en-e);BL.lastHit=src;BL.lastWho=who;bFloat('-'+e+' ⚡');bHud();sfx('hit');const c=$('blw');if(c&&!reduce){c.classList.remove('hurt');void c.offsetWidth;c.classList.add('hurt')}if(BL.en<=0)bKO(src,who)}
function bFloat(t){const w=$('blw');if(!w)return;const f=document.createElement('div');f.className='bfloat';f.textContent=t;w.appendChild(f);setTimeout(()=>f.remove(),1000)}
function bSys(x){(BL.botChat=BL.botChat||[]).push({n:'⚔',x,t:Date.now(),sys:1});bChatDraw()}
function bSlotHtml(s,k,cls=''){const I=s&&bInfo(s.id),pct=s&&s.d!=null&&I.dur?s.d/I.dur:1;return`<button class="bslot ${cls}${s&&(s.en||I.kind==='book')?' ench':''}" data-k="${k}" title="${s?esc(blName(s.id))+(s.d!=null?` (${s.d}/${I.dur})`:'')+(s.en?' · '+esc(bEnTxt(s.en)):I.kind==='book'?' · put it with a tool or armor in the crafting grid: it '+BENCH[I.ench][1]:''):''}">${s?`<img src="${bIcon(s.id)}" alt="">${s.n>1?`<b>${s.n}</b>`:''}${pct<1?`<i class="dur"><i style="width:${Math.round(pct*100)}%;background:hsl(${Math.round(pct*120)},80%,45%)"></i></i>`:''}`:''}</button>`}
/* ===== inventory (E) and crafting (C) screens ===== */
function bGridMatch(){const g=BL.cg.filter(Boolean);if(!g.length)return null;const have={};g.forEach(s=>have[s.id]=(have[s.id]||0)+1);
  return BREC.find(r=>{const need=r[2],ks=Object.keys(need);if(ks.length!==Object.keys(have).length)return false;return ks.every(k=>have[bN(k)]===need[k])})||null}
function bSlotGet(k){const[a,b]=k.split(':');if(a==='sl')return BL.sl[+b];if(a==='arm')return BL.arm[+b];if(a==='off')return BL.off;if(a==='cg')return BL.cg[+b];return null}
function bSlotSet(k,v){const[a,b]=k.split(':');if(a==='sl')BL.sl[+b]=v;else if(a==='arm'){BL.arm[+b]=v;bArmLook()}else if(a==='off')BL.off=v;else if(a==='cg')BL.cg[+b]=v}
const bFits=(k,s)=>{if(!s)return true;const[a,b]=k.split(':');if(a==='arm'){const I=bInfo(s.id);return I.kind==='armor'&&I.slot===+b}return true};
function bSlotClick(k,right,shift){if(k==='res'){const em=bEnchMatch();if(em){if(!bSpend(2,'craft'))return;BL.cg=BL.cg.map(()=>null);bAdd(em.out.id,1,em.out.d,em.out.en);sfx('coin');toast(`Enchanted: ${blName(em.out.id)} (${bEnTxt(em.out.en)})`,true);bSave();return bInvDraw()}const r=bGridMatch();if(!r)return;if(!bSpend(2,'craft'))return;BL.cg=BL.cg.map(s=>{if(!s)return null;s.n--;return s.n>0?s:null});Object.entries(r[1]).forEach(([id,n])=>bAdd(id,n));sfx('coin');bSave();return bInvDraw()}
  const s=bSlotGet(k),c=BL.cur;
  if(shift&&s&&!c){const I=bInfo(s.id),[a,i]=k.split(':');if(a==='sl'&&I.kind==='armor'&&!BL.arm[I.slot]){BL.arm[I.slot]=s;BL.sl[+i]=null;bArmLook()}else if(a==='sl'){const to=+i<9?[...Array(27).keys()].map(q=>q+9):[...Array(9).keys()];const e=to.find(q=>!BL.sl[q]);if(e!=null){BL.sl[e]=s;BL.sl[+i]=null}}else{bSlotSet(k,null);bAdd(s.id,s.n,s.d,s.en)}return bInvDraw()}
  if(!c){if(!s)return;if(right&&s.n>1){const h=Math.ceil(s.n/2);BL.cur={...s,n:h};s.n-=h}else{BL.cur=s;bSlotSet(k,null)}}
  else if(right){if(!bFits(k,c))return;if(!s){bSlotSet(k,{...c,n:1});c.n--}else if(s.id===c.id&&s.n<bMaxStack(s.id)){s.n++;c.n--}if(c.n<=0)BL.cur=null}
  else{if(!bFits(k,c))return;if(!s){bSlotSet(k,c);BL.cur=null}else if(s.id===c.id&&bMaxStack(s.id)>1){const a=Math.min(c.n,64-s.n);s.n+=a;c.n-=a;if(c.n<=0)BL.cur=null}else{bSlotSet(k,c);BL.cur=s}}
  bInvDraw()}
function bInvOpen(mode){if(BL.editPending)return toast('Finishing block edit…');const p=bPanel('');p.classList.add('inv');BL.pmode=mode;BL.cgN=mode==='craft'?3:2;BL.cg=Array(BL.cgN*BL.cgN).fill(null);BL.book=BL.book||false;bInvDraw()}
function bInvReturn(){(BL.cg||[]).forEach(s=>s&&bAdd(s.id,s.n,s.d,s.en));BL.cg=null;if(BL.cur){bAdd(BL.cur.id,BL.cur.n,BL.cur.d,BL.cur.en);BL.cur=null}const cu=$('bCur');if(cu)cu.remove();BL.pmode=null}
function bInvDraw(){const p=$('bPanel');if(!p||p.hidden||!BL.pmode)return;const N=BL.cgN,r=bGridMatch(),em=bEnchMatch(),out=r&&Object.entries(r[1])[0];
  const grid=`<div class="cg n${N}">${BL.cg.map((s,i)=>bSlotHtml(s,'cg:'+i)).join('')}</div><span class="carrow">➜<small>⚡2</small></span>${em?bSlotHtml(em.out,'res','res'):out?bSlotHtml({id:bN(out[0]),n:out[1]},'res','res'):'<button class="bslot res" data-k="res"></button>'}`;
  const inv=`<h5>Inventory</h5><div class="ig">${BL.sl.slice(9).map((s,i)=>bSlotHtml(s,'sl:'+(i+9))).join('')}</div><div class="ig hb">${BL.sl.slice(0,9).map((s,i)=>bSlotHtml(s,'sl:'+i,i===BL.sel?'sel':'')).join('')}</div>`;
  const bookBtn=`<button class="bookb" data-book title="Recipe book">📗</button>`;
  const book=BL.book?`<div class="rbook"><h5>Recipe book</h5><p>Click a recipe to fill the grid.</p>${BREC.filter(rr=>Object.values(rr[2]).reduce((a,b)=>a+b,0)<=N*N).map((rr,i)=>{const ok=Object.entries(rr[2]).every(([id,n])=>bCount(id)+BL.cg.filter(s=>s&&s.id===bN(id)).length>=n);return`<button data-rb="${BREC.indexOf(rr)}" class="${ok?'':'no'}"><img src="${bIcon(bN(Object.keys(rr[1])[0]))}" alt=""><span>${esc(rr[0])}<small>${Object.entries(rr[2]).map(([id,n])=>`${n} ${esc(blName(id))}`).join(', ')}</small></span></button>`}).join('')}</div>`:'';
  const pts=bArmPts();
  p.innerHTML=`<button class="bx" aria-label="Close">✕</button><div class="invwrap">${book}<div class="invui">`+(BL.pmode==='inv'?
   `<div class="itop"><div class="iarm">${BL.arm.map((s,i)=>bSlotHtml(s,'arm:'+i,'arm a'+i)).join('')}</div><div class="ichar"><canvas id="bChr" width="72" height="136"></canvas><small>🛡 ${pts} armor</small></div><div class="ioff">${bSlotHtml(BL.off,'off','offs')}<small>Offhand (F)</small></div><div class="icr"><h5>Crafting</h5><div class="crow">${grid}</div>${bookBtn}</div></div>`:
   `<div class="ctop">${bookBtn}<div><h5>Crafting</h5><div class="crow">${grid}</div></div></div>`)+inv+`<p class="ihint">Click to pick up or put down. Right-click picks up half or places one. Shift-click moves an item or puts armor on. Crafting costs 2 ⚡.</p></div></div>`;
  p.querySelector('.bx').onclick=bClose;
  p.querySelectorAll('[data-k]').forEach(b=>{b.onclick=e=>bSlotClick(b.dataset.k,false,e.shiftKey);b.oncontextmenu=e=>{e.preventDefault();bSlotClick(b.dataset.k,true,false)}});
  p.querySelectorAll('[data-book]').forEach(b=>b.onclick=()=>{BL.book=!BL.book;bInvDraw()});
  p.querySelectorAll('[data-rb]').forEach(b=>b.onclick=()=>{const rr=BREC[+b.dataset.rb];BL.cg.forEach(s=>s&&bAdd(s.id,s.n,s.d,s.en));BL.cg=BL.cg.map(()=>null);
    if(!Object.entries(rr[2]).every(([id,n])=>bHas(id,n))){toast('You don\'t have everything for '+rr[0]+' yet.');return bInvDraw()}let i=0;Object.entries(rr[2]).forEach(([id,n])=>{for(let q=0;q<n;q++){bTake(id,1);BL.cg[i++]={id:bN(id),n:1}}});bInvDraw()});
  const cv=$('bChr');if(cv){const x=cv.getContext('2d');x.imageSmoothingEnabled=false;x.fillStyle='#14161c';x.fillRect(0,0,72,136);const c=bIsoBody({L:BL.myL,yw:Math.PI/4+.35,mv:0});x.drawImage(c,32,74,64,78,0,24,72,88)}
  let cu=$('bCur');if(BL.cur){if(!cu){cu=document.createElement('div');cu.id='bCur';document.body.appendChild(cu)}cu.innerHTML=`<img src="${bIcon(BL.cur.id)}" alt="">${BL.cur.n>1?`<b>${BL.cur.n}</b>`:''}`;if(BL.mxy){cu.style.left=BL.mxy[0]+'px';cu.style.top=BL.mxy[1]+'px'}}else if(cu)cu.remove();
  p.onpointermove=e=>{BL.mxy=[e.clientX,e.clientY];const c2=$('bCur');if(c2){c2.style.left=e.clientX+'px';c2.style.top=e.clientY+'px'}};bHud()}
/* ===== shop ===== */
const BBUY=[[17,4,6],['bread',1,10],['apple',1,8],[7,16,10],[20,16,20],[15,8,12],['iron',1,20],['pick2',1,15],['sword2',1,15],[31,2,10]];
function bShop(tab){if(BL.editPending)return toast('Finishing block edit…');tab=tab||'sell';const groups={};BL.sl.forEach((s,i)=>{if(!s)return;const v=bValue(s);if(v<=0)return;const g=groups[s.id+(s.d!=null?'#'+i:'')]||(groups[s.id+(s.d!=null?'#'+i:'')]={id:s.id,n:0,v:bValue({...s,n:1}),i,tool:s.d!=null});g.n+=s.n});
  const p=bPanel(`<h3>🪙 Trading post</h3><p class="mut">You have <b class="coinb">${S.coins} coins</b>. Coins are the same ones you spend in the site shop.</p><div class="btabs"><button data-t="sell" class="${tab==='sell'?'on':''}">Sell</button><button data-t="buy" class="${tab==='buy'?'on':''}">Buy</button><button data-ah>🏛 Auction (/ah)</button></div>
   ${tab==='sell'?`<div class="srows">${Object.values(groups).map(g=>`<div class="srow"><img src="${bIcon(g.id)}" alt=""><span>${esc(blName(g.id))} ×${g.n}<small>${g.v} coin${g.v===1?'':'s'} each</small></span><button class="bbtn" data-s1="${esc(String(g.id))}" data-si="${g.tool?g.i:''}">Sell 1</button>${g.n>1?`<button class="bbtn" data-sa="${esc(String(g.id))}">Sell all (${g.v*g.n})</button>`:''}</div>`).join('')||'<p class="mut">Nothing to sell yet. Mine ores and craft things to earn coins.</p>'}</div>`
   :`<div class="srows">${BBUY.map(([id,n,c],i)=>`<div class="srow"><img src="${bIcon(id)}" alt=""><span>${esc(blName(id))} ×${n}<small>${c} coins</small></span><button class="bbtn" data-b="${i}" ${S.coins<c?'disabled':''}>Buy</button></div>`).join('')}</div>`}`);
  p.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>bShop(b.dataset.t));p.querySelector('[data-ah]').onclick=()=>bAH();
  const pay=v=>{S.coins+=v;save();top();sfx('coin')};
  p.querySelectorAll('[data-s1]').forEach(b=>b.onclick=()=>{const id=bN(b.dataset.s1);if(b.dataset.si!==''){const s=BL.sl[+b.dataset.si];if(!s)return;pay(bValue(s));BL.sl[+b.dataset.si]=null}else{pay(bValue({id,n:1}));bTake(id,1)}bSave();bShop('sell')});
  p.querySelectorAll('[data-sa]').forEach(b=>b.onclick=()=>{const id=bN(b.dataset.sa),n=bCount(id);pay(bValue({id,n:1})*n);bTake(id,n);bSave();bShop('sell')});
  p.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{const[id,n,c]=BBUY[+b.dataset.b];if(S.coins<c)return;S.coins-=c;save();top();bAdd(id,n);sfx('coin');bSave();bShop('buy')})}
/* ===== auction house (/ah) ===== */
const BAHBOT=[['PixelPanda 🤖','gem',2,70],['NovaBuilds 🤖','helm_i',1,45],['Mathlete42 🤖','iron',6,52],['CraftyKai 🤖',19,2,16],['PixelPanda 🤖','pick3',1,38],['NovaBuilds 🤖',23,32,40],['Mathlete42 🤖','bread',5,32],['CraftyKai 🤖','sword4',1,140]];
function bAhInit(){BL.ah={};BAHBOT.forEach(([sn,id,n,p],i)=>{const I=bInfo(id);BL.ah['bot'+i]={lid:'bot'+i,s:'bot',sn,id:bN(id),n,p,d:I.dur||null,t:Date.now()-i*6e4,bot:1}});(S.blAh||[]).forEach(l=>{if(l&&bValidId(l.id))BL.ah[l.lid]={...l,s:'me'}})}
async function onlineMarket(args={}){
  if(LB.pending||LB.ro)return toast('Trading unavailable.');
  const progress={list:'Listing items…',buy:'Buying items…',cancel:'Returning items…'};
  const panel=bPanel(`<p role="status">${progress[args.action]||'Checking auction house…'}</p>`);
  const status=panel.querySelector('[role=status]');
  let message='Could not confirm the transaction. Refresh your balance and listings before trying again.';
  const data=await market(args,error=>{
    const reasons={
      'Check inventory':'Your stock changed or the amount exceeds your available items.',
      'Listing limit':'You already have five listings. Take one back before listing more.',
      'Insufficient funds':'You do not have enough market coins.',
      'Invalid owner':'You cannot buy your own listing or cancel someone else’s.',
      'Sign in required':'Sign in to trade.'
    };
    if(error?.code==='P0002')message='This listing has already sold or been withdrawn.';
    else if(error?.code==='42501'||error?.code==='PGRST301')message='Sign in again to trade.';
    else if(Object.hasOwn(reasons,error?.message))message=reasons[error.message];
    else if(!args.action)message='Could not load your account. Check your connection and refresh.'
  });
  if(panel.hidden||panel!==$('bPanel')||!panel.contains(status))return;
  if(!data){
    const failure=bPanel(`<p role="alert">${esc(message)}</p><button class="bbtn" id="marketRefresh">Refresh</button>`);
    failure.querySelector('#marketRefresh').onclick=()=>onlineMarket();
    return
  }
  const rows=data.listings.map(l=>{
    const mine=l.seller===data.uid;
    return `<div class="srow"><span>${esc(blName(l.item))} ×${l.qty}</span><b>${l.price} coins</b>
      <button class="bbtn" data-action="${mine?'cancel':'buy'}" data-lid="${esc(l.lid)}"
      ${!mine&&data.coins<l.price?'disabled':''}>${mine?'Take back':'Buy'}</button></div>`
  });
  const stock=Object.entries(data.stock).filter(([,n])=>n>0).map(([id,n])=>
    `<option value="${esc(id)}">${esc(blName(id))} ×${n}</option>`);
  const p=bPanel(`<h3>Auction house · ${data.coins} market coins</h3>
    <p>Market stock stays separate from solo items. Earn coins and gems on the leaderboard.</p>
    ${stock.length?`<form class="ahf"><select name="product">${stock.join('')}</select>
      <label>Amount <input name="amount" type="number" min="1" max="64" required value="1"></label>
      <label>Price <input name="cost" type="number" min="1" max="99999" required></label>
      <button class="bbtn">List</button></form>`:'No stock left.'}
    <button class="bbtn" id="marketRefresh">Refresh</button>${rows.join('')||'<p>No listings yet.</p>'}`);
  $('marketRefresh').onclick=()=>onlineMarket();
  p.querySelectorAll('[data-lid]').forEach(b=>b.onclick=()=>onlineMarket({action:b.dataset.action,listing:b.dataset.lid}));
  const form=p.querySelector('form');
  if(!form)return;
  const {product,amount,cost}=form.elements;
  function syncAmount(){
    amount.max=String(Math.min(64,data.stock[product.value]));
    if(amount.valueAsNumber>Number(amount.max))amount.value=amount.max
  }
  product.onchange=syncAmount;
  syncAmount();
  form.addEventListener('submit',e=>{
    e.preventDefault();
    if(!form.reportValidity()||amount.valueAsNumber>data.stock[product.value])return;
    onlineMarket({action:'list',product:product.value,amount:+amount.value,cost:+cost.value,expected:data.version})
  })
}
function fitsListing(l){
  const max=bMaxStack(l.id);
  return BL.sl.reduce((space,s)=>space+(!s?max:s.id===l.id?max-s.n:0),0)>=l.n
}
const bMine=l=>l.s==='me';
function bAH(tab){if(BL.editPending)return toast('Finishing block edit…');if(LB.client)return onlineMarket();if(BL.net)return toast('Online trading requires a configured market.');tab=tab||'browse';const L=Object.values(BL.ah||{}).sort((a,b)=>b.t-a.t),mine=L.filter(bMine),canNet=!BL.net||!LB.ro;
  const row=(l,btn)=>{const I=bInfo(l.id);return`<div class="srow"><img src="${bIcon(l.id)}" alt=""><span>${esc(blName(l.id))} ×${l.n}${l.d!=null&&I.dur?` · ${Math.round(l.d/I.dur*100)}% durability`:''}<small>by ${esc(l.sn)}</small></span><b class="price">🪙 ${l.p}</b>${btn}</div>`};
  let body='';
  if(tab==='browse')body=`<div class="srows">${L.filter(l=>!bMine(l)).map(l=>row(l,`<button class="bbtn" data-ahbuy="${esc(l.lid)}" ${S.coins<l.p||!canNet?'disabled':''}>Buy</button>`)).join('')||'<p class="mut">No listings right now. Be the first to sell something!</p>'}</div>`;
  else if(tab==='mine')body=`<div class="srows">${mine.map(l=>row(l,`<button class="bbtn" data-cancel="${esc(l.lid)}">Take back</button>`)).join('')||'<p class="mut">You have nothing listed.</p>'}</div>`;
  else body=`<p class="mut">Pick something from your inventory, choose how many and your price. It leaves your inventory while it is listed. You can list up to 5 things.</p><div class="ig">${BL.sl.map((s,i)=>s?bSlotHtml(s,'pick:'+i,BL.ahSel===i?'sel':''):'').join('')}</div>
    ${BL.ahSel!=null&&BL.sl[BL.ahSel]?`<form class="ahf" id="ahF"><span>${esc(blName(BL.sl[BL.ahSel].id))}</span><label>Amount <input type="number" id="ahN" min="1" max="${BL.sl[BL.ahSel].n}" value="${BL.sl[BL.ahSel].n}"></label><label>Price in coins <input type="number" id="ahP" min="1" max="99999" value="${Math.max(1,Math.round(bValue(BL.sl[BL.ahSel])*1.5))}"></label><button class="bbtn rech">List it</button><small class="mut">The trading post would pay ${bValue(BL.sl[BL.ahSel])} each.</small></form>`:''}`;
  const p=bPanel(`<h3>🏛 Auction house</h3><p class="mut">Players list items at their own prices. You have <b class="coinb">${S.coins} coins</b>.${BL.net?(LB.ro?' You can look, but buying and selling needs Contributor access.':''):' Playing solo: you are trading with the practice bots.'}</p><div class="btabs"><button data-t="browse" class="${tab==='browse'?'on':''}">Browse</button><button data-t="sell" class="${tab==='sell'?'on':''}">Sell</button><button data-t="mine" class="${tab==='mine'?'on':''}">My listings (${mine.length})</button></div>${body}`);
  p.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>bAH(b.dataset.t));
  p.querySelectorAll('[data-k^="pick:"]').forEach(b=>b.onclick=()=>{BL.ahSel=+b.dataset.k.slice(5);bAH('sell')});
  const f=$('ahF');if(f)f.onsubmit=e=>{e.preventDefault();bAhList(BL.ahSel,Math.floor(+$('ahN').value),Math.floor(+$('ahP').value))};
  p.querySelectorAll('[data-ahbuy]').forEach(b=>b.onclick=()=>bAhBuy(b.dataset.ahbuy));p.querySelectorAll('[data-cancel]').forEach(b=>b.onclick=()=>bAhCancel(b.dataset.cancel))}
async function bAhList(i,n,pr){const s=BL.sl[i];if(!s||!(n>=1&&n<=s.n)||!(pr>=1&&pr<=99999))return toast('Check the amount and price.');if(Object.values(BL.ah).filter(bMine).length>=5)return toast('You can only have 5 listings at once.');
  const l={s:BL.net?BL.uid:'me',sn:S.uname||'Player',id:s.id,n,p:pr,d:s.d??null,en:s.en||null,t:Date.now()};
  l.lid='me'+crypto.randomUUID();S.blAh=(S.blAh||[]).concat(l);
  s.n-=n;if(s.n<=0)BL.sl[i]=null;BL.ah[l.lid]=l;BL.ahSel=null;bSave();toast(`Listed ${blName(l.id)} ×${n} for ${pr} coins.`);bAH('mine')}
function bAhCancel(lid){const l=BL.ah[lid];if(!l||!bMine(l))return;
  if(!fitsListing(l))return toast('Your inventory is full.');
  S.blAh=(S.blAh||[]).filter(x=>x.lid!==lid);delete BL.ah[lid];bAdd(l.id,l.n,l.d??undefined,bEnOk(l.en));bSave();bAH('mine')}
function bAhBuy(lid){const l=BL.ah[lid];if(!l||!l.bot)return;if(S.coins<l.p)return toast('Not enough coins.');
  if(!fitsListing(l))return toast('Your inventory is full.');
  delete BL.ah[lid];
  S.coins-=l.p;save();top();bAdd(l.id,l.n,l.d??undefined,bEnOk(l.en));sfx('coin');toast(`You bought ${blName(l.id)} ×${l.n}!`);bSave();bAH()}
function bAhTick(){if(BL.net||LB.client)return;const now=Date.now();(S.blAh||[]).slice().forEach(l=>{const fair=bValue({id:l.id,n:1,d:l.d})*l.n;if(now-l.t>25000&&l.p<=Math.max(3,fair*2.2)&&Math.random()<.15){S.blAh=S.blAh.filter(x=>x.lid!==l.lid);delete BL.ah[l.lid];S.coins+=l.p;save();top();sfx('coin');const b=BL.bots[Math.floor(Math.random()*BL.bots.length)];toast(`${b.n} 🤖 bought your ${blName(l.id)} for ${l.p} coins!`,true)}})}
function bCmd(t){const c=t.slice(1).split(' ')[0].toLowerCase();if(c==='ah')return bAH();if(c==='shop')return bShop();if(c==='spawn'){const p=BL.p;p.x=BSPX;p.y=BSPY;p.z=BL.top(Math.floor(BSPX),Math.floor(BSPY));p.vz=0;return toast('Back at spawn.')}if(c==='help')return bSys('Commands: /ah auction house, /shop trading post, /spawn go back to spawn');toast('Unknown command. Try /ah, /shop, /spawn or /help.')}
/* ===== PvP ===== */
function bAimAtH(e,hz){const p=BL.p,cp=Math.cos(BL.pitch),fx=Math.cos(BL.yaw)*cp,fy=Math.sin(BL.yaw)*cp,fz=Math.sin(BL.pitch),rx=e.x-p.x,ry=e.y-p.y,rz=e.z+hz-(p.z+1.6),d=Math.hypot(rx,ry,rz);return d<3.6&&(rx*fx+ry*fy+rz*fz)/d>.86}
function bIsoAim(e,h){const[mx,my]=BL.mouse||[0,0],{cx,cy,Z}=BL.cam||{cx:0,cy:0,Z:1},sx=cx+(e.x-e.y)*16*Z,sy=cy+((e.x+e.y)*8-e.z*16)*Z;return Math.abs(mx-sx)<10*Z&&my<sy&&my>sy-h*Z&&Math.hypot(e.x-BL.p.x,e.y-BL.p.y)<3.6}
function bPvp(){const now=Date.now();if(now-(BL.swingT||0)<450)return false;const aim=e=>BL.fp?bAimAtH(e,1):bIsoAim(e,32);
  for(const b of BL.bots||[]){if(aim(b)){if(!bSpend(1,'attack'))return true;BL.swingT=now;const d=bSword();b.hp-=d;b.angry=8;b.hitT=now;const dx=b.x-BL.p.x,dy=b.y-BL.p.y,l=Math.hypot(dx,dy)||1;b.kx=dx/l*4;b.ky=dy/l*4;sfx('hit');bWear(bHeld());
    if(b.hp<=0){bSys(`${S.uname||'You'} defeated ${b.n} 🤖`);S.coins+=2;save();top();toast(`You won the duel against ${b.n} 🤖 (+2 coins)`,true);b.hp=20;b.angry=0;b.x=BSPX+(Math.random()-.5)*4;b.y=BSPY-2;b.z=bBotTop(Math.floor(b.x),Math.floor(b.y),BH-1)??b.z;b.tx=null;b.wait=2;setTimeout(()=>BL&&bBotSay(b,['gg 😵','ok you win this time','rematch? ⚔️'][Math.floor(Math.random()*3)]),900)}
    else if(Math.random()<.3)bBotSay(b,['hey! 😠','oh it\'s on now ⚔️','ouch!','pvp time!'][Math.floor(Math.random()*4)]);return true}}
  if(!BL.net)return false;for(const[id,o]of Object.entries(BL.others)){if(now-o.t>20000)continue;const e={x:o.rx,y:o.ry,z:o.rz};if(aim(e)){if(LB.ro){toast('Fighting needs Contributor access.');return true}if(!bSpend(1,'attack'))return true;BL.swingT=now;const dx=e.x-BL.p.x,dy=e.y-BL.p.y,l=Math.hypot(dx,dy)||1;
    LB.db.collection('hits').doc(BL.uid).set({to:id,dmg:bSword(),t:now,n:S.uname||'A player',kx:+(dx/l).toFixed(2),ky:+(dy/l).toFixed(2)}).catch(()=>{});o.hitT=now;sfx('hit');bWear(bHeld());return true}}return false}
function bBotFight(b,dt){const p=BL.p;if(b.kx||b.ky){const nx=b.x+b.kx*dt,ny=b.y+b.ky*dt,tz=bBotTop(Math.floor(nx),Math.floor(ny),Math.floor(b.z)+1);if(tz!=null&&tz-b.z<=1){b.x=nx;b.y=ny;b.z=tz}b.kx*=.85;b.ky*=.85;if(Math.abs(b.kx)+Math.abs(b.ky)<.1)b.kx=b.ky=0}
  if(!(b.angry>0))return false;b.angry-=dt;b.cd=(b.cd||0)-dt;const dx=p.x-b.x,dy=p.y-b.y,d=Math.hypot(dx,dy);b.yaw=Math.atan2(dy,dx);if(d>14){b.angry=0;return false}
  if(d>1.2){const sp=3*dt,nx=b.x+dx/d*sp,ny=b.y+dy/d*sp,tz=bBotTop(Math.floor(nx),Math.floor(ny),Math.floor(b.z)+1);if(tz!=null&&tz-b.z<=1.01){b.x=nx;b.y=ny;b.z+=(tz-b.z)*Math.min(1,dt*12)}b.wait=0}
  else if(b.cd<=0&&Math.abs(b.z-p.z)<1.5){b.cd=1.1;bHurt(2,'bot',b.n+' 🤖');const l=d||1;bKnock(dx/l,dy/l)}return true}
function bKnock(kx,ky){BL.kb=[kx*5,ky*5];BL.p.vz=Math.max(BL.p.vz,3.5)}
/* ===== solid collisions (player box .6 x .6 x 1.8) ===== */
const BPR=.3,BPH=1.8;
function bBox(x,y,z){for(let i=Math.floor(x-BPR);i<=Math.floor(x+BPR-1e-6);i++)for(let j=Math.floor(y-BPR);j<=Math.floor(y+BPR-1e-6);j++)for(let k=Math.floor(z);k<=Math.floor(z+BPH-1e-6);k++)if(bSolid(bGet(i,j,k)))return true;return false}
function bMove(dx,dy){const p=BL.p;const tryAx=(nx,ny)=>{if(nx<.35||ny<.35||nx>BW-.35||ny>BD-.35)return false;if(!bBox(nx,ny,p.z)){p.x=nx;p.y=ny;return true}
    const zs=Math.floor(p.z+1e-3)+1;if(BL.onG&&zs-p.z<=1.01&&!bBox(nx,ny,zs)&&!bBox(p.x,p.y,zs)){p.z=zs;p.x=nx;p.y=ny;return true}return false};
  if(dx)tryAx(p.x+dx,p.y);if(dy)tryAx(p.x,p.y+dy)}
function bVert(dt,k){const p=BL.p,inW=BT[bGet(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z+.5))]?.liquid;BL.onG=p.vz<=0&&bBox(p.x,p.y,p.z-.03);
  if((k[' ']||BL.wantJump)){if(BL.onG&&!BL.ko){p.vz=7.4;BL.wantJump=false;BL.en=Math.max(0,BL.en-.6)}else if(inW){p.vz=3}}
  if(BL.onG&&p.vz<=0){p.vz=0;return}
  p.vz-=(inW?7:22)*dt;if(inW)p.vz=Math.max(p.vz,-3);let nz=p.z+p.vz*dt;
  if(bBox(p.x,p.y,nz)){if(p.vz<0){nz=Math.floor(nz)+1;if(bBox(p.x,p.y,nz))nz=p.z;if(p.vz<-14&&!inW){const dmg=Math.round((-p.vz-14)/2);if(dmg>0)bHurt(dmg,'fall')}}else nz=p.z;p.vz=0}
  p.z=nz}

/* ===== 3D blocky bodies: every creature is a set of boxes, ray traced from any angle ===== */
const BCC=new Map();
function bCol(hex){let v=BCC.get(hex);if(v==null){const n=parseInt(hex.slice(1,7),16),a=hex.length>7?parseInt(hex.slice(7,9),16):255;v=((a<<24)|((n&255)<<16)|(n&0xff00)|((n>>16)&255))>>>0;BCC.set(hex,v)}return v}
function bTx(w,h,seed,f){const a=new Uint32Array(w*h);for(let v=0;v<h;v++)for(let u=0;u<w;u++){const c=f(u,v,w,h);if(c==null){a[v*w+u]=0;continue}let q=bCol(c);if((q>>>24)<128){a[v*w+u]=0;continue}const k=.94+hsh(u+seed*7,v,seed)*.12;a[v*w+u]=(0xff000000|(Math.min(255,((q>>16)&255)*k)<<16)|(Math.min(255,((q>>8)&255)*k)<<8)|Math.min(255,(q&255)*k))>>>0}return a}
/* a part: o = min corner, s = size (px), pv = pivot, sw = swing sign, rx/ry/rz fixed angles, paint(face,u,v,fw,fh) */
function bPart(o,s,paint,opt={}){const[w,h,d]=s,sd=Math.floor(hsh(o[0]+9,o[1]+9,o[2]+9)*90),fd=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  return{o,s,pv:opt.pv||[o[0]+w/2,o[1]+h,o[2]+d/2],sw:opt.sw||0,rx:opt.rx||0,ry:opt.ry||0,rz:opt.rz||0,tx:fd.map(([fw,fh],f)=>bTx(fw,fh,sd+f,(u,v)=>paint(f,u,v,fw,fh))),fd}}
function bFin(parts,sc){let r=0,h=0;parts.forEach(p=>{r=Math.max(r,Math.abs(p.o[0]),Math.abs(p.o[0]+p.s[0]),Math.abs(p.o[2]),Math.abs(p.o[2]+p.s[2]));h=Math.max(h,p.o[1]+p.s[1])});return{parts,sc,r:r*sc*1.25+.2,hb:h*sc+.1,hpx:h}}
/* faces: 0 +x, 1 -x, 2 top, 3 bottom, 4 front, 5 back */
function bHumanoid(L,kind){const sk=L.skin,hr=L.hair,sh=L.c,pa=L.pants,A=(L.ar||[]).map(m=>m?BAC[m]:null),dk=(c,a)=>shd(c,-a);
  const zomb=kind==='shambler',skel=kind==='archer';
  const head=bPart([-4,24,-4],[8,8,8],(f,u,v)=>{if(A[0]&&(f===2||(f===4?(v<2||u===0||u===7)&&v<6:v<6)))return v===0?shd(A[0],.3):A[0];
    if(skel){if(f===4&&(v===3||v===4)&&(u===1||u===2||u===5||u===6))return'#1a1a1a';if(f===4&&v===6&&u>1&&u<6)return u%2?'#3a3a3a':'#e8e8e0';return v===0?'#f0f0ea':'#d8d8d0'}
    if(f===2)return hr;if(f===3)return sk;if(f===5)return v===7?dk(hr,.15):hr;
    if(f===0||f===1)return v<2||(u<4&&v<6)?hr:(u===3&&v===4)?dk(sk,.15):sk;
    if(v<2)return hr;if(v===2&&(u===0||u===7))return hr;if(v===3&&(u===1||u===2||u===5||u===6))return dk(hr,.25);
    if(v===4){if(u===1||u===6)return zomb?'#1a1a1a':'#ffffff';if(u===2||u===5)return zomb?'#1a1a1a':'#13213c'}if(v===5&&(u===3||u===4))return dk(sk,.12);if(v===6&&(u===3||u===4))return zomb?dk(sk,.4):'#a5503f';return sk},{pv:[0,24,0]});
  const torso=(f,u,v)=>{if(A[1]&&v<10)return v===0?shd(A[1],.3):(f===4&&u>=3&&u<=4&&v>=2&&v<=7)?shd(A[1],.2):A[1];if(A[2]&&v>=10)return A[2];
    if(skel){if(f===4)return v%2?'#d8d8d0':(u===3||u===4)?'#d8d8d0':'#2a2a2a';return v%3?'#c8c8c0':'#2a2a2a'}
    if(f===3)return pa;if(v>=10)return f===4&&(u===3||u===4)?'#e0b040':'#3a2a1a';if(f===4){if(v===0&&(u===3||u===4))return sk;if(v>=3&&v<=5&&u>=2&&u<=5)return(u===3||u===4)&&v===4?shd(sh,.35):dk(sh,.18)}
    if(zomb&&hsh(u,v,f+3)<.12)return dk(sh,.35);return v===0?shd(sh,.15):sh};
  const body=bPart([-4,12,-2],[8,12,4],torso);
  const aw=skel?2:4,arm=(side)=>bPart([side>0?4:-4-aw,12,-aw/2],[aw,12,aw],(f,u,v)=>{if(A[1]&&v<5)return A[1];if(skel)return v%4?'#d8d8d0':'#c0c0b8';if(f===3)return sk;return v<5?(v===4?dk(sh,.15):sh):sk},{pv:[side>0?4+aw/2:-4-aw/2,22,0],sw:side>0?1:-1,rx:zomb||skel&&side>0?-1.45:0});
  const lw=skel?2:4,leg=(side)=>bPart([side>0?(skel?1:0):(skel?-3:-4),0,-lw/2],[lw,12,lw],(f,u,v)=>{if(A[3]&&v>=9)return v===9?shd(A[3],.3):A[3];if(A[2]&&v<9)return A[2];if(skel)return v%4?'#d8d8d0':'#c0c0b8';if(f===3||v>=10)return'#24242c';return(f===1&&side>0)||(f===0&&side<0)?dk(pa,.2):pa},{pv:[side>0?2:-2,12,0],sw:side>0?-1:1});
  return bFin([head,body,arm(1),arm(-1),leg(1),leg(-1)],1.8/32)}
const BPROF={librarian:['Librarian','#6a4a8a','#3a2a5a'],smith:['Smith','#4a4a52','#2a2a2e'],farmer:['Farmer','#8a6a3a','#e2c06a'],mason:['Mason','#7a7a82','#a85a3a'],shepherd:['Shepherd','#e8e2d0','#5a8a3a']};
function bVillager(prof,skin,beard){const[,robe,hat]=BPROF[prof],dk=(c,a)=>shd(c,-a);
  const head=bPart([-4,24,-4],[8,8,8],(f,u,v)=>{if(f===2)return hat;if(f===3)return skin;if(v<1)return hat;if(f===4){if(v===3&&(u===1||u===2||u===5||u===6))return u===2||u===5?'#2a3a1a':'#fff';if(v===2&&(u===1||u===2||u===5||u===6))return'#5a4030';if(beard&&v>=5)return'#d8d0c0';if(v===5&&(u===3||u===4))return dk(skin,.15);if(v===6&&(u===3||u===4))return'#8a4a3a'}if(f===5&&v>=1)return dk(hat,.1);return skin},{pv:[0,24,0]});
  const robeP=bPart([-4,0,-3],[8,24,6],(f,u,v)=>{if(f===3)return'#2a2a2e';if(v===11)return'#3a2a1a';if(f===4&&v>12&&u>=2&&u<=5)return dk(robe,.25);if(v>=22)return dk(robe,.3);return v%6===0?shd(robe,.08):robe});
  const armsX=bPart([-6,14,2],[12,4,4],(f,u,v)=>f===4&&(u<2||u>9)?skin:dk(robe,.08),{pv:[0,16,4]});
  const brim=bPart([-6,32,-6],[12,1,12],(f)=>f===2?shd(hat,.1):dk(hat,.2)),crown=bPart([-4,33,-4],[8,3,8],(f,u,v)=>v===2&&f>=4?'#c84a3a':hat);
  return bFin([head,robeP,armsX,brim,crown],1.9/36)}
function bAnimal(k){const P=bPart,legs=(xs,zs,s,c,y=0)=>{const a=[];xs.forEach(x=>zs.forEach((z,j)=>a.push(P([x,y,z],s,(f,u,v)=>v>=s[1]-1?shd(c,-.4):c,{pv:[x+s[0]/2,y+s[1],z+s[2]/2],sw:(x<0)===(j===0)?1:-1}))));return a};
  if(k==='pig'){const c='#f0a0a8';return bFin([P([-5,6,-8],[10,8,16],(f,u,v)=>hsh(u,v,f)<.08?'#e88a96':c),P([-4,7,8],[8,8,8],(f,u,v)=>f===4&&v===3&&(u===1||u===6)?'#1a1a1a':f===4&&v===2&&(u===1||u===6)?'#fff':c,{pv:[0,11,8]}),P([-2,8,16],[4,3,1],(f,u,v)=>f===4&&v===1&&(u===0||u===3)?'#8a3a48':'#e07a88'),...legs([-5,1],[-7,4],[4,6,4],'#e890a0')],1/16)}
  if(k==='cow'){const c='#5a3a2a',spot=(u,v,f)=>hsh(Math.floor(u/3),Math.floor(v/3),f+11)<.35;return bFin([P([-6,10,-9],[12,10,18],(f,u,v)=>spot(u,v,f)?'#f0ece4':c),P([-4,12,9],[8,8,6],(f,u,v)=>f===4?(v>=5?'#e8c8b0':v===2&&(u===1||u===6)?'#1a1a1a':v===2&&(u===2||u===5)?'#fff':c):c,{pv:[0,16,9]}),P([-6,19,10],[2,2,2],()=>'#e8e0c8'),P([4,19,10],[2,2,2],()=>'#e8e0c8'),...legs([-6,2],[-8,5],[4,10,4],'#4a2e20')],1/16)}
  if(k==='sheep'){return bFin([P([-6,8,-8],[12,10,16],(f,u,v)=>hsh(u,v,f+5)<.3?'#dcdcd4':'#f4f4ee'),P([-3,11,8],[6,7,6],(f,u,v)=>f===4?(v===2&&(u===1||u===4)?'#1a1a1a':v===2&&(u===0||u===5)?'#fff':v>=5&&(u===2||u===3)?'#b08a7a':'#c8b8a8'):v<2?'#f4f4ee':'#c8b8a8',{pv:[0,14,8]}),...legs([-6,2],[-7,3],[4,8,4],'#c8b8a8')],1/16)}
  if(k==='chicken'){return bFin([P([-3,3,-4],[6,6,8],(f,u,v)=>f===0||f===1?(v>1&&v<5&&u>1&&u<6?'#e8e8e0':'#ffffff'):'#ffffff'),P([-2,7,3],[4,6,3],(f,u,v)=>f===4&&v===1&&(u===0||u===3)?'#1a1a1a':'#ffffff',{pv:[0,7,4]}),P([-2,9,6],[4,2,2],()=>'#f0a020'),P([-1,7,6],[2,2,1],()=>'#d82a2a'),P([-2,0,0],[1,3,1],()=>'#f0a020',{pv:[-1.5,3,.5],sw:1}),P([1,0,0],[1,3,1],()=>'#f0a020',{pv:[1.5,3,.5],sw:-1})],1/16)}
  if(k==='rabbit'){const c='#a07a5a';return bFin([P([-3,2,-4],[6,5,8],(f,u,v)=>f===5&&v<3&&u>1&&u<4?'#f4f4ee':c),P([-2,4,3],[4,4,4],(f,u,v)=>f===4&&v===1&&(u===0||u===3)?'#1a1a1a':f===4&&v===3&&(u===1||u===2)?'#e8a0a8':c,{pv:[0,6,4]}),P([-2,8,4],[1,4,1],(f,u,v)=>v>0?'#e8b0b0':c),P([1,8,4],[1,4,1],(f,u,v)=>v>0?'#e8b0b0':c),...legs([-3,1],[-4,2],[2,2,2],shd(c,-.15))],1/16)}
  if(k==='spider'){const c='#2a2228',parts=[P([-5,4,-12],[10,8,12],(f,u,v)=>f===2&&hsh(u,v,7)<.15?'#8a1a1a':v===0?'#3a3038':c),P([-4,4,0],[8,8,8],(f,u,v)=>f===4&&(v===2||v===4)&&(u===1||u===2||u===5||u===6)?'#ff2a2a':c,{pv:[0,8,0]})];
    for(let i=0;i<4;i++)for(const sd of[1,-1]){const z=-2+i*-3+2;parts.push(P([sd>0?5:-19,6,z],[14,2,2],()=>c,{pv:[sd>0?5:-5,7,z+1],rz:sd>0?-.45:.45,ry:(i-1.5)*.25*sd,sw:(i%2?1:-1)*sd}))}return bFin(parts,1/16)}
  if(k==='gloomer'){return bFin([P([-6,0,-6],[12,12,12],(f,u,v)=>{if(f===4){if(v>=4&&v<=6&&(u>=2&&u<=4||u>=7&&u<=9))return v===5&&(u===3||u===8)?'#7a3a00':'#ffd36e';if(v===9&&u>=3&&u<=8)return u%2?'#fff':'#1a0f30'}return v<3?'#6a4bb0':'#4a2f80'})],1/16)}
  return null}
const BMODEL={};
function bModelOf(e){const key=e.mk||(e.mk=e.mob?e.k:e.vill?'v:'+e.prof:'h:'+JSON.stringify(e.L||{}));let m=BMODEL[key];if(m)return m;
  if(e.mob){m=e.k==='shambler'?bHumanoid({c:'#2f8a8a',hair:'#2f5a2a',skin:'#5f9a4a',pants:'#3a3f9a'},'shambler'):e.k==='archer'?bHumanoid({c:'#d8d8d0',hair:'#d8d8d0',skin:'#d8d8d0',pants:'#d8d8d0'},'archer'):bAnimal(e.k)}
  else if(e.vill)m=bVillager(e.prof,e.skin||'#e8b48a',e.beard);else m=bHumanoid(e.L||bLookOf('#3d8bea','x'));
  const ks=Object.keys(BMODEL);if(ks.length>80)delete BMODEL[ks[0]];return BMODEL[key]=m}
/* ray against a model in model space (px units). Returns t, sets BRC (colour) and BRS (face light) */
let BRC=0,BRS=1;const BFL=[.74,.74,1,.5,.9,.82];
function bPose(M,ph,mv){const sw=mv?Math.sin(ph)*.75:0;return M.parts.map(p=>{const ax=p.rx+p.sw*sw;return[Math.cos(ax),Math.sin(ax),Math.cos(p.rz),Math.sin(p.rz),Math.cos(p.ry),Math.sin(p.ry)]})}
function bRayM(M,T,ox,oy,oz,dx,dy,dz){let best=1e9;const ps=M.parts;
  for(let i=0;i<ps.length;i++){const p=ps[i],t=T[i],cx=p.pv[0],cy=p.pv[1],cz=p.pv[2];let x=ox-cx,y=oy-cy,z=oz-cz,a=dx,b=dy,c=dz,q;
    if(p.ry){const C=t[4],S=t[5];q=x*C+z*S;z=-x*S+z*C;x=q;q=a*C+c*S;c=-a*S+c*C;a=q}
    if(p.rz){const C=t[2],S=t[3];q=x*C+y*S;y=-x*S+y*C;x=q;q=a*C+b*S;b=-a*S+b*C;a=q}
    if(t[1]!==0){const C=t[0],S=t[1];q=y*C+z*S;z=-y*S+z*C;y=q;q=b*C+c*S;c=-b*S+c*C;b=q}
    x+=cx;y+=cy;z+=cz;const x0=p.o[0],y0=p.o[1],z0=p.o[2],x1=x0+p.s[0],y1=y0+p.s[1],z1=z0+p.s[2];let tn=-1e9,tf=1e9,ax=-1,sg=0,t1,t2;
    if(a>-1e-9&&a<1e-9){if(x<x0||x>x1)continue}else{t1=(x0-x)/a;t2=(x1-x)/a;if(t1>t2){q=t1;t1=t2;t2=q}if(t1>tn){tn=t1;ax=0;sg=a>0?-1:1}if(t2<tf)tf=t2}
    if(b>-1e-9&&b<1e-9){if(y<y0||y>y1)continue}else{t1=(y0-y)/b;t2=(y1-y)/b;if(t1>t2){q=t1;t1=t2;t2=q}if(t1>tn){tn=t1;ax=1;sg=b>0?-1:1}if(t2<tf)tf=t2}
    if(c>-1e-9&&c<1e-9){if(z<z0||z>z1)continue}else{t1=(z0-z)/c;t2=(z1-z)/c;if(t1>t2){q=t1;t1=t2;t2=q}if(t1>tn){tn=t1;ax=2;sg=c>0?-1:1}if(t2<tf)tf=t2}
    if(tf<tn||tn<0||tn>=best)continue;const hx=x+a*tn,hy=y+b*tn,hz=z+c*tn;let f,u,v;
    if(ax===0){f=sg>0?0:1;u=hz-z0;v=y1-hy}else if(ax===1){f=sg>0?2:3;u=hx-x0;v=hz-z0}else{f=sg>0?4:5;u=sg>0?x1-hx:hx-x0;v=y1-hy}
    const[fw,fh]=p.fd[f],col=p.tx[f][Math.min(fh-1,Math.max(0,v|0))*fw+Math.min(fw-1,Math.max(0,u|0))];if((col>>>24)<128)continue;best=tn;BRC=col;BRS=BFL[f]}
  return best}
function bToModel(e,M,wx,wy,wz){const fx=Math.cos(e.yw||0),fy=Math.sin(e.yw||0);return[(wx*fy-wy*fx)/M.sc,wz/M.sc,(wx*fx+wy*fy)/M.sc]}
/* list of everything with a body: other players, bots, villagers, mobs (and me, in the angled view) */
function bBodies(me){const now=Date.now(),L=[],bob=e=>e.ph||performance.now()/130;
  if(me)L.push({x:BL.p.x,y:BL.p.y,z:BL.p.z,yw:BL.fp?BL.yaw:(BL.myYaw||0),L:BL.myL,mv:BL.moving,ph:performance.now()/110,me:1});
  Object.values(BL.others).forEach(o=>{if(now-o.t<20000)L.push({x:o.rx,y:o.ry,z:o.rz,yw:o.yw||0,L:o.L||(o.L=bLookOf(o.c,o.n)),mv:o.mv,ph:performance.now()/110,n:o.n,hit:o.hitT&&now-o.hitT<200})});
  (BL.bots||[]).forEach(b=>L.push({x:b.x,y:b.y,z:b.z,yw:b.yaw||0,L:b.L,mv:b.wait<=0||b.angry>0,ph:b.ph,n:b.n+' 🤖',hit:b.hitT&&now-b.hitT<200}));
  (BL.vill||[]).forEach(v=>L.push({x:v.x,y:v.y,z:v.z,yw:v.yaw||0,vill:1,prof:v.prof,skin:v.skin,beard:v.beard,mv:false,ph:0,n:`${v.n} · ${BPROF[v.prof][0]}`}));
  BL.mobs.forEach(m=>L.push({x:m.x,y:m.y,z:m.z+(m.k==='gloomer'?Math.abs(Math.sin(m.ph||0))*.12:0),yw:m.yaw||0,mob:1,k:m.k,mv:m.mv,ph:m.ph||0,hit:m.hit>0,_m:m}));return L}
/* first person: trace bodies into the low-res buffer with the same depth buffer as the blocks */
function bFPBodies(o){const{RW,RH,buf,dep,ex,ey,ez,fx,fy,fz,rx,ry,ux,uy,uz,tanH,tanV,day,n,hor,MAXT}=o,tags=[],mix=(a,b,k)=>a+(b-a)*k;
  const proj=(X,Y,Z)=>{const ax=X-ex,ay=Y-ey,az=Z-ez,d=ax*fx+ay*fy+az*fz;if(d<.12)return null;return[((ax*rx+ay*ry)/d/tanH+1)/2*RW,(1-(ax*ux+ay*uy+az*uz)/d/tanV)/2*RH,d]};
  bBodies(false).forEach(e=>{const dx0=e.x-ex,dy0=e.y-ey;if(dx0*dx0+dy0*dy0>MAXT*MAXT)return;const M=bModelOf(e),R=M.r;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,behind=0;
    for(const cx of[-R,R])for(const cy of[-R,R])for(const cz of[0,M.hb]){const P=proj(e.x+cx,e.y+cy,e.z+cz);if(!P){behind++;continue}x0=Math.min(x0,P[0]);x1=Math.max(x1,P[0]);y0=Math.min(y0,P[1]);y1=Math.max(y1,P[1])}
    if(behind===8)return;if(behind){x0=0;x1=RW;y0=0;y1=RH}x0=Math.max(0,Math.floor(x0));x1=Math.min(RW-1,Math.ceil(x1));y0=Math.max(0,Math.floor(y0));y1=Math.min(RH-1,Math.ceil(y1));if(x1<x0||y1<y0)return;
    const T=bPose(M,e.ph,e.mv),O=bToModel(e,M,ex-e.x,ey-e.y,ez-e.z);let any=0;
    for(let j=y0;j<=y1;j++){const vy=(1-2*(j+.5)/RH)*tanV;for(let i=x0;i<=x1;i++){const vx=(2*(i+.5)/RW-1)*tanH,dx=fx+rx*vx+ux*vy,dy=fy+ry*vx+uy*vy,dz=fz+uz*vy,D=bToModel(e,M,dx,dy,dz),t=bRayM(M,T,O[0],O[1],O[2],D[0],D[1],D[2]),k=j*RW+i;
      if(t<dep[k]){any=1;const c=e.hit?0xffffffff:BRC,li=Math.min(1.15,BRS*(day+.25*n)),f=Math.min(1,(t*Math.hypot(dx,dy,dz)/MAXT)**2);
        buf[k]=0xff000000|(Math.round(mix(((c>>16)&255)*li,hor[2],f))<<16)|(Math.round(mix(((c>>8)&255)*li,hor[1],f))<<8)|Math.round(mix((c&255)*li,hor[0],f));dep[k]=t}}}
    if(e.n&&any){const P=proj(e.x,e.y,e.z+M.hb+.15);if(P&&P[2]<24)tags.push([P[0],P[1],e.n,P[2]])}});
  return tags}
/* angled view: trace each body into a small cached picture (16 facings x 8 walk frames) with rays along the view direction */
const BISO=new Map();
function bIsoBody(e){const M=bModelOf(e),Q=2,W=64*Q,H=84*Q,TAU=Math.PI*2,yq=((Math.round((e.yw||0)/TAU*16)%16)+16)%16,fr=e.mv?Math.floor(((((e.ph||0)%TAU)+TAU)%TAU)/TAU*8):0,key=e.mk+'|'+yq+'|'+fr+'|'+(e.hit?1:0);
  let cv=BISO.get(key);if(cv){BISO.delete(key);BISO.set(key,cv);return cv}
  cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d'),im=x.createImageData(W,H),b=new Uint32Array(im.data.buffer),e2={yw:yq/16*TAU},T=bPose(M,fr/8*TAU,e.mv),D=bToModel(e2,M,-1,-1,-1);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const sx=(i-W/2+.5)/Q,sy=(j-H+12*Q+.5)/Q,a=(sx/16+sy/8)/2,bb=(sy/8-sx/16)/2,O=bToModel(e2,M,a+3,bb+3,3),t=bRayM(M,T,O[0],O[1],O[2],D[0],D[1],D[2]);
    if(t<1e9){const c=e.hit?0xffd8d8ff:BRC,li=BRS*1.05;b[j*W+i]=0xff000000|(Math.min(255,((c>>16)&255)*li)<<16)|(Math.min(255,((c>>8)&255)*li)<<8)|Math.min(255,(c&255)*li)}}
  x.putImageData(im,0,0);bOutline(cv);BISO.set(key,cv);if(BISO.size>500)BISO.delete(BISO.keys().next().value);return cv}

/* --- rendering --- */
function bDraw(){if(BL.fp)return bFP();const cv=BL.cv,x=BL.ctx,W=cv.width,H=cv.height,Z=BL.Z,p=BL.p;x.imageSmoothingEnabled=false;
  const n=bNight();const sky=x.createLinearGradient(0,0,0,H);sky.addColorStop(0,n>.5?'#0b1330':'#7cc8f5');sky.addColorStop(1,n>.5?'#1a2550':'#cdeeff');x.fillStyle=sky;x.fillRect(0,0,W,H);
  const cx=W/2-(p.x-p.y)*16*Z,cy=H/2-((p.x+p.y)*8-p.z*16)*Z+10*Z;BL.cam={cx,cy,Z};
  const px=Math.floor(p.x),py=Math.floor(p.y),pz=Math.floor(p.z+.01);let roof=false;for(let z=pz+2;z<BH;z++){if(bOpaque(bGet(px,py,z))||bOpaque(bGet(px+1,py+1,z))){roof=true;break}}BL.maxZ=roof?pz+2:BH;
  const R=Math.ceil(Math.max(W,H)/(16*Z)/1.4)+2,ents=[];
  bBodies(true).forEach(e=>ents.push(e));
  const byS={};ents.forEach(e=>{const s=Math.floor(e.x)+Math.floor(e.y);(byS[s]=byS[s]||[]).push(e)});
  const sz=32*Z/2,hover=BL.mdown||BL.mouse?bPick():null;
  for(let s=px+py-2*R;s<=px+py+2*R;s++){for(let xx=Math.max(0,s-BD+1);xx<=Math.min(BW-1,s);xx++){const yy=s-xx;if(Math.abs(xx-px)>R||Math.abs(yy-py)>R)continue;
      const bx=cx+(xx-yy)*16*Z-16*Z;if(bx<-32*Z||bx>W)continue;
      const sF=(xx+yy)-(px+py),cutC=sF>=-1&&sF<=18&&Math.abs((xx-yy)-(px-py))<=Math.max(3,sF*.7);
      for(let z=0;z<BL.maxZ;z++){const b=BL.W[bIdx(xx,yy,z)];if(!b)continue;if(cutC&&z>=pz+2)break;const topZ=z+1>=BL.maxZ||cutC&&z+1>=pz+2;if(!topZ&&bOpaque(bGet(xx,yy,z+1))&&bOpaque(bGet(xx+1,yy,z))&&bOpaque(bGet(xx,yy+1,z)))continue;
        const by=cy+((xx+yy)*8-z*16-16)*Z;if(by>H||by<-40*Z)continue;
        if(BT[b].liquid&&bGet(xx,yy,z+1)===9)continue;
        x.drawImage(BL.spr[b],bx,by,sz*2,sz*2);
        if(hover&&hover.x===xx&&hover.y===yy&&hover.z===z){x.strokeStyle=bReach(hover)?'#ffffffcc':'#ff5a5a99';x.lineWidth=Z;x.beginPath();x.moveTo(bx+16*Z,by);x.lineTo(bx+32*Z,by+8*Z);x.lineTo(bx+16*Z,by+16*Z);x.lineTo(bx,by+8*Z);x.closePath();x.stroke();
          if(BL.mine&&BL.mine.x===xx&&BL.mine.y===yy&&BL.mine.z===z){x.fillStyle='#00000066';const f=BL.mine.p;for(let i=0;i<8*f;i++){x.fillRect(bx+(8+((i*37)%16))*Z,by+(3+((i*23)%20))*Z,2*Z,Z)}}}}}
    (byS[s]||[]).forEach(e=>bDrawEnt(x,e,cx,cy,Z))}
  x.save();x.globalAlpha=.38;bDrawEnt(x,{x:p.x,y:p.y,z:p.z,me:1},cx,cy,Z);x.restore();
  (BL.arrows||[]).forEach(a=>{const l=Math.hypot(a.vx,a.vy,a.vz)||1,S2=(X,Y,Zz)=>[cx+(X-Y)*16*Z,cy+((X+Y)*8-Zz*16)*Z],A=S2(a.x,a.y,a.z),B=S2(a.x-a.vx/l*.8,a.y-a.vy/l*.8,a.z-a.vz/l*.8);x.strokeStyle='#5a3a20';x.lineWidth=2*Z;x.beginPath();x.moveTo(A[0],A[1]);x.lineTo(B[0],B[1]);x.stroke()});
  if(n>0){const L=BL.dark||(BL.dark=document.createElement('canvas'));L.width=W;L.height=H;const d=L.getContext('2d');d.fillStyle=`rgba(6,10,30,${.62*n})`;d.fillRect(0,0,W,H);d.globalCompositeOperation='destination-out';
    const hole=(sx,sy,r,a)=>{const g=d.createRadialGradient(sx,sy,0,sx,sy,r);g.addColorStop(0,`rgba(0,0,0,${a})`);g.addColorStop(1,'rgba(0,0,0,0)');d.fillStyle=g;d.fillRect(sx-r,sy-r,r*2,r*2)};
    hole(W/2,H/2,([17,19].includes(bHeld()?.id)||[17,19].includes(BL.off?.id))?130*Z:90*Z,([17,19].includes(bHeld()?.id)||[17,19].includes(BL.off?.id))?1:.55);for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++)for(let z=Math.max(0,pz-4);z<Math.min(BL.maxZ,pz+6);z++){const b=bGet(px+i,py+j,z);if(b&&BT[b].light){const sx=cx+(px+i-py-j)*16*Z,sy=cy+((px+i+py+j)*8-z*16+8)*Z;hole(sx,sy,110*Z,1)}}
    d.globalCompositeOperation='source-over';x.drawImage(L,0,0)}}
/* --- practice bots: pretend players that wander, work and chat (local to each screen, always marked 🤖) --- */
const BOTN=[['PixelPanda','#ff8a3d','#1e1a1a','#f1c9a5','#2f3e66'],['NovaBuilds','#b46bff','#e2c27a','#e8b48a','#3a3a44'],['Mathlete42','#2bc7c9','#5a3418','#8d5a3b','#1f4a3a'],['CraftyKai','#ff6fae','#7a2e1a','#c68a5e','#4a3a2a']];
const BOTL=['Anyone found iron yet? I dug down like 4 blocks 😅','Tip: torches keep the Gloomers away at night','Just got 5 in a row on the recharge questions!','slope = rise over run, that one saves me every time','building a lighthouse by the beach, come see','night is coming, get your torches ready 🔦','i keep forgetting to distribute the negative lol','crystal pickaxe needs 3 crystals, they are deep underground','who wants to build a bridge across the lake?','derivative of x² is 2x, free energy 😎','my energy bar is empty again, brb doing math','found coal under the big hill!','pro tip: logs → planks → sticks → pickaxe','quadratic formula speedrun anyone?','this view from the top of the mountain 🏔️','placing glass windows on my house, looks so good'];
function bBotsInit(){BL.bots=BOTN.map(([n,c,hair,skin,pants],i)=>{const x=BSPX+(i-1.5)*2.5,y=BSPY-3-(i%2)*2;return{n,c,hp:20,L:{c,hair,skin,pants,ar:[[ 'i','i',0,0],[0,'c',0,0],[0,0,0,0],['g',0,'g','g']][i]},x,y,z:bBotTop(Math.floor(x),Math.floor(y),BH-1)??10,f:1,tx:null,ty:0,wait:1+Math.random()*4,sw:0,ph:Math.random()*6}});BL.botChat=[];BL.botT=6+Math.random()*8}
function bBotTop(x,y,from){for(let z=Math.min(BH-1,from);z>=1;z--){const b=bGet(x,y,z);if(b===5||b===6||b===27)continue;if(b===9)return null;if(bSolid(b))return z+1}return null}
function bBots(dt){if(!BL.bots)return;const p=BL.p;
  BL.bots.forEach(b=>{b.ph+=dt*8;if(bBotFight(b,dt))return;if(b.wait>0){b.wait-=dt;b.sw=b.work?b.sw+dt*10:0;if(b.wait<=0){b.work=false;b.tx=null}return}
    if(b.tx==null){const a=Math.random()*6.28,d=2+Math.random()*9,cxp=Math.hypot(b.x-p.x,b.y-p.y)>16?p.x:b.x,cyp=Math.hypot(b.x-p.x,b.y-p.y)>16?p.y:b.y;b.tx=Math.max(2,Math.min(BW-3,cxp+Math.cos(a)*d));b.ty=Math.max(2,Math.min(BD-3,cyp+Math.sin(a)*d));b.tries=0}
    const dx=b.tx-b.x,dy=b.ty-b.y,d=Math.hypot(dx,dy);if(Math.hypot(b.x+dx/d*.3-p.x,b.y+dy/d*.3-p.y)<1.3&&Math.hypot(b.x-p.x,b.y-p.y)>=1.2){b.tx=null;return}if(d<.3){b.wait=1.5+Math.random()*5;b.work=Math.random()<.45;return}
    const sp=2.1*dt,nx=b.x+dx/d*sp,ny=b.y+dy/d*sp,tz=bBotTop(Math.floor(nx),Math.floor(ny),Math.floor(b.z)+1);
    if(tz==null||tz-b.z>1.01){if(++b.tries>3)b.tx=null;else{b.tx=b.x+(Math.random()-.5)*6;b.ty=b.y+(Math.random()-.5)*6}return}
    b.x=nx;b.y=ny;b.z+=(tz-b.z)*Math.min(1,dt*12);if(Math.abs(tz-b.z)<.02)b.z=tz;b.f=dx-dy>=0?1:-1;b.yaw=Math.atan2(dy,dx)});
  if((BL.botT-=dt)<=0){BL.botT=25+Math.random()*35;const b=BL.bots[Math.floor(Math.random()*BL.bots.length)];bBotSay(b,BOTL[Math.floor(Math.random()*BOTL.length)])}}
function bBotSay(b,x){BL.botChat.push({n:b.n+' 🤖',x,t:Date.now(),bot:1});BL.botChat=BL.botChat.slice(-20);bChatDraw()}
function bBotHear(txt){if(!BL.bots)return;const low=txt.toLowerCase(),b=BL.bots[Math.floor(Math.random()*BL.bots.length)],me=S.uname||'friend';let r=null;
  const mm=low.replace(/×/g,'*').replace(/÷/g,'/').match(/(-?\d+(?:\.\d+)?)\s*([-+*x\/^])\s*(-?\d+(?:\.\d+)?)/);
  if(mm){const a=+mm[1],c=+mm[3],o=mm[2];const v=o==='+'?a+c:o==='-'?a-c:o==='/'?(c?a/c:NaN):o==='^'?Math.pow(a,c):a*c;r=isFinite(v)?`${mm[1]} ${o==='x'?'×':o} ${mm[3]} = ${+v.toFixed(4)} 🧮`:'dividing by zero? the universe says no 😵'}
  else if(/\b(hi|hello|hey|yo|sup|hii+)\b/.test(low))r=`hey ${me}! 👋 want to build something?`;
  else if(/\bbots?\b|real|are you/.test(low))r="yep, I'm a practice bot 🤖 real players show up in the online count at the top";
  else if(/help|how|\?/.test(low))r=['Press ⚡ Recharge (or R) to get energy from math questions','Hold the mouse on a block to mine it, right-click to place','Press E to craft. Start with planks from a log','Night is dangerous. Place torches or build a little house'][Math.floor(Math.random()*4)];
  else if(Math.random()<.4)r=['nice!','haha same','lets gooo 🚀','cool 😎','agreed'][Math.floor(Math.random()*5)];
  if(r)setTimeout(()=>{if(BL)bBotSay(b,r)},1200+Math.random()*1800)}
/* --- first-person view: a small voxel ray caster on a 2D canvas --- */
function bTexData(c){const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return new Uint32Array(d.buffer.slice(0))}
function bFPInit(){if(BL.TX)return;BL.TX=[];BL.DECO=new Uint8Array(BT.length);for(let i=1;i<BT.length;i++){const T=BT[i];if(T.deco){BL.DECO[i]=1;const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(bSprite(i),0,0,32,32,0,0,16,16);BL.TX[i]={s:bTexData(c)};continue}
    const t=bTexData(bTex(i,'top')),s=bTexData(bTex(i,'side'));BL.TX[i]={t,s,b:i===1?bTexData(bTex(2,'side')):t}}
  const per=c=>{const k=document.createElement('canvas');k.width=12;k.height=24;const x=k.getContext('2d'),r=(a,b,w,h,cl)=>{x.fillStyle=cl;x.fillRect(a,b,w,h)},hs=hsh(c.length,parseInt(c.slice(1),16)%97,5),hair=['#5a3418','#1e1a1a','#c98a3a','#7a2e1a','#e2c27a'][Math.floor(hs*5)],skin=['#e8b48a','#c68a5e','#8d5a3b','#f1c9a5'][Math.floor(hs*17)%4];
    r(3,0,6,1,hair);r(2,1,8,2,hair);r(2,3,8,5,skin);r(2,3,1,3,hair);r(9,3,1,2,hair);r(3,3,6,1,hair);r(4,5,1,1,'#fff');r(7,5,1,1,'#fff');r(4,5,1,1,'#13213c');r(7,5,1,1,'#13213c');r(5,7,2,1,'#b0604a');r(2,7,8,1,'#00000018');
    r(4,8,4,1,skin);r(2,9,8,7,c);r(2,9,8,1,'#ffffff45');r(5,9,2,2,'#ffffff30');r(2,13,8,1,'#00000025');r(0,9,2,6,c);r(10,9,2,6,c);r(0,14,2,2,skin);r(10,14,2,2,skin);r(0,9,1,6,'#00000030');r(11,9,1,6,'#00000030');
    r(2,16,8,1,'#3a2a1a');r(6,16,1,1,'#d8b04a');r(2,17,4,5,'#2f3e66');r(6,17,4,5,'#283657');r(5,17,1,5,'#1f2a45');r(2,22,4,2,'#1a1a1a');r(6,22,4,2,'#222');return bTexData(k)};
  BL.PT={};BL.PT.mob=(()=>{const k=document.createElement('canvas');k.width=8;k.height=8;const x=k.getContext('2d');x.fillStyle='#2a1a4a';x.fillRect(0,0,8,8);x.fillStyle='#5b3c96';x.fillRect(1,1,6,6);x.fillStyle='#ffd36e';x.fillRect(2,3,1,1);x.fillRect(5,3,1,1);x.fillStyle='#2a1a4a';x.fillRect(2,6,4,1);return bTexData(k)})();BL.PT.hit=new Uint32Array(64).fill(0xffffffff);BL.perTex=per;BL.rw=BL.rw||300}
function bLook(dx,dy){BL.yaw-=dx*.0032;BL.pitch=Math.max(-1.45,Math.min(1.45,BL.pitch-dy*.0032))}
function bPickFP(){const p=BL.p,cp=Math.cos(BL.pitch),dx=Math.cos(BL.yaw)*cp,dy=Math.sin(BL.yaw)*cp,dz=Math.sin(BL.pitch),ex=p.x,ey=p.y,ez=p.z+1.6;let prev=null;
  for(let t=0;t<5;t+=.02){const x=Math.floor(ex+dx*t),y=Math.floor(ey+dy*t),z=Math.floor(ez+dz*t),b=bGet(x,y,z);if(b&&!BT[b].liquid)return{x,y,z,b,px:prev?prev[0]:x,py:prev?prev[1]:y,pz:prev?prev[2]:z+1};if(!prev||prev[0]!==x||prev[1]!==y||prev[2]!==z)prev=[x,y,z]}return null}
function bAimAt(m){const p=BL.p,cp=Math.cos(BL.pitch),fx=Math.cos(BL.yaw)*cp,fy=Math.sin(BL.yaw)*cp,fz=Math.sin(BL.pitch),rx=m.x-p.x,ry=m.y-p.y,rz=m.z+.5-(p.z+1.6),d=Math.hypot(rx,ry,rz);return d<3.5&&(rx*fx+ry*fy+rz*fz)/d>.88}
function bFP(){const t0=performance.now();bFPInit();const cv=BL.cv,ctx=BL.ctx,W=cv.width,H=cv.height;const RW=BL.rw,RH=Math.max(60,Math.round(RW*H/W));
  if(!BL.fb||BL.fb.width!==RW||BL.fb.height!==RH){BL.fb=document.createElement('canvas');BL.fb.width=RW;BL.fb.height=RH;BL.fbx=BL.fb.getContext('2d');BL.img=BL.fbx.createImageData(RW,RH);BL.buf=new Uint32Array(BL.img.data.buffer);BL.dep=new Float32Array(RW*RH)}
  const buf=BL.buf,dep=BL.dep,Wd=BL.W,TX=BL.TX,DECO=BL.DECO,p=BL.p,yaw=BL.yaw,pit=BL.pitch,BWD=BW*BD;
  const cp=Math.cos(pit),fx=Math.cos(yaw)*cp,fy=Math.sin(yaw)*cp,fz=Math.sin(pit),rx=Math.sin(yaw),ry=-Math.cos(yaw),ux=-ry*0+ry*fz,uy=-rx*fz,uz=rx*fy-ry*fx;
  const tanH=.72,tanV=tanH*RH/RW,ex=p.x,ey=p.y,ez=p.z+1.6,n=bNight(),day=1-.72*n,MAXT=48,cdr=performance.now()/1000*.5;
  const mix=(a,b,k)=>a+(b-a)*k,zen=[mix(96,6,n),mix(170,10,n),mix(235,34,n)],hor=[mix(200,22,n),mix(230,32,n),mix(252,66,n)];
  const ca=bDay()*Math.PI*2-Math.PI/2,sunx=Math.cos(ca)*.6,suny=.5,sunz=Math.sin(-ca),sl=Math.hypot(sunx,suny,sunz);
  const L=[];if([17,19].includes(bHeld()?.id)||[17,19].includes(BL.off?.id))L.push(ex,ey,ez-.6);for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++)for(let z=Math.max(0,Math.floor(ez)-6);z<Math.min(BH,Math.floor(ez)+7);z++){const b=bGet(Math.floor(ex)+i,Math.floor(ey)+j,z);if(b&&BT[b].light&&L.length<24)L.push(Math.floor(ex)+i+.5,Math.floor(ey)+j+.5,z+.4)}
  const hv=BL.hov=bPickFP(),mn=BL.mine;
  let k=0;
  for(let j=0;j<RH;j++){const vy=(1-2*(j+.5)/RH)*tanV;
   for(let i=0;i<RW;i++,k++){const vx=(2*(i+.5)/RW-1)*tanH;let dx=fx+rx*vx+ux*vy,dy=fy+ry*vx+uy*vy,dz=fz+uz*vy;if(dx===0)dx=1e-9;if(dy===0)dy=1e-9;if(dz===0)dz=1e-9;
    let ix=Math.floor(ex),iy=Math.floor(ey),iz=Math.floor(ez);const sx=dx>0?1:-1,sy=dy>0?1:-1,sz=dz>0?1:-1,tdx=Math.abs(1/dx),tdy=Math.abs(1/dy),tdz=Math.abs(1/dz);
    let tmx=(dx>0?ix+1-ex:ex-ix)*tdx,tmy=(dy>0?iy+1-ey:ey-iy)*tdy,tmz=(dz>0?iz+1-ez:ez-iz)*tdz,t=0,ax=-1,col=-1,sh=1,wat=0,hx=0,hy=0,hz=0,hit=0;
    while(t<MAXT){
     if(iz>=BH){if(dz>0)break}else if(iz<0)break;
     else if(ax>=0){let b;if(ix>=0&&iy>=0&&ix<BW&&iy<BD)b=Wd[ix+iy*BW+iz*BWD];else b=iz<=2?8:iz<=SEA?9:0;
      if(b){if(b===9){wat++}
       else if(DECO[b]){const te=Math.min(tmx,tmy,tmz),tx=TX[b].s;let best=1e9,bc=0;
         let tp=(ix+.5-ex)/dx;if(tp>=t&&tp<=te){const u=ey+dy*tp-iy,v=1-(ez+dz*tp-iz),c=tx[((v*16|0)&15)*16+((u*16|0)&15)];if(c>>>24>100){best=tp;bc=c}}
         tp=(iy+.5-ey)/dy;if(tp>=t&&tp<=te&&tp<best){const u=ex+dx*tp-ix,v=1-(ez+dz*tp-iz),c=tx[((v*16|0)&15)*16+((u*16|0)&15)];if(c>>>24>100){best=tp;bc=c}}
         if(bc){t=best;col=bc;sh=1.1;hx=ex+dx*t;hy=ey+dy*t;hz=ez+dz*t;hit=1;break}}
       else{hx=ex+dx*t;hy=ey+dy*t;hz=ez+dz*t;let u,v,tx;const T=TX[b];
         if(ax===2){u=hx-ix;v=hy-iy;if(sz<0){tx=T.t;sh=1}else{tx=T.b;sh=.5}}else if(ax===0){u=hy-iy;v=1-(hz-iz);tx=T.s;sh=sx>0?.72:.86}else{u=hx-ix;v=1-(hz-iz);tx=T.s;sh=sy>0?.62:.8}
         const c=tx[((v*16|0)&15)*16+((u*16|0)&15)];
         if(c>>>24>=200){col=c;hit=1;
           if(hv&&ix===hv.x&&iy===hv.y&&iz===hv.z){if(u<.05||u>.95||v<.05||v>.95){col=0xff202020;sh=1}else if(mn&&mn.x===ix&&mn.y===iy&&mn.z===iz&&((((u*8|0)*7+(v*8|0)*13)%17)/17)<mn.p)sh*=.45}
           break}
         else if(c>>>24>40&&b===15)wat+=.3}}}
     if(tmx<tmy){if(tmx<tmz){ix+=sx;t=tmx;tmx+=tdx;ax=0}else{iz+=sz;t=tmz;tmz+=tdz;ax=2}}else{if(tmy<tmz){iy+=sy;t=tmy;tmy+=tdy;ax=1}else{iz+=sz;t=tmz;tmz+=tdz;ax=2}}}
    const ln=Math.hypot(dx,dy,dz);let r,g,bb;
    if(hit){let li=sh*day;if(n>0&&L.length)for(let q=0;q<L.length;q+=3){const d2=(L[q]-hx)**2+(L[q+1]-hy)**2+(L[q+2]-hz)**2;if(d2<42){li+=(1-Math.sqrt(d2)/6.5)*.95*n*sh}}
      r=(col&255)*li;g=(col>>8&255)*li;bb=(col>>16&255)*li;const f=Math.min(1,(t*ln/MAXT)**2);r=mix(r,hor[0],f);g=mix(g,hor[1],f);bb=mix(bb,hor[2],f);dep[k]=t}
    else{const zn=dz/ln,q=Math.max(0,Math.min(1,zn*1.6+.15));r=mix(hor[0],zen[0],q);g=mix(hor[1],zen[1],q);bb=mix(hor[2],zen[2],q);dep[k]=1e9;
      const sd=(dx*sunx+dy*suny+dz*sunz)/(ln*sl);if(n<.5&&sd>.9975){r=255;g=250;bb=210}else if(n<.5&&sd>.99){r=mix(r,255,.5);g=mix(g,240,.5);bb=mix(bb,190,.5)}
      else if(zn>.03&&(()=>{const tc=(46-ez)/dz,cx=ex+dx*tc+cdr,cy=ey+dy*tc,cv=hsh(Math.floor(cx/10),Math.floor(cy/7),31);if(cv>.66){const al=Math.max(0,1-tc*ln/320)*.9;r=mix(r,mix(255,60,n),al);g=mix(g,mix(255,66,n),al);bb=mix(bb,mix(255,90,n),al);return al>.3}return false})()){}
      else if(n>.4&&zn>0){const h=((Math.round(dx/ln*160)*73856093)^(Math.round(dy/ln*160)*19349663)^(Math.round(zn*160)*83492791))>>>0;if(h%1009<3){r=g=bb=230*n}}}
    if(wat){const a=Math.min(.75,.3+wat*.06);r=mix(r,40,a);g=mix(g,110,a);bb=mix(bb,210,a);if(!hit)dep[k]=1e9}
    buf[k]=0xff000000|(Math.min(255,bb)<<16)|(Math.min(255,g)<<8)|Math.min(255,r)}}
  const tags0=bFPBodies({RW,RH,buf,dep,ex,ey,ez,fx,fy,fz,rx,ry,ux,uy,uz,tanH,tanV,day,n,hor,MAXT});
  BL.fbx.putImageData(BL.img,0,0);ctx.imageSmoothingEnabled=false;ctx.drawImage(BL.fb,0,0,W,H);
  const sc=W/RW,sc2=H/RH,dp=BL.dp||1,tags=tags0.map(([a,b,q,d])=>[a*sc,b*sc2,q,d]);
  tags.forEach(([x,y,s,d])=>{const fs=Math.max(11,Math.min(17,100/d))*dp;ctx.font=`700 ${fs}px Inter,system-ui,sans-serif`;ctx.textAlign='center';const tw=ctx.measureText(s).width+10*dp;ctx.fillStyle='#000000b0';ctx.fillRect(x-tw/2,y-fs*1.8,tw,fs*1.45);ctx.fillStyle='#fff';ctx.fillText(s,x,y-fs*.75)});
  (BL.arrows||[]).forEach(a=>{const P=(X,Y,Z)=>{const ax=X-ex,ay=Y-ey,az=Z-ez,d=ax*fx+ay*fy+az*fz;return d<.2?null:[((ax*rx+ay*ry)/d/tanH+1)/2*W,(1-(ax*ux+ay*uy+az*uz)/d/tanV)/2*H,d]},l=Math.hypot(a.vx,a.vy,a.vz)||1,A=P(a.x,a.y,a.z),B=P(a.x-a.vx/l*.7,a.y-a.vy/l*.7,a.z-a.vz/l*.7);if(!A||!B)return;const q=Math.max(0,Math.min(RW*RH-1,Math.floor(A[1]/sc2)*RW+Math.floor(A[0]/sc)));if(dep[q]<A[2])return;ctx.strokeStyle='#5a3a20';ctx.lineWidth=Math.max(2,6/A[2])*dp;ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.stroke();ctx.fillStyle='#e8e8f0';ctx.fillRect(B[0]-2*dp,B[1]-2*dp,4*dp,4*dp)});
  /* held item */
  const hs=bHeld(),id=hs&&hs.id,oid=BL.off&&BL.off.id,ic=BL.icImg||(BL.icImg={}),gim=q=>{let im=ic[q];if(!im){im=new Image();im.src=bIcon(q);ic[q]=im}return im};if(oid!=null){const im=gim(oid);if(im.complete){const s=Math.round(H*.2);ctx.save();ctx.translate(s*.9,H-s*.5);ctx.rotate(.3);ctx.drawImage(im,-s/2,-s/2,s,s);ctx.restore()}}
  if(id!=null){const im=gim(id);
    if(im.complete){const s=Math.round(H*.26),mv=BL.keys.w||BL.keys.a||BL.keys.s||BL.keys.d||BL.touchMove,bob=mv?Math.sin(performance.now()/110)*s*.06:0,sw=BL.mdown?Math.sin(performance.now()/60)*.5:0;ctx.save();ctx.translate(W-s*.95,H-s*.55+bob);ctx.rotate(-.35+sw);ctx.drawImage(im,-s/2,-s/2,s,s);ctx.restore()}}
  /* crosshair */
  ctx.strokeStyle='#ffffffd0';ctx.lineWidth=2*dp;ctx.beginPath();ctx.moveTo(W/2-9*dp,H/2);ctx.lineTo(W/2+9*dp,H/2);ctx.moveTo(W/2,H/2-9*dp);ctx.lineTo(W/2,H/2+9*dp);ctx.stroke();
  const ms=performance.now()-t0;BL.fms=(BL.fms||ms)*.9+ms*.1;if(BL.fms>22&&BL.rw>160){BL.rw-=20;BL.fms=15}else if(BL.fms<10&&BL.rw<520){BL.rw+=20;BL.fms=15}}
/* --- clear, outlined block-people (players and bots) --- */
const BHAIR=['#5a3418','#1e1a1a','#c98a3a','#7a2e1a','#e2c27a','#3a2a5a'],BSKIN=['#f1c9a5','#e8b48a','#c68a5e','#8d5a3b','#5e3b26'],BPANT=['#2f3e66','#3a3a44','#4a3a2a','#1f4a3a','#5a2a3a'];
function bLookOf(c,name){let h=7;String(name||'').split('').forEach(ch=>h=(h*31+ch.charCodeAt(0))%100003);const r=k=>hsh(h,k,13);return{c:c||'#3d8bea',hair:BHAIR[Math.floor(r(1)*BHAIR.length)],skin:BSKIN[Math.floor(r(2)*BSKIN.length)],pants:BPANT[Math.floor(r(3)*BPANT.length)]}}
const BCH={};
function bOutline(k){const x=k.getContext('2d'),W=k.width,H=k.height,im=x.getImageData(0,0,W,H),d=im.data,o=new Uint8ClampedArray(d);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const q=(j*W+i)*4;if(d[q+3])continue;let n=0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const ii=i+a,jj=j+b;if(ii>=0&&jj>=0&&ii<W&&jj<H&&d[((jj*W+ii)*4)+3]>0)n=1}if(n){o[q]=16;o[q+1]=18;o[q+2]=30;o[q+3]=235}}im.data.set(o);x.putImageData(im,0,0);return k}
function bChar(L,dir,fr){const key=[L.c,L.hair,L.skin,L.pants,dir,fr,(L.ar||[]).join('')].join();if(BCH[key])return BCH[key];const k=document.createElement('canvas');k.width=18;k.height=34;const x=k.getContext('2d');
  const r=(a,b,w,h,cl)=>{x.fillStyle=cl;x.fillRect(a+1,b+1,w,h)},sw=[0,1,0,-1][fr],D=(c,a)=>shd(c,-a),Lt=(c,a)=>shd(c,a),shoe='#24242c';
  if(dir>=2){if(dir===3){x.translate(18,0);x.scale(-1,1)}const s2=sw*2;
    r(6-s2,20,4,10,D(L.pants,.3));r(6-s2,30,4,2,'#151518');r(7+sw,8,3,6,D(L.c,.35));r(7+sw,14,3,4,D(L.skin,.25));
    r(5,8,6,12,L.c);r(5,8,6,1,Lt(L.c,.25));r(10,8,1,12,D(L.c,.2));r(5,9,1,9,Lt(L.c,.12));r(5,18,6,2,'#3a2a1a');r(10,18,1,2,'#e0b040');
    r(6+s2,20,4,10,L.pants);r(9+s2,20,1,10,D(L.pants,.18));r(6+s2,30,4,2,shoe);r(6+s2,30,4,1,'#3a3a44');
    r(6-sw,8,4,6,D(L.c,.08));r(6-sw,8,4,1,Lt(L.c,.2));r(6-sw,14,4,4,L.skin);r(9-sw,8,1,10,D(L.c,.25));
    r(4,0,8,8,L.skin);r(4,0,8,2,L.hair);r(4,2,4,3,L.hair);r(4,5,3,1,L.hair);r(8,2,3,1,L.hair);r(9,3,2,2,'#fff');r(10,3,1,2,'#13213c');r(10,6,2,1,'#a5503f');r(4,7,8,1,D(L.skin,.15));r(6,4,1,1,D(L.skin,.2))}
  else{const f=dir===0,lL=sw>0?1:0,lR=sw<0?1:0;
    r(4,20,4,10-lL,L.pants);r(4,30-lL,4,2,shoe);r(8,20,4,10-lR,D(L.pants,.12));r(8,30-lR,4,2,shoe);r(7,20,1,10,D(L.pants,.3));r(11,20,1,10,D(L.pants,.25));
    r(4,8,8,12,L.c);r(4,8,8,1,Lt(L.c,.28));r(4,9,1,11,Lt(L.c,.12));r(11,8,1,12,D(L.c,.22));
    if(f){r(6,8,4,1,L.skin);r(7,9,2,1,L.skin);r(6,11,4,3,D(L.c,.25));r(7,12,2,1,Lt(L.c,.45))}else{r(5,10,6,1,D(L.c,.12))}
    r(4,18,8,2,'#3a2a1a');if(f)r(7,18,2,2,'#e0b040');
    r(0,8+sw,4,6,D(L.c,.06));r(0,8+sw,4,1,Lt(L.c,.22));r(0,14+sw,4,4,L.skin);r(0,8+sw,1,10,Lt(L.c,.08));r(12,8-sw,4,6,D(L.c,.2));r(12,14-sw,4,4,D(L.skin,.15));r(15,8-sw,1,10,D(L.c,.32));
    if(f){r(4,0,8,8,L.skin);r(4,0,8,2,L.hair);r(4,2,1,3,L.hair);r(11,2,1,3,L.hair);r(5,2,3,1,L.hair);r(5,4,2,1,'#fff');r(6,4,1,1,'#13213c');r(9,4,2,1,'#fff');r(9,4,1,1,'#13213c');r(5,3,2,1,D(L.hair,.2));r(9,3,2,1,D(L.hair,.2));r(7,6,2,1,'#a5503f');r(11,5,1,3,D(L.skin,.15));r(4,7,8,1,D(L.skin,.12))}
    else{r(4,0,8,8,L.hair);r(4,0,8,1,Lt(L.hair,.2));r(11,1,1,7,D(L.hair,.2));r(5,7,6,1,D(L.skin,.2))}}
  const A=(L.ar||[]).map(m=>m?BAC[m]:null);
  if(dir>=2){const s2=sw*2;if(A[3]){r(6-s2,28,4,4,D(A[3],.25));r(6+s2,28,4,4,A[3])}if(A[2]){r(6-s2,20,4,8,D(A[2],.25));r(6+s2,20,4,8,A[2]);r(5,18,6,2,A[2])}if(A[1]){r(5,8,6,10,A[1]);r(5,8,6,1,Lt(A[1],.35));r(10,8,1,10,D(A[1],.2));r(6-sw,8,4,5,D(A[1],.08))}if(A[0]){r(4,0,8,3,A[0]);r(4,3,4,3,A[0]);r(4,0,8,1,Lt(A[0],.4))}}
  else{const f=dir===0,lL=sw>0?1:0,lR=sw<0?1:0;if(A[3]){r(4,28-lL,4,4,A[3]);r(8,28-lR,4,4,D(A[3],.12));r(4,28-lL,4,1,Lt(A[3],.3))}if(A[2]){r(4,20,4,8-lL,A[2]);r(8,20,4,8-lR,D(A[2],.12));r(4,18,8,2,A[2]);r(4,18,8,1,Lt(A[2],.3))}
    if(A[1]){r(4,8,8,10,A[1]);r(4,8,8,1,Lt(A[1],.35));r(11,8,1,10,D(A[1],.25));r(0,8+sw,4,5,D(A[1],.05));r(12,8-sw,4,5,D(A[1],.2));r(0,8+sw,4,1,Lt(A[1],.3));if(f){r(6,8,4,1,L.skin);r(7,10,2,5,Lt(A[1],.2))}}
    if(A[0]){if(f){r(4,0,8,2,A[0]);r(4,2,1,4,A[0]);r(11,2,1,4,A[0]);r(4,0,8,1,Lt(A[0],.4))}else{r(4,0,8,6,A[0]);r(4,0,8,1,Lt(A[0],.4))}}}
  return BCH[key]=bOutline(k)}
function bMobC(hit){const key='mob'+(hit?1:0);if(BCH[key])return BCH[key];const k=document.createElement('canvas');k.width=16;k.height=16;const x=k.getContext('2d'),r=(a,b,w,h,c)=>{x.fillStyle=c;x.fillRect(a+1,b+1,w,h)};
  if(hit){r(1,1,12,13,'#ffffff')}else{r(1,2,12,12,'#4a2f80');r(2,1,10,1,'#4a2f80');r(2,2,10,3,'#6a4bb0');r(3,1,2,1,'#7d5fc8');r(1,13,3,1,'#2a1a4a');r(6,13,2,1,'#2a1a4a');r(10,13,3,1,'#2a1a4a');r(3,6,3,3,'#ffd36e');r(8,6,3,3,'#ffd36e');r(4,7,1,1,'#7a3a00');r(9,7,1,1,'#7a3a00');r(4,10,6,2,'#1a0f30');r(5,10,1,1,'#fff');r(8,10,1,1,'#fff');r(12,4,1,8,'#3a2270')}
  return BCH[key]=bOutline(k)}
const bDirTo=(yw,tx,ty,rx,ry)=>{if(yw==null)return 0;const fx=Math.cos(yw),fy=Math.sin(yw),l=Math.hypot(tx,ty)||1,v=(fx*tx+fy*ty)/l;return v>.6?0:v<-.6?1:(fx*rx+fy*ry)>0?2:3};
function bDrawEnt(x,e,cx,cy,Z){if(e.me&&!e.L){e.L=BL.myL;e.yw=BL.fp?BL.yaw:(BL.myYaw||0);e.mv=BL.moving;e.ph=performance.now()/110}const sx=cx+(e.x-e.y)*16*Z,sy=cy+((e.x+e.y)*8-e.z*16)*Z;x.imageSmoothingEnabled=false;
  const M=bModelOf(e),rr=M.r*.8;x.fillStyle='#00000040';x.beginPath();x.ellipse(sx,sy,Math.max(5,rr*16)*Z,Math.max(2.5,rr*8)*Z,0,0,6.3);x.fill();
  const c=bIsoBody(e);x.drawImage(c,sx-32*Z,sy-72*Z,64*Z,84*Z);
  if(e.n){const ty=sy-(M.hb*16+10)*Z;x.font=`700 ${6.5*Z}px Inter,system-ui,sans-serif`;x.textAlign='center';const tw=x.measureText(e.n).width+8*Z;x.fillStyle='#000000b0';x.fillRect(sx-tw/2,ty-8*Z,tw,10*Z);x.fillStyle='#fff';x.fillText(e.n,sx,ty-.5*Z)}}

function vGame0(){ctxW=null;applyStyle();const v=$('v-game');
  if(!gameOpen()){const n=Object.keys(S.done).length;v.innerHTML=`<div class="card glock">${dolphin(S.hat,'bob').replace('<svg','<svg style="width:170px"')}<div><small>Ocean Quest</small><h1>Explore the ocean and battle sea creatures</h1><p class="mut">Sail between islands, make friends, find treasure and take on guardians. To win a battle you answer math questions from the lessons you've completed. Finish 2 lessons to unlock the game.</p><p><b>${n} of 2 lessons done</b></p><div class="bar" style="max-width:320px"><i style="width:${n/2*100}%"></i></div><div class="row" style="margin-top:16px">${(()=>{const nx=nextUp();return nx&&!nx.boss?`<button class="btn" data-learn="${nx.w}.${nx.i}">Continue learning →</button>`:'<button class="btn" data-go="courses">Go to courses →</button>'})()}</div></div></div>`;return}
  if(!G||G.home){const P0=gp();v.innerHTML=`<div class="row" style="justify-content:space-between;align-items:flex-end"><div><small>Ocean Quest</small><h1>Choose an island to explore</h1><p class="mut">Each island has its own creatures, a quest-giver, treasure and a guardian. The math gets harder island by island, from counting on Shallow Reef up to pre-algebra in The Abyss. Beat an island's guardian to sail to the next one.</p></div>${gStats()}</div><div class="row gbtns"><button class="btn ghost" data-hp="bag">🎒 Bag</button><button class="btn ghost" data-hp="book">📖 Collection book</button><button class="btn ghost" data-hp="daily">⭐ Daily quests${daily().q.some(q=>q.got>=q.need&&!q.claimed)?' (reward ready!)':''}</button><span class="pill trp">${traderHere()?'✦ The Mysterious Trader is visiting the islands this hour':'✦ The trader returns in '+minsLeft()+' min'}</span></div><div class="card mapcard" id="gmapc">${islandMap('game')}</div>`;v.querySelectorAll('[data-hp]').forEach(b=>b.onclick=()=>openPanel(b.dataset.hp));
    bindMap($('gmapc'),w=>{if(!isleOpen(w))return toast(`Beat the ${GUARD[w-1][0]} on ${ITH[w-1].n} to sail to ${ITH[w].n}.`);startZone(w);vGame()});return}
  if(G.b)return renderBattle();
  const w=G.w,q=quest(w),pet=S.pets[S.pet];
  v.innerHTML=`<div class="row" style="justify-content:space-between;align-items:flex-end"><div><small>Ocean Quest · Island ${w+1}: ${esc(ISLE[w].t)}</small><h1>${esc(ITH[w].n)}</h1></div>${gStats()}</div>
  <div class="gwrap"><div><div class="gview" id="gview"><div class="gworld" id="gworld" style="width:${WX/VWp*100}%;height:${WY/VHp*100}%">${zoneSvg()}
   ${G.ents.map((e,i)=>e.t==='cr'?`<div class="ent cr" data-e="${i}"><div class="bobw" style="animation-delay:-${i*400}ms">${creSvg(w,e.k)}</div><span class="lvt">Lv ${e.lvl}</span></div>`:e.t==='npc'?`<div class="ent npc" data-e="${i}">${turtle(['#ef5a4c','#e0577a','#3fae5a','#3d8bea','#7ef3ff','#b98cff'][w])}</div>`:e.t==='guard'?`<div class="ent guard ${S.guard[w]?'beat':''}" data-e="${i}"><div class="bobw">${guardSvg(w)}</div><span class="lvt">${S.guard[w]?'★ Beaten':'Guardian Lv '+(5+w*3)}</span></div>`:e.t==='exit'?`<div class="ent exit" data-e="${i}">${exitSvg()}</div>`:e.t==='trader'?`<div class="ent trader" data-e="${i}"><div class="bobw">${traderSvg()}</div><span class="lvt nm tr">Trader ✦</span></div>`:e.t==='folk'?`<div class="ent folk" data-e="${i}"><div class="bobw" style="animation-delay:-${i*300}ms">${folkSvg(e.k)}</div><span class="lvt nm">${esc(FOLK[e.k].n.split(' ')[0])}</span></div>`:`<div class="ent chest" data-e="${i}">${chestSvg()}</div>`).join('')}
   ${pet?`<div class="ent petf"><div class="bobw">${creSvg(pet.w,pet.k)}</div></div>`:''}<div class="gcur" id="gcur" hidden><svg viewBox="0 0 64 32" preserveAspectRatio="none"><path d="M32 1 63 16 32 31 1 16Z"/></svg></div><div class="ent pl">${dolphin(S.hat)}</div>
   ${w>=3?Array.from({length:14},(_,i)=>`<i class="rise" style="left:${(i*29)%100}%;animation-delay:${i*600}ms;animation-duration:${6+i%4}s"></i>`).join(''):''}</div>${gHud()}
   ${G.dlg?`<div class="dlg">${G.dlg}</div>`:''}</div><p class="mut" style="font-size:13px;margin-top:8px">Click or tap anywhere to swim there, or hold and drag to steer. Arrow keys, WASD and the pad work too. Bump into creatures, chests and the turtle to interact.</p></div>
   <div class="gside"><div class="pad iso" id="pad" aria-label="Swim controls"><button data-d="-1,0" aria-label="Up and left">↖</button><button data-d="0,-1" aria-label="Up and right">↗</button><button data-d="0,1" aria-label="Down and left">↙</button><button data-d="1,0" aria-label="Down and right">↘</button></div>
   <div class="card"><h3>Quest</h3><p class="mut" style="margin:6px 0">${q.done?`${esc(NPCN[w])}: "You helped so much! Come back for more."`:`From ${esc(NPCN[w])}: beat ${q.need} ${esc(CRE[w][q.k][0])}${q.need>1?'s':''}.`}</p><div class="bar"><i style="width:${Math.min(1,q.got/q.need)*100}%"></i></div><small>${Math.min(q.got,q.need)} of ${q.need}${q.got>=q.need&&!q.done?' · go back and talk to them!':''}</small></div>
   <div class="card"><h3>Daily quests</h3>${daily().q.map(q=>`<div class="dqm"><small>${esc(DQT.find(t=>t.id===q.id).t(q.need))}</small><div class="bar"><i style="width:${q.got/q.need*100}%"></i></div></div>`).join('')}<button class="btn ghost" data-hp="daily" style="margin-top:8px;min-height:36px">Open daily quests</button></div>
   <div class="card"><h3>Your team</h3>${S.pets.length?`<ul class="dex">${S.pets.map((p,i)=>`<li>${creSvg(p.w,p.k)}<span><b>${esc(p.n)}</b><small>Lv ${p.lvl}${i===S.pet?' · buddy':''}</small></span>${i===S.pet?'':`<button class="btn ghost" data-pet="${i}" style="min-height:34px;padding:4px 10px;font-size:13px">Pick</button>`}</li>`).join('')}</ul>`:'<p class="mut">No pets yet. Creatures you beat sometimes ask to join your team. Your buddy follows you and helps in battle.</p>'}</div></div></div>`;
  G.fresh=false;drawEnts();v.querySelectorAll('[data-hp]').forEach(b=>b.onclick=()=>{stopWalk();openPanel(b.dataset.hp)});
  v.querySelector('[data-hud=map]').onclick=()=>{stopWalk();G.dlg=`<p><b>Sail back to the island map?</b></p><div class="row"><button class="btn" data-dlg="map">Yes, back to the map</button><button class="btn ghost" data-dlg="x">Keep exploring</button></div>`;vGame()};
  $('pad').onclick=e=>{const b=e.target.closest('[data-d]');if(b)stopWalk(),gMove(...b.dataset.d.split(',').map(Number))};
  bindPointer();
  v.querySelectorAll('[data-pet]').forEach(b=>b.onclick=()=>{S.pet=+b.dataset.pet;save();vGame()});
  const d=v.querySelector('.dlg');if(d)d.onclick=e=>{const b=e.target.closest('[data-dlg]');if(!b)return;const a=b.dataset.dlg;G.dlg=null;if(a==='map'){G.home=true;clearInterval(G.tick)}else if(a==='guard'){const gi=G.ents.find(x=>x.t==='guard');return startBattle(gi,true)}vGame()};
}
function gStats(){const P0=gp();return`<div class="gst"><span class="pill">Explorer level ${P0.lvl}</span><div class="bar" style="width:140px"><i style="width:${P0.xp/needXP()*100}%"></i></div><small>${P0.xp} / ${needXP()} XP</small></div>`}
function quest(w){S.quests[w]=S.quests[w]||{n:0,k:0,need:3,got:0,done:false};return S.quests[w]}
const entAt=(x,y)=>G.ents.find(e=>e.alive!==false&&e.x===x&&e.y===y);
/* mouse / touchpad / touch: click to walk there, hold and drag to steer */
function cellAt(e){const r=$('gworld').getBoundingClientRect(),wx=(e.clientX-r.left)/r.width*WX,wy=(e.clientY-r.top)/r.height*WY,aa=(wx-OX)/32,bb=(wy-OY)/16;return[Math.round((aa+bb)/2),Math.round((bb-aa)/2)]}
function bfs(tx,ty){const k=(x,y)=>x+','+y,prev=new Map([[k(G.p.x,G.p.y),null]]),q=[[G.p.x,G.p.y]];let best=null,bd=1e9;
  while(q.length){const[x,y]=q.shift(),d=Math.abs(x-tx)+Math.abs(y-ty);if(d<bd){bd=d;best=[x,y]}if(d===0)break;
    for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,kk=k(nx,ny);if(prev.has(kk))continue;const goal=nx===tx&&ny===ty;if(!goal&&(!G.Z.free(nx,ny)||entAt(nx,ny)))continue;if(goal&&!G.Z.free(nx,ny)&&!entAt(nx,ny))continue;prev.set(kk,[x,y]);q.push([nx,ny])}}
  if(!best||(best[0]===G.p.x&&best[1]===G.p.y))return null;let c=best,st=null;while(c){const pr=prev.get(c[0]+','+c[1]);if(pr&&pr[0]===G.p.x&&pr[1]===G.p.y){st=[c[0]-G.p.x,c[1]-G.p.y];break}c=pr}return st}
function walkStep(){if(!G||!G.goal||G.b||G.dlg||G.home||!$('gworld')){if(G)stopWalk();return}const g=G.goal,tx=g.e?g.e.x:g.x,ty=g.e?g.e.y:g.y;if(g.e&&g.e.alive===false)return stopWalk();
  if(G.p.x===tx&&G.p.y===ty){if(!G.drag)stopWalk();return}const st=bfs(tx,ty);if(!st){if(!G.drag)stopWalk();return}if(entAt(G.p.x+st[0],G.p.y+st[1])){G.drag=false;stopWalk()}gMove(...st);showCur()}
function stopWalk(){if(G){clearInterval(G.walkT);G.walkT=null;if(!G.drag)G.goal=null}showCur()}
function setGoal(x,y){const e=entAt(x,y);G.goal=e&&e.t!=='exit'||e?{e}:{x,y};if(!G.walkT){walkStep();if(G&&G.goal)G.walkT=setInterval(walkStep,190)}}
function showCur(h){const c=$('gcur');if(!c||!G)return;const g=G.goal,t=h||(g&&(g.e?[g.e.x,g.e.y]:[g.x,g.y]));if(!t||t[0]<0||t[1]<0||t[0]>=GW||t[1]>=GH){c.hidden=true;return}const[cx,cy]=iso(...t),ok=G.Z.free(...t)||entAt(...t);c.hidden=false;c.className='gcur'+(ok?'':' bad')+(g&&!h?' go':'');c.style.cssText=`left:${(cx-32)/WX*100}%;top:${(cy-16)/WY*100}%;width:${64/WX*100}%;height:${32/WY*100}%`}
function bindPointer(){const v=$('gview');let down=false;
  v.onpointerdown=e=>{if(e.target.closest('.dlg,.ghud')||e.button>0)return;down=true;G.drag=false;G.dx0=e.clientX;G.dy0=e.clientY;try{v.setPointerCapture(e.pointerId)}catch(_){}setGoal(...cellAt(e))};
  v.onpointermove=e=>{const c=cellAt(e);if(down){if(Math.hypot(e.clientX-G.dx0,e.clientY-G.dy0)>12)G.drag=true;const e2=entAt(...c);G.goal=e2?{e:e2}:{x:c[0],y:c[1]};if(!G.walkT)G.walkT=setInterval(walkStep,190);showCur()}else if(e.pointerType==='mouse')showCur(c)};
  const up=()=>{if(!down)return;down=false;if(G.drag){G.drag=false;stopWalk()}};v.onpointerup=up;v.onpointercancel=up;v.onpointerleave=e=>{if(!down&&e.pointerType==='mouse')showCur()}}
function gMove(dx,dy){if(!G||G.b||G.dlg||G.home)return;const x=G.p.x+dx,y=G.p.y+dy;if(dx)G.p.f=dx;const e=entAt(x,y);
  if(e){if(e.t==='cr')return startBattle(e);if(e.t==='npc')return talk();if(e.t==='folk')return folkTalk(e);if(e.t==='trader'){stopWalk();return openPanel('trader')}if(e.t==='exit'){G.dlg=`<p><b>Sail back to the island map?</b></p><div class="row"><button class="btn" data-dlg="map">Yes, back to the map</button><button class="btn ghost" data-dlg="x">Keep exploring</button></div>`;return vGame()}
    if(e.t==='guard'){if(S.guard[G.w]){toast(`You already beat the ${GUARD[G.w][0]}! It bows to you.`);return}G.dlg=`<div class="row" style="gap:12px;flex-wrap:nowrap"><div style="width:90px;flex:none">${guardSvg(G.w)}</div><p><b>The ${esc(GUARD[G.w][0])}</b> blocks the way. It's a level ${5+G.w*3} guardian with lots of health. You're level ${gp().lvl}${gp().lvl<5+G.w*3-2?', so bring a buddy and maybe level up first':''}.</p></div><div class="row"><button class="btn" data-dlg="guard">Battle the guardian</button><button class="btn ghost" data-dlg="x">Not yet</button></div>`;return vGame()}
    if(e.t==='chest'){const k=G.w+'-'+e.i;if(S.chests[k]===today())toast('This chest is empty. It refills tomorrow.');else{S.chests[k]=today();const c=10+G.w*5+Math.floor(Math.random()*10);S.coins+=c;const it=[LOOT[G.w][0][0],LOOT[G.w][1][0]];if(Math.random()<.3)it.push(LOOT[G.w][2][0]);it.forEach(id=>addItem(id));dq('chest');save();top();sfx('coin');toast(`Treasure! +${c} coins, ${it.map(id=>ITEM[id].n).join(', ')}`,true);const el=$('gworld').querySelector(`[data-e="${G.ents.indexOf(e)}"]`);burst(el,14)}return drawEnts()}}
  if(!G.Z.free(x,y))return drawEnts();G.trail={x:G.p.x,y:G.p.y};G.p.x=x;G.p.y=y;drawEnts()}
function talk(){const w=G.w,q=quest(w),cr=CRE[w][q.k][0];
  if(q.got>=q.need&&!q.done){q.done=true;const c=40+w*15;S.coins+=c;save();top();gain(60+w*10,'finishing a quest');gpXP(60+w*10);G.dlg=`<p><b>${esc(NPCN[w])}:</b> "You did it! The ${esc(cr)}s are calm again. Here are ${c} coins."</p><div class="row"><button class="btn" data-dlg="x">Thanks!</button></div>`;setTimeout(()=>{const nq=quest(w);Object.assign(nq,{n:nq.n+1,k:(nq.k+1)%3,need:3+Math.min(3,nq.n+1),got:0,done:false});save()},0);return vGame()}
  const lines=[`"Welcome to ${ITH[w].n}! The ${cr}s have been making trouble. Could you beat ${q.need} of them? Answer math questions to power your attacks."`,`"Keep going! ${Math.min(q.got,q.need)} of ${q.need} so far. Treasure chests refill every day, by the way."`];
  G.dlg=`<div class="row" style="gap:12px;flex-wrap:nowrap"><div style="width:80px;flex:none">${turtle('#f7c45c')}</div><p><b>${esc(NPCN[w])}:</b> ${esc(q.got?lines[1]:lines[0])}</p></div><div class="row"><button class="btn" data-dlg="x">On it!</button></div>`;vGame()}
function gpXP(x){const P0=gp();P0.xp+=x;let up=false;while(P0.xp>=needXP()){P0.xp-=needXP();P0.lvl++;up=true;const ns=SPELLS.find(s=>s.lv===P0.lvl);sfx('level');toast(`Explorer level ${P0.lvl}!${ns?' New move: '+ns.n:''} Max health is now ${pMax()}.`,true)}save();return up}
addEventListener('keydown',e=>{if(location.hash!=='#game'||!G||G.b||G.home||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(G.dlg&&e.key==='Escape'){G.dlg=null;return vGame()}const d={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]}[e.key];if(d){e.preventDefault();stopWalk();gMove(...d)}});
function startBattle(c,guard){if(G.walkT){clearInterval(G.walkT);G.walkT=null}G.goal=null;G.drag=false;const w=G.w,lvl=guard?5+w*3:c.lvl,hp=guard?(150+w*60):(30+lvl*12);G.dlg=null;G.b={c,w,guard,lvl,hp,max:hp,php:pMax(),pmax:pMax(),atk:guard?10+w*4:5+lvl*2,phase:'pick',shield:false,log:guard?`The ${GUARD[w][0]} rises from the deep!`:`A wild level ${lvl} ${CRE[w][c.k][0]} appears!`};renderBattle()}
/* game islands: one math path from the basics up to pre-algebra, easiest on island 1 */
const ISLE=[{t:'Counting and adding',ids:['count','place','add20','sub20']},{t:'Numbers, time and money',ids:['add100','shapes','time','money','measure']},{t:'Times tables and division',ids:['chart','div','mult2','longdiv','round']},{t:'Fractions and decimals',ids:['fracs','fracadd','dec','area']},{t:'Negatives, ratios and percents',ids:['int','ops','ratio','pct','geo2']},{t:'Pre-algebra',ids:['eq','pyth','prob','expo']}];
const isleOpen=w=>w===0||!!S.guard[w-1];
function bPool(){const all=WORLDS.flatMap(W=>W.lv);return ISLE[G.w].ids.map(id=>all.find(l=>l.id===id)).filter(Boolean)}
const bName=B=>B.guard?GUARD[B.w][0]:CRE[B.w][B.c.k][0];
const BSKY=[['#bfe9ff','#8fd6f7'],['#ffd9e4','#a9dcf5'],['#c9f0d0','#7fc9c0'],['#9fc8ea','#4f8fc4'],['#1f4a78','#0b2240'],['#2a1f45','#07050f']];
function battleBg(w){const[s1,s2]=BSKY[w],B=BIO[w],deep=w>=3,isoL=(x,y)=>[(x-y)*32,(x+y)*16];
  const isle=(cx,cy,sc,n,m,props)=>{const cells=new Map();for(let x=0;x<n;x++)for(let y=0;y<m;y++){const e=x===0||y===0||x===n-1||y===m-1;cells.set(x+','+y,!e&&(x+y)%2===0?'pa':(x*7+y*3)%5<3?'gr':'g')}
    const[ox,oy]=isoL((n-1)/2,(m-1)/2);let p='';props.forEach(([d,x,y,s2])=>{const[px,py]=isoL(x,y);p+=`<g transform="translate(${r1(px-ox)} ${r1(py-oy)}) scale(${s2})">${ZD[d].s(w)}</g>`});
    return`<g transform="translate(${cx} ${cy}) scale(${sc})"><ellipse cx="0" cy="${r1(m*16+40)}" rx="${(n+m)*20}" ry="${(n+m)*5}" fill="#fff" opacity="${deep?.08:.35}" class="foam"/><g transform="translate(${r1(-ox)} ${r1(-oy)})">${groundSvg(w,cells,isoL,46)}</g>${p}</g>`};
  let s=`<svg class="abg" viewBox="0 0 1000 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="bsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient><linearGradient id="bsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${B.sea[0]}"/><stop offset="1" stop-color="${B.sea[1]}"/></linearGradient><radialGradient id="bsun" cx="80%" cy="10%" r="45%"><stop offset="0" stop-color="${deep?'#7ef3ff':'#fff4c8'}" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><pattern id="bcau" width="140" height="50" patternUnits="userSpaceOnUse"><path d="M-10 14q18-8 35 0t35 0 35 0 35 0 35 0M-40 38q18-8 35 0t35 0 35 0 35 0 35 0" stroke="#fff" stroke-opacity="${deep?.07:.22}" stroke-width="2" fill="none"/></pattern></defs><rect width="1000" height="400" fill="url(#bsky)"/><rect width="1000" height="400" fill="url(#bsun)"/>`;
  if(!deep)s+=[[120,50],[420,30],[700,70]].map(([x,y],i)=>`<g class="cloud" style="animation-duration:${80+i*20}s;animation-delay:${-i*25}s"><ellipse cx="${x}" cy="${y}" rx="50" ry="14" fill="#fff" opacity=".85"/><ellipse cx="${x+22}" cy="${y-9}" rx="26" ry="14" fill="#fff" opacity=".85"/><ellipse cx="${x-20}" cy="${y-5}" rx="20" ry="11" fill="#fff" opacity=".85"/></g>`).join('');
  for(let i=0;i<7;i++)s+=`<path class="ray" style="animation-delay:${-i*.7}s" d="M${700+i*40} 0l30 0-${160+i*30} 400-40 0z" fill="#fff" opacity="${deep?.04:.1}"/>`;
  [[90,150,.55],[470,140,.4],[930,148,.6]].forEach(([x,y,sc],i)=>s+=`<g opacity="${deep?.45:.6}" transform="translate(${x} ${y}) scale(${sc})"><path d="M-90 20Q-60-10 0-16 60-10 90 20Z" fill="${B.cl[1]}"/><path d="M-80 4Q-50-18 0-22 50-18 80 4" fill="${B.gr[1]}"/><g transform="translate(-30 0)">${ZD[ZWALL[w][0]].s(w)}</g><g transform="translate(26 -2) scale(.9)">${ZD[ZWALL[w][i%2?1:3]].s(w)}</g></g>`);
  s+=`<path d="M0 158q120-14 240-4t260-6 260 4 240-6V400H0z" fill="url(#bsea)"/><rect class="zcau" x="-140" y="150" width="1280" height="300" fill="url(#bcau)"/>`;
  for(let i=0;i<10;i++)s+=`<path class="zw" style="animation-delay:${-i*500}ms" d="M${(i*97)%1000} ${190+(i*37)%180}q12-8 24 0t24 0" stroke="#fff" stroke-opacity="${deep?.15:.45}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const W0=ZWALL[w],big=ZLAND[w][0];
  s+=isle(770,212,1.0,4,3,[[W0[0],0,0,1],[W0[1],3,-0.2,.9]]);
  s+=`<g transform="translate(930 178) scale(.6)">${ZD[big].s(w)}</g>`;
  s+=isle(235,282,1.25,4,4,[[W0[2],-.2,0,1],[W0[0],0,2.6,1.05]]);
  s+=`<g transform="translate(10 425) scale(2.2)">${ZD.bush.s(w)}</g><g transform="translate(990 430) scale(2.4)">${ZD.bush.s(w)}</g>`;
  if(B.glow)for(let i=0;i<16;i++)s+=`<circle class="glow" style="animation-delay:${-i*300}ms" cx="${(i*131)%1000}" cy="${(i*71)%380}" r="${2+i%3}" fill="${B.lava?'#ffb35c':'#7ef3ff'}" opacity=".55"/>`;
  for(let i=0;i<8;i++)s+=`<circle class="bubr" style="animation-delay:${-i*900}ms" cx="${80+i*120}" cy="400" r="${3+i%3*2}" fill="#fff" fill-opacity=".25" stroke="#fff" stroke-opacity=".7"/>`;
  return s+`</svg>`}
function renderBattle(){const B=G.b,w=B.w,name=bName(B),v=$('v-game'),pet=S.pets[S.pet],L0=gp().lvl;
  const bgd=battleBg(w);
  v.innerHTML=`<div class="card battle ${w>=3?'deep':''}"><div class="arena">${bgd}
   <div class="hpb me"><b>${esc(S.uname||S.name||'You')} · Lv ${L0}</b><div class="hp"><i style="width:${B.php/B.pmax*100}%"></i></div><small>${B.php} / ${B.pmax}${B.shield?' · 🛡 shielded':''}</small></div><div class="hpb foe"><b>${esc(name)} · Lv ${B.lvl}</b><div class="hp"><i style="width:${B.hp/B.max*100}%"></i></div><small>${B.hp} / ${B.max}</small></div>
   <div class="fighter me"><div class="spr" id="bme">${dolphin(S.hat)}${B.shield?'<i class="shieldfx"></i>':''}</div></div>${pet?`<div class="bpet" id="bpet">${creSvg(pet.w,pet.k)}</div>`:''}
   <div class="fighter foe ${B.guard?'big':''}"><div class="spr" id="bfoe">${B.guard?guardSvg(w):creSvg(w,B.c.k)}</div></div></div>
   <p class="blog" aria-live="polite">${esc(B.log)}</p>
   ${B.phase==='pick'?`<div class="moves">${allMoves().map(m=>{const lock=m.lv>L0;return`<button class="mv ${m.craft?'craft':''}" ${m.craft?`style="--c:${ELEM[m.w][1]}"`:''} data-mv="${m.id}" ${lock||(m.heal&&B.php>=B.pmax)||(m.shield&&B.shield)?'disabled':''}><b>${lock?'🔒 ':''}${m.n}</b><small>${lock?'Unlocks at level '+m.lv:m.d}</small></button>`}).join('')}${B.guard?'':`<button class="mv net" data-mv="catch"><b>🕸 Throw Net</b><small>Catch it! Works best when it's weak (${Math.round((.25+.75*(1-B.hp/B.max))*100)}% now)</small></button>`}<button class="mv run" data-mv="run"><b>Swim away</b><small>Back to exploring</small></button></div>`:''}
   ${B.phase==='q'?`<div class="bq"><small>Answer correctly to use ${esc(B.mv.n)} · from ${esc(B.lv.t)}</small><div id="bqbox"></div></div>`:''}
   ${B.loot&&(B.phase==='join'||B.phase==='end')?lootChips(B.loot):''}
   ${B.phase==='join'?`<div class="row" style="justify-content:center"><button class="btn" data-mv="befriend">Befriend the ${esc(name)}</button><button class="btn ghost" data-mv="map">No thanks</button></div>`:''}
   ${B.phase==='end'?`<div class="row" style="justify-content:center">${B.win?'<button class="btn" data-mv="map">Keep exploring →</button>':'<button class="btn" data-mv="retry">Try again</button><button class="btn ghost" data-mv="map">Back to exploring</button>'}</div>`:''}</div>`;
  v.querySelector('.battle').onclick=e=>{const b=e.target.closest('[data-mv]');if(!b||b.disabled)return;const m=b.dataset.mv;
    if(m==='run'||m==='map'){G.b=null;return vGame()}if(m==='retry'){startBattle(B.c,B.guard);return}
    if(m==='befriend'){S.pets.push({n:name,w,k:B.c.k,lvl:B.lvl});if(S.pet==null||S.pet<0)S.pet=S.pets.length-1;save();toast(`The ${name} joined your team!`,true);G.b=null;return vGame()}
    if(B.phase!=='pick')return;const pool=bPool();B.mv=m==='catch'?{id:'catch',n:'Throw Net'}:allMoves().find(x=>x.id===m);if(!B.mv)return;B.lv=pool[Math.floor(Math.random()*pool.length)];B.q=B.lv.g(Math.random,!!B.mv.hard,S.facts);B.phase='q';renderBattle()};
  if(B.phase==='q')qView($('bqbox'),B.q,ok=>{if(G.b!==B)return;bResolve(ok)},true);
}
const hit=id=>{const e=$(id);if(e&&!reduce){e.classList.remove('shake');void e.offsetWidth;e.classList.add('shake')}};
function bubbles(){const ar=document.querySelector('.arena'),m=$('bme'),f=$('bfoe');if(!ar||!m||!f||reduce)return;const R=ar.getBoundingClientRect(),a=m.getBoundingClientRect(),b=f.getBoundingClientRect();
  for(let i=0;i<6;i++){const d=document.createElement('i');d.className='bbl';const sx=a.right-R.left-20,sy=a.top-R.top+a.height*.35;d.style.cssText=`left:${sx}px;top:${sy+(i%3-1)*14}px;--tx:${b.left-R.left+b.width*.4-sx}px;--ty:${b.top-R.top+b.height*.45-sy}px;animation-delay:${i*70}ms;width:${10+i%3*6}px;height:${10+i%3*6}px`;ar.appendChild(d);setTimeout(()=>d.remove(),1100)}}
function fx(cls,dur=1000){const ar=document.querySelector('.arena');if(!ar||reduce)return;const d=document.createElement('i');d.className=cls;ar.appendChild(d);setTimeout(()=>d.remove(),dur)}
function sparkle(el){if(!el||reduce)return;const r=el.getBoundingClientRect();for(let i=0;i<10;i++){const d=document.createElement('b');d.className='spk';d.textContent='+';d.style.cssText=`left:${r.left+Math.random()*r.width}px;top:${r.top+r.height*.4+Math.random()*r.height*.4}px;animation-delay:${i*60}ms`;document.body.appendChild(d);setTimeout(()=>d.remove(),1300)}}
function bResolve(ok){const B=G.b,name=bName(B),M0=B.mv,boost=1+(gp().lvl-1)*.1;if(ok&&B.q.fact)memorize(...B.q.fact);let d=0,h=0;if(ok)dq('right');
  if(ok&&M0.id==='catch'){if(Math.random()<.25+.75*(1-B.hp/B.max)){S.caught.push({n:name,w:B.w,k:B.c.k,lvl:B.lvl});S.cdex=S.cdex||{};S.cdex[name]=(S.cdex[name]||0)+1;dq('catch');B.c.alive=false;B.c.back=Date.now()+25000;const q=quest(B.w);if(q.k===B.c.k&&!q.done)q.got++;bookCheck(B.w);save();
      B.phase='end';B.win=true;B.log=`Gotcha! You caught the ${name}. It's in your bag: keep it as a pet or sell it.`;renderBattle();fx('netfx',1400);const f=$('bfoe');if(f&&!reduce)setTimeout(()=>{f.style.transition='transform .6s,opacity .6s';f.style.transform='scale(.3) translateY(40%)';f.style.opacity='.2';burst(f,20)},700);return}
    B.log=`Correct! Your net landed, but the ${name} wriggled free!`;setTimeout(()=>fx('netfx miss',1200),0)}
  else if(ok){if(M0.heal){h=Math.min(M0.heal,B.pmax-B.php);B.php+=h;B.log=`Correct! Your Healing Song restored ${h} health.`}else if(M0.shield){B.shield=true;B.log='Correct! A shell shield surrounds you.'}else{d=Math.round(ri(...M0.dmg)*boost);B.hp=Math.max(0,B.hp-d);B.log=`Correct! ${M0.n} hit the ${name} for ${d} damage.`}}
  else B.log=`Not quite, so your ${M0.n} missed.`;
  const pet=S.pets[S.pet];let pd=0;if(pet&&B.hp>0){pd=Math.round(4+pet.lvl*1.5);B.hp=Math.max(0,B.hp-pd);B.log+=` Your ${pet.n} buddy nips for ${pd}.`}
  const won=B.hp<=0;B.phase='wait';if(won){B.win=true;B.log=`You beat the ${name}!`}
  renderBattle();
  const impact=()=>{if(d){hit('bfoe');floatTxt($('bfoe'),'−'+d,'#ef5a4c')}};
  if(ok&&M0.id==='blast'){bubbles();setTimeout(impact,reduce?0:650)}else if(ok&&M0.id==='slap'){anim($('bme'),'lunge');setTimeout(impact,reduce?0:280)}else if(ok&&M0.id==='wave'){fx('wavefx',1200);setTimeout(impact,reduce?0:700)}else if(ok&&M0.id==='storm'){fx('whirlfx',1300);setTimeout(impact,reduce?0:800)}else if(ok&&M0.craft){const ar=document.querySelector('.arena');if(ar&&!reduce){const o=document.createElement('i');o.className='craftfx';o.style.setProperty('--c',ELEM[M0.w][1]);ar.appendChild(o);setTimeout(()=>o.remove(),1200)}setTimeout(impact,reduce?0:750)}
  else if(ok&&M0.heal){sparkle($('bme'));floatTxt($('bme'),'+'+h,'#3fbf6a')}else if(!ok&&!reduce)anim($('bme'),'miss');
  if(pd)setTimeout(()=>{anim($('bpet'),'lunge');setTimeout(()=>{hit('bfoe');floatTxt($('bfoe'),'−'+pd,'#f0a83a')},250)},reduce?0:1000);
  if(won){setTimeout(()=>{anim($('bfoe'),'faint');burst($('bfoe'),30);rain()},reduce?0:1400);
    const xp=B.guard?150+B.w*40:12+B.lvl*4;setTimeout(()=>{if(G.b!==B)return;gain(xp,`beating the ${name}`);gpXP(xp);
      B.loot=rollLoot(B.w,B.guard);if(B.guard){S.guard[B.w]=1;S.coins+=100;save();top();B.phase='end';B.log=`You beat the ${name}, guardian of ${ITH[B.w].n}! +100 coins and treasure:`}
      else{dq('beat');B.c.alive=false;B.c.back=Date.now()+25000;S.dex[name]=(S.dex[name]||0)+1;const q=quest(B.w);if(q.k===B.c.k&&!q.done)q.got++;save();
        if(Math.random()<.4&&!S.pets.some(p=>p.n===name&&p.lvl>=B.lvl)){B.phase='join';B.log=`The ${name} looks at you with big eyes. It wants to join your team!`}else{B.phase='end';B.log=`You beat the ${name}! +${xp} XP. It dropped:`}}
      renderBattle()},reduce?0:2200);return}
  setTimeout(()=>{if(G.b!==B)return;let d2=Math.max(1,B.atk+ri(-3,3));if(B.shield){B.shield=false;B.log+=` The ${name} attacks, but your shield blocks it!`;d2=0}else{B.php=Math.max(0,B.php-d2);B.log+=` The ${name} attacks for ${d2} damage!`}
    if(B.php<=0){B.phase='end';B.win=false;B.log=`The ${name} wore you out. Practise your lessons, level up and try again!`}else B.phase='pick';renderBattle();anim($('bfoe'),'lungeL');setTimeout(()=>{if(d2){hit('bme');floatTxt($('bme'),'−'+d2,'#ef5a4c')}},reduce?0:260)},pd?2000:1300)}

/* ---------- global clicks ---------- */
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-learn],[data-boss],[data-go],[data-practice],[data-daily],[data-grade],[data-placeskip],[data-buy],[data-eq]');if(!t||t.disabled)return;
  if(t.dataset.learn){const[w,i]=t.dataset.learn.split('.').map(Number);L={w,i,tab:'learn'};if(LP&&(LP.fin||LP.w!==w||LP.i!==i))LP=null;stopP();go('learn')}
  else if(t.dataset.boss!=null)startBoss(+t.dataset.boss);
  else if(t.dataset.go)go(t.dataset.go);
  else if(t.hasAttribute('data-practice')){const l=L||{w:cur(),i:0};startLesson(l.w,l.i)}
  else if(t.hasAttribute('data-daily'))startDaily();
  else if(t.dataset.grade!=null){const w=+t.dataset.grade;PL={step:'quiz',w,best:-1,res:[],rounds:0,total:0,grade:GRADES[w][0]};vPlacement()}
  else if(t.hasAttribute('data-placeskip')){S.placed=true;save();go('home')}
  else{const id=t.dataset.buy||t.dataset.eq,x=SHOP.find(i=>i.id===id);if(t.dataset.buy){if(S.coins<x.p)return;S.coins-=x.p;S.owned.push(id);toast(`You bought the ${x.n}!`)}if(!S.owned.includes(id))return;
    S[x.ty]=id;
    if(x.ty==='hat'&&LB.account)(S.marketHats??={})[LB.account.uid]=id;
    save();top();vShop()}
});

/* ---------- arcade: speed quiz ---------- */
let level='add',score=0,streak=0,time=60,timer=null,qc=null,lock=false;
function makeQ(){const l=level==='mix'?['add','mul','div'][ri(0,2)]:level;let t,a;
  if(l==='add'){const x=ri(2,50),y=ri(2,50);if(Math.random()<.5){t=`${x} + ${y}`;a=x+y}else{const[h,s]=x>y?[x,y]:[y,x];t=`${h} − ${s}`;a=h-s}}
  else if(l==='mul'){const x=ri(2,12),y=ri(2,12);t=`${x} × ${y}`;a=x*y}else{const y=ri(2,12),a0=ri(2,12);t=`${a0*y} ÷ ${y}`;a=a0}
  return{t,a,opts:M.mk(a,Math.random,10,0)}}
const showQ=()=>{qc=makeQ();lock=false;$('qq').textContent=qc.t;$('aa').innerHTML=qc.opts.map(o=>`<button data-v="${o}">${o}</button>`).join('')};
function upd(){$('sc').textContent=score;$('st').textContent=streak;$('tm').textContent=Math.max(0,Math.ceil(time));$('tb').style.width=Math.min(100,time/60*100)+'%';$('best').textContent=S.scores[0]?S.scores[0].s:0}
$('aa').onclick=e=>{const b=e.target.closest('button');if(!b||lock||!timer)return;lock=true;const ok=+b.dataset.v===qc.a;
  if(ok){b.classList.add('r');score++;streak++;if(streak%5===0){time+=3;$('qm').textContent=`Streak of ${streak}! +3 seconds`}else $('qm').textContent=PRAISE[ri(0,4)]}
  else{b.classList.add('w');streak=0;$('qm').textContent=`Not quite: ${qc.t} = ${qc.a}`;[...$('aa').children].find(x=>+x.dataset.v===qc.a).classList.add('r')}
  upd();setTimeout(()=>{if(timer)showQ()},ok?350:900)};
function endQuiz(){clearInterval(timer);timer=null;lock=true;const prev=S.scores[0]?S.scores[0].s:0;S.scores.push({s:score,d:today(),l:level});S.scores.sort((a,b)=>b.s-a.s);S.scores=S.scores.slice(0,5);save();
  $('qm').textContent=`Time! You scored ${score}. `+(score>prev?'New high score!':`Your best is ${prev}.`);$('start').textContent='Play again';upd();if(score>prev)toast('New high score!',true);gain(score*5,'the speed quiz')}
$('start').onclick=()=>{clearInterval(timer);score=0;streak=0;time=60;timer=setInterval(()=>{time-=.25;upd();if(time<=0)endQuiz()},250);upd();showQ();$('qm').textContent='Go!';$('start').textContent='Restart'};
document.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-l]').forEach(x=>x.classList.toggle('on',x===b));level=b.dataset.l;if(!timer){showQ();lock=true}});
qc={t:'7 × 8',a:56,opts:[54,56,63,48]};$('aa').innerHTML=qc.opts.map(o=>`<button data-v="${o}">${o}</button>`).join('');

/* ---------- arcade: times circle ---------- */
const cv=$('cv'),kIn=$('k'),pIn=$('pts');
const PAL={rainbow:['#ef5a4c','#f7c45c','#3d8bea'],neon:['#ff2bd6','#00e5ff','#b6ff00'],deep:['#0b6bcb','#33c3f0','#9be7ff']};
const facts={2:'k = 2 draws a cardioid, the heart shape light makes at the bottom of a coffee mug.',3:'k = 3 draws a nephroid, which means kidney-shaped.',21:'k = 21 blooms into a 20-petal flower.',51:'k = 51 makes a 50-point star. Try 50.5 too!'};
function drawCircle(){const W=cv.clientWidth,H=cv.clientHeight;if(!W)return;const k=+kIn.value,n=+pIn.value,cx=W/2,cy=H/2,r=Math.min(W,H)/2-14,pc=PAL[S.pal]||PAL.rainbow;
  $('kv').textContent=k.toFixed(k%1?2:0);$('pv').textContent=n;const pt=i=>{const a=Math.PI+2*Math.PI*i/n;return[cx+r*Math.cos(a),cy+r*Math.sin(a)]};
  let d='';for(let i=0;i<n;i++){const[a,b]=pt(i),[c,e]=pt((i*k)%n);d+=`M${a.toFixed(1)} ${b.toFixed(1)}L${c.toFixed(1)} ${e.toFixed(1)}`}
  cv.innerHTML=`<defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${pc[0]}"/><stop offset=".5" stop-color="${pc[1]}"/><stop offset="1" stop-color="${pc[2]}"/></linearGradient></defs><circle cx="${cx}" cy="${cy}" r="${r+8}" fill="${S.pal==='rainbow'?'var(--card)':'#0c1324'}" stroke="var(--ink)" stroke-width="3"/><path d="${d}" stroke="url(#lg)" stroke-width="${n>250?.8:1.2}" fill="none"/>`;
  const kr=Math.round(k);$('cfact').textContent=facts[kr]&&Math.abs(k-kr)<.05?facts[kr]:(k%1?'Between whole numbers the shape morphs smoothly.':`k = ${kr} gives ${kr-1} point${kr===2?'':'s'} around the edge.`)}
const roC=new ResizeObserver(drawCircle);roC.observe(cv);
kIn.oninput=drawCircle;pIn.oninput=drawCircle;
document.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{kIn.value=b.dataset.k;drawCircle()});
let playing=null;
$('play').onclick=()=>{if(playing){cancelAnimationFrame(playing);playing=null;$('play').textContent='Play';return}$('play').textContent='Pause';const step=()=>{let k=+kIn.value+(reduce?.05:.01);if(k>60)k=2;kIn.value=k;drawCircle();playing=requestAnimationFrame(step)};playing=requestAnimationFrame(step)};

/* ---------- arcade: fraction pizza ---------- */
const F=[{n:3,d:4},{n:2,d:3}];let chal=false;
function drawPizza(){
  $('pz').innerHTML=F.map((f,i)=>`<div>${M.pizza(f.n,f.d,200)}<div class="n">${chal?'?':f.n+'/'+f.d}</div>${chal?'':`<label for="n${i}">Slices taken <b>${f.n}</b></label><input type="range" id="n${i}" min="0" max="${f.d}" value="${f.n}" data-i="${i}" data-p="n"><label for="d${i}">Cut into <b>${f.d}</b></label><input type="range" id="d${i}" min="1" max="12" value="${f.d}" data-i="${i}" data-p="d"><p class="mut" style="text-align:center">= ${Math.round(f.n/f.d*100)}%</p>`}</div>`).join('');
  const[a,b]=F,l=a.n*b.d,r=b.n*a.d;$('pAns').hidden=!chal;$('pAns').querySelectorAll('button').forEach(x=>{x.disabled=!chal});
  $('vs').textContent=chal?'Which pizza has more on the plate?':l===r?`${a.n}/${a.d} = ${b.n}/${b.d}. Same amount!`:`${l>r?a.n+'/'+a.d:b.n+'/'+b.d} is bigger`;
  $('ptip').textContent=chal?'Tip: count the slices, or cross-multiply the fractions.':`Trick: cross-multiply. ${a.n} × ${b.d} = ${l} and ${b.n} × ${a.d} = ${r}, so the bigger product wins.`}
$('pz').oninput=e=>{const t=e.target,i=+t.dataset.i;F[i][t.dataset.p]=+t.value;if(F[i].n>F[i].d)F[i].n=F[i].d;drawPizza();$(t.id).focus()};
$('pch').onclick=()=>{F.forEach(f=>{f.d=ri(2,12);f.n=ri(1,f.d)});chal=true;drawPizza()};
$('pAns').onclick=e=>{const b=e.target.closest('[data-pa]');if(!b||!chal)return;const[a,c]=F,l=a.n*c.d,r=c.n*a.d,ans=l===r?2:l>r?0:1;chal=false;drawPizza();if(+b.dataset.pa===ans){$('vs').textContent='Correct! '+$('vs').textContent;gain(10,'a pizza challenge')}else $('vs').textContent='Not quite. '+$('vs').textContent};

/* ---------- arcade: prime hunt ---------- */
let out=new Set(),found=new Set(),chosen=2;
const isP=n=>{if(n<2)return false;for(let i=2;i*i<=n;i++)if(n%i===0)return false;return true};
function drawSieve(){let h='';for(let i=1;i<=100;i++){const c=i===1||out.has(i)?'out':found.has(i)?'pr':i===chosen?'hint':'';h+=`<button data-n="${i}" class="${c}">${i}</button>`}$('sv').innerHTML=h;$('pick').textContent=chosen;$('pc').textContent=found.size}
$('sv').onclick=e=>{const b=e.target.closest('button');if(!b)return;const n=+b.dataset.n;if(n===1){$('pmsg').textContent='1 is not prime, because a prime needs exactly two divisors.';return}if(out.has(n)){$('pmsg').textContent=`${n} is crossed out. It has a smaller divisor.`;return}chosen=n;$('pmsg').textContent=`Ready to cross out multiples of ${n}.`;drawSieve()};
$('cross').onclick=()=>{if(found.size===25)return;if(!isP(chosen)){$('pmsg').textContent=`${chosen} isn't prime, because it has a divisor other than 1 and itself. The smallest number that isn't blue or crossed out is always prime.`;return}
  if(found.has(chosen)){$('pmsg').textContent=`You already crossed out the multiples of ${chosen}. Pick a number that isn't blue or crossed out.`;return}
  found.add(chosen);let k=0;for(let m=chosen*2;m<=100;m+=chosen)if(!out.has(m)){out.add(m);k++}
  /* The smallest number that is neither crossed out nor already found is always prime. */
  let nx=0;for(let i=2;i<=100;i++)if(!out.has(i)&&!found.has(i)){nx=i;break}
  const pre=k?`Crossed out ${k} number${k===1?'':'s'}. `:'Nothing new to cross out. ';
  if(!nx){drawSieve();const first=!S.arcade.primes;$('pmsg').textContent=`${pre}You found all 25 primes!${first?'':' Replays do not earn more XP.'}`;if(first&&found.size===25){S.arcade.primes=1;gain(80,'finding every prime')}return}
  chosen=nx;drawSieve();$('pmsg').textContent=nx*nx>100?`${pre}${nx} × ${nx} is bigger than 100, so every number left is prime. Keep pressing the button to mark each one (${25-found.size} to go).`:`${pre}The next survivor is ${nx}, so it must be prime.`};
$('reset').onclick=()=>{out=new Set();found=new Set();chosen=2;drawSieve();$('pmsg').textContent='Start with 2. Every even number after it can’t be prime.'};
[2,3].forEach(p=>{found.add(p);for(let m=p*2;m<=100;m+=p)out.add(m)});chosen=5;drawSieve();$('pmsg').textContent='2 and 3 are done. 5 survived, so it must be prime. Cross out its multiples next.';

/* ---------- router ---------- */
const VIEWS={home:vHome,courses:vCourses,world:vWorld,learn:vLearn,progress:vProgress,shop:vShop,profile:vProfile,placement:vPlacement,chart:vChart,quiz:()=>{ctxW=null;applyStyle();upd()},circle:()=>{ctxW=null;applyStyle();drawCircle()},pizza:()=>{ctxW=null;applyStyle();drawPizza()},primes:()=>{ctxW=null;applyStyle()},play:()=>{},game:vGame,blocks:vBlocks,leaderboard:vRanks};
function go(h){if(location.hash==='#'+h)show();else location.hash=h}
function show(){
  let v=location.hash.slice(1);const wm=/^world-([1-6])$/.exec(v);if(wm){WV=+wm[1]-1;v='world'}
  if(!VIEWS[v]||(v==='play'&&!P&&$('pRes').hidden))v=S.placed?'home':'placement';
  if(v!=='play')stopP();stopVid();
  if(v!=='placement'&&PL&&PL.step!=='done')PL=null;
  if(v==='placement'&&(!PL||PL.step==='done'))PL=null;
  if(v!=='quiz'&&timer){clearInterval(timer);timer=null;$('qm').textContent='Quiz stopped. Press start to play again.';$('start').textContent='Start the clock'}
  if(v!=='circle'&&playing){cancelAnimationFrame(playing);playing=null;$('play').textContent='Play'}
  if(!['world','learn','play'].includes(v))ctxW=null;
  document.querySelectorAll('.view').forEach(s=>s.hidden=s.id!=='v-'+v);
  const nav={quiz:'home',circle:'home',pizza:'home',primes:'home',chart:'home',world:'courses',learn:'courses',play:'courses',placement:'profile',blocks:'game'}[v]||v;
  document.querySelectorAll('[data-nav]').forEach(a=>a.classList.toggle('on',a.dataset.nav===nav));
  VIEWS[v]();top();window.scrollTo(0,0);
}
addEventListener('hashchange',show);
if(!S.placed&&location.hash!=='#placement')location.hash='placement';
else if(location.hash==='#play'||location.hash==='#learn')location.hash='home';
else show();
}
