(() => {
 const [,base,id]=location.pathname.match(/^(.*\/)lesson\/([^/]+)\//)
 const prefix=window.zxPrefix='zx:'+base+':'+id+':'
 const notify=type=>parent.postMessage({type,id,dock:true,documentId:window.zxDraft?.documentId,lesson:window.zxDraft?.lesson},location.origin)

;((root,factory)=>{
 const api=factory()
 if(typeof module==='object'&&module.exports)module.exports=api
 else root.zxGeometry=api
})(globalThis,()=>{
'use strict'
const names=Object.freeze('三角形 矩形 圆 椭圆 平面坐标系 正方体 长方体 四面体 线段 射线 直线 箭头 虚线 正方形 平行四边形 梯形 数轴 空间坐标系 棱柱 棱锥 圆柱 圆锥 球'.split(' '))
const finite=Number.isFinite
function check(ok){if(!ok)throw new TypeError('Invalid geometry v1')}
function vec(p,n=2){
 check(Array.isArray(p)&&p.length===n&&Array.from(p).every(finite))
 return [...p]
}
function list(a,n,dim){
 check(Array.isArray(a)&&a.length===n)
 return Array.from(a,p=>vec(p,dim))
}
function shape(x,keys){
 check(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>keys.includes(k)))
}

const dot=(a,b)=>a.reduce((r,v,i)=>r+v*b[i],0)
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
function figure(s){
 shape(s,['id','k','o','a','w','h','d','M','faces','v','origin','tick','numbers','n','bias','labels'])
 const {id,k,a,w,h,d,faces,tick,numbers,n,bias,labels=false}=s
 check((Number.isSafeInteger(id)&&id>0)||(typeof id==='string'&&/^[a-zA-Z0-9_-]{1,96}$/.test(id)))
 check(Number.isInteger(k)&&k>=0&&k<names.length)
 check([a,w,h,d,tick,bias].every(finite)&&w>0&&h>0&&d>0&&tick>=16&&tick<=60)
 check([faces,numbers,labels].every(v=>typeof v==='boolean')&&Number.isInteger(n)&&n>=3&&n<=10)
 const M=list(s.M,3,3)
 for(let i=0;i<3;i++)for(let j=0;j<=i;j++)check(Math.abs(dot(M[i],M[j])-Number(i===j))<1e-6)
 const v=linear(k)?list(s.v,2,2):k===0?list(s.v,3,2):list(s.v,4,3)
 const [A,B,C,D]=v
 if(linear(k))check(Math.hypot(...sub(A,B))>0)
 if(k===0)check(Math.abs(cross([...sub(B,A),0],[...sub(C,A),0])[2])>0)
 if(k===7)check(Math.abs(dot(cross(sub(B,A),sub(C,A)),sub(D,A)))>0)
 if([2,5,13].includes(k))check(w===h&&(k!==5||h===d))
 return {id,k,o:vec(s.o),a,w,h,d,M,faces,v,origin:vec(s.origin),tick,numbers,n,bias,labels}
}
// Defaults and rotations from geometry-full-v2. Placement belongs to the host.
const linear=k=>k>=8&&k<=12
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,t)=>a.map(x=>x*t),rot=([x,y],a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]
function spin([x,y,h],a,b){let [X,Z]=rot([x,h],a),[Y,D]=rot([y,Z],b);return [X,Y,D]}
function initial(k){
 if(k===18||k===19)return [[1,0,0],[0,1,0],[0,0,1]].map(v=>spin(v,k===18?.30:.09,k===18?-.325:-.31))
 if(k===17)return [[0,0,1],[1,0,0],[0,-1,0]]
 if(k===5||k===6)return [[1,0,0],[0,1,0],[0,0,1]]
 if(k===22)return [[1,0,0],[0,1,0],[0,0,1]].map(v=>spin(v,0,-Math.asin(42/148)))
 return [[1,0,0],[0,1,0],[0,0,1]].map(p=>spin(p,-.58,k>=18&&k<=21?-.39:.39))}
function create(k,id,o,f=1){
 check(Number.isInteger(k)&&k>=0&&k<23&&finite(f)&&f>0)
 let w=[105,115,89,122,135,69,90,90,100,100,100,100,100,85,99,110,145,154,85,98,83,94,105][k],h=[85,78,89,73,104,69,57,90,1,1,1,1,1,85,74,76,1,158,70,90,91,92,105][k]
 let v=linear(k)?[[-102,24],[102,-24]]:k===0?[[0,-92],[-110,82],[100,82]]:[[0,-112,0],[-97,60,-58],[97,60,-58],[0,60,112]]
 const sel={id,k,o,a:0,w:w*f,h:h*f,d:(k===5?69:k===17?124:48)*f,M:initial(k),faces:true,v:v.map(p=>mul(p,f)),origin:k===4?mul([-35,24],f):[0,0],tick:k===17?42:30,numbers:true,n:k===19?6:5,bias:k===14?46:0}
 if(k===17)Object.assign(sel,{w:310*f,h:245*f,d:175*f,o})
 if(k===5)sel.w=sel.h=sel.d=104*f
 if(k===6)Object.assign(sel,{w:137*f,h:81*f,d:111*f})
 if(k===18||k===19){sel.w=(k===18?132:145)*f;sel.h=(k===18?74:91)*f}
 if(k===22){sel.w=138*f;sel.faces=false}
 return figure(sel)
}
function layer(scope,frame,fig=[]){
 check(scope==='black'||scope==='notebook')
 if(scope==='black'){frame=vec(frame);check(frame.every(v=>v>0))}
 else check(frame===null)
 check(Array.isArray(fig))
 const ids=new Set()
 return {version:1,scope,frame,fig:Array.from(fig,item=>{
  const s=figure(item),key=String(s.id)
  check(!ids.has(key));ids.add(key);return s
 })}
}
function decode(raw,expected){
 const v=typeof raw==='string'?JSON.parse(raw):raw
 shape(v,['version','scope','frame','fig'])
 check(v.version===1&&Array.isArray(v.fig)&&(expected===undefined||expected===v.scope))
 return layer(v.scope,v.frame,v.fig)
}
const encode=v=>JSON.stringify(decode(v))
function translate(s,delta){return figure({...s,o:add(vec(s.o),vec(delta))})}
// Document -> CSS client or PDF user space. Never include devicePixelRatio in client coordinates.
function transform([left,top],[sx,sy],[x,y]=[0,0]){
 check([left,top,sx,sy,x,y].every(finite)&&sx>0&&sy>0)
 return Object.freeze({sx,sy,
  toView:p=>{const [u,v]=vec(p);return vec([left+(u-x)*sx,top+(v-y)*sy])},
  toDoc:p=>{const [u,v]=vec(p);return vec([x+(u-left)/sx,y+(v-top)/sy])},
  matrix:Object.freeze([sx,0,0,sy,left-x*sx,top-y*sy])})
}
function black(frame,{left,top,width,height}){
 const [w,h]=vec(frame);check(w>0&&h>0)
 return transform([left,top],[width/w,height/h])
}
function notebook({x,y},scale,{left,top}){
 return transform([left,top],[scale,scale],[x,y])
}
function effective({geometry,strokes=[],marks=[],visible=()=>true,inkVisible}){
 if(geometry!==undefined&&decode(geometry).fig.length)return true
 if(marks.some(m=>typeof m?.text==='string'&&m.text.trim()))return true
 if(strokes.some(s=>typeof s?.text==='string'&&s.text.trim()&&visible(s)))return true
 if(inkVisible!==undefined){check(typeof inkVisible==='boolean');return inkVisible}
 for(let i=strokes.length-1;i>=0;i--){
  const s=strokes[i]
  if(!s||!visible(s))continue
  if(s.clear)break
  if(s.erase||s.tool==='erase')continue
  const p=s.p??s.points
  if(Array.isArray(p)&&p.some(q=>Array.isArray(q)&&finite(q[0])&&finite(q[1])))return true
 }
 return false
}
return Object.freeze({version:1,names,create,figure,layer,encode,decode,translate,transform,black,notebook,effective})
});

;((root,factory)=>{
 const common=typeof module==="object"&&module.exports
 const api=factory(common?require("./geometry-core.js"):root.zxGeometry)
 if(common)module.exports=api
 else root.zxGeoDraw=api
})(globalThis,G=>{
"use strict"
// Projection and topology follow geometry-full-v2.
const spatial=k=>k>=5&&k<=7||k>=17,axis=k=>[4,16,17].includes(k),linear=k=>k>=8&&k<=12,project=(p,M)=>M.reduce((q,r,i)=>add(q,mul(r,p[i])),[0,0,0])
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,t)=>a.map(x=>x*t),len=a=>Math.hypot(...a),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d],clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),rot=([x,y],a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)],angle=p=>Math.atan2(p[1],p[0])
function oblique([x,y,d]){return [x-d*Math.SQRT1_2/2,y+d*Math.SQRT1_2/2,d]}
function solid(s){
 let {k,w,h,d,M}=s,V=k===7?s.v:Array.from({length:8},(_,i)=>[i&1?w:-w,i&2?h:-h,i&4?d:-d])
 if(k===5||k===6)M=M.map(oblique)
 let v=V.map(p=>M.reduce((q,r,i)=>add(q,mul(r,p[i])),[0,0,0])),F=k===7?[[0,1,2],[0,1,3],[0,2,3],[1,2,3]]:[[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]]

 if(k===18||k===19){
 let n=s.n,ring=Array.from({length:n},(_,i)=>{let [x,y]=rot([w,0],2*Math.PI*i/n);return [x,h,y]})
 V=ring.concat(k===18?ring.map(([x,y,z])=>[x,-y,z]):[[0,-h,0]])
 v=V.map(p=>project(p,M))
 let ids=ring.map((_,i)=>i)
 F=[ids,...ids.map(i=>{let j=(i+1)%n;return k===18?[i,j,j+n,i+n]:[i,j,n]})]
 if(k===18)F.push(ids.map(i=>i+n))
 }
 let mid=mul(v.reduce(add),1/v.length),edges={},faces=F.map(f=>{
 let [a,b,c]=f.map(i=>v[i]),n=cross(sub(b,a),sub(c,a)),front=n[2]*Math.sign(dot(n,sub(a,mid)))>1e-6
 f.forEach((i,l)=>{let j=f[(l+1)%f.length],key=[Math.min(i,j),Math.max(i,j)].join();edges[key]=edges[key]||front})
 return {f,front}})
 return {v:v.map(p=>p.slice(0,2)),faces,edges}
}
const xy=p=>p.slice(0,2)
function planar(s){
 let {k,w,h,bias:b}=s
 if(k===0||linear(k))return s.v
 let a=k===15?w*.61:w,t=k>=14&&k<=15?b:0
 return [[-a+t,-h],[a+t,-h],[w,h],[-w,h]]
}
function bounds(v){
 let X=v.map(p=>p[0]),Y=v.map(p=>p[1])
 return [Math.min(...X),Math.max(...X),Math.min(...Y),Math.max(...Y)]
}
function hull(points){
 let a=points.slice().sort((p,q)=>p[0]-q[0]||p[1]-q[1])
 function half(list){let out=[];for(let p of list){while(out.length>1&&cross([...sub(out.at(-1),out.at(-2)),0],[...sub(p,out.at(-1)),0])[2]<=0)out.pop();out.push(p)}out.pop();return out}
 return half(a).concat(half(a.reverse()))
}
function axes(s){
 let {k,w,h,d,M,origin:o}=s
 return (k===17?M.map(oblique):k===4?[[1,0],[0,-1]]:[[1,0]]).map((p,i)=>{
 let dir=xy(p),L=[w,h,d][i],margin=Math.min(42,L*.55),shift=clamp(dot(o,dir)/Math.max(.05,dot(dir,dir)),margin-L,L-margin),center=sub(o,mul(dir,shift))
 let back=k===17?.64:1
 return {dir,L,start:sub(o,mul(dir,(L+shift)*back)),end:add(center,mul(dir,L)),shift,back}
 })
}
function segment(p,a,b){let d=sub(b,a);return len(sub(p,add(a,mul(d,clamp(dot(sub(p,a),d)/(dot(d,d)||1),0,1)))))}
const PI=Math.PI, tau=2*PI
const themes=Object.freeze({
 dark:Object.freeze({shape:'#98ddff',text:'#fffef5'}),
 paper:Object.freeze({shape:'#974617',text:'#412c1b'}),
 sky:Object.freeze({shape:'#235bb2',text:'#152a43'})
})
const inside=(p,c)=>!c||p.every((x,i)=>x>=c[i]&&x<=c[i+2])
const overlaps=(a,b)=>a[0]<=b[2]&&a[1]<=b[3]&&a[2]>=b[0]&&a[3]>=b[1]
function intersect(A,B,c,ray){
 const d=sub(B,A)
 let lo=ray?0:-Infinity,hi=Infinity
 for(let i=0;i<2;i++){
  if(!d[i]){
   if(A[i]<c[i]||A[i]>c[i+2])return null
   continue
  }
  const a=(c[i]-A[i])/d[i],b=(c[i+2]-A[i])/d[i]
  lo=Math.max(lo,Math.min(a,b))
  hi=Math.min(hi,Math.max(a,b))
 }
 return lo<=hi?[lo,hi].map(t=>add(A,mul(d,t))):null
}
function polygonHit(p,v){
 let odd=false
 for(let i=0,j=v.length-1;i<v.length;j=i++){
  const [x,y]=v[i],[X,Y]=v[j]
  if((y>p[1])!==(Y>p[1])&&p[0]<x+(p[1]-y)*(X-x)/(Y-y))odd=!odd
 }
 return odd
}
// Only infinite primitives depend on clip. Page cuts must not move finite labels.
function build(s,{zoom:z=1,clip,selected=false}={},occupied=[],view=null,probe=null){
 if(!(z>0&&Number.isFinite(z)))throw new RangeError('zoom')
 const {o,k,w,h,a,M}=s,world=p=>add(o,rot(p,a)),sw=(spatial(k)?2.5:2)/z
 const ops=[],handles=[],segments=[],labels=[],box=[Infinity,Infinity,-Infinity,-Infinity]
 const hidden={dash:[6/z,5/z],opacity:.64},shade={stroke:null,fill:'shape',width:0}
 let v=[],hs=[],anchors,selection,hit=false
 function cover([x,y],rx,ry=rx){
  box[0]=Math.min(box[0],x-rx);box[1]=Math.min(box[1],y-ry)
  box[2]=Math.max(box[2],x+rx);box[3]=Math.max(box[3],y+ry)
 }
 function path(d,style){
  ops.push({type:'path',d,stroke:'shape',fill:null,width:sw,dash:[],opacity:1,...style})
 }
 const pair=p=>p.map(x=>x.toFixed(7).replace(/\.?0+$/,'')).join(' ')
 function edge(A,B,style){
  cover(A,sw/2);cover(B,sw/2)
  segments.push([A,B])
  path('M '+pair(A)+' L '+pair(B),style)
 }
 const line=(A,B,style)=>edge(world(A),world(B),style)
 function area(points,style){
  const pts=points.map(world)
  pts.forEach(p=>cover(p,sw/2))
  path('M '+pts.map(pair).join(' L ')+' Z',style)
 }
 function arrow(p,d){
  const u=angle(d)
  area([p,add(p,rot([-13/z,-5/z],u)),add(p,rot([-13/z,5/z],u))],{fill:'shape'})
 }
 // Orthographic image of a circular arc. Split at exact visibility changes.
 function arc(c,U,V,t0,t1,style,close=false){
  const point=t=>add(c,add(mul(U,Math.cos(t)),mul(V,Math.sin(t))))
  const slope=t=>sub(mul(V,Math.cos(t)),mul(U,Math.sin(t)))
  const n=Math.ceil((t1-t0)/(PI/4)),step=(t1-t0)/n,f=4/3*Math.tan(step/4)
  if(n<=0)return
  function coord(p){const q=world(p);cover(q,sw/2);return pair(q)}
  let d='M '+coord(point(t0))
  for(let i=0;i<n;i++){
   const t=t0+i*step,b=t+step
   d+=' C '+[add(point(t),mul(slope(t),f)),sub(point(b),mul(slope(b),f)),point(b)].map(coord).join(' ')
  }
  path(d+(close?' Z':''),style)
 }
 const circle=(c,r,style)=>arc(c,[r,0],[0,r],0,tau,style,true)
 const label=(p,str,dir=p,num=false)=>labels.push({p:world(p),text:String(str),alpha:angle(dir)+a,num})
 if(linear(k)){
  v=hs=s.v
  const [A,B]=v,d=sub(B,A)
  if((k===9||k===10)&&clip){
   const cut=intersect(world(A),world(B),clip,k===9)
   if(cut)edge(...cut)
  }else line(A,B,k===12?{dash:[10/z,7/z]}:undefined)
  if(k===11)arrow(B,d)
  if(k===8||k===9)for(const p of k===8?v:[A])circle(p,3/z,{fill:'shape'})
 }else if(axis(k)){
  const ax=axes(s),O=s.origin,nums=[]
  hs=[O,...ax.map(t=>t.end)]
  v=ax.flatMap(t=>[t.start,t.end])
  label(O,k===16?'0':'O',k===16?[0,1]:k===17?[-1,-1]:[-1,1])
  ax.forEach(({dir,L,start,end,shift,back},i)=>{
   const scale=len(dir),normal=rot([1,0],angle(dir)-PI/2)
   if(k===17){line(start,O,{opacity:.48});line(O,end)}
   else line(start,end)
   label(end,'xyz'[i],dir)
   if(len(sub(end,O))*z<16||scale<1e-10)return
   arrow(end,dir)
   const pitch=s.tick*scale*z
   // Bound work on oversized imported axes and projections close to edge-on.
   const step=Math.max(1,Math.ceil(9/pitch),Math.ceil(L/s.tick/512))
   const every=Math.max(1,Math.ceil(28/(pitch*step)))*step
   for(let j=-Math.floor((L+shift)*back/s.tick/step)*step;j*s.tick+shift<L-14/z/scale;j+=step){
    if(!j||Math.abs(j)*pitch<9)continue
    const p=add(O,mul(dir,j*s.tick))
    line(p,add(p,mul(normal,5/z)))
    if(s.numbers&&j%every===0)nums.push([p,j,mul(normal,i===1&&k===4?1:-1)])
   }
  })
  nums.sort((a,b)=>Math.abs(a[1])-Math.abs(b[1])).forEach(args=>label(...args,true))
 }else if(k===2||k===3){
  v=hs=[[w,0],[0,h],[-w,0],[0,-h]]
  anchors=[[0,0]]
  arc([0,0],[w,0],[0,h],0,tau,{...shade,opacity:selected?.09:.035},true)
  arc([0,0],[w,0],[0,h],0,tau,{},true)
  if(probe){
   const [x,y]=rot(sub(probe,o),-a)
   hit=Math.hypot(x/(w+9/z),y/(h+9/z))<=1
  }
 }else if(!spatial(k)){
  v=hs=planar(s)
  area(v,{...shade,opacity:selected?.09:.035})
  area(v,{})
  v.forEach((p,i)=>segments.push([world(p),world(v[(i+1)%v.length])]))
 }else if(k<20){
  const mesh=solid(s)
  v=mesh.v
  if(k===7)hs=v
  if(s.faces)mesh.faces.forEach(({f,front},i)=>{
   if(front)area(f.map(j=>v[j]),{...shade,opacity:k===5||k===6?[.12,.12,.055,.055,.22,.22][i]:.06+.035*(i%5)})
  })
  for(const visible of [false,true])for(const [key,front] of Object.entries(mesh.edges)){
   if(visible===front){
    const [i,j]=key.split(',')
    line(v[i],v[j],visible?undefined:hidden)
   }
  }
 }else if(k===22){
  v=[[-w,-w],[w,w]]
  anchors=[[0,0]]
  if(s.faces)circle([0,0],w,{...shade,opacity:.11})
  const u=M[1],theta=angle(u)-PI/2,ry=w*Math.abs(u[2])
  const U=rot([w,0],theta),V=rot([0,ry],theta)
  if(ry*z<.35)line(mul(U,-1),U)
  else if((w-ry)*z>.25){
   const start=u[2]<0?PI:0
   arc([0,0],U,V,start,start+PI,hidden)
   arc([0,0],U,V,start+PI,start+tau)
  }
  circle([0,0],w)
  if(probe)hit=len(sub(probe,o))<=w+10/z
 }else{
  const cone=k===21,u=M[1],top=mul(xy(u),-h),base=mul(xy(u),h)
  const U=mul(xy(M[0]),w),V=mul(xy(M[2]),w)
  const radial=t=>add(mul(U,Math.cos(t)),mul(V,Math.sin(t)))
  const amp=Math.hypot(M[0][2],M[2][2]),c=cone?w*u[2]/(2*h):0
  const mid=Math.atan2(M[2][2],M[0][2])
  const span=amp<1e-10?(c>0?0:PI):Math.acos(clamp(c/amp,-1,1))
  anchors=[top,base]
  for(let j=0;j<96;j++){
   const q=radial(j*tau/96)
   v.push(add(base,q))
   if(!cone)v.push(add(top,q))
  }
  if(cone)v.push(top)
  v=hull(v)
  if(s.faces)area(v,{...shade,opacity:.11})
  if(s.labels)v.forEach((p,i)=>segments.push([world(p),world(v[(i+1)%v.length])]))
  const rims=!cone&&amp<1e-10?[[u[2]>0?base:top,true]]:cone?[[base,u[2]>=0]]:[[base,u[2]>=0],[top,u[2]<=0]]
  for(const [p,front] of rims)if(!front&&span<PI)arc(p,U,V,mid+span,mid+tau-span,hidden)
  for(const [p,front] of rims)arc(p,U,V,mid-span,front?mid-span+tau:mid+span)
  if(span>0&&span<PI)for(const t of [mid-span,mid+span]){
   const q=radial(t)
   line(add(base,q),cone?top:add(top,q))
  }
 }

 if(probe){
  if(![2,3,22].includes(k)&&!linear(k))hit=polygonHit(probe,(spatial(k)||axis(k)?hull(v):v).map(world))
  hit=hit||segments.some(([A,B])=>segment(probe,A,B)<=13/z)
  if(k===20||k===21)hit=hit||v.some((p,i)=>segment(probe,world(p),world(v[(i+1)%v.length]))<=10/z)
 }
 if(selected){
  let [l,r,t,b]=bounds(v)
  l-=12/z;r+=12/z;t-=12/z;b+=12/z
  if(!hs.length)hs=[[r,b]]
  if(k!==17&&k!==22)selection=[[l,t],[r,t],[r,b],[l,b]].map(world)
  const short=clip&&(clip[3]-clip[1])*z<=260&&spatial(k)
  const gold=short?[r+34/z,(t+b)/2]:[(l+r)/2,t-32/z]
  function handle(point,i){
   const p=world(point)
   if(clip)for(let j=0;j<2;j++){
    const pad=Math.min(24/z,(clip[j+2]-clip[j])/2)
    p[j]=clamp(p[j],clip[j]+pad,clip[j+2]-pad)
   }
   // When axes collapse or viewport clamping coincides, keep controls reachable.
   const free=q=>handles.every(h=>len(sub(h.p,q))*z>=(i===-1?36:20))
   if(!free(p))for(let j=0;j<24;j++){
    const q=add(p,rot([(i===-1?38:22)*(1+Math.floor(j/8))/z,0],j*PI/4))
    if(inside(q,clip)&&free(q)){handles.push({i,p:q});return}
   }
   handles.push({i,p})
  }
  hs.forEach(handle);handle(gold,-1)
 }
 if(s.labels&&!axis(k))(anchors||v).forEach((p,i)=>label(p,
  k===2||k===3||k===22?'O':k>=20?['A','O'][i]:'ABCDEFGHIJKLMNOPQRST'[i]))
 for(const {p,text,alpha,num} of labels){
  const size=(num?14:18)/z,rx=4/z+size*text.length*.37,ry=size*.62
  search:for(const dist of num?[16,21]:[selected?23:16,32,45]){
   for(const turn of num?[0,PI]:[0,.8,-.8,1.6,-1.6,PI]){
    const q=add(p,rot([dist/z,0],alpha+turn)),[x,y]=q
    const rect=[x-rx,y-ry,x+rx,y+ry]
    if(view&&(!inside(rect.slice(0,2),view)||!inside(rect.slice(2),view)))continue
    if(occupied.some(b=>overlaps(b,rect)))continue
    if(handles.some(h=>len(sub(h.p,q))<(h.i===-1?18/z:8/z)+Math.max(rx,ry)))continue
    if(segments.some(([A,B])=>segment(q,A,B)<Math.max(rx,ry)+1/z))continue
    occupied.push(rect)
    cover(q,rx,ry)
    if(probe&&inside(probe,rect))hit=true
    ops.push({type:'text',p:q,text,size,fill:'text',anchor:'middle',opacity:1})
    break search
   }
  }
 }
 return {ops,handles,bounds:box[0]===Infinity?[...o,...o]:box,hit,selection}
}
// Conservative screen rejection only. Never cull a ray, a line or an export.
function offscreen(s,clip,z){
 if(!clip||s.k===9||s.k===10)return false
 const extent=Math.max(s.w,s.h,s.d,Math.abs(s.bias),len(s.origin),...s.v.map(len))
 const r=5*extent+260/z
 return !overlaps([s.o[0]-r,s.o[1]-r,s.o[0]+r,s.o[1]+r],clip)
}
function model(s,options){
 const {ops,handles,bounds}=build(s,options,options?.occupied)
 return {ops,handles,bounds}
}
function hit(layer,p,{zoom=1,clip,selectedId}={}){
 if(!inside(p,clip))return null
 const selected=layer.fig.find(s=>s.id===selectedId)
 if(selected){
  const {handles}=model(selected,{zoom,clip,selected:true})
  const distance=h=>len(sub(p,h.p))
  const h=handles.sort((a,b)=>distance(a)-distance(b))[0]
  if(h&&distance(h)*zoom<=22)return {id:selectedId,i:h.i}
 }
 let found=null
 const occupied=[]
 for(const s of layer.fig){
  if(s!==selected&&offscreen(s,clip,zoom))continue
  if(build(s,{zoom,clip,selected:s===selected},occupied,clip,p).hit)found={id:s.id,i:null}
 }
 return found
}
const mounted=new WeakMap()
function render(svg,layer,T,{clip,selectedId,theme,controlsVisible=true}={}){
 const rect=svg.getBoundingClientRect(),z=Math.min(T.sx,T.sy)
 const key=theme||svg.closest?.('[data-theme]')?.getAttribute('data-theme')
 const colors=Object.hasOwn(themes,key)?themes[key]:themes.sky
 const matrix=T.matrix.slice()
 matrix[4]-=rect.left;matrix[5]-=rect.top
 function node(tag,attrs,parent){
  const n=svg.ownerDocument.createElementNS('http://www.w3.org/2000/svg',tag)
  for(const [key,value] of Object.entries(attrs))n.setAttribute(key,value)
  if(parent)parent.appendChild(n)
  return n
 }
 const group=node('g',{'data-zx-geometry':'','pointer-events':'none',transform:'matrix('+matrix.join(' ')+')','stroke-linejoin':'round','stroke-linecap':'round'})
 const content=clip?node('svg',{x:clip[0],y:clip[1],width:clip[2]-clip[0],height:clip[3]-clip[1],
  viewBox:[clip[0],clip[1],clip[2]-clip[0],clip[3]-clip[1]].join(' '),overflow:'hidden'},group):group
 const occupied=[]
 let controls=[],is3D=false
 for(const s of layer.fig){
  const selected=s.id===selectedId
  if(!selected&&offscreen(s,clip,z))continue
  const {ops,handles,bounds,selection}=build(s,{zoom:z,clip,selected},occupied,clip)
  if(clip&&!overlaps(clip,bounds)&&!selected)continue
  const g=node('g',{'data-id':s.id},content)
  for(const op of ops){
   if(op.type==='path')node('path',{d:op.d,stroke:colors[op.stroke]||'none',fill:colors[op.fill]||'none',
    'stroke-width':op.width,'stroke-dasharray':op.dash.join(' ')||'none',opacity:op.opacity},g)
   else node('text',{x:op.p[0],y:op.p[1],fill:colors.text,'font-size':op.size,'font-family':'Georgia,serif',
    'font-style':/^[A-Za-z]$/.test(op.text)?'italic':'normal','text-anchor':op.anchor,'dominant-baseline':'central'},g).textContent=op.text
  }
  if(selection)node('polygon',{points:selection.join(' '),fill:'none',stroke:colors.shape,
   'stroke-width':1/z,'stroke-dasharray':4/z+' '+5/z},g)
  if(selected&&controlsVisible){controls=handles;is3D=spatial(s.k)}
 }
 for(const {i,p:[x,y]} of controls){
  const gold=i===-1
  node('circle',{'data-h':i,cx:x,cy:y,r:(gold?16:7)/z,fill:gold?'#ffbe58':'white',stroke:gold?'#ae6200':colors.shape,'stroke-width':(gold?1:2.5)/z},content)
  if(gold)node('text',{x,y:y+6/z,fill:'#512e00','text-anchor':'middle','font-size':19/z},content).textContent=is3D?'✥':'↻'
 }
 const prior=mounted.get(svg)
 if(prior?.parentNode===svg)svg.replaceChild(group,prior)
 else svg.appendChild(group)
 mounted.set(svg,group)
 return group
}
return {model,hit,render,axes,themes}
});

