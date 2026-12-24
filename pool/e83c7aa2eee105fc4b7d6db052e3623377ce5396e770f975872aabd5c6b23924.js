const {sin,cos,sqrt,PI,hypot,atan2,min,max,abs}=Math,T=2*PI,r2=sqrt(2),r3=sqrt(3),g=plot.getContext('2d'),mint='#75f4c8',gold='#ffd073',blue='#7cbcff',white='#f1f7ff',red='#ff9079'
const clamp=(x,l,h)=>min(h,max(l,x)),seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)),f=x=>Number(x.toFixed(3)),V=seq(8,i=>[i%4===1||i%4===2?1:-1,i%4>1?1:-1,i>=4?1:-1]),edges=[]
V.forEach((p,i)=>V.forEach((q,j)=>{if(j>i&&p.filter((x,k)=>q[k]!=x).length===1)edges.push([i,j])}))
const plus=(p,q,t=1)=>p.map((x,i)=>x+t*q[i]),mul=(p,t)=>p.map(x=>x*t)
function hits(l){
 if(l<2*r2-1e-10)return []
 if(abs(l-2*r2)<1e-10)return [V[1],V[6]]
 let a=l*l/4,b=a-2,F=([x,y,z])=>((x-1)**2+(y-z)**2/2)/b+(y+z)**2/(2*a)-1,out=[]
 for(let [i,j] of edges){
 let p=V[i],q=V[j],d=plus(q,p,-1),C=F(p),A=(F(q)+F(plus(p,d,-1)))/2-C,B=F(q)-A-C,D=B*B-4*A*C
 if(D< -1e-8)continue
 for(let h of [-1,1]){let t=(-B+h*sqrt(abs(D)<1e-8?0:D))/(2*A),z=plus(p,d,t)
 if(t>=-1e-8&&t<=1+1e-8&&!out.some(x=>hypot(...plus(x,z,-1))<1e-6))out.push(z)}
 }return out
}
let touched=false
const examples={19:[45,r2,2,'ACB','ba'],20:[60,2,sqrt(6),'CAB','bc'],21:[Math.asin(2/3)*180/PI,3,4,'ACB','ba'],22:[30,r2,1,'ACB','ba']}
function resetExample(){ang=examples[page][0];setU(examples[page][2])}
function syncStep(){stop();if([38,39].includes(page)){touched=k>=3;mode=k>=4?1:0}touched=k>0;if(examples[page])resetExample();if(page===23||page===27){ang=k===4?120:60;setU([1.9,1.9,r3,1.9,2.4][k]||1.9)}if(page===24){ang=k===4?120:45;setU(1.2)}if(page===25)setU(2.15);if(page===26)setU([1.86,1.86,r3,2,2][k]);if(page===6)choose(clamp(k-1,0,3));if(page===4)setU([3.24,2*r2,2,3.24,4][k]);if(page===5){if(k===6)labels=true;setU([4,3.24,3.24,4,4.7,sqrt(16+8*r2),sqrt(16+8*r2),5.35,2+2*r3,5.55][k])}touched=(examples[page]||labType==='family')?k>=3:k>0}
let x,y,u,ang,yaw,pitch,timer,elapsed,last,mode,labels,zoomLab,drag,scale,labType
function stop(){cancelAnimationFrame(timer);timer=0;if(window.playBtn)playBtn.textContent='播放'}
function view(){if(viewLocked())return;yaw=page===6&&mode===2?-.72:.51;pitch=.34;zoomLab=1;panX=panY=0}
function setU(z){stop();touched=true;u=z;if(window.slider)slider.value=z;draw()}
function btn(s,a){return '<button onclick="'+a+'">'+s+'</button>'}
function initLab(){stop();
 view();elapsed=0;mode=0;labels=true;x=260;y=76;ang=page===24?45:60;u=page===25?2.15:page===24?1.2:page===26?1.86:page===29?4.3:page===5?4:page===4?3.24:1.9
 labType=page===4||page===5?'ell':page===6?'box':page>=19&&page<=27?'ssa':'tri'
 let html=''
 const range=(l,h)=>'<input id=slider aria-label="改变参数" type=range min="'+l+'" max="'+h+'" step=".001" value="'+u+'" oninput="setU(+this.value)">'
 if(labType==='ell')html=tex('\\lambda')+range(2,6)+[2,2*r2,3.24,4,sqrt(16+8*r2),2+2*r3,5.55,4*r2].map((z,i)=>btn(tex(['2','2\\sqrt2','3.24','4','m','2+2\\sqrt3','5.55','4\\sqrt2'][i]),'setU('+z+')')).join('')+btn('标记','labels=!labels;draw()')
 if(labType==='box')html=seq(4,i=>btn(tex('ABCD'[i]),'choose('+i+')')).join('')+'倾角'+range(0,90)+btn('定位','alignBox()')+btn('默认视角','view();draw()')
 if(labType==='ssa')html=tex(page===25?'x':page===26?'x':'b')+range(.3,3.2)+(page===25?btn('过起点','setU(2)')+btn('相切','setU(4/r3)'):btn('高线长度','setU((page===24?r2:2)*sin(ang*PI/180))')+btn('过起点','setU(page===24?r2:2)'))+([23,24,27].includes(page)?[45,60,90,120].map(q=>btn(tex(q+'^\\circ'),'ang='+q+';setU(u)')).join(''):'')
 if(page===24)html=tex("b")+range(.3,3.2)+[.85,1,1.2,r2,1.8].map(z=>btn(tex(z===r2?"\\sqrt2":String(z)),"setU("+z+")")).join("")+btn("A · 45°","anglePick(45)")+btn("B · 120°","anglePick(120)")
 if(examples[page]){
 let e=examples[page];html=tex(e[4][1])+range(.3,5)+btn('题设值','resetExample()')+btn('相切','setU(examples[page][1]*sin(ang*PI/180))')+btn('过起点','setU(examples[page][1])')+(page===21?btn('切换已知角','ang=180-ang;setU(4);atlas.sync()'):'');ang=e[0];u=e[2]
 }
 if(labType==='tri'&&page!==29)html=btn('锐角','x=278;y=75;draw()')+btn('垂足在端点','x=135;y=73;draw()')+btn('外高','x=58;y=100;draw()')
 if(page===12)html=['锐角三角形','直角三角形','钝角三角形'].map((v,i)=>btn(v,'chooseBranch('+i+')')).join('')
 if(page===29)html=btn('同侧 · 相等','chooseBranch(0)')+btn('异侧 · 互补','chooseBranch(1)')
 if([38,39].includes(page)){labType='family';u=218;html=btn('情形一','chooseBranch(0)')+btn('情形二','chooseBranch(1)')}
 tools.hidden=[30,41].includes(page)
 tools.innerHTML=html+'<button id=playBtn onclick="toggle()">播放</button>'+btn('重播','initLab();toggle()')+btn('复位','stop();initLab();draw()')
 syncLock();if(page===6)choose(0);if(examples[page])slider.value=u;touched=false
}
function alignBox(){setU(mode<2?0:Math.acos(1/r3)*180/PI)}
function choose(i){if(!viewLocked()){if(i===2&&mode!==2)yaw=-.72;else if(mode===2&&i!==2)yaw=.51}mode=i;alignBox()}
function toggle(){touched=true;if(timer){stop();return}last=performance.now();playBtn.textContent='暂停';timer=requestAnimationFrame(tick)}
function tick(now){
 elapsed+=(now-last)/1000;last=now
 let t=elapsed
 if(labType==='ell'){let a=[page===4?3.24:4,4,4.5,4*r2,5.8,5.55,2+2*r3,5.35,sqrt(16+8*r2),4,3.24,2*r2,2],i=Math.floor(t/2)%a.length;u=a[i]+(a[(i+1)%a.length]-a[i])*min(1,t%2);if(!viewLocked())yaw+=.003}
 else if(page===6){let i=Math.floor(t/6)%4;if(i!==mode){mode=i;u=i<2?0:Math.acos(1/r3)*180/PI}if(!viewLocked())yaw=.51+t*PI/3}
 else if(labType==='ssa')u=examples[page]?2.6+2*sin(t*.75):1.75+1.1*sin(t*.75)
 else if(labType==='family'){mode=Math.floor(t/4)%2;u=208+62*sin(t*PI/2)}
 else if(page===29){mode=Math.floor(t/4)%2;u=mode?1.57+.82*sin(t*PI/2):4.3+1.06*sin(t*PI/2)}
 else{x=273+215*sin(t*.8);y=95+47*cos(t)}
 if(window.slider)slider.value=u;atlas.sync(false);draw();timer=requestAnimationFrame(tick)
}
function path(ps,color=mint,w=2,fill='',dash=[]){g.beginPath();ps.forEach(([X,Y],i)=>i?g.lineTo(X,Y):g.moveTo(X,Y));g.strokeStyle=color;g.lineWidth=w;g.setLineDash(dash);if(fill){g.closePath();g.fillStyle=fill;g.fill()}g.stroke();g.setLineDash([])}
function dot([X,Y],c=gold,r=6){g.beginPath();g.arc(X,Y,r,0,T);g.fillStyle=c;g.fill();g.strokeStyle='#06101b';g.lineWidth=1.5;g.stroke()}
let labelIndex=0,cache={}
function label([X,Y],s,c=white){
 let el=stage.querySelectorAll('.geo')[labelIndex++]
 if(!el){el=document.createElement('span');el.className='geo';stage.append(el)}
 el.hidden=false;el.style.cssText='left:'+(plot.clientWidth*(.5+panX)+(X-300)*scale)+'px;top:'+(plot.clientHeight*(.5+panY)+(Y-213)*scale)+'px;color:'+c+';font-size:'+clamp(20*scale,16,32)+'px'
 if(el.dataset.s!==s){el.dataset.s=s;el.innerHTML=cache[s]??=tex(s.replace('₁','_1').replace('₂','_2'))}
}
function ring(p,r,c=blue){path(seq(121,i=>plus(p,[cos(i*T/120),sin(i*T/120)],r)),c,1.8)}
function draw(){
 window.zxFilter.attach(labType==='ssa'&&hasLab&&!freeMode&&(touched||page===23||page===27),draw)
 if([30,41].includes(page)){read.textContent=page===30?'比较两个候选角':'先检查原式分母';return}
 if(!freeMode)drawAxes()
 stage.querySelectorAll(".geo").forEach(el=>el.hidden=true);labelIndex=0;if(!hasLab||!plot.clientWidth||!plot.clientHeight)return
 let w=plot.clientWidth,h=plot.clientHeight;plot.width=w*2;plot.height=h*2;scale=min(w/600,h/410)*zoomLab;if(page===12&&k===3){const dx=455-x,dy=331-y;const foot=331-320*dx*dy/(dx*dx+dy*dy);scale=min(scale,h/(2*max(205,foot-195))*zoomLab)};syncCamera();g.translate(w*(1+2*panX),h*(1+2*panY));g.scale(2*scale,2*scale);g.translate(-300,-205)
 if(page<4||page>6){cue.textContent="";cue.dataset.hint=""}let msg=labType==='ell'||page===6?solid():labType==='ssa'?ssa():labType==='family'?family():triangle()
 if(!touched&&[4,5,6,24,25,26].includes(page))msg="拖动或按下一步，查看测量结果"
 if(Array.isArray(msg)){branchRead(msg);return}
 if(read.dataset.msg!==msg){read.dataset.msg=msg;read.innerHTML='<span>'+fmt(msg)+'</span>'};if(page===12&&k===3&&!stroke)repaint()
}
function solid(){
 let flat=page===5&&k===6&&abs(u-sqrt(16+8*r2))<1e-7,ell=page!==6,z=flat?57:ell?min(90,179/(max(1.75,u/2))):95
 function proj([a,b,c]){let d=a*sin(yaw)+b*cos(yaw);return [(flat?145:300)+(a*cos(yaw)-b*sin(yaw)-(ell?.47:0))*z,205+(d*sin(pitch)-c*cos(pitch))*z]}
 function line(a,c=blue,w=1.4,fill){path(a.map(proj),c,w,fill)}
 function mesh(fn,color){for(let j=0;j<13;j++)line(seq(51,i=>fn(i*T/50,PI*(j/12-.5))),color,1);for(let j=0;j<20;j++)line(seq(33,i=>fn(j*T/20,PI*(i/32-.5))),color,1)}
 let msg,pts=[],focus=[],hint="",facet=[]
 if(ell){
 let a=u/2,b=sqrt(max(0,a*a-2))
 if(b>0)mesh((t,v)=>[1+b*cos(t)*cos(v),(a*sin(v)+b*sin(t)*cos(v))/r2,(a*sin(v)-b*sin(t)*cos(v))/r2],'#4ae6da73')
 pts=hits(u)
 msg='\\lambda'+'='+f(u)+'　交点'+pts.length+'个'
 if(pts.length){let p=flat?plus(V[0],[0,2/(1+r2),0]):pts[0];if(!k||page===4&&k===3)line([V[1],p,V[6]],gold,2.3);msg+='　'+f(hypot(...plus(p,V[1],-1)))+'+'+f(hypot(...plus(p,V[6],-1)))+'\\approx '+f(u)}
 }else{
 slider.disabled=false;let t=u*PI/180,N=[sin(t)/r2,sin(t)/r2,cos(t)],E=[1/r2,-1/r2,0],F=[cos(t)/r2,cos(t)/r2,-sin(t)],width
 let rotate=([a,b,c])=>plus(plus(mul(E,a*cos(PI/4)-b*sin(PI/4)),F,a*sin(PI/4)+b*cos(PI/4)),N,c)
 if(mode===0){slider.disabled=true;mesh((s,v)=>[.99*cos(s)*cos(v),.99*sin(s)*cos(v),.99*sin(v)],'#51e5d49c');width=.99}
 else if(mode===1){let P=[0,2,5,7].map(i=>mul(rotate(V[i]),1.4/r2));width=max(...seq(3,j=>{let a=P.map(p=>p[j]);return (max(...a)-min(...a))/2}))
 let shift=seq(3,j=>{let a=P.map(p=>p[j]);return -(max(...a)+min(...a))/2});P=P.map(p=>plus(p,shift));P.forEach((p,i)=>line(P.filter((_,j)=>j!==i),blue,2,'#6497ff35'));pts=P}
 else{let d=mode===2?.01:1.2,h=mode===2?1.8:.01
 width=max(...N.map(v=>abs(v)*h+d*sqrt(max(0,1-v*v))))
 const circle=(s,j)=>plus(plus(mul(E,d*cos(s)),F,d*sin(s)),N,j*h)
 if(mode===3){let cut=[];for(let [i,j] of edges){let p=V[i],q=V[j],a=p.reduce((x,y)=>x+y),b=q.reduce((x,y)=>x+y);if(a*b<0)cut.push(mul(plus(p,q),.5))}
 if(abs(t-Math.acos(1/r3))<.00001)cut.sort((p,q)=>atan2(p[1]-p[0],p[2])-atan2(q[1]-q[0],q[2]));if(abs(t-Math.acos(1/r3))<.00001)facet=cut}
 for(let j of [-1,1])line(seq(101,i=>circle(T*i/100,j)),gold,2,'#ffc56424')
 for(let j=0;j<16;j++)line([-1,1].map(i=>circle(T*j/16,i)),gold,1)
 line([mul(N,-h),mul(N,h)],red,2)}
 msg='ABCD'[mode]+'　当前最大占宽'+f(width)+'米　'+(width<=1+1e-9?'可以放入':'当前姿态超界')
 if(mode>0)msg+='　'+f(u)+'°'
 }
 
 const right=['15','56','62','21'],left=['04','47','73','30'],near=['01','67'],far=['23','45']
 const names={r:'右面四棱',l:'左面四棱',n:'焦点横棱',f:'另两条横棱'}
 const groups={r:right,l:left,n:near,f:far}
 function glow(points,col,w=4){
 g.save();g.shadowColor=col;g.shadowBlur=10;line(points,col,w);g.restore()
 }
 const highlight=(pairs,c)=>pairs.forEach(pair=>glow([...pair].map(i=>V[i]),c))
 if(ell){
 const group=page===4?['','','','','rn'][k]:['','r','n','rn','f','l','l','fnl','fnl','fl'][k]
 focus=[...group]
 if(page===4&&k<4){
 hint=k===3?'焦点连线与动点折线':'面对角线 · BC_1=2\\sqrt2'
 }
 if(group)hint=focus.map((a,i)=>(i?'<span>':'')+names[a]+'　'+groups[a].map(pair=>[...pair].map(j=>'ABCD'[j%4]+(+j>=4?'_1':'')).join('')).join('、')+(i?'</span>':'')).join('　')
 if(k===7&&page===5)hint='四条横棱 · 两组各两条　<span>左面四棱 · 观察交点变化</span>'
 if(k===8&&page===5)hint='四条横棱　<span>左面四棱</span>　共用顶点只算一次';if(flat)hint='左面取AD　<span>展开示意 · 两段相加，拉直最短</span>'
 }else{
 hint=['球直径0.99　<span>容器棱长1</span>','相间四顶点　<span>面对角线\\sqrt2</span>','体对角线\\sqrt3　<span>红点为超界柱端</span>','体对角线\\sqrt3　<span>'+(facet.length?'中心正六边形':'按「定位」观察正六边形')+'</span>'][mode]
 tools.querySelectorAll('button').forEach((el,i)=>{if(i<4)el.setAttribute('aria-pressed',i===mode)})
 }
 if(!k&&!touched)hint=''
 if(cue.dataset.hint!==hint){
 cue.dataset.hint=hint;cue.innerHTML=hint.split(/(<\/?span>)/).map(z=>z.startsWith('<')?z:fmt(z)).join('')
 }
 edges.forEach(([i,j])=>line([V[i],V[j]],hint?'#819db39c':'#c5e0ffbe',hint?1.6:2))
 if(ell){
 if(!focus.length)glow([V[1],V[6]],k===3?mint:gold,3)
 focus.forEach((a,i)=>highlight(groups[a],((k===7||k===8)?a==='l':i)?mint:gold))
 if(flat){
 glow([V[0],V[3]],gold,5)
 let p=plus(V[0],[0,2/(1+r2),0]);line([V[1],p,V[6]],white,2.5);dot(proj(p),red);label(plus(proj(p),[-16,-14]),"P",gold)
 const A=[375,187],D=[475,187],B=[375,87],F=[475,187+100*r2],P=[375+100/(1+r2),187]
 path([B,A,D,F],blue,2,'',[5,4]);path([A,D],gold,4);path([B,F],mint,3)
 for(let [q,n,dx,dy] of [[A,'A',-12,18],[D,'D',14,-12],[B,'B',0,-17],[P,'P',14,-12],[F,"C_1'",20,-10]]){dot(q,n==='P'?red:gold,4);label(plus(q,[dx,dy]),n)}
 label([348,132],'2');label([512,256],'2\\sqrt2');label([393,206],'t');label([438,368],'m=\\sqrt{2^2+(2+2\\sqrt2)^2}',mint)
 }
 }else if(hint){
 if(mode===0){glow([[-.99,0,0],[.99,0,0]],gold);highlight(['01'],mint)}
 if(mode===1){highlight(['02'],mint);for(const i of [0,2,5,7])dot(proj(V[i]),gold,8)}
 if(mode>=2){glow([V[0],V[6]],gold,3)
 if(mode===2){let a=u*PI/180;for(let j of [-1,1])dot(proj(mul([sin(a)/r2,sin(a)/r2,cos(a)],j*1.8)),red,7)}
 if(facet.length)line(facet,mint,4,'#75f4c82e')
 }
 }

 V.forEach((p,i)=>{let q=proj(p);dot(q,ell&&[1,6].includes(i)?gold:white,ell&&[1,6].includes(i)?7:4);if(flat&&[0,1,3,6].includes(i))label(plus(q,({0:[8,21],1:[15,12],3:[-15,15],6:[9,-19]})[i]),['A','B','','D','','','C₁'][i]);else if(!flat&&(!ell||labels))label([q[0]+(q[0]>300?14:-14),q[1]+(p[2]>0?-8:23)],ell?'ABCD'[i%4]+(i>=4?'₁':''):'ABCDEFGH'[i])})
 pts.forEach(p=>dot(proj(p),ell?red:mint,6));return msg
}
function ssa(){
 let e=examples[page],names=e?e[3]:page===24?'BAC':'BCA',sides=e?e[4]:page===24?'cb':'ab',a=e?e[1]:page===24?r2:page===25?u:2,b=page===25?2:u,t=ang*PI/180,h=a*sin(t),d=a*cos(t),r=b*b-h*h,L=min(130,318/(h+b),268/b,310/max(a,b),435/(max(0,d)+b),490/max(.01,b-d)),bx=max(143,18+(b-d)*L),B=[bx,342],H=[bx+d*L,342],C=[H[0],342-h*L],allRoots=r< -1e-9?[]:[...new Set([-1,1].map(s=>d+s*sqrt(max(0,r<1e-9?0:r))))],roots=allRoots.filter(v=>v>1e-8)
 const phase=window.zxFilter.phase
 path([[8,342],B],phase?'#8296ae':white,2,'',phase?[6,5]:[]);path([C,B,[585,342]],white,2);path([C,H],blue,2,'',[5,5]);if(touched||page===23||page===27)ring(C,L*b,blue)
 path(seq(31,i=>plus(B,[cos(t*i/30),-sin(t*i/30)],34)),gold)
 label([B[0]-9,370],names[0]);label([C[0],C[1]-13],names[1]);dot(C,mint);dot(B,white);dot(B,'#101b29',3)
 if(touched||page===23||page===27)allRoots.forEach((v,i)=>{let p=[bx+v*L,342];if(e&&phase===2){
   const angle=atan2(h,v-d),radius=min(26,b*L*.32)
   path(seq(25,j=>plus(p,[-cos(angle*j/24),-sin(angle*j/24)],radius)),v>1e-8?mint:red,2)
  }
  if(phase===0||v<=1e-8){
   path([C,p],phase?'#8296ae':gold,2,'',[6,5]);dot(p,phase?'#8296ae':gold)
   if(phase===2){
    const X=p[0];path([[X-7,335],[X+7,349]],red,4);path([[X-7,349],[X+7,335]],red,4)
    if(v< -1e-8)label([max(64,X),315],e?names[2]+'='+f(atan2(h,v-d)*180/PI)+'°':'反向',red)
   }
   return
  }
  path([C,p],mint,3);dot(p,mint);label([p[0],i?392:369],names[2]+(i?'₂':'₁'))})
 let handle=page===25?C:[C[0]+b*L,C[1]];if(touched||page===23||page===27)dot(handle);drag={C,L}
 if(phase===2&&touched&&abs(a-b)<1e-8){path([[bx-15,328],[bx-30,313]],'#fb7185');path([[bx-44,299],[bx-30,313]],'#fb7185',3);path([[bx-44,313],[bx-30,299]],'#fb7185',3)}
 if(e&&!touched&&k<3)return '先求正弦，再作圆验根'
 if(!touched&&!e)return '先观察圆心与射线的位置'
 if(phase<2)return phase?'灰色反向射线不取':'先找直线与圆的全部交点'
 if(e){
  const result=candidates(a,b,t,h,names)
  if(page===21)result.unshift('A='+ang.toFixed(2)+'°')
  return result
 }
 let ans=roots.map(v=>f(atan2(h,v-d)*180/PI)+'°').join('或')
 return names[0]+'='+f(ang)+'°　'+sides[0]+'='+f(a)+(e?'':'　h='+f(h))+'　'+sides[1]+'='+f(b)+'　'+roots.length+'解'+(e&&ans?'　'+names[2]+'='+ans:'')
}
function triangle(){
 let circle=page===29,O=[300,205],at=t=>plus(O,[cos(t),sin(t)],166),A=circle?at(u):[x,y],B=circle?at(2.65):[135,331],C=circle?at(.49):[455,331],D=circle?at(2.65+PI):[x,331]
 if(circle){ring(O,166);if(k){path([B,D,C],gold,2);label(plus(D,[12,-10]),'D');dot(O)}}
 path([A,B,C],mint,3,'#48f3c410')
 if(page===12&&k===3){let v=plus(C,A,-1),p=plus(B,A,-1),q=plus(A,v,(v[0]*p[0]+v[1]*p[1])/(v[0]**2+v[1]**2));path([B,q,A],blue,2,'',[5,4])}
 if(page===12&&(k||touched)){path([A,D,B],gold,2,'',[6,4]);dot(D,gold,5);path([[x,315],[x+16,315],[x+16,331]],gold);label([x+14,abs(x-135)<27||abs(x-455)<27?386:360],'D',gold);label([x-13,(y+331)/2],'h',gold);if(x!==135)label([(x+135)/2-13,(y+331)/2],'c');else label([x+25,(y+331)/2],'c');label([(x+455)/2+13,(y+331)/2],'b')}
 ;[A,B,C].forEach((p,i)=>{dot(p,i?white:gold,i?5:9);label(plus(p,[0,i?28:-13]),(page===3?'SAB':'ABC')[i])})
 let l=(a,b)=>hypot(...plus(a,b,-1)),a=l(B,C),b=l(A,C),c=l(A,B),alpha=Math.acos(clamp((b*b+c*c-a*a)/(2*b*c),-1,1))
 if(page===3)return 'A='+f(atan2(331-y,x-135)*180/PI)+'°　B='+f(atan2(331-y,455-x)*180/PI)+'°'+(k>=4?'　AS='+f(c/16)+'　BS='+f(b/16):'')
 if(circle&&(touched||k>=2)){
  const same=u<.49||u>2.65
  path([B,D,C],same?mint:red,2)
  if(!k){dot(D);label(plus(D,[14,-12]),'D')}
  const delta=(2.65-.49)*90/PI
  return 'A='+f(alpha*180/PI)+'°　D='+f(delta)+'°　'+(same?'同侧相等':'异侧互补')+(k>=3?'　\\frac a{\\sin A}='+f(a/83/sin(alpha)):'')
 }
 if(circle)return 'A='+f(alpha*180/PI)+'°　a='+f(a/83)+(k>=3?'　\\frac a{\\sin A}='+f(a/83/sin(alpha)):'')
 if(page===12&&touched){
 const right=abs(x-135)<.001||abs(x-455)<.001||abs((x-135)*(x-455)+(331-y)**2)<.001
 const type=right?'直角':x<135||x>455||(x-135)*(x-455)+(331-y)**2<0?'钝角':'锐角'
 return type+'三角形　垂足在'+(x<135||x>455?'延长线上':x===135||x===455?'端点':'边上')+'　h='+f((331-y)/40)
 }
 return 'A='+f(alpha*180/PI)+'°　a=8　b='+f(b/40)+'　c='+f(c/40)+(page===12&&k?'　h='+f((331-y)/40):'')
}
function moveFigure(e,X,Y){if(labType==='family'){u=clamp(344-Y,125,270)}else if(labType==='ell'||page===6){yaw+=e.movementX*.012;pitch=clamp(pitch+e.movementY*.01,-1.5,1.5)}
 else if(labType==='ssa'){u=clamp(page===25?(342-Y)/drag.L/sin(ang*PI/180):hypot(X-drag.C[0],Y-drag.C[1])/drag.L,.3,examples[page]?5:3.2);slider.value=u}
 else if(page===29){let t=(atan2(Y-205,X-300)+T)%T;if(abs(t-.49)>.13&&abs(t-2.65)>.13)u=t}
 else{x=clamp(X,38,560);y=clamp(Y,45,286)}draw()
}
plot.ondblclick=()=>{view();draw();repaint()}


