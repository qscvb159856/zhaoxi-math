// Orthographic projection. Intersections are computed in space before projection.
window.zxExperiment=(()=>{
 const {sin,cos,PI,hypot,min,max}=Math,tau=PI*2
 const mint='#75f4c8',red='#ff9079',gold='#ffca68',gray='#92a8be',white='#edf6ff'
 const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
 const rect=(w,h,z,x=0)=>[[-w,-h],[w,-h],[w,h],[-w,h]].map(([a,b])=>[a/2+x,b/2,z])
 const ring=(n,r,z,a=0)=>seq(n,i=>[r*cos(a+tau*i/n),r*sin(a+tau*i/n),z])
 let root,cv,g,v,kind,frame,raf,steps,drag,play,range
 function project([x,y,z]){
  const t=v.yaw,s=v.zoom*119
  return [320+s*(x*cos(t)-y*sin(t)),320+s*((x*sin(t)+y*cos(t))*sin(v.pitch)-z*cos(v.pitch))]
 }
 function line(ps,color=gray,width=2,dash=false,fill=false){
  g.beginPath();ps.forEach((p,i)=>g[i?'lineTo':'moveTo'](...project(p)))
  if(fill){g.closePath();g.fillStyle=color+'24';g.fill()}
  g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash?[7,6]:[]);g.stroke();g.setLineDash([])
 }
 function tag(p,s,c=gold){
  const [x,y]=project(p);g.fillStyle=c;g.beginPath();g.arc(x,y,5,0,tau);g.fill()
  text(s,x+12,y-10,c)
 }
 function text(s,x,y,c=white){g.fillStyle=c;g.fillText(s,x,y)}
 const face=(p,c)=>line(p,c,3,false,true)
 function body(b,t,c=gray){
  face(b,c);face(t,c)
  b.forEach((p,i)=>line([p,t[i]],gray,2,i===3))
 }
 function draw(){
  const t=v.t,k=Math.floor(t),u=max(0,min(1,t-3)),n=frame.number
  g.beginFrame();g.resetTransform();g.scale(2,2)
  g.fillStyle='#0c1928';g.fillRect(0,0,640,460);g.font='bold 21px system-ui'
  range.value=t
  let msg='',sub='',tone=gold
  if(kind==='pair'){
   const w=.7+.35*u,h=1.05-.35*u,b=rect(2.1,1.4,0),a=rect(w,h,1.15)
   const ends=b.map((p,i)=>mix(p,a[i],1/(1-w/2.1)))
   const yaw=v.yaw
   v.yaw+=max(0,min(1,t-2))*1.28
   body(b,a,u===1?mint:gray)
   for(let j=0;j<2;j++){
    const l=min(1,max(0,t-j)),c=u===1?mint:j?red:gold
    if(l)for(const i of [2*j,2*j+1])line([a[i],mix(a[i],ends[i],l)],c,3,true)
    if(l===1&&(u!==1||!j))tag(ends[2*j],u===1?'P = Q':j?'Q':'P',c)
   }
   if(k>=2&&u<1)line([ends[0],ends[2]],gray,2,true)
   v.yaw=yaw
   msg=['先找相邻两条侧棱','延长另一对侧棱','转动观察两个交点','P ≠ Q，调节上底','四棱共顶，截面平行'][k]
   sub='下底 2.1 × 1.4    上底 '+w.toFixed(2)+' × '+h.toFixed(2)+'    高 1.15'
   tone=k===4?mint:k>=2?red:gold
  }else if(kind==='fan'){
   const m=k>=7?5:min(6,k),fold=max(0,t-7),d=PI/3+fold*PI/15
   const r=.5/sin(d/2),z=Math.sqrt(max(0,1-r*r)),O=[0,0,1.4*z+.6]
   const p=seq(m+1,i=>[1.4*r*cos(d*i),1.4*r*sin(d*i),.6])
   for(let i=0;i<m;i++)face([O,p[i],p[i+1]],m===6?red:mint)
   tag(O,m+' × 60°')
   msg=m===6?'铺满 360°，不能折起':m===5?'留下缺口，可以折起':'逐片铺开等边三角形'
   sub='顶点处面角和 '+m*60+'°'
  }else if(kind==='prism'&&n===10&&frame.branch==='B'){
   // Rhombic dodecahedron. Each rhombus joins two axial vertices and two cube corners.
   const at=(x,y,z)=>[x*.62,y*.62,z*.62+.8]
   for(const i of [0,1,2])for(const a of [-1,1])for(const b of [-1,1]){
    const p=(x,y,z)=>at(...[x,y,z,x,y,z].slice(i,i+3))
    const rh=[p(2*a,0,0),p(a,b,1),p(0,2*b,0),p(a,b,-1)]
    line([...rh,rh[0]],gray,1.6)
    if(i===0&&a===b&&k>0){
     if(a===1)for(let j=0;j<min(k,4);j++){line([rh[j],rh[(j+1)%4]],gold,4);tag(rh[j],String(j+1))}
     if(k>=5)face(rh,a>0?gold:mint)
     if(k===6&&a===1){line([rh[1],p(0,0,2)],red,4);line([rh[3],p(0,0,-2)],red,4)}
    }
   }
   msg=k<5?'逐边数菱形的边':k===5?'两个相对面平行':'其余棱并不都平行'
   tone=k===6?red:gold
  }else if(kind==='prism'){
   const m=n===15?(frame.branch==='II'?4:3):n===9?(frame.branch==='B'?5:frame.branch==='D'?3:4):4
   const trap=n===10&&frame.branch==='D'
   const b=n===15&&m===4||trap?[[-1,-.6,0],[1,-.6,0],[.5,.6,0],[-.5,.6,0]]:ring(m,1,0)
   const bad=n===10&&frame.branch==='A'
   const a=b.map(([x,y])=>[bad?x*.52:trap?x:x+.4,bad?y*.52:y,1.45])
   body(b,a);if(k>0)face(b,gold);if(k>m)face(a,mint)
   for(let i=0;i<min(m,k);i++){line([b[i],b[(i+1)%m]],gold,5);tag(b[i],String(i+1))}
   if(k>m+1)b.forEach((p,i)=>line([p,a[i]],bad?red:mint,4))
   msg=k<=m?'数底边 · '+k:k===m+1?'比较上下底':bad?'侧棱并不平行':trap?'底面是梯形':'侧棱平行且等长'
  }else if(kind==='base'){
   const oct=n===49||frame.branch==='B'
   const pts=oct?[[1,0,.7],[-1,0,.7],[0,1,.7],[0,-1,.7],[0,0,1.8],[0,0,-.4]]:[...ring(3,1.1,0),[0,0,1.7]]
   const faces=oct?seq(8,i=>[i%2,2+(i>>1)%2,4+(i>>2)]):seq(4,i=>[0,1,2,3].filter(j=>j!==i))
   const selected=v.base%faces.length
   faces.forEach((f,i)=>{if(i!==selected)line([...f,f[0]].map(j=>pts[j]),gray,2,true)})
   face(faces[selected].map(j=>pts[j]),gold)
   const common=pts.findIndex((p,i)=>faces.every((f,j)=>j===selected||f.includes(i)))
   if(k&&common>=0)tag(pts[common],'P',mint)
   msg=k?common>=0?'其余各面共顶点 P':'其余各面无公共顶点':'切换底面，再检查公共顶点'
   tone=k&&oct?red:gold;sub='底面 '+(selected+1)+' / '+faces.length
  }else if(kind==='remove'){
   const b=ring(3,1,0),a=ring(3,.6,1.3),P=a[0]
   face([b[1],b[2],a[2],a[1]],k>=2?mint:gray)
   for(const p of [b[1],b[2],a[1],a[2]])line([P,p],white)
   if(t<1){const away=p=>[p[0]+2*t,p[1],p[2]+t];face(b.map(away),red);b.forEach(p=>line([away(P),away(p)],red))}
   if(k===3)tag(P,'A′')
   msg=['移去三棱锥','观察剩余部分','底面 BCC′B′','顶点 A′'][k]
  }else if(kind==='apex'||kind==='waist'){
   const b=rect(1.6,1.6,0),P=[min(t,1)*.94,0,1.9],H=[P[0],0,0],a=b.map(p=>mix(p,P,.55))
   face(b,mint);if(kind==='waist')face(a,mint)
   b.forEach((p,i)=>{line([p,kind==='waist'?a[i]:P],i%2?gold:white,3);if(kind==='waist')line([a[i],P],gray,1,true)})
   line([P,H],gray,2,true);tag(H,'H');tag([0,0,0],t?'O':'',mint)
   msg=t?'顶点投影偏离中心':'顶点投影在中心'
   const length=i=>hypot(...b[i].map((x,j)=>x-P[j]))*(kind==='waist'?.55:1)
   sub='相邻侧棱 '+length(0).toFixed(2)+'  /  '+length(1).toFixed(2)
  }else if(kind==='angle'||kind==='denom'){
   const angle=kind==='angle'?60+60*min(1,t):60+30*min(t,1),r=angle*PI/360
   const O=[0,0,1.8],p=[-1.6*sin(r),0,1.8-1.6*cos(r)],q=[-p[0],0,p[2]]
   face([O,p,q],k?red:mint);tag(O,(kind==='angle'?'A':'C')+(v.started?' = '+angle.toFixed(0)+'°':''))
   msg=k?kind==='angle'?'120° 不是锐角':'分母为零，原式无意义':'检验题设限制'
   sub=!v.started?'播放或拖动滑杆检验':kind==='angle'?(k?'sin 60° = sin 120°':'观察角 A'):'分母 b cos C'
   if(k&&kind==='denom')line([[-.09,0,1.8-.09],[0,0,1.8-.18],[.09,0,1.8-.09]],gold,3)
   if(k)tone=red
  }else{
   const cylinder=kind==='axis',round=frame.rev,m=round?96:4,P=[0,0,2.12]
   const b=round?ring(m,1.1,0):rect(1.6,1.6,0)
   const skew=kind==='offset'?max(0,1-t)*1.12:0,tilt=kind==='cut'?max(0,1-t)*.45:0
   const a=b.map(([x,y],i)=>cylinder?[x,y,1.65]:mix(b[i],P,(1+tilt*x)/(2.12+tilt*x)))
   face(b,gray);face(a,tilt?red:mint)
   for(let i=0;i<m;i+=round?8:1){
    line([b[i],a[i]],gray,1.8)
    if(!cylinder&&(t>1||kind==='cut'&&t<1))line([a[i],mix(a[i],P,t<1?1:t-1)],tilt?gray:mint,2,true)
   }
   if(cylinder){line([[0,0,0],[0,0,1.65]],gold,3,true);line([b[0],a[0]],mint,4);if(t>0){
     const i=48
     line([b[i],mix(b[i],a[i],t)],mint,5)
     if(t<1)tag(mix(b[i],a[i],t),'',gold)
    }}
   else{line([b[0],a[Math.round(skew*m/tau)]],skew?red:mint,4);if(k===2)tag(P,'P')}
   if(tilt)tag(P,'P')
   msg=cylinder?k?'两条母线都平行于轴':'先找旋转轴':k===2?'延长至顶点 P':k?'归正后再补锥':skew?'端点错位':'虽共顶，截面不平行'
   if(tilt||skew)tone=red
  }
  text(msg,20,32,tone);text(sub,20,447)
 }
 function pause(){cancelAnimationFrame(raf);raf=0;play.textContent='播放'}
 function run(){
  if(raf)return pause()
  v.started=true
  if(v.t>=steps)v.t=0
  play.textContent='暂停'
  let last=performance.now()
  function tick(now){if(window.zxDraft.held||window.zxDraft.renderOnly||window.zxBook?.open){last=now;raf=requestAnimationFrame(tick);return}v.t=min(steps,v.t+(now-last)/1450);last=now;draw();if(v.t<steps)raf=requestAnimationFrame(tick);else{pause();window.atlas.save()}}
  raf=requestAnimationFrame(tick)
 }
 function mount(a,old){
  if(root){pause();root.remove();root=null}
  frame=a;const n=a.number,b=a.branch
  kind=a.tri||a.mode==='black'?null:a.sine?({32:'angle',43:'denom'})[n]:a.rev?n===11?'axis':n===37?'offset':n===43?({A:'cut',C:'offset'})[b]:null:
    ({38:{A:'pair',C:'waist'},39:{A:'cut',B:'pair',C:'pair'},49:{A:'base',B:'pair',C:'fan'},50:{C:'apex'},24:{A:'base',B:'base',C:'base',D:'apex'}}[n]?.[b]||
    ({9:'prism',10:'prism',15:'prism',27:'apex',29:'remove',37:'cut'})[n])
  if(!kind)return
  steps=({pair:4,fan:8,prism:n===9&&b==='B'?7:n===15&&b!=='II'||n===9&&b==='D'?5:6,base:1,remove:3,waist:1,apex:1,axis:1,angle:1,denom:1})[kind]||2
  v=old||{t:0,yaw:a.sine?0:.52,pitch:a.sine?0:kind==='fan'?1.1:.39,zoom:kind==='pair'?.87:1,base:0,open:false}
  root=document.createElement('div');root.className='zxDemo'
  root.innerHTML='<button>分步实验</button><canvas width="1280" height="920"></canvas><div><input aria-label="实验进度" type="range" min="0" step=".001"><button>上步</button><button>播放</button><button>下步</button><button>重播</button></div>'
  document.getElementById('stage').append(root)
  cv=root.querySelector('canvas');g=zxMedia.plot(cv)
  const [toggle,prev,start,next,replay]=root.querySelectorAll('button');play=start
  range=root.querySelector('input');range.max=steps
  function show(){root.classList.toggle('open',v.open);toggle.textContent=v.open?'原图':'分步实验';draw()}
  function set(t){pause();v.started=true;v.t=max(0,min(steps,t));draw()}
  toggle.onclick=()=>{
   pause();v.open=!v.open
   if(frame.rev&&v.open&&window.__course?.getPlaybackState().playing)document.getElementById('anim-play').click()
   show()
  }
  prev.onclick=()=>set(Math.ceil(v.t)-1);next.onclick=()=>set(Math.floor(v.t)+1);start.onclick=run;replay.onclick=()=>{set(0);run()}
  range.oninput=()=>set(+range.value)
  if(kind==='base'){const btn=document.createElement('button');btn.textContent='换底';btn.onclick=()=>{v.base++;set(0)};range.after(btn)}
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
  cv.onpointermove=e=>{
   if(!drag||!cv.hasPointerCapture(e.pointerId)||document.querySelector('#viewLock[aria-pressed=true]')||a.sine)return
   v.yaw+=(e.clientX-drag[0])*.01;v.pitch=max(-1.4,min(1.4,v.pitch+(e.clientY-drag[1])*.01));drag=[e.clientX,e.clientY];draw()
  }
  if(a.sine)v.open=true
  if(a.sine)toggle.hidden=true
  show()
 }
 return {mount,read:()=>root?{...v}:null,image:()=>root&&v.open?cv:null}
})()
window.zxFilter=(()=>{
 let bar,phase=0,timeout,draw
 function pause(){
  clearTimeout(timeout);timeout=null
  if(bar)bar.children[3].textContent='播放'
 }
 function advance(){
  if(phase===2)return pause()
  bar.children[3].textContent='暂停'
  timeout=setTimeout(()=>{if(window.zxDraft.held||window.zxDraft.renderOnly||window.zxBook?.open){advance();return}phase++;draw();advance()},1050)
 }
 function reset(){pause();bar?.remove();bar=null;phase=0}
 function attach(on,fn){
  if(!on){if(bar)reset();return}
  draw=fn
  if(!bar){
   bar=document.createElement('div');bar.className='zxFilter'
   for(const [i,title] of ['直线','射线','筛选','播放','重播'].entries()){
    const b=document.createElement('button');b.textContent=title
    b.onclick=()=>{
     if(i===3&&timeout)return pause()
     pause();phase=i<3?i:i===4||phase===2?0:phase;draw()
     if(i>=3)advance()
    };bar.append(b)
   }
   const tools=document.getElementById('tools')
   if(tools)tools.before(bar)
   else document.getElementById('stage').append(bar)
   if(!window.zxDraft.renderOnly)advance()
  }
  Array.from(bar.children).forEach((b,i)=>b.classList.toggle('on',i===phase))
 }
 return {attach,reset,get phase(){return phase}}
})()