;((root,factory)=>{
 const common=typeof module==="object"&&module.exports
 const D=common?require("./geometry-draw.js"):root.zxGeoDraw
 factory(common?require("./geometry-core.js"):root.zxGeometry,D)
 if(common)module.exports=D
})(globalThis,(G,D)=>{
"use strict"
const {axes}=D
const spatial=k=>k>=5&&k<=7||k>=17,axis=k=>[4,16,17].includes(k),linear=k=>k>=8&&k<=12
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,t)=>a.map(x=>x*t),len=a=>Math.hypot(...a),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d],clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),rot=([x,y],a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)],angle=p=>Math.atan2(p[1],p[0])
function spin([x,y,h],a,b){let [X,Z]=rot([x,h],a),[Y,D]=rot([y,Z],b);return [X,Y,D]}
function segment(p,a,b){let d=sub(b,a);return len(sub(p,add(a,mul(d,clamp(dot(sub(p,a),d)/(dot(d,d)||1),0,1)))))}
function reset(s){
 const u=G.figure(s)
 u.M=G.create(s.k,s.id,s.o).M
 u.a=0
 return u
}
function volume([a,b,c,d]){
 return dot(cross(sub(b,a),sub(c,a)),sub(d,a))
}
function reshape(u,{i,start,p,zoom:z=1,clip}){
 const s=G.figure(u),{k,a,o,M}=s,delta=sub(p,start)
 if(!len(delta))return s
 if(i==null)return G.translate(s,delta)
 if(i===-1){
  if(spatial(k)){
   const [dx,dy]=mul(delta,-.012*z)
   s.M=M.map(v=>spin(v,dx,dy))
  }else if(len(sub(p,o)))s.a=a+angle(sub(p,o))-angle(sub(start,o))
  return G.figure(s)
 }
 const q=rot(delta,-a),min=30/z
 // A small viewport or a zoom change must not shrink an existing object on touch.
 const limit=clip?Math.max(clip[2]-clip[0],clip[3]-clip[1]):Infinity
 const size=(key,value,floor=min)=>clamp(value,Math.min(u[key],floor),Math.max(limit,u[key]))
 if(k===0){
  const v=s.v
  v[i]=add(v[i],q)
  const signed=([x,y,z])=>cross([...sub(y,x),0],[...sub(z,x),0])[2]
  if(signed(v)*signed(u.v)<=0||Math.abs(signed(v))<=min*min*2||
   v.some((x,j)=>segment(x,v[(j+1)%3],v[(j+2)%3])<=min))return G.figure(u)
 }else if(k===1||k===13){
  const e=[i===0||i===3?-1:1,i<2?-1:1]
  if(k===13)s.w=s.h=size('w',u.w+dot(e,q)/4)
  else{
   s.w=size('w',u.w+e[0]*q[0]/2)
   s.h=size('h',u.h+e[1]*q[1]/2)
  }
  s.o=add(o,rot([e[0]*(s.w-u.w),e[1]*(s.h-u.h)],a))
 }else if(k===2)s.w=s.h=size('w',len(add(rot([u.w,0],i*Math.PI/2),q)))
 else if(k===3){
  const key=i%2?'h':'w'
  s[key]=size(key,u[key]+(i>1?-1:1)*q[i%2])
 }else if(linear(k)){
  const v=s.v
  v[i]=add(v[i],q)
  if(len(sub(v[0],v[1]))<45/z)return G.figure(u)
  const mid=mul(add(...v),.5)
  s.o=add(o,rot(mid,a));s.v=v.map(p=>sub(p,mid))
 }else if(k===14||k===15){
  if(i<2)s.bias=clamp(u.bias+q[0],-u.w,u.w)
  else{
   s.w=size('w',u.w+(i===2?1:-1)*q[0])
   s.h=size('h',u.h+q[1])
  }
 }else if(axis(k)){
  const m=42/z
  if(i===0){
   s.origin=add(u.origin,q).map((x,j)=>{
    if(k===16&&j===1)return 0
    const L=j?u.h:u.w,r=k===17?70:Math.max(L-m,.45*L)
    return clamp(x,-r,r)
   })
  }else{
   const ax=axes(u)[i-1],key=['w','h','d'][i-1]
   s[key]=size(key,u[key]+dot(q,ax.dir)/Math.max(.08,dot(ax.dir,ax.dir)),Math.abs(ax.shift)+m)
  }
 }else if(k===7){
  const v=s.v
  v[i]=add(v[i],M.map(r=>dot(r,[...q,0])))
  const V=volume(v),prior=volume(u.v)
  if(V*prior<=0||Math.abs(V)<=Math.abs(prior)*.1||v.some((_,j)=>{
   const [a,b,c]=v.filter((_,l)=>l!==j)
   return Math.abs(V)<=min*len(cross(sub(b,a),sub(c,a)))
  }))return G.figure(u)
 }else{
  const keys=k<18?['w','h','d']:k===22?['w']:['w','h']
  const sizes=keys.map(key=>u[key])
  const handle=sub(D.model(u,{zoom:z,selected:true}).handles[0].p,o)
  const scale=clamp(1+dot(delta,handle)/dot(handle,handle),
   Math.min(1,22/z/Math.min(...sizes)),Math.max(1,limit/Math.max(...sizes)))
  for(const key of keys)s[key]=u[key]*scale
 }
 return G.figure(s)
}
Object.assign(D,{reshape,reset})
});

