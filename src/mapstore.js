/* 地图存取与校验: 游戏与地图编辑器共用。 */
let memMaps={};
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
 const el=$('elist');if(!el)return; // 下拉框只在编辑器页面存在
 el.textContent='';el.add(new Option('打开已存地图…',''));el.add(new Option('新建空白图','+'));for(const n of names)el.add(new Option(n,n));
}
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
function blank(w,h){return{name:'我的地图',w,h,cells:'p'.repeat(w*h),links:[],enemies:[],zone:[],me:['4号D型','4号D型','3号G型','3号突击炮E型']}}
