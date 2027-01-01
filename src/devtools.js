/* 测试工具: 菜单里的“随机战果”和 window.__t 调试接口。删掉本文件不影响游戏。 */
/* 测试用: 随机生成一个战果并结束本场 */
function randomResult(){
 if(over||busy)return;
 const mine=units.filter(u=>!u.side),foes=units.filter(u=>u.side);
 if(!mine.length||!foes.length){msg='当前没有可结算的战斗。';return ui()}
 const attack=!CAMPAIGN||Campaign.stage(CAMPAIGN.battle.stage).type==='attack';
 const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
 const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=ri(0,i);[a[i],a[j]]=[a[j],a[i]]}return a};
 const tiers=attack?['perfect','great','mid','win','lose']:['perfect','great','win','lose'];
 const tier=tiers[ri(0,tiers.length-1)],n=foes.length;
 let lost,left,hq=false,retreated=false;
 if(tier==='perfect'){lost=0;left=0}
 else if(tier==='great'){lost=ri(1,2);left=attack?ri(0,2):0;hq=attack}
 else if(tier==='mid'){lost=ri(3,4);left=ri(0,4);hq=true}
 else if(tier==='win'){lost=ri(5,7);left=attack?ri(0,n):0;hq=attack}
 else{retreated=attack&&Math.random()<.4;lost=retreated?ri(1,5):mine.length;left=ri(1,n)}
 lost=Math.min(lost,mine.length);left=Math.min(left,n);
 shuffle(mine.slice()).slice(0,lost).forEach(u=>{u.hp=0;u.cmdr=Math.random()<.5?'阵亡':'负伤'});
 const shooters=mine.filter(u=>u.hp),pool=shooters.length?shooters:mine;
 shuffle(foes.slice()).slice(0,n-left).forEach(u=>{u.hp=0;const k=pool[ri(0,pool.length-1)];k.tp=(k.tp||0)+1});
 if(hq&&hqIdx>=0){const u=mine.find(u=>u.hp),o=unitAt(hqIdx);if(u){if(o&&o!==u)o.at=u.at;u.at=hqIdx}}
 over=tier!=='lose'?'win':retreated?'retreat':'lose';
 phase='plan';firePlan=new Map();refresh();
 msg=`随机战果：${{perfect:'完胜',great:'大胜',mid:'中胜',win:'胜利',lose:retreated?'撤退':'失败'}[tier]}（损失 ${lost}，敌军剩余 ${left}）。`;ui();
}
{const row=document.createElement('div');row.className='row';const b=document.createElement('button');b.id='randres';b.textContent='随机战果';
 b.onclick=randomResult;row.appendChild(b);$('mission').parentElement.after(row)}
window.__t={ed:()=>EDITOR?.info(),tanks:()=>TANK_NAMES.length,shot,auto:act,go,state:()=>({turn,phase,over,busy,me:alive(0).length,foe:alive(1).length,w:COLS,h:ROWS,blocks:blockWarnings.length,firePlan:firePlan.size,fireRunning}),resolveEnemyTank,checkDef,resolveMoves,canShift,moveSpec,los,shotLOS,visionPenalty,predictFriendlyBlocks,checkHQWin,units:()=>units,hq:()=>hqIdx,fireOrder,firePlan:()=>firePlan,orderMove,describe};
