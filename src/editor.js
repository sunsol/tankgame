/* 本文件由原 game.html 按编号分区机械拆出，加载顺序见 battle.html；共享全局作用域，勿单独改名变量。 */
/* ---------- 地图编辑器 ---------- */
function fillTankSelect(selEl){
 selEl.textContent='';
 for(const nat of NATIONS){
  const og=document.createElement('optgroup');og.label=nat;
  for(const n of TANK_NAMES){const T=TANKS[n];if(T.nation===nat)og.appendChild(new Option(`${n} (${T.cls}${T.fixed?'·固定':''})`,n))}
  selEl.appendChild(og);
 }
}
fillTankSelect($('etype'));fillTankSelect($('mepick'));
$('etype').value=DEFAULT_ENEMY_TANK;$('mepick').value='4号D型';

const TOOLS={point:'点刷',area:'面刷',line:'线刷',zone:'布阵区'};
const HINT={point:'点或拖动逐格画。再点“点刷”切换 1 格 / 3×3。右键平移。',area:'拖框涂成所选地形。',line:'拖线画道路或水路，交叉自动变桥。',enemy:'点空格放敌军，点已有敌军转 45°，橡皮模式下删除。',zone:'拖框划出我方布阵区。'};
const ed={tool:'point',terr:'plain',size:0,erase:false,face:2,hist:[],enemies:[],name:'我的地图',place:'',me:['4号D型','4号D型','3号G型','3号突击炮E型']};
let stroke=null,memMaps={};
function loadMaps(){try{return{...JSON.parse(localStorage.getItem('shahai-maps')||'{}'),...memMaps}}catch(e){return{...memMaps}}}
function storeMaps(all){memMaps=all;try{localStorage.setItem('shahai-maps',JSON.stringify(all));return true}catch(e){return false}}
function fillMissions(){
 const all=loadMaps(),names=Object.keys(all).sort(),sm=$('mission');sm.textContent='';
 const groups=new Map();
 for(const n of names){
  const m=/^(\d{3})\./.exec(n);const gName=m?`地图 ${m[1]}${all[n]?.place?' · '+all[n].place:''}`:'自定义地图';
  if(!groups.has(gName))groups.set(gName,[]);groups.get(gName).push(n);
 }
 for(const [gn,list] of groups){
  const og=document.createElement('optgroup');og.label=gn;
  for(const n of list)og.appendChild(new Option(n,n));
  sm.appendChild(og);
 }
 sm.value=mission||'';
 const el=$('elist');el.textContent='';el.add(new Option('打开已存地图…',''));el.add(new Option('新建空白图','+'));for(const n of names)el.add(new Option(n,n));
}
const dump=()=>({name:ed.name,place:ed.place||undefined,w:COLS,h:ROWS,cells:map.map(t=>CODE[t]||'p').join(''),links:map.links,enemies:ed.enemies.map(e=>({t:resolveEnemyTank(e.t),at:e.at,face:e.face,orders:e.orders||[]})),zone:[...zone],me:[...ed.me]});
function checkDef(d){
 const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
 if(!d||!int(d.w,10,64)||!int(d.h,10,64)||typeof d.cells!=='string'||d.cells.length!==d.w*d.h||![...d.cells].every(c=>Object.hasOwn(DECODE,c)))return null;
 const n=d.w*d.h,cell=i=>int(i,0,n-1),name=String(d.name||'导入的地图').replace(/[<>&"']/g,'').slice(0,20)||'地图';
 const enemies=(Array.isArray(d.enemies)?d.enemies:[])
  .filter(e=>e&&cell(e.at)&&int(e.face,0,7))
  .map(e=>({t:resolveEnemyTank(e.t??e.type),at:e.at,face:e.face,orders:(Array.isArray(e.orders)?e.orders:[])
   .filter(o=>o&&[o.x,o.y,o.cx,o.cy].every(Number.isInteger))
   .map(o=>({x:o.x,y:o.y,cx:o.cx,cy:o.cy,radius:Number.isInteger(o.radius)?o.radius:0,turns:Number.isInteger(o.turns)?o.turns:0}))}));
 const txt=v=>typeof v==='string'?v.replace(/[<>&"']/g,'').trim().slice(0,20):'';
 return{
  name,place:txt(d.place)||null,w:d.w,h:d.h,cells:d.cells,hq:(cell(d.hq)?d.hq:null),eskill:(Number.isInteger(d.eskill)?Math.max(0,Math.min(100,d.eskill)):null),
  links:(Array.isArray(d.links)?d.links:[]).filter(l=>Array.isArray(l)&&cell(l[0])&&cell(l[1])).map(l=>[l[0],l[1]]),
  enemies,
  zone:(Array.isArray(d.zone)?d.zone:[]).filter(cell),
  me:normMeList(d.me,name)
 };
}
function renderMeList(){
 const box=$('melist');box.textContent='';
 ed.me.forEach((t,i)=>{const b=document.createElement('button');b.textContent=t+' ×';b.title='点击移除';b.onclick=()=>{ed.me.splice(i,1);renderMeList()};box.appendChild(b)});
}
$('meadd').onclick=()=>{if(ed.me.length<24){ed.me.push($('mepick').value);renderMeList()}};
$('meclr').onclick=()=>{ed.me=[];renderMeList()};
function openDef(d){
 setSize(d.w,d.h);map=[...d.cells].map(c=>DECODE[c]||'plain');
 map.links=d.links?.length?d.links.map(l=>[...l]):rebuildLinks(map,d.w,d.h);
 zone=new Set(d.zone);hqIdx=Number.isInteger(d.hq)&&d.hq>=0&&d.hq<d.w*d.h?d.hq:[...d.cells].indexOf('q');ed.enemies=d.enemies.map(e=>({t:resolveEnemyTank(e.t),at:e.at,face:e.face,orders:(e.orders||[]).map(o=>({...o}))}));
 ed.me=d.me?.length?[...d.me]:(d.zone.length&&d.enemies.length?defaultMeSquad(d.name):[]);
 ed.name=d.name;ed.place=d.place||'';ed.hist=[];clearCaches();syncUnits();syncFields();cam.z=Math.max(Math.min(W/WW,H/WH),Math.min(20,cam.z));clamp();
}
function blank(w,h){return{name:'我的地图',w,h,cells:'p'.repeat(w*h),links:[],enemies:[],zone:[],me:['4号D型','4号D型','3号G型','3号突击炮E型']}}
function syncFields(){$('mname').textContent=ed.name;$('mw').value=COLS;$('mh').value=ROWS;renderMeList()}
function syncUnits(){const c={};units=ed.enemies.map(e=>{const key=resolveEnemyTank(e.t);c[key]=(c[key]||0)+1;return mkUnit(key,1,e.at,e.face,c[key])})}
function enterEdit(name){
 gen++;const from=name!==null?loadMaps()[name]:null;
 const cur=!from&&map?{name:'我的地图',w:COLS,h:ROWS,cells:map.map(t=>CODE[t]||'p').join(''),links:map.links,enemies:units.filter(u=>u.side&&u.hp).map(u=>({t:u.type,at:u.at,face:u.face})),zone:[...zone],me:roster.map(u=>u.type)}:null;
 emptyFx();phase='edit';sel=new Set();boxMode=false;$('box').classList.remove('on');
 $('game').hidden=true;$('edit').hidden=false;document.querySelector('.wrap').classList.add('editing');
 openDef(checkDef(from||cur)||blank(64,64));msg='';fillMissions();edUI();
}
function leaveEdit(){if(phase!=='edit')return;stroke=null;phase='plan';$('game').hidden=false;$('edit').hidden=true;document.querySelector('.wrap').classList.remove('editing')}
function edUI(){
 $('title').textContent='地图编辑器';
 $('status').textContent=`${COLS}×${ROWS} · 敌军 ${ed.enemies.length} · 我方 ${ed.me.length} · 布阵区 ${zone.size}`;$('info').innerHTML=hover!==null?describe(hover):msg;
 for(const b of $('tools2').children){b.classList.toggle('on',b.dataset.t===ed.tool);if(b.dataset.t==='point')b.textContent=ed.size?'点刷9':'点刷'}
 for(const b of $('palette').children){b.classList.toggle('on',b.dataset.t==='enemy'?ed.tool==='enemy':(b.dataset.t===ed.terr&&['point','area','line'].includes(ed.tool)))}
 $('hint').textContent=HINT[ed.tool]||'';$('eerase').classList.toggle('on',ed.erase);$('eerase').setAttribute('aria-pressed',ed.erase);
 $('foeopt').hidden=ed.tool!=='enemy';$('eface').textContent='车头 '+FACE_ARROW[ed.face];$('eundo').disabled=!ed.hist.length;
}
const snap=()=>JSON.stringify([map,map.links,ed.enemies,[...zone]]);
function restore(j){const[c,l,e,z]=JSON.parse(j);map=c;map.links=l;ed.enemies=e;zone=new Set(z);clearCaches();syncUnits();edUI()}
function edUndo(){if(ed.hist.length)restore(ed.hist.pop())}
function setCell(h,t,isLine){
 const old=map[h];if(isLine&&(t==='road'&&old==='water'||t==='water'&&isRoad(old)))t='bridge';
 map[h]=t;
 if(!isRoad(t))map.links=map.links.filter(l=>!l.includes(h));
 else if(!isLine)for(const d of[0,2,4,6]){const b=NB[h][d];if(b>=0&&isRoad(map[b]))link(h,b)}
 if(TER[t].c>=99)ed.enemies=ed.enemies.filter(e=>e.at!==h);
}
function cellsInRect(a,b){const x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),y0=Math.min(a[1],b[1]),y1=Math.max(a[1],b[1]),out=[];
 const c0=Math.max(0,Math.floor(x0)),c1=Math.min(COLS-1,Math.floor(x1)),r0=Math.max(0,Math.floor(y0)),r1=Math.min(ROWS-1,Math.floor(y1));
 for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)out.push(idx(c,r));return out}
const world=(x,y)=>[cam.x+x/cam.z,cam.y+y/cam.z];
const strokeLine=(a,b)=>a===b?[a]:[a,...lineCells(a,b,1e-4),b];
function brush(h){for(const c of ed.size?[h,...NB[h].filter(x=>x>=0)]:[h])setCell(c,ed.erase?'plain':ed.terr)}
function strokeStart(e,x,y){
 const h=cellAt(x,y);if(h===null)return;stroke={id:e.pointerId,a:h,last:h,p:world(x,y),q:world(x,y),before:snap()};
 if(ed.tool==='point')brush(h);
 if(ed.tool==='enemy'){const at=ed.enemies.findIndex(n=>n.at===h);
  if(ed.erase){if(at>=0)ed.enemies.splice(at,1)}else if(at>=0)ed.enemies[at].face=(ed.enemies[at].face+1)%8;
  else if(TER[map[h]].c<99)ed.enemies.push({t:resolveEnemyTank($('etype').value),at:h,face:ed.face});else msg='这种地形放不了坦克。';
  syncUnits()}
}
function strokeMove(x,y){
 if(!stroke)return;stroke.q=world(x,y);const h=cellAt(x,y);if(h===null)return;hover=h;
 if(ed.tool==='point'&&h!==stroke.last){const path=strokeLine(stroke.last,h);path.forEach((c,i)=>{brush(c);if(i&&!ed.erase&&ed.terr==='road')link(path[i-1],c)})}
 stroke.last=h;
}
function strokeEnd(){
 const s0=stroke;stroke=null;if(!s0)return;
 if(ed.tool==='area')for(const c of[...new Set([s0.a,s0.last,...cellsInRect(s0.p,s0.q)])])setCell(c,ed.erase?'plain':ed.terr);
 if(ed.tool==='zone')for(const c of new Set([s0.a,s0.last,...cellsInRect(s0.p,s0.q)]))ed.erase?zone.delete(c):TER[map[c]].c<99&&zone.add(c);
 if(ed.tool==='line'){const path=strokeLine(s0.a,s0.last),t=ed.erase?'plain':ed.terr;path.forEach(c=>setCell(c,t,true));if(t==='road'||t==='water')for(let i=1;i<path.length;i++)if(isRoad(map[path[i-1]])&&isRoad(map[path[i]]))link(path[i-1],path[i])}
 clearCaches();syncUnits();if(snap()!==s0.before){ed.hist.push(s0.before);if(ed.hist.length>60)ed.hist.shift()}edUI();
}
function cancelStroke(){const s0=stroke;stroke=null;if(s0)restore(s0.before)}
function drawStroke(){
 if(!stroke)return;g.strokeStyle='#fffbe0';g.lineWidth=.08;
 if(ed.tool==='area'||ed.tool==='zone'){const[a,b]=[stroke.p,stroke.q];g.fillStyle='rgba(255,250,215,.2)';g.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);g.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1])}
 if(ed.tool==='line')for(const c of strokeLine(stroke.a,stroke.last))g.strokeRect(col(c)+.08,row(c)+.08,.84,.84);
}
function save(){
 readFields();const all=loadMaps();all[ed.name]=dump();const ok=storeMaps(JSON.parse(JSON.stringify(all)));fillMissions();
 msg=ok?`已保存“${ed.name}”到本地。`:'浏览器禁用了本地存储，请点“导出 JSON”备份。';edUI();
}
function readFields(){ed.name=$('mname').textContent.replace(/[<>&"']/g,'').trim()||'我的地图'}
function playEdit(){
 readFields();const need=ed.me.length,room=[...zone].filter(c=>TER[map[c]].c<99&&!ed.enemies.some(e=>e.at===c)).length;
 const bad=!ed.enemies.length?'还没有放敌军。':!need?'我方编成是空的。':room<need?`布阵区只有 ${room} 个可用格子，放不下 ${need} 辆车。`:'';
 if(bad){msg=bad;return edUI()}save();start(ed.name);
}
for(const k in TOOLS){const b=document.createElement('button');b.dataset.t=k;b.textContent=TOOLS[k];b.onclick=()=>{if(k==='point'&&ed.tool==='point')ed.size=1-ed.size;ed.tool=k;if(k==='line'&&!['road','water'].includes(ed.terr))ed.terr='road';msg='';edUI()};$('tools2').appendChild(b)}
for(const k of['road','plain','grass','waste','desert','water','bridge','forest','mount','house','bldg','bunker','hq','ocean','wetland','mud']){
 const t=TER[k],b=document.createElement('button');b.dataset.t=k;b.title=`移动 ${t.c>=99?'不可通行':t.c/2}，视野 ${t.y===0?'遮挡':t.y>=3?('-'+t.y):'通透'}`;
 const sw=document.createElement('canvas');sw.width=sw.height=48;sw.dataset.t=k;b.append(sw,t.n);
 b.onclick=()=>{ed.terr=k;if(!['point','area','line'].includes(ed.tool))ed.tool='point';msg=`${t.n}：${b.title}`;edUI()};$('palette').appendChild(b)}
{const b=document.createElement('button');b.dataset.t='enemy';b.title='放置/旋转/删除敌军';
 const sw=document.createElement('canvas');sw.width=sw.height=48;sw.dataset.t='enemy';b.append(sw,'敌人');
 b.onclick=()=>{ed.tool='enemy';msg='';edUI()};$('palette').appendChild(b)}
function swatches(){
 const keep=[map,POS];
 for(const sw of document.querySelectorAll('#palette canvas')){const c=sw.getContext('2d');c.setTransform(42,0,0,42,24,24);
  if(sw.dataset.t==='enemy'){
   c.fillStyle='#c2ab7c';c.fillRect(-.57,-.57,1.14,1.14);c.fillStyle='#201a12';c.fillRect(-.34,-.28,.68,.16);c.fillRect(-.34,.12,.68,.16);
   c.fillStyle='#9c4430';c.fillRect(-.3,-.17,.6,.34);c.fillStyle='#201a12';c.fillRect(0,-.045,.46,.09);c.fillStyle='#cc6246';c.beginPath();c.arc(-.02,0,.16,0,7);c.fill();continue;
  }
  map=[sw.dataset.t];POS=[[0,0]];terrainOn(c,0);
  if(sw.dataset.t==='road'){c.strokeStyle='#8f7648';c.lineWidth=.26;c.beginPath();c.moveTo(-.5,0);c.lineTo(.5,0);c.stroke()}
  if(sw.dataset.t==='bridge'){c.fillStyle='#a58a5c';c.fillRect(-.5,-.22,1,.44)}}
 [map,POS]=keep;
}
$('eundo').onclick=edUndo;$('ezin').onclick=()=>zoom(1.3);$('ezout').onclick=()=>zoom(1/1.3);
$('eerase').onclick=()=>{ed.erase=!ed.erase;edUI()};$('eface').onclick=()=>{ed.face=(ed.face+1)%8;edUI()};
$('msize').onclick=()=>{
 const w=Math.max(10,Math.min(64,Math.round(+$('mw').value)||COLS)),h=Math.max(10,Math.min(64,Math.round(+$('mh').value)||ROWS));if(w===COLS&&h===ROWS)return;
 readFields();const old=dump(),move=i=>{const c=i%old.w,r=(i/old.w)|0;return c<w&&r<h?r*w+c:-1};
 const cells=Array(w*h).fill('p');[...old.cells].forEach((t,i)=>{const j=move(i);if(j>=0)cells[j]=t});
 openDef({...old,w,h,cells:cells.join(''),links:old.links.map(l=>l.map(move)).filter(l=>l.every(i=>i>=0)),enemies:old.enemies.map(e=>({...e,at:move(e.at)})).filter(e=>e.at>=0),zone:old.zone.map(move).filter(i=>i>=0)});
 msg=`尺寸改为 ${w}×${h}。`;edUI();
};
$('esave').onclick=save;$('eplay').onclick=playEdit;
$('elist').onchange=e=>{const v=e.target.value;if(!v)return;const d=v==='+'?blank(Math.max(10,Math.min(64,+$('mw').value||64)),Math.max(10,Math.min(64,+$('mh').value||64))):checkDef(loadMaps()[v]);if(d){openDef(d);msg=`打开了“${d.name}”。`;edUI()}e.target.value='';e.target.blur()};
let delArm=null;
$('edel').onclick=()=>{readFields();const all=loadMaps();if(!all[ed.name]){msg='这张图还没保存过。';return edUI()}
 if(delArm!==ed.name){delArm=ed.name;msg=`再点一次“删除”就删掉“${ed.name}”。`;return edUI()}
 delete all[ed.name];storeMaps(all);delArm=null;fillMissions();msg='已删除存档。';edUI()};
$('eexit').onclick=()=>start(0);
$('eexport').onclick=()=>{readFields();const t=JSON.stringify(dump());$('io').textContent=t;const sel2=()=>{msg='无法使用剪贴板，请检查浏览器权限。';edUI()};
 try{navigator.clipboard.writeText(t).then(()=>{msg='已复制。';edUI()},sel2)}catch(e){sel2()}};
$('eimport').onclick=()=>{
 try{
  const parsed=JSON.parse($('io').textContent),arr=Array.isArray(parsed)?parsed:[parsed];
  if(arr.length>1){const all=loadMaps();let n=0;for(const x of arr){const d=checkDef(x);if(d){all[d.name]=d;n++}}storeMaps(all);fillMissions();msg=`已批量导入 ${n} 张地图。`;return edUI()}
  const d=checkDef(arr[0]);if(!d)throw 0;openDef(d);msg=`已导入“${d.name}”。`;edUI();
 }catch(e){msg='代码不完整或格式不对。';edUI()}
};

