/* 合成音效: 战场页与射击特写窗(tank_shot.html)共用, 保证两边音量一致 */
function synth(ac){
 const out=ac.createDynamicsCompressor();out.connect(ac.destination);
 const buf=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const env=(t,dur,vol,att=.004)=>{const v=ac.createGain();v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(vol,t+att);v.gain.exponentialRampToValueAtTime(.0001,t+dur);v.connect(out);return v};
 const noise=(t,dur,type,f0,f1,vol,att,q=.8)=>{const n=ac.createBufferSource(),f=ac.createBiquadFilter();n.buffer=buf;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);n.connect(f);f.connect(env(t,dur,vol,att));n.start(t,Math.random()*.5);n.stop(t+dur)};
 const tone=(t,dur,type,f0,f1,vol,att)=>{const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);o.connect(env(t,dur,vol,att));o.start(t);o.stop(t+dur);return o};
 return{
  gun(k){const t=ac.currentTime;
   if(k===0){noise(t,.13,'highpass',2500,900,.9);tone(t,.16,'square',260,70,.35);noise(t+.02,.3,'lowpass',1800,200,.25)}
   else if(k===1){noise(t,.08,'highpass',1800,800,.8);noise(t,.6,'lowpass',3200,220,1);tone(t,.42,'sine',150,38,1)}
   else{noise(t,.07,'highpass',1200,600,.8);noise(t,1.6,'lowpass',1600,60,1.2);tone(t,1.1,'sine',95,24,1.3);tone(t,.3,'triangle',190,45,.6);noise(t+.28,1.1,'lowpass',500,60,.45,.05)}},
  miss(){const t=ac.currentTime;noise(t,.45,'bandpass',3200,450,.7,.12,7);tone(t,.4,'sine',1500,420,.12,.1);noise(t+.55,.7,'lowpass',420,60,.55,.02)},
  bounce(){const t=ac.currentTime;noise(t,.06,'highpass',3000,2000,.9);
   [[523,.9,.35],[1187,.7,.28],[1873,.5,.2],[2790,.35,.14]].forEach(([f,len,v])=>tone(t,len,'triangle',f,f*.985,v));
   const o=tone(t+.06,.75,'sine',2900,650,.3,.03),l=ac.createOscillator(),a=ac.createGain();l.frequency.value=28;a.gain.value=90;l.connect(a);a.connect(o.frequency);l.start(t);l.stop(t+.82)},
  kill(){const t=ac.currentTime;noise(t,.1,'highpass',2000,800,1);noise(t,2.4,'lowpass',4500,55,1.4);tone(t,1.3,'sine',85,20,1.4);
   [.22,.48,.85].forEach(x=>{noise(t+x,.5,'lowpass',1500,90,.8);tone(t+x,.3,'sine',110,35,.6)});
   for(let i=0;i<26;i++)noise(t+.4+Math.random()*1.8,.03+Math.random()*.05,'bandpass',900+Math.random()*3000,600,.12+Math.random()*.2)},
  engine(){ // 坦克行驶: 低沉发动机 + 履带哗啦声, 返回停止函数
   const t=ac.currentTime,v=ac.createGain(),nodes=[];v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(1,t+.18);v.connect(out);
   const gain=(val,to)=>{const x=ac.createGain();x.gain.value=val;x.connect(to);return x};
   const lfo=(hz,depth,param)=>{const o=ac.createOscillator();o.type='square';o.frequency.value=hz;o.connect(gain(depth,param));nodes.push(o)};
   const osc=(type,hz,type2,cut,vol,am,depth)=>{const o=ac.createOscillator(),f=ac.createBiquadFilter(),x=gain(vol,v);o.type=type;o.frequency.value=hz;f.type=type2;f.frequency.value=cut;o.connect(f);f.connect(x);nodes.push(o);lfo(am,depth,x.gain)};
   const hiss=(type,hz,q,vol,am,depth)=>{const n=ac.createBufferSource(),f=ac.createBiquadFilter(),x=gain(vol,v);n.buffer=buf;n.loop=true;f.type=type;f.frequency.value=hz;f.Q.value=q;n.connect(f);f.connect(x);nodes.push(n);lfo(am,depth,x.gain)};
   osc('sawtooth',48,'lowpass',220,.3,13,.09);osc('sawtooth',73,'lowpass',300,.14,13,.05);
   hiss('lowpass',160,.7,.5,7,.15);hiss('bandpass',1900,4,.12,9,.11);
   for(const n of nodes)n.start(t);
   return()=>{const e=ac.currentTime;v.gain.cancelScheduledValues(e);v.gain.setValueAtTime(Math.max(.0001,v.gain.value),e);v.gain.exponentialRampToValueAtTime(.0001,e+.25);for(const n of nodes)n.stop(e+.3)}}
 }}