;((root,factory)=>{
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./geometry-core.js'),require('./geometry-draw.js'))
 else root.zxSplit=factory(root.zxGeometry,root.zxGeoDraw)
})(globalThis,(G,D)=>{
'use strict'
const json=JSON.stringify,finite=Number.isFinite,str=x=>typeof x==='string'&&!!x.trim()
function check(ok){if(!ok)throw new TypeError('Invalid or stale split geometry v1')}
function fields(x,keys){check(x&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k)))}
function frame({w,h,vw,vh,split,geometry,signature}){
 check([w,h,vw,vh].every(v=>finite(v)&&v>0)&&finite(split)&&split>0&&split<1&&str(geometry)&&str(signature))
 return {w,h,vw,vh,split,geometry,signature}
}
function same(a,b){
 const {signature:x,...A}=frame(a),{signature:y,...B}=frame(b)
 return json(A)===json(B)
}
function create(base,mode,layout){
 check(str(base)&&['guide','note'].includes(mode))
 return {version:1,base,mode,layout:frame(layout),rows:[]}
}
// Use the finite, unselected model even for rays and infinite lines.
function center(figure){
 const [x,y,X,Y]=D.model(G.figure(figure),{zoom:1,selected:false}).bounds
 const p=[(x+X)/2,(y+Y)/2];check(p.every(finite));return p
}
const part=(layout,figure)=>center(figure)[0]<layout.w*layout.split?'left':'right'
function pose(p){check(p&&p.view!=null);return structuredClone(p)}
function decode(raw){
 const x=typeof raw==='string'?JSON.parse(raw):raw
 fields(x,['version','base','mode','layout','rows'])
 check(x.version===1&&Array.isArray(x.rows))
 const s=create(x.base,x.mode,x.layout),{w,h}=s.layout
 fields(x.layout,Object.keys(s.layout))
 const layer=G.layer('black',[w,h],Array.from(x.rows,r=>r.figure))
 s.rows=layer.fig.map((figure,i)=>{
  const r=x.rows[i]
  fields(r,['figure','part','branch','seq','pose'])
  check(r.part===part(s.layout,figure))
  const left=r.part==='left'
  check(left?r.branch===null&&r.pose===null&&r.seq===null:str(r.branch)&&Number.isSafeInteger(r.seq)&&r.seq>0)
  return {figure,part:r.part,branch:r.branch,seq:r.seq,pose:left?null:pose(r.pose)}
 })
 return s
}
const shown=(r,b)=>r.part==='left'||r.branch===b
function layer(state,branch){
 check(str(branch))
 const {layout:{w,h},rows}=decode(state)
 return G.layer('black',[w,h],rows.filter(r=>shown(r,branch)).map(r=>r.figure))
}
function clip(s){const {w,h}=frame(s.layout);return [0,0,w,h]}
function transform(s,{left,top,width,height}){
 const {w,h}=s.layout
 check(width>0&&height>0&&Math.abs(width-w)<=.5&&Math.abs(height-h)<=1.5)
 return G.transform([left,top],[width/w,height/h])
}
function editable(s,c){
 try{return c.readonly===false&&str(c.branch)&&s.base===c.base&&s.mode===c.mode&&same(s.layout,c.layout)}
 catch{return false}
}
// One host history entry across all branches. Never delete hidden figures.
function commit(state,c,before,after){
 const a=decode(state)
 check(editable(a,c)&&G.encode(layer(a,c.branch))===G.encode(before))
 const target=G.decode(after,'black')
 check(json(target.frame)===json(before.frame))
 if(G.encode(before)===G.encode(target))return null
 const next=new Map(target.fig.map(f=>[f.id,f])),rows=[]
 for(const r of a.rows){
  if(!shown(r,c.branch)){rows.push(r);continue}
  const f=next.get(r.figure.id)
  if(f){rows.push(place(f,r));next.delete(f.id)}
 }
 for(const f of next.values())rows.push(place(f))
 function place(figure,old){
  const side=part(a.layout,figure)
  if(side==='left')return {figure,part:side,branch:null,seq:null,pose:null}
  if(old?.part==='right')return {...old,figure}
  return {figure,part:side,branch:c.branch,seq:c.seq,pose:pose(c.pose)}
 }
 const b=decode({...a,rows})
 check(G.encode(layer(b,c.branch))===G.encode(target))
 return {before:a,after:b}
}
function first(s,branch,ink=[]){
 check(str(branch))
 let best=null
 function take(id,seq,p){
  if(!best||seq<best.seq)best={id,seq,pose:pose(p)}
 }
 for(const i of ink)if(i.part==='right'&&i.branch===branch&&!i.erase&&!i.clear&&i.pose&&(i.p?.length||i.text?.trim()))
  take(i.id,Number.isSafeInteger(i.id)?i.id:0,i.pose)
 for(const r of decode(s).rows)if(r.branch===branch)take(r.figure.id,r.seq,r.pose)
 return best
}
function branches(s,existing=[],fallback){
 const {rows}=decode(s),set=new Set(existing)
 for(const r of rows)if(r.branch!==null)set.add(r.branch)
 if(!set.size&&rows.length){check(str(fallback));set.add(fallback)}
 return [...set]
}
return Object.freeze({create,decode,frame,same,center,part,layer,clip,transform,editable,commit,first,branches,
 has:(s,b)=>b===undefined?decode(s).rows.length>0:layer(s,b).fig.length>0})
});

;((api)=>{
'use strict'
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
// Client coordinates only. The host keeps the pressure/time samples.
api.straight=function({tool,enabled=true,onPreview=()=>{},onHold=()=>{}}){
 let raw,anchor,timer,line
 const allowed=()=>['pen','marker'].includes(typeof tool==='function'?tool():tool)
  && (typeof enabled==='function'?enabled():enabled)
 function reset(){
  clearTimeout(timer)
  const visible=!!line,armed=!!anchor
  raw=anchor=timer=line=null
  if(armed)onHold(null)
  if(visible)onPreview(null)
 }
 function project(p){
  const a=raw[0],t=Math.atan2(p[1]-a[1],p[0]-a[0])
  const r=Math.round(t*4/Math.PI)*Math.PI/4,d=distance(a,p)
  const snap=Math.abs(t-r)<.065
  line=[a.slice(),snap?[a[0]+d*Math.cos(r),a[1]+d*Math.sin(r)]:p.slice()]
  onPreview(line.map(v=>v.slice()),raw.length,snap)
 }
 function move(point){
  if(!raw)return
  if(!allowed())return reset()
  const p=point.slice()
  if(line)return project(p)
  if(distance(raw.at(-1),p)>.1)raw.push(p)
  if(distance(raw[0],p)<24){
   clearTimeout(timer)
   if(anchor)onHold(null)
   anchor=null
   return
  }
  if(anchor&&distance(anchor,p)<=4)return
  clearTimeout(timer)
  anchor=p
  timer=setTimeout(()=>{
   if(!raw||anchor!==p)return
   if(!allowed())return reset()
   anchor=null
   onHold(null)
   project(raw.at(-1))
  },400)
  onHold(p.slice(),400)
 }
 return {
  begin(p){reset();if(allowed())raw=[p.slice()]},
  move,
  end(p){
   if(p)move(p)
   const result=line&&allowed()?{raw,line}:null
   reset()
   return result
  },
  cancel:reset
 }
}
// Optional onHold callback for positioned writing surfaces.
api.holdRing=function(root){
 let ring
 return (p,ms)=>{
  ring?.remove()
  ring=null
  if(!p)return
  const box=(root.host||root).getBoundingClientRect()
  ring=root.ownerDocument.createElement('span')
  ring.className='zxGHold'
  ring.setAttribute('aria-hidden','true')
  ring.style.left=p[0]-box.left+'px'
  ring.style.top=p[1]-box.top+'px'
  ring.style.animationDuration=ms+'ms'
  root.append(ring)
 }
}
// Only show the restore action while its exact stroke remains current.
api.offerRestore=function(root,restore,palmBlocked=()=>false){
 const box=root.ownerDocument.createElement('div'),btn=root.ownerDocument.createElement('button')
 box.className='zxGRestore'
 box.setAttribute('role','status')
 btn.type='button'
 btn.textContent='还原手绘'
 box.append('已拉直',btn)
 root.append(box)
 const timer=setTimeout(hide,2500)
 function hide(){clearTimeout(timer);box.remove();btn.onclick=null}
 btn.onclick=e=>{
  if((e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents)&&palmBlocked())return
  hide();restore()
 }
 return hide
}
})(globalThis.zxGeoUI??={})

