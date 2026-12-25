// Path2D cannot be stored directly by IndexedDB.
window.zxPath=class{
 constructor(d){this.d=d;this.ops=[]}
 moveTo(...args){this.ops.push(['moveTo',args])}
 lineTo(...args){this.ops.push(['lineTo',args])}
 rect(...args){this.ops.push(['rect',args])}
 arc(...args){this.ops.push(['arc',args])}
 static build({d,ops}){const p=d?new Path2D(d):new Path2D();for(const [fn,args] of ops)p[fn](...args);return p}
}
// One history per question and mode. Each stroke owns clipped regions.
window.zxAtlas=function({main,overlay,finishInk,repaint,describe,readView,applyView,paint}){
 const data=window.zxInk,$=s=>document.querySelector(s),prefix='atlas2/',views='views2/'
 let active,busy=false,seq=Date.now(),undoClear,live,timer,exporting=false
 const key=()=>active?active.base+'|'+active.branch:''
 const list=(id=active?.base)=>data.get(id)||[]
 const visible=(v,a=active)=>v.part==='left'||v.branch===a.branch
 const has=a=>list(a.base).some(v=>visible(v,a)&&!v.erase)
 function bounds(){
  const r=overlay.getBoundingClientRect(),b=$('#stagewrap,#lab:not([hidden]),#stage')||main.querySelectorAll('section')[1]
  const x=(b?.getBoundingClientRect().left-r.left)/r.width
  const block=$('.steps-card,#board')
  const notes=block?.getBoundingClientRect()
  const split=x>.08&&x<.99?x:.5
  const cut=notes?.height&&notes.left<r.left+r.width*split?Math.max(0,Math.min(1,(notes.top-r.top)/r.height)):1
  return {split,cut}
 }
 function regions(a){
  if(a.mode==='black')return [['board',0,0,1,1]]
  return [['left',0,0,a.split,a.cut],['notes',0,a.cut,a.split,1],['right',a.split,0,1,1]]
 }
 function commit(s){
  if(!active||!s?.p.length)return
  const {el,...body}=s,id=++seq,items=list()
  // A diagonal may cross two regions without ever touching the third one.
  const points=s.p.map(([x,y])=>[x/s.w,y/s.h])
  const crosses=(x,y,X,Y)=>points.some(([a,b],i)=>{
   const [c,d]=points[i-1]||[a,b]
   let lo=0,hi=1
   for(const [start,delta,min,max] of [[a,c-a,x,X],[b,d-b,y,Y]]){
    if(!delta){if(start<min||start>max)return false;continue}
    const t=(min-start)/delta,u=(max-start)/delta
    lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u))
   }
   return lo<=hi
  })
  for(const [part,x,y,X,Y] of regions({...active,...bounds()})){
   if(!crosses(x,y,X,Y))continue
   items.push({...body,id,part,clip:[x,y,X-x,Y-y],branch:active.branch})
  }
  data.set(active.base,items);undoClear=null;save()
  if(!cache.has(key()))snapshot()
 }
 function render(){
  if(!active)return
  for(const s of list())if(visible(s)&&s.p)paint(s)
 }
 function persist(){
  if(!active||busy)return
  data.set(views+key(),{...active,...bounds(),view:readView()})
  window.zxSave()
 }
 function save(){persist();repaint();schedule()}
 function schedule(){clearTimeout(timer);timer=setTimeout(()=>{persist();snapshot()},300)}
 function sync(restore=true){
  if(busy)return
  const a=describe()
  if(!a)return
  a.base=prefix+a.page+'/'+a.mode
  if(a.mode==='black')a.branch='黑板'
  if(active?.base===a.base&&active.branch===a.branch){Object.assign(active,a);return}
  busy=true
  try{
   finishInk();active={...a,...bounds()}
   const old=data.get(views+key())
   if(restore&&old&&a.mode!=='black')applyView(old.view)
   window.zxExperiment?.mount(active,old?.view?.lab)
   window.zxRestore?.();repaint()
  }finally{busy=false}
 }
 function marks(){return list().filter(v=>visible(v)&&v.text!==undefined)}
 function setMarks(items){
  const kept=list().filter(v=>!visible(v)||v.text===undefined)
  for(const item of items)if(!item.part)Object.assign(item,{id:++seq,part:item.fixed?'left':'notes',branch:active.branch})
  data.set(active.base,kept.concat(items));undoClear=null;save()
  queueMicrotask(()=>snapshot())
 }
 function undo(){
  finishInk()
  if(undoClear?.key===key()){
   for(const [k,v] of undoClear.entries)data.set(k,v)
   undoClear=null
  }else{
   const last=list().filter(visibleItem=>visible(visibleItem)).sort((a,b)=>b.id-a.id)[0]
   if(!last)return
   data.set(active.base,list().filter(v=>!visible(v)||(last.group?v.group!==last.group:v.id!==last.id)))
  }
  window.zxRestore();save()
 }
 function clear(all){
  finishInk()
  if(!confirm(all?'清除本题所有模式和选项的批注？':'清除当前图批注？其他选项及共享题干保留。'))return
  if(all&&!confirm('再次确认清除整题？可立即撤销。'))return
  const entries=all?[...data].filter(([k])=>String(k).startsWith(prefix+active.page+'/')):[[active.base,list()]]
  undoClear={key:key(),entries}
  for(const [k,v] of entries)data.set(k,all?[]:v.filter(i=>!visible(i)||i.part==='left'))
  window.zxRestore();save()
 }
 function legacy(){
  const old=data.get(active.legacy)
  if(!old&&!data.has('highlight:'+active.legacy))return alert('本页当前模式没有旧批注')
  if(!confirm('将旧版整屏批注复制到当前图？原件保留。'))return
  const v=list(),id=++seq
  for(const s of (old||[]).slice((old||[]).findLastIndex(s=>s.clear)+1))v.push({...s,id,part:'legacy',branch:active.branch})
  for(const s of data.get('highlight:'+active.legacy)||[])v.push({...s,id,part:'notes',branch:active.branch})
  data.set(active.base,v);window.zxRestore();save()
 }
 function bind(){
  if(!$('#prints')){
   const target=document.createElement('div')
   target.id='prints';document.body.append(target)
  }
  $('#wipe').textContent='清当前图';$('#wipe').onclick=()=>clear(false)
  for(const [title,fn] of [['清整题',()=>clear(true)],['找回旧墨',legacy]]){
   const b=document.createElement('button');b.textContent=title;b.onclick=fn;$('#zxTray').append(b)
  }
  $('#undoInk').onclick=undo
  $('#exportBtn').onclick=openPDF
  sync()
 }
 if(document.readyState==='complete')setTimeout(bind,0)
 else addEventListener('load',()=>setTimeout(bind,0))
 for(const ev of ['click','keydown','input'])document.addEventListener(ev,e=>{
  if(e.target.closest?.('.atlasPDF,#exportBtn,.zxTheme'))return
  persist()
  if(ev!=='input'&&hasVisible()&&!e.target.closest?.('#pens,#overlay,#paper,#slate,#gl,#plot,.zxDemo canvas'))snapshot()
  setTimeout(()=>{sync();schedule()},0)
 },true)
 function hasVisible(){return !!active&&has(active)}
 document.addEventListener('pointerup',e=>{if(!e.target.closest?.('.atlasPDF,#pens,#exportBtn'))schedule()},true)
 addEventListener('pagehide',()=>{finishInk();persist();window.zxFlush()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){finishInk();persist();window.zxFlush()}})
 zxTheme.listen(()=>{repaint()})
 const cache=new Map()
 const db=new Promise(resolve=>{
  let req
  try{req=indexedDB.open(window.zxPrefix+'frames',1)}catch{return resolve(null)}
  req.onupgradeneeded=()=>req.result.createObjectStore('shots')
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>resolve(null)
 })
 async function snapshot(force=false){
  if(exporting&&!force)return
  if(!live||!active||!force&&!has(active))return
  const id=key()
  let frame
  zxMedia.recording=true
  try{frame=live.capture()}finally{zxMedia.recording=false}
  if(!frame?.ops)return
  const canvas=window.zxExperiment?.image()
  if(canvas){
   const r=canvas.getBoundingClientRect(),s=Math.min(r.width/640,r.height/460)
   const panel=canvas.parentElement.getBoundingClientRect()
   frame.ops.push([false,'box',[panel.x,panel.y,panel.width,panel.height,'#0c1928',0]])
   frame.ops.push([false,'image',[canvas.zxImages(),r.x+(r.width-640*s)/2,r.y+(r.height-460*s)/2,640*s,460*s]])
  }
  const title=active.tri?'第 '+active.number+' 题':($('#ltitle,#sheet h2')?.innerText||'').trim().slice(0,25)
  frame.panels=frame.ops.find(o=>o[1]==='handwriting')?.[2][6]||[]
  frame.ops=frame.ops.filter(o=>o[1]!=="handwriting")
  const item={theme:zxTheme.id,...active,...bounds(),frame,title}
  cache.set(id,item)
  data.set('latest/'+active.base,active.branch);window.zxSave()
  if(has(active)){
   const store=await db
   if(store){
    const tx=store.transaction('shots','readwrite')
    const shots=tx.objectStore('shots')
    const prior=shots.get(id)
    prior.onsuccess=()=>{
     if(prior.result&&!prior.result.theme)shots.put(prior.result,'legacy-original/'+id)
     shots.put(item,id)
    }
    tx.onabort=()=>parent.postMessage({type:'storage',id:location.pathname.split('/lesson/')[1].split('/')[0]},location.origin)
    tx.oncomplete=()=>{if(cache.size>12&&cache.get(id)===item)cache.delete(id)}
   }
  }
  return item
 }
 async function get(id){
  if(cache.has(id))return cache.get(id)
  const store=await db
  if(store)return new Promise(resolve=>{
   const r=store.transaction('shots').objectStore('shots').get(id)
   r.onsuccess=()=>resolve(r.result);r.onerror=()=>resolve()
  })
 }
 function pages(scope){
  if(scope==='one')return [active]
  const result=[]
  for(const [k,items] of data){
   if(!String(k).startsWith(prefix)||scope==='question'&&!k.startsWith(prefix+active.page+'/'))continue
   const branches=new Set(items.filter(i=>!i.erase&&i.part!=='left').map(i=>i.branch))
   if(!branches.size&&items.some(i=>!i.erase))branches.add(k===active.base?active.branch:data.get('latest/'+k)||items.find(i=>!i.erase).branch)
   for(const branch of branches){
    const v=data.get(views+k+'|'+branch)
    result.push(v||{base:k,branch,number:k.split("/")[1]})
   }
  }
  return result.sort((a,b)=>a.number-b.number)
 }
 async function sheet(a,include=true){
  const shot=await get(a.base+'|'+a.branch)
  if(!shot)throw Error('请重新打开第'+a.number+'页 '+a.branch)
  async function compose(item){
   const frame=zxMedia.frame(item.frame,item.theme||'dark')
   // A restored branch can reference fonts absent from the currently mounted page.
   const fonts=new Map()
   for(const [,op,args] of frame.ops){
    if(op!=='text')continue
    const [text,font]=args
    if(/KaTeX_/i.test(font))fonts.set(font,(fonts.get(font)||'')+text)
   }
   await Promise.all([...fonts].map(([font,text])=>document.fonts.load(font,text)))
   const ink=document.createElement('canvas')
   ink.width=Math.round(frame.W*2);ink.height=Math.round(frame.H*2)
   for(const v of list(a.base))if(v.p&&visible(v,a))paint(v,ink.getContext('2d'))
   const panels=frame.panels||item.frame.ops.find(o=>o[1]==='handwriting')?.[2][6]||[]
   frame.ops.push([false,'handwriting',[ink.toDataURL(),frame.left,frame.top,frame.W,frame.H,false,panels]])
   return live.composite(frame,include)
  }
  const base=await compose(shot)
  const c=document.createElement('canvas'),g=c.getContext('2d'),w=c.width=base.w,h=base.h
  c.height=h+64;g.fillStyle=zxTheme.light?'#fff':'#080f19';g.fillRect(0,0,w,h+64)
  const image=async b=>{const img=new Image();img.src=URL.createObjectURL(b);await img.decode();URL.revokeObjectURL(img.src);return img}
  g.drawImage(await image(base.blob),0,64)
  const latest=data.get('latest/'+a.base)
  if(latest&&latest!==a.branch&&a.mode!=='black'){
   const left=await get(a.base+'|'+latest)
   if(left){
    const pic=await compose(left)
    g.drawImage(await image(pic.blob),0,0,pic.w*left.split,pic.h*left.cut,0,64,w*shot.split,h*shot.cut)
   }
  }
  g.fillStyle=zxTheme.p.gold;g.font='bold 32px sans-serif'
  g.fillText('第 '+a.number+' 页   ·   '+a.branch+'   '+({guide:'讲解',note:'批注',black:'自由黑板'}[a.mode]||'')+'   '+(shot.title||''),28,44,w-56)
  return {w,h:c.height,blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.94))}
 }
 async function openPDF(){
  if(exporting)return
  finishInk();sync();persist();clearTimeout(timer);exporting=true
  try{
   main.getBoundingClientRect()
   await document.fonts.ready
   await Promise.all([...main.querySelectorAll('img')].filter(img=>img.clientWidth).map(img=>img.decode()))
   if(!await snapshot(true))throw Error('未取得当前图')
  }catch(e){exporting=false;console.error(e);alert('图片未就绪，请重试');return}
  const dlg=document.createElement('dialog');dlg.className='atlasPDF'
  dlg.innerHTML='<h3>导出'+zxTheme.p.name+' PDF</h3><select>'+['当前图','本题全部已批注图','本课全部标注页'].map((s,i)=>{
   const v=['one','question','course'][i],n=pages(v).length
   return '<option value="'+v+'" '+(!n?'disabled':'')+'>'+s+' · '+n+' 页</option>'
  }).join('')+'</select><p></p><button>取消</button> <button>生成 PDF</button> <a hidden>下载</a>'
  document.body.append(dlg);dlg.showModal()
  dlg.onclose=()=>{exporting=false;if(link.href)URL.revokeObjectURL(link.href);dlg.remove()}
  const [cancel,ok]=dlg.querySelectorAll('button'),link=dlg.querySelector('a'),status=dlg.querySelector('p')
  cancel.onclick=()=>dlg.close()
  const theme=zxTheme.id,scope=dlg.querySelector('select')
  function checkTheme(){
   if(theme!==zxTheme.id)throw Error('主题已更改，请重新打开导出窗口')
  }
  async function validate(){
   checkTheme()
   const all=pages(scope.value)
   for(const a of all){
    const latest=data.get('latest/'+a.base)
    for(const branch of new Set([a.branch,latest||a.branch])){
     const shot=await get(a.base+'|'+branch)
     if(!shot)throw Error('缺少快照，请重开第'+a.number+'页 '+branch)
     if(!shot.theme&&zxTheme.light&&shot.frame.ops.some(([,k,v])=>k==='image'&&typeof v[0]==='string'&&v[0].startsWith('data:image/png')&&!v[5]))
      throw Error('第'+a.number+'页 '+branch+' 有旧版位图，原件保留。请用深海夜蓝导出或重新打开该图后再导出。')
    }
   }
   return all
  }
  scope.onchange=()=>{status.textContent='';validate().catch(e=>status.textContent=e.message)}
  scope.onchange()
  const steps=document.createElement('input');steps.type='checkbox';steps.checked=true
  if(!active.tri){
   const label=document.createElement('label');label.style.display='block';label.style.marginTop='12px'
   label.append(steps,' 包含已展开的讲解');status.before(label)
  }
  if($('#prints')){
   const print=document.createElement('button');print.textContent='备用打印'
   dlg.append(print)
   print.onclick=async()=>{
    print.disabled=true
    try{
     const target=$('#prints')
     for(const img of target.querySelectorAll('img'))URL.revokeObjectURL(img.src)
     target.replaceChildren()
     for(const a of await validate()){
      const pic=new Image();pic.src=URL.createObjectURL((await sheet(a,steps.checked)).blob);target.append(pic);await pic.decode()
     }
     checkTheme();dlg.close();window.print()
    }catch(e){status.textContent=e.message}finally{print.disabled=false}
   }
  }
  ok.onclick=async()=>{
   ok.disabled=true
   try{
    const imgs=[],all=await validate()
    for(const a of all){status.textContent='合成 '+(imgs.length+1)+' / '+all.length;imgs.push(await sheet(a,steps.checked))}
    checkTheme();link.href=URL.createObjectURL(live.makePDF(imgs));link.download=document.title+'-课堂板书.pdf';link.hidden=false;link.click()
    status.textContent='已生成 '+imgs.length+' 页'
   }catch(e){status.textContent=e.message;console.error(e)}finally{ok.disabled=false}
  }
 }
 return {sync,commit,render,marks,setMarks,persist,save,undo,has:()=>active&&has(active),canUndo:()=>!!active&&(undoClear?.key===key()||list().some(v=>visible(v))),pdf:v=>live=v,snapshot}
}
