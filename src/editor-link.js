/* 游戏菜单里的地图编辑器入口。删掉编辑器时本文件一起删。 */
{const row=document.createElement('div');row.className='row';const b=document.createElement('button');b.id='editor';b.textContent='地图编辑器';
 b.onclick=()=>{location.href='editor.html'};row.appendChild(b);$('mission').parentElement.after(row)}
