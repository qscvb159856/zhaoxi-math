import './geo.js?v=20261223-r1'
import './solids.js?v=20261223-r1'
import './figs.js?v=20261223-r1'
import './lessons.js?v=20261223-r1'

export const {Geo,Solids,Figs,LESSONS}=window
const byId=new Map(LESSONS.map(l=>[l.id,l]))
const {PI,sin,cos,tan,hypot,sqrt}=Math
const vec=a=>new THREE.Vector3(...a)
const center=vs=>vs.reduce((s,v)=>s.add(v),vec([])).divideScalar(vs.length)
const mid=(a,b)=>a.clone().lerp(b,.5)
const clamp=(v,min,max,fallback=min)=>Number.isFinite(+v)?Math.max(min,Math.min(max,+v)):fallback

// Each face fans out to triangles. The interior reference point makes
// unsigned tetrahedral volumes additive regardless of face winding.
export function measure({vertices:v,faces}){
  const refs=new Set(faces.flatMap(f=>f.indices))
  const c=center([...refs].map(i=>v[i]))
  const edges=new Map()
  let area=0, volume=0, valid=true
  for(const {indices:f} of faces){
    f.forEach((a,i)=>{
      const b=f[(i+1)%f.length],key=a<b?a+','+b:b+','+a
      edges.set(key,(edges.get(key)||0)+1)
    })
    const p=v[f[0]]
    if(f.length<3)valid=false
    for(let i=2;i<f.length;i++){
      const normal=v[f[i-1]].clone().sub(p).cross(v[f[i]].clone().sub(p))
      const d=Math.abs(normal.dot(p.clone().sub(c)))
      if(!(d>0))valid=false
      area+=normal.length()/2
      volume+=d/6
    }
  }
  const closed=valid&&volume>0&&refs.size-edges.size+faces.length===2&&[...edges.values()].every(x=>x===2)
  return {area,volume:closed?volume:null,closed}
}

function parameters(l,raw){
  const controls=(l.sliders??(l.slider?[l.slider]:[])).map(s=>({...s}))
  const params={}
  const input={...raw}
  if(l.id==='prism-area')input.h=input.h??input.l
  for(const s of controls){
    if(s.key==='b')s.max=Math.min(s.max,+(params.a-.1).toFixed(1))
    if(s.key==='l'&&l.id!=='prism-area'){
      const delta=(params.a-(params.b??0))/(2*sin(PI/params.n))
      s.min=Math.max(s.min,(Math.floor(delta*10+1e-9)+1)/10)
    }
    const value=clamp(input[s.key],s.min,s.max,s.value)
    params[s.key]=s.value=+(s.min+s.step*Math.round((value-s.min)/s.step)).toFixed(8)
  }
  if(l.id==='prism-area')controls.find(s=>s.key==='l').value=params.l=params.h
  if(l.tabs)params.tab=Math.round(clamp(raw.tab,0,l.tabs.length-1))
  if(l.model)params.stage=Math.round(clamp(raw.stage,0,l.model.stages.length-1))
  if(l.props)params.prop=Math.round(clamp(raw.prop,-1,l.props.length-1))
  if(l.model?.cutAnim||l.id==='fru-def')params.progress=clamp(raw.progress,0,1,l.id==='fru-def'?.5:1)
  return {controls,params}
}

function formula(kind,p){
  const prism=kind.startsWith('prism'), pyramid=kind.startsWith('pyramid')
  const {n,a}=p,b=prism?a:(p.b??0), angle=PI/n
  const r=a/(2*sin(angle)), rTop=b/(2*sin(angle))
  const delta=r-rTop
  const h=p.h??sqrt(p.l**2-delta**2), l=hypot(h,delta)
  const slant=hypot(h,delta*cos(angle))
  const base=n*a*a/(4*tan(angle)),top=n*b*b/(4*tan(angle))
  const lateral=n*(a+b)*slant/2,area=base+top+lateral
  const volume=h*(base+top+sqrt(base*top))/3
  const values={n,a,b,h,l,slant,base,top,lateral,area,volume,S侧:lateral,Stot:area,V:volume,_S:base}
  const opts={n,r,rBottom:r,rTop,h,phase:n===3?PI/6:0}
  const geo=prism?Geo.prism(opts):pyramid?Geo.pyramid(opts):Geo.frustum(opts)
  return {geo,values}
}

