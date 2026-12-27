/* 本文件由原 game.html 按编号分区机械拆出，加载顺序见 index.html；共享全局作用域，勿单独改名变量。 */
/**
 * ================ 9. 界面与点击逻辑 ================
 */
function setWpBtn(){$('wp').classList.toggle('on',wpMode);$('wp').setAttribute('aria-pressed',wpMode)}
function ensureValidMode(){
 const list=[...sel].filter(u=>u.hp&&!u.side);if(!list.length)return;
 if(list.some(u=>canShift(u.prevMode,mode)))return;
 const alt=['normal','slow','stop','rev','turn','fast'].find(m=>list.some(u=>canShift(u.prevMode,m)));if(alt)mode=alt;
}
function setMode(m){
 if(phase==='deploy'){
  if(m==='turn'&&mode==='turn'){rotateSelectedDeploy();return}
  if(m==='turn'||m==='stop'){mode=m;msg=m==='turn'?'点我方坦克切选，点其他位置指定车头朝向（按 R 或再点“转向”转 45°）。':'点蓝色区域放置选中的车。';ui()}
  return;
 }
 if(busy||over||phase!=='plan')return;
 const list=[...sel].filter(u=>u.hp&&!u.side);
 if(list.length&&!list.some(u=>canShift(u.prevMode,m))){msg=shiftReason(list[0].prevMode,m);return ui()}
 mode=m;reachCache.key='';
 if(m==='stop'){
  const ok=list.filter(u=>canShift(u.prevMode,'stop')),skip=list.length-ok.length;
  for(const u of ok){u.order={mode:'stop'};u.goals=[];u.planned=true}
  predictFriendlyBlocks();
  msg=`${ok.length} 辆车已设为停止（停止射击不减命中）。`+(skip?`（${skip} 辆上回合快速，无法直接停止）`:'')+blockWarningHTML();
 }else if(m==='turn'){msg='点地图一个方向，选中的车原地转向（转向射击不减命中）。'}
 else{
  const extra=m==='fast'?'直线，本回合射击命中为 0。':m==='normal'?'2/3 距离窄扇形，命中减半。':m==='slow'?'1/3 距离宽扇形，命中减 1/3。':'1/2 距离直线后退，命中减半。';
  msg=`${MODES[m].n}：${extra}`;
 }
 pending=null;ui();
}
for(const [i,k] of MODE_ORDER.entries()){const b=document.createElement('button');b.dataset.m=k;b.textContent=MODES[k].n;b.onclick=()=>setMode(k);$('modes').appendChild(b)}
function orderText(u){
 if(phase==='deploy')return`${TANKS[u.type].fixed?'固定炮±33°':'旋转炮'} · 朝${FACE_ARROW[u.face]}`;
 if(phase==='fire')return u.fired?'已开火':!u.side&&firePlan.has(u)?`→${firePlan.get(u).name}`:`${MODES[u.mode].n} · 未分配`;
 const wTag=blockedUnits.has(u)?' <span class="warn">⚠受阻</span>':'';
 if(!u.planned||!u.order)return`待令 · 上:${MODES[u.prevMode].n}${wTag}`;
 if(u.order.mode==='stop')return`已设停止${wTag}`;
 if(u.order.mode==='turn')return`转向 ${FACE_ARROW[u.order.face]}${wTag}`;
 const turns=u.order.plan?.length||1,steps=u.order.path?u.order.path.length-1:0;
 return`${MODES[u.order.mode].n} ${steps}格`+(turns>1?`·${turns}回合`:'')+wTag;
}
/* 信息栏描述：编辑模式下鼠标悬停在敌方坦克位置时同时显示所在地形提示说明 */
function describe(h){
 const u=unitAt(h),ter=TER[map[h]];
 if(phase==='fire'&&u&&u.hp&&!u.side&&!targetsOf(u).length&&!firePlan.has(u))return`<b>${u.name}</b> 现在不能开火。`;
 const zTag=phase==='edit'&&zone.has(h)?'　<span style="color:#7fb5ff">布阵区</span>':'';
 const bw=phase==='plan'?blockWarnings.find(w=>w.hitAt===h):null;
 const bwTag=bw?`<br><span style="color:#ffd45c">⚠ 互堵预测：${bw.u.name} 将被 ${bw.blocker.name} 挡在此格</span>`:'';
 const terLine=`(${col(h)},${row(h)}) ${ter.n}　${ter.c>=99?'不可通行':'移动 '+ter.c/2}${ter.y===0?'　挡视线':ter.y>=3?`　视野-${ter.y}`:''}${ter.cover<1?`　受弹×${ter.cover}`:(map[h]==='bunker'||map[h]==='hq')?'　掩蔽车体/半TS':''}${zTag}`;
 if(u&&visible(u)){
  if(!u.hp)return`${terLine} · ${u.name} 残骸`+(!u.side?`（车长${u.cmdr}）`:'');
  const T=TANKS[u.type];
  if(phase==='edit'){
   return`${terLine}<br><b>${u.name}</b> [${T.nation}·${T.cls}·${T.fixed?'固定炮±33°':'旋转炮'}] ${FACE_ARROW[u.face]}<br>`+
    `速 ${T.spd}(快${T.fast}格) · 炮塔甲 ${T.tDef.join('/')} · 车体甲 ${T.hDef.join('/')}<br>`+
    `穿深 ${T.pen[0]}/${T.pen[2]}/${T.pen[4]}(200/800/1600m)`;
  }
  if(phase==='fire'&&u.side&&shooter){
   const x=shot(shooter,u);
   if(!x)return`<b>${shooter.name} → ${u.name}</b><br>打不到：超出射程、${TANKS[shooter.type].fixed?'固定炮射界(±33°)':'射界'}或被遮挡。`;
   let rows=x.parts.map(p=>`<tr><td>${p.label}</td><td>${Math.round(p.prob*100)}%</td><td>${p.bunker?'掩体':p.def}</td><td>${p.bunker?'0%':Math.round(p.pk*100)+'%'}</td></tr>`).join('');
   return`<b>${shooter.name} → ${u.name}</b>（${x.d}格/${Math.round(x.d*200)}m，偏${x.o}°${x.inBunker?'，掩体遮蔽车体':''}）<br>`+
    `V=${x.V}（面积${x.area}×距${x.df}×地${x.tf}） 基础${x.base} 技${x.skill} 修正×${Math.round(x.am*100)/100}<br>`+
    `<b>命中 ${x.hit}%</b> · 穿深 ${x.nomPen}（${x.loPen}~${x.hiPen}） · 总击穿 <b>${x.pk}%</b> · 击毁 <b>${x.killPct}%</b>`+
    `<table class="bk"><tr><th>部位</th><th>概率</th><th>装甲</th><th>击穿</th></tr>${rows}</table>`;
  }
  const uw=phase==='plan'?blockedUnits.get(u):null;
  const uwTag=uw?`<br><span style="color:#ffd45c">⚠ 预测将被 ${uw.blocker.name} 堵住</span>`:'';
  const prevStr=phase==='plan'&&!u.side?`　上回合:${MODES[u.prevMode].n}`:'';
  return`<b>${u.name}</b> [${T.nation}·${T.cls}·${T.fixed?'固定炮±33°':'旋转炮'}] ${FACE_ARROW[u.face]}<br>`+
   `速 ${T.spd}(快${T.fast}格) · 炮塔甲 ${T.tDef.join('/')} · 车体甲 ${T.hDef.join('/')}<br>`+
   `穿深 ${T.pen[0]}/${T.pen[2]}/${T.pen[4]}(200/800/1600m)${prevStr}${uwTag}${zTag}`;
 }
 return`${terLine}${bwTag}`;
}
function ui(){
 if(phase==='edit')return edUI();
 $('status').textContent=`第 ${turn} 回合 · ${COLS}×${ROWS} · ${{plan:'移动阶段',fire:fireRunning?'开火执行':'开火规划',deploy:'布阵'}[phase]} · 我方 ${alive(0).length} · 敌方 ${alive(1).length}`+(blockWarnings.length?` · ⚠互堵${blockWarnings.length}`:'');
 $('info').innerHTML=msg;
 const list=[...sel].filter(u=>u.hp&&!u.side);
 for(const b of $('modes').children){
  const m=b.dataset.m;
  if(phase==='deploy'){b.disabled=busy||!!over||!['turn','stop'].includes(m);b.title=m==='turn'?'点非我方格定朝向，点我方坦克切选（按 R 转 45°）':'点蓝色布阵区放置'}
  else if(phase==='plan'){const ok=!list.length||list.some(u=>canShift(u.prevMode,m));b.disabled=busy||!!over||!ok;b.title=ok?`快捷键 ${MODE_ORDER.indexOf(m)+1}`:shiftReason(list[0].prevMode,m)}
  else{b.disabled=true;b.title=''}
  b.classList.toggle('on',phase!=='fire'&&m===mode);
 }
 $('wp').disabled=busy||!!over||phase!=='plan';
 $('box').disabled=busy||!!over||phase==='fire'||phase==='edit';
 $('go').textContent=over?'重新开始':phase==='deploy'?'开始战斗':phase==='plan'?'执行移动':fireRunning?'开火中…':'开始开火';
 $('go').disabled=(busy&&!over)||(!over&&phase==='plan'&&(!alive(0).length||!alive(1).length));
 $('auto').disabled=busy||!!over||phase==='deploy'||!alive(0).length;
 $('auto').textContent=phase==='plan'?'参谋代劳':'参谋规划开火';
 $('all').disabled=busy||phase==='fire'||!alive(0).length;
 const ro=$('roster');ro.textContent='';
 for(const u of units.filter(u=>!u.side)){
  const b=document.createElement('button');b.className=sel.has(u)?'on':'';b.disabled=!u.hp;
  const sub=u.hp?orderText(u):`<span class="${u.cmdr==='阵亡'?'kia':'wnd'}">已击毁 · 车长${u.cmdr}</span>`;
  b.innerHTML=`${u.name}<small>${sub}</small>`;
  b.onclick=e=>{pick(u,e.shiftKey);focus(u.at)};ro.appendChild(b);
 }
}
function pick(u,add){
 if(busy||over)return;pending=null;clearCaches();
 if(phase==='fire'){if(fireRunning)msg='开火执行中，暂不可操作。';else if(u.hp&&!u.side&&(targetsOf(u).length||firePlan.has(u))){shooter=u;sel=new Set([u]);msg=firePlan.has(u)?`<b>${u.name}</b> 已分配目标 <b>${firePlan.get(u).name}</b>：点红圈敌车可改目标，再点同一敌车取消分配。`:`<b>${u.name}</b> 可开火，点红圈内的敌车分配目标。`}else msg=`<b>${u.name}</b> 现在不能开火。`}
 else{if(add){sel.has(u)?sel.delete(u):sel.add(u)}else sel=new Set([u]);if(phase==='plan')ensureValidMode();msg=describe(u.at)}
 ui();
}
function tap(h,touch,add){
 const u=unitAt(h);
 if(u&&u.hp&&!u.side)return pick(u,add);
 if(busy||over)return;
 if(phase==='deploy')return deploy(h);
 if(phase==='fire'){
  if(fireRunning){msg='开火执行中…';return ui()}
  if(u&&u.hp&&u.side&&visible(u)){
   if(!shooter||shooter.side||!shooter.hp){msg=describe(h);return ui()}
   if(firePlan.get(shooter)===u){firePlan.delete(shooter);pending=null;msg=`已取消 <b>${shooter.name}</b> 的射击分配（本回合不开火）。`;clearCaches();return ui()}
   if(!shot(shooter,u)){const alt=alive(0).find(a=>shot(a,u));if(alt){shooter=alt;sel=new Set([alt]);clearCaches();pending=h;msg=describe(h)+'<br><b>已换射手，再点一次分配目标</b>'}else msg=describe(h);return ui()}
   firePlan.set(shooter,u);pending=h;msg=`<b>${shooter.name}</b> → <b>${u.name}</b> 已分配射击。点其他我方车继续分配，全部定好后点“开始开火”。`;clearCaches();return ui();
  }
  msg=describe(h);return ui();
 }
 if(!alive(0).length){msg=describe(h);return ui()}
 if(u&&u.side&&visible(u)&&mode!=='turn'&&!sel.size){msg=describe(h);return ui()}
 const list=[...sel].filter(x=>x.hp);if(!list.length){msg='先选车。';return ui()}
 if(mode==='turn'){const res=orderTurn(list,h);msg=(res.ok?`${res.ok} 辆车将原地转向。`:shiftReason(list[0].prevMode,'turn'))+blockWarningHTML()}
 else if(mode==='stop'){msg='当前是“停止”。先选速度再下路线。'}
 else{
  const append=wpMode||add;let targets=[h];
  if(append&&list.length===1&&list[0].order?.targets?.length){const prev=list[0].order.targets;targets=prev.at(-1)!==h?[...prev,h]:[...prev]}
  const res=orderMove(list,targets,mode,{straight:append});
  if(res.ok){
   msg=`${res.ok} 辆车已下令（${MODES[mode].n}`+(targets.length>1?`，${targets.length} 个途经点`:'')+(res.maxTurns>1?`，预计 ${res.maxTurns} 回合`:'')+(res.merged?'，已合并为圈1':'')+(res.formation?'，保持队形平移':'')+(res.straight?'，走直线不绕路':'')+'）。'+blockWarningHTML();
   if(wpMode&&!touch){wpMode=false;setWpBtn()}
  }else if(res.skipped===list.length)msg=shiftReason(list[0].prevMode,mode);
  else msg='按当前速度与限制范围无法朝该方向前进。';
 }
 ui();
}

