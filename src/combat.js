/* 本文件由原 game.html 按编号分区机械拆出，加载顺序见 battle.html；共享全局作用域，勿单独改名变量。 */
/**
 * ================ 6. 射击系统（受弹值 V + 部位 TS + 一发击毁 + 车长判定） ================
 */
const distFactor=d=>d<2?10:d<4?6:d<6?4:d<8?3:2;
const baseHitVal=v=>v>=800?100:v>=600?80:v>=400?60:v>=200?40:20;
const PEN_DISTS=[1,2,4,6,8];
function interpPen(penArr,d){
 if(d<=1)return penArr[0];if(d>=8)return penArr[4];
 for(let i=0;i<4;i++)if(d<=PEN_DISTS[i+1]){const t=(d-PEN_DISTS[i])/(PEN_DISTS[i+1]-PEN_DISTS[i]);return Math.round(penArr[i]+(penArr[i+1]-penArr[i])*t)}
 return penArr[4];
}
function faceWeights(angleDeg){
 if(angleDeg<=90){const s=Math.min(4,Math.round(angleDeg/22.5));return[[0,4-s],[1,s]].filter(x=>x[1]>0)}
 const r=Math.min(4,Math.round((angleDeg-90)/22.5));return[[1,4-r],[2,r]].filter(x=>x[1]>0);
}
function shot(a,t,at=a.at,face=a.face,targetAt=t.at,targetFace=t.face){
 const rawD=dist(at,targetAt),A=TANKS[a.type],T=TANKS[t.type];
 if(!A||!T)return null;
 if(rawD>A.rg+.01||offAngle(at,targetAt,face)>A.fire/2+.1||!shotLOS(at,targetAt))return null;
 const d=Math.round(rawD*10)/10,dInt=Math.floor(rawD+.001),df=distFactor(dInt);
 const terKey=map[targetAt],ter=TER[terKey],o=offAngle(targetAt,at,targetFace),wf=faceWeights(o);
 const names=['正面','侧面','背面'],parts=[];let totalTS=0;
 if(terKey==='bunker'||terKey==='hq'){ // 阵地/总部同规则: 只算炮塔TS + 掩体半TS, 不算车体
  for(const [fi,w] of wf){parts.push({label:`炮塔${names[fi]}`,ts:T.tTS[fi]*w,def:T.tDef[fi],bunker:false});totalTS+=T.tTS[fi]*w}
  const avgTS=(T.tTS[0]+T.tTS[1]+T.tTS[2]+T.hTS[0]+T.hTS[1]+T.hTS[2])/6;
  const bTS4=avgTS*0.5*4;
  parts.push({label:`${terKey==='hq'?'总部':'阵地'}掩体`,ts:bTS4,def:1e9,bunker:true});totalTS+=bTS4;
 }else{
  for(const [fi,w] of wf){parts.push({label:`炮塔${names[fi]}`,ts:T.tTS[fi]*w,def:T.tDef[fi],bunker:false});totalTS+=T.tTS[fi]*w}
  for(const [fi,w] of wf){parts.push({label:`车体${names[fi]}`,ts:T.hTS[fi]*w,def:T.hDef[fi],bunker:false});totalTS+=T.hTS[fi]*w}
 }
 const tf=ter.cover??1;
 const area=Math.floor(totalTS/4);
 const V=Math.floor(area*df*tf);
 const base=baseHitVal(V),skill=a.skill??50,am=MODES[a.mode].am;
 const hit=Math.max(0,Math.min(100,Math.round(((base+skill)/2)*am)));
 const nomPen=interpPen(A.pen,rawD),loPen=nomPen*.7,hiPen=nomPen*1.3;
 let pkTotal=0;
 for(const pt of parts){
  pt.prob=totalTS>0?pt.ts/totalTS:0;
  pt.pk=pt.bunker?0:Math.max(0,Math.min(1,(hiPen-pt.def)/Math.max(1e-6,hiPen-loPen)));
  pkTotal+=pt.prob*pt.pk;
 }
 const pk=Math.round(pkTotal*100),killPct=Math.round(hit/100*pkTotal*100);
 return{d,df,tf,totalTS,area,V,base,skill,am,hit,nomPen,loPen:Math.round(loPen),hiPen:Math.round(hiPen),pk,killPct,ev:hit/100*pkTotal,parts,inBunker:terKey==='bunker'||terKey==='hq',o:Math.round(o)};
}
const targetsOf=u=>alive(1-u.side).filter(t=>teamSees(u.side,t.at)).map(t=>({t,s:shot(u,t)})).filter(x=>x.s&&x.s.hit>0);
const bestTarget=u=>targetsOf(u).reduce((a,x)=>{const v=x.s.ev+x.s.hit/2000;return!a||v>a.v?{...x,v}:a},null);