;((api)=>{
'use strict'
const icons=['M3 27 14 4 29 27Z','M3 7H29V25H3Z','M3 16a13 13 0 1 0 26 0a13 13 0 1 0 -26 0','M2 16a14 9 0 1 0 28 0a14 9 0 1 0 -28 0','M9 29V3l-4 5m4-5 4 5M2 22H30l-5-4m5 4-5 4','M4 10 15 3 28 9V23L17 30 4 24ZM4 10l13 6 11-7M17 16V30','M2 11 11 5 30 10V22L21 28 2 23ZM2 11l19 5 9-6M21 16V28','M2 23 15 3 30 23 13 29ZM15 3 13 29']
icons.push('M6 25 26 7M4 23l4 4M24 5l4 4','M5 26 29 3M3 24l4 4M13 19l3 3','M2 29 30 3M9 20l4 4M19 10l4 4','M4 27 27 4H16M27 4v11','M3 26l4-4m3-3 4-4m3-3 4-4m3-3 3-3','M5 5H27V27H5Z','M11 6H30L21 26H2Z','M10 6H22L30 26H2Z','M2 18H30l-5-4m5 4-5 4M7 13v5m6-5v5m6-5v5','M12 2V19H30M12 19 3 29M8 6l4-4 4 4M26 15l4 4-4 4','M4 9 16 2 28 9 23 14H9ZM4 9V23L9 29H23L28 23V9M9 14V29M23 14V29','M2 23 16 2 30 23 23 29H9ZM9 29 16 2 23 29','M4 8a12 5 0 1 0 24 0a12 5 0 1 0-24 0M4 8V24a12 5 0 0 0 24 0V8','M3 24 16 2 29 24a13 5 0 1 1-26 0a13 5 0 1 1 26 0',icons[2]+'M3 16a13 5 0 0 0 26 0')
const spatial=k=>k>=5&&k<=7||k>=17
const axis=k=>[4,16,17].includes(k)
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const point=e=>[e.clientX,e.clientY]
const groups=[['基础线条',8,9,10,11,12],['平面图形',0,1,13,2,3,14,15],['数学工具',4,16,17],['立体图形',5,6,7,18,19,20,21,22]]
api.mount=function(host){
 const {root,svg,scope}=host,G=globalThis.zxGeometry,D=globalThis.zxGeoDraw
 if(!['black','notebook'].includes(scope))throw new TypeError('Invalid geometry scope')
 const doc=root.ownerDocument,win=doc.defaultView
 const split=host.split===true,S=globalThis.zxSplit
 if(split&&(scope!=='black'||!['guide','note'].includes(host.mode)||!S))throw new TypeError('Invalid split geometry host')
 // Keep canceled ids through the compatibility click. Pointer ids may be
 // reused on the next down, and some platforms never send the click.
 const blocked=new Set()
 function block(pid){
  if(blocked.size>=64)blocked.delete(blocked.values().next().value)
  blocked.add(pid)
 }
 const clean=[]
 function listen(node,type,fn,capture=false){
  node.addEventListener(type,fn,capture)
  clean.push(()=>node.removeEventListener(type,fn,capture))
 }
 function node(parent,tag,cls='',text=''){
  const n=doc.createElement(tag)
  n.className=cls;n.textContent=text;parent.append(n)
  return n
 }
 function button(parent,key,text,pressed){
  const b=node(parent,'button','',text)
  b.type='button';b.dataset.cmd=key
  if(pressed!=null)b.setAttribute('aria-pressed',pressed)
  return b
 }
 const ui=node(root,'div','zxGUi')
 const pad=node(ui,'div','zgPad'),dots=node(pad,'div','zgDots')
 const bar=node(ui,'div','zgBar'),props=node(bar,'div','zgProps')
 const palette=node(ui,'div','zgPalette')
 const hint=split&&node(ui,'output','zgPart')
 if(split){
  ui.classList.add('zgSplit')
  hint.hidden=true
  palette.setAttribute('aria-label','几何图形')
  palette.setAttribute('role','group')
 }
 palette.hidden=true
 bar.hidden=true
 button(palette,'exit','返回书写')
 button(palette,'pick','收起面板 · 点选已有图形')
 for(const [title,...ids] of groups){
  node(palette,'div','zgTitle',title+' · '+ids.length)
  const row=node(palette,'div','zgGrid')
  for(const k of ids){
   const b=button(row,'insert',({4:'平面坐标',17:'空间坐标'})[k]||G.names[k])
   b.dataset.k=k;b.title=G.names[k]
   const ns='http://www.w3.org/2000/svg'
   const icon=doc.createElementNS(ns,'svg'),path=doc.createElementNS(ns,'path')
   icon.setAttribute('viewBox','0 0 32 32');icon.setAttribute('aria-hidden','true')
   path.setAttribute('d',icons[k]);icon.append(path);b.prepend(icon)
  }
 }
 let mode='pen',last='pen',id=null,drag=null,dead=false,handles=[],pen=null,until=0
 const read=()=>G.decode(host.getLayer(),scope)
 const selected=layer=>layer.fig.find(s=>s.id===id)
 function view(){
  const T=host.getTransform(),clip=host.getClip().slice()
  return {T,clip,zoom:Math.min(T.sx,T.sy),selectedId:id}
 }
 // The host owns the branch and revision. Re-check the physical frame even
 // when the final pointerup arrives before the resize observer.
 function stable(d){
  if(!host.canEdit())return false
  const {T,clip}=view()
  return T.matrix.every((n,i)=>n===d.v.T.matrix[i])&&clip.every((n,i)=>n===d.v.clip[i])
 }
 function displayView(layer){
  if(!split||host.canEdit())return view()
  const {left,top}=svg.getBoundingClientRect()
  return {T:G.transform([left,top],[1,1]),clip:[0,0,...layer.frame],zoom:1,selectedId:null}
 }
 function controls(s){
  if(split)bar.classList.remove('zgTop')
  props.replaceChildren()
  bar.hidden=props.hidden=!s||!palette.hidden
  if(props.hidden)return
  const k=s.k
  node(props,'strong','',G.names[k])
  const range=(key,title,min,max)=>{
   const label=node(props,'label','',title),el=node(label,'input')
   el.type='range';el.dataset.key=key
   el.min=Math.min(min,Math.floor(s[key]));el.max=Math.max(max,Math.ceil(s[key]))
   el.value=s[key];el.setAttribute('aria-label',title)
  }
  if(k===18||k===19){
   const sides=node(props,'div','zgSides','底面边数')
   for(const [key,label,name,stop] of [['minus','−','减少',3],['plus','+','增加',10]]){
    const b=button(sides,key,label)
    b.setAttribute('aria-label',name+'底面边数');b.disabled=s.n===stop
    if(key==='minus')node(sides,'output','',s.n)
   }
   node(sides,'small','','3–10')
  }
  if(axis(k)){
   range('tick','刻度间距',16,60)
   button(props,'numbers','数字 '+(s.numbers?'开':'关'),s.numbers)
  }else if(k===6){
   range('w','长',26,145);range('d','宽',26,145);range('h','高',26,145)
  }else if(k>=18){
   range('w','半径',25,150)
   if(k!==22)range('h','高',25,150)
  }
  if(spatial(k)){
   button(props,'reset','复位视角')
   if(!axis(k))button(props,'faces',s.faces?'线框':'透明面')
  }
  if(!axis(k))button(props,'labels','标注',s.labels)
  button(props,'del','删除')
  button(props,'done','完成并书写')
 }
 function area({T,clip}){
  const r=pad.getBoundingClientRect(),[x,y]=T.toView(clip.slice(0,2)),[X,Y]=T.toView(clip.slice(2))
  if(split&&bar.classList.contains('zgTop')&&!bar.hidden)
   return [Math.max(x,r.left),Math.max(y,bar.getBoundingClientRect().bottom),Math.min(X,r.right),Math.min(Y,r.bottom)]
  return [Math.max(x,r.left),Math.max(y,r.top),Math.min(X,r.right),Math.min(Y,bar.hidden?r.bottom:bar.getBoundingClientRect().top,r.bottom)]
 }
 function paint(layer,v=displayView(layer)){
  D.render(svg,layer,v.T,{theme:zxTheme.id,controlsVisible:!!host.drawHandles,clip:v.clip,selectedId:id})
  dots.replaceChildren();handles=[]
  const s=selected(layer)
  if(!s)return
  const rect=pad.getBoundingClientRect()
  if(split&&!bar.hidden&&!drag?.key){
   const bounds=D.model(s,{zoom:1,selected:false}).bounds
   const above=v.T.toView(bounds.slice(0,2))[1]-rect.top-50
   const below=rect.bottom-v.T.toView(bounds.slice(2))[1]
   bar.classList.toggle('zgTop',below<bar.offsetHeight+28&&above>below)
  }
  const [l,t,r,b]=area(v)
  const corner=split&&doc.querySelector('.zxCorner button')?.getBoundingClientRect()
  for(const h of D.model(s,{zoom:v.zoom,clip:v.clip,selected:true}).handles){
   const rot=h.i===-1
   let [x,y]=v.T.toView(h.p)
   if(rot&&drag?.i===-1&&spatial(s.k)&&drag.offset){
    x=drag.cursor[0]+drag.offset[0];y=drag.cursor[1]+drag.offset[1]
   }
   x=clamp(x,l+23,r-23);y=clamp(y,t+23,b-23)
   if(corner?.width&&x>corner.left-22&&x<corner.right+22&&y<corner.bottom+22)
    y=Math.min(b-23,corner.bottom+22)
   handles.push({x,y,i:h.i})
   if(host.drawHandles)continue
   const dot=node(dots,'span',rot?'zgGold':'zgPoint',rot?(spatial(s.k)?'✥':'↻'):'')
   dot.style.left=x-rect.left+'px';dot.style.top=y-rect.top+'px'
  }
 }
 function sync(tool){
  mode=tool
  if(mode==='pen'||mode==='marker')last=mode
  if(mode!=='geo'){id=null;palette.hidden=true}
 }
 function refresh(tool){
  if(dead)return
  if(typeof tool==='string'&&['geo','pen','marker','erase'].includes(tool)&&tool!==mode){
   abort();sync(tool)
  }
  const writable=host.canEdit()
  if(!writable){abort();id=null;palette.hidden=true;if(mode==='geo'){sync(last);host.setTool(last)}}
  if(drag?.v){
   const v=view()
   if(v.T.matrix.some((n,i)=>n!==drag.v.T.matrix[i])||v.clip.some((n,i)=>n!==drag.v.clip[i]))abort()
  }
  if(drag)return
  const layer=read()
  if(!selected(layer))id=null
  pad.hidden=mode!=='geo'||!writable
  host.state?.(mode,!palette.hidden)
  controls(selected(layer))
  if(ui.clientWidth&&ui.clientHeight)paint(layer)
 }
 function release(d){
  if(d.el.hasPointerCapture(d.pid))d.el.releasePointerCapture(d.pid)
 }
 function abort(){
  if(!drag)return
  const d=drag
  drag=null
  if(split){hint.hidden=true;block(d.pid)}
  release(d)
  id=d.previous
  host.preview(null)
 }
 function cancel(){if(!dead){abort();refresh()}}
 function change(tool){
  abort();sync(tool);host.setTool(tool);refresh()
 }
 function publish(before,after){
  if(host.canEdit()&&G.encode(before)===G.encode(read())&&G.encode(before)!==G.encode(after)){
   host.commit(before,G.decode(after,scope))
  }
  refresh()
 }
 // Only the new object is scaled and positioned. Rays and lines extend to the clip.
 function insert(layer,k){
  controls(G.create(k,1,[0,0]))
  const v=view(),[l,t,r,b]=area(v),w=r-l,h=b-t
  if(w<=0||h<=0)return refresh()
  const uuid=win.crypto.randomUUID?.()||Array.from(win.crypto.getRandomValues(new Uint32Array(4))).join('-')
  const center=v.T.toDoc([(l+r)/2,(t+b)/2])
  let f=Math.min(1,w/390,h/370)/v.zoom,s
  const n=layer.fig.length%7
  for(let j=0;j<5;j++){
   s=G.create(k,uuid,center,f)
   const {bounds,handles:hs}=D.model(s,{zoom:v.zoom,clip:v.clip,selected:true})
   const pts=hs.filter(p=>p.i!==-1).map(p=>p.p)
   if(bounds&&k!==9&&k!==10)pts.push(bounds.slice(0,2),bounds.slice(2))
   if(!pts.length)break
   const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
   const W=(Math.max(...xs)-Math.min(...xs))*v.T.sx,H=(Math.max(...ys)-Math.min(...ys))*v.T.sy
   const ratio=Math.min(1,Math.max(w-50,w*.6)/(W||1),Math.max(h-78,h*.55)/(H||1))
   if(ratio<.999&&j<4){f*=ratio;continue}
   const dx=clamp(n*(n%2?1:-1)*17,-Math.max(0,(w-W)/2-24),Math.max(0,(w-W)/2-24))
   const dy=Math.min(14+n*9,Math.max(0,(h-H)/2-24))
   s=G.translate(s,[center[0]-(Math.min(...xs)+Math.max(...xs))/2+dx/v.T.sx,
    center[1]-(Math.min(...ys)+Math.max(...ys))/2+dy/v.T.sy])
   break
  }
  id=s.id
  publish(layer,{...layer,fig:[...layer.fig,s]})
 }
 function command(cmd,k){
  if(dead||!host.canEdit())return
  abort()
  if(cmd==='geo'){
   if(mode==='geo')return change(last)
   palette.hidden=!palette.hidden;palette.scrollTop=0
   return change('geo')
  }
  palette.hidden=true
  if(cmd==='pick')return refresh()
  if(cmd==='done'||cmd==='exit')return change(last)
  if(['pen','marker','erase'].includes(cmd))return change(cmd)
  if(cmd==='undo'||cmd==='redo'){host[cmd]();return refresh()}
  const before=read()
  if(cmd==='insert'&&mode==='geo')return insert(before,k)
  const after=G.decode(before),s=selected(after)
  if(!s)return refresh()
  if(cmd==='del'){after.fig=after.fig.filter(f=>f!==s);id=null;publish(before,after);return change(last)}
  else if(cmd==='plus'||cmd==='minus')s.n=clamp(s.n+(cmd==='plus'?1:-1),3,10)
  else if(cmd==='reset')s.M=G.create(s.k,s.id,s.o).M
  else if(['faces','numbers','labels'].includes(cmd))s[cmd]=!s[cmd]
  publish(before,after)
 }
 function start(e,el,data){
  try{el.setPointerCapture(e.pointerId)}catch{return false}
  drag={el,pid:e.pointerId,kind:e.pointerType,previous:id,...data}
  return true
 }
 function down(e){
  if(e.pointerType==='touch'&&(pen!=null||performance.now()<until||host.palmBlocked?.())){
   e.preventDefault();e.stopImmediatePropagation();return
  }
  if(e.pointerType==='touch'&&(!e.isPrimary||drag)){
   e.preventDefault();e.stopImmediatePropagation();return
  }
  if(!e.isPrimary||e.button!==0)return
  if(e.pointerType==='pen'){
   if(drag?.kind==='touch')cancel()
   pen=e.pointerId
  }
  if(drag||!host.canEdit()||mode!=='geo')return
  if(e.target.dataset.key){
   if(!start(e,e.target,{key:e.target.dataset.key,before:read(),v:view()}))e.preventDefault()
   return
  }
  if(e.target!==pad)return
  e.preventDefault();e.stopPropagation()
  const before=read(),v=view(),cursor=point(e),p=v.T.toDoc(cursor)
  const dist=h=>Math.hypot(h.x-cursor[0],h.y-cursor[1])
  const h=handles.filter(h=>dist(h)<=22).sort((a,b)=>dist(a)-dist(b))[0]
  const hit=h?{id,i:h.i}:D.hit(before,p,{zoom:v.zoom,clip:v.clip,selectedId:id})
  if(!start(e,pad,{before,v,start:p,i:hit?.i,cursor,empty:!hit,offset:h&&[h.x-cursor[0],h.y-cursor[1]]}))return
  palette.hidden=true
  if(hit){
   id=hit.id
   controls(selected(before));paint(before,v)
  }
 }
 function preview(d,figure){
  const next={...d.before,fig:d.before.fig.map(f=>f.id===id?G.figure(figure):f)}
  d.after=next
  if(split){
   const ratio=win.zxProjection?.bounds?.()?.split
   if(Number.isFinite(ratio)){
    const side=S.part({w:next.frame[0],split:ratio},figure)
    hint.textContent=side==='left'?'松手后 · 左栏共享':'松手后 · 右栏当前分支'
    hint.hidden=false
   }
  }
  host.preview(next)
  if(drag===d)paint(next,d.v)
 }
 function move(e){
  const d=drag
  if(!d||d.pid!==e.pointerId||d.key||d.empty)return
  if(split ? !stable(d) : !host.canEdit())return cancel()
  const {T,zoom,clip}=d.v
  d.cursor=point(e)
  const p=T.toDoc(d.cursor)
  if(!d.after&&p[0]===d.start[0]&&p[1]===d.start[1])return
  preview(d,D.reshape(selected(d.before),{i:d.i,start:d.start,p,zoom,clip}))
 }
 function end(e){
  if(e.pointerId===pen){
   pen=null;until=performance.now()+320
  }
  if(!drag||e.pointerId!==drag.pid)return
  if(e.type!=='pointerup'||(split ? !stable(drag) : !host.canEdit()))return cancel()
  move(e)
  const d=drag
  if(!d)return
  drag=null
  if(split)hint.hidden=true
  release(d)
  if(d.empty)return change(last)
  if(d.after){
   host.preview(null)
   publish(d.before,d.after)
  }else refresh()
 }
 function slide(e){
  const el=e.target,key=el.dataset.key
  if(split&&(!el.isConnected||drag&&!stable(drag)))return cancel()
  if(!key||!host.canEdit()||mode!=='geo')return
  if(drag&&drag.el!==el)return
  const before=drag?.before||read(),s=selected(before)
  if(!s)return
  const next={...s,[key]:el.valueAsNumber}
  if(drag)preview(drag,next)
  else{
   publish(before,{...before,fig:before.fig.map(f=>f===s?next:f)})
   props.querySelector('[data-key="'+key+'"]')?.focus({preventScroll:true})
  }
 }
 function interrupt(){
  if(pen!=null){pen=null;until=performance.now()+320}
  if(drag)cancel()
 }
 if(split){
  // Observe second contacts over the entire window, including the dock.
  let contact=null
  listen(win,'pointerdown',e=>{
   blocked.delete(e.pointerId)
   if(mode!=='geo')return
   if((drag&&drag.pid!==e.pointerId)||(contact!=null&&contact!==e.pointerId)){
    if(drag?.kind==='pen'&&e.pointerType==='touch'){
     block(e.pointerId)
    }else{
     block(drag?.pid??contact);block(e.pointerId)
     contact=null;cancel()
    }
    e.preventDefault();e.stopImmediatePropagation()
   }else if(e.composedPath().includes(ui)&&e.isPrimary&&e.button===0)contact=e.pointerId
  },true)
  for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(win,type,e=>{
   if(contact===e.pointerId)contact=null
  },true)
  for(const type of ['pointermove','pointerup','pointercancel'])listen(win,type,e=>{
   if(!blocked.has(e.pointerId))return
   if(type!=='pointermove')end(e)
   if(type!=='pointermove'||e.buttons){e.preventDefault();e.stopImmediatePropagation()}
  },true)
  listen(win,'click',e=>{
   if(blocked.delete(e.pointerId)){e.preventDefault();e.stopImmediatePropagation()}
  },true)
  listen(win,'blur',()=>{contact=null})
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','dblclick','contextmenu'])
   listen(ui,type,e=>{e.stopPropagation();if(type==='contextmenu')e.preventDefault()})
 }
 listen(ui,'pointerdown',down,true)
 listen(ui,'pointermove',move,true)
 for(const event of ['pointerup','pointercancel','lostpointercapture']){
  listen(win,event,end,true)
  listen(ui,event,end,true)
 }
 listen(ui,'input',slide)
 listen(ui,'click',e=>{
  if(split)e.stopPropagation()
  if((e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents)
   &&(pen!=null||performance.now()<until||host.palmBlocked?.())){
   e.preventDefault();e.stopPropagation();return
  }
  const b=e.target.closest('button')
  if(b&&!b.disabled)command(b.dataset.cmd,Number(b.dataset.k))
 },true)
 for(const event of ['blur','pagehide'])listen(win,event,interrupt)
 listen(doc,'visibilitychange',()=>{if(doc.hidden)interrupt()})
 listen(win,'keydown',e=>{
  if(scope==='black'&&window.zxBook?.open||mode!=='geo'||!ui.getClientRects().length||e.defaultPrevented||e.isComposing)return
  const target=e.composedPath()[0]
  if(target.isContentEditable||target.matches?.('textarea,select,input:not([type=range])'))return
  if(e.key==='Escape'||e.key==='Enter'&&!target.closest?.('button'))change(last)
  else if(e.key==='Delete'&&id!=null)command('del')
  else return
  e.preventDefault();e.stopPropagation()
 })
 const observer=new win.ResizeObserver(()=>{
  if(!dead)cancel()
 })
 observer.observe(ui)
 sync(host.tool||'pen')
 refresh()
 return {refresh,cancel,toggle:()=>command('geo'),exit:()=>{if(mode==='geo')change(last)},destroy(){
  if(dead)return
  dead=true;abort();observer.disconnect()
  clean.forEach(fn=>fn())
  if(ui.clientWidth&&ui.clientHeight){
   const layer=read(),v=displayView(layer)
   D.render(svg,layer,v.T,{theme:zxTheme.id,controlsVisible:!!host.drawHandles,clip:v.clip,selectedId:null})
  }
  ui.remove()
 }}


}
})(globalThis.zxGeoUI??={})