const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ'
function labels(geo,kind=geo.kind){
  const n=geo.vertices.length
  const fixed={cutI:'A B E D A₁ B₁ E₁ D₁',cutII:'D E C D₁ E₁ C₁',rest:'B C C′ B′ A′',wholeFrustum:'A B C A′ B′ C′',flatHex:'O A B C D E F'}
  const pair=['prism','box','frustum','prismatoid','oblique','skewFrustum','rhombusPrism','rhombusFrustum'].includes(kind)
  return geo.vertices.map((_,i)=>({i,t:fixed[kind]?.split(' ')[i]??(pair&&i>=n/2?letters[i-n/2]+'₁':geo.kind==='pyramid'&&i===n-1?'P':letters[i])}))
}

const part=(id,geo,name='',position=[0,0,0])=>({id,geo,name,position,labels:geo?labels(geo):[],hi:{},aux:[],aux2:[]})
function revolution(id,kind,rBottom,h,rTop,position){
  const name={cone:'圆锥',cylinder:'圆柱',frustum:'圆台'}[kind]
  return {...part(id,null,name,position),revolution:{kind,opts:{rBottom,h,rTop:kind==='cone'?0:kind==='cylinder'?rBottom:rTop}}}
}
function group(kind,l){
  const prism=(n,r,h,x,z=0)=>part('prism',Geo.prism({n,r,h}),'棱柱',[x,0,z])
  const pyr=(n,r,h,x,z=0)=>part('pyramid',Geo.pyramid({n,r,h}),'棱锥',[x,0,z])
  const fru=(rBottom,rTop,h,x,z=0)=>part('frustum',Geo.frustum({n:4,rBottom,rTop,h}),'棱台',[x,0,z])
  switch(kind){
    case 'cover':return [prism(6,.68,1.3,-4),pyr(4,.82,1.6,0),fru(.86,.48,1.16,4)]
    case 'mixed':return [pyr(4,.88,1.7,-3),fru(.92,.52,1.3,0),prism(5,.84,1.4,3)]
    case 'map':return [prism(6,.55,1,-3.9,.4),pyr(4,.6,1.18,-2.3,-.5),fru(.6,.34,.88,-.75,.4),
      ...['cylinder','cone','frustum'].map((k,i)=>revolution('rev'+i,k,.62,1.2,.36,[[1,0,.4],[2.6,0,-.5],[4.15,0,.4]][i]))]
    case 'prismRevolution':return [{...prism(5,.95,1.5,-1.7),name:'五棱柱'},revolution('cylinder','cylinder',.95,1.5,.95,[1.7,0,0])]
    case 'heroPrism':return [prism(5,1.05,1.75,0)]
    case 'heroPyramid':return [pyr(4,1.15,2.05,0)]
    case 'heroFrustum':return [fru(1.2,.68,1.6,0)]
    case 'quiz':return l.items.map(({id,geo:s})=>s.type==='revolution'?revolution(id,s.kind,.9,1.5,.5):{...(s.type==='prism'?prism(s.n,.9,1.5,0):pyr(s.n,.95,1.7,0)),id})
  }
}

// Adjacent lateral rays meet when their shared side shrinks to zero.
// The smaller of the two side ratios gives the earliest t=1/(1-k).
function extensions(item,apex){
  const v=item.geo.vertices,n=v.length/2
  const add=(indices,b,t)=>{
    item.labels.push({p:b.toArray(),t})
    for(const i of indices)item.aux.push({a:v[i+n],b,tip:t})
  }
  if(apex)return add(Array.from({length:n},(_,i)=>i),apex,'P')
  const ratio=i=>v[i+n].distanceTo(v[i+n+1])/v[i].distanceTo(v[i+1])
  const k0=ratio(0),k1=ratio(1),first=k0<=k1?0:1
  const t=1/(1-Math.min(k0,k1))
  for(const i of [first,first+2]){
    const j=(i+1)%4
    add([i,j],mid(v[i],v[j]).lerp(mid(v[i+n],v[j+n]),t),i===first?'P':'Q')
  }
}

