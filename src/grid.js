/* 本文件由原 game.html 按编号分区机械拆出，加载顺序见 battle.html；共享全局作用域，勿单独改名变量。 */
/**
 * ================ 2. 正方形网格、射线与视线 ================
 */
const col=i=>i%COLS,row=i=>(i/COLS)|0,idx=(c,r)=>r*COLS+c;
const adj=(a,b)=>Math.abs(col(a)-col(b))<=1&&Math.abs(row(a)-row(b))<=1;
const clearCaches=()=>{reachCache.key='';rangeCache.key=''};
function setSize(w,h){
 COLS=w;ROWS=h;CELLS=w*h;NB=[];POS=[];
 for(let i=0;i<CELLS;i++){const c=col(i),r=row(i);NB.push(DIRS.map(([x,y])=>{const a=c+x,b=r+y;return a>=0&&b>=0&&a<w&&b<h?idx(a,b):-1}));POS.push([c+.5,r+.5])}
 WW=w;WH=h;mini.width=w*3;mini.height=h*3;clearCaches();
}
const dist=(a,b)=>Math.hypot(col(b)-col(a),row(b)-row(a));
const angTo=(a,b)=>Math.atan2(row(b)-row(a),col(b)-col(a));
const headTo=(a,b)=>((Math.round(angTo(a,b)/(Math.PI/4))%8)+8)%8;
const offAngle=(a,b,face)=>{let d=Math.abs(angTo(a,b)-face*Math.PI/4)%(2*Math.PI);return(d>Math.PI?2*Math.PI-d:d)*180/Math.PI};
const turnDiff=(a,b)=>Math.min((a-b+8)%8,(b-a+8)%8);
function cornerBlocked(a,d,grid=map){
 if(!(d&1))return false;
 const p1=NB[a][(d+7)&7],p2=NB[a][(d+1)&7];
 return(p1<0||TER[grid[p1]].c>=99)&&(p2<0||TER[grid[p2]].c>=99);
}
function lineCells(a,b,e=1e-4){
 const x0=col(a)+.5,y0=row(a)+.5,x1=col(b)+.5,y1=row(b)+.5,dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy);
 if(len===0)return[];
 const px=-dy/len*e,py=dx/len*e,sx=x0+px,sy=y0+py,ex=x1+px,ey=y1+py;
 let cx=Math.floor(sx),cy=Math.floor(sy);const tx=Math.floor(ex),ty=Math.floor(ey);
 const stepX=dx>0?1:dx<0?-1:0,stepY=dy>0?1:dy<0?-1:0;
 const tDeltaX=stepX?Math.abs(1/dx):1e9,tDeltaY=stepY?Math.abs(1/dy):1e9;
 let tMaxX=stepX>0?(Math.floor(sx)+1-sx)*tDeltaX:stepX<0?(sx-Math.floor(sx))*tDeltaX:1e9;
 let tMaxY=stepY>0?(Math.floor(sy)+1-sy)*tDeltaY:stepY<0?(sy-Math.floor(sy))*tDeltaY:1e9;
 const out=[];let guard=0;
 while((cx!==tx||cy!==ty)&&guard++<COLS+ROWS+4){
  if(tMaxX<tMaxY){cx+=stepX;tMaxX+=tDeltaX}else{cy+=stepY;tMaxY+=tDeltaY}
  if(cx<0||cy<0||cx>=COLS||cy>=ROWS)break;
  const h=idx(cx,cy);if(h!==a&&h!==b)out.push(h);
 }
 return out;
}
/* 侦察视野 LOS：只由完全阻挡地形决定；地形距离惩罚由 visionPenalty() 单独计算。 */
function los(a,b){
 return[1e-4,-1e-4].some(e=>lineCells(a,b,e).every(h=>TER[map[h]].y!==0));
}
/* 开火射线沿用原有遮挡判定，避免本次视野规则修正改变战斗规则。 */
function shotLOS(a,b){
 return[1e-4,-1e-4].some(e=>lineCells(a,b,e).every(h=>{
  const t=map[h],y=TER[t].y;
  if(adj(a,h)&&(t==='house'||t==='bldg'||t==='forest'||t==='bunker'||t==='hq'))return true;
  return y!==0&&!(y>=3&&dist(h,b)<=y);
 }));
}
/* 返回沿侦察射线经过的地形遮挡惩罚。起点不计，目标格计入（坦克躲在房屋/阵地/总部内也要承担该地形的视野惩罚）。
   两条微偏移射线都可用时取惩罚较小的一条，与 LOS 的“任一侧通畅即可”规则一致。 */
function visionPenalty(a,b){
 if(a===b)return 0;
 let best=Infinity;
 for(const e of[1e-4,-1e-4]){
  const cells=lineCells(a,b,e);
  if(cells.some(h=>TER[map[h]].y===0))continue;
  let penalty=0;
  for(const h of cells){const y=TER[map[h]].y;if(y>=3)penalty+=y;}
  const targetY=TER[map[b]].y;
  if(targetY>=3)penalty+=targetY;
  if(penalty<best)best=penalty;
 }
 return best;
}
/* 敌军作弊: 360° 视野, 不受车头朝向限制(视距、山体遮挡、地形视野惩罚照旧) */
const ENEMY_ALL_AROUND=true;
const sees=(u,at,face,h)=>{
 const d=dist(at,h),penalty=visionPenalty(at,h);
 return d<=10&&d+penalty<=10&&(d<=2.2||(ENEMY_ALL_AROUND&&u.side===1)||offAngle(at,h,face)<=TANKS[u.type].view/2+.1)&&Number.isFinite(penalty);
};
const alive=s=>units.filter(u=>u.hp>0&&u.side===s);
const unitAt=i=>units.find(u=>u.at===i);
const allUnits=()=>units.concat(gone);
const teamSees=(s,h)=>alive(s).some(u=>sees(u,u.at,u.face,h));
const noFog=()=>phase==='edit'||(alive(0).length===0&&!over&&phase!=='deploy');
const visible=u=>noFog()||u.side===0||vis.has(u.at);
function refresh(){
 vis=new Set();
 for(const u of alive(0)){
  const c0=Math.max(0,col(u.at)-10),c1=Math.min(COLS-1,col(u.at)+10);
  const r0=Math.max(0,row(u.at)-10),r1=Math.min(ROWS-1,row(u.at)+10);
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){const h=idx(c,r);if(!vis.has(h)&&sees(u,u.at,u.face,h))vis.add(h)}
 }
 for(const s of[0,1]){const seen=alive(1-s).filter(e=>teamSees(s,e.at));if(seen.length)known[s]=seen[0].at}
}

