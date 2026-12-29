/* 战场界面: 右栏坦克卡/人员卡、敌方浮动卡、顶栏提示分级。共享全局作用域, 加载于 ui.js 之后。 */

/* 单位的乘员: 战役模式开局时已挂在 u.person; 自由对战没有乘员表, 首次显示时补一个 */
function crewOf(u){
 if(!u.person){
  const list=CREW_NAMES[u.side?'en':'de'],i=(u.side?units:roster).indexOf(u);
  u.person={name:list[(i*7+3)%list.length],hr:u.skill,ag:u.ag,es:u.st,td:0};
 }
 return{...u.person,td:(u.person.td||0)+(u.tp||0)};
}
const crewHTML=(u,w)=>CrewAvatar.crewCardHTML(crewOf(u),w);
function tankHTML(u,w){
 const T=TANKS[u.type];
 return TankCard.tankCardHTML({name:u.type,tTS:T.tTS,tDef:T.tDef,hTS:T.hTS,hDef:T.hDef,penArr:T.pen,cls:T.cls,turret:T.fixed?'固定炮':'旋转炮',spd:T.spd},w);
}

/* 右栏名单: 固定两列, 每屏 10 人 */
let cardsKey='';
function renderCards(){
 const box=$('cards');
 const status=u=>u.hp?orderText(u):`<span class="${u.cmdr==='阵亡'?'kia':'wnd'}">车长${u.cmdr}</span>`;
 const next=u=>phase==='deploy'&&!dep.bunkers&&dep.next===u&&!units.includes(u);
 const key=`${gen}|${box.clientWidth}x${box.clientHeight}|`+roster.map(u=>`${u.name}|${u.tp}|${sel.has(u)}|${next(u)}|${status(u)}`).join();
 if(key===cardsKey)return;cardsKey=key;
 const rowH=Math.max(70,Math.min(112,Math.floor((box.clientHeight-4*4)/5))),scroll=box.scrollTop;
 box.textContent='';$('tip').hidden=true;box.style.setProperty('--row',rowH+'px');box.style.setProperty('--fs',Math.max(9,Math.min(13,(rowH-10)/6.4))+'px');
 for(const u of roster){
  const d=document.createElement('div'),placed=units.includes(u)||gone.includes(u);
  d.className='slot'+(sel.has(u)||next(u)?' on':'')+(u.hp?'':' dead')+(placed?'':' pending');
  d.innerHTML=CrewAvatar.crewCardHTML(crewOf(u),160);
  d.querySelector('.crew-attrs').insertAdjacentHTML('beforeend',`<div class="slot-info">${status(u)}</div>`);
  if(u.hp)d.onclick=e=>{
   if(phase==='deploy'){if(placed)focus(u.at);else{dep.next=u;msg=deployHint();ui()}return}
   pick(u,e.shiftKey);focus(u.at);
  };
  box.appendChild(d);
 }
 box.scrollTop=scroll;
}
/* 属性条悬停提示: 上行名称, 下行数值 */
$('cards').addEventListener('mousemove',e=>{
 const bar=e.target.closest('.crew-attr'),tip=$('tip');
 if(!bar){tip.hidden=true;return}
 tip.innerHTML=bar.dataset.tip.split('：').map(x=>`<div>${x}</div>`).join('');tip.hidden=false;
 const r=bar.getBoundingClientRect();
 tip.style.left=Math.min(innerWidth-tip.offsetWidth-4,Math.max(4,r.left+r.width/2-tip.offsetWidth/2))+'px';
 tip.style.top=(r.top-tip.offsetHeight-6)+'px';
});
$('cards').addEventListener('mouseleave',()=>{$('tip').hidden=true});
$('cards').addEventListener('scroll',()=>{$('tip').hidden=true});
new ResizeObserver(()=>{if(units&&phase!=='edit')renderCards()}).observe($('cards'));