function solution(l,p,stage){
  const parts=l.model.parts.filter(s=>stage.visible.includes(s.id)).map(s=>{
    const geo=Geo.fromSpec(s.geo),v=geo.vertices
    const item=part(s.id,geo)
    item.dots=s.dots
    item.auxColor=s.auxColor
    item.labels=s.labels?.slice()??labels(geo,s.geo.kind)
    if(l.id==='pyr-q4'){
      item.labels.push({t:'P',p:[0,0,0]})
      if(p.stage===4)item.labels.push({t:'M',p:mid(v[0],v[1]).toArray()})
    }
    if(l.id==='prism-q6')item.labels.push({t:'D',p:v[1].clone().lerp(v[2],2/3).toArray()})
    if(l.id==='fru-q4'&&(p.stage===1||p.stage===2))
      item.labels.push({t:'H',p:[v[4].x,v[0].y,v[4].z]})
    item.hi=stage.hi?.[s.id]??{}
    for(const key of ['aux','aux2'])item[key]=(stage[key]?.[s.id]??[]).map(x=>({a:x.p?vec(x.p):v[x.a],b:x.q?vec(x.q):v[x.b]}))
    if(s.geo.kind==='prismatoid')extensions(item)
    if(l.id==='fru-q2'&&p.stage===4){
      const {h,rBottom,rTop}=s.geo.opts
      extensions(item,vec([0,h/(1-rTop/rBottom),0]))
    }
    if(l.id==='prism-q6'&&p.stage===0){
      const d=v[1].clone().lerp(v[2],2/3)
      item.aux=[{a:v[0],b:d},{a:d,b:v[4]},{a:v[0],b:v[4]},{a:v[2],b:v[4]}]
    }
    return item
  })
  const ca=l.model.cutAnim
  if(ca&&p.stage===ca.to&&p.progress<1){
    const whole=Geo.fromSpec(l.model.parts.find(s=>s.id===ca.whole).geo)
    const [a,b,c,d]=ca.cut.map(i=>whole.vertices[i])
    const dir=c.clone().sub(b).cross(d.clone().sub(b)).normalize()
    if(dir.dot(a.clone().sub(b))<0)dir.negate()
    const geo=Geo.custom({v:[a,b,c,d].map(x=>x.toArray()),f:[[0,1,2],[0,1,3],[0,2,3],[1,2,3]],ft:['base','side','side','section']})
    const t=p.progress**2*(3-2*p.progress)
    const cut=part('cut',geo,'截去的三棱锥',dir.multiplyScalar((ca.dist??2)*t).toArray())
    cut.labels[3].t='A′'
    cut.opacity=Math.min(1,(1-t)*4)
    parts.push(cut)
  }
  return parts
}

