/* 本文件由原 game.html 按编号分区机械拆出，加载顺序见 battle.html；共享全局作用域，勿单独改名变量。 */
/**
 * ================ 3. 道路连线辅助 ================
 */
const isRoad=t=>t==='road'||t==='bridge';
function linkArr(links,a,b){if(!links.some(([x,y])=>x===a&&y===b||x===b&&y===a))links.push([a,b])}
function link(a,b){linkArr(map.links,a,b)}
function rebuildLinks(cells,w,h){
 const links=[],at=(c,r)=>c>=0&&r>=0&&c<w&&r<h?r*w+c:-1,rd=(c,r)=>{const i=at(c,r);return i>=0&&isRoad(cells[i])};
 for(let r=0;r<h;r++)for(let c=0;c<w;c++){
  if(!rd(c,r))continue;const i=r*w+c;
  if(rd(c+1,r))links.push([i,at(c+1,r)]);
  if(rd(c,r+1))links.push([i,at(c,r+1)]);
  if(rd(c+1,r+1)&&!rd(c+1,r)&&!rd(c,r+1))links.push([i,at(c+1,r+1)]);
  if(rd(c-1,r+1)&&!rd(c-1,r)&&!rd(c,r+1))links.push([i,at(c-1,r+1)]);
 }
 return links;
}