;((root,factory)=>{
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./geometry-core.js'))
 else root.zxGeoStore=factory(root.zxGeometry)
})(globalThis,G=>{
'use strict'
const json=JSON.stringify
function check(ok){if(!ok)throw new TypeError('Invalid geometry journal v1')}
function fields(value,keys){
 check(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&
  keys.every(k=>Object.prototype.hasOwnProperty.call(value,k)))
}
function index(layer){return new Map(layer.fig.map(s=>[String(s.id),s]))}
function diff(before,after){
 const a=G.decode(before),b=G.decode(after,a.scope)
 check(json(a.frame)===json(b.frame))
 const prev=index(a),next=index(b)
 return {upsert:b.fig.filter(s=>json(prev.get(String(s.id)))!==json(s)),
  remove:a.fig.filter(s=>!next.has(String(s.id))).map(s=>s.id),order:b.fig.map(s=>s.id)}
}
function apply(layer,delta){
 const a=G.decode(layer),map=index(a),changed=new Set()
 fields(delta,['upsert','remove','order'])
 const {remove,upsert,order}=delta
 check([remove,upsert,order].every(Array.isArray))
 for(const id of remove){
  const key=String(id)
  check(map.has(key)&&map.get(key).id===id)
  changed.add(key);map.delete(key)
 }
 for(const row of upsert){
  const s=G.figure(row),key=String(s.id)
  check(!changed.has(key));changed.add(key);map.set(key,s)
 }
 check(order.length===map.size)
 return G.layer(a.scope,a.frame,Array.from(order,id=>{
  const s=map.get(String(id))
  check(s&&s.id===id);return s
 }))
}
// A separate geometry revision chain for each host context. Ink-only saves leave it intact.
function key({course,lesson,scope,base,branch,copy}){
 check(scope==='black'||scope==='notebook')
 const parts=[course,lesson,scope]
 if(scope==='black')parts.push(base,branch,copy)
 check(parts.every(v=>typeof v==='string'||Number.isSafeInteger(v)))
 check(String(course)&&String(lesson)&&(scope!=='black'||String(base)))
 return 'geometry/'+json(parts)
}
function read(record,scope,frame=null){
 check(record&&typeof record==='object'&&!Array.isArray(record))
 return Object.prototype.hasOwnProperty.call(record,'geometry')?
  G.decode(record.geometry,scope):G.layer(scope,frame)
}
function snapshot(context,layer,rev=0){
 check(Number.isSafeInteger(rev)&&rev>=0)
 return {version:1,key:key(context),rev,layer:G.decode(layer,context.scope)}
}
function verify(context,state){
 fields(state,['version','key','rev','layer'])
 check(state.version===1&&state.key===key(context))
 return snapshot(context,state.layer,state.rev)
}
function prepare(context,state,after){
 const a=verify(context,state),next=snapshot(context,after,a.rev+1)
 return {next,event:{version:1,key:a.key,rev:next.rev,delta:diff(a.layer,next.layer)}}
}
function replay(context,state,events){
 let current=verify(context,state)
 for(const event of events){
  fields(event,['version','key','rev','delta'])
  check(event.version===1&&event.key===current.key&&event.rev===current.rev+1)
  current=snapshot(context,apply(current.layer,event.delta),event.rev)
 }
 return current
}
// The first board event carries its original frame. Missing earlier events must fail replay.
// An empty board may acquire a fresh frame after rotation. Keep its journal revision.
function boardPrior(context,state,frame){
 const old=state===undefined?null:verify(context,state)
 if(!old?.layer.fig.length)return snapshot(context,G.layer('black',frame),old?.rev||0)
 check(json(old.layer.frame)===json(frame))
 return old
}
function boardChange(context,state,after){
 check(context.scope==='black')
 const b=G.decode(after,'black')
 const a=boardPrior(context,state,b.frame)
 const {next,event}=prepare(context,a,b)
 return {next,change:[event.key,'geometry',{frame:b.frame,event}]}
}
function boardReplay(context,state,change){
 check(context.scope==='black'&&Array.isArray(change)&&change.length===3)
 const [id,op,packet]=change
 check(id===key(context)&&op==='geometry')
 fields(packet,['frame','event'])
 const a=boardPrior(context,state,packet.frame)
 check(json(a.layer.frame)===json(packet.frame))
 return replay(context,a,[packet.event])
}
// Persist the head and changed figures in the same IDB store as notebook metadata.
// Call synchronously inside the host CAS success callback. An exception must abort the transaction.
const headKey=context=>['geometry',key(context)]
function put(store,context,state,event){
 const next=replay(context,state,[event]),prefix=headKey(context)
 for(const id of event.delta.remove)store.delete([...prefix,String(id)])
 for(const s of event.delta.upsert)store.put(G.figure(s),[...prefix,String(s.id)])
 const {scope,frame,fig}=next.layer
 store.put({version:1,rev:next.rev,key:next.key,scope,frame,order:fig.map(s=>s.id)},prefix)
 return next
}
// Start all figure requests from the head request callback while IDB is active.
function load(store,context,frame=null,expectedRev){
 return new Promise((resolve,reject)=>{
  const prefix=headKey(context),req=store.get(prefix)
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   try{
    const h=req.result
    if(expectedRev!==undefined)check((h===undefined?0:h?.rev)===expectedRev)
    if(h===undefined)return resolve(snapshot(context,G.layer(context.scope,frame)))
    fields(h,['version','rev','key','scope','frame','order'])
    check(h.version===1&&h.key===key(context)&&h.scope===context.scope&&Array.isArray(h.order))
    const rows=Array.from(h.order,id=>new Promise((ok,fail)=>{
     const r=store.get([...prefix,String(id)])
     r.onerror=()=>fail(r.error)
     r.onsuccess=()=>r.result?.id===id?ok(r.result):fail(Error('Missing geometry figure'))
    }))
    Promise.all(rows).then(fig=>snapshot(context,G.layer(h.scope,h.frame,fig),h.rev)).then(resolve,reject)
   }catch(e){reject(e)}
  }
 })
}
function backup(payload,layer){
 check(payload.version===1||payload.version===2)
 return {...payload,version:2,geometry:G.decode(layer,'notebook')}
}
function restore(payload,course){
 check(payload.course===course&&(payload.version===1||payload.version===2))
 check(payload.version===1||Object.prototype.hasOwnProperty.call(payload,'geometry'))
 return read(payload,'notebook')
}
function append(layer,imported,offset,uid){
 const a=G.decode(layer,'notebook'),b=G.decode(imported,'notebook')
 check(Number.isFinite(offset))
 return G.layer('notebook',null,a.fig.concat(b.fig.map(s=>({...G.translate(s,[0,offset]),id:uid()}))))
}
return Object.freeze({diff,apply,key,read,snapshot,prepare,replay,boardChange,boardReplay,headKey,put,load,backup,restore,append})
});
;((root,factory)=>{
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./geometry-split.js'))
 else root.zxSplitStore=factory(root.zxSplit)
})(globalThis,S=>{
'use strict'
const json=JSON.stringify
function check(ok){if(!ok)throw new TypeError('Invalid or stale split geometry journal v1')}
function fields(x,keys){
 check(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k)))
}
const id=r=>r.figure.id,index=s=>new Map(s.rows.map(r=>[String(id(r)),r]))
function diff(before,after){
 const a=S.decode(before),b=S.decode(after)
 check(a.base===b.base&&a.mode===b.mode&&json(a.layout)===json(b.layout))
 const prev=index(a),next=index(b)
 return {upsert:b.rows.filter(r=>json(prev.get(String(id(r))))!==json(r)),
  remove:a.rows.filter(r=>!next.has(String(id(r)))).map(id),order:b.rows.map(id)}
}
function apply(state,delta){
 const a=S.decode(state),map=index(a),changed=new Set()
 fields(delta,['upsert','remove','order'])
 const {remove,upsert,order}=delta
 check([remove,upsert,order].every(Array.isArray))
 for(const value of remove){
  const k=String(value)
  check(map.has(k)&&id(map.get(k))===value)
  changed.add(k);map.delete(k)
 }
 for(const r of upsert){
  const k=String(id(r))
  check(!changed.has(k))
  changed.add(k);map.set(k,r)
 }
 check(order.length===map.size)
 return S.decode({...a,rows:Array.from(order,value=>{
  const row=map.get(String(value))
  check(row&&id(row)===value)
  return row
 })})
}
// The host validates base ownership and performs the lesson head CAS.
// A branch is never part of the key. All moves use one revision chain.
function key({course,lesson,base,mode}){
 check([course,lesson,base].every(v=>typeof v==='string'&&v.trim())&&['guide','note'].includes(mode))
 return 'split/'+json([course,lesson,base,mode])
}
function snapshot(c,state,rev=0){
 const layer=S.decode(state)
 check(layer.base===c.base&&layer.mode===c.mode&&Number.isSafeInteger(rev)&&rev>=0)
 return {version:1,key:key(c),rev,layer}
}
function prior(c,state,layout){
 const empty=S.create(c.base,c.mode,layout)
 fields(layout,Object.keys(empty.layout))
 if(state===undefined)return snapshot(c,empty)
 fields(state,['version','key','rev','layer'])
 check(state.version===1&&state.key===key(c))
 const a=snapshot(c,state.layer,state.rev)
 check(json(a.layer.layout)===json(empty.layout))
 return a
}
function change(c,state,after){
 const b=S.decode(after),a=prior(c,state,b.layout),next=snapshot(c,b,a.rev+1)
 return {next,change:[a.key,'split',{version:1,rev:next.rev,layout:b.layout,delta:diff(a.layer,b)}]}
}
function replay(c,state,change){
 check(Array.isArray(change)&&change.length===3)
 const [k,op,v]=change
 check(k===key(c)&&op==='split')
 fields(v,['version','rev','layout','delta'])
 const a=prior(c,state,v.layout)
 check(v.version===1&&v.rev===a.rev+1)
 return snapshot(c,apply(a.layer,v.delta),v.rev)
}
return Object.freeze({diff,apply,key,snapshot,change,replay})
});