export function scene(ref,raw={}){
  const lesson=typeof ref==='string'?byId.get(ref):typeof ref==='number'?LESSONS[ref]:ref
  if(!lesson)throw new RangeError('未知课件页 '+ref)
  const kind=lesson.scene?.kind??'solution'
  const {controls,params:p}=parameters(lesson,raw)
  const stage=lesson.model?.stages[p.stage]??null
  const frame={lesson,kind,params:p,controls,parts:[],values:{},net:null,stage}
  if(stage){frame.parts=solution(lesson,p,stage);return construct(frame)}
  const multi=group(kind,lesson)
  if(multi){frame.parts=multi;return frame}
  const n=p.n??lesson.scene.n??4,phase=n===3?PI/6:0
  let geo,apex
  if(lesson.formulas){
    const result=formula(kind,p)
    geo=result.geo
    frame.values=result.values
  }else if(kind.endsWith('Net')){
    const type=kind.slice(0,-3)
    const [r,h]=({prism:[.95,1.5],pyramid:[1,1.7],frustum:[1.05,1.4]})[type]
    const opts={n,r,h,phase,rBottom:r,rTop:.6}
    geo=Geo[type](opts)
    frame.net=Solids.net(type,opts)
  }else switch(kind){
    case 'defSolid':geo=Geo.fromSpec(lesson.def3d.geo);break
    case 'prism':geo=Geo.prism({n,r:1,h:lesson.id==='euler'?Math.SQRT2:1.6});break
    case 'prismTab':{
      const s=lesson.tabs[p.tab].geo
      geo=Geo.prism(s.type==='parallelopiped'?{n:4,r:1.05,h:1.35,skew:.42,phase:PI/4}:{n:s.n,r:1,h:1.6,skew:s.skew})
      break
    }
    case 'pyramid':geo=Geo.pyramid({n,r:1,h:1.8,phase});break
    case 'regularPyramid':geo=Geo.pyramid({n,r:1.05,h:1.9,phase:PI/n});break
    case 'tetra':geo=Geo.regularTetra({edge:1.55});break
    case 'frustum':geo=Geo.frustum({n,rBottom:1.1,rTop:.62,h:1.5,phase});break
    case 'frustumNamed':
      geo=Geo.frustum({n,rBottom:1.15,rTop:.66,h:1.55})
      apex=1.55*1.15/(1.15-.66)
      break
    case 'frustumCut':{
      apex=2.6
      const h=.4+1.2*p.progress
      geo=Geo.frustum({n,rBottom:1.15,rTop:1.15*(1-h/apex),h})
      frame.values={h,ratio:1-h/apex}
      break
    }
    default:throw new RangeError(kind)
  }
  const item=part('main',geo)
  frame.parts.push(item)
  if(lesson.def3d)item.labels=lesson.def3d.labels.slice()
  if(apex){
    extensions(item,vec([0,apex,0]))
    if(kind==='frustumCut')item.hi={faces:['top']}
  }
  if(['tetra','regularPyramid'].includes(kind)){
    item.aux2=[{a:vec([]),b:geo.vertices.at(-1)}]
    item.labels.push({p:[0,0,0],t:'O'})
  }
  const hi=lesson.props?.[p.prop]?.hi
  if(hi)item.hi={faces:hi.filter(t=>t!=='lateral'),edges:hi.filter(t=>t==='lateral')}
  // Keep the original lesson indices and topology while varying one condition.
  const id=lesson.id
  if(['prism-def','pyr-reg','fru-prop','fru-def'].includes(id)){
    const v=geo.vertices,point=(x,y,z)=>new THREE.Vector3(x,y,z)
    const cut=id==='fru-def',py=id==='pyr-reg',pr=id==='prism-def'
    const limit=cut?Math.floor(Math.atan(.95*(.4+1.2*p.progress)/1.15)*180/Math.PI):100
    const d=p.demo=clamp(raw.demo,cut?0:-100,limit,0),q=d/100
    const valid=d===0
    item.tint=valid?0x75f4c8:0xfb7185
    let msg,handle
    if(cut){
      const h=.4+1.2*p.progress,m=Math.tan(d*Math.PI/180)
      for(let i=0;i<4;i++){
        const a=v[i],u=(2.6-h)/(2.6+m*a.x)
        v[i+4].set(u*a.x,2.6*(1-u),u*a.z)
      }
      if(!valid){
        frame.values={}
        const ring=v.slice(0,4).map(a=>a.clone().lerp(point(0,2.6,0),h/2.6))
        ring.forEach((a,i)=>item.aux2.push({a,b:ring[(i+1)%4]}))
      }
      msg=valid?'截面平行于底面，截得棱台。':'截面倾斜，侧棱虽共顶，但不能得到棱台。'
    }else if(py){
      handle=v.length-1
      const a=v[handle],foot=point(.78*q,0,0)
      a.x=foot.x;item.aux2=[{a,b:foot}]
      if(!valid){item.aux2.push({a:foot,b:point(0,0,0)});item.labels.push({p:foot.toArray(),t:'H'})}
      item.opacity=.67
      msg=valid?'顶点投影与底面中心重合，是正棱锥。':'垂足 H 偏离中心 O，底面虽正，仍不是正棱锥。'
    }else if(pr){
      for(let i=4;i<8;i++)v[i].x*=1-.55*q
      msg=valid?'所有侧棱平行，符合棱柱定义。':'两底仍平行，但侧棱方向不同，不是棱柱。'
    }else{
      // A rectangular top with unequal x/z scale keeps every lateral face planar.
      const h=1.5,k=.62/1.1,xScale=k+.092*q
      const original=Geo.frustum({n:4,rBottom:1.1,rTop:.62,h,phase:Math.PI/4})
      handle=4
      for(let i=0;i<4;i++){
        const a=v[i].copy(original.vertices[i])
        v[i+4].set(a.x*xScale,h,a.z*k)
      }
      extensions(item,valid?point(0,h/(1-k),0):null)
      msg=valid?'两方向等比缩小，侧棱延长线共点。':'延长先交于 P、Q，P ≠ Q。下列性质仅适用于棱台。'
    }
    frame.demo={limit,valid,msg,handle}
  }


  return construct(frame)
}

