/* 本文件由原 game.html 按编号分区机械拆出，加载顺序见 battle.html；共享全局作用域，勿单独改名变量。 */
/**
 * ================ 11. 输入与地图编辑器 ================
 */
const xy=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
function cellAt(sx,sy){const x=cam.x+sx/cam.z,y=cam.y+sy/cam.z,c=Math.floor(x),r=Math.floor(y);return c>=0&&c<COLS&&r>=0&&r<ROWS?idx(c,r):null}
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{
 const[x,y]=xy(e);cv.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[x,y]);
 if(pointers.size===2){const[a,b]=[...pointers.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),x:(a[0]+b[0])/2,y:(a[1]+b[1])/2};if(stroke)cancelStroke();drag=null;return}
 if(phase==='edit'&&e.button===0)return strokeStart(e,x,y);
 const touch=e.pointerType!=='mouse';drag={id:e.pointerId,x,y,x2:x,y2:y,lx:x,ly:y,moved:false,touch,kind:e.button>0||phase==='edit'?'pan':(boxMode||!touch)?'box?':'pan?'};
});
cv.addEventListener('pointermove',e=>{
 const[x,y]=xy(e);if(pointers.has(e.pointerId))pointers.set(e.pointerId,[x,y]);
 if(pinch&&pointers.size===2){const[a,b]=[...pointers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;cam.x-=(mx-pinch.x)/cam.z;cam.y-=(my-pinch.y)/cam.z;zoom(d/pinch.d,mx,my);pinch={d,x:mx,y:my};return}
 if(stroke&&stroke.id===e.pointerId){strokeMove(x,y);if(e.pointerType==='mouse'&&hover!==null)$('info').innerHTML=describe(hover);return}
 if(drag&&drag.id===e.pointerId){drag.x2=x;drag.y2=y;
  if(Math.hypot(x-drag.x,y-drag.y)>(drag.touch?12:7)){drag.moved=true;drag.kind=drag.kind.replace('?','')}
  if(drag.moved&&drag.kind==='pan'){cam.x-=(x-drag.lx)/cam.z;cam.y-=(y-drag.ly)/cam.z;clamp()}
  drag.lx=x;drag.ly=y;return}
 if(e.pointerType==='mouse'&&map){const h=cellAt(x,y);if(h!==hover){hover=h;if(phase==='edit'&&!busy)$('info').innerHTML=h!==null?describe(h):msg}}
});
cv.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hover=null;$('info').innerHTML=msg}});
const release=e=>{pointers.delete(e.pointerId);if(pointers.size<2)pinch=null};
cv.addEventListener('pointercancel',e=>{release(e);drag=null;if(stroke)cancelStroke()});
cv.addEventListener('pointerup',e=>{
 release(e);if(stroke&&stroke.id===e.pointerId)return strokeEnd();if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;
 if(d.moved){
  if(d.kind==='box'&&(phase==='plan'||phase==='fire')&&!busy){const[a,b]=[d.x,d.x2].sort((p,q)=>p-q),[c,f]=[d.y,d.y2].sort((p,q)=>p-q);
   const inside=alive(0).filter(u=>{const sx=(POS[u.at][0]-cam.x)*cam.z,sy=(POS[u.at][1]-cam.y)*cam.z;return sx>=a&&sx<=b&&sy>=c&&sy<=f});
   if(inside.length){sel=new Set(e.shiftKey?[...sel,...inside]:inside);if(phase==='plan')ensureValidMode();clearCaches();if(phase==='fire'){const cc=[...sel].filter(x=>targetsOf(x).length||firePlan.has(x));shooter=cc[0]||shooter;msg=cc.length?`已选中 ${sel.size} 辆（其中 ${cc.length} 辆可开火）：点红圈敌车把目标分配给选中车辆。`:`选中 ${sel.size} 辆，当前没有可开火的车辆。`}else msg=`选中 ${sel.size} 辆。`;boxMode=false;$('box').classList.remove('on');$('box').setAttribute('aria-pressed','false');ui()}}
  return;
 }
 if(e.button===2&&phase!=='edit'){if(!busy){phase==='deploy'?deployUndo():deselect()}return}
 if(e.button>0||phase==='edit')return;const h=cellAt(d.x2,d.y2);if(h!==null)tap(h,d.touch,e.shiftKey||e.ctrlKey||e.metaKey);
});
cv.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.15:1/1.15,...xy(e))},{passive:false});
addEventListener('dragover',e=>{if(e.dataTransfer?.types?.includes('Files')){e.preventDefault();document.body.classList.add('dragover')}});
addEventListener('dragleave',e=>{if(e.target===document.documentElement||e.target===document.body)document.body.classList.remove('dragover')});
addEventListener('drop',e=>{
 document.body.classList.remove('dragover');
 const fs=[...(e.dataTransfer?.files||[])].filter(f=>/\.json$/i.test(f.name));
 if(fs.length){e.preventDefault();loadMapFiles(fs,phase==='edit'?'edit':'game')}
});
const miniGo=e=>{const r=mini.getBoundingClientRect();cam.x=(e.clientX-r.left)/r.width*WW-W/cam.z/2;cam.y=(e.clientY-r.top)/r.height*WH-H/cam.z/2;clamp()};
mini.addEventListener('pointerdown',e=>{mini.setPointerCapture(e.pointerId);miniGo(e)});mini.addEventListener('pointermove',e=>{if(e.buttons)miniGo(e)});

