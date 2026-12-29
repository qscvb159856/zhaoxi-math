function makeStage(gl,stage){
 const T=THREE,{PI,sin,cos,sqrt,abs,max,min,hypot}=Math,TAU=PI*2
 const V=(...a)=>new T.Vector3(...a),mid=(a,b)=>a.map((k,i)=>(k+b[i])/2)
 const mint=0x69f1c4,blue=0x72b9ff,gold=0xffc45e,pink=0xff728b,white=0xd3f3fc
 const renderer=new T.WebGLRenderer({canvas:gl,alpha:true,antialias:true,preserveDrawingBuffer:true})
 renderer.outputEncoding=T.LinearEncoding
 const world=new T.Scene(),cam=new T.OrthographicCamera(-4,4,4,-4,.01,150)
 const root=new T.Group();world.add(root)
 world.add(new T.HemisphereLight(0xffffff,0x748db4,.96))
 const sun=new T.DirectionalLight(0xfff3df,.79);sun.position.set(4,6,5);world.add(sun)
 const grid=window.zxFloor(world,30,36);world.add(grid)
 const s={theta:.48,phi:.32,radius:12,target:V(),tTarget:V()},labels=document.getElementById('labels'),hud=document.getElementById('hud-telemetry')
 let locked=false,drag=null,fit=4,items=[],frame,dirty=true,spin=true,readout='',lastStamp=''
 const self={resume(){spin=true},speed:0,camera:cam,controls:{state:s,update:()=>dirty=true},capture,resize,renderFrame,preset,update,setViewLocked(on){locked=on;drag=null}}
 function preset(key,force=false){
  if(locked&&!force)return
  ;[s.theta,s.phi]=({iso:[.48,.32],top:[0,PI/2-.0001],front:[0,0],side:[PI/2,0],section:[PI/2,-Math.asin(1/6)]})[key]
  spin=key==='iso';dirty=true
  document.querySelectorAll('.vsw').forEach(b=>b.classList.toggle('on',key===b.dataset.view))
 }
 let lastWidth,lastHeight,lastFit,reduced=false,resizedPaint=false
 function resize(){
  const live=document.documentElement.hasAttribute('data-zx-live-resize')&&!window.zxMedia?.recording
  let w=gl.clientWidth,h=gl.clientHeight;if(!w||!h)return
  const d=live ? .75 : min(2,devicePixelRatio||1)
  const width=Math.round(w*d),height=Math.round(h*d)
  const changed=w!==lastWidth||h!==lastHeight||fit!==lastFit
  if(gl.width!==width||gl.height!==height)renderer.setSize(width,height,false)
  else if(!changed&&live===reduced)return
  if(changed){
   lastWidth=w;lastHeight=h;lastFit=fit
   const m=min(w,h)/2
   cam.left=-fit*w/(2*m);cam.right=-cam.left;cam.top=fit*h/(2*m);cam.bottom=-cam.top
   cam.updateProjectionMatrix()
  }
  dirty=true
  const restore=reduced&&!live
  reduced=live
  if(live||restore){paint();resizedPaint=live}
 }
 new MutationObserver(()=>{
  if(reduced&&!document.documentElement.hasAttribute('data-zx-live-resize'))resize()
 }).observe(document.documentElement,{attributes:true,attributeFilter:['data-zx-live-resize']})
 const lensBatch=window.zxLensBatch(cam),labelPoint=V()
 function capture(){
  if(reduced&&window.zxMedia?.recording){resize();return}
  if(lensBatch()){dirty=true;return}
  paint()
 }
 function paint(){
  if(!gl.clientWidth||!gl.clientHeight)return
  cam.position.set(45*sin(s.theta)*cos(s.phi),45*sin(s.phi),45*cos(s.theta)*cos(s.phi))
  cam.lookAt(0,0,0);cam.updateMatrixWorld();self.visible={theta:s.theta,phi:s.phi}
  window.zxMedia.three(renderer,world,cam)
  const w=gl.clientWidth,h=gl.clientHeight,taken=[]
  for(const [p,el] of items){
   let v=labelPoint.set(...p).applyMatrix4(root.matrixWorld).project(cam)
   let x=(v.x+1)*w/2,y=(1-v.y)*h/2
   if(x<0||y<0||x>w||y>h){if(el.style.display!=='none')el.style.display='none';continue}
   if(el.style.display!=='block')el.style.display='block'
   if(frame.kind.startsWith('spin')){
    const name=el.dataset.point
    const sphere=frame.kind==='spinS'
    const left=sphere?name!=='P':name==='O'||name==="O'"||name==='S'
    x+=left?-20:20
    y+=name==='O'&&sphere||name==='P'?0:(sphere?name==='A':name==='B'||name==="O'"||name==='S')?-26:26
   }else{
   const dx=hypot(p[0],p[2])<1e-7?-14:x>w/2?14:-14
   x=max(18,min(w-18,x+dx));y-=10
   for(let j=0;j<8&&taken.some(([a,b])=>abs(x-a)<34&&abs(y-b)<24);j++)y+=24
   }
   taken.push([x,y]);if(el.px===x.toFixed(1)&&el.py===y.toFixed(1))continue;el.px=x.toFixed(1);el.py=y.toFixed(1);el.style.transform='translate(-50%,-50%) translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)'
  }
  dirty=false
 }
 function update(dt){
  if(!locked&&spin&&self.speed&&!drag&&performance.now()>hold){s.theta+=dt*self.speed*PI/180;dirty=true}
  if(resizedPaint&&reduced){resizedPaint=false;return}
  if(dirty)paint()
 }
 let previousFit=-1,hold=0
 gl.onpointerdown=e=>{if(locked||e.button!==0)return;drag=[e.pointerId,e.clientX,e.clientY,e.clientX,e.clientY];gl.setPointerCapture(e.pointerId)}
 gl.onpointermove=e=>{if(!drag||e.pointerId!==drag[0]||locked)return
 s.theta-=(e.clientX-drag[1])*.009;s.phi=max(-1.54,min(1.54,s.phi+(e.clientY-drag[2])*.009))
 drag[1]=e.clientX;drag[2]=e.clientY;dirty=true}
 gl.onpointerup=e=>{
  gl.onpointermove(e)
  if(drag&&drag[0]===e.pointerId&&hypot(e.clientX-drag[3],e.clientY-drag[4])<5){
   const rc=gl.getBoundingClientRect(),ray=new T.Raycaster()
   ray.setFromCamera(new T.Vector2((e.clientX-rc.left)/rc.width*2-1,1-(e.clientY-rc.top)/rc.height*2),cam)
   const hit=ray.intersectObjects(root.children,false).find(h=>h.object.name)
   if(hit)window.__course.ui.toast(hit.object.name)
  }
  hold=performance.now()+450;drag=null
 }
 gl.onpointercancel=gl.onlostpointercapture=()=>drag=null
 gl.oncontextmenu=e=>e.preventDefault()
 document.getElementById('btn-spin').addEventListener('click',()=>spin=true)
 // One pool per lesson. Slots are indexed by topology and occurrence, not by angle.
 const pools=new Map(),textCache=new Map()
 let stamp=0,lessonId
 function slot(key,make){
  let group=pools.get(key)
  if(!group){group={next:0,list:[]};pools.set(key,group)}
  const i=group.next++
  return group.list[i]||(group.list[i]=make())
 }
 function start(id){
  if(id!==lessonId){
   for(const o of [...root.children])root.remove(o)
   const disposed=new Set()
   for(const {list} of pools.values())for(const o of list)for(const g of [o.geometry,o.material,o.isBufferGeometry?o:null]){
    if(g&&!disposed.has(g)){g.dispose();disposed.add(g)}
   }
   pools.clear();labels.replaceChildren();textCache.clear();lessonId=id
  }
  stamp++
  for(const group of pools.values())group.next=0
  items.length=0
 }
 function mount(o){
  o.userData.used=stamp
  if(o.parent!==root)root.add(o)
  return o
 }
 function finish(){
  for(let i=root.children.length-1;i>=0;i--){
   const o=root.children[i];if(o.userData.used!==stamp)root.remove(o)
  }
  for(const el of textCache.values())if(el.used!==stamp&&el.style.display!=='none')el.style.display='none'
 }
 function invalidate(g){
  g.attributes.position.needsUpdate=true
  if(g.attributes.normal)g.attributes.normal.needsUpdate=true
  g.boundingBox=g.boundingSphere=null
  return g
 }
 function raw(key,count){
  return slot(key+count,()=>{
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage))
   return g
  })
 }
 function surface(key,xyz){
  const g=raw(key,xyz.length/3)
  g.attributes.position.array.set(xyz);g.computeVertexNormals();return invalidate(g)
 }
 function face(geo,color,opacity=.46,name='侧面'){
  const m=slot('mesh',()=>new T.Mesh(geo,new T.MeshPhongMaterial({color,side:T.DoubleSide,transparent:true,opacity,depthWrite:false,shininess:28})))
  m.geometry=geo;m.material.color.setHex(color);m.material.opacity=opacity
  m.position.set(0,0,0);m.quaternion.identity();m.scale.set(1,1,1);m.renderOrder=0
  m.name=name;return mount(m)
 }
 const up=V(0,1,0)
 function line(points,color=white,dash=false,bold=false){
  if(bold&&!dash&&points.length===2){
   const a=V(...points[0]),b=V(...points[1]),len=a.distanceTo(b)
   if(len<.00001)return
   const m=face(slot('rod',()=>new T.CylinderGeometry(.010,.010,1,8)),color,.98,'辅助线')
   m.scale.y=len;m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(up,b.sub(a).normalize());m.renderOrder=3;return
  }
  const geo=raw(dash?'dashed':'line',points.length),pos=geo.attributes.position
  let changed=false
  for(let i=0;i<points.length;i++){
   const a=points[i]
   if(pos.getX(i)!==Math.fround(a[0])||pos.getY(i)!==Math.fround(a[1])||pos.getZ(i)!==Math.fround(a[2])){
    pos.setXYZ(i,...a);changed=true
   }
  }
  if(changed)invalidate(geo)
  const m=slot(dash?'dashes':'lines',()=>new T.Line(geo,dash?new T.LineDashedMaterial({color,dashSize:.074,gapSize:.047}):new T.LineBasicMaterial({color})))
  m.geometry=geo;m.material.color.setHex(color)
  if(dash&&(changed||!geo.attributes.lineDistance)){
   if(!geo.attributes.lineDistance)geo.setAttribute('lineDistance',new T.BufferAttribute(new Float32Array(points.length),1))
   const dist=geo.attributes.lineDistance
   for(let i=1;i<points.length;i++)dist.setX(i,dist.getX(i-1)+V(...points[i]).distanceTo(V(...points[i-1])))
   dist.needsUpdate=true
  }
  m.position.set(0,0,0);m.userData.axisDash=dash?points:null
  m.userData.circle=null
  m.material.visible=!dash
  return mount(m)
 }
 const seg=(a,b,c=gold,d=false)=>line([a,b],c,d,true)
 function dot(p,text,c=gold){
  const m=slot('dot',()=>new T.Mesh(new T.SphereGeometry(.031,20,14),new T.MeshBasicMaterial({transparent:true,depthWrite:false,depthTest:false})))
  m.material.color.setHex(c);m.name='标记点';m.position.set(...p)
  // Reapply scale and layer when reusing a pooled marker.
  const axial=p[0]===0&&p[2]===0
  m.scale.setScalar(axial?1.12:1)
  m.renderOrder=axial?22:20;mount(m)
  if(text){
   let el=textCache.get(text)
   if(!el){
    el=document.createElement('span');el.className='vlabel'
    el.innerHTML=katex.renderToString(text,{throwOnError:false,strict:'ignore'})
    labels.append(el);textCache.set(text,el)
   }
   el.dataset.point=text;el.used=stamp;items.push([p,el])
  }
 }
 // Preserve index buffers and UVs, update only the changing coordinates.
 function diskGeometry(r,arc){
  const g=slot('circle',()=>new T.CircleGeometry(1,96).rotateX(PI/2))
  if(g.r===r&&g.arc===arc)return g
  g.r=r;g.arc=arc
  for(let i=0;i<=96;i++){const a=i*arc/96;g.attributes.position.setXYZ(i+1,r*cos(a),0,r*sin(a))}
  return invalidate(g)
 }
 function wall(R,r,h,arc){
  const g=slot('wall',()=>new T.CylinderGeometry(1,1,1,80,1,true))
  if(g.R===R&&g.r===r&&g.h===h&&g.arc===arc)return g
  Object.assign(g,{R,r,h,arc})
  const f=1/hypot(h,R-r)
  for(let i=0;i<=80;i++){
   const a=arc*(1-i/80),x=cos(a),z=sin(a)
   g.attributes.position.setXYZ(i,r*x,h/2,r*z).setXYZ(i+81,R*x,-h/2,R*z)
   for(const j of [i,i+81])g.attributes.normal.setXYZ(j,x*h*f,(R-r)*f,z*h*f)
  }
  return invalidate(g)
 }
 function globe(R,N,arc){
  const rows=max(8,N/2),g=slot('globe'+N,()=>new T.SphereGeometry(1,N,rows))
  if(g.R===R&&g.arc===arc)return g
  Object.assign(g,{R,arc})
  for(let i=0;i<=N;i++){
   const a=arc*i/N,x=-cos(a),z=sin(a)
   for(let j=0;j<=rows;j++){
    const t=j*PI/rows,b=sin(t),y=cos(t),k=j*(N+1)+i
    g.attributes.normal.setXYZ(k,b*x,y,b*z);g.attributes.position.setXYZ(k,R*b*x,R*y,R*b*z)
   }
  }
  return invalidate(g)
 }
 const at=(r,y,t=0,x=0)=>[x+r*cos(t),y,r*sin(t)]
 function path(fn,c=gold,dash=false,N=80){return line(Array.from({length:N+1},(_,i)=>fn(i/N)),c,dash)}
 const ring=(r,y,c=mint,x=0,arc=TAU,side=0,slope=0)=>{
  const m=path(u=>at(r,y,u*arc,x),c,false,96)
  m.material.visible=false
  m.userData.circle={r,y,x,arc,side,slope};return m
 }
 // Orthographic view. Solve n · view = 0 for the conical wall, then
 // clip the visible and hidden intervals to the generated sweep.
 const curvePoint=V(),direction=V()
 world.userData.curveRevision=0
 world.userData.curves=(project,stroke,id)=>{
  const d=direction.copy(cam.position).normalize(),az=Math.atan2(d.z,d.x)
  const xy=p=>project(curvePoint.set(...p).applyMatrix4(root.matrixWorld))
  const ink=id==='dark'?'#e6f6ff':id==='paper'?'#263f55':'#173650'
  for(const m of root.children){
   const {circle,axisDash}=m.userData
   if(axisDash){stroke(axisDash.map(xy),ink,2,.97,6,true);continue}
   if(!circle)continue
   const {r,y,x,arc,side,slope,z=0}=circle,cut=[0,arc]
   const ratio=-slope*d.y/max(1e-12,hypot(d.x,d.z))
   if(side*d.y<=0&&abs(ratio)<1)for(const sign of [-1,1]){
    const a=(az+sign*Math.acos(ratio)+TAU)%TAU
    if(a>0&&a<arc)cut.push(a)
   }
   cut.sort((a,b)=>a-b)
   for(let j=1;j<cut.length;j++){
    const a=cut[j-1],b=cut[j],t=(a+b)/2,N=max(2,Math.ceil((b-a)*24))
    const visible=side*d.y>0||d.x*cos(t)+d.z*sin(t)+slope*d.y>=0
    stroke(Array.from({length:N+1},(_,i)=>xy([x+r*cos(a+(b-a)*i/N),y,z+r*sin(a+(b-a)*i/N)])),ink,visible?2.2:1.8,.96,visible?0:6,id==='dark')
   }
  }
 }
 function poly(pts,c=gold,o=.42,name='截面'){
  let xyz=[];for(let i=1;i<pts.length-1;i++)xyz.push(...pts[0],...pts[i],...pts[i+1])
  const geo=surface('poly',xyz)
  face(geo,c,o,name);line([...pts,pts[0]],c)
 }
 function disk(r,y,c=mint,x=0,arc=TAU,op=.35,side=0,slope=0){
  if(r<1e-6)return
  const g=diskGeometry(r,arc)
  face(g,c,op,'圆面').position.set(x,y,0);ring(r,y,c,x,arc,side,slope)
 }
 function solid(R,r,h,x=0,y=0,c=mint,arc=TAU,op=.36,caps=true){
  const u=max(.00001,arc)
  const g=wall(R,r,h,u)
  face(g,c,op,r===0?'圆锥侧面':r===R?'圆柱侧面':'圆台侧面').position.set(x,y+h/2,0)
  const slope=(R-r)/max(h,1e-8)
  if(caps){disk(R,y,blue,x,u,.28,-1,slope);disk(r,y+h,c,x,u,.42,1,slope)}
  else if(caps!==null){if(R)ring(R,y,blue,x,u,-1,slope);if(r)ring(r,y+h,c,x,u,1,slope)}
  for(let j=0;j<8;j++)line([at(R,y,u*j/8,x),at(r,y+h,u*j/8,x)],0x47879b)
  seg(at(R,y,u,x),at(r,y+h,u,x),gold)
 }
 function ball(R,x=0,y=0,arc=TAU,op=.28,N=56){
  const g=globe(R,N,max(arc,.001))
  face(g,blue,op,'球面').position.set(x,y,0)
  path(a=>[x-R*cos(a*arc),y,R*sin(a*arc)],mint)
  for(let j=0;j<=6;j++)path(a=>[x-R*sin(PI*a)*cos(j*arc/6),y+R*cos(PI*a),R*sin(PI*a)*sin(j*arc/6)],j===6?gold:0x518fb1,false,48)
 }
 function axis(h,r=1){
  seg([0,-.24,0],[0,h+.32,0],white,true)
  dot([0,0,0],'O');dot([0,h,0],r?"O'":'S')
 }
 const num=x=>Number(x.toFixed(2))
 function classify(R,r,h){
  const l=hypot(R-r,h)
  return {l,area:PI*(R*R+r*r+(R+r)*l),vol:PI*h*(R*R+R*r+r*r)/3}
 }
 self.measure=classify
 function renderFrame(f){
  world.userData.curveRevision++
  frame=f
  start(f.lesson.id);root.position.set(0,0,0);readout=''
  const {lesson:L,params:t,kind:k}=f,{n}=L,{p,prop,stage:j}=t
  let {R,H,tab}=t,r=R*t.ratio
  const isQ=L.type==='solution'
  if(n===15){R=1.8;H=2.4}
  if(n===16){R=1.1;H=3.3}
  if(n===17||n===19){R=1.7;H=R*TAU*2/(n===17?12:16)}
  if(n===29){R=1.6;H=.8*sqrt(5)}
  if(n===30){R=1;H=sqrt(8)}
  if(n===31){R=H=1.8}
  if(n===44){R=1.8;r=.9;H=.9*sqrt(8)}
  if(n===45){R=2.1;r=1.4;H=1.4}
  if(n===46){R=1.85;r=.85;H=sqrt(8)}
  if(n===43&&j)tab=[0,1,0,2][j]
  if(n===54&&prop>=0)tab=prop===2?3:0
  if(n===25&&prop>=0)tab=prop
  if(n===9||n===24)if(prop>=0)tab=prop===1?1:0
  let size=0
  function dims(a,b,h){
   const v=classify(a,b,h)
   if(!isQ)readout=(b===a?'圆柱':b===0?'圆锥':'圆台')+'　S '+num(v.area)+'　V '+num(v.vol)
  }
  const demo=t.demo
  let fixed=null
  if(t.waiting&&(n===54||n===57)){ball(R);fixed=[0,R*1.08,-R]}else if(t.opening){
   if(n===49){ball(R);fixed=[0,R*1.08,-R]}
   else{solid(R,n===3?R:n===20?0:r,H);fixed=[H/2,hypot(R,H/2)]}
  }else if(n===5&&t.curve){
   // A meridian with both ends on the axis closes after one turn.
   const point=(u,v)=>at(R*sin(PI*u)*(.8+.2*sin(TAU*u)),H*u,p*TAU*v)
   const xyz=[]
   for(let i=0;i<36;i++)for(let j=0;j<48;j++){
    const A=point(i/36,j/48),B=point((i+1)/36,j/48)
    const C=point((i+1)/36,(j+1)/48),D=point(i/36,(j+1)/48)
    xyz.push(...A,...B,...C,...A,...C,...D)
   }
   if(p>0)face(surface('meridian',xyz),mint,.42,'旋转面')
   for(let j=0;j<8;j++)path(u=>point(u,j/8),blue)
   for(const u of [.25,.5,.75])path(v=>point(u,v),mint)
   line(Array.from({length:61},(_,i)=>point(i/60,1)),gold,false,true)
   seg([0,-.3,0],[0,H+.3,0],white,true);size=hypot(R,H/2)
  }else if(demo==='cutDemo'){
   // At polar angle a the generator is (R cos a,0,R sin a) to (0,H,0).
   // Intersect it with y = h + x tan(tilt).
   const h=H*t.level/100,m=Math.tan(t.tilt*PI/180),gap=.36*H*p
   const color=t.tilt?pink:mint,N=96,S=[0,H+gap,0],lo=[],hi=[],lower=[],upper=[]
   for(let i=0;i<=N;i++){
    const a=TAU*i/N,b=at(R,0,a),u=(H-h)/(H+m*b[0])
    const P=[u*b[0],H*(1-u),u*b[2]],Q=[P[0],P[1]+gap,P[2]]
    lo.push(P);hi.push(Q)
    if(i){
     const prev=at(R,0,TAU*(i-1)/N)
     lower.push(...prev,...lo[i-1],...b,...b,...lo[i-1],...P)
     upper.push(...hi[i-1],...S,...Q)
    }
    if(i%12===0&&i<N){line([b,P],0x4d8499);line([Q,S],0x46728a)}
   }
   face(surface('lowerCut',lower),mint,.28,'下段侧面')
   face(surface('upperCut',upper),blue,.24,'上段侧面')
   disk(R,0,blue)
   poly(lo.slice(0,-1),color,.62,'截面')
   if(gap>.0001)poly(hi.slice(0,-1),color,.42,'上段截口')
   seg([0,0,0],S,white,true);seg(lo[0],lo[N/2],color)
   dot([0,0,0],'O');dot([0,h,0],'P');dot(S,'S')
   if(t.tilt)line([[-R,h,0],[R,h,0]],gold,true)
   readout=t.tilt?'斜截 '+t.tilt+'° · 非圆台':'平行截 · 圆台'
   fixed=[H*.65,hypot(R,.71*H)]
  }else if(demo==='pair'){
   r=n===10?R:R*t.ratio
   solid(R,r,H,0,0,mint,TAU,.22)
   const A=at(R,0),B=at(r,H,PI*p),D=at(r,H)
   axis(H,r);seg(A,B,p?pink:gold);dot(A,'A');dot(B,'B')
   seg([0,0,0],A,white,true);seg([0,H,0],B,white,true)
   if(p>0)line([A,D],gold,true)
   if(n!==10){const apex=[0,H*R/(R-r),0];line([D,apex],gold,true);line([at(r,H,PI),apex],blue,true);dot(apex,'S')}
   readout=(p?'非母线 · ':'母线 · ')+ +(p*180).toFixed(1)+'°'
  }else if(['hyp','leg','straight','lean'].includes(demo)){
   r=demo==='leg'||demo==='hyp'?0:R*t.ratio
   const inclined=demo==='hyp'||demo==='lean',a=TAU*p
   // Express both ends of the opposite side in axial and radial coordinates.
   const delta=R-r,L=inclined?hypot(H,delta):H
   const x=inclined?R*H/L:R,z=inclined?r*H/L:r
   const u=inclined?R*delta/L:0,v=L+(inclined?r*delta/L:0)
   const O=[0,0,0],S=[0,L,0],A=at(x,u,a),B=at(z,v,a)
   if(u>0)solid(0,x,u,0,0,blue,a,.34,false)
   solid(x,z,v-u,0,u,mint,a,.32,false)
   if(!inclined){disk(x,0,blue,0,a,.35,-1,(x-z)/L);if(z)disk(z,L,mint,0,a,.35,1,(x-z)/L)}
   if(v>L)solid(0,z,v-L,0,L,pink,a,.66,false)
   poly(r?[O,A,B,S]:[O,A,S],gold,.66,'生成图形')
   seg(O,S,white,true);dot(O,'O');dot(S,"O'");dot(A,'A');if(r)dot(B,'B')
   if(demo==='hyp')disk(x,u,gold,0,a,.24)
   readout=({leg:'圆锥',hyp:'共底双锥',lean:'斜腰 · 锥形凹口',straight:'圆台'})[demo]+' '+Math.round(p*360)+'°'
   fixed=[v/2,hypot(x,v/2)]
  }else if(demo==='arcArea'||demo==='arcOnly'){
   const a=p*TAU
   ball(R,0,0,a)
   const profile=b=>Array.from({length:61},(_,i)=>[-R*sin(PI*i/60)*cos(b),R*cos(PI*i/60),R*sin(PI*i/60)*sin(b)])
   if(demo==='arcArea'){
    poly(profile(a),gold,.7,'半圆面')
    if(p>0&&p<1)poly(profile(0),blue,.35,'起始半圆面')
   }else line(profile(a),gold)
   dot([0,R,0],'A');dot([0,-R,0],'B');dot([0,0,0],'O');seg([0,-R,0],[0,R,0],white,true)
   readout=(demo==='arcArea'?'半圆面':'半圆弧')+' '+Math.round(p*360)+'°'
   fixed=[0,R*1.08,-R]
  }else if(k==='cover'){
   solid(1,1,2.2,-1.6,1.1);solid(1.13,0,2.35,1.55,1.1,blue)
   solid(1.08,.54,1.85,-1.6,-1.65,gold);ball(1.09,1.55,-.57)
   ;[[-1.6,1.1,'圆柱'],[1.55,1.1,'圆锥'],[-1.6,-1.65,'圆台'],[1.55,-1.65,'球']].forEach(([x,y,v])=>dot([x,y,0],'\\text{'+v+'}'))
  }else if(k==='compare'){
   const g=slot('pent',()=>new T.CylinderGeometry(1.14,1.14,2.4,5))
   face(g,blue,.53,'五棱柱').position.set(-1.6,1.2,0)
   for(let i=0;i<5;i++){const a=(i)=>at(1.14,0,PI/2+i*TAU/5,-1.6),A=a(i),B=a(i+1);poly([A,B,[B[0],2.4,B[2]],[A[0],2.4,A[2]]],prop===0?gold:blue,.14)}
   if(prop===1||window.zxDraft?.renderOnly)solid(1.1,1.1,2.4,1.6)
  }else if(k.startsWith('spin')&&k!=='spinS'){
   r=k==='spinC'?R:k==='spinK'?0:r
   const a=p*TAU,A=[0,0,0],B=[0,H,0],P=at(R,0,a),Q=at(r,H,a)
   solid(R,r,H,0,0,mint,a);poly([A,P,Q,B],gold,.65,'生成图形');axis(H,r)
   seg(A,P,pink);if(r)seg(B,Q,pink)
   dot(P,'A');if(r)dot(Q,'B')
   size=hypot(R,H/2)
   readout='转角　'+Math.round(p*360)+'°'
  }else if(['netC','netF','netK','pathC','ant'].includes(k)){
   r=k==='netC'||k==='pathC'?R:k==='netF'?r:0
   const l=hypot(H,R-r),b=(R-r)/l,u=p===1?b:1-p*(1-b),c=sqrt(max(0,1-u*u))
   // Isometric rolling. Each ruling has length l, each parallel keeps its arc length.
   function sheet(a,v){
    const rad=R-v*(R-r),t=(a-.5)*TAU
    if(u<1e-7)return [R*t,l*v,0]
    const x=rad*sin(u*t)/u,z=rad*(cos(u*t)-1)/u
    const q=b/u,w=sqrt(max(0,1-q*q))
    return [x,l*v-z*q,z*w]
   }
   // Generator derivative in the bend plane points inward.
   const pts=[]
   for(let i=0;i<96;i++){
    const a=i/96,b=(i+1)/96
    pts.push(...sheet(a,0),...sheet(b,0),...sheet(a,1),...sheet(a,1),...sheet(b,0),...sheet(b,1))
   }
   const g=surface('net',pts);face(g,mint,.5,'展开中的侧面')
   const cylinder=k==='netC'||k==='pathC'
   if(cylinder&&p===0){
    // sheet() closes around (0,y,-R). Keep one silhouette per rim.
    for(const side of [-1,1]){
     const y=side>0?H:0,color=side>0?mint:blue
     face(diskGeometry(R,TAU),color,side>0?.42:.28,'圆面').position.set(0,y,-R)
     const rim=ring(R,y,color,0,TAU,side)
     rim.position.z=-R;rim.userData.circle.z=-R
    }
   }else{
    path(a=>sheet(a,0),gold);path(a=>sheet(a,1),blue)
    if(cylinder&&(n===13||p<.24)){
     // Lift and fade the bases, or hinge them at the midpoint. Only the
     // surface-area lesson keeps the two bases in the final net.
     const keep=n===13,q=min(1,p/(keep?.68:.24)),t=q*q*(3-2*q)
     for(const side of [-1,1]){
      const y=side>0?H:0,color=side>0?mint:blue,angle=keep?side*t*PI/2:0
      const cap=face(diskGeometry(R,TAU),color,(side>0?.42:.28)*(keep?1:1-t),'圆面')
      cap.rotation.x=angle
      cap.position.set(0,y+R*sin(angle)+(keep?0:side*.12*R*sin(PI*t)),-R*cos(angle))
      if(keep)path(a=>[R*cos(a*TAU),y+R*(1-sin(a*TAU))*sin(angle),-R*(1-sin(a*TAU))*cos(angle)],color,false,96)
     }
    }
   }
   for(let i=0;i<=12;i++)line([sheet(i/12,0),sheet(i/12,1)],i%12?0x68a6ad:white)
   if(k==='pathC'){
    let fraction=n===17?.5:.25
    const A=sheet(0,1),C=sheet(fraction,0)
    dot(A,n===17?'A':'M');dot(C,n===17?'C':'N')
    if(n===17){dot(sheet(0,0),'B');dot(sheet(.5,1),'D')}
    if(n===17&&p<.01)poly([A,sheet(0,0),C,sheet(fraction,1)],blue,.15)
    if(n===19&&p<.01){const center=sheet(.25,0);const o=[0,0,-R];seg(o,center,pink);seg(o,sheet(0,0),white)}
    if(j>=2||p>.03)path(a=>sheet(a*fraction,1-a),pink)
   }else if(k==='ant'){
    dot(sheet(0,0),'P');if(p>.01)dot(sheet(1,0),"P'");dot(sheet(.5,1),'O')
    // The straight chord of the unrolled sector is pulled back along its polar angle.
    if(j||p>.01)path(a=>sheet(a,1-cos(PI/3)/cos((a-.5)*TAU/3)),pink)
   }else{
    dot(sheet(0,0),'A');dot(sheet(0,1),r?'B':'S')
    if(p>.1)dot(sheet(1,0),"A'")
    if(!isQ)readout='母线 '+num(l)+'　弧长 '+num(TAU*R)
   }
  }else if(k==='layers'||k==='ratio'){
   const X=1.33*R,h=H*p,a=R*sqrt(PI)
   solid(R,k==='ratio'?0:R,H,X,0,mint,TAU,.18)
   if(k==='layers'){
    const box=face(slot('cube',()=>new T.BoxGeometry()),blue,.28,'等底面积长方体');box.scale.set(a,H,a);box.position.set(-X,H/2,0)
    poly([[-X-a/2,h,-a/2],[-X+a/2,h,-a/2],[-X+a/2,h,a/2],[-X-a/2,h,a/2]])
   }else{solid(R,R,H,-X,0,blue,TAU,.18);disk(R,h,gold,-X)}
   disk(k==='ratio'?R*(1-p):R,h,gold,X)
   readout=k==='ratio'?'截面积比　'+num((1-p)**2)+' : 1':'等面积　'+num(PI*R*R)
  }else if(k==='double'&&tab===0||k==='skew'&&tab===3){
   const a=H*H/(H*H+R*R),h=hypot(H,R),q=H*R/h
   solid(0,q,h*a,0,0,blue,TAU*p);solid(q,0,h*(1-a),0,h*a,mint,TAU*p)
   poly([[0,0,0],at(q,h*a,TAU*p),[0,h,0]],gold)
  }else if(k==='trap'&&tab===0){
   solid(0,1,1,0,0,blue,TAU*p);solid(1,1,2,0,1,mint,TAU*p);solid(1,0,1,0,3,blue,TAU*p)
   poly([[0,0,0],at(1,1,TAU*p),at(1,3,TAU*p),[0,4,0]])
  }else if(k==='cut'||k==='extend'||k==='trap'&&tab===1){
   const h=k==='extend'?H:H*(.16+.68*p),full=k==='extend'?H/(1-t.ratio):H,q=R*(1-h/full)
   solid(R,q,h)
   const gap=k==='extend'?0:.32
   if(k==='extend'&&p>0){
    const top=q*(1-p),height=(full-h)*p
    solid(q,top,height,0,h,blue,TAU,.28,false)
    if(top>0)ring(top,h+height,gold)
   }else if(k!=='extend')solid(q,0,full-h,0,h+gap,blue,TAU,.28,false)
   disk(q,h,gold);axis(h);dot([0,full+gap,0],'S')
   line([[R,0,0],[0,full+gap,0]],gold,true)
   if(!isQ)readout='上底 '+num(q)+'　台高 '+num(h)
  }else if(k==='combo'){
   const g=1.35*p
   const separated=tab===0&&g>0
   solid(1.5,1.5,2.8,0,0,blue,TAU,.3,separated)
   if(!separated)face(diskGeometry(1.5,TAU),blue,.28,'圆面')
   if(tab===0)solid(1.5,0,1.9,0,2.8+g,gold,TAU,.5,separated?true:null)
   else{solid(0,1.5,2,0,.8,gold,TAU,.32,null);if(p>.01)solid(0,1.5,2,0,.8+p*3.5,pink,TAU,.22)}
   readout=tab?'挖孔　柱 − 锥':'拼接　柱 + 锥'
  }
  else if(['S','spinS','earth','surface','mesh','section','inscribe'].includes(k)){
   const O=[0,0,0],a=k==='spinS'?TAU*p:TAU
   if(k==='mesh'){
    const m=1+Math.round(p*6),g=slot('ico'+m,()=>new T.IcosahedronGeometry(1,m-1))
    face(g,mint,.28,'球面分割').scale.setScalar(R)
    mount(slot('wire'+m,()=>new T.LineSegments(new T.WireframeGeometry(g),new T.LineBasicMaterial({color:0x76d5cd})))).scale.setScalar(R)
    let v=g.attributes.position,pts=[0,1,2].map(i=>V().fromBufferAttribute(v,i).multiplyScalar(R).toArray())
    poly(pts,gold,.85);for(let pt of pts)seg(O,pt)
    readout='三角面片　'+v.count/3
   }else ball(R,0,0,a)
   dot(O,'O')
   if(k==='spinS'||k==='S'){
    seg([0,-R,0],[0,R,0],white);dot([0,R,0],'A');dot([0,-R,0],'B')
    const B=[-R*cos(a),0,R*sin(a)]
    if(k==='S'||prop!==0)seg(O,B,pink);dot(B,'P')
    if(k==='spinS'&&tab===1)poly(Array.from({length:61},(_,i)=>[-R*sin(PI*i/60)*cos(a),R*cos(PI*i/60),R*sin(PI*i/60)*sin(a)]),gold)
    if(k==='spinS')readout='转角　'+Math.round(p*360)+'°'
   }else if(k==='inscribe'||k==='section'&&tab===3){
    solid(R,R,2*R,0,-R,mint,TAU,.13)
    const angle=k==='inscribe'?PI*(1-p):0
    poly([at(R,-R,angle),at(R,-R,angle+PI),at(R,R,angle+PI),at(R,R,angle)],gold,.25*(k==='inscribe'?p:1))
    if(k==='inscribe'&&p>0&&p<1){
     path(u=>at(R*cos(u*TAU),R*sin(u*TAU),angle),pink)
     seg(at(R,-R,angle),at(R,R,angle),pink);seg(at(R,-R,angle+PI),at(R,R,angle+PI),pink)
    }
    path(a=>[R*cos(a*TAU),R*sin(a*TAU),0],gold)
    seg([0,-R,0],[0,R,0],pink);seg(O,[R,0,0]);dot([0,R,0],'A');dot([0,-R,0],'B')
   }else if(k==='section'||k==='earth'){
    const d=R*(k==='earth'?sin(p*PI/2):p),q=sqrt(max(0,R*R-d*d)),A=[q,d,0],B=[0,d,0]
    disk(q,d,gold);seg(O,A,pink);seg(O,B,gold,true);seg(B,A)
    if(k==='earth'){ring(R,0,white);seg(O,[R,0,0],white);path(a=>[.4*R*cos(a*p*PI/2),.4*R*sin(a*p*PI/2),0],gold)}
    if(d>.01)dot(B,"O'");if(q>.01)dot(A,'P')
    if(!isQ)readout=q<.001?'相切 · 一个点':'球心距 '+num(d)+'　截面半径 '+num(q)
   }else if(k==='surface'){
    for(let i=0;i<4;i++)disk(R,(i-1.5)*R*.9*p,gold,2.7*R*p,TAU,.4)
    readout='球面积　'+num(4*PI*R*R)
   }
   size=k==='surface'?0:R*1.08
  }else if(k==='lamp'){
   R=1.3;H=R*sqrt(35)
   const A=[0,0,-R],B=[0,0,R],O=[R/2,H/2,0],S=[0,H,0]
   solid(R,0,H,0,0,blue,TAU,.2)
   const pt=t=>[R*(1-t*t)/2,H*(1-t*t)/2,t*R]
   path(f=>pt(-1+2*f*p),gold)
   if(p>0&&p<1){
    const dotMesh=face(slot('focus',()=>new T.SphereGeometry(.105,16,12)),gold,1,'截线动点')
    dotMesh.position.set(...pt(-1+2*p))
    const v=pt(-1+2*p);seg([0,0,v[2]],v,pink)
   }
   poly([A,B,[R*.55,H*.55,R],[R*.55,H*.55,-R]],mint,.22,'投影平面')
   seg(O,[0,0,0],pink);seg(A,B);seg([-R,0,0],[R,0,0],white,true)
   for(let [pt,name] of [[O,'O'],[S,'S'],[A,'A'],[B,'B'],[[0,0,0],'C'],[[-R,0,0],'D'],[[R,0,0],'E']])dot(pt,name)
   if(j>2){seg(S,[-R,0,0]);seg(S,[R,0,0])}
  }else if(k==='dihedral'){
   R=2;r=1;H=sqrt(3)
   solid(R,r,H,0,0,mint,TAU,.17)
   const A=[-2,0,0],B=[0,0,2],C=[2,0,0],E=[0,H,-1],F=[0,H,1],G=mid(E,C),J=mid(F,B),M=mid(F,C),K=[0,0,1],U=[.5,0,1.5]
   for(let [a,b] of [[A,C],[A,B],[B,C],[E,F],[F,B],[E,C],[G,J]])seg(a,b,white)
   for(let [v,t] of [[A,'A'],[B,'B'],[C,'C'],[E,'E'],[F,'F'],[G,'G'],[J,'H']])dot(v,t)
   if(j===1||j===2){dot(M,'M');poly([G,M,J],gold,.7);poly([A,B,C],blue)}
   if(j>=3){dot(K,'K');dot([0,0,0],'O');seg(F,K,pink,true);poly([F,B,C],blue)}
   if(j>=4){dot(U,'T');poly([F,K,U],gold,.75)}
  }else{
   if(['C','sliceC','abc','skew'].includes(k))r=R
   if(['K','sliceK','pac','double'].includes(k)||k==='skew'&&tab===2)r=0
   if(k==='morph')r=R*p
   const a=[R,0,0],b=[r,H,0],O=[0,0,0],P=[0,H,0]
   solid(R,r,H,0,0,mint,TAU,prop===1?.55:.28)
   if(![6,8,9,10,21,23,24,36,37].includes(n))dims(R,r,H)
   if(k==='abc'){
    const A=at(R,0,2*PI/3),B=[-R,0,0],C=a
    for(const [v,name] of [[A,'A'],[B,'B'],[C,'C']]){dot(v,name);dot([v[0],H,v[2]],name+'_1')}
    poly([B,C,b,[-R,H,0]],blue);seg(A,[A[0],H,A[2]],pink)
    if(j!==2)poly([A,B,C],gold)
   }else if(k==='pac'){
    const A=a,C=[-R,0,0],B=at(R,0,2*PI/3)
    for(const [v,name] of [[P,'P'],[A,'A'],[B,'B'],[C,'C'],[O,'O']])dot(v,name)
    poly([P,A,C],blue,j===2?.68:.16);poly([P,A,B],gold,j>=3?.65:.14);seg(P,O,white,true)
   }else{
    axis(H,r);seg(O,a,white);if(r>0)seg(P,b,white)
    if(k.startsWith('slice')&&tab===1){
     const angle=PI*p,A=at(R,0,angle),B=at(R,0,angle+PI),C=at(r,H,angle),D=at(r,H,angle+PI)
     poly(r?[A,B,D,C]:[A,B,C],gold,.55,'轴截面')
     seg(A,B,pink);seg(A,C);seg(B,D);if(r)seg(C,D,pink)
     readout='轴截面转角 '+num(180*p)+'°'
    }else if(k.startsWith('slice')&&tab===0){
     const h=H*p,q=R+(r-R)*p;disk(q,h,gold,0,TAU,.7);seg([0,h,0],[q,h,0])
     readout='截高 '+num(h)+'　截面半径 '+num(q)
    }else if(k==='double'&&tab===2){
     path(x=>{let z=TAU*x,y=(.45+.25*cos(z))/(1+.25*cos(z));return at(R*(1-y),H*y,z)},pink)
    }else if(k==='skew'&&tab<2||k==='trap'){
     const Q=at(r,H,PI*p);dot(a,'A');dot(Q,'B');seg(a,Q,p>=.001?pink:gold)
    }else if(k==='axF'||k.startsWith('slice')||k==='morph'||prop===2){
     if(k==='axF'){
      const angle=PI*(1-p),A=at(R,0,angle),B=at(R,0,angle+PI),C=at(r,H,angle),D=at(r,H,angle+PI)
      poly([A,B,D,C],blue,.2+.4*p,'轴截面')
      seg(A,C,gold);seg(B,D,gold);seg(A,B,pink);seg(C,D,pink)
     }else poly([[-R,0,0],a,b,[-r,H,0]],blue,.3)
     seg([r,0,0],b,pink,true);seg([r,0,0],a,gold)
     if(r!==R&&r>0)dot([r,0,0],'D')
    }
    if(k==='morph')readout=(r===R?'圆柱':r===0?'圆锥':'圆台')+'　r '+num(r)+'　S '+num(classify(R,r,H).area)+'　V '+num(classify(R,r,H).vol)
    if(prop===0&&['C','K','F'].includes(k))seg(O,P,pink)
    if(prop===1)ring(R,0,pink)
   }
  }
  finish()
  let rad=0,low=0
  if(fixed){
   root.position.y=-fixed[0];rad=fixed[1];low=fixed[2]??0
  }else if(k.startsWith('spin')){
   root.position.y=k==='spinS'?0:-H/2;rad=size;low=k==='spinS'?-R:-.24
   items.sort(([a],[b])=>hypot(a[0],a[2])-hypot(b[0],b[2]))
  }else if(k==='section'&&tab!==3||k==='earth'){
   rad=R*1.08;low=-R
  }else if(['sliceC','sliceK','morph'].includes(k)){
   rad=hypot(R,H/2)+.12;root.position.y=-H/2;low=-.24
  }else{
   const bounds=new T.Box3().setFromObject(root),center=bounds.getCenter(V()),tmp=V()
   low=bounds.min.y;root.position.copy(center).multiplyScalar(-1)
   let r2=0
   for(const m of root.children){
    const v=m.geometry.attributes.position
    for(let i=0;i<v.count;i++)r2=max(r2,tmp.fromBufferAttribute(v,i).applyMatrix4(m.matrixWorld).distanceToSquared(center))
   }
   rad=sqrt(r2)
  }
  if(k==='combo'&&tab===1){root.position.y=-3.15;rad=3.58}
  if(k==='trap'&&tab===0){root.position.set(0,-2,0);rad=2.35}
  if(!fixed&&k==='double'&&tab===0){root.position.set(0,-hypot(R,H)/2,0);rad=hypot(R,H)*.63}
  fit=max(.8,rad)*1.44
  grid.position.y=low+root.position.y-.18
  if(t.waiting)readout=""
  hud.classList.toggle("oblique",demo==="cutDemo"&&t.tilt>0)
  if(hud.hidden!==!readout)hud.hidden=!readout
  if(readout&&readout!==lastStamp){
   const title=document.getElementById('hud-tele-title')
   if(title.firstChild?.nodeType===3)title.firstChild.data=readout
   else title.textContent=readout
   lastStamp=readout
  }
  if(previousFit!==fit){previousFit=fit;resize()}
  dirty=true
 }
 return self
}