/* 坦克卡上方的一行瞄准/状态文字 */
function aimLine(u){
 if(u.side){
  if(phase!=='fire'||!shooter||shooter.side||!shooter.hp)return'';
  const x=shot(shooter,u);
  return x?`<b>命中 ${x.hit}%</b>（${x.d}格 / ${Math.round(x.d*200)}m）`:`<span class="no">打不到：超出射程、${TANKS[shooter.type].fixed?'固定炮射界':'射界'}或被遮挡</span>`;
 }
 if(phase==='fire'&&!targetsOf(u).length&&!firePlan.has(u))return'<span class="no">现在不能开火</span>';
 if(phase!=='plan')return'';
 const w=blockedUnits.get(u);
 return`上回合：${prevLabel(u.prevMode)}`+(w?`<br><span class="no">⚠ 预测将被 ${w.blocker.name} 堵住</span>`:'');
}
/* 鼠标指着坦克(我方或看得见的敌车)时, 在旁边浮出坦克卡和人员卡(每帧由 frame() 调用) */
let foeKey='';
function updateFoeCard(){
 const el=$('foecard'),u=hover!==null&&phase!=='edit'&&!drag&&units.find(o=>o.at===hover&&o.hp);
 if(!u||!visible(u)){el.hidden=true;return}
 const line=aimLine(u),key=`${gen}|${u.side}|${units.indexOf(u)}|${u.name}|${u.tp}|${line}`;
 if(key!==foeKey){foeKey=key;el.className=u.side?'foe':'mine';el.innerHTML=(line?`<div class="aim">${line}</div>`:'')+tankHTML(u,180)+crewHTML(u,180)}
 el.hidden=false;
 const[x,y]=POS[u.at],sx=(x-cam.x)*cam.z,sy=(y-cam.y)*cam.z,gap=cam.z*.8+8;
 const left=sx+gap+el.offsetWidth<=W?sx+gap:sx-gap-el.offsetWidth;
 el.style.left=Math.max(4,left)+'px';
 el.style.top=Math.max(4,Math.min(H-el.offsetHeight-4,sy-el.offsetHeight/2))+'px';
}

/* 顶栏提示分级: 警告(黄) / 错误(红) / 普通 */
new MutationObserver(()=>{
 const el=$('info'),t=el.textContent;
 el.classList.toggle('warn',t.includes('⚠'));el.classList.toggle('err',!t.includes('⚠')&&/不能|无法|打不到|先选|缺少|没有敌军|不对|失败/.test(t));
}).observe($('info'),{childList:true,characterData:true,subtree:true});

/* 顶栏右侧固定地形栏: 只随鼠标变化, 不占用消息栏 */
function terrainHTML(h){
 if(h===null||!map||phase==='edit')return'';
 const ter=TER[map[h]],u=unitAt(h),bw=phase==='plan'?blockWarnings.find(w=>w.hitAt===h):null;
 const extra=[ter.y===0?'挡视线':ter.y>=3?`视野-${ter.y}`:'',ter.cover<1?`受弹×${ter.cover}`:(map[h]==='bunker'||map[h]==='hq')?'掩蔽车体/半TS':'',zone.has(h)&&phase==='deploy'?'布阵区':''];
 if(u&&!u.hp&&visible(u))extra.push(`残骸${u.side?'':`（车长${u.cmdr}）`}`);
 if(bw)extra.push(`<span class="warn">⚠ ${bw.u.name} 会被挡在此格</span>`);
 return`<div>(${col(h)},${row(h)}) <b>${ter.n}</b>　${ter.c>=99?'不可通行':'移动 '+ter.c/2}</div><div>${extra.filter(Boolean).join('　')}</div>`;
}
let terKey='';
function updateTerrain(){const html=terrainHTML(hover);if(html!==terKey){terKey=html;$('terrain').innerHTML=html}}

/* 战斗记录: 消息栏只显示当前一条, 事件另存一份, 点消息栏或“记录”展开 */
function logEvent(html){
 eventLog.push({turn,html});
 const el=$('info');el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash');
 if(!$('logbox').hidden)renderLog();
}
function renderLog(){
 let out='',last=null;
 for(let i=eventLog.length-1;i>=0;i--){const e=eventLog[i];if(e.turn!==last){last=e.turn;out+=`<h3>第 ${e.turn} 回合</h3>`}out+=`<p>${e.html}</p>`}
 $('logbox').innerHTML=out||'<p class="none">本场还没有战斗事件。</p>';
}
function showLog(on){
 const box=$('logbox');box.hidden=!on;$('logbtn').setAttribute('aria-expanded',on);
 if(on){renderLog();box.scrollTop=0}
}
for(const id of ['logbtn','info'])$(id).addEventListener('click',()=>showLog($('logbox').hidden));
addEventListener('pointerdown',e=>{if(!$('logbox').hidden&&!e.target.closest('#logbox,#logbtn,#info'))showLog(false)},true);
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('logbox').hidden){showLog(false);e.stopImmediatePropagation()}},true);