function deselect(){sel.clear();shooter=null;pending=null;wpMode=false;setWpBtn();clearCaches();msg='已取消选择。';ui()}
$('go').onclick=go;
$('opts').onclick=()=>{$('optanim').checked=shotAnim;$('optguide').checked=!guideEnabled;$('optbox').hidden=false};
$('optanim').onchange=e=>{shotAnim=e.target.checked;try{localStorage.setItem('tank-opt-shotanim',shotAnim?'1':'0')}catch(_){}};
$('optguide').onchange=e=>{guideEnabled=!e.target.checked;try{localStorage.setItem('tank-opt-guide-off',e.target.checked?'1':'0')}catch(_){}if(!guideEnabled)hideGuideTip()};
$('optclose').onclick=()=>{$('optbox').hidden=true};
$('optbox').onmousedown=e=>{if(e.target===$('optbox'))$('optbox').hidden=true};$('auto').onclick=act;
$('all').onclick=()=>{if(busy||over||phase==='fire'||phase==='deploy')return;sel=new Set(alive(0));if(phase==='plan')ensureValidMode();clearCaches();msg='全队已选中。';ui()};
$('box').onclick=()=>{boxMode=!boxMode;$('box').classList.toggle('on',boxMode);$('box').setAttribute('aria-pressed',boxMode)};
$('wp').onclick=()=>{if(busy||over||phase!=='plan')return;wpMode=!wpMode;setWpBtn();msg=wpMode?'途经点模式：点击空地追加中间点。':'已关闭途经点模式。';ui()};
const closeMenu=()=>{$('more').hidden=true;$('menu').setAttribute('aria-expanded',false)};
for(const id of['restart','editor','mission'])$(id).addEventListener(id==='mission'?'change':'click',closeMenu);
$('menu').onclick=()=>{const o=$('more').hidden;$('more').hidden=!o;$('menu').setAttribute('aria-expanded',o)};
$('zin').onclick=()=>zoom(1.3);$('zout').onclick=()=>zoom(1/1.3);$('home').onclick=home;
$('restart').onclick=()=>start(mission);$('mission').onchange=e=>{const v=e.target.value;start(v);e.target.blur()};
$('editor').onclick=()=>enterEdit(custom);
$('ejsonin').onclick=()=>{fileTarget='edit';$('mapfile').value='';$('mapfile').click()};
$('mapfile').onchange=e=>{if(e.target.files?.length)loadMapFiles(e.target.files,fileTarget)};
$('ejsonout').onclick=()=>{
 readFields();
 const text=JSON.stringify(dump(),null,2);
 const blob=new Blob([text],{type:'application/json'}),a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download=`${ed.name||'map'}.json`;document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 msg=`已导出“${ed.name}.json”（含敌军坦克类型字段 t 与布阵区）。`;edUI();
};
addEventListener('keydown',e=>{
 if(!$('optbox').hidden){if(e.key==='Escape')$('optbox').hidden=true;return}
 if(['SELECT','INPUT','TEXTAREA'].includes(e.target.tagName))return;if(phase==='edit'){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();edUndo()}return}
 if(e.ctrlKey||e.metaKey)return;const k=e.key.toLowerCase(),m=MODE_ORDER[+k-1];
 if(m)setMode(m);else if(k==='7'||k==='8')setGroupStyle(k==='7'?'form':'gather');else if(k==='r'&&phase==='deploy')rotateSelectedDeploy();
 else if(k==='w'&&phase==='plan')$('wp').click();
 else if(k==='a')$('all').click();else if(k===' '){e.preventDefault();go()}
 else if(k==='escape'){phase==='deploy'?deployUndo():deselect()}
 else if(k.startsWith('arrow')){e.preventDefault();cam.x+=k==='arrowleft'?-3:k==='arrowright'?3:0;cam.y+=k==='arrowup'?-3:k==='arrowdown'?3:0;clamp()}
 else if(k==='+'||k==='=')zoom(1.2);else if(k==='-')zoom(1/1.2);
});