;((root,factory)=>{
 if(typeof module==='object'&&module.exports)module.exports=factory(root,require('./geometry-core.js'),require('./geometry-draw.js'))
 else root.zxGeoPDF=factory(root,root.zxGeometry)
})(globalThis,(root,G,draw)=>{
'use strict'
function check(ok){if(!ok)throw new TypeError('Invalid geometry PDF data')}
function rect(r){
 check(Array.isArray(r)&&r.length===4&&Array.from(r).every(Number.isFinite)&&r[0]<=r[2]&&r[1]<=r[3])
 return r.slice()
}
function themeOK(theme){check(['dark','paper','sky'].includes(theme))}
function render(items,{emit,T,theme}){
 themeOK(theme)
 for(const {ops} of items)for(const op of ops)emit(op,T,theme)
}
// Keep the document clip constant even for rays and infinite lines.
function plan(layer,{zoom,clip}){
 check(Number.isFinite(zoom)&&zoom>0)
 const area=rect(clip),occupied=[]
 const items=G.decode(layer).fig.map(s=>{
  const {ops,bounds}=(root.zxGeoDraw||draw).model(s,{zoom,clip:area.slice(),selected:false,occupied})
  check(Array.isArray(ops))
  return {id:s.id,ops,bounds:rect(bounds)}
 })
 const bounds=items.map(({id,bounds})=>({id,bounds:bounds.slice()}))
 function pages(cuts,factor=1){
  check(Number.isFinite(factor)&&factor>0)
  const buckets=cuts.map(([a,b],i)=>{
   check(Number.isFinite(a)&&Number.isFinite(b)&&a<b&&(!i||a>=cuts[i-1][1]))
   return []
  })
  for(const item of items){
   const [l,t,r,b]=item.bounds
   if(l>=area[2]||r<=area[0])continue
   let lo=0,hi=cuts.length
   while(lo<hi){
    const mid=Math.floor((lo+hi)/2)
    if(cuts[mid][1]<=t*factor)lo=mid+1
    else hi=mid
   }
   for(let i=lo;i<cuts.length&&cuts[i][0]<b*factor;i++)buckets[i].push(item)
  }
  return buckets.map(bucket=>({ids:bucket.map(v=>v.id),paint:options=>render(bucket,options)}))
 }
 return {bounds,pages,paint:options=>render(items,options)}
}
const bounds=(layer,options)=>plan(layer,options).bounds
const paint=(layer,options)=>plan(layer,options).paint(options)
// PDF numbers cannot use exponential notation.
function num(x){
 check(Number.isFinite(x)&&Math.abs(x)<1e15)
 return x.toFixed(8).replace(/\.?0+$/,'')||'0'
}
const nums=a=>a.map(num).join(' ')
function path(d){
 check(typeof d==='string')
 const tokens=[],re=/[MLCQZ]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?|[,\s]+/gy
 for(let i=0;i<d.length;){
  const match=re.exec(d)
  check(match)
  if(!/^[,\s]/.test(match[0]))tokens.push(match[0])
  i=re.lastIndex
 }
 check(tokens[0]==='M')
 let i=0,cmd,x,y,x0,y0
 const out=[],next=()=>Number(tokens[i++])
 while(i<tokens.length){
  if(/^[MLCQZ]$/.test(tokens[i]))cmd=tokens[i++]
  if(cmd==='Z'){out.push('h');x=x0;y=y0;cmd=null;continue}
  check(cmd)
  let p=next(),q=next()
  if(cmd==='Q'){
   const u=next(),v=next()
   out.push(nums([(x+2*p)/3,(y+2*q)/3,(u+2*p)/3,(v+2*q)/3,u,v])+' c')
   x=u;y=v
  }else if(cmd==='C'){
   const a=next(),b=next()
   x=next();y=next();out.push(nums([p,q,a,b,x,y])+' c')
  }else{
   out.push(nums([p,q])+(cmd==='M'?' m':' l'))
   if(cmd==='M'){x0=p;y0=q;cmd='L'}
   x=p;y=q
  }
 }
 return out.join('\n')
}
// Return ASCII page commands. Merge states and fonts into their respective resource dictionaries.
function stream(page,{T,theme,height,clip,palette=root.zxPalette?.themes,roles,glyphs}){
 themeOK(theme)
 const p=palette?.[theme],colors=roles||{shape:p.main||p.pen[1],text:p.text||p.pen[3]}
 const [l,t,r,b]=rect(clip),states=new Map(),lines=['q','1 0 0 -1 0 '+num(height)+' cm',
  nums([l,t,r-l,b-t])+' re W n',nums(T.matrix)+' cm','1 J 1 j']
 let fonts=''
 function color(role,operator){
  check(role==='shape'||role==='text')
  const hex=colors[role]
  check(/^#[0-9a-f]{6}$/i.test(hex))
  lines.push(nums(hex.slice(1).match(/../g).map(h=>parseInt(h,16)/255))+' '+operator)
 }
 function emit(op){
  const a=op.opacity??1
  check(a>=0&&a<=1)
  const alpha=num(a),name='/ZG'+alpha.replace('.','_')
  states.set(name,name+' << /Type /ExtGState /CA '+alpha+' /ca '+alpha+' >>')
  lines.push('q',name+' gs')
  if(op.fill)color(op.fill,'rg')
  if(op.type==='path'){
   if(op.stroke){
    color(op.stroke,'RG')
    const dash=typeof op.dash==='string'&&op.dash.trim()?op.dash.trim().split(/[,\s]+/).map(Number):op.dash||[]
    check(op.width>0&&Array.isArray(dash)&&dash.every(n=>n>=0)&&(!dash.length||dash.some(n=>n>0)))
    lines.push(num(op.width)+' w','['+nums(dash)+'] 0 d')
   }
   check(op.stroke||op.fill)
   lines.push(path(op.d),op.stroke?(op.fill?'B':'S'):'f')
  }else{
   check(op.type==='text'&&op.fill&&op.size>0)
   if(glyphs)lines.push(path(glyphs(op)),'f')
   else{
    const text=String(op.text).replace(/\u2212/g,'-')
    check(/^[ -~]+$/.test(text)&&['start','middle','end'].includes(op.anchor))
    fonts='/ZGFont << /Type /Font /Subtype /Type1 /BaseFont /Courier >>'
    const x=op.p[0]-op.size*.6*text.length*({start:0,middle:.5,end:1})[op.anchor]
    lines.push('BT /ZGFont '+num(op.size)+' Tf 1 0 0 -1 '+nums([x,op.p[1]])+' Tm ('+
     text.replace(/[\\()]/g,'\\$&')+') Tj ET')
   }
  }
  lines.push('Q')
 }
 page.paint({emit,T,theme})
 lines.push('Q','')
 return {cmd:lines.join('\n'),states:[...states.values()].join(' '),fonts}
}
return Object.freeze({bounds,paint,plan,stream})
});
;((root,factory)=>{
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./geometry-split.js'),require('./geometry-pdf.js'))
 else root.zxSplitPDF=factory(root.zxSplit,root.zxGeoPDF)
})(globalThis,(S,P)=>{
'use strict'
// One visible layer and one label occupancy map for the entire overlay.
function plan(state,branch){
 return P.plan(S.layer(state,branch),{zoom:1,clip:S.clip(state)})
}
return Object.freeze({plan})
});

;window.zxGeoOutput=(()=>{
// Trace the installed browser fallback at high resolution into closed PDF outlines.
// Opposite edges cancel. The orientation of counters is retained.
const cache=new Map()
function font(text){return (/^[A-Za-z]$/.test(text)?'italic ':'')+'96px Georgia,"Microsoft YaHei",sans-serif'}
function trace(text){
 if(cache.has(text))return cache.get(text)
 const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true})
 g.font=font(text);const width=g.measureText(text).width
 c.width=Math.ceil(width)+80;c.height=192
 g.font=font(text);g.textBaseline='middle';g.fillText(text,40,96)
 const w=c.width,h=c.height,data=g.getImageData(0,0,w,h).data,edges=new Map()
 const on=i=>data[4*i+3]>=110
 function edge(a,b){if(!edges.has(a))edges.set(a,[]);edges.get(a).push(b)}
 for(let i=0;i<w*h;i++)if(on(i)){
  if(!on(i-w))edge(i,i+1)
  if(!on(i+1))edge(i+1,i+w+1)
  if(!on(i+w))edge(i+w+1,i+w)
  if(!on(i-1))edge(i+w,i)
 }
 const path=[]
 while(edges.size){
  const start=edges.keys().next().value
  let a=start,d=0
  do{
   const set=edges.get(a),b=set.pop()
   if(!set.length)edges.delete(a)
   if(b-a!==d)path.push([d?'L':'M',a%w-40,Math.floor(a/w)-96])
   d=b-a;a=b
  }while(a!==start)
  path.push(['Z'])
 }
 if(!path.length)throw Error('无法获得字形 '+text)
 const result={path,width};if(cache.size>512)cache.clear();cache.set(text,result);return result
}
function glyphs(op){
 const {path,width}=trace(String(op.text)),s=op.size/96,x=op.p[0]-width*s*({start:0,middle:.5,end:1})[op.anchor]
 return path.map(([k,u,v])=>k==='Z'?k:k+(x+u*s).toFixed(4)+' '+(op.p[1]+v*s).toFixed(4)).join(' ')
}
async function compress(data){
 return new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('deflate'))).blob()
}
function jpeg(c){return new Promise((ok,no)=>c.toBlob(v=>v?ok(v):no(Error('合成失败')),'image/jpeg',.96))}
async function page(c,mask,plan,T,clip,a4,layers=[{plan,T,clip}],noteTheme){
 const actual=zxTheme.id,theme=noteTheme||actual,roles=zxGeoDraw.themes[theme],w=c.width,h=c.height,g=c.getContext('2d')
 const W=a4?595.276:1000,H=a4?841.89:Math.round(1000*h/w),sx=W/w,sy=H/h
 const geo={cmd:"",states:""},states=new Set()
 geo.base=await jpeg(c)
 for(const {plan,T,clip} of layers){
 const m=T.matrix,scaled=zxGeometry.transform([m[4]*sx,m[5]*sy],[m[0]*sx,m[3]*sy])
 const part=zxGeoPDF.stream(plan,{T:scaled,clip:clip.map((v,i)=>v*(i%2?sy:sx)),theme,height:H,roles,glyphs})
 geo.cmd+=part.cmd
 for(const state of part.states.split(/ (?=\/ZG)/))states.add(state)
 g.save();g.beginPath();g.rect(clip[0],clip[1],clip[2]-clip[0],clip[3]-clip[1]);g.clip();g.transform(...m)
 plan.paint({theme,T,emit:op=>{
  const p=new Path2D(op.type==='text'?glyphs(op):op.d)
  g.globalAlpha=op.opacity??1
  if(op.fill){g.fillStyle=roles[op.fill];g.fill(p)}
  if(op.stroke){g.lineJoin=g.lineCap='round';g.strokeStyle=roles[op.stroke];g.lineWidth=op.width;g.setLineDash(op.dash||[]);g.stroke(p)}
 }})
 g.restore()
 }
 geo.states=[...states].join(" ");g.drawImage(mask,0,0)
 const data=mask.getContext('2d').getImageData(0,0,w,h).data
 mask.width=0
 if(data.some((a,i)=>i%4===3&&a)){
  const rgb=new Uint8Array(w*h*3),alpha=new Uint8Array(w*h)
  for(let i=0,j=0;i<w*h;i++){rgb[j++]=data[i*4];rgb[j++]=data[i*4+1];rgb[j++]=data[i*4+2];alpha[i]=data[i*4+3]}
  ;[geo.rgb,geo.alpha]=await Promise.all([compress(rgb),compress(alpha)])
 }
 const blob=await jpeg(c);c.width=0
 if(zxTheme.id!==actual)throw Error('主题变化，请重试')
 return {w,h,blob,geo,a4}
}
// Only the underlay is DCT encoded. Vector paths and Flate masks are separate.
async function checkJPEG({geo,blob}){
 const b=geo?.base||blob
 if(!(b instanceof Blob)||b.type!=='image/jpeg'||b.size<4)throw Error('PDF 底图不是 JPEG，请重试')
 const h=new Uint8Array(await b.slice(0,3).arrayBuffer())
 if(h[0]!==255||h[1]!==216||h[2]!==255)throw Error('PDF 底图编码异常，请重试')
}
async function pdf(images,diagram){
 await Promise.all(images.map(checkJPEG))
 const parts=[],offset=[0],enc=new TextEncoder()
 let size=0,n=3
 const push=v=>{const b=typeof v==='string'?enc.encode(v):v;size+=b.size??b.length;parts.push(b)}
 function obj(id,s,b){
  offset[id]=size;push(id+' 0 obj\n<< '+s)
  if(b){push(' /Length '+b.size+' >>\nstream\n');push(b);push('\nendstream\n')}
  else push(' >>\n')
  push('endobj\n')
 }
 push('%PDF-1.4\n%âãÏÓ\n')
 obj(1,'/Type /Catalog /Pages 2 0 R')
 const kids=[]
 for(const {w,h,blob,geo,a4,lines=[]} of images){
  const id=n,W=a4?595.276:1000,H=a4?841.89:Math.round(1000*h/w)
  kids.push(id+' 0 R');n+=geo?.rgb?5:3
  const paint=name=>'q\n'+W+' 0 0 '+H+' 0 0 cm\n/'+name+' Do\nQ\n'
  const states=[...new Set(lines.map(l=>+l.alpha.toFixed(5)))].map(a=>'/A'+a+' << /Type /ExtGState /CA '+a+' >>').join(' ')
  const cmd=paint('P')+(lines.length?diagram(lines,w,h,W,H):'')+(geo?.cmd||'')+(geo?.rgb?paint('Ink'):'')
  obj(id,'/Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /ExtGState << '+states+' '+(geo?.states||'')+' >> /XObject << /P '+(id+2)+' 0 R '+(geo?.rgb?'/Ink '+(id+3)+' 0 R':'')+' >> >> /Contents '+(id+1)+' 0 R')
  obj(id+1,'',new Blob([cmd]))
  const im='/Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /BitsPerComponent 8 /ColorSpace /Device'
  obj(id+2,im+'RGB /Filter /DCTDecode',geo?.base||blob)
  if(geo?.rgb){obj(id+3,im+'RGB /Filter /FlateDecode /SMask '+(id+4)+' 0 R',geo.rgb);obj(id+4,im+'Gray /Filter /FlateDecode',geo.alpha)}
 }
 obj(2,'/Type /Pages /Count '+kids.length+' /Kids ['+kids.join(' ')+']')
 const pos=size
 push('xref\n0 '+n+'\n0000000000 65535 f \n')
 for(const v of offset.slice(1))push(String(v).padStart(10,'0')+' 00000 n \n')
 push('trailer\n<< /Size '+n+' /Root 1 0 R >>\nstartxref\n'+pos+'\n%%EOF\n')
 return new Blob(parts,{type:'application/pdf'})
}
return {page,pdf,glyphs,checkJPEG}
})();

;window.zxGeometryHost=(surface,scope,opts)=>{
 const parent=surface.parentElement,svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),root=document.createElement('div')
 svg.classList.add('zxGeoSheet')
 const position='position:absolute;pointer-events:none;overflow:hidden;margin:0;padding:0;'
 svg.style.cssText=position+'z-index:'+Math.max(0,(parseInt(getComputedStyle(surface).zIndex)||1)-1)
 root.style.cssText=position+'z-index:80'
 surface.before(svg);parent.append(root)
 function fit(){
  const rect=surface.getBoundingClientRect(),box=parent.getBoundingClientRect()
  for(const el of [svg,root]){
   if(opts.split){
    el.style.left=rect.left-box.left-parent.clientLeft+parent.scrollLeft+'px'
    el.style.top=rect.top-box.top-parent.clientTop+parent.scrollTop+'px'
    el.style.width=rect.width+'px';el.style.height=rect.height+'px'
    continue
   }
   el.style.left=surface.offsetLeft+'px';el.style.top=surface.offsetTop+'px'
   el.style.width=surface.clientWidth+'px';el.style.height=surface.clientHeight+'px'
  }
 }
 if(opts.split){
  root.addEventListener('pointerdown',opts.start,true)
  root.addEventListener('keydown',opts.start,true)
 }
 fit()
 const api=zxGeoUI.mount({...opts,scope,svg,root,drawHandles:false,
  getClip(){
   const T=opts.getTransform(),r=surface.getBoundingClientRect()
   return [...T.toDoc([r.left,r.top]),...T.toDoc([r.right,r.bottom])]
  },
  preview(){},straightEnabled:window.zxLineEnabled!==false,onStraightChange:window.zxLineToggle})
 const ro=new ResizeObserver(()=>{fit();if(surface.clientWidth&&surface.clientHeight)api.refresh()})
 ro.observe(surface)
 return {toggle:api.toggle,exit:api.exit,refresh:api.refresh,cancel:api.cancel,destroy(){ro.disconnect();try{api.destroy()}finally{svg.remove();root.remove()}}}
}
window.zxLineToggle=value=>{
 window.zxLineEnabled=value
 for(const r of [document,document.querySelector('#zxNotebook>div')?.shadowRoot])if(r)
 for(const el of r.querySelectorAll('#noteLine,#zxLineToggle'))el.checked=value
 window.dispatchEvent(new Event('zxlinechange'))
}

