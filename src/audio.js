/* 战场声效: 使用 sfx.js 的合成器(与射击特写窗同一套) */
let actx=null,bfx=null;
function battleSfx(){
 try{
  if(!bfx){actx=new(window.AudioContext||window.webkitAudioContext)();bfx=synth(actx)}
  if(actx.state==='suspended')actx.resume();
  return bfx;
 }catch(e){return null}
}
function playSfx(lv=1){battleSfx()?.gun(lv)}
function playImpact(kind){battleSfx()?.[kind]()}
function startEngine(){return battleSfx()?.engine()||(()=>{})}
