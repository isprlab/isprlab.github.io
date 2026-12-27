'use strict';
// World coordinates in metres, Z up. The tool moves on a smooth path.
// Both accelerated and software paths use the same camera and mesh.
(()=>{
const c=$('#machine'),layer=$('#grid'),g=layer.getContext('2d'),{sin,cos,PI,max,min,hypot,sqrt}=Math;
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],TAU=2*PI;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(hypot(...a)||1)),off=(p,a,k)=>add(p,mul(a,k)),mid=(a,b)=>mul(add(a,b),.5),polar=(x,y,t)=>add(mul(x,cos(t)),mul(y,sin(t))),clamp=(x,l=0,h=1)=>min(h,max(l,x));
const rubber=[.04,.053,.08,.16],black=[.098,.134,.18,.27],steel=[.45,.53,.63,.71],silver=[.78,.86,.96,.8],orange=[1.1,.355,.039,.32],navy=[.095,.19,.285,.51],blue=[.12,.77,1,-1],ice=[.7,.98,1,-1],teal=[.04,.51,.74,.55];
const pedestals=[[-1.35,-1.26,0],[-1.68,1.05,0]],base=[1.22,0,0],focus=[-.04,0,1.64];
let w,h,d,V,R,T,eye,scale,az=-.52,el=.315,zoom=1,frame,zbuf,pix,pxw,pxh,dirty=true,visible=true;
let gl=c.getContext('webgl',{alpha:true,antialias:true}),ctx,program,buffer,verts=new Float32Array(1700000),cnt=0;
if(gl){
program=gl.createProgram();
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s)}
shader(gl.VERTEX_SHADER,`attribute vec3 p,n;attribute vec4 m; uniform vec3 eye,R,T,V;uniform vec2 size;varying vec3 N,E;varying vec4 M;varying float H;
void main(){vec3 e=eye-p;float z=dot(V,e);gl_Position=vec4(-dot(e,R)*size.x,-dot(e,T)*size.y,1.025*z-1.,z);E=e;N=n;M=m;H=p.z;}`);
shader(gl.FRAGMENT_SHADER,`precision highp float;varying vec3 N,E;varying vec4 M;varying float H;
void main(){if(M.a<0.){gl_FragColor=vec4(M.rgb,1.);return;}
vec3 n=normalize(N),v=normalize(E),r=reflect(-v,n),key=normalize(vec3(-.55,-.65,1.));
float diff=.33+.72*max(dot(n,key),0.)+.15*n.z;
float rim=pow(max(0.,1.-abs(dot(n,v))),3.);
float spec=.8*pow(max(dot(r,key),0.),25.)+.9*pow(max(dot(r,vec3(.8,0.,.6)),0.),44.);
float panels=smoothstep(.78,.87,r.z)*(.34+.36*smoothstep(.12,.22,r.x))+.77*smoothstep(.89,.96,abs(r.x))+.5*smoothstep(.94,.98,r.y);
vec3 reflection=vec3(.38,.62,1.)*(.16+.7*rim)*max(0.,dot(n,normalize(vec3(.2,1.,.4))));
vec3 rgb=M.rgb*diff+vec3(.85,.92,1.)*((panels+spec)*M.a+rim*.17)+reflection+vec3(.023,.078,.17)*max(0.,-n.z);
gl_FragColor=vec4(rgb*(.72+.28*smoothstep(0.,.45,H)),1.);}`);
gl.linkProgram(program);gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
['p','n','m'].forEach((s,i)=>{let a=gl.getAttribLocation(program,s);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,i==2?4:3,gl.FLOAT,false,40,i*12)});gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
}else ctx=c.getContext('2d');
function project(p){let a=sub(p,focus),z=1/(13-dot(a,V)),k=scale*13*z;return [w/2+dot(a,R)*k,h/2-dot(a,T)*k,z]}
function vert(a,n,m){for(let i=0;i<3;i++)verts[cnt++]=a[i];for(let i=0;i<3;i++)verts[cnt++]=n[i];for(let i=0;i<4;i++)verts[cnt++]=m[i]}
const key=unit([-.55,-.65,1]),right=[.8,0,.6],edge=unit([.2,1,.4]);
function shade(p,n,m){
const u=project(p),q=[u[0]*d,u[1]*d,u[2]];
if(m[3]<0)return q.concat(m[0]*255,m[1]*255,m[2]*255);
const v=unit(sub(eye,p)),nv=dot(n,v),r=off(mul(v,-1),n,2*nv),rim=(1-Math.abs(nv))**3;
const f=.33+.72*max(0,dot(n,key))+.15*n[2],s=.8*max(0,dot(r,key))**25+.9*max(0,dot(r,right))**44;
let panels=clamp((r[2]-.73)*7)*(.35+.34*clamp((r[0]-.1)*6))+.72*clamp((Math.abs(r[0])-.82)*7)+.5*clamp((r[1]-.87)*8);
let a=m[3]*(s+panels)+rim*.16,b=(.16+.7*rim)*max(0,dot(n,edge)),k=max(0,-n[2]),l=255*(.72+.28*min(1,p[2]*2.3));
q.push(min(255,(m[0]*f+.84*a+.4*b+.03*k)*l),min(255,(m[1]*f+.92*a+.65*b+.076*k)*l),min(255,(m[2]*f+a+b+.17*k)*l));return q
}
function tri(a,b,c){
const L=max(0,Math.floor(min(a[0],b[0],c[0]))),H=min(pxw-1,Math.ceil(max(a[0],b[0],c[0]))),U=max(0,Math.floor(min(a[1],b[1],c[1]))),D=min(pxh-1,Math.ceil(max(a[1],b[1],c[1])));
const x=b[0]-a[0],y=b[1]-a[1],xx=c[0]-a[0],yy=c[1]-a[1],det=x*yy-xx*y;
if(Math.abs(det)<.00001)return;
const du=yy/det,dv=-y/det,uu=-xx/det,vv=x/det;
for(let i=U;i<=D;i++){
let u=(L+.5-a[0])*du+(i+.5-a[1])*uu,v=(L+.5-a[0])*dv+(i+.5-a[1])*vv;
for(let j=L,id=L+i*pxw;j<=H;j++,id++,u+=du,v+=dv){const w=1-u-v;if(u<-.00001||v<-.00001||w<-.00001)continue;
const z=w*a[2]+u*b[2]+v*c[2];if(z<zbuf[id])continue;zbuf[id]=z;
pix[id]=0xff000000|((w*a[5]+u*b[5]+v*c[5])<<16)|((w*a[4]+u*b[4]+v*c[4])<<8)|((w*a[3]+u*b[3]+v*c[3])|0)
}}}
function face(a,b,c,e,m,u,v=u){
if(gl){vert(a,u,m);vert(b,v,m);vert(c,v,m);if(e){vert(a,u,m);vert(c,v,m);vert(e,u,m)}}
else{if(dot(add(u,v),sub(eye,a))<-.2)return;const A=shade(a,u,m),B=shade(b,v,m),C=shade(c,v,m);tri(A,B,C);if(e)tri(A,C,shade(e,u,m))}}
function turn(p,axis,profile,mat,N=gl?36:22){
let z=unit(axis),x=unit(cross(z,Math.abs(z[2])<.93?Z:X)),y=cross(z,x),prev,pr;
for(let j=0;j<=N;j++){
let rad=polar(x,y,j*TAU/N),row=profile.map(([t,r])=>off(off(p,z,t),rad,r));
if(j){for(let k=1;k<row.length;k++){
let [s,r]=profile[k-1],[t,q,m]=profile[k],slope=(r-q)/(t-s||.00001);
face(prev[k-1],row[k-1],row[k],prev[k],m||mat,unit(off(pr,z,slope)),unit(off(rad,z,slope)))}
face(off(p,z,profile[0][0]),row[0],prev[0],null,mat,mul(z,-1));
face(off(p,z,profile.at(-1)[0]),prev.at(-1),row.at(-1),null,mat,z)
}pr=rad;prev=row}}
function cyl(p,n,r,len,m,N){turn(p,n,[[-len/2,r],[len/2,r]],m,N)}
function bevel(p,n,r,l,m,N){let b=min(l*.21,r*.115);turn(p,n,[[-l/2,r-b],[-l/2+b,r],[l/2-b,r],[l/2,r-b]],m,N)}
function brick(p,x,y,z,m){
let q=[mul(x,.5),mul(y,.5),mul(z,.5)];
for(let i=0;i<3;i++)for(let s of [-1,1]){let n=mul(q[i],s),a=q[(i+1)%3],b=q[(i+2)%3],o=add(p,n);face(add(add(o,a),b),add(sub(o,a),b),sub(sub(o,a),b),sub(add(o,a),b),m,unit(n))}}
function box(p,x,y,z,m){brick(p,mul(X,x),mul(Y,y),mul(Z,z),m)}
function bolts(p,n,r,N,s){
let x=unit(cross(n,Math.abs(n[2])<.8?Z:X)),y=cross(n,x);
for(let i=0;i<N;i++){let b=off(p,polar(x,y,i*TAU/N),r);cyl(b,n,s,.026,steel,6);cyl(off(b,n,.015),n,s*.52,.006,rubber,6)}}
function motor(p,n,r,w){
bevel(p,n,r,w,orange);
for(let s of [-1,1]){let ax=mul(n,s),q=off(p,ax,w/2);
bevel(off(q,ax,.017),ax,r*.83,.075,black);bevel(off(q,ax,.067),ax,r*.67,.058,steel);
bevel(off(q,ax,.101),ax,r*.55,.048,rubber);cyl(off(q,ax,.129),ax,r*.31,.02,navy);
bolts(off(q,ax,.104),ax,r*.597,8,r*.047);cyl(off(q,ax,.143),ax,r*.101,.02,steel,8)}}
function cable(a,b,f,g,r){
let prev=a;for(let i=1;i<=19;i++){let t=i/19,p=add(add(mul(a,(1-t)**3),mul(b,t**3)),add(mul(f,3*t*(1-t)**2),mul(g,3*t*t*(1-t)))),axis=sub(p,prev);cyl(mid(prev,p),axis,r,hypot(...axis)+.014,rubber,10);prev=p}}
function pose(phase){
const i=Math.floor(phase)%2,s=phase%1,p=pedestals[i],q=pedestals[1-i];
const tween=(a,b)=>{let x=clamp((s-a)/(b-a));return x*x*(3-2*x)};
const f=tween(.338,.688),arc=sin(PI*f);
const x=p[0]+(q[0]-p[0])*f-.39*arc,y=p[1]+(q[1]-p[1])*f;
const grip=tween(.147,.207)-tween(.798,.858);
const lift=1.12*(1-tween(0,.147))+1.39*(tween(.21,.41)-tween(.63,.79))+1.12*tween(.86,1)+.14*arc;
return {i,x,y,grip,lift,held:s>.207&&s<.835}
}
// free：使用者抓住夾爪時的手臂狀態，沒有抓住時照動作時間軸走
let free=null,grabbed=false,tried=false,power=[];
function model(phase){
const {i,x,y,grip,lift,held}=free||pose(phase);
const tool=[x,y,1.485+lift],a=off(base,Z,1.08),dir=unit([x-a[0],y,0]),n=cross(Z,dir),ax=sub(tool,a),r=hypot(...ax);
// Solve the two joints in the plane of the turntable.
const distance=(r*r+2.18**2-2.12**2)/(2*r);
const b=off(off(a,unit(ax),distance),unit(cross(ax,n)),sqrt(max(0,2.18**2-distance**2)));
const low=unit(sub(b,a)),high=unit(sub(tool,b)),rear=unit(cross(low,n)),up=unit(cross(high,n));
bevel(off(base,Z,.083),Z,.89,.165,black,48);cyl(off(base,Z,.166),Z,.815,.033,blue,48);
bevel(off(base,Z,.239),Z,.795,.135,navy,48);bolts(off(base,Z,.31),Z,.7,14,.045);
turn(base,Z,[[.294,.6],[.38,.64],[.47,.63],[.55,.52],[.6,.51,black],[.64,.57,rubber],[.72,.54],[.88,.42]],orange,48);
cyl(off(base,Z,.589),Z,.557,.022,silver,48);motor(a,n,.454,.94);
turn(a,low,[[.02,.373],[.38,.389],[.51,.347],[1.73,.288],[1.93,.307],[2.15,.312]],orange);
for(let side of [-1,1]){
let out=mul(n,side),center=mid(a,b);
brick(off(center,out,.307),mul(low,1.36),mul(out,.091),mul(rear,.344),orange);
brick(off(center,out,.369),mul(low,1.01),mul(out,.04),mul(rear,.165),black);
for(let j=0;j<4;j++)brick(off(off(center,out,.397),low,(j-1.5)*.15),mul(low,.06),mul(out,.018),mul(rear,.076),j===3?blue:steel)}
motor(b,n,.39,.78);
turn(b,high,[[0,.312],[.453,.31],[.56,.274],[.68,.27,rubber],[.71,.275,steel],[1.47,.235],[1.57,.22],[1.66,.228,black],[1.96,.204],[2.135,.187]],orange);
const cap=off(off(b,high,.375),up,.285);
brick(cap,mul(high,.77),mul(n,.402),mul(up,.225),black);
for(let j=-3;j<=3;j++)brick(off(off(cap,high,j*.078),up,.115),mul(high,.032),mul(n,.344),mul(up,.04),rubber);
for(let side of [-1,1]){
let v=mul(n,side*.105),A=add(v,off(off(a,low,.21),rear,.32)),B=add(v,off(cap,up,.085));
cable(A,B,off(off(A,rear,.62),low,1.85),off(off(B,high,-.98),up,.62),.056);
cable(B,add(v,off(off(tool,high,-.08),up,.137)),off(off(B,high,.55),up,.24),add(v,off(off(tool,high,-.47),up,.63)),.045)}
motor(tool,n,.237,.47);
turn(tool,Z,[[-.56,.154],[-.49,.183,steel],[-.445,.184,rubber],[-.413,.198,blue],[-.31,.194,black],[-.255,.16,steel],[-.115,.175]],orange);
let bottom=off(tool,Z,-.595);
box(bottom,.855,.29,.148,black);box(off(bottom,Y,-.148),.707,.01,.072,steel);
for(let j of [-1,1]){
let o=add(bottom,[j*(.412-.105*grip),0,-.19]);box(o,.087,.209,.345,silver);box(off(o,Z,-.132),.092,.213,.22,black);box(add(o,[-j*.029,0,-.154]),.049,.134,.132,rubber)}
pedestals.forEach((point,index)=>{
let ring=index!==i?blue:steel;
bevel(off(point,Z,.074),Z,.636,.147,rubber,48);cyl(off(point,Z,.17),Z,.608,.047,ring,48);
bevel(off(point,Z,.273),Z,.603,.174,navy,48);cyl(off(point,Z,.365),Z,.526,.013,steel,48);
cyl(off(point,Z,.379),Z,.506,.022,black,48);cyl(off(point,Z,.397),Z,.373,.017,index!==i?ice:teal,48);
cyl(off(point,Z,.412),Z,.351,.019,navy,48);bolts(off(point,Z,.391),Z,.448,10,.024)});
let part=held?[x,y,.426+lift]:free?[pedestals[i][0],pedestals[i][1],.426]:[x,y,.426];
tracked=part;turn(part,Z,[[0,.221],[.037,.256],[.078,.254],[.094,.233,navy],[.15,.234,black],[.168,.254,steel],[.219,.25],[.235,.214]],silver);
cyl(off(part,Z,.24),Z,.147,.018,teal);cyl(off(part,Z,.255),Z,.096,.027,black)
}
function ground(){
g.clearRect(0,0,w,h);
function line(pts,col,l=1){g.beginPath();for(let p of pts){const [x,y]=project(p);g.lineTo(x,y)}g.strokeStyle=col;g.lineWidth=l;g.stroke()}
for(let i=-15;i<=15;i++){const m=i%4===0?'#528bbe55':'#5195ce28';line([[i*.48,-6,0],[i*.48,7,0]],m);line([[-7,i*.48,0],[7,i*.48,0]],m)}
function ring(p,r,col,l){let pts=[];for(let j=0;j<=96;j++)pts.push(off(p,polar(X,Y,TAU*j/96),r));line(pts,col,l)}
[base,...pedestals].forEach((p,i)=>{
let [x,y]=project(p),r=scale*(i?.95:1.42);g.save();g.translate(x,y);g.scale(1,.46);
let gradient=g.createRadialGradient(0,0,0,0,0,r);gradient.addColorStop(0,'#000000fa');gradient.addColorStop(.6,'#000913db');gradient.addColorStop(1,'#00000000');g.fillStyle=gradient;g.fillRect(-r,-r,2*r,2*r);g.restore();
ring(p,i?.74:1.06,'#4dcaff80',1.15);ring(p,i?.785:1.19,'#489adc61',.74)});
g.setLineDash([4,8]);ring(base,1.45,'#64cefb7a',1);g.setLineDash([])
}
function paint(){
R=[cos(az),sin(az),0];V=[sin(az)*cos(el),-cos(az)*cos(el),sin(el)];T=cross(V,R);eye=off(focus,V,13);
scale=min(w/6.52,h/5.47)*zoom;
if(!gl){pix.fill(0);zbuf.fill(-1)}
cnt=0;model(phase);
if(gl){
gl.viewport(0,0,c.width,c.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
for(let [k,v] of Object.entries({eye,R,T,V}))gl.uniform3fv(gl.getUniformLocation(program,k),v);
gl.uniform2f(gl.getUniformLocation(program,'size'),26*scale/w,26*scale/h);gl.bufferData(gl.ARRAY_BUFFER,verts.subarray(0,cnt),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,cnt/10)
}else ctx.putImageData(frame,0,0);
ground();overlay();dirty=false
}
let phase=.28,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,goal=null,drag=null,last=0,previous=0;
const toggle=$('#toggle'),transfer=$('#transfer'),reset=$('#reset'),range=$('#step');
let mode=1,tracked,switched=false;
const hud=$('#telemetry'),pen=hud.getContext('2d'),colors=['#5dffd4','#86dcff','#ffcc66','#b9a2ff'];
function modeLabel(){
 const mark=colors[mode];$('#home').style.setProperty('--tint',mark);
 all('#modes button').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.mode)===mode));
 $('#label').textContent=t(investigations[mode])+'   /   '+t('模擬示範|Simulation');
 $('#question').textContent=t(questions[mode]);
 $('#example').textContent=t(['影像辨識案例|Vision cases','智慧製造案例|Manufacturing cases','訊號分析案例|Signal cases','邊雲協同案例|Edge–Cloud cases'][mode])+' ↗';
 $('#example').onclick=()=>field(mode);$('#readPaper').onclick=()=>paperAt(featured[mode]);$('#launch').onclick=()=>window.enterStation(mode);
 c.setAttribute('aria-label',t('抓住夾爪可以拖動手臂，拖曳其他地方或按方向鍵旋轉視角，Enter 操作目前模式|Drag the gripper to move the arm. Drag elsewhere or use arrows to rotate. Press Enter to run the selected demo.'));
 controls();dirty=true
}
function switchMode(m){
 mode=m;goal=null;free=null;grabbed=false;power=[];switched=false;playing=!matchMedia("(prefers-reduced-motion: reduce)").matches;
 az=[-.94,-.52,.24,-.36][m];el=[.49,.315,.27,.6][m];zoom=[.92,1,.95,.88][m];
 phase=[.51,.28,.46,.38][m];range.value=phase*500;modeLabel()
}
function action(){
 if(mode===1)return move()
 switched=!switched;modeLabel()
}
function overlay(){
 pen.clearRect(0,0,w,h);
 const col=colors[mode],s=phase%1,small=w<490,fs=small?10:12;
 const dash=(a,b,color,width=1)=>{pen.beginPath();pen.moveTo(...a);pen.lineTo(...b);pen.lineWidth=width;pen.strokeStyle=color;pen.stroke()};
 function dotAt([x,y],r,color){pen.beginPath();pen.arc(x,y,r,0,TAU);pen.fillStyle=color;pen.fill()}
 function tag(x,y,msg,color=col){
 pen.font='600 '+fs+'px monospace';let len=pen.measureText(msg).width+14;x=clamp(x,6,w-len-6);y=clamp(y,14,h-16)
 pen.fillStyle='#031429ed';pen.fillRect(x,y-11,len,22);pen.fillStyle=color;pen.fillText(msg,x+7,y+4)
 }
 const [x,y]=project(off(tracked,Z,.12)),origin=project(off(base,Z,1.1)),left=small?9:w*.08;
 if(!tried||grabbed){const q=gripAt(),k=grabbed?.35:(performance.now()/1100)%1;pen.beginPath();pen.arc(q[0],q[1],scale*(.42+.3*k),0,TAU);pen.globalAlpha=grabbed?.7:1-k;pen.strokeStyle='#fff';pen.lineWidth=2;pen.stroke();pen.globalAlpha=1}
 if(mode===0){
 const r=scale*.395;
 pen.strokeStyle=col;pen.lineWidth=1.6;pen.strokeRect(x-r,y-r,2*r,2*r);
 dash([x-r,y+sin(s*TAU*3)*r],[x+r,y+sin(s*TAU*3)*r],col,2);
 if(switched){
 const q=project(off(tracked,Z,.26)),n=r*.35;
 pen.strokeRect(q[0]-n,q[1]-n,n*2,n*2);dotAt(q,2,'white');
 tag(x-r,y+r+15,'RING + HOLE')
 }else tag(x-r,y+r+15,'PART 01')
 }else if(mode===3){
 const edge=[left+27,h*.51],cloud=[w*.60,h*.13],line=(a,b,on)=>{
 pen.setLineDash([4,5]);dash(a,b,on?col:'#ff927a',1.7);pen.setLineDash([]);
 if(on){let p=s*6%1;dotAt([a[0]+(b[0]-a[0])*p,a[1]+(b[1]-a[1])*p],4,'#fff')}
 }
 line([x,y],edge,true);line(edge,cloud,!switched);
 for(let k of [edge,cloud]){dotAt(k,9,'#0a1736');dotAt(k,5,k===cloud&&switched?'#ff927a':col)}
 tag(edge[0]-22,edge[1]+22,switched?'EDGE · LOCAL':'EDGE');tag(cloud[0]-18,cloud[1]-21,switched?'OFFLINE':'CLOUD',switched?'#ff927a':col)
 }else{
 const sig=mode===2,gw=min(148,w*.265),gh=small?32:41,gx=left,gy=h*.15;
 pen.fillStyle='#041628bc';pen.fillRect(gx,gy,gw,gh)
 for(let k=1;k<4;k++)dash([gx,gy+gh*k/4],[gx+gw,gy+gh*k/4],'#8ac8ff33')
 const state=u=>u<.07||u>.96?'IDLE':u<.23?'PICK':u<.7?'MOVE':'PLACE'
 let prev;const live=free&&!sig;
 if(live)power.forEach((v,j)=>{const cur=[gx+j*gw/150,gy+gh*(1-v)];if(prev)dash(prev,cur,col,1.5);prev=cur});
 else for(let j=0;j<gw;j++){
 const u=(s+j/(Math.ceil(gw)-1)+1)%1,amp=sig?.5+sin(u*125)*.105+sin(u*68)*.044+(switched&&Math.abs(j/gw-.64)<.04?.33*sin(j*.9):0):({IDLE:.14,PICK:.43,MOVE:.77,PLACE:.5}[state(u)]+.032*sin(u*89));
 const cur=[gx+j,gy+gh*(1-amp)];if(prev)dash(prev,cur,col,1.5);prev=cur
 }
 tag(gx,gy-12,sig?(switched?'VIB · SPIKE':'VIB · NORMAL'):'POWER · '+(live?(free.held?(free.v>.25?'CARRY':'HOLD'):free.v>.25?'MOVE':'IDLE'):state(s)));
 if(sig){
 const k=switched?1.7:1;
 for(let n=0;n<3;n++){let size=(s*4+n/3)%1;pen.globalAlpha=1-size;pen.beginPath();pen.arc(origin[0],origin[1],scale*(.4+.47*k*size),0,TAU);pen.strokeStyle=col;pen.lineWidth=2;pen.stroke()}
 pen.globalAlpha=1
 }
 }
}
// 抓取：夾爪在水平面上跟著指標走，靠近零件會自動下降夾取，放開後放到最近的平台
const gripAt=()=>{const p=free||pose(phase);return project([p.x,p.y,.92+p.lift])};
function onGrip(e){const b=c.getBoundingClientRect(),q=gripAt();return hypot(e.clientX-b.left-q[0],e.clientY-b.top-q[1])<max(scale*.58,34)}
function floorAt(e,z){const b=c.getBoundingClientRect(),dir=add(add(mul(V,-13),mul(R,(e.clientX-b.left-w/2)/scale)),mul(T,-(e.clientY-b.top-h/2)/scale));return add(eye,mul(dir,(z-eye[2])/dir[2]))}
function startGrab(e){
 const p=pose(phase);if(!free)free={...p,i:p.held||phase%1<.5?p.i:1-p.i,resume:playing||goal!==null};
 goal=null;playing=false;grabbed=tried=true;free.z=.92+free.lift;const f=floorAt(e,free.z);free.dx=free.x-f[0];free.dy=free.y-f[1];free.tx=free.x;free.ty=free.y;controls()
}
function moveGrab(e){
 const f=floorAt(e,free.z);let x=f[0]+free.dx-base[0],y=f[1]+free.dy;x=min(x,-.35);const r=hypot(x,y),k=clamp(r,1.55,3.4)/r;free.tx=base[0]+x*k;free.ty=y*k
}
function follow(dt){
 const f=free,gap=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]),here=[f.x,f.y];
 let to=[f.tx,f.ty],lift=1.05,close=f.held;
 if(f.held&&!grabbed){const q=pedestals[f.q];to=q;if(gap(here,q)<.05)lift=0;if(f.lift<.03){close=false;if(f.grip<.08){f.held=false;f.i=f.q}}}
 else if(!f.held){const p=pedestals[f.i];if(!grabbed){to=p;lift=gap(here,p)<.3?1.12:f.lift;close=false}else{lift=.85;if(gap(to,p)<.45){to=p;if(gap(here,p)<.07)lift=0;if(f.lift<.03){close=true;if(f.grip>.92)f.held=true}}}}
 const k=1-Math.exp(-dt*9),ox=f.x,oy=f.y,oz=f.lift;f.x+=(to[0]-f.x)*k;f.y+=(to[1]-f.y)*k;f.lift+=(lift-f.lift)*(1-Math.exp(-dt*6.5));f.grip+=((close?1:0)-f.grip)*(1-Math.exp(-dt*14));
 const v=hypot(f.x-ox,f.y-oy,f.lift-oz)/max(dt,.004);f.v=(f.v||0)*.8+v*.2;power.push(clamp(.14+.13*f.v+(f.held?.24+.1*max(0,(f.lift-oz)/max(dt,.004)):0)+Math.random()*.03,0,.97));if(power.length>150)power.shift();
 if(!grabbed&&!f.held&&gap([f.x,f.y],pedestals[f.i])<.02&&Math.abs(f.lift-1.12)<.02&&f.grip<.05){phase=f.i;free=null;power=[];playing=f.resume;controls()}
 dirty=true
}
c.addEventListener('touchstart',e=>{if(e.touches.length===1&&onGrip(e.touches[0]))e.preventDefault()},{passive:false});
window.refreshMode=modeLabel;
all('#modes button').forEach(b=>b.onclick=()=>switchMode(Number(b.dataset.mode)));