// Loaded in bridge before any course code. Legacy maps are immutable inputs.
const renderOnly=window.name==='zx-local-render'&&parent!==window
const schema=1,engine='220e245bea4f85f44c078172bcccaa45f3931c879689ac45bf2364871278f70b',uid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
// Only the reviewed v1 pilot uses this same event/scene schema.
const pilotEngine={
 "poly": "3ce4527e7149c31288a5ccce8e3867256ede9907eb75c7c0768208cd18d3e704",
 "rev": "54d74fe94bbb2aa517dbd6678a41adf8a60ff5bf4b297d9044bc2ea8469d1b59",
 "sine": "c2a781b7c2e6af8b96da7bcf07f85798e697715a7e26a2d7602a37db0dae1f88",
 "tri": "6e6652b9359b81d35b3e5c86ad8b59d11199d57f6fef5bea1d370c78da5fa792",
 "cosine": "d417b2f36c1db73dd13a0eb6c35c3743e55927942596500c7bc4b73d0cebcdc9"
}[id]
const phaseOne={"poly":"f94aaca90e6801c7597adae17bef6f09f4232ed3ec549803b4f22e0fb99a5e6e","rev":"99b1c1f0b18d7778c237465d6d83a738957dd11e8a587589df483e258a831c8c","sine":"83fcdb3efa30f3feb76c50caffeb5651d3aab47b7e7748d63ca59120b03a5256","tri":"6f7f6d2c8a3b265fe31e2fe7c88727c4cfb26e2a73f014ca39b7d8af3e28ef0e","cosine":"ef162cb12a72c13649f36e8956628053f8038594edb11b4564f46c0ada8618e0"}[id]
const published120={"poly":"631822092a02c600dae871106318162e438feb979aed1bf9e72c36c30abb184a","rev":"2e6111266913b2b3ed7113501d6fd0210c9b76ffb7db9227ba7a7967c046c64f","sine":"a2921302accaf89dc2a3c90625b8c74cd0e583087b6c649c3b5215106398418d","tri":"510280eb89bbd9ac5f6af95acb7d952dd3f4baa2dbc1dc4d5afe79467525aafa","cosine":"0a7ff9870bc920cffef54d391c9b1400a89b549a5161fe072a3c46262db3a222"}[id]
const reviewed115={"poly":"551a3c3f14ce246dd2231f065ffeb884cff88b7ce75a623aa392a673d6ac0d0e","rev":"c118ea77e334ddf05185598665815845c30c0c7050303f0d0876c321a6da5834","sine":"3066ccb33cfc5f85cfdf714373df3802a5f8421581828063a1a8c4047df8e784","tri":"8e13199b5525b49a119e406fddc3d3ce13d8a8a982cc9b7c16ff335949e5eff9","cosine":"2b9d0c39b86741c12195cb113887b47fe7ddb713017632bcc730da6d50cd79bc"}[id]
const trial115={"poly":"0467b0f805a6bc6644db7ba171c848801b5a88d4cf0d8cd8b15b269534b80656","rev":"86618894e0235cb25e7cba5366dc5cd8d460cd61aeda425e8af5f342e8303849","sine":"4f78c435b9203b63f64d7100f2b3e05f487e13b574495d759285aacce0b2f149","tri":"0da48bef1cb6c5c6164a6cc2f9556b9ed106569b2b1f80f1c3c82d995baabc5f","cosine":"cab572c5d9e5bca3d6262f38f51b71b5848e2fbec11857278e56e81c69ee56f8"}[id]
const accepted115={"poly":"d04177eaea2733778765598749b4544483e60025adda648c86f126bd061705f2","rev":"ae822cb2b19f0b942a3a4115a78c410a6c02479a248c6f4d4d71c0d39c62f60e","sine":"c04332705a7c6269d02051bd22c88482e3287a5884350433355e0e1177673f93","tri":"f40f3180a5f2a550720451ab1a6f4a53356d6db12cd9f0475614b6244c1f9313","cosine":"86dc48051d06227d193607785a26435bf7c39e01bdaf3aaeb1ae0b532aff55a6"}[id]
const compatible=value=>value==='18e8615e977cd043ff0c365938cc1432c00e605bd7d53f58a175d879c9fb3213'||value==='6a6c5c25940afdaddfc5e4e4744968331f42d4e248144c654b1fb40fa2a3a752'||value==='64a7fe837ae80faa863e638e6ce8adf7862cb9ba31c069f8c01fd68d46ee42bc'||value==='faf2437219e3a8c279fe836265af564d092b8d49fd2e17b64072cccd729b3b3b'||value===published120||value===reviewed115||value===trial115||value===accepted115||value===phaseOne||value===engine||value==={"poly":"be57b19cf983938f8020c47f872675cc7da7ed625619e5c25f51c4d30e9f88e5","rev":"368382daffdb234053d502cfc8a52de7bf1057bc3a0f6cb2f28ffb972ae5e9ce","sine":"2b470fa93c44ac9cd8961fb76142db50851dc9ba95edfbc80e26d16cd167d662","tri":"43c16de152012e39eeddea6c20f725641cd6463c900b20dd7a254de042289a66","cosine":"e7b2f20e3dbd194104c6f99aed84bb9b741f81b488801b42b14b8762f386f1d9"}[id]||value==={"poly":"2350e92b7c80293b1dd32c2a96ec5141a6eace3b38cb6da8c8fa60c547d01a3a","rev":"68a174fcc4c3ad07e0bbe29e303e99ace2552b00fa95356cc6a926271d660d10","sine":"9ab82d393471e97c233cf4252fc0b261d12a565b294282a861324cda7dede1a2","tri":"6e910fde3f70c0759f4b33f2d1c6aaf9ed66bbf56e7145e5c6ec2c36f39a8def","cosine":"3a24f0cc38c70cc30ccdce8dae630991c70788fbfb5eaede0f6b2ed46b8a4747"}[id]||value==={"poly":"995ca9e4c80bbeed684ac10ddef4c6252857bf9562e479ccd314b1ecda502b47","rev":"6d1a6cd79c1ef1d6055ce1460b480f0aa8f79619486cf4873db8387d8b31b59b","sine":"785da923dc2a6210dab8bafb3432f43b89aa410b99259bf2622537a8f03e0d82","tri":"938cc9326b33ac35112cea2a4270873085458460cec8259b3c4759ca9602f894","cosine":"51dad54fc1621d8dd3d2204a70905b9482f90124f39dcfcdcdeeb97305674d05"}[id]||value==={"poly":"22740c8f6f4b4925f928a9490e98a89323aafb669c9b9daa47e7f81694633a3c","rev":"8d5efa956bdd5f0ea2fd1c172124b1369a8603c616b16630f0fc2435ee4256f5","sine":"34eee83627eb79dffcf8d1c895104b3e82a10d18d45aee711e391b63eb2c54bc","tri":"625a2418e1815c2ad1548dd704ca37d3f0c03dc446bd38b20bd5b75b1ef64ec2","cosine":"91bdf462e5256602efb3f28a9630864a226f4736819d632256573359071daf75"}[id]||value==={"poly":"330007334e9b9c59d70bec75c13c7dcb49f4f21870293eaa9ceb5a1033e951bd","rev":"6ea7923d6a523ec142e6332d17c25a7aef54da2e3250abc9615859d9e025a02a","sine":"27bb44b9f46d9dcd5e651fd234fe19e0c4a94b688b493b06d0904f36c85d8f82","tri":"b593799e7d9808cc727a6a5b1184ac78cf051d78bc59c1c35126dbf8d0b6cb2a","cosine":"38af1328c4aed4dc727dc5fdbc2cf6fc57e9a73b4d2a4b08bbd3092268e0043f"}[id]||value===pilotEngine||value==={"poly":"b8d09dafb6716f7e29f2c81a53119c8f0ee7d62520ca330a2c1f87161b18c558","rev":"3317b1e9ae0b3a279ea20310489c3244df2c298e6cfa789133685deca4e84d19","sine":"77cb914163760fcf67e7851d4f0af1829b613cbdeaaa99f412ecbe4cca13e69b","tri":"0d87b2301f17022005fdc75c3d4d33c8ebb1bd403645eebe4f097f3587f982ac","cosine":"41f94a77abebd9f2265b9e9adbadd48ee92da3c49a7c0670633fa43fed34a880"}[id]
const ink=window.zxInk=new Map(),legacy=new Set(),dirty=new Map(),sizes=new Map()
const queued=new Map(),boards=new Map(),confirmed=new Map(),pending=new Map()
const splits=new Map(),queuedSplits=new Map(),confirmedSplits=new Map(),pendingSplits=new Map()
// Legacy copies use only a timestamp. Lesson copies have two or three fields.
function owns(base){
 if(typeof base!=='string'||legacy.has(base))return false
 const [root,copy,...extra]=base.split('~')
 return !extra.length&&/^atlas2\/[^/]+\/(guide|note|black)$/.test(root)&&
  (copy===lesson||!!copy?.startsWith(lesson+'-')&&/^[a-z0-9]+$/.test(copy.slice(lesson.length+1)))
}
function splitContext(base){
 const [root]=base.split('~')
 if(!/^atlas2\/[^/]+\/(guide|note)$/.test(root)||!owns(base))throw Error('分栏图层归属不符')
 return {course:id,lesson,base,mode:root.split('/')[2]}
}
function putSplit(base,layer){
 if(!draft.ready||draft.incompatible||legacy.has(base))throw Error('当前只读')
 const c=splitContext(base),prev=queuedSplits.get(base)
 if(prev&&JSON.stringify(prev.layer.layout)!==JSON.stringify(layer.layout))throw Error('原版式已锁定')
 const state=zxSplitStore.snapshot(c,layer,(prev?.rev||0)+1)
 splits.set(base,state);pendingSplits.set(base,state)
}
function context(base){
 if(!owns(base)||!base.split('~')[0].endsWith('/black'))throw Error('图层归属不符')
 return {course:id,lesson,scope:'black',base,branch:'黑板',copy:base}
}
function putBoard(base,layer){
 if(!draft.ready||draft.incompatible)throw Error('当前只读')
 const c=context(base),prev=queued.get(base),state=zxGeoStore.snapshot(c,layer,(prev?.rev||0)+1)
 if(prev?.layer.fig.length&&String(prev.layer.frame)!==String(state.layer.frame))throw Error("黑板尺寸不符")
 boards.set(base,state)
 pending.set(base,state)
}
const lastValues=new Map()
let lesson=uid(),db,revision=0,closing=false,ready=renderOnly,problem='',tail=Promise.resolve(),held=false
const option=new URLSearchParams(location.search).get('zxPilot')||'B'
const draft=window.zxDraft={schema,engine,compatible,course:id,splits,putSplit,boards,putBoard,renderOnly,legacy,option,owns,
 get isolated(){return isolated},get unreadable(){return isolated&&!head},get lesson(){return lesson},get ready(){return ready&&!closing},get problem(){return problem},
 get revision(){return revision},get held(){return held||document.documentElement.hasAttribute('data-geo-edit')},set held(v){held=v},
 async settled(){do{await tail}while(running&&!problem);if(problem)throw Error(problem)},write,read,reset,reserve,assertHead,retryCleanup}
