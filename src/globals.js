/* 本文件由原 game.html 按编号分区机械拆出，加载顺序见 battle.html；共享全局作用域，勿单独改名变量。 */
/**
 * ================ 0. 全局与画布 ================
 */
const $=id=>document.getElementById(id),cv=$('cv'),g=cv.getContext('2d'),mini=$('mini'),mg=mini.getContext('2d');
const DIRS=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
const FACE_ARROW=['→','↘','↓','↙','←','↖','↑','↗'];
let COLS=64,ROWS=64,CELLS=4096,NB=[],POS=[],WW=64,WH=64;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const DEFAULT_ENEMY_TANK='丘吉尔III';


/* 全局状态变量（原第 1 区末尾） */
let hqIdx=-1; // 总部格索引，start() 时设置，<0 表示本图无总部
let gone=[];
let battleShots=[0,0,0,0,0,0]; // 本场 [我方射击,命中,击毁, 敌方射击,命中,击毁], 战役统计用
let eventLog=[]; // 本场战斗事件记录 {turn,html}
let retreating=false,retreatTurn=0; // 防守关敌军残部撤退状态
let map,units,turn=1,phase='plan',mission=0,sel=new Set(),mode='normal',groupStyle='form',busy=false,over=null,msg='',gen=0,boxMode=false,wpMode=false,hover=null,pending=null,shooter=null,lastSide=1,vis=new Set(),fx=[],known=[null,null],shakeT0=0,shakeAmp=0,flashT0=0;
let cam={x:0,y:0,z:24},W=300,H=400,drag=null,pointers=new Map(),pinch=null;
let EDITOR=null; // 地图编辑器挂接点, 只有 editor.html 会设置
let fileTarget='game',reachCache={key:'',cells:[]},rangeCache={key:'',vis:[],fire:[]};
let blockWarnings=[],blockedUnits=new Map();
let firePlan=new Map(),fireRunning=false; // 开火规划: shooter->target 映射; fireRunning=统一执行中
let fireGray=new Set(); // 开火阶段无可射目标的坦克集合(每帧在 frame() 中刷新, tank() 据此染灰)
/* 选项: 我方射击特写动画开关(保存在本浏览器) */
let shotAnim=true;try{shotAnim=localStorage.getItem('tank-opt-shotanim')!=='0'}catch(e){}
/* 教学指引开关(保存在本浏览器); 仅战役第一关显示 */
let guideEnabled=true;try{guideEnabled=localStorage.getItem('tank-opt-guide-off')!=='1'}catch(e){}
const shotAnimOn=()=>shotAnim;
