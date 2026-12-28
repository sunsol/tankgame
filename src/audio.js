/* 本文件由原 game.html 按编号分区机械拆出，加载顺序见 battle.html；共享全局作用域，勿单独改名变量。 */
/* 简易 Web Audio 合成开火音效（sfx: 0轻炮, 1中炮, 2重炮） */
let actx=null;
function playSfx(lv=1){
 try{
  if(!actx)actx=new(window.AudioContext||window.webkitAudioContext)();
  if(actx.state==='suspended')actx.resume();
  const dur=[.18,.28,.42][lv]||.28,t0=actx.currentTime;
  const buf=actx.createBuffer(1,Math.floor(actx.sampleRate*dur),actx.sampleRate),data=buf.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.exp(-i/(data.length*(.22+lv*.08)));
  const src=actx.createBufferSource();src.buffer=buf;
  const flt=actx.createBiquadFilter();flt.type='lowpass';flt.frequency.setValueAtTime([1100,720,420][lv]||720,t0);flt.frequency.exponentialRampToValueAtTime(90,t0+dur);
  const gn=actx.createGain();gn.gain.setValueAtTime(.22+lv*.08,t0);gn.gain.exponentialRampToValueAtTime(.001,t0+dur);
  src.connect(flt);flt.connect(gn);gn.connect(actx.destination);src.start(t0);
 }catch(e){}
}