// Each scene owns a complete construction. Never reuse vectors from an earlier step.
function construct(frame){
 const {lesson:{id},params}=frame,s=(params.stage??0)+1
 for(const part of frame.parts){
  if(!part.geo)continue
  const v=part.geo.vertices,[A,B,C,D,E,F,G,I]=v,T=v.at(-1),n=v.length/2
  const O=center(v.slice(0,Number.isInteger(n)?n:v.length-1)),U=center(v.slice(n))
  const foot=a=>a.clone().setY(A.y)
  const detail=['prism-q5','pyr-q4','fru-q3','fru-q4'].includes(id)
  const marks=part.marks=[],angles=part.angles=[],ticks=part.ticks=[]
  const point=(p,t)=>{marks.push(p);if(t&&!part.labels.some(l=>l.t===t))part.labels.push({p:p.toArray(),t});return p}
  const line=(a,b,d=false,text)=>{if(a.distanceToSquared(b)>1e-12)part[d?'aux2':'aux'].push({a,b,text})}
  const right=(a,o,b)=>{angles.push({a,o,b,detail});point(o)}
  const halve=(a,b,t)=>{const m=point(mid(a,b),t);ticks.push([a,m],[m,b]);return m}
  const height=(a,o,b,t='O',text)=>{point(o,t);line(a,o,true,text);line(o,b);right(a,o,b)}
  const extend=()=>extensions(part,A.clone().lerp(E,A.distanceTo(B)/(A.distanceTo(B)-E.distanceTo(F))))
  switch(id){
   case 'prism-q2':if(s===2)extend();break
   case 'prism-class2':case 'prism-area':case 'prism-vol':{
    const a=v[n],h=foot(a)
    if(h.distanceTo(A)>1e-6)height(a,h,A,'H')
    else{line(A,a,false,'h');right(a,A,B);right(a,A,v[n-1])}
    break
   }
   case 'prism-q4':
    part.aux=[];part.aux2=[]
    if([1,2,3,6].includes(s)){
     line(A,G);line(B,I);line(A,C,true);line(B,D,true)
     if(s===3||s===6){line(C,G);line(D,I);right(A,C,G);right(B,D,I)}
    }
    if(s===4){line(A,C,true);line(B,D,true);halve(A,C,'O');halve(B,D);right(A,O,B);line(A,B)}
    if(s===2||s===5)line(A,E,false,'5')
    break
   case 'prism-q5':
    part.aux=[];part.aux2=[]
    line(B,D,false,s<4?'4√2':null)
    if(s!==2)line(D,F,false,s===4?null:'9')
    if(s>=3){line(B,F,false,s===3?'h':'7');right(D,B,F);point(D);point(F)}
    break
   case 'prism-q6':
    if(s===1||s===3)line(A,D)
    if(s===6)point(B.clone().lerp(C,2/3),'D')
    break
   case 'pyr-q1':case 'app-q2':
    if(part.id==='skewpyr'){const h=foot(E);point(O,'O');height(E,h,O,'H');line(h,A,true);line(h,D,true)}
    if(id==='app-q2'&&s===3){right(A,B,C);right(B,C,G);right(A,C,G);right(A,B,G)}
    if(id==='app-q2'&&s===5)height(D,center([A,B,C]),A)
    break
   case 'pyr-reg':case 'pyr-tetra':case 'pyr-vol':{
    const h=foot(T),o=center(v.slice(0,-1)),off=h.distanceTo(o)>1e-6
    part.aux2=[];point(o,'O');height(T,h,off?o:A,off?'H':'O')
    if(off){if(h.length()>A.length()*cos(PI/(v.length-1))){line(h,A,true);line(h,v[v.length-2],true)}}
    break
   }
   case 'pyr-area':case 'pyr-q3':
    if(id==='pyr-area'||s===3||s===4){
     const m=halve(A,B,'M'),a=id==='pyr-area'?T:C
     line(a,m,false,a===T?'m':'√3a/2');right(a,m,A);line(a,A,false,a===T?'ℓ':null);line(A,m,false,'a/2')
    }
    break
   case 'pyr-q4':{
    const p=center([A,B,C]);part.aux=[];part.aux2=[]
    if([1,4,8].includes(s))height(D,p,A,'P','1')
    if(s===3){const N=halve(B,C,'N');line(A,p,false,'2√3/3');line(p,N,true,'√3/3')}
    if(s===4)line(D,A)
    if(s===5||s===6){const m=halve(A,B,'M');line(D,m);right(D,m,A);line(D,A);line(A,m)}
    break
   }
   case 'pyr-q5':
    if(s===1)[E,B,G,D].forEach(a=>point(a))
    if(s===5)for(const [a,b,c,h] of [[A,B,D,E],[C,D,B,G],[F,E,G,B],[I,G,E,D]]){
     line(a,h);right(h,a,b);(part.patches??=[]).push([a,b,c])
    }
    if(s===6){const h=center([B,G,D]);height(E,h,B,'H')}
    break
   case 'fru-q1':
    if([1,3,5].includes(s)){extend();if(s===3)part.aux.length=2}
    if(s===4){point(O,'O');point(U,'O₁');height(U,foot(U),O,'H')}
    break
   case 'fru-q2':
    if(s===2){extend();const p=part.aux.at(-1).b,r=v.slice(0,4).map(a=>a.clone().lerp(p,(E.y+F.y)/2/p.y));r.forEach((a,i)=>line(a,r[(i+1)%4],true))}
    if(s===4)ticks.push([A,E],[B,F],[C,G],[D,I])
    break
   case 'fru-area':{
    const a=v[n],k=point(A.clone().lerp(B,a.clone().sub(A).dot(B.clone().sub(A))/A.distanceToSquared(B)),'K')
    line(a,k,false,'m');line(A,a,false,'ℓ');line(A,k,false,'(a−b)/2');right(a,k,B);break
   }
   case 'fru-q3':{
    const m=mid(A,B),u=mid(E,F),h=foot(u)
    part.aux=[];part.aux2=[]
    if(s===3||s===4){point(m,'M');point(u,'N');line(m,u,false,'5')}
    if(s===3){point(h,'H');line(u,h,true,'4');line(h,m,false,'3');right(u,h,m);line(O,h,true,'1')}
    if(s===3||s===5){point(O,'O');point(U,'O₁');line(O,U,true);if(s===5){line(O,A);right(U,O,A)}}
    break
   }
   case 'fru-vol':point(U,'O₁');height(U,O,A,'O','h');break
   case 'fru-q4':
    if(s===2||s===3||s===6){
     const h=foot(E);part.aux=[];part.aux2=[]
     if(s===2){point(O,'O');point(U,'O₁');line(O,h,true);line(U,E)}
     line(A,E);height(E,h,A,'H')
    }
    break
   case 'fru-q5':
    if(s===1||s===4){point(U,'O₁');height(U,O,A,'O','√3')}
    if(s===2)for(const [a,b,d,t] of [[A,B,D,'K'],[E,F,I,'K₁']]){
     const k=point(mid(a,d),t);line(b,k,false,'a sin60°');right(b,k,d);angles.push({a:b,o:a,b:d,arc:true})
    }
    break
   case 'app-q1':
    if(s===4)angles.push({a:B,o:A,b:C,arc:true})
    if(s===5){line(A,E);right(E,A,B);right(E,A,D);part.patches=[[A,B,F,E],[A,D,I,E]]}
    break
  }
 }
 return frame
}


export function createState(ref=0){
  let frame=scene(ref)
  const state={
    get frame(){return frame},
    answers:{},
    go(next){frame=scene(next);state.answers={};return frame},
    reset(){return state.go(frame.lesson)},
    set(patch){
      const next={...frame.params,...patch}
      if(frame.lesson.id==='prism-area'&&patch.l!=null&&patch.h==null)next.h=patch.l
      if(patch.stage!=null&&patch.stage!==frame.params.stage&&patch.progress==null)next.progress=1
      return frame=scene(frame.lesson,next)
    },
    answer(id,choice){
      const item=frame.lesson.items?.find(x=>x.id===id)
      if(!item||!['poly','sol'].includes(choice))throw new RangeError('无效选项')
      state.answers[id]=choice
      return item.answer===choice
    }
  }
  return state
}
Object.assign(window,{scene,measure,createState})

