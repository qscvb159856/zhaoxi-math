const {min,max,abs,hypot,sin,cos,sqrt,PI}=Math,T=2*PI,rad=PI/180
const clamp=(v,a,b)=>min(b,max(a,v))
const mint='#75f4c8',gold='#ffca68',red='#fb7185',white='#edf5ff',blue='#93c5fd'
const figures=[1,4,5,6,12,14,18,20,21,22,23,24,25,26]
const branches={6:['三边求角','非夹角辨析'],18:['等腰','直角','交集','分母为零'],20:['候选锐角','候选钝角'],22:['锐角','钝角'],23:['等腰支','直角支'],26:['余弦法','正弦方程组']}
const sliders={1:['A',15,165,60,1],5:['B',15,165,55,1],6:['a',2.1,7.9,5,.1],14:['k',.45,1.35,1,.05],18:['高',1,4,3.5,.1],21:['C',15,165,55,1],25:['比例',.55,1.2,1,.05]}
let mode=0,u=0,zoomLab=1,scale=1,touched=false
function initial(){return sliders[page]?.[3]??0}
function route(){return page===26&&mode?sineRoute:rows[n].slice(2)}
function branchName(){
 if(page===12)return k<5?'原三角形':'辅助直角三角形'
 if(page===25)return k<5?'面积比证明':'求边'
 return branches[page]?.[mode]||'主图'
}
const methodSteps=[]
function switchFigure(j){
 if(j===mode)return
 leave()
 if(page===26)methodSteps[mode]=k
 mode=j
 if(page===26){steps=route();k=methodSteps[mode]??min(k,2)}
 u=page===6&&mode?3:page===18&&mode?65:initial()
 controls();render();atlas.sync();draw()
}
function controls(){
 let s=sliders[page]
 if(page===6&&mode)s=['a',1,4,3,1]
 if(page===18&&mode)s=mode===1?['圆心角',24,156,65,1]:null
 tools.innerHTML=(branches[page]||[]).map((v,j)=>'<button aria-pressed="'+(mode===j)+'" onclick="switchFigure('+j+')">'+v+'</button>').join('')+
 (s?'<label>'+(s[0].match(/^[a-z]$/i)?tex(s[0]):s[0])+' <input id="slider" aria-label="'+s[0]+'" type="range" min="'+s[1]+'" max="'+s[2]+'" value="'+u+'" step="'+s[4]+'"></label>':'')
 if(s)tools.querySelector('input').oninput=e=>{u=+e.target.value;draw()}
}
function moveFigure(e){
 panX=clamp(panX+e.movementX/plot.clientWidth,-zoomLab*.48,zoomLab*.48)
 panY=clamp(panY+e.movementY/plot.clientHeight,-zoomLab*.48,zoomLab*.48)
 draw()
}
plot.ondblclick=()=>homeLens.click()
function draw(){
 const W=plot.clientWidth,H=plot.clientHeight
 if(!W||!H)return
 const ratio=min(3,max(2,devicePixelRatio))
 plot.width=W*ratio;plot.height=H*ratio
 const g=window.zxMedia.plot(plot);g.beginFrame()
 scale=min(W/600,(H-50)/440)*zoomLab
 g.scale(ratio,ratio);g.translate(W*(.5+panX),H*(.5+panY)+22);g.scale(scale,scale);g.translate(-300,-220)
 syncCamera();magnify.disabled=viewLocked()
 const tags=[],segments=[]
 function path(ps,color=mint,fill='',dash=false,width=3){
  if(width>=2)ps.slice(1).forEach((q,i)=>segments.push([ps[i],q]))
  g.save();g.beginPath();ps.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
  if(fill){g.fillStyle=fill;g.fill()}
  g.strokeStyle=color;g.lineWidth=width;g.lineJoin='round'
  if(dash)g.setLineDash([8,7])
  g.stroke();g.restore()
 }
 function label(p,s,dx=0,dy=0,c=white,size=24){
  tags.push({p,s:String(s),dx,dy,c,size})
 }
 function dot(p,c=gold){g.beginPath();g.arc(...p,4.5,0,T);g.fillStyle=c;g.fill()}
 const mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2]
 function side(a,b,s,dx,dy,c=white){label(mid(a,b),s,dx,dy,c);tags.at(-1).edge=[a,b]}
 function arc(p,q,r,c=gold,size=32){
  const angle=a=>Math.atan2(a[1]-p[1],a[0]-p[0]),a=angle(q),b=angle(r)
  const span=Math.atan2(sin(b-a),cos(b-a)),ring=i=>[p[0]+size*cos(a+i*span/12),p[1]+size*sin(a+i*span/12)]
  for(let i=0;i<12;i++)segments.push([ring(i),ring(i+1)])
  g.beginPath();g.arc(...p,size,a,b,sin(b-a)<0);g.lineWidth=3;g.strokeStyle=c;g.stroke()
 }
 function tri(a,b,c,color=mint){path([a,b,c,a],color,color+'17');[a,b,c].forEach(p=>dot(p,color))}
 function square(p,dx=1,dy=-1){const [x,y]=p;path([[x+dx*15,y],[x+dx*15,y+dy*15],[x,y+dy*15]],gold,'',false,2)}
 const at=(a,l,t)=>[a[0]+l*cos(t*rad),a[1]-l*sin(t*rad)]
 const num=v=>Number(v.toFixed(2))
 let info='',bad=false
 if(page===4){
  const A=[235,61],B=[530,357],C=[64,357]
  if(k)tri(A,B,C)
  if(k>=2){
   if(k<7){label(A,'A',0,-27);arc(A,B,C)}
   if(k<4){label(B,'B',24,7);arc(B,A,C)}
   if(k<6){label(C,'C',-24,7);arc(C,A,B)}
  }
  if(k>=3){
   if(k!==5)side(B,C,'a',0,29)
   if(k!==4)side(A,C,'b',-26,-3)
   if(k<4||k===7)side(A,B,'c',25,-7)
  }
  info=['从轮廓开始','观察三个顶点','内角 A、B、C','角与对边一一对应','保留 A、C、a','保留 A、C、b','保留 a、b、A','只知三边，怎样求角？'][k]
 }else if(page===5||page===21){
  const L=[222,331],R=[537,331],P=at(L,189,u),D=[P[0],331],left=page===5?'B':'C'
  tri(P,L,R);label(P,'A',0,-27);if(u!==90||k<(page===5?1:2))label(L,left,-14,28);label(R,page===5?'C':'B',19,22)
  side(L,R,'a',0,39);side(P,L,page===5?'c':'b',-21,-13);side(P,R,page===5?'b':'c',22,-11)
  arc(L,P,R);if(k){
   if(u>90)path([D,L],blue,'',true)
   path([P,D],gold,'',true);square(D)
   if(page===5||k>1)label(D,u===90?'D = '+left:'D',abs(u-90)<8?36:0,21,gold,19)
   if(k>=2&&u>30&&u<150)side(P,D,'h',17,0,gold)
   if(page===5&&k>=2&&abs(u-90)>20)side(L,D,'x',0,-17,gold)
  }
  info=left+' = '+u+'°　'+(!k?'滑动观察夹角':u===90?'垂足与 '+left+' 重合':u>90?'垂足在延长线上':'垂足在底边上')+(k>=2?'　'+(page===5?'c':'b')+' = 3，高 ≈ '+num(3*sin(u*rad)):'')
 }else if(page===6&&!mode){
  const A=[304,222],B=[472,222],t=Math.acos((34-u*u)/30),C=[304+280*cos(t),222-280*sin(t)]
  const shift=110
  for(const p of [A,B,C])p[1]+=shift
  tri(A,B,C);arc(A,B,C)
  label(A,'A',-15,26);label(B,'B',20,17);label(C,'C',0,-24)
  side(B,C,'a',19,-13,gold);side(A,C,'5',-16,-12);side(A,B,'3',0,28)
  info='a = '+u+'　A ≈ '+num(t/rad)+'°　固定 b = 5，c = 3'
 }else if(page===6){
  const A=[134,291],C=at(A,180,30)
  path([A,[550,291]],blue);path([A,C],gold);arc(A,C,[550,291])
  label(A,'A',0,26);label(C,'C',0,-25);side(A,C,'4',-20,-14)
  g.beginPath();g.arc(...C,u*45,0,T);g.strokeStyle=gold;g.lineWidth=2;g.stroke()
  let count=0
  if(u>=2)for(const x of new Set([C[0]-45*sqrt(u*u-4),C[0]+45*sqrt(u*u-4)])){
   if(x<=A[0]+.001)continue
   const B=[x,291];dot(B,mint);path([B,C]);label(B,'B'+(++count),0,27)
  }
  info='A = 30°　b = 4　a = '+u+'　'+count+' 解';bad=!count
 }else if(page===12){
  const A=[79,276],D=[521,276],P=[521,276-442/sqrt(80)]
  if(k<5){
   const B=[73,313],C=[397,313],Q=[397-432*2/3,313-432*sqrt(5)/3]
   for(const p of [B,C,Q]){p[0]+=68;p[1]+=54}
   tri(Q,B,C);label(B,'B',-23,14);label(C,'C',20,15);label(Q,'A',0,-23)
   side(B,C,'3',0,28);side(Q,C,'4',25,-5);arc(C,Q,B)
   info='原三角形　先用正弦定理'
  }else{
   tri(A,D,P);square(D,-1);arc(P,A,D,gold,21)
   label(P,'B',0,-26);side(A,D,'4√5',0,32);side(D,P,'1',25,0);side(A,P,k>=6?'9':'?',0,-28)
   label([300,103],'辅助直角三角形',0,0,blue,22)
   info='以 B 为参考角　邻边 1，对边 4√5'
   
  }
 }else if(page===18){
  const A=[110,337],B=[490,337]
  const C=mode===0?[300,337-u*70]:mode===3?[110,96]:at([300,337],190,mode===2?90:u)
  if(mode===1||mode===2){g.beginPath();g.arc(300,337,190,PI,T);g.strokeStyle=blue;g.lineWidth=2;g.stroke()}
  if(mode===0||mode===2)path([[300,42],[300,337]],blue,'',true)
  bad=mode===3;tri(A,B,C,bad?red:mint);arc(C,A,B)
  label(A,'A',-24,16);label(B,'B',22,16);label(C,'C',0,-24)
  side(A,B,'c',0,28);side(B,C,'a',24,-10);side(A,C,'b',-22,-9)
  info=['沿中垂线移动　a = b','沿半圆移动　C = 90°','两支相交　等腰直角','A = 90°　原分母为零，排除'][mode]
 }else if(page===25){
  // AC = t, BC = sqrt(2)t, AB = sqrt(5)t. Put AB on the horizontal axis.
  const t=k>=5?1:u,l=180*t,A=[300-l*sqrt(5)/2,289],B=[300+l*sqrt(5)/2,289]
  const C=[A[0]+2*l/sqrt(5),289-l/sqrt(5)],D=[A[0]+l*sqrt(5)/3,289]
  tri(A,B,C);path([C,D],gold);arc(C,A,D,gold,30)
  const v=B.map((b,i)=>(b-C[i])*15/(sqrt(2)*l)),w=[-v[1],v[0]]
  path([[C[0]+v[0],C[1]+v[1]],[C[0]+v[0]+w[0],C[1]+v[1]+w[1]],[C[0]+w[0],C[1]+w[1]]],gold)
  for(const [p,s] of [[A,'A'],[B,'B'],[D,'D'],[C,'C']])label(p,s,0,p===C?-25:24)
  if(k){side(A,D,'x',0,22,gold);side(D,B,'2x',0,22,gold)}
  if(k>=4)side(C,B,'√2 AC',20,-22)
  if(k>=5)label([300,376],'AB = √5',0,0,gold)
  info=k>=5?'锁定 AB = √5，求 BC':'∠ACD = 45°　∠BCD = 90°'
  const slider=tools.querySelector('input')
  slider.disabled=k>=5;slider.value=t
 }else if(page===26){
  const C=[220,350],D=[571,350],A=at(C,351,120),B=at(D,39*3*sqrt(6),105)
  for(const p of [A,B,C,D])p[0]-=9
  for(let i=0;i<4;i++)path(Array.from({length:101},(_,j)=>[23+5.5*j,163+i*28+4*sin(j*.7)]),'#33638a','',false,1.6)
  path([A,C,D,B,A],blue);path([A,D],mint);path([B,C],mint)
  if(k>=4)tri(A,B,D)
  if(mode&&k>=4)path([A,B,C,A],gold,'#ffca6812')
  label(A,'A',-14,-21);label(B,'B',12,-23);label(C,'C',-16,22);label(D,'D',14,22)
  side(C,D,'9 m',0,26,gold)
  arc(C,A,B);arc(C,B,D,gold,48);arc(D,C,A,gold,49);arc(D,A,B)
  if(k){label(C,'75°',4,-67,gold,19);label(C,'45°',81,-25,gold,19);label(D,'30°',-93,-20,gold,19);label(D,'45°',-39,-60,gold,19)}
  if(k>=2){label(A,'30°',64,67,white,18);label(B,'60°',-15,62,white,18)}
  if(k>=3&&!mode)side(A,D,'9√3',-58,-8)
  if(k>=3&&mode)side(B,C,'BC',30,6,white,19)
  if(k>=4)side(B,D,'3√6',36,-8)
  if(k>=4&&mode)label(A,'x',85,24,gold)
  info=branchName()+'　'+(k<2?'先标出已知角':'∠ACD = 120°　∠BDC = 75°')
 }else{
  const angles={1:u,14:Math.acos(-.25)/rad,20:mode?150:30,22:Math.asin(3*sqrt(3)/14)/rad,23:mode?90:60,24:Math.acos(1/3)/rad}
  let angle=angles[page];if(page===22&&mode)angle=180-angle
  const [b,c,L]=({1:[3,4,72],14:[3,2,72*u],20:[1,1,220],22:[5,7,40],23:[2,2,136],24:[2,3,122]})[page]
  const A=[page===1?239:page===22?245:page===20?242:page===14?147:112,341],B=at(A,L*c,0),C=at(A,L*b,angle)
  bad=page===23&&mode||page===20&&!mode&&k>=4
  tri(A,B,C,bad?red:mint);arc(A,B,C)
  const names=page===23?'CAB':'ABC'
  label(A,names[0],-12,25);label(B,names[1],20,18);label(C,names[2],0,-25)
  side(A,B,page===14?'2k':page===20?'c':c,0,29,gold)
  side(A,C,page===14?'3k':page===20?'b':b,-25,-10,gold)
  if(page===14)side(B,C,'4k',22,-10)
  if(page===24&&k>=3){
   
   const v=B.map((z,i)=>z-C[i]),t=v.reduce((s,z,i)=>s+z*(A[i]-C[i]),0)/(L*L*9)
   const F=C.map((z,i)=>z+v[i]*t)
   path([A,F],gold,'',true);dot(F);label(F,'H',19,-17)
  }
  if(page===22)path([C,[C[0],A[1]],A],gold,'',true)
  info=({1:'A = '+u+'°　a ≈ '+num(sqrt(25-24*cos(angle*rad))),14:'k = '+u+'　同一形状，等比缩放',20:bad?'30° 与负余弦矛盾':'候选 A = '+angle+'°',22:'底和高相同，面积相同',23:mode?'直角支不满足第二个等式':'检验等腰支',24:'换底，面积不变'})[page]
 }
 placeMath(tags,segments,W,H,g,info,bad)
}
const mathCache=new Map()
function graphText(node,value){
 if(node.dataset.value===value)return
 node.dataset.value=value
 node.replaceChildren()
 for(const part of value.split(/([A-Za-z\d.=?°√∠≈ ]+)/)){
  if(!part.trim())continue
  if(!/[A-Za-z\d?≈]/.test(part)){node.append(part);continue}
  const tex=part.trim().replace(/B([12])/g,'B_$1').replace(/√(\d+)/g,'\\sqrt{$1}').replace(/ m/g,'\\,\\mathrm{m}').replaceAll('°','^\\circ').replaceAll('∠','\\angle ').replaceAll('≈','\\approx ')
  try{
   if(!mathCache.has(tex)){
    const el=document.createElement('span')
    katex.render(tex,el,{trust:false,output:'html'})
    mathCache.set(tex,el)
    if(mathCache.size>256)mathCache.delete(mathCache.keys().next().value)
   }
   node.append(mathCache.get(tex).cloneNode(true))
  }catch(e){console.error(page,k,tex,e);node.append(part)}
 }
}
function placeMath(tags,segments,W,H,g,info,bad){
 const project=([x,y])=>[W*(.5+panX)+(x-300)*scale,H*(.5+panY)+22+(y-220)*scale]
 const lines=segments.map(([a,b])=>[project(a),project(b)])
 const used=[],extras=[],old=[...stage.querySelectorAll('.geo')]
 const lens=stage.querySelector('#lens')
 if(lens){const r=lens.getBoundingClientRect(),b=stage.getBoundingClientRect();used.push([r.left-b.left,r.top-b.top,r.right-b.left,r.bottom-b.top])}
 const vertices=new Map(tags.filter(t=>!t.edge&&/^[A-Z]/.test(t.s)).map(t=>[t.p,t.s]))
 for(const p of vertices.keys()){const [x,y]=project(p);used.push([x-5,y-5,x+5,y+5])}
 tags.forEach((t,i)=>{
  const el=t.el=old[i]||document.createElement('span')
  if(!el.parentNode){el.className='geo';stage.append(el)}
  el.hidden=false
  el.style.fontSize=clamp(t.size*scale,16,32)+'px'
  el.style.color=t.c
  graphText(el,t.s)
 })
 old.slice(tags.length).forEach(el=>el.remove())
 for(const t of tags)t.box=t.el.getBoundingClientRect()
 for(const {el,box,p,s,dx,dy,c,edge} of tags){
  const [x,y]=project(p),w=box.width/2+4,h=box.height/2+4
  if(x<0||y<0||x>W||y>H){el.hidden=true;continue}
  const d=hypot(dx,dy)||1,ux=dx/d,uy=dy/d
  const tx=edge?edge[1][0]-edge[0][0]:0,ty=edge?edge[1][1]-edge[0][1]:0
  const options=[[dx*scale,dy*scale]]
  for(const r of [max(24,d*scale),max(34,d*scale+12),max(46,d*scale+24)]){
   for(const t of edge?[0,.15,-.15,.27,-.27]:[0])
    for(const sign of edge?[1,-1]:[1])options.push([sign*ux*r+t*tx*scale,sign*uy*r+t*ty*scale])
  }
  const direct=options.length
  for(const r of [30,47,65,82])for(let j=0;j<16;j++){
   const a=Math.atan2(dy,dx)+j*PI/8;options.push([r*cos(a),r*sin(a)])
  }
  const ok=options.some(([a,b],i)=>{
   const X=x+a,Y=y+b,l=X-w,r=X+w,u=Y-h,v=Y+h
   if(l<0||r>W||u<0||v>H||used.some(([L,U,R,V])=>l<R&&L<r&&u<V&&U<v))return false
   if(lines.some(([[A,B],[C,D]])=>max(A,C)>=l&&min(A,C)<=r&&max(B,D)>=u&&min(B,D)<=v&&abs((X-A)*(D-B)-(Y-B)*(C-A))<=w*abs(D-B)+h*abs(C-A)))return false
   if(i>=direct){
    const f=1-min(w/abs(a),h/abs(b))
    g.beginPath();g.moveTo(...p);g.lineTo(p[0]+a*f/scale,p[1]+b*f/scale)
    g.strokeStyle=c;g.lineWidth=1.2/scale;g.stroke()
   }
   if(page===26)g.clearRect(p[0]+(a-w+2)/scale,p[1]+(b-h+2)/scale,(2*w-4)/scale,(2*h-4)/scale)
   used.push([l,u,r,v]);el.style.left=X+'px';el.style.top=Y+'px'
   return true
  })
  if(!ok){el.hidden=true;const name=edge?.map(q=>vertices.get(q)||'').join('');extras.push((name?name+' = ':vertices.has(p)?'顶点 '+vertices.get(p)+' 处 ':'')+s)}
 }
 graphText(read,[info,...extras].join('　'));read.style.color=bad?red:gold
}
document.fonts.addEventListener('loadingdone',()=>{if(hasLab)draw()})

