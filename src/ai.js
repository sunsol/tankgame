/* 本文件由原 game.html 按编号分区机械拆出，加载顺序见 battle.html；共享全局作用域，勿单独改名变量。 */
/**
 * ================ 7. AI（敌军与“参谋代劳”共用） ================
 */
function aiPlan(u,taken){
 const foes=alive(1-u.side).filter(t=>teamSees(u.side,t.at));u.order=null;u.goals=[];u.squad=null;u.gather=null;u.planned=false;
 const nearest=foes.length?foes.reduce((a,b)=>dist(u.at,a.at)<dist(u.at,b.at)?a:b):null;
 const assault=u.side&&hqIdx>=0&&CAMPAIGN&&Campaign.stage(CAMPAIGN.battle.stage).type==='defense';
 const goal=assault?hqIdx:nearest?nearest.at:known[u.side]??(u.side?zoneCenter():idx(Math.round(col(u.at)*.6+COLS*.2),Math.min(18,ROWS-1)));
 const f=field(goal);let best=null,bs=-1e9;
 for(const md of['stop','slow','normal','fast','rev']){
  if(!canShift(u.prevMode,md))continue;
  if(md==='rev'&&!nearest)continue;
  const p=md==='stop'?{ends:new Map([[u.at,{cost:0}]])}:reach(u,md,blockedFor(u,new Set(alive(u.side))));
  for(const [h,e] of p.ends){
   if(taken.has(h)||(md!=='stop'&&h===u.at))continue;
   const face=md==='stop'?u.face:e.key&7,was=u.mode;u.mode=md;let s=-f[h]*(assault?.62:nearest?.12:.62);
   if(nearest){
    let top=0,danger=0;
    for(const t of foes){const x=shot(u,t,h,face);if(x)top=Math.max(top,x.ev);
     if(dist(h,t.at)<=TANKS[t.type].rg+.01&&shotLOS(t.at,h)){const o=offAngle(h,t.at,face);danger+=o<=60?.5:o<=120?1.2:1.8}}
    const coverBonus=map[h]==='bunker'?10:['forest','house','hq','grass'].includes(map[h])?7:0;
    s+=top*80-danger*(u.side?5:8)+coverBonus;
    if(!top)s-=f[h]*.3;
   }else{if(md==='fast')s-=2;if(md==='stop')s-=6}
   s+=Math.random()*2;u.mode=was;
   if(s>bs){bs=s;best={md,h,e,p}}
  }
 }
 if(!best){if(u.prevMode==='fast'){coast(u,taken);return}u.order={mode:'stop'};u.planned=true;taken.add(u.at);return}
 taken.add(best.h);u.planned=true;
 if(best.md==='stop'){
  if(nearest&&!shot(u,nearest)&&offAngle(u.at,nearest.at,u.face)>(TANKS[u.type].fixed?20:45)&&canShift(u.prevMode,'turn'))u.order={mode:'turn',face:headTo(u.at,nearest.at)};
  else u.order={mode:'stop'};
 }else{
  const path=pathOf(best.p,best.e);
  u.order={mode:best.md,path,plan:[{turn:1,at:best.h,face:best.e.key&7,path,mode:best.md,via:[]}],targets:[best.h]};
 }
}
function aiSide(list){
 const taken=new Set();
 list.forEach((u,i)=>{const hold=u.side&&known[1]===null&&turn<4&&i%2===1&&canShift(u.prevMode,'stop');if(hold){u.order={mode:'stop'};u.planned=true;taken.add(u.at)}else aiPlan(u,taken)});
}

