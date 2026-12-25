const tex=x=>katex.renderToString('\\displaystyle '+x.replaceAll('°','^\\circ').replaceAll('△','\\triangle '),{output:'html',strict:false})
const fmt=s=>s.split('$').map((a,i)=>i%2?tex(a):a.replaceAll('／','<br>')).join('')
let n=0,k=0,page,steps,hasLab,freeMode=false,annotating=false
const groups={1:'课堂导入',3:'边角数值',15:'边角关系',19:'正余弦定理综合'}
const inkKey=()=>page+'/'+(freeMode?'black':annotating?'note':'guide')
function hasMarks(key){
 if(layers.has('highlight:'+key))return true
 return atlas.has()}
const answers={8:['45°',45],10:['3',3],11:['4',4],13:['1',1],14:['\\frac{11}{16}',11/16],16:['120°',120],17:['120°',120],20:['-\\frac{\\sqrt3}2',-Math.sqrt(3)/2],22:['\\frac{15\\sqrt3}4',15*Math.sqrt(3)/4],23:['\\sqrt3',Math.sqrt(3)],25:['\\sqrt2',Math.SQRT2],26:['3\\sqrt{15}\\,\\mathrm m',3*Math.sqrt(15)]}
// Parse only numbers, pi, square roots and arithmetic. No evaluation of JavaScript.
function value(raw,angle,length){
 let s=raw.toLowerCase().replace(/\s/g,'').replaceAll('根号','√').replaceAll('sqrt','√').replaceAll('pi','π').replace(/[−－]/g,'-').replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/（/g,'(').replace(/）/g,')')
 if(angle&&s.includes('π')&&/[度°]/.test(s))return NaN
 if(angle)s=s.replace(/[度°]$/,'')
 if(length)s=s.replace(/[米m]$/,'')
 if(!s||s.length>80||s.includes("π")&&!angle)return NaN
 let i=0
 function unit(){
  const c=s[i]
  if(c==='-'){i++;return -unit()}
  if(c==='√'){i++;return Math.sqrt(unit())}
  if(c==='π'){i++;return Math.PI}
  if(c==='('){i++;const v=sum();if(s[i++]!==')')throw Error();return v}
  const m=s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)/)
  if(!m)throw Error()
  i+=m[0].length;return +m[0]
 }
 function product(){
  let v=unit()
  while(i<s.length&&'*/√π('.includes(s[i])){
   const c=s[i];if('*/'.includes(c))i++
   v=c==='/'?v/unit():v*unit()
  }
  return v
 }
 function sum(){
  let v=product()
  while(i<s.length&&'+-'.includes(s[i]))v+=s[i++]==='+'?product():-product()
  return v
 }
 try{const v=sum();return i!==s.length?NaN:angle&&s.includes('π')?v*180/Math.PI:v}catch{return NaN}
}
function entry(el,[label,num],angle=false,length=false){
 el.insertAdjacentHTML('beforeend','<form class="answerBox"><input aria-label="填写答案" autocomplete="off" maxlength="80" placeholder="'+(angle?'度数或 π 的式子':length?'长度（米）':'支持 √ 或 sqrt')+'"><button>检查</button><output class="feedback" aria-live="polite"></output></form>')
 const form=el.lastElementChild,input=form.querySelector('input'),out=form.querySelector('output')
 form.onsubmit=e=>{
  e.preventDefault()
  const v=value(input.value,angle,length),ok=Math.abs(v-num)<1e-9
  out.style.color=ok?mint:red
  out.innerHTML=ok?'✓ 正确　'+tex(label):Number.isFinite(v)?'× 再试一次，检查板书中的条件。':'请输入有效式子，如 3√2 或 1/2。'
 }
 input.oninput=()=>out.replaceChildren()
}
function questions(){
 let [title,q]=rows[n]
 sheet.innerHTML=(page===1?'<small>解三角形 · 第 3 课</small>':'')+'<h2>'+title+'</h2>'+(sources[page]?'<small>'+sources[page]+'</small>':'')+fmt(q)
 if(options[page])sheet.insertAdjacentHTML('beforeend','<div class="opts">'+options[page].split('|').map((s,i)=>'<button data-letter="'+'ABCD'[i]+'"><b>'+'ABCD'[i]+'</b>'+fmt(s)+'</button>').join('')+'</div>')
 quiz()
 if(page===25){
  sheet.insertAdjacentHTML('beforeend','<details class="proof"><summary>（1）证明自评</summary><label><input type="checkbox"> 同高面积比为 1 ∶ 2</label><label><input type="checkbox"> 用夹角公式约去公共边并写出结论</label><output></output></details>')
  const proof=sheet.querySelector('.proof')
  proof.onchange=()=>proof.querySelector('output').textContent=proof.querySelectorAll(':checked').length===2?'✓ 已自评，请教师核验':'尚缺论据'
 }
 if(answers[page])entry(sheet,answers[page],[8,16,17].includes(page),page===26)
 if(page===25)sheet.querySelector('.answerBox input').placeholder='（2）填写 BC 的长度'
 if(extras[page]){
  const [l,t]=extras[page]
  sheet.insertAdjacentHTML('beforeend','<details><summary>'+l+'</summary>'+fmt(t)+'</details>')
  if(page===7){
   sheet.insertAdjacentHTML('beforeend','<details><summary>新增 · 小练</summary>'+fmt('$b=3,c=4,A=60°$，求 $a$。')+'</details>')
   entry(sheet.lastElementChild,['\\sqrt{13}',Math.sqrt(13)])
  }
  if(page===27)entry(sheet.lastElementChild,['90°',90],true)
 }
 sheet.scrollTop=0
}
function mapSVG(){
 const titles=['利用边角数值解三角形','利用边角关系解三角形','正余弦综合 · 面积与周长','多三角形中的特殊分割线','多三角形中的一般分割线','解三角形最值范围问题']
 return '<svg class="map" viewBox="0 0 470 448" aria-label="课程导图"><path d="M96 215H114V54H148M114 115H148M114 176H148M114 215V389H148M114 267H148M114 328H148" fill="none" stroke="#54758a" stroke-width="2"/><text x="49" y="221" fill="#ffca68">余弦定理</text><text x="290" y="16" fill="#78f3ce">本课 · 边角互化与应用</text><text x="290" y="230" fill="#a9bfd2">春季预告</text>'+titles.map((t,j)=>{
  const y=54+61*j+(j>2?30:0),p=[3,15,19][j]
  return '<g '+(p?'role="button" tabindex="0" onclick="go('+(p-1)+')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.stopPropagation();go('+(p-1)+')}"':'aria-disabled="true"')+'><path d="M148 '+(y-23)+'h294v46H148Z" fill="'+(p?'#113c3c':'#1d2b39')+'" stroke="'+(p?'#47af9b':'#42536a')+'"/><text x="295" y="'+(y+6)+'" fill="'+(p?mint:'#99aabc')+'">'+t+(p?'  ›':'')+'</text></g>'
 }).join('')+'</svg>'
}
const historyPages=new Map()
function leave(){
 if(!page)return
 finishInk();atlas.persist();atlas.snapshot()
 historyPages.set(page,{mode,k,freeMode,annotating,zoomLab,panX,panY,u})
}
function go(i,end=false,reset=false){
 if(i<0||i>=rows.length)return
 leave();menu.close();fingers.clear()
 n=i;page=i+1;main.dataset.page=page
 const old=!reset&&historyPages.get(page)
 mode=old?.mode||0;u=old?.u??initial();zoomLab=old?.zoomLab||1;panX=old?.panX||0;panY=old?.panY||0
 hasLab=figures.includes(page);lab.hidden=!hasLab
 main.className=hasLab?'lab':''
 if(hasLab)sheet.after(board);else lab.before(board)
 steps=route();k=end?steps.length:old?.k||0
 part.textContent=groups[Object.keys(groups).filter(v=>+v<=page).pop()]
 tag.textContent=page===1?'朝曦 AI 数学课堂':sources[page]?'思考与练习':'课堂探究'
 ref.textContent='第 '+page+' 页'
 questions()
 list.innerHTML=rows.map(([title],j)=>(groups[j+1]?'<b>'+groups[j+1]+'</b>':'')+'<button class="'+(i===j?'on':'')+'" onclick="go('+j+')">'+String(j+1).padStart(2,'0')+'　'+title+'</button>').join('')
 back.disabled=!n;forward.disabled=n===26
 controls();syncLock();modeBoard(old?.freeMode?true:old?.annotating?'note':false,true)
}
function resetPage(){if(viewLocked())return
 if(page===26)methodSteps.length=0
 go(n,false,true)
}
function modeBoard(v,enter=false){
 if(!enter)leave()
 freeMode=v===true;annotating=v==='note'
 const blank=freeMode||annotating&&!hasLab
 main.classList.toggle('free',blank);main.classList.toggle('annotation',annotating)
 slate.hidden=!blank;ink.hidden=hasLab||blank
 for(const [b,on] of [[guide,!freeMode&&!annotating],[freeBtn,freeMode],[annotate,annotating]]){
  b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)
 }
 note.textContent=v?'点画笔可退出书写':hasLab?'双指缩放 · 拖动平移':''
 toggleInk(Boolean(v));render();atlas.sync();zx.restore()
}
function render(){
 const flat=freeMode||annotating&&!hasLab
 const lines=steps.slice(0,k).map((s,i)=>'<div class="line"><b>'+String(i+1).padStart(2,'0')+'</b><div>'+fmt(s)+'</div></div>').join('')
 board.innerHTML=(page===2?mapSVG():page===27?'<div class="review">'+[3,15,19].map(i=>'<button onclick="go('+(i-1)+')">'+rows[i-1][0]+' ›</button>').join('')+'</div>':'')+(lines||([2,7,27].includes(page)?'':'<div class="prompt">先独立思考，再点「下一步」</div>'))
 count.textContent='第 '+page+' / 27 页　·　板书 '+k+' / '+steps.length
 prev.disabled=flat?!n:!n&&!k;next.disabled=n===26&&(flat||k===steps.length)
 prev.textContent=flat?'← 上一页':annotating?'← 上一图':'← 上一步'
 next.textContent=next.disabled?'本讲结束':flat||k===steps.length?'下一页 →':annotating?'下一图 →':'下一步 →'
 track.style.width=page/27*100+'%'
 fit();zx.restore()
}
window.zxStepInfo=()=>({idx:k,end:steps.length,flat:freeMode||annotating&&!hasLab})
function step(d){
 if(freeMode||annotating&&!hasLab)return go(n+d)
 if(k+d<0||k+d>steps.length)return go(n+d,d<0)
 const split=(page===12||page===25)&&min(k,k+d)===4
 if(split)leave()
 k+=d;render()
 if(split)atlas.sync()
}
// Keep display fractions together, including portrait iPad and projection mode.
function fit(){
 const atoms=[...main.querySelectorAll('#sheet .katex,#board .katex')]
 for(const el of atoms)el.style.fontSize=''
 const sizes=[]
 for(const el of atoms){
  const line=el.closest('.line>div,details,.opts button')||sheet
  const w=line.clientWidth-parseFloat(getComputedStyle(line).paddingInlineStart)*2-10
  if(w>0&&el.offsetWidth>w)sizes.push([el,parseFloat(getComputedStyle(el).fontSize)*w/el.offsetWidth])
 }
 for(const [el,size] of sizes)el.style.fontSize=size+'px'
 board.style.paddingBottom=''
 board.scrollTop=board.scrollHeight
 // Leave the first fully visible step intact instead of clipping a fraction.
 if(board.scrollTop>1&&page!==2){
  const top=board.getBoundingClientRect().top
  const first=[...board.querySelectorAll('.line')].find(el=>el.getBoundingClientRect().top>=top)
  if(first){
   const gap=first.getBoundingClientRect().top-top
   board.style.paddingBottom=(parseFloat(getComputedStyle(board).paddingBottom)+gap)+'px'
   board.scrollTop=board.scrollHeight
  }
 }
 if(hasLab&&!freeMode)draw()
 repaint()
}
function full(){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.()}
onkeydown=e=>{
 if(document.querySelector('dialog[open]')||e.target.closest('input,summary,select,textarea')||e.repeat&&e.key==='r')return
 const fn={ArrowRight:()=>step(1),' ':()=>step(1),ArrowLeft:()=>step(-1),ArrowUp:()=>go(n-1),ArrowDown:()=>go(n+1),r:resetPage,f:full}[e.key]
 if(fn){e.preventDefault();fn()}
}

 window.zxResizeGraph=()=>{if(hasLab&&!freeMode)draw()}
 const resizeLesson=()=>{if(!document.documentElement.hasAttribute('data-zx-live-resize'))fit()}
 new ResizeObserver(resizeLesson).observe(stage)
new ResizeObserver(resizeLesson).observe(sheet)
document.fonts.ready.then(fit)
new ResizeObserver(repaint).observe(overlay)
go(0)