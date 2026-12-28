(()=>{
const id=x=>document.getElementById(x),gl=id('gl'),stage=id('stage'),bar=id('anim-bar'),range=id('anim-range'),btn=id('anim-play')
const animated=/^(spin.|net.|slice.|layers|skew|pathC|ratio|ant|cut|extend|morph|section|earth|trap|double|lamp|combo|mesh|surface|axF|inscribe)$/
const names={net:'展开',spin:'旋转',pathC:'展开',ant:'展开',sliceC:'截高',sliceK:'截高',skew:'端点',cut:'截高',extend:'补锥',morph:'上底',section:'球心距',earth:'纬度',mesh:'分割',combo:'分离',lamp:'截线',surface:'对照',axF:'截面',inscribe:'剖面',trap:'生成',double:'生成'}
const stage3d=makeStage(gl,stage)
const rot=createRotationControl({stageWrap:id('stagewrap'),stageEl:stage,topSpinBtn:id('btn-spin'),onChange:v=>{stage3d.speed=v.enabled?v.speedDeg:0;if(v.enabled)stage3d.resume()}})
let playing=false,stepTimer,desk
const experiments={
 10:[['上下对应','pair',0],['错位反例','pair',.5],['绕直角边','leg',1],['绕斜边','hyp',1]],
 25:[['绕直角边','leg',1],['绕斜边','hyp',1],['平行截','cutDemo',.42,0],['斜截反例','cutDemo',.65,20]],
 35:[['平行截','cutDemo',.42,0],['斜截反例','cutDemo',.65,20],['合拢观察','cutDemo',0,null]],
 37:[['补全圆锥','original',.72],['对应母线','pair',0],['错位反例','pair',.54],['斜截对照','cutDemo',.52,20]],
 39:[['绕垂直腰','straight',1],['绕斜腰','lean',1],['母线错位','pair',.5],['轴截面','original',1],['斜截对照','cutDemo',.5,20]],
 54:[['大圆','original',0],['小圆','original',.52],['相切','original',1],['内切球','original',1],['半圆弧','arcOnly',.6],['半圆面','arcArea',.6]]
}
const angleLimit=t=>Math.floor(Math.atan(.96*t.H*t.level/100/t.R)*180/Math.PI)
function selectExperiment(index,fromProp=false){
 pause()
 const f=state.frame,t=f.params,n=f.lesson.n
 const [,demo,p,tilt]=experiments[n][index]
 if(!fromProp)document.querySelectorAll('#content .prop.on').forEach(e=>e.classList.remove('on'))
 refresh({demo,p,tab:index,prop:-1,tilt:tilt==null?t.tilt:tilt})
}
function buildLab(group,L){
 const spec=experiments[L.n]
 group.classList.add('lab')
 spec.forEach(([label],i)=>{
  const b=document.createElement('button');b.textContent=label;b.dataset.lab=i
  b.onclick=()=>selectExperiment(i);group.append(b)
 })
 if([25,35,37,39].includes(L.n)){
  const fields=document.createElement('div');fields.id='cutFields'
  fields.innerHTML='<label>截高占比<input aria-label="截高占比" type="range" min="20" max="80" id="level"><output></output></label><label>截面倾角<input aria-label="截面倾角" type="range" min="0" id="tilt"><output></output></label><label>上下分离<input aria-label="上下分离" type="range" min="0" max="100" id="gap"><output></output></label>'
  for(const input of fields.querySelectorAll('input'))input.oninput=()=>{pause();refresh(input.id==='gap'?{p:input.value/100}:{[input.id]:+input.value})}
  group.append(fields)
 }
 const info=document.createElement('div');info.id='labInfo';info.append(document.createTextNode(' '));group.append(info)
}
function updateLab(f){
 const {params:t,lesson:L}=f,d=t.demo,n=L.n
 const group=document.querySelector('.switches.lab')
 if(!group)return
 let info='',caption='旋转',bad=false,val=Math.round(t.p*360)+'°',active=t.tab
 if(d==='cutDemo'){
  bad=t.tilt>0;caption='分离';val=Math.round(t.p*100)+'%'
  info=bad?'截口是椭圆，上下两面不平行，下面这段不是圆台。':'截口是圆，与底面平行，下面这段是圆台。'
  if(n===35)active=t.p===0?2:+bad
  if(n===25)active=2+Number(bad)
  
  const limit=angleLimit(t)
  info+=' 当前倾角上限 '+limit+'°，避免切到底面。'
  if(id('tilt').max!==String(limit))id('tilt').max=limit
  for(const [key,value,u] of [['level',t.level,'%'],['tilt',t.tilt,'°'],['gap',Math.round(t.p*100),'%']]){
   const input=id(key);if(+input.value!==value)input.value=value
   const out=input.nextElementSibling
   if(out.textContent!==value+u){if(out.firstChild)out.firstChild.data=value+u;else out.textContent=value+u}
  }
 }else if(d==='pair'){
  caption='错位角';val=+(180*t.p).toFixed(1)+'°';bad=t.p>0
  info=bad?(t.p===1?'连线穿过轴，却不是母线。':'连线穿入内部，不是母线。'):(n===10?'连线平行于轴，是母线。':'同向半径的端点相连，母线延长后经过原锥顶。')
  active=n===10?+bad:n===37?1+Number(bad):bad?2:-1
 }else if(d==='hyp'||d==='leg'){
  bad=d==='hyp'||n===10
  info=d==='hyp'?'绕斜边，得到共底双圆锥。':'绕直角边，得到一个圆锥。'
  if(n===10)info+=' 不能得到圆柱。'
 }else if(d==='straight'||d==='lean'){
  bad=d==='lean';info=bad?'绕斜腰，一端出现锥形凹口，不能得到圆台。':'绕垂直腰，两底成为平行圆面，得到圆台。'
 }else if(d==='arcOnly'||d==='arcArea'){
  info=d==='arcOnly'?'半圆弧扫出球面，只有边界。':'半圆面扫过的全部空间构成球体。'
 }else if(n===54){
  caption='球心距';val=Math.round(t.p*100)+'%'
  if(t.tab!==3)active=t.p===0?0:t.p===1?2:1
  info=['截平面过球心，截面半径等于球半径。','截平面不过球心，截面半径小于球半径。','平面与球相切，只剩一个点。','球与柱的两底和侧面相切，柱高等于球的直径。'][active]
 }else{
  caption=n===37?'补锥':'截面';val=Math.round(t.p*100)+'%'
  info=n===37?'延长母线，观察它们如何交于同一个顶点。':'高与两底半径之差构成直角三角形的两条直角边。'
 }
 if(id('cutFields'))id('cutFields').hidden=d!=='cutDemo'
 for(const b of group.querySelectorAll('button')){
  const on=String(+b.dataset.lab===active);b.classList.toggle('negative',bad&&on==='true')
  if(b.getAttribute('aria-pressed')!==on)b.setAttribute('aria-pressed',on)
 }
 const card=id('labInfo')
 card.classList.toggle('opposite',bad)
 if(card.firstChild.data!==info)card.firstChild.data=info
 if(id('motionName').textContent!==caption){id('motionName').textContent=caption;range.setAttribute('aria-label',caption)}
 bar.hidden=n===54&&t.tab===3
 return val
}

function frame(lesson,params){
 const {kind,n}=lesson,controls=[]
 function add(key,label,min,max,step){controls.push({key,label,min,max,step,value:params[key]})}
 if(lesson.type!=='solution'&&!['cover','compare','combo','double','trap'].includes(kind)){
 add('R','半径 $R$',.8,3,.1)
 if(n<49)add('H','高 $h$',1,5,.1)
 if(['F','axF','spinF','netF','extend'].includes(kind))add('ratio','半径比 $r/R$',.15,.85,.01)
 }
 return {lesson,params,controls,kind,parts:[],values:{}}
}
const state={set(p){return this.frame=frame(this.frame.lesson,{...this.frame.params,...p})}}
window.zxRefreshPanel=f=>{if(experiments[f.lesson.n])updateLab(f);range.value=f.params.p};function refresh(p={}){queueMicrotask(()=>window.atlas?.sync());
 const f=state.set(p),{kind,params:t}=f
 if(t.demo==='cutDemo')t.tilt=Math.min(angleLimit(t),t.tilt)
 stage3d.renderFrame(f)
 if(!('p' in p)||Object.keys(p).length>1)ui.syncSliders(f)
 range.value=t.p
 const val=experiments[f.lesson.n]?updateLab(f):kind.startsWith('spin')?Math.round(t.p*360)+'°':kind==='earth'?Math.round(t.p*90)+'°':Math.round(t.p*100)+'%'
 const display=id('anim-val')
 if(display.firstChild?.nodeType===3){if(display.firstChild.data!==val)display.firstChild.data=val}else display.textContent=val
 const caption=playing?'暂停':'播放'
 if(btn.textContent!==caption)btn.textContent=caption
}
function pause(){playing=false;btn.textContent='播放'}
function stop(){clearInterval(stepTimer);stepTimer=null}
function show(s,k){
 const n=state.frame.lesson.n
 const v={15:[0,1],17:[0,.5,1,1],19:[0,0,1,1],29:[0,1],30:[0,1],46:[1,1,1,.5,0],56:[.5,.5,.5,.5,.5],58:[2/3,2/3,2/3,2/3],11:[.4,.55,0,0],45:[0,1,0,.4,1],44:[0,.35,1,1]}[n]
 pause();refresh({stage:s,...(v?{p:v[Math.min(s,v.length-1)]}:{})})
 if((n===17||n===19||n===29||n===30||n===15||n===46)&&state.frame.params.p===1)stage3d.preset('front')
 const li=document.querySelector('.solstep.on')
 if(li&&id('main').dataset.mode==='guide')li.scrollIntoView({block:'nearest'})
}
const ui=createUI({LESSONS,questions,onNavigate:go,onResize:()=>stage3d.resize(),
 onParamChange:v=>{pause();refresh(v)},onPropToggle:prop=>{
  pause();const {kind,lesson}=state.frame
  const link={10:[0,3],25:[1,0,3],35:[0,1],37:[0,1,0],39:[1,2,3],54:[1,0,3]}[lesson.n]
  if(link){if(prop>=0)selectExperiment(link[prop],true);return}
  const options={morph:[.45,.6,.75,0],section:[.55,0,.5],skew:[.5,.7],cut:[.55,.78],spinC:[.3,.85],spinK:[.35,.9],spinF:[.4,.9,1],spinS:[.28,.65,1],extend:[.2,.9,1],netK:[.4,1,1],netC:[.5,1,1],netF:[.4,1,1],combo:[.4,.2,0]}
  refresh({prop,...(options[kind]?.[prop]!=null?{p:options[kind][prop]}:{})})
 },onTabChange:tab=>refresh({tab}),onStageSelect:(s,k)=>{stop();show(s,k)},onQuestionRedo:()=>{stop();show(0,0)},
 onExpandAllToggle:open=>{stop();const k=ui.getStepCount()-1;ui.syncSteps(k,open?'all':null);show(open?k+1:0,k)},
 onStepPlayToggle(){
  if(stepTimer){stop();ui.syncSteps(ui.getActiveStepIdx(),null);return}
  let k=0;const tick=()=>{if(window.zxDraft.held||window.zxDraft.renderOnly||window.zxBook?.open)return;if(k>=ui.getStepCount()){stop();ui.syncSteps(k-1,null);return}ui.syncSteps(k,k,true);show(k+1,k);k++}
  tick();stepTimer=setInterval(tick,4300)
 }})
const jump={skew:['上下对应','错开端点','绕直角边','绕斜边'],sliceC:['横截面','轴截面'],sliceK:['横截面','轴截面'],double:['绕斜边','绕直角边','斜截'],morph:['圆锥','圆台','圆柱'],section:['截面圆','过球心','相切','内切球'],trap:['分解梯形','平行截锥','错位连线'],combo:['拼接','挖孔'],spinS:['半圆弧','半圆面'],pathC:['原图','展开'],ant:['原图','展开'],lamp:['空间截线','正视抛物线']}
function go(i){
 cancelAnimationFrame(sliderFrame);sliderFrame=0
 stop();pause();desk.leave()
 const L=LESSONS[i],kind=L.kind
 const params={R:1.65,H:2.8,ratio:.5,stage:0,prop:-1,tab:0,p:({skew:.4,section:.5,cut:.6,extend:.72,morph:.5,earth:2/3,mesh:.35,layers:.6,ratio:.45,surface:1,combo:.3,axF:1,inscribe:.6,sliceK:.55,sliceC:.55,lamp:1,trap:1,double:1})[kind]??(kind.startsWith('spin')?.62:kind.startsWith('net')&&[13,15,27,41,46].includes(L.n)?1:0)}
 if(L.type==='solution'&&kind==='axF')params.p=0
 if(kind==='inscribe')params.p=0
 if(experiments[L.n]){
 const index=({54:1})[L.n]??0
 const [,demo,p]=experiments[L.n][index]
 Object.assign(params,{demo,p,tab:index,level:50,tilt:0})
 }
 state.frame=frame(L,params)
 ui.renderLesson(state.frame);id('content').scrollTop=0
 const group=document.createElement('div');group.className='switches'
 const choices=L.n===57?jump.section.slice(0,3):jump[kind]||[]
 if(experiments[L.n])buildLab(group,L)
 else if(L.n===2)for(const [i,label] of [[2,'圆柱'],[19,'圆锥'],[33,'圆台'],[48,'球']]){
 const b=document.createElement('button');b.textContent=label;b.onclick=()=>go(i);group.append(b)}
 else if(L.type!=='solution'||[17,30,19,33].includes(L.n))choices.forEach((v,j)=>{
 const b=document.createElement('button');b.textContent=v
 b.onclick=()=>{pause();const q=({skew:[0,.48,1,1],morph:[0,.5,1],section:[.5,0,1,1],pathC:[0,1],ant:[0,1],lamp:[1,1]})[kind]
 refresh({tab:j,prop:-1,...(q?{p:q[j]}:{})})
 if((kind==='ant'||kind==='pathC')&&j===1)stage3d.preset('front');else if(kind==='lamp'&&j===1)stage3d.preset('section')
 else if(kind==='lamp')stage3d.preset('iso')
 };group.append(b)})
 if(group.children.length)id('content').insertBefore(group,id('content').querySelector(experiments[L.n]?'.prop,.sliders':'.sliders,.steps-card')?.closest('#content > *')||null)
 bar.hidden=!experiments[L.n]&&!animated.test(kind)
 if((kind.startsWith('net')&&params.p===1))stage3d.preset('front',true)
 range.setAttribute('aria-label',names[kind]||names[kind.startsWith('spin')?'spin':kind.slice(0,3)]||'演示进度')
 id('motionName').textContent=range.getAttribute('aria-label')
 rot.setContext({allowSpin:true,hasAnimBar:!bar.hidden})
 stage3d.preset(kind.startsWith('net')&&params.p===1?'front':'iso',true)
 desk.enter(state.frame);refresh();desk.restore()
 requestAnimationFrame(()=>stage3d.resize())
}
const tag=document.createElement('small');tag.id='motionName';bar.insertBefore(tag,range)
window.__course={getPlaybackState:()=>({playing,step:!!stepTimer}),restoreParams:refresh,LESSONS,questions,state,ui,go,stage3d,rotationControl:rot}
desk=createDesk({stage3d,quiz:{},state,ui,LESSONS});window.__course.desk=desk
btn.onclick=()=>{if(!playing&&state.frame.params.p>=1)refresh({p:0});playing=!playing;btn.textContent=playing?'暂停':'播放'}
let sliderFrame=0
function applyRange(){
 if(!sliderFrame)return
 cancelAnimationFrame(sliderFrame);sliderFrame=0
 refresh({p:+range.value})
}
range.oninput=()=>{pause();if(!sliderFrame)sliderFrame=requestAnimationFrame(applyRange)}
for(const event of ['change','pointerup','blur'])range.addEventListener(event,applyRange)
id('anim-replay').onclick=()=>{playing=true;refresh({p:0})}

id('btn-labels').onclick=e=>{id('labels').hidden=!e.currentTarget.classList.toggle('on')}
id('btn-full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
id('btn-reset').onclick=()=>stage3d.preset('iso')
for(const b of document.querySelectorAll('.vsw'))b.onclick=()=>stage3d.preset(b.dataset.view)
document.addEventListener('keydown',e=>{
 if(id('pdfBox').open||/INPUT|TEXTAREA/.test(e.target.tagName))return
 if(e.key==='Escape')ui.closeLightbox()
 if(['ArrowRight','ArrowLeft','PageDown','PageUp','Home','End'].includes(e.key)){e.preventDefault();if(e.key==='Home'||e.key==='End')go(e.key==='Home'?ui.firstVisible():ui.lastVisible());else ui.stepPage(['ArrowRight','PageDown'].includes(e.key)?1:-1)}
 if(e.key.toLowerCase()==='r'&&!desk.viewLocked())stage3d.preset('iso')
})
go(0)
let last=performance.now()
function loop(t){
 const dt=Math.max(0,Math.min(.06,(t-last)/1000));last=t
 if(!window.zxDraft.renderOnly&&!window.zxDraft.held&&!window.zxBook?.open&&!document.hidden&&gl.clientWidth&&id('main').dataset.mode!=='black'){
 if(playing){const p=Math.min(1,state.frame.params.p+dt/7);if(p===1)pause();refresh({p})}
 stage3d.update(dt)}
 requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
})()
