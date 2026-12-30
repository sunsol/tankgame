/* 战役第一关的操作教学：只在成功下达命令时显示一条对应提示。 */
let guideTimer=null;
const guideSeen=new Set();
const guideForFirstBattle=()=>!!(guideEnabled&&CAMPAIGN&&CAMPAIGN.battle&&Number(CAMPAIGN.battle.stage)===1);
function showGuideOnce(key,text){
 if(!guideForFirstBattle()||guideSeen.has(key))return false;
 guideSeen.add(key);showGuideTip(text);return true;
}
function hideGuideTip(){
 if(guideTimer!==null){clearTimeout(guideTimer);guideTimer=null}
 const el=$('guideBubble');if(el)el.hidden=true;
}
function showGuideTip(text){
 if(!guideForFirstBattle()||!text)return;
 const el=$('guideBubble');if(!el)return;
 if(guideTimer!==null)clearTimeout(guideTimer);
 el.textContent=text;el.hidden=false;
 el.classList.remove('show');void el.offsetWidth;el.classList.add('show');
 guideTimer=setTimeout(()=>{el.hidden=true;el.classList.remove('show');guideTimer=null},6500);
}
function guideModeTip(mode,multi=false){
 const tips={
  fast:'快速移动适合抢占位置，但快速行进的坦克本回合不能射击。',
  normal:'普通移动兼顾行进距离和射击；移动后仍可开火，但命中率会受到影响。',
  slow:'慢速移动距离较短，但比普通移动更容易保持射击精度。',
  rev:'倒车可以在不转动车头的情况下后撤，但射击精度会下降。',
  stop:'停车不会降低射击命中率；需要稳定火力时，可以先让坦克停止移动。',
  turn:'尽量让坦克正面朝向敌人；侧甲和后甲更容易被击穿。固定炮坦克还要提前转动车头对准目标。'
 };
 return multi&&mode==='normal'?'多辆坦克一起行动时，可选择“阵型”保持相对位置，或选择“集中”向同一片区域靠拢。':tips[mode]||'';
}
function guideRouteTip({via=false,multi=false,gather=false}={}){
 if(gather)return'“集中”会让多辆坦克向目标附近靠拢；尽量选择空间宽阔、便于展开的位置。';
 if(multi)return'给多辆坦克指定同一目的地时，它们会尽量保持队形；狭窄通道可能造成互相阻挡。';
 return via?'途经点可以引导坦克绕开障碍或从侧面接近；按 W 开启后，依次点击地图添加中途点。':'点击地图空地即可指定目的地；坦克会自动寻找可通行路线，遇到狭窄通道时要留意车辆互相阻挡。';
}
function guideShotTargetTip(shooters,target){
 const results=shooters.map(a=>shot(a,target)).filter(Boolean);
 if(results.some(s=>s.inBunker))return'掩体内的敌坦克受到额外保护，命中后也可能被掩体挡下；不要轻易把全部火力耗在这类目标上。';
 if(results.some(s=>s.d>=4))return'远距离射击时穿深会下降；尽量绕到敌坦克侧翼或后方开火，正面远射容易打不穿。';
 if(results.some(s=>s.o>=45))return'从敌坦克侧面或后方射击更容易击穿；正面装甲较强时，优先寻找侧翼射击角度。';
 return shooters.length>1?'按住 Shift 选中多辆我方坦克后，点同一红圈敌车，可给所有能够射击的车辆分配目标。':'先选中我方坦克，再点红圈内的敌车分配目标；悬停可查看命中率，点击“开始开火”后才会真正射击。';
}
$('guideBubble').addEventListener('click',hideGuideTip);
