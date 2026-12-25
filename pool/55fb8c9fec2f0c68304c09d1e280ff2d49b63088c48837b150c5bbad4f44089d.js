let freeMode=false,annotating=false
const freePages=new Set(),markedPages=new Set(),records=new Map(),views=new Map()
const inkKey=()=>freeMode?'black'+page:annotating?'note'+page:page
function resetPage(){
 if(viewLocked())return
 // Reset the model only.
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
 toggleInk((mark||black)&&!leaving);zx.restore()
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
function anglePick(a){
 const b=u
 atlas.persist()
 ang=a
 atlas.sync(false)
 setU(b)
}
function drawAxes(){
 if(page<23||page>27)return
 const dual=page===24,moving=page===25
 const visible=k===steps.length||moving&&k>=2
 const key=[page,ang,u,visible].join('/')
 if(rulers.dataset.key===key&&rulers.children.length)return
 rulers.dataset.key=key
 const row=a=>{
  const pressed=a===ang
  const title=dual?(a===45?'A · 45°':'B · 120°'):moving?'b = 2':page===26?'b = x':'对边 b'
  return '<button class="axis" '+(dual?'onclick="anglePick('+a+')"':'tabindex="-1"')+' aria-pressed="'+pressed+'"><strong>'+title+'</strong>'+
    SSA.axis(a,dual?r2:moving?u:2,moving?2:u,3.2,moving,pressed)+'</button>'
 }
 rulers.innerHTML=visible?(dual?row(45)+row(120):row(ang)):''
 if(dual)for(const el of tools.querySelectorAll('button'))if(el.textContent.includes('°'))el.setAttribute('aria-pressed',el.textContent.includes(ang+'°'))
}
function remember(){
 if(!page)return;finishInk();atlas.persist();atlas.snapshot()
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