function chooseBranch(i){
 stop();touched=true;mode=i
 if(page===12)[x,y]=[[285,80],[135,88],[60,111]][i]
 if(page===29)u=i?1.57:4.3
 if(page===38||page===39)u=218;atlas.sync()
 draw()
}
function family(){
 const alt=mode===1,c=mint
 const h=u,low=344,base=page===39&&alt
 let A=[130,low],B=[470,low],C=[300,low-h]
 if(alt){C=[130,low-h];if(base)[A,C]=[C,A]}
 path([A,B,C,A],c,3,'#75f4c817')
 for(const [pt,name] of [[A,'A'],[B,'B'],[C,'C']]){dot(pt,c,5);label([pt[0],pt[1]+(pt[1]===low?30:-16)],name)}
 if(!touched&&!k)return '拖动顶点，观察边和角'
 if(alt){
 path([[130,low-20],[150,low-20],[150,low]],gold,2)
 label([215,low-35],base?'C=90^\\circ':'A=90^\\circ',red)
 }else{
 for(const s of [1,-1]){
 const X=300+85*s,Y=low-h/2,d=hypot(170,h)
 path([[X-10*h/d,Y+1700*s/d],[X+10*h/d,Y-1700*s/d]],gold,3)
 }
 label([300,low-35],'a=b',mint)
 }
 return page===38?(alt?'A=90^\\circ，\\cos A=0，约去它会漏解':'a=b，等腰分支'):(alt?'别漏掉C=90^\\circ':'A=B，等腰分支')
}
function candidates(a,b,t,h,names){
 if(b<h-1e-9)return ['正弦值大于1，无解']
 const v=Math.asin(clamp(h/b,0,1))*180/PI
 return (abs(v-90)<1e-6?[90]:[v,180-v]).map(z=>{
  const total=z+t*180/PI
  const reason=total>180+1e-7?'角和超限，舍去':total>=180-1e-7?'退化，舍去':'保留'
  return names[2]+'='+f(z)+'°　角和'+(abs(total-180)<1e-7?'=':total>180?'>':'<')+'180°，'+reason
 })
}
function branchRead(list){
 const stamp=list.join('|')
 if(read.dataset.msg===stamp)return
 read.dataset.msg=stamp
 read.innerHTML=list.map(s=>'<span class="candidate '+(s.includes('保留')||s.startsWith('A=')?'keep':'reject')+'">'+fmt(s)+'</span>').join('')
}