function controls(){
const active=playing||goal!==null;
toggle.classList.toggle('stopped',!active);toggle.title=active?t('暫停動作|Pause'):t('繼續動作|Play');toggle.setAttribute('aria-label',toggle.title);
reset.title=t('重設視角|Reset view');reset.setAttribute('aria-label',reset.title);
transfer.textContent=goal===null?t('搬運零件|Move part'):t('搬運中|Moving');transfer.disabled=goal!==null;
if(mode!==1)transfer.textContent=t([switched?'整體追蹤|Track part':'追蹤中心孔|Track hole',null,switched?'恢復正常|Normalize':'加入尖峰|Add spike',switched?'恢復連線|Reconnect':'模擬斷網|Go offline'][mode]);
}
function resize(){
w=c.clientWidth;h=c.clientHeight;if(!w||!h)return;
d=gl?min(window.devicePixelRatio||1.2,2):min(2,1024/w);
for(let item of [c,layer,hud]){item.width=Math.round(w*d);item.height=Math.round(h*d)}
g.setTransform(d,0,0,d,0,0);pen.setTransform(d,0,0,d,0,0);
if(ctx){pxw=c.width;pxh=c.height;frame=ctx.createImageData(pxw,pxh);pix=new Uint32Array(frame.data.buffer);zbuf=new Float32Array(pxw*pxh)}
dirty=true
}
function animate(now){
let dt=min(.08,(now-previous)/1000);previous=now;
if(w&&h&&visible&&!document.hidden){
if(free)follow(dt);
else if(playing||goal!==null){
phase+=dt/(goal===null?3.8:2.6);
if(goal!==null&&phase>=goal){phase=goal;goal=null;controls()}
if(phase>=2&&goal===null)phase-=2;
dirty=true}
if(dirty&&now-last>(gl?16:37)){paint();last=now;range.value=phase*500}
if(!tried&&!dirty&&now-last>50)dirty=true;
}requestAnimationFrame(animate)}
function move(){if(goal!==null||free)return;playing=false;goal=Math.floor(phase+.27)+1;controls()}
toggle.onclick=()=>{if(free)return;if(goal!==null){goal=null;playing=false}else playing=!playing;controls()};
transfer.onclick=action;
reset.onclick=()=>{az=-.52;el=.315;zoom=1;dirty=true};
range.oninput=()=>{free=null;grabbed=false;playing=false;goal=null;phase=Number(range.value)/500;dirty=true;controls()};
c.onpointerdown=e=>{if(drag)return;c.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,az,el,id:e.pointerId,grip:onGrip(e)};c.classList.add('moving')};
c.onpointermove=e=>{
if(!drag){if(e.pointerType==='mouse')c.style.cursor=onGrip(e)?'pointer':'';return}
if(drag.grip&&drag.id===e.pointerId){if(!grabbed&&hypot(e.clientX-drag.x,e.clientY-drag.y)>4)startGrab(e);if(grabbed)moveGrab(e);return}
if(drag.id===e.pointerId){az=drag.az+(e.clientX-drag.x)*5/w;el=clamp(drag.el+(e.clientY-drag.y)*2.7/h,.09,1.22);dirty=true}};
c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{if(!drag||e.pointerId!==drag.id)return;let x=e.clientX-drag.x,y=e.clientY-drag.y;drag=null;c.classList.remove('moving');if(grabbed){grabbed=false;if(free.held){const near=pedestals.map(p=>hypot(p[0]-free.x,p[1]-free.y));free.q=near[0]<near[1]?0:1}return}if(e.type==='pointerup'&&hypot(x,y)<5)action()};
c.onkeydown=e=>{let k=e.key;if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp',' ','Enter'].includes(k)){e.preventDefault();if(k===' '||k==='Enter')action();else{az+=(k==='ArrowRight'?1:k==='ArrowLeft'?-1:0)*.15;el=clamp(el+(k==='ArrowUp'?.09:k==='ArrowDown'?-.09:0),.09,1.22);dirty=true}}};
$('#closer').onclick=()=>{zoom=min(zoom+.1,1.36);dirty=true};
$('#farther').onclick=()=>{zoom=max(zoom-.1,.72);dirty=true};
new IntersectionObserver(([entry])=>visible=entry.isIntersecting).observe(c);
new ResizeObserver(resize).observe(c);window.updateControls=controls;resize();modeLabel();requestAnimationFrame(animate)
})();