const documentId=uid(),pendingWrites=[],riskKey=prefix+'unconfirmed',diagKey=prefix+'faults'
let head=null,isolated=false,revisiting=false,running=false,retrying=false,lockedOut=false,volatile=false,notice='',attempts=0
let faults=[]
const safeCodes=['AbortError','QuotaExceededError','ConstraintError','InvalidStateError','UnknownError','VersionError','Blocked','Closed','Conflict','VersionChange','SecurityError','TimeoutError','MissingScene','DataError']
const sanitize=x=>({time:Number.isSafeInteger(x.time)?x.time:0,version:/^[0-9a-f]{16}$/.test(x.version)?x.version:'',code:safeCodes.includes(x.code)?x.code:'UnknownError',stage:['read','draft','note','noteRead','retry','scene','journal'].includes(x.stage)?x.stage:'draft',queue:Number.isSafeInteger(x.queue)?x.queue:0})
if(!renderOnly)try{
 faults=JSON.parse(localStorage.getItem(diagKey)||'[]').slice(-12).map(sanitize)
 revisiting=!!(sessionStorage.getItem(riskKey)||localStorage.getItem(riskKey))
}catch{volatile=true}
const issue=name=>Object.assign(Error(name),{name})
function announce(){
 if(renderOnly)return
 const risk=!!problem||retrying||pendingWrites.length>0
 try{if(problem||pendingWrites.some(t=>t.content)){sessionStorage.setItem(riskKey,'1');localStorage.setItem(riskKey,'1')}else if(!revisiting){sessionStorage.removeItem(riskKey);localStorage.removeItem(riskKey)}}catch{volatile=true}
 const message=(problem?'仅本窗口暂存，退出会丢失 · '+problem:pendingWrites.length?'保存中…':notice)+(revisiting?' 请核对重载前未确认末笔':'')+(volatile?' 诊断仅内存，重载会丢失':'')
 draft.message=message
 draft.risk=risk
 if(parent!==window)notify('storage')
 window.dispatchEvent(new Event('zxstorage'))
}
function fail(e,stage='draft'){
 const code=safeCodes.includes(e?.name)?e.name:'UnknownError'
 if(code==='Conflict'||code==='VersionError')lockedOut=true
 problem=isolated?'隔离临时页':lockedOut?'版本或写入权冲突':({QuotaExceededError:'空间不足',Blocked:'数据库被占用',Closed:'连接关闭',VersionChange:'数据库版本变化',AbortError:'事务中止'})[code]||'未能写入'
 faults.push(sanitize({time:Date.now(),version:engine.slice(0,16),stage,code,queue:pendingWrites.length}))
 faults=faults.slice(-12)
 try{localStorage.setItem(diagKey,JSON.stringify(faults))}catch{volatile=true}
 announce()
}
function openStore(name,stores){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(prefix+name,1)
  let cancelled=false
  const stop=e=>{cancelled=true;clearTimeout(timer);reject(e)}
  const timer=setTimeout(()=>stop(issue('TimeoutError')),8000)
  req.onblocked=()=>stop(issue('Blocked'))
  req.onerror=()=>stop(req.error)
  req.onupgradeneeded=()=>{if(cancelled||name.startsWith('recovered/'))return req.transaction.abort();for(const s of stores)req.result.createObjectStore(s)}
  req.onsuccess=()=>{
   clearTimeout(timer)
   const conn=req.result
   if(cancelled)return conn.close()
   conn.onversionchange=()=>{conn.close();fail(issue('VersionChange'),name==='draftB'?'draft':'note')}
   conn.onclose=()=>fail(issue('Closed'),name==='draftB'?'draft':'note')
   resolve(conn)
  }
 })
}
const copyId=new URLSearchParams(location.search).get('zxCopy')
const copy=copyId&&/^[a-f0-9]{32}$/.test(copyId)?'recovered/'+copyId:''
const stores=['meta','events','frames','strokes','journal','checkpoints']
draft.copy=copy
const connect=()=>copy?openStore(copy,stores):openStore('draftB',['meta','events','frames'])
const completed=tx=>new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||issue('AbortError'))})
async function read(store,key){
 const tx=db.transaction(store),r=tx.objectStore(store).get(key)
 await completed(tx);return r.result
}
function matches(a,b){
 return !a&&!b||!!a&&!!b&&['schema','lesson','active','rev','engine','writer'].every(k=>a[k]===b[k])
}
async function verify(){
 if(!matches(await read('meta','head'),head))throw issue('Conflict')
}
function drainWrites(){
 if(running||problem||!pendingWrites.length)return tail
 running=true
 tail=Promise.resolve().then(async()=>{
  while(!problem&&pendingWrites.length){
   const task=pendingWrites[0]
   try{await task.run();pendingWrites.shift()}
   catch(e){fail(e,task.stage);break}
  }
 }).finally(()=>{running=false;if(!retrying&&!problem&&!pendingWrites.length){notice='已保存';attempts=0}announce();if(!problem&&pendingWrites.length)drainWrites()})
 return tail
}
function enqueueWrite(stage,run,content=true){
 if(isolated||lockedOut)return tail
 pendingWrites.push({stage,run,content})
 announce()
 return drainWrites()
}
function write(changes=[],image){
 if(renderOnly||!ready||closing||draft.incompatible||isolated||lockedOut||image&&problem)return tail
 const rev=++revision,accepted=changes.filter(x=>x[1]==='geometry').map(([k])=>{const base=JSON.parse(k.slice(9))[3];return [base,boards.get(base)]})
 const splitAccepted=changes.filter(x=>x[1]==='split').map(([k])=>{const base=JSON.parse(k.slice(6))[2];return [base,splits.get(base)]})
 return enqueueWrite('draft',async()=>{
  const tx=db.transaction(['meta','events','frames'],'readwrite',{durability:'strict'})
  const meta=tx.objectStore('meta'),check=meta.get('head'),next={schema,lesson,rev,engine,active:true,writer:documentId}
  let conflict=false
  check.onsuccess=()=>{
   const h=check.result
   if(!matches(h,head)||(h?.rev||0)!==rev-1||h&&(h.lesson!==lesson||h.schema!==schema||h.active&&!compatible(h.engine))){conflict=true;tx.abort();return}
   if(changes.length)tx.objectStore('events').add(changes,[lesson,rev])
   if(image&&!retrying)tx.objectStore('frames').put(image.item,[lesson,image.token])
   meta.put(next,'head')
  }
  try{await completed(tx)}catch(e){throw conflict?issue('Conflict'):e}
  head=next
  for(const [base,state] of splitAccepted)confirmedSplits.set(base,state)
  for(const [base,state] of accepted)confirmed.set(base,state)
 },changes.some(([k])=>/^(atlas2|geometry|split|scene)\//.test(k)))
}
async function retry(){
 if(!problem||retrying)return
 if(isolated||lockedOut||attempts>=3)return alert('无法安全回写，请下载应急备份并保留窗口')
 retrying=true;attempts++
 try{
  await tail
  db?.close();db=await connect()
  await verify()
  await window.zxBook?.reconnect()
  await verify()
  problem='';notice='重试中…';announce()
  await drainWrites()
  if(!problem&&!pendingWrites.length){await verify();notice='已保存';attempts=0}
 }catch(e){fail(e,'retry')}
 finally{retrying=false;announce()}
}
function isolate(e,stage){
 isolated=true;fail(e,stage)
}
function mount(host,notes=false){
 if(renderOnly)return
 let clearSaved,wasProblem=false
 const small=matchMedia('(max-width:640px)'),bar=document.createElement('div'),label=document.createElement('span')
 bar.className='zxRisk';bar.setAttribute('role','status')
 bar.style.cssText='display:flex;flex:none;align-items:center;gap:5px;background:#792536;color:white;font:13px/1.3 sans-serif;overflow-x:auto;white-space:nowrap;padding:2px 6px;max-width:'+(notes?'100%':'min(52vw,530px)')
 bar.append(label)
 function action(title,fn){
  const b=document.createElement('button');b.textContent=title;b.onclick=fn;b.style.cssText='margin:0!important;background:#502037!important;color:white!important;font-size:13px!important;min-height:32px;padding:0 6px!important;flex:none';bar.append(b);return b
 }
 const pdf=action('导出 PDF',()=>draft.emergency(true))
 const raw=action('应急备份',()=>draft.emergency(false))
 action('重试',retry)
 const ack=action('已核对',()=>{revisiting=false;notice='';announce()})
 function update(){
  if(wasProblem&&!draft.risk&&!problem&&!revisiting&&!volatile){
   wasProblem=false
   bar.style.display='flex';label.textContent='已保存'
   for(const b of bar.querySelectorAll('button'))b.hidden=true
   clearTimeout(clearSaved);clearSaved=setTimeout(update,2400)
   return
  }
  if(problem)wasProblem=true
  for(const b of bar.querySelectorAll('button'))b.hidden=false
  label.title=draft.message||''
  label.textContent=small.matches&&problem?'仅本窗口暂存\n退出会丢失':label.title
  label.style.whiteSpace=small.matches?'pre-line':'nowrap'
  label.style.flex='none'
  pdf.textContent=small.matches?'PDF':'导出 PDF'
  raw.textContent=small.matches?'备份':'应急备份'
  pdf.setAttribute('aria-label','导出 PDF');raw.setAttribute('aria-label','应急备份')
  if(!problem&&!revisiting)bar.scrollLeft=0
  ack.hidden=!revisiting
  bar.style.display=problem||revisiting||volatile?'flex':'none'
 }
 if(notes)host.prepend(bar)
 else{host.append(bar);bar.style.pointerEvents='auto';bar.style.position='absolute';bar.style.right='4px';bar.style.top='0';bar.style.maxWidth='calc(100vw - 112px)'}
 small.addEventListener('change',update);window.addEventListener('zxstorage',update);update()
}
Object.assign(draft,{documentId,fail,isolate,issue,openStore,enqueueWrite,verify,retry,mount,summary:()=>JSON.stringify(faults.map(sanitize)),backup:()=>draft.emergency(false),
 snapshot:()=>({format:'zx-emergency',version:1,created:Date.now(),course:id,lesson,engine,schema,documentId,head,revision,isolated,queue:pendingWrites.length,entries:[...ink].filter(([k])=>!legacy.has(k)),boards:[...boards],splits:[...splits],confirmed:[...confirmed],confirmedSplits:[...confirmedSplits]})})
addEventListener('beforeunload',e=>{if(draft.risk){e.preventDefault();e.returnValue=''}})

// A shared lock protects open notebooks, including pages which have not written
// yet. Destructive transitions require sole access and an exact head match.
const lockName='zx-classroom/'+prefix
let release,holding
async function share(){
 if(!navigator.locks?.request)return
 await new Promise((resolve,reject)=>{
  holding=navigator.locks.request(lockName,{mode:'shared'},()=>new Promise(end=>{release=end;resolve()}))
  holding.catch(reject)
 })
}
function sameHead(h){
 return h?.schema===schema&&h.active===true&&h.lesson===lesson&&compatible(h.engine)&&h.rev===revision
}
async function assertHead(){
 while(draft.resume){
  const expected=revision
  await draft.settled()
  if(expected!==revision)continue
  const h=await read('meta','head')
  if(expected!==revision)continue
  if(!matches(h,head)||!sameHead(h))throw Error('其他窗口已修改本堂，请重开核对')
  return
 }
}
async function reserve(){
 if(problem||!draft.ready||draft.incompatible)throw Error('本堂只读，未提交笔记')
 // Reserve a head revision even for note-only edits. A stale classroom must
 // not clear a recently closed writer's notebook.
 draft.resume=true;write()
 await assertHead()
}
const validId=s=>typeof s==='string'&&/^[a-z0-9]+-[a-z0-9]+$/.test(s)
function removeBook(target){
 return new Promise((resolve,reject)=>{
  const r=indexedDB.deleteDatabase(prefix+'notebooks/'+target)
  r.onsuccess=resolve
  r.onerror=()=>reject(r.error)
  r.onblocked=()=>reject(Error('旧笔记库仍打开'))
 })
}
async function retryCleanup(){
 if(draft.risk||isolated||draft.incompatible)return draft.pending||0
 const tx=db.transaction('meta'),keys=tx.objectStore('meta').getAllKeys()
 await completed(tx)
 let count=0
 for(const k of keys.result){
  if(typeof k!=='string'||!k.startsWith('purge/'))continue
  const proof=await read('meta',k),h=await read('meta','head')
  if(!proof)continue
  if(!validId(proof.target)||k!=='purge/'+proof.target||proof.prefix!==prefix||
    h?.schema!==schema||h.lesson===proof.target||!(h.rev>=proof.rev)){count++;continue}
  try{
   await removeBook(proof.target)
   const done=db.transaction('meta','readwrite')
   done.objectStore('meta').delete(k)
   await completed(done)
  }catch{count++}
 }
 draft.pending=count
 return count
}
async function reset(){
 if(copy)throw Error("恢复副本不可清空，请返回原堂")
 if(draft.risk||!draft.ready||draft.incompatible||!draft.resume||!validId(lesson)||!release||window.zxBook?.open)
  throw Error('本堂不可清空。请检查版本、笔记窗口与浏览器独占锁支持')
 if(!confirm('已保存需要的所有分卷吗？清空只回收本堂批注、底图与笔记。')||
    !confirm('再次确认永久清空本堂并开始新课？旧版原件及其他课次保留。'))return
 // No await before closing the write gate. Drain only already accepted writes.
 flush();closing=true
 let switched=false
 try{
  await window.zxBook?.drain();await draft.assertHead()
  await draft.settled()
  release();release=null;await holding
  await navigator.locks.request(lockName,{ifAvailable:true},async lock=>{
   if(!lock)throw Error('仍有其他窗口打开本课，未清空。请关闭后重试')
   const tx=db.transaction(['meta','events','frames'],'readwrite',{durability:'strict'})
   const meta=tx.objectStore('meta'),check=meta.get('head'),next=uid()
   check.onsuccess=()=>{
    if(!matches(check.result,head)||!sameHead(check.result)||next===lesson){tx.abort();return}
    // Scalar second keys sort before the nested-array upper bound.
    const range=IDBKeyRange.bound([lesson],[lesson,[]],false,true)
    for(const name of ['events','frames'])tx.objectStore(name).delete(range)
    meta.put({prefix,target:lesson,rev:revision+1},'purge/'+lesson)
    meta.put({schema,lesson:next,rev:revision+1,engine,active:false},'head')
   }
   await completed(tx)
   switched=true
   window.zxBook?.disconnect()
   if(!copy)await retryCleanup().catch(()=>{draft.pending=1})
  })
  location.reload()
 }finally{
  if(!switched){
   if(!release)await share()
   closing=false
  }
 }
}
addEventListener('pageshow',e=>{if(e.persisted&&!draft.risk&&!renderOnly)verify().catch(e=>fail(e))})
function flush(append=false){
 if(!ready||renderOnly||closing||(!dirty.size&&!pending.size&&!pendingSplits.size))return !problem
 const changes=[]
 for(const [base,state] of pending){const p=zxGeoStore.boardChange(context(base),queued.get(base),state.layer);queued.set(base,p.next);boards.set(base,p.next);changes.push(p.change)}
 pending.clear()
 for(const [base,state] of pendingSplits){
  const p=zxSplitStore.change(splitContext(base),queuedSplits.get(base),state.layer)
  queuedSplits.set(base,p.next);splits.set(base,p.next);changes.push(p.change)
 }
 pendingSplits.clear()
 for(const [k,v] of dirty){
  if(typeof k!=='string'||! /^(atlas2|copies|selected|layout|views2|latest|scene|ssa3)\//.test(k))continue
  const add=append&&k.startsWith('atlas2/')&&v?.length>=(sizes.get(k)||0)
  const value=add?v.slice(sizes.get(k)||0):v
  if(k.startsWith('atlas2/'))sizes.set(k,v?.length||0)
  const json=JSON.stringify(value,(k,x)=>x instanceof Element?undefined:x)
  if(!k.startsWith('atlas2/')){
   if(lastValues.has(k)&&lastValues.get(k)===json)continue
   lastValues.set(k,json)
  }
  changes.push([k,value===undefined?'delete':add?'append':'set',json===undefined?null:JSON.parse(json)])
 }
 dirty.clear()
 if(changes.length&&(draft.resume||changes.some(([k])=>k.startsWith('atlas2/')||k.startsWith('geometry/')||k.startsWith('split/')))){draft.resume=true;write(changes)}
 // Idle navigation was never committed. First ink must persist the selected copy.
 else if(!draft.resume){lastValues.clear();sizes.clear()}
 return true
}
window.zxSave=()=>queueMicrotask(()=>flush())
window.zxFlush=flush
draft.loaded=(async()=>{
 if(renderOnly)return
 try{
  await share()
  if(!copy)for(const [k,v] of JSON.parse(localStorage.getItem(prefix+'ink')||'[]')){
   if(ink.has(k))throw Error('旧记录重复')
   ink.set(k,v);legacy.add(k)
  }
  db=await connect()
  const h=head=await read('meta','head')
  if(copy&&!h)throw issue("DataError")
  if(copy)notice="恢复副本 · 原堂保留"
  if(h){
   if(h.schema!==schema||!validId(h.lesson)||(!Number.isSafeInteger(h.rev)||h.rev<1||typeof h.active!=='boolean'))throw Error('草稿版本不支持')
   lesson=h.lesson;revision=h.rev;draft.resume=h.active
   const tx=db.transaction('events'),rows=tx.objectStore('events').getAll(IDBKeyRange.bound([lesson,0],[lesson,revision]))
   await completed(tx)
   const staged=new Map()
   for(const row of rows.result)for(const [k,op,v] of row){
    if(k.startsWith('split/')){
     const base=JSON.parse(k.slice(6))[2]
     staged.set(base,zxSplitStore.replay(splitContext(base),staged.get(base),[k,op,v]))
     continue
    }
    if(k.startsWith('geometry/')){
     const base=JSON.parse(k.slice(9))[3],state=zxGeoStore.boardReplay(context(base),boards.get(base),[k,op,v])
     boards.set(base,state);queued.set(base,state);confirmed.set(base,state);continue
    }
    if(op==='delete')ink.delete(k)
    else if(op==='append'){const arr=ink.get(k)||[];arr.push(...v);ink.set(k,arr)}
    else ink.set(k,v)
    if(k.startsWith('atlas2/'))sizes.set(k,ink.get(k)?.length||0)
   }
   for(const [base,state] of staged){
    const saved=ink.get('layout/'+base)
    if(state.layer.rows.length&&(!saved||!zxSplit.same(state.layer.layout,saved)))throw Error('分栏图层与原版不符')
   }
   for(const [base,state] of staged){
    splits.set(base,state);queuedSplits.set(base,state);confirmedSplits.set(base,state)
   }
   if(h.active&&!compatible(h.engine))draft.incompatible=true
  }
  ink.set=function(k,v){dirty.set(k,v);return Map.prototype.set.call(this,k,v)}
  ink.delete=function(k){dirty.set(k,undefined);return Map.prototype.delete.call(this,k)}
  if(!copy)await retryCleanup().catch(()=>{draft.pending=1})
  ready=true;announce()
 }catch(e){
  for(const m of [ink,legacy,queued,boards,confirmed,pending,splits,queuedSplits,confirmedSplits,pendingSplits,sizes,dirty])m.clear()
  lesson=uid();head=null;revision=0;draft.resume=false;draft.incompatible=false;ready=true
  isolate(e,'read')
 }
})();

// A recovered classroom uses a fresh database. Schema creation and all records
// share the versionchange transaction, so even a quota abort leaves no head.
draft.phaseOne=phaseOne
draft.accepted115=accepted115
draft.published120=published120
draft.reviewed115=reviewed115
draft.trial115=trial115
draft.copies=async()=>{
 const names=await indexedDB.databases()
 return names.filter(a=>a.name?.startsWith(prefix+'recovered/')&&a.version===1)
  .map(a=>a.name.slice(prefix.length+10)).filter(k=>/^[a-f0-9]{32}$/.test(k))
}
draft.restore=async({v,changes,summary})=>{
 if(draft.risk||!ready||closing||renderOnly)throw Error('请先完成保存')
 const key=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
 const name=prefix+'recovered/'+key
 return new Promise((ok,no)=>{
  const req=indexedDB.open(name,1)
  let created=false
  req.onerror=()=>no(Error('恢复事务失败，副本未提交'))
  req.onupgradeneeded=()=>{
   try{
    const db=req.result
    for(const store of stores)db.createObjectStore(store)
    const tx=req.transaction,meta=tx.objectStore('meta'),notes=v.notes,c={course:id,lesson:v.lesson,scope:'notebook'}
    meta.add({schema,lesson:v.lesson,rev:1,engine,active:true,writer:key},'head')
    meta.add({summary,time:Date.now()},'recovery')
    tx.objectStore('events').add(changes,[v.lesson,1])
    const prior=zxGeoStore.snapshot(c,zxGeometry.layer('notebook',null))
    zxGeoStore.put(meta,c,prior,zxGeoStore.prepare(c,prior,notes.layer).event)
    meta.add({...notes.book,version:1,rev:1,geometryRev:1,writer:key},id)
    for(const s of notes.strokes)tx.objectStore('strokes').add(s,s.id)
    created=true
   }catch{req.transaction.abort()}
  }
  req.onsuccess=()=>{req.result.close();if(created)ok(key);else no(Error('副本编号冲突'))}
 })
}
draft.copyInfo=async key=>{
 const db=await openStore('recovered/'+key,[])
 try{
  const tx=db.transaction('meta'),r=tx.objectStore('meta').get('recovery')
  await completed(tx);return r.result
 }finally{db.close()}
}
 let failed=false
 addEventListener('error',e=>{
  if(e.message||['LINK','SCRIPT','IMG'].includes(e.target?.tagName)){failed=true;notify('error')}
 },true)
 addEventListener('load',()=>{
  let tries=0
  function check(){
   if(failed)return
   if(id==='poly'||id==='rev'){
    if(!window.__course?.desk){
     if(++tries<100)return setTimeout(check,80)
     return notify('error')
    }
   }
   if(!window.zxProjection){
    if(++tries<120)return setTimeout(check,80)
    return notify('error')
   }
   notify('ready')
  }
  check()
 })
})()
