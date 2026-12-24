let freeMode=false,annotating=false
const freePages=new Set(),markedPages=new Set(),records=new Map(),views=new Map()
const inkKey=()=>freeMode?'black'+page:annotating?'note'+page:page
function resetPage(){
 if(viewLocked())return
 for(const id of [page,'black'+page,'note'+page]){layers.delete('highlight:'+id);layers.delete(id);window.zxSave();frames.delete(id)}
 freePages.delete(page);markedPages.delete(page);views.delete(page)
 k=0;records.delete(page);go(n,false,true)
}
function saveFigure(){
 if(!page||!hasLab||freeMode||!plot.clientWidth)return
 views.set(page,{x,y,u,ang,yaw,pitch,mode,labels,zoomLab,panX,panY,touched,elapsed,k})
}
function restoreView(){
 const v=views.get(page)
 if(!v||!hasLab)return
 ;({x,y,u,ang,yaw,pitch,mode,labels,zoomLab,panX,panY,touched,elapsed}=v)
 if(window.slider)slider.value=u
 draw()
}
function modeBoard(v,leaving=false){
 const black=v===true,mark=v==='note'
 if(black===freeMode&&mark===annotating)return
 finishInk()
 if(!leaving){saveFigure();if(hasMarks(inkKey())||annotating)storeFrame()}
 freeMode=black;annotating=mark
 if(!leaving){
  if(black)freePages.add(page);else freePages.delete(page)
  if(mark)markedPages.add(page);else markedPages.delete(page)
 }
 main.classList.toggle('free',black||mark&&!hasLab)
 main.classList.toggle('annotation',mark)
 slate.hidden=!(black||mark&&!hasLab);ink.hidden=hasLab&&!mark
 for(const [b,on] of [[guide,!black&&!mark],[freeBtn,black],[annotate,mark]]){
  b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)
 }
 toggleInk(mark&&!leaving);zx.restore()
 if(leaving)return
 if(v){
  note.textContent=mark&&hasLab?'直接批注 · 结束手写后拖图':'点画笔可跨栏书写'
  prev.textContent='← 上一页';next.textContent='下一页 →';prev.disabled=!n;next.disabled=n===44
  if(mark&&hasLab){touched=true;prev.disabled=!k;next.disabled=k===steps.length;prev.textContent='← 上一图';next.textContent='下一图 →'}
 }else{
  note.textContent=note.dataset.was
  prev.textContent='← 上一步';prev.disabled=!n&&!k;next.disabled=n===44&&k===steps.length
  next.textContent=k===steps.length?(n===44?'本讲结束':'下一页 →'):'下一步 →'
 }
 repaint();fit()
}
guide.classList.add('on');guide.setAttribute('aria-pressed','true')
function anglePick(a){ang=a;setU(u)}
function axisRow(p,obt=false){
 const rev=p===25,dual=p===24
 const labels=rev?['2','4√3']:dual?['1','√2']:['√3','2']
 const sites=obt?[166,350,438]:[86,162,256,350,438],counts=obt?'001':rev?'11210':'01211'
 const y0=rev?59:37
 let body='<path d="M18 '+y0+'H508m-9 -7 9 7 -9 7" fill="none" stroke="currentColor" stroke-width="2"/>'
 const txt=(x,y,str,c='currentColor')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'">'+str+'</text>'
 body+=txt(18,y0-13,0)+txt(523,y0-7,dual?'b':'x')+'<circle cx="18" cy="'+y0+'" r="5" fill="#101b29" stroke="currentColor"/>'
 sites.forEach((x,i)=>{
 const col=['#a6bace','#75f4c8','#fb7185'][counts[i]]
 if(i%2){
 body+='<circle cx="'+x+'" cy="'+y0+'" r="6" fill="'+(obt?'#101b29':col)+'" stroke="'+col+'" stroke-width="2"/>'
 body+=txt(x,y0-13,rev&&x===350?'3':labels[x===350?1:0])
 if(rev&&x===350)body+=txt(x,21,labels[1])+'<path d="M325 26H375" stroke="currentColor" stroke-width="2"/>'
 }else body+='<path d="M'+(i?sites[i-1]+10:27)+' '+y0+'H'+(i===sites.length-1?494:sites[i+1]-10)+'" stroke="'+col+'" stroke-width="5"/>'
 body+=txt(x,y0+31,counts[i]+'解',col)
 })
 return '<button class="axis" '+(dual?'onclick="anglePick('+(obt?120:45)+')"':'tabindex="-1"')+' data-obt="'+obt+'"><strong>'+(dual?obt?'B · 120°':'A · 45°':rev?'邻边 x':'对边 x')+'</strong><svg viewBox="0 0 540 '+(y0+38)+'" text-anchor="middle" font-size="22">'+body+'<line y1="'+(y0-10)+'" y2="'+(y0+10)+'" stroke="#ffca68" stroke-width="3" vector-effect="non-scaling-stroke"/></svg></button>'
}
function drawAxes(){
 if(![23,24,25,26,27].includes(page)||k!==steps.length)return
 const dual=page===24,rev=page===25,obt=ang>=90
 const lo=dual?1:rev?2:2*sin(ang*PI/180),hi=dual?r2:rev?4/r3:2
 let key=[page,dual?'both':ang].join('-')
 if(rulers.firstElementChild?.dataset.key!==key){
 rulers.innerHTML=dual?axisRow(page)+axisRow(page,true):axisRow(page,obt)
 rulers.firstElementChild.dataset.key=key
 }
 for(const row of rulers.children){
 const active=(row.dataset.obt==='true')===obt
 row.setAttribute('aria-pressed',active)
 const l=row.querySelector('line');l.style.display=active?'':'none'
 if(!active)continue
 const px=u>=hi?350+147*(u-hi)/(3.2-hi):obt?18+332*u/hi:u<=lo?18+144*u/lo:162+188*(u-lo)/(hi-lo)
 l.setAttribute('x1',px);l.setAttribute('x2',px)
 }
 if(dual)for(const el of tools.querySelectorAll('button'))if(el.textContent.includes('°'))el.setAttribute('aria-pressed',el.textContent.includes(ang+'°'))
}
function remember(){
 if(!page)return;finishInk()
 saveFigure()
 if(k||annotating||freeMode||hasMarks(page)||!records.has(page))records.set(page,{progress:k,steps:k&&!freeMode&&!annotating})
 if(k||annotating||freeMode||hasMarks(page)||pdfBox.open)storeFrame()
}
function hasMarks(key){
 if(layers.has('highlight:'+key))return true
 let h=layers.get(key)||[]
 return h.slice(h.map(s=>!!s.clear).lastIndexOf(true)+1).some(s=>!s.erase)
}
function usedPages(){
 return order.filter(id=>hasMarks(id)||hasMarks('black'+id)||hasMarks('note'+id)||markedPages.has(id)||(withSteps.checked&&records.get(id)?.steps))
}
function openExport(){
 finishInk();pdfStatus.textContent="";pdfLink.hidden=true;remember()
 function update(){
 let num=usedPages().length
 scopeInfo.textContent='本次有板书 '+num+' 页　·　当前第 '+(n+1)+' 页'
 const all=pdfBox.querySelector('[value=used]')
 all.disabled=!num
 if(!num)pdfBox.querySelector('[value=single]').checked=true
 }
 withSteps.onchange=update;update()
 pdfBox.showModal()
}
