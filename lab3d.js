'use strict';
/* ISPR Lab 3D：四個研究主題的 3D 展示。平常自動演示，訪客一動手就交給他操作，停手 15 秒後恢復演示。
   three.min.js（three.js r187 精簡版）會在接近這個區塊時才載入；不支援 WebGL 時顯示靜態圖 lab.jpg。
   畫面上的光線、用電、振動與網路延遲都是即時計算的模擬，不是實測資料。 */
(()=>{
const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.body.append(s)});
let queued=-1;
window.enterStation=i=>{queued=i;$('#quest').scrollIntoView({block:'start'})};
function webgl(){try{const c=document.createElement('canvas');return !!c.getContext('webgl2')}catch(e){return false}}
function classic(){$('#world').classList.add('still');$('#world .hud').remove();$('#task').innerHTML='<h2>'+t('3D 實驗室|3D Lab')+'</h2><p>'+t('這個瀏覽器無法顯示 3D 內容，請改用新版的 Chrome、Safari 或 Edge。|This browser cannot show 3D content. Please use a recent version of Chrome, Safari or Edge.')+'</p>';window.enterStation=i=>field(i)}
const near=new IntersectionObserver(async([e])=>{
 if(!e.isIntersecting)return;near.disconnect();
 if(!webgl())return classic();
 try{await load('three.min.js')}catch(err){return classic()}
 start(window.THREE)
},{rootMargin:'900px'});
near.observe($('#quest'));

function start(T){
const {sin,cos,PI,min,max,hypot,exp,abs,atan2,sqrt,acos}=Math,TAU=2*PI;
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,k)=>a+(b-a)*k,ease=x=>{x=clamp(x);return x*x*(3-2*x)},pickOne=a=>a[Math.floor(Math.random()*a.length)];
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const canvas=$('#lab'),task=$('#task'),pins=$('#pins'),world=$('#world'),section=$('#quest');
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const names=['影像辨識|Vision','智慧製造|Manufacturing','訊號處理|Signals','邊雲協同|Edge–Cloud'],tones=['#75eaff','#ffad62','#ffe27c','#8af5bf'];

/* ---------- 場景、材質、零件工具 ---------- */
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1.12;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.5,160);
scene.fog=new T.Fog('#0d2740',30,80);
const std=(color,roughness=.5,metalness=.1,more={})=>new T.MeshStandardMaterial({color,roughness,metalness,...more});
const glow=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1});
const M={white:std('#e4ebf2',.42,.08),mid:std('#4a6480',.5,.25),dark:std('#17283b',.55,.3),deep:std('#0c1826',.6,.2),steel:std('#c3cdd8',.26,.92),alu:std('#aeb8c4',.38,.85),orange:std('#f4690c',.36,.05),rubber:std('#121820',.9,0),brass:std('#e0ae52',.3,.85),floor:std('#17324d',.72,.12),pad:std('#1f3d5c',.62,.12),red:std('#d8452f',.5,.1),chip:std('#3d7fae',.45,.2)};
{ // 攝影棚式環境光，讓金屬有東西可以反射
 const room=new T.Scene(),wall=new T.Mesh(new T.BoxGeometry(40,24,40),new T.MeshBasicMaterial({color:'#28415c',side:T.BackSide}));room.add(wall);
 for(const [x,y,z,w,h,d,k] of [[0,11.5,0,16,.2,9,7],[-19,3,4,.2,9,13,3.2],[19,5,-6,.2,7,10,2.4],[3,4,-19,18,5,.2,1.5],[0,2,19,14,3,.2,1.1]]){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(k,k*1.02,k*1.08)}));m.position.set(x,y,z);room.add(m)}
 const pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(room,.03).texture;scene.environmentIntensity=.62;pm.dispose()
}
const sky=new T.HemisphereLight('#cfe6ff','#0d2036',.75),sun=new T.DirectionalLight('#fff3e2',2.5);
sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;sun.shadow.camera.near=1;sun.shadow.camera.far=60;
scene.add(sky,sun,sun.target);

function put(parent,geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=m.receiveShadow=!mat.isMeshBasicMaterial;parent.add(m);return m}
const rb=(p,w,h,d,mat,x,y,z,r=.06)=>put(p,new T.RoundedBoxGeometry(w,h,d,3,min(r,w/2.01,h/2.01,d/2.01)),mat,x,y,z);
const cy=(p,r,h,mat,x,y,z,rx=0,rz=0,r2=r,n=36)=>put(p,new T.CylinderGeometry(r2,r,h,n),mat,x,y,z,rx,0,rz);
const lathe=(p,pts,mat,x=0,y=0,z=0,n=40)=>put(p,new T.LatheGeometry(pts.map(a=>new T.Vector2(...a)),n),mat,x,y,z);
const tube=(p,pts,r,mat,n=36)=>put(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),n,r,10),mat);
const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g};
// 把同材質的靜態零件合併，手機才跑得順
function bake(root){
 root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),by=new Map(),old=[];
 root.traverse(o=>{if(o.isMesh)old.push(o)});
 for(const o of old){let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);g.applyMatrix4(inv.clone().multiply(o.matrixWorld));if(!by.has(o.material))by.set(o.material,[]);by.get(o.material).push(g)}
 root.clear();for(const [mat,list] of by){const m=new T.Mesh(T.mergeGeometries(list),mat);m.castShadow=m.receiveShadow=!mat.isMeshBasicMaterial;root.add(m)}
 return root
}
function screen(parent,w,h,px,x,y,z,ry=0,rx=0){
 const g=group(parent,x,y,z);g.rotation.set(rx,ry,0,'YXZ');rb(g,w+.16,h+.16,.1,M.dark,0,0,-.06,.05);
 const c=document.createElement('canvas');c.width=px;c.height=Math.round(px*h/w);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false,fog:false}));g.add(face);
 return {g:c.getContext('2d'),W:c.width,H:c.height,face,group:g,flush(){tex.needsUpdate=true}}
}
const proxy=(parent,geo,x=0,y=0,z=0)=>{const m=new T.Mesh(geo);m.visible=false;m.position.set(x,y,z);parent.add(m);return m};

/* ---------- 地板與四個站台 ---------- */
const P=4.75,site=[[-P,-P,.1],[P,-P,-.1],[-P,P,.1],[P,P,-.1]];
{
 const g=group(scene);rb(g,19,.6,19,M.deep,0,-.5,0,.28);rb(g,18.7,.3,18.7,M.floor,0,-.16,0,.14);bake(g);
 const pts=[];for(let i=-9;i<=9;i++)pts.push(i,.005,-9,i,.005,9,-9,.005,i,9,.005,i);
 const l=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3)),new T.LineBasicMaterial({color:'#7fc4f0',transparent:true,opacity:.13}));scene.add(l);
 const edge=new T.Mesh(new T.RingGeometry(9.32*Math.SQRT2,9.38*Math.SQRT2,4,1),glow('#62d8ff',.75));edge.rotation.set(-PI/2,0,PI/4);edge.position.y=-.005;scene.add(edge)
}
const flow=[];
const stations=site.map(([x,z,ry],i)=>{
 const g=group(scene,x,0,z);g.rotation.y=ry;const s=group(g);rb(s,7.1,.14,7.1,M.pad,0,.07,0,.07);bake(s);
 const q=(w,r)=>{const k=new T.Shape(),h=w/2;k.moveTo(-h+r,-h);k.lineTo(h-r,-h);k.quadraticCurveTo(h,-h,h,-h+r);k.lineTo(h,h-r);k.quadraticCurveTo(h,h,h-r,h);k.lineTo(-h+r,h);k.quadraticCurveTo(-h,h,-h,h-r);k.lineTo(-h,-h+r);k.quadraticCurveTo(-h,-h,-h+r,-h);return k};
 const k=q(6.86,.3);k.holes.push(q(6.74,.26));const rim=new T.Mesh(new T.ExtrudeGeometry(k,{depth:.012,bevelEnabled:false}),glow(tones[i]));rim.rotation.x=-PI/2;rim.position.y=.142;g.add(rim);
 for(let n=0;n<4;n++){const d=put(scene,new T.BoxGeometry(.16,.02,.16),glow(tones[i]),0,.02,0);d.userData={x,z,n};flow.push(d)}
 return {i,root:g,rim,handles:[],tags:[],msg:'',msgT:0,touched:false,auto:true,idle:0,park:[-2.75,2.75],pose:{t:[0,1.3,0],az:0,el:.42,w:7.4,h:5},tick(){},reset(){}}
});
const say=(s,msg)=>{s.msg=msg;s.msgT=3.5};
// 訪客動手：停止自動演示與導覽
function hands(s){s.auto=false;s.idle=0;s.touched=true;tour=-1;s.takeover?.()}
const localRay=s=>{const inv=s.root.matrixWorld.clone().invert();return {o:ray.ray.origin.clone().applyMatrix4(inv),d:ray.ray.direction.clone().transformDirection(inv)}};
const onPlane=(r,y)=>{const k=(y-r.o.y)/r.d.y;return k>0?r.o.clone().addScaledVector(r.d,k):null};

/* ---------- 第 1 站：打光找刮痕 ---------- */
{
const s=stations[0],top=1.02,R=2.15,cx=0;s.pose={t:[-.25,2.05,-.2],az:.1,el:.44,w:7.9,h:6};s.park=[-3,1.9];
const b=group(s.root);rb(b,4.7,.46,2.9,M.white,0,.38,0,.08);rb(b,4.5,.08,2.7,M.dark,0,.62,0,.03);
for(const x of [-1.15,1.15])rb(b,.24,.09,1.9,M.mid,x,.69,0,.03);
rb(b,.2,4.1,.2,M.steel,2.75,2.1,-2.35,.03);rb(b,.5,.14,.5,M.dark,2.75,.21,-2.35,.03);
{const a=group(b,2.75,4.05,-2.35);a.rotation.y=atan2(-2.75,2.35);rb(a,.16,.16,3.62,M.steel,0,0,1.81,.03);}
rb(b,.42,.62,.42,M.dark,0,3.93,0,.06);cy(b,.17,.3,M.deep,0,3.5,0);cy(b,.19,.05,M.steel,0,3.42,0);
{const sh=new T.Shape();sh.moveTo(-.75,0);[[-.15,0],[-.15,.1],[-.28,.16],[.28,.16],[.15,.1],[.15,0],[.75,0],[.75,.09],[.64,.09],[.64,.21],[.75,.21],[.75,.3],[-.75,.3],[-.75,.21],[-.64,.21],[-.64,.09],[-.75,.09]].forEach(p=>sh.lineTo(...p));put(b,new T.ExtrudeGeometry(sh,{depth:3.3,bevelEnabled:false}),M.alu,-1.65,.715,0,0,PI/2,0)}
bake(b);
const GL=`uniform vec3 L;uniform vec3 eye;uniform vec4 sc;uniform float seed;varying vec2 q;varying vec3 vp;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+seed)*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float surf(vec2 p,vec3 v){vec3 l=L-vec3(p,0.);float fall=5./dot(l,l);l=normalize(l);vec3 h=normalize(l+v);vec2 k=h.xy/h.z;
 float st=n2(vec2(p.x*3.,p.y*150.))*.6+n2(vec2(p.x*9.,p.y*320.))*.4,die=smoothstep(.86,1.,sin(p.y*39.+1.));
 float ky=k.y+(st-.5)*.22;
 float I=.13+.2*l.z+.09*(st-.5)+2.7*fall*exp(-(k.x*k.x)/.11-(ky*ky)/.16);
 I+=die*(.5*fall*exp(-(k.x*k.x)/.02)-.05);
 vec2 d=p-sc.xy;float c=cos(sc.z),s=sin(sc.z);vec2 g=vec2(c*d.x+s*d.y,c*d.y-s*d.x);g.y+=.03*sin(g.x*8.+seed);
 float w=.017*smoothstep(sc.w,sc.w*.55,abs(g.x))*(.6+.6*n2(vec2(g.x*22.,3.)));float m=smoothstep(w,w*.35,abs(g.y))*step(abs(g.x),sc.w);
 float a=k.x*c+k.y*s;return mix(I,.1+1.45*fall*exp(-(a*a)/.022),m);}`;
const U={L:{value:V()},sc:{value:new T.Vector4()},seed:{value:1}},eyePart={value:V()},eyeCam={value:V(0,0,2.5)};
const VS='varying vec2 q;varying vec3 vp;uniform vec2 half_;void main(){q=(uv*2.-1.)*half_;vec4 w=modelMatrix*vec4(position,1.);vp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const half={value:new T.Vector2(1.65,.75)};
const face=new T.Mesh(new T.PlaneGeometry(3.3,1.5),new T.ShaderMaterial({uniforms:{...U,eye:eyePart,half_:half},vertexShader:VS,fragmentShader:GL+'void main(){float I=surf(q,normalize(eye-vec3(q,0.)));gl_FragColor=vec4(vec3(.93,.97,1.)*(1.-exp(-1.55*I)),1.);}'}));
face.rotation.x=-PI/2;face.position.y=top;s.root.add(face);
const mon=screen(s.root,3.3,1.5,880,-1.95,3.35,-2.2,.3,-.03);
rb(s.root,.14,2.6,.14,M.steel,-2,1.35,-2.36,.02);
const live=new T.Mesh(new T.PlaneGeometry(3.3,1.5),new T.ShaderMaterial({uniforms:{...U,eye:eyeCam,half_:half},vertexShader:VS,fragmentShader:GL+'void main(){float I=surf(q,normalize(eye-vec3(q,0.)));gl_FragColor=vec4(vec3(.9,.97,1.)*min(1.,I),1.);}'}));
live.position.z=.004;mon.group.add(live);mon.face.position.z=.012;mon.face.material.transparent=true;
// 燈具與軌道
const lamp=group(s.root),head=group(lamp);cy(head,.3,.24,M.dark,0,0,-.13,PI/2);cy(head,.33,.06,M.steel,0,0,0,PI/2);cy(head,.1,.2,M.mid,0,0,-.32,PI/2);bake(head);
const bulb=put(lamp,new T.CircleGeometry(.27,36),glow('#fffbe9'),0,0,.035);
const cone=put(lamp,new T.CylinderGeometry(.26,.95,R-.15,36,1,true),new T.MeshBasicMaterial({color:'#fff2c4',transparent:true,opacity:.085,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}),0,0,(R-.1)/2,-PI/2);
const orbit=put(s.root,new T.TorusGeometry(1,.008,6,90),glow('#75eaff',.6),0,0,0,PI/2),arc=put(s.root,new T.TorusGeometry(R,.013,6,48,PI/2),glow('#75eaff',.45),0,top,0);
const spot=new T.SpotLight('#fff2d0',26,7,.5,.6,1.6);s.root.add(spot,spot.target);spot.target.position.set(0,top,0);
let az=.35,el=1.3,goAz=.35,goEl=1.36,vis=0,why='',clock=0;
const L=()=>V(R*cos(el)*sin(az),R*sin(el),R*cos(el)*cos(az));
function shade(p,l0,v){ // 與著色器相同的反射模型，用來計算刮痕對比
 const l=l0.clone().sub(p),f=5/l.lengthSq();l.normalize();const h=l.clone().add(v).normalize(),kx=h.x/h.z,ky=h.y/h.z,c=U.sc.value,a=kx*cos(c.z)+ky*sin(c.z);
 return [min(1,.13+.2*l.z+2.7*f*exp(-kx*kx/.11-ky*ky/.16)),min(1,.1+1.45*f*exp(-a*a/.022)),f*.5*exp(-kx*kx/.02)]
}
function contrast(l){let bg=0,sg=0,dg=0;const c=U.sc.value;for(let k=-1;k<=1;k++){const q=V(c.x+cos(c.z)*k*c.w*.5,c.y+sin(c.z)*k*c.w*.5),r=shade(q,l,eyeCam.value.clone().sub(q).normalize());bg+=r[0]/3;sg+=r[1]/3;dg+=r[2]/3}return [clamp((sg-bg-.2*dg)/.6),bg]}
let bestAz=0,bestEl=.36;
function search(){let m=-1;for(let a=-1.15;a<=1.16;a+=.07)for(let e=.26;e<=.62;e+=.06){const v=contrast(V(R*cos(e)*sin(a),-R*cos(e)*cos(a),R*sin(e)))[0];if(v>m+.004){m=v;bestAz=a;bestEl=e}}}
function light(){
 const p=L();lamp.position.copy(p).y+=top;lamp.lookAt(s.root.localToWorld(V(0,top,0)));spot.position.copy(lamp.position);
 orbit.scale.setScalar(R*cos(el));orbit.position.y=top+R*sin(el);arc.rotation.y=az-PI/2;
 U.L.value.set(p.x,-p.z,p.y);
 const [v,bg]=contrast(U.L.value);vis=v;why=vis>.5?'刮痕浮現，模型框出位置|Scratch revealed and located':bg>.75?'反光蓋住表面，看不到刮痕|Glare hides the scratch':'反光移開中，刮痕還不明顯|Glare is moving away';drawMon()
}
function drawMon(){
 const {g,W,H}=mon,k=W/3.3,c=U.sc.value;g.clearRect(0,0,W,H);g.fillStyle='#04152ae0';g.fillRect(0,H-58,W,58);
 g.font='600 30px "PingFang TC","Microsoft JhengHei",sans-serif';g.fillStyle=vis>.5?'#7dffc9':'#ffd59a';g.fillText(t(why),22,H-19);
 if(vis>.5){const x=(c.x+1.65)*k,y=(.75-c.y)*k,w=(abs(cos(c.z))*c.w+.09)*k,h=(abs(sin(c.z))*c.w+.09)*k;g.strokeStyle='#5dffb8';g.lineWidth=5;g.strokeRect(x-w,y-h,2*w,2*h)}
 mon.flush()
}
s.reset=()=>{const a=pickOne([.62,.95,2.2,2.5]);U.sc.value.set(pickOne([-.4,-.15,.2,.45]),pickOne([-.16,.05,.18]),a,.42);U.seed.value=Math.random()*9;search();light()};
s.takeover=()=>{goAz=az;goEl=el};
// 演示：正上方打光（反光）→ 燈具壓低到側面 → 刮痕浮現 → 換下一塊
s.show=dt=>{clock+=dt;if(clock<4){goEl=1.38;goAz=bestAz*.4}else if(clock<13.5){goEl=bestEl;goAz=bestAz}else if(clock<15)goEl=1.38;else{clock=0;s.reset()}};
const ball=proxy(lamp,new T.SphereGeometry(.62,12,10));
s.handles.push({mesh:ball,spot:()=>lamp.position,move(){
 const r=localRay(s),c=V(0,top,0),oc=r.o.clone().sub(c),b=oc.dot(r.d),q=b*b-oc.lengthSq()+R*R;
 const p=oc.addScaledVector(r.d,q<=0?-b:-b-sqrt(q)).normalize();if(hypot(p.x,p.z)>.02)goAz=atan2(p.x,p.z);goEl=clamp(Math.asin(clamp(p.y,-1,1)),.2,1.42)}});
s.tags.push({at:()=>lamp.position.clone().add(V(0,.55,0)),text:'拖動燈具|Drag the lamp',show:()=>!s.touched});
s.tick=(dt,time,on)=>{const k=min(1,dt*(s.auto?1.9:12)),d=((goAz-az+PI)%TAU+TAU)%TAU-PI;if(abs(d)+abs(goEl-el)>.0008){az+=d*k;el=lerp(el,goEl,k);light()}const e=s.root.worldToLocal(camera.position.clone());eyePart.value.set(e.x,-e.z,e.y-top);spot.visible=on};
s.enter=()=>{if(s.auto){clock=0;az=goAz;el=goEl=1.38;light()}};s.now=()=>why;s.stay=14;
s.refresh=drawMon;
s.ui={title:'打光讓刮痕現形|Lighting that reveals a scratch',text:'鋁材會反光。燈在正上方時，相機只看到一片白；燈光壓低到側面，平整的表面把光反射到鏡頭外，只剩刮痕發亮。實驗室研究的是，表面有反光和擠型紋路時，怎麼讓模型照樣找到瑕疵。|Aluminum glares. Lit from above, the camera sees only white. With low side light the flat surface reflects away from the lens and only the scratch stays bright. Our research looks at finding defects even when glare and extrusion lines get in the way.',
 build(ui){ui.range('燈的方向|Lamp direction',0,360,()=>((az*180/PI)%360+360)%360,v=>goAz=v*PI/180,'°');ui.range('燈的高度|Lamp height',12,81,()=>el*180/PI,v=>goEl=v*PI/180,'°');ui.meter('刮痕可見度|Scratch visibility',()=>vis,()=>Math.round(vis*100)+'%')}};
s.reset()
}

/* ---------- 第 2 站：用電曲線找出較重的零件 ---------- */
{
const s=stations[1],B=V(0,0,-1.25),SH=1.02,L1=1.85,L2=1.72;s.pose={t:[-.25,1.95,-.2],az:.44,el:.4,w:7.8,h:6};s.park=[-1.9,2.75];
const at=(deg,r=2.35)=>[B.x+r*sin(deg*PI/180),B.z+r*cos(deg*PI/180)];
const slots=[at(-66),at(-36),at(-6),at(48)].map(([x,z])=>({x,z})),low=1.42,high=2.45;
const b=group(s.root);
lathe(b,[[0,.14],[.82,.14],[.86,.2],[.86,.28],[.78,.34],[0,.34]],M.dark,B.x,0,B.z);lathe(b,[[.62,.34],[.6,.46],[.52,.54],[0,.54]],M.orange,B.x,0,B.z);
for(let k=0;k<8;k++)cy(b,.045,.05,M.steel,B.x+.72*cos(k*PI/4),.35,B.z+.72*sin(k*PI/4),0,0,.045,6);
slots.slice(0,3).forEach(({x,z})=>{cy(b,.5,.16,M.dark,x,.22,z);cy(b,.44,.05,M.mid,x,.32,z)});
{const {x,z}=slots[3],g=group(b,x,.14,z);rb(g,1.24,.1,1.24,M.red,0,.05,0,.03);for(const [w,d,X,Z] of [[1.24,.07,0,.585],[1.24,.07,0,-.585],[.07,1.24,.585,0],[.07,1.24,-.585,0]])rb(g,w,.3,d,M.red,X,.2,Z,.02);rb(g,1,.02,1,M.deep,0,.11,0,.005)}
bake(b);
const rings=slots.map(({x,z},i)=>put(s.root,new T.RingGeometry(i>2?.42:.45,i>2?.46:.49,48),glow(i>2?'#ff8a70':'#ffad62',.9),x,i>2?.27:.352,z,-PI/2));
// 手臂
const waist=group(s.root,B.x,.54,B.z);cy(waist,.44,.16,M.dark,0,.06,0);for(const k of [-1,1])rb(waist,.16,.66,.62,M.orange,k*.36,.4,0,.08);bake(waist);
function link(len,r1,r2){const g=group(s.root);lathe(g,[[0,-.02],[r1,0],[r1*1.02,.3],[r2,len*.62],[r2*1.05,len],[0,len+.02]],M.orange);rb(g,r1*2.1,len*.52,.13,M.dark,0,len*.5,0,.04);rb(g,.07,len*.4,r1*1.7,M.white,0,len*.52,0,.03);for(const y of [0,len]){const q=y?r2*1.45:r1*1.35;cy(g,q,q*2.1,M.orange,0,y,0,0,PI/2);cy(g,q*.78,q*2.4,M.dark,0,y,0,0,PI/2);cy(g,q*.5,q*2.55,M.steel,0,y,0,0,PI/2)}return bake(g)}
const arm1=link(L1,.24,.19),arm2=link(L2,.2,.14);
const wrist=group(s.root),hand=group(wrist);cy(hand,.15,.34,M.orange,0,-.16,0);cy(hand,.17,.06,M.steel,0,-.35,0);rb(hand,.92,.14,.28,M.dark,0,-.44,0,.04);bake(hand);
const claws=[-1,1].map(k=>{const g=group(wrist);rb(g,.08,.44,.2,M.steel,0,-.7,0,.02);rb(g,.05,.16,.22,M.rubber,-k*.05,-.84,0,.015);return bake(g)});
const beam=put(s.root,new T.CylinderGeometry(.012,.012,1,8),glow('#ffd9a8',.55)),aim=put(s.root,new T.RingGeometry(.2,.235,40),glow('#fff',.85),0,0,0,-PI/2);
const parts=[0,1,2].map(i=>{const g=group(s.root);lathe(g,[[0,0],[.29,0],[.32,.03],[.32,.13],[.27,.16],[.27,.25],[.3,.28],[.3,.4],[.27,.43],[0,.43]],M.alu);cy(g,.12,.02,M.deep,0,.435,0);bake(g);return {g,i,slot:i,watt:null}});
const scr=screen(s.root,3.5,1.55,880,-1.5,3.5,-2.75,.44,-.02);rb(s.root,.14,2.7,.14,M.steel,-1.56,1.4,-2.9,.02);
let x=0,y=high,z=1,tx=0,tz=1,grip=0,held=null,jobs=[],heavy=0,watt=118,trace=[],tick=0,vx=0,vy=0,hold=0,sum=0,off=null;
const inSlot=k=>parts.find(p=>p!==held&&p.slot===k),under=()=>{let k=-1,d=.55;slots.forEach((q,i)=>{const h=hypot(q.x-x,q.z-z);if(h<d){d=h;k=i}});return k};
const seat=k=>k===3?.26:.345;
function solve(){
 const dx=x-B.x,dz=z-B.z,yaw=atan2(dx,dz),r=hypot(dx,dz),dy=y-SH,d=min(hypot(r,dy),L1+L2-.01),a=atan2(dy,r)+acos(clamp((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1)),h=V(sin(yaw),0,cos(yaw)),n=V(cos(yaw),0,-sin(yaw)),Y=V(0,1,0);
 const S0=V(B.x,SH,B.z),d1=h.clone().multiplyScalar(cos(a)).addScaledVector(Y,sin(a)),el=S0.clone().addScaledVector(d1,L1),d2=V(x,y,z).sub(el).normalize(),m=new T.Matrix4();
 waist.rotation.y=yaw;arm1.position.copy(S0);arm1.quaternion.setFromRotationMatrix(m.makeBasis(n,d1,n.clone().cross(d1)));arm2.position.copy(el);arm2.quaternion.setFromRotationMatrix(m.makeBasis(n,d2,n.clone().cross(d2)));
 wrist.position.set(x,y,z);wrist.rotation.y=yaw;claws.forEach((c,i)=>c.position.x=(i*2-1)*lerp(.44,.35,grip));
 const k=under(),fl=k<0?.16:held?seat(k)+.02:inSlot(k)?seat(k)+.45:seat(k)+.02,tip=held?y-.99:y-.92;aim.position.set(x,fl+.012,z);beam.position.set(x,(fl+tip)/2,z);beam.scale.y=max(.01,tip-fl);beam.visible=tip-fl>.08;
 aim.material.color.set(k>=0?'#7dffc9':'#ffffff');
 if(held){held.g.position.set(x,y-.99,z)}
}
function act(k=under()){
 if(jobs.length)return;
 if(k<0)return say(s,held?'把零件移到底座或退料盤上方再放。|Move above a stand or the reject tray first.':'把夾爪移到零件正上方。|Move the gripper above a part.');
 const q=slots[k];if(!held&&!inSlot(k))return say(s,'這裡沒有零件。|Nothing here to pick up.');if(held&&inSlot(k))return say(s,'這個位置已經有零件了。|That spot is taken.');
 const go=(X,Y,Z,g)=>jobs.push({X,Y,Z,g});go(q.x,high,q.z,held?1:0);go(q.x,low+(k===3?-.085:0),q.z,held?1:0);
 if(held)jobs.push({run(){const p=held;p.slot=k;p.g.position.set(q.x,seat(k),q.z);held=null;if(p.fromTray&&k<3){p.fromTray=false;heavy=(heavy+1+Math.floor(Math.random()*2))%3;parts.forEach(q=>q.watt=null)}}},{X:q.x,Y:low,Z:q.z,g:0});else go(q.x,low+(k===3?-.085:0),q.z,1),jobs.push({run(){held=inSlot(k);hold=sum=0}});
 go(q.x,high,q.z,held?0:1)
}
// 演示：依序抬起三塊零件比較用電，較重的放進退料盤，再換下一輪
let turn=0,wait=.6;
s.show=dt=>{
 if(jobs.length||(wait-=dt)>0)return;
 if(held){let k=held.i===heavy&&!held.fromTray?3:held.i;if(inSlot(k))k=[0,1,2,3].find(q=>!inSlot(q));act(k);wait=.35;return}
 const p=turn<3?parts[turn]:inSlot(3);turn=(turn+1)%4;if(!p||(p.slot===3&&turn))return;p.fromTray=p.slot===3;act(p.slot);wait=p.fromTray?.2:2.4
};
s.now=()=>{if(!held)return jobs.length?'手臂移動，用電短暫上升|Arm moving, power rises briefly':'待機，用電最低|Idle, lowest power';const n='ABC'[held.i];if(!held.watt)return '抬起零件 '+n+'，用電上升|Lifting part '+n+', power climbs';const w=Math.round(held.watt)+' W';return held.i===heavy?'零件 '+n+'：'+w+'，負載偏重|Part '+n+': '+w+', heavier load':'零件 '+n+'：'+w+'，負載正常|Part '+n+': '+w+', normal load'};s.stay=28;
function sense(dt,sp,up){ // 簡化的用電模型：待機 + 移動 + 抬升 + 力臂負載
 const m=held?(held.i===heavy?2.5:.8):0,r=hypot(x-B.x,z-B.z),w=112+34*sp+42*max(0,up)*(1+m)+6*r*(1+2.7*m)+(Math.random()-.5)*7;watt+=(w-watt)*min(1,dt*9);
 if(held&&y>high-.05&&sp<.08){hold+=dt;if(hold>.8){sum+=watt*dt;held.watt=sum/(hold-.8)}}else if(held&&sp>=.08){hold=0;sum=0}
}
function draw(){
 const {g,W,H}=scr,F='"PingFang TC","Microsoft JhengHei",sans-serif',Y=v=>H-26-(v-90)/330*(H-96);g.fillStyle='#061a2e';g.fillRect(0,0,W,H);
 g.strokeStyle='#8ac8ff22';g.lineWidth=2;for(let v=100;v<=400;v+=100){g.beginPath();g.moveTo(0,Y(v));g.lineTo(W,Y(v));g.stroke()}
 g.font='600 30px '+F;g.fillStyle='#cfe9ff';g.fillText(t('手臂用電|Arm power'),22,44);g.textAlign='right';g.font='700 44px '+F;g.fillStyle='#ffc583';g.fillText(Math.round(watt)+' W',W-22,50);g.textAlign='left';
 parts.forEach((p,i)=>{if(!p.watt)return;g.setLineDash([10,9]);g.strokeStyle='#ffffff88';g.lineWidth=2;g.beginPath();g.moveTo(0,Y(p.watt));g.lineTo(W-150-i*44,Y(p.watt));g.stroke();g.setLineDash([]);g.fillStyle='#fff';g.font='700 28px '+F;g.fillText('ABC'[i],W-140-i*44,Y(p.watt)+10)});
 g.strokeStyle='#ff9d42';g.lineWidth=5;g.lineJoin='round';g.beginPath();trace.forEach((v,i)=>g.lineTo(i*(W-6)/179,Y(v)));g.stroke();scr.flush()
}
s.reset=()=>{heavy=Math.floor(Math.random()*3);held=null;jobs=[];grip=0;parts.forEach((p,i)=>{p.slot=i;p.watt=null;p.g.position.set(slots[i].x,seat(i),slots[i].z)});trace=Array(180).fill(118);x=tx=0;z=tz=.9;y=high;solve();draw()};
const grab=proxy(wrist,new T.SphereGeometry(.72,12,10),0,-.45,0),h={mesh:grab,spot:()=>V(x,y-.5,z),
 down(){const p=onPlane(localRay(s),y-.5);off=p?[x-p.x,z-p.z]:[0,0]},
 move(){if(jobs.length)return;const p=onPlane(localRay(s),y-.5);if(!p)return;let X=p.x+off[0]-B.x,Z=p.z+off[1]-B.z,r=hypot(X,Z)||1,k=clamp(r,1.25,2.95)/r;if(Z<-.5)Z=-.5;tx=clamp(B.x+X*k,-2.9,2.9);tz=clamp(B.z+Z*k,-1.7,2.4)},tap(){act()}};
s.handles.push(h);
slots.forEach((q,k)=>s.handles.push({mesh:proxy(s.root,new T.CylinderGeometry(.56,.56,.75,12),q.x,.5,q.z),tap(){tx=q.x;tz=q.z;act(k)}}));
['A','B','C'].forEach((c,i)=>s.tags.push({at:()=>parts[i].g.position.clone().add(V(0,held===parts[i]?.05:.62,held===parts[i]?.55:0)),text:()=>parts[i].watt?c+' '+Math.round(parts[i].watt)+' W':c,cls:()=>parts[i].watt&&i===heavy?'alert':parts[i].watt?'plain':'letter',show:()=>true}));
s.tags.push({at:()=>V(slots[3].x,.25,slots[3].z+.75),text:'退料盤|Reject tray',cls:'plain below',show:()=>true},{at:()=>V(x,y+.4,z),text:'抓住夾爪拖動|Drag the gripper',show:()=>!s.touched});
let idle=0;
s.tick=(dt,time,on)=>{
 const ox=x,oy=y,oz=z;
 if(jobs.length){const j=jobs[0];if(j.run){j.run();jobs.shift()}else{const D=hypot(j.X-x,j.Y-y,j.Z-z),v=min(1,dt*2.7/max(D,.0001));x=lerp(x,j.X,v);y=lerp(y,j.Y,v);z=lerp(z,j.Z,v);tx=x;tz=z;grip=lerp(grip,j.g,min(1,dt*12));if(D<.004&&abs(grip-j.g)<.06)jobs.shift()}}
 else{const k=min(1,dt*(on?9:2.4));x=lerp(x,tx,k);z=lerp(z,tz,k);y=lerp(y,high,min(1,dt*5))}
 solve();const sp=hypot(x-ox,z-oz)/max(dt,.001),up=(y-oy)/max(dt,.001);sense(dt,min(sp,4),up);
 tick+=dt;if(tick>.05){tick=0;trace.push(watt);trace.shift();if(on||(idle=!idle))draw()}
};
s.refresh=draw;
s.ui={title:'從用電看出負載變化|Reading load from power',text:'三塊零件外觀一樣，其中一塊比較重。手臂抬起它時，用電明顯比較高，不必秤重也分得出來。同樣的想法也用在錫膏印刷機：看用電曲線，就知道機台正在做什麼。|All three parts look alike, but one is heavier. The arm draws clearly more power when lifting it, so no scale is needed. We apply the same idea to solder paste printers, where the power curve shows what the machine is doing.',
 build(ui){const r=ui.row();['A','B','C'].forEach((c,i)=>r.button(c,()=>{if(held)return say(s,'先放下手上的零件。|Put down the current part first.');act(parts[i].slot)}));r.button('退料盤|Tray',()=>{if(held||inSlot(3))act(3);else{tx=slots[3].x;tz=slots[3].z}});
 ui.button(()=>jobs.length?'動作中|Working':held?'放下|Put down':'夾取|Pick up',()=>{const q=slots.findIndex(q=>hypot(q.x-tx,q.z-tz)<.3);act(q<0?under():q)})}};
s.reset()
}

/* ---------- 第 3 站：用振動訊號找壞軸承 ---------- */
{
const s=stations[2],AX=1.42,bx=[-.75,.55,1.85];s.pose={t:[0,1.98,-.3],az:.1,el:.35,w:7.6,h:5.9};s.park=[2.5,2.2];
const b=group(s.root);rb(b,5.7,.42,1.9,M.white,0,.36,-.1,.08);rb(b,5.5,.1,1.7,M.dark,0,.61,-.1,.03);
cy(b,.56,1.25,M.mid,-2,AX,-.1,0,PI/2);for(let k=0;k<14;k++){const a=k*TAU/14;rb(b,1.05,.05,.09,M.dark,-2,AX+.57*sin(a),-.1+.57*cos(a),.01).rotation.x=-a}cy(b,.5,.12,M.dark,-1.33,AX,-.1,0,PI/2);cy(b,.42,.2,M.dark,-2.7,AX,-.1,0,PI/2);rb(b,1,.5,.8,M.dark,-2,.86,-.1,.05);rb(b,.5,.26,.34,M.dark,-2,2.03,-.1,.04);
rb(b,4.2,.12,.16,M.steel,.45,.78,.55,.03);bake(b);
const shaft=group(s.root,0,AX,-.1);cy(shaft,.1,4,M.steel,.7,0,0,0,PI/2);cy(shaft,.24,.34,M.dark,-1.1,0,0,0,PI/2);cy(shaft,.62,.2,M.alu,-.1,0,0,0,PI/2);for(let k=0;k<6;k++)cy(shaft,.11,.22,M.deep,-.1,.4*sin(k*PI/3),.4*cos(k*PI/3),0,PI/2,.11,20);cy(shaft,.5,.16,M.brass,1.2,0,0,0,PI/2);for(let k=0;k<5;k++)cy(shaft,.1,.18,M.deep,1.2,.31*sin(k*TAU/5),.31*cos(k*TAU/5),0,PI/2,.1,20);rb(shaft,.12,.12,.06,M.orange,2.55,0,.1,.01);bake(shaft);
const blocks=bx.map((x,i)=>{const g=group(s.root,x,0,-.1),m=std('#5b7ea3',.45,.25);rb(g,.46,.3,1.05,m,0,.8,0,.05);rb(g,.4,.6,.66,m,0,1.12,0,.06);cy(g,.4,.42,m,0,AX,0,0,PI/2);cy(g,.27,.46,M.steel,0,AX,0,0,PI/2);cy(g,.15,.48,M.deep,0,AX,0,0,PI/2);bake(g);g.userData.m=g.children.map(c=>c.material).find(q=>q===m);return g});
const probe=group(s.root,-1.35,.84,.62);cy(probe,.17,.14,M.dark,0,.07,0);cy(probe,.2,.3,M.steel,0,.29,0,0,0,.17);cy(probe,.08,.12,M.brass,0,.5,0);bake(probe);const led=put(probe,new T.TorusGeometry(.19,.025,8,32),glow('#7dffc9'),0,.17,0,PI/2);
const wire=put(s.root,new T.BufferGeometry(),M.rubber),scr=screen(s.root,4.5,1.95,1024,.35,3.45,-2.3,-.02,-.03);for(const x of [-1.2,1.9])rb(s.root,.12,2.3,.12,M.steel,x,1.3,-2.44,.02);
const waves=[0,1,2].map(()=>put(s.root,new T.TorusGeometry(1,.012,6,60),glow('#ff9d6b',.6),0,AX,-.1,0,PI/2));
let px=-1.35,want=-1.35,rpm=1200,bad=0,clock=0,crest=3,peak=0,acc=0,sound=null,spin=0;
const near=()=>exp(-abs(px-bx[bad])/.42),N=1024,win=.5,env=new Float32Array(N),re=new Float32Array(N),im=new Float32Array(N),wav=new Float32Array(1400);
function sample(tt,a){const fr=rpm/60,fb=3.57*fr,u=tt%(1/fb);return .13*sin(TAU*fr*tt)+.05*sin(TAU*fr*2*tt+1)+a*exp(-u*400)*sin(TAU*1150*u)*(1+.15*sin(TAU*fr*tt))+(Math.random()-.5)*.09}
function fft(){for(let i=1,j=0;i<N;i++){let k=N>>1;for(;j&k;k>>=1)j^=k;j^=k;if(i<j){let q=re[i];re[i]=re[j];re[j]=q}}im.fill(0);for(let len=2;len<=N;len<<=1){const a=-TAU/len;for(let i=0;i<N;i+=len)for(let k=0;k<len/2;k++){const c=cos(a*k),q=sin(a*k),o=i+k,p=o+len/2,x=re[p]*c-im[p]*q,y=re[p]*q+im[p]*c;re[p]=re[o]-x;im[p]=im[o]-y;re[o]+=x;im[o]+=y}}}
function analyse(){
 const a=near(),W=wav.length;let sq=0,pk=0;for(let i=0;i<W;i++){const v=wav[i]=sample(clock+i/W*.14,a);sq+=v*v;pk=max(pk,abs(v))}crest+=(pk/sqrt(sq/W)-crest)*.25;
 let mean=0;for(let i=0;i<N;i++){let e=0;for(let k=0;k<8;k++)e+=abs(sample(clock+(i+k/8)*win/N,a));env[i]=e/8;mean+=e/8/N}for(let i=0;i<N;i++)re[i]=(env[i]-mean)*(.5-.5*cos(TAU*i/N));fft();
 const {g,H}=scr,Q=scr.W,F='"PingFang TC","Microsoft JhengHei",sans-serif',hot=a>.45;g.fillStyle='#061a2e';g.fillRect(0,0,Q,H);
 g.fillStyle='#cfe9ff';g.font='600 28px '+F;g.fillText(t('振動波形|Vibration'),22,40);g.strokeStyle='#8ac8ff22';g.lineWidth=2;g.beginPath();g.moveTo(0,135);g.lineTo(Q,135);g.moveTo(0,H*.55);g.lineTo(Q,H*.55);g.stroke();
 g.strokeStyle=hot?'#ffb35c':'#ffe27c';g.lineWidth=3;g.beginPath();for(let i=0;i<W;i++)g.lineTo(i/W*Q,135-clamp(wav[i],-1,1)*88);g.stroke();
 g.fillText(t('包絡頻譜|Envelope spectrum'),22,H*.55+36);const base=H-34,bars=100;let bm=0,bi=0;for(let i=1;i<bars;i++){const m=hypot(re[i],im[i])/N*13;if(i>8&&m>bm){bm=m;bi=i}const h=min(1,m)*(H*.45-86);g.fillStyle=hot&&abs(i-round3(3.57*rpm/60*win))<2?'#ff8f4d':'#ffe27c';g.fillRect(24+i*(Q-48)/bars,base-h,(Q-48)/bars-2.5,h)}
 g.fillStyle='#9fc3e2';g.font='600 22px '+F;for(let f=0;f<=200;f+=50)g.fillText(f+(f===200?'':' Hz'),24+f*win*(Q-48)/bars-(f===200?38:0),H-9);
 peak=bm>.2?bi/win:0;if(peak){const X=24+bi*(Q-48)/bars;g.font='700 28px '+F;g.fillStyle='#ffc08a';g.fillText(Math.round(peak)+' Hz',min(Q-120,X+16),base-min(1,bm)*(H*.45-86)+24)}scr.flush();
 led.material.color.set(crest>3.6?'#ff7a45':crest>3?'#ffd35c':'#7dffc9')
}
const round3=Math.round;
function cable(){wire.geometry.dispose();wire.geometry=new T.TubeGeometry(new T.CubicBezierCurve3(V(px,1.37,.62),V(px-.1,2.1,.95),V(-2.2,1.2,1.5),V(-2.9,.2,1.3)),26,.028,7)}
function hear(){ // 以迴圈音效播放同一組訊號：底噪一軌、軸承敲擊一軌
 if(sound){sound.ctx.close();sound=null;return}
 try{const ctx=new (window.AudioContext||window.webkitAudioContext)(),sr=ctx.sampleRate,mk=f=>{const q=ctx.createBuffer(1,sr,sr),d=q.getChannelData(0);for(let i=0;i<sr;i++)d[i]=f(i/sr);const n=ctx.createBufferSource(),v=ctx.createGain();n.buffer=q;n.loop=true;n.connect(v).connect(ctx.destination);n.start();return {n,v}};
 sound={ctx,hum:mk(u=>.5*sin(TAU*40*u)+.25*sin(TAU*80*u)+.12*(Math.random()-.5)),hit:mk(u=>{const k=u%(1/71);return exp(-k*260)*sin(TAU*1150*k)})};sound.hum.v.gain.value=.09;sound.hit.v.gain.value=0}catch(e){sound=null}
}
s.leave=()=>{if(sound)hear()};
s.reset=()=>{bad=(bad+1+Math.floor(Math.random()*2))%3;crest=3;cable();analyse()};
// 演示：感測器依序停在三顆軸承旁；遇到損壞的那顆時改變轉速，讓頻譜峰值跟著移動
let stop=0,rest=0;const byBearing=()=>bx.findIndex(q=>abs(px-q)<.2);
s.show=dt=>{want=bx[stop];if(abs(px-want)>.05)return;rest+=dt;if(stop===bad)rpm=lerp(rpm,rest<2.5?1200:rest<5?1700:rest<7.5?800:1200,min(1,dt*2.6));if(rest>(stop===bad?9:2.6)){rest=0;rpm=1200;stop++;if(stop>2){stop=0;s.reset()}}};
s.now=()=>{const i=byBearing();if(i<0)return '感測器沿著底座移動|Sensor moving along the base';return i===bad?'軸承 '+(i+1)+'：規律的尖峰，頻譜峰值 '+Math.round(peak)+' Hz|Bearing '+(i+1)+': regular spikes, spectral peak at '+Math.round(peak)+' Hz':'軸承 '+(i+1)+'：訊號平穩|Bearing '+(i+1)+': steady signal'};s.stay=24;
s.handles.push({mesh:proxy(probe,new T.SphereGeometry(.55,12,10),0,.3,0),spot:()=>probe.position.clone().add(V(0,.3,0)),move(){const p=localRay(s),k=(.62-p.o.z)/p.d.z;want=clamp(p.o.x+p.d.x*k,-1.4,2.35)}});
blocks.forEach((q,i)=>s.handles.push({mesh:proxy(q,new T.BoxGeometry(.75,1.5,1.1),0,1.3,-.1),tap(){want=bx[i]}}));
bx.forEach((x,i)=>s.tags.push({at:()=>V(x,2.05,-.1),text:'軸承 '+(i+1)+'|Bearing '+(i+1),cls:()=>i===bad&&near()>.45?'alert':'plain',show:()=>true}));
s.tags.push({at:()=>V(px,.72,.95),text:'拖動感測器|Drag the sensor',cls:'below',show:()=>!s.touched});
s.tick=(dt,time,on)=>{
 const o=px;px=s.auto?px+clamp(want-px,-dt*1.3,dt*1.3):lerp(px,want,min(1,dt*10));spin+=dt*rpm/60*(calm?.15:1.1);shaft.rotation.x=spin;clock+=dt*.05;const a=near();
 probe.position.set(px,.84+(calm?0:a*.018*sin(time*90)),.62);if(abs(px-o)>.0005)cable();blocks.forEach((q,i)=>q.userData.m.emissive.setRGB(i===bad?.62*a:0,i===bad?.12*a:0,0));
 acc+=dt;if(acc>(on?.07:.3)){acc=0;analyse()}
 waves.forEach((w,i)=>{w.visible=near()>.45&&!calm;if(w.visible){const k=(time*.8+i/3)%1;w.position.x=bx[bad];w.scale.setScalar(.45+k*.9);w.material.opacity=.8*(1-k)}});
 if(sound){const q=rpm/1200,now=sound.ctx.currentTime;sound.hum.n.playbackRate.setTargetAtTime(q,now,.05);sound.hit.n.playbackRate.setTargetAtTime(q,now,.05);sound.hit.v.gain.setTargetAtTime(.55*a,now,.04)}
};
s.refresh=analyse;
s.ui={title:'用振動找出軸承異常|Locating a bearing fault by vibration',text:'軸承缺損每被滾過一次就敲擊一次，波形會出現規律的尖峰，包絡頻譜也冒出一根峰值。轉速改變，峰值跟著移動，這就是分辨故障與背景雜訊的線索。|Each time a rolling element passes the damage it strikes once, giving regular spikes and a clear peak in the envelope spectrum. The peak moves with speed, which is how a fault can be told apart from background noise.',
 build(ui){ui.range('感測器位置|Sensor position',-1.4,2.35,()=>want,v=>want=v,'',.05,()=>{const i=bx.findIndex(q=>abs(px-q)<.34);return i<0?'':t('軸承 '+(i+1)+'|Bearing '+(i+1))});ui.range('馬達轉速|Motor speed',600,1800,()=>rpm,v=>rpm=v,' rpm',50);
 ui.meter('衝擊指數（峰值÷有效值）|Crest factor (peak ÷ RMS)',()=>clamp((crest-1.8)/4.2),()=>crest.toFixed(1));ui.button(()=>sound?'關閉聲音|Sound off':'聽聽振動的聲音|Listen to the vibration',hear,'link plainly')}};
s.reset()
}

/* ---------- 第 4 站：網路斷了，模型該放哪裡 ---------- */
{
const s=stations[3],by=.98,bz=1,camX=-.95,pushX=1,cloudAt=V(1.55,3.62,-2.05),edgeAt=V(-2.25,1.72,-.8);s.pose={t:[-.1,2.05,0],az:.06,el:.36,w:8,h:6.2};s.park=[-2.6,2.75];
const b=group(s.root);rb(b,6.5,.24,1.05,M.white,0,by-.2,bz,.06);rb(b,6.5,.1,.06,M.steel,0,by-.02,bz+.5,.02);rb(b,6.5,.1,.06,M.steel,0,by-.02,bz-.5,.02);for(const x of [-2.8,-1,1,2.8])for(const z of [.62,1.38])rb(b,.12,.65,.12,M.dark,x,.45,z,.02);
rb(b,.16,1.75,.16,M.white,camX,1.6,bz-.68,.03);rb(b,.16,.16,.9,M.white,camX,2.42,bz-.3,.03);rb(b,.4,.34,.4,M.dark,camX,2.24,bz,.05);cy(b,.12,.16,M.deep,camX,2.02,bz);
rb(b,.5,.42,.5,M.mid,pushX,by+.1,bz-.88,.05);{const g=group(b,pushX,.14,bz+1.28);rb(g,1.1,.06,.9,M.red,0,.03,0,.02);for(const [w,d,X,Z] of [[1.1,.06,0,.42],[1.1,.06,0,-.42],[.06,.9,.52,0],[.06,.9,-.52,0]])rb(g,w,.42,d,M.red,X,.22,Z,.02)}
rb(b,1.5,.9,1,M.white,edgeAt.x,.59,edgeAt.z,.07);rb(b,1.2,.46,.8,M.dark,edgeAt.x,1.27,edgeAt.z,.05);for(let k=0;k<7;k++)rb(b,1.1,.035,.05,M.mid,edgeAt.x,1.5,edgeAt.z-.3+k*.1,.01);
for(const [x,y,z,r] of [[0,0,0,.62],[.62,-.1,.05,.46],[-.64,-.12,.03,.48],[.28,.24,-.1,.46],[-.28,.2,-.12,.42],[1.02,-.24,0,.3],[-1.04,-.26,0,.3]])put(b,new T.SphereGeometry(r,28,20),M.white,cloudAt.x+x,cloudAt.y-.72+y,cloudAt.z-.25+z);rb(b,2.3,.2,.95,M.white,cloudAt.x,cloudAt.y-1.16,cloudAt.z-.22,.1);bake(b);
rb(s.root,.12,2.3,.12,M.steel,cloudAt.x,1.25,cloudAt.z-.25,.02);
const pad=(p,c)=>put(s.root,new T.RingGeometry(.3,.36,4),glow(c,.95),p.x,p.y-.2,p.z,-PI/2,0,PI/4),padC=pad(cloudAt,'#8ad8ff'),padE=pad(edgeAt,'#8af5bf');
const belt=group(s.root);const slats=[];for(let k=0;k<22;k++)slats.push(put(belt,new T.BoxGeometry(.24,.03,.9),k%2?M.deep:M.dark,0,by-.065,bz));
const pusher=group(s.root,pushX,by+.14,bz-.62);rb(pusher,.46,.26,.08,M.orange,0,0,.08,.02);cy(pusher,.05,.7,M.steel,0,0,-.28,PI/2);bake(pusher);
const cube=group(s.root);const core=put(cube,new T.RoundedBoxGeometry(.42,.42,.42,3,.05),new T.MeshStandardMaterial({color:'#2af0a4',emissive:'#12c884',emissiveIntensity:1.1,roughness:.3}));const cage=put(cube,new T.BoxGeometry(.56,.56,.56),new T.MeshBasicMaterial({color:'#b9ffe2',wireframe:true,transparent:true,opacity:.28}));
const lensAt=V(camX,2.45,bz-.2),curve=new T.QuadraticBezierCurve3(lensAt,V(.5,4.1,.2),cloudAt.clone().add(V(-.75,-.85,.35))),dots=[];for(let k=0;k<=30;k++){const p=curve.getPoint(k/30);dots.push(put(s.root,new T.SphereGeometry(.028,8,6),glow('#8ad8ff'),p.x,p.y,p.z))}
const plug=group(s.root);rb(plug,.3,.17,.17,M.brass,-.2,0,0,.04);const jack=group(s.root);rb(jack,.3,.2,.2,M.dark,.2,0,0,.04);const mid=curve.getPoint(.44),tan=curve.getTangent(.44);for(const g of [plug,jack]){g.position.copy(mid);g.quaternion.setFromUnitVectors(V(1,0,0),tan)}
const packets=[0,1,2,3,4,5].map(()=>{const m=put(s.root,new T.BoxGeometry(.12,.12,.12),glow('#fff'));m.visible=false;return {m,k:0,on:false}});
const chip=group(null);rb(chip,.52,.14,.52,M.chip,0,.07,0,.03);for(const x of [-.29,.29])for(let k=0;k<4;k++)rb(chip,.09,.04,.06,M.brass,x,.05,-.17+k*.115,.005);bake(chip);
const crack=new T.TubeGeometry(new T.CatmullRomCurve3([V(-.2,.145,-.18),V(-.05,.145,-.04),V(-.09,.145,.06),V(.12,.145,.12),V(.2,.145,.22)]),14,.025,5),mBad=glow('#ff5a36');
const items=Array.from({length:7},()=>{const g=chip.clone();const c=put(g,crack,mBad);s.root.add(g);return {g,c,x:9,bad:false,sent:false,known:false,out:0,lost:false}});
let net=true,where='cloud',speed=1,roll=0,push=0,caught=0,missed=0,drag=null,gap=0,pulled=0,count=0;
const cubeAt=cloudAt.clone(),home=()=>where==='cloud'?cloudAt:edgeAt;
function spawn(o,x){count++;o.x=x;o.bad=count%2===0&&x<camX-.4;o.c.visible=o.bad;o.sent=o.known=o.lost=false;o.out=0;o.g.position.set(x,by-.05,bz);o.g.rotation.set(0,0,0);o.g.visible=true}
let setup=0;const count0=()=>{caught=missed=0;setup++};
function cut(){net=!net;count0()}
function place(w){if(where!==w){where=w;count0()}}
// 演示：雲端判斷 → 斷線漏檢 → 模型移到邊緣 → 恢復連線
let show=0;s.show=dt=>{show=(show+dt)%31;const n=show<8||show>=25,w=show>=15&&show<28?'edge':'cloud';if(n!==net)cut();if(w!==where)place(w)};s.stay=31;
s.now=()=>where==='edge'?(net?'模型在產線旁，即時判斷|Model beside the line, instant results':'斷線了，模型就在旁邊，照樣攔下瑕疵|Offline, and the model on site still catches defects'):!net?'斷線，照片傳不出去，瑕疵品漏掉|Offline: photos cannot be sent and defects slip through':(pushX-camX)/speed<1?'產線太快，雲端的結果來不及|Line too fast, the cloud answers too late':'照片傳到雲端，等結果回來再推出瑕疵|Photos go to the cloud, then defects are pushed out';
s.reset=()=>{net=true;where='cloud';speed=1;caught=missed=0;count=1;items.forEach((o,i)=>spawn(o,-3-i*1.15+5));cubeAt.copy(cloudAt)};
s.enter=()=>{if(s.auto){show=0;net=true;where='cloud';count0()}};
s.handles.push({mesh:proxy(cube,new T.SphereGeometry(.6,12,10)),spot:()=>cubeAt,down(){drag=true},move(){
 // 沿著雲端到邊緣裝置的方向拖動，深度依畫面位置自動內插
 const a=toScreen(s,cloudAt),b=toScreen(s,edgeAt),X=(ndc.x+1)/2*W,Y=(1-ndc.y)/2*H,k=clamp(((X-a.x)*(b.x-a.x)+(Y-a.y)*(b.y-a.y))/((b.x-a.x)**2+(b.y-a.y)**2)),p=cloudAt.clone().lerp(edgeAt,k),r=localRay(s),n=s.root.worldToLocal(camera.position.clone()).sub(p).normalize(),d=p.clone().sub(r.o).dot(n)/r.d.dot(n);cubeAt.copy(r.o).addScaledVector(r.d,d)},
 up(){drag=null;const a=toScreen(s,cloudAt),b=toScreen(s,edgeAt),c=toScreen(s,cubeAt),de=hypot(c.x-b.x,c.y-b.y),dc=hypot(c.x-a.x,c.y-a.y);if(de<W*.13)place('edge');else if(dc<W*.13)place('cloud');else say(s,'把方塊放到邊緣裝置或雲端的發光框上。|Drop the cube on a glowing frame.')}},
 {mesh:proxy(s.root,new T.SphereGeometry(.5,12,10),mid.x,mid.y,mid.z),spot:()=>mid,tap:cut});
s.tags.push({at:()=>cloudAt.clone().add(V(.25,.5,0)),text:'雲端|Cloud',cls:'plain',show:()=>true},{at:()=>V(edgeAt.x,where==='edge'?2.35:1.78,edgeAt.z),text:'邊緣裝置|Edge device',cls:'plain',show:()=>true},
 {at:()=>mid.clone().add(V(0,.3,0)),text:()=>net?'連線中|Online':'已斷線|Offline',cls:()=>net?'plain':'alert',show:()=>true},{at:()=>cubeAt.clone().add(V(0,.42,0)),text:'拖動模型方塊|Drag the model',show:()=>!s.touched&&where==='cloud'},
 ...items.map(o=>({at:()=>o.g.position.clone().add(V(0,.35,0)),text:'漏檢|Missed',cls:'alert',show:()=>o.lost&&o.x<3.1})));
function send(o){const cloud=where==='cloud';o.sent=true;o.setup=setup;const lag=cloud?(net?.95:Infinity):.12;o.due=lag;const p=packets.find(q=>!q.on);if(p){p.on=true;p.k=0;p.cloud=cloud;p.ok=net||!cloud;p.o=o}}
s.tick=(dt,time,on)=>{
 const v=speed*dt;roll=(roll+v)%.6;slats.forEach((m,k)=>m.position.x=-3.3+(k*.3+roll)%6.6);
 let tail=min(...items.filter(o=>!o.out).map(o=>o.x),1);
 for(const o of items){
 if(o.out){o.out+=dt;const k=min(1,o.out/.55);o.g.position.set(pushX+.12*sin(o.seed||0),lerp(by-.05,.24,k*k)+.32*sin(PI*k),bz+1.28*k);o.g.rotation.x=k*TAU*.5;if(o.out>1.7){spawn(o,min(tail-1.15,-3.2));tail=o.x}continue}
 o.x+=v;o.g.position.x=o.x;o.g.visible=o.x>-3.25;
 if(!o.sent&&o.x>=camX){send(o)}if(o.sent&&!o.known){o.due-=dt;if(o.due<=0)o.known=true}
 if(o.bad&&!o.lost&&o.x>=pushX-.06&&o.x<pushX+.25&&o.known){o.out=.001;o.seed=o.x*99;push=1;if(o.setup===setup)caught++}
 else if(o.bad&&!o.lost&&o.x>=pushX+.25){o.lost=true;if(o.setup===setup)missed++}
 if(o.x>3.2){spawn(o,min(tail-1.15,-3.2));tail=o.x}
 }
 push=max(0,push-dt*3.2);pusher.position.z=bz-.62+.55*sin(PI*min(1,push));
 if(!drag)cubeAt.lerp(home(),min(1,dt*8));cube.position.copy(cubeAt);cube.rotation.y=calm?0:time*.9;core.scale.setScalar(1+.05*sin(time*5));
 gap=lerp(gap,net?0:.26,min(1,dt*9));plug.position.copy(mid).addScaledVector(tan,-gap);plug.position.y-=gap*.7;jack.position.copy(mid).addScaledVector(tan,gap*.6);
 dots.forEach((d,k)=>{d.material.color.set(net?'#8ad8ff':'#ff7a5c');const u=k/30;d.visible=net||abs(u-.44)>.07;d.scale.setScalar(net&&!calm?1+.9*max(0,sin(u*16-time*7)):.8)});
 padE.scale.setScalar(!net&&where==='cloud'?1+.16*sin(time*6):1);
 for(const p of packets){p.m.visible=p.on;if(!p.on)continue;p.k+=dt/(p.cloud?.95:.32);if(p.cloud){if(!p.ok&&p.k>.21){p.m.position.copy(curve.getPoint(.42));p.m.position.y-=(p.k-.21)*3;p.m.material.color.set('#ff7a5c');if(p.k>.8)p.on=false}else{p.m.material.color.set(p.k<.5?'#fff':p.o.bad?'#ff9a6b':'#8af5bf');p.m.position.copy(curve.getPoint(p.k<.5?p.k*2:2-p.k*2));if(p.k>=1)p.on=false}}else{p.m.material.color.set(p.o.bad?'#ff9a6b':'#8af5bf');p.m.position.copy(lensAt).lerp(edgeAt,p.k<.5?p.k*2:1);if(p.k>=.5)p.m.position.lerp(V(pushX,by+.35,bz-.8),p.k*2-1);if(p.k>=1)p.on=false}}
};
s.ui={title:'斷線也不停的產線檢測|Inspection that keeps running offline',text:'有裂痕的晶片會被推進紅盒。模型放在雲端時，每張照片都要傳上去等結果，網路一斷就漏檢。把模型移到產線旁的邊緣裝置，不必等網路來回，斷線也照常判斷。|Cracked chips are pushed into the red bin. With the model in the cloud, every photo travels there and back, and an outage lets defects through. Moving the model to an edge device beside the line removes the round trip and keeps inspection running offline.',
 build(ui){const r=ui.row();r.button(()=>net?'拔掉網路|Unplug network':'接回網路|Reconnect',cut);r.button(()=>where==='cloud'?'模型移到邊緣|Model to edge':'模型移到雲端|Model to cloud',()=>place(where==='cloud'?'edge':'cloud'));
 ui.range('產線速度|Line speed',.5,2.6,()=>speed,v=>speed=v,'',.1,()=>speed.toFixed(1)+' ×');ui.stat(()=>t('目前設定下：攔下 '+caught+' 個，漏掉 '+missed+' 個|With this setup: '+caught+' caught, '+missed+' missed'))}};
s.reset()
}

/* ---------- 小車 ---------- */
const rover=group(scene,.6,0,.65),body=group(rover),headR=group(rover,0,.62,0),wheels=[];
rb(body,.86,.3,1.02,M.white,0,.38,0,.1);rb(body,.7,.1,.86,M.dark,0,.22,0,.04);rb(body,.5,.03,.3,M.orange,0,.54,-.3,.01);bake(body);
for(const x of [-.46,.46])for(const z of [-.32,.32]){const w=group(rover,x,.2,z);cy(w,.2,.15,M.rubber,0,0,0,0,PI/2);cy(w,.1,.17,M.steel,0,0,0,0,PI/2,.1,6);bake(w);wheels.push(w)}
{const g=group(headR);cy(g,.09,.12,M.dark,0,-.02,0);rb(g,.74,.46,.5,M.white,0,.26,0,.13);rb(g,.62,.32,.06,M.deep,0,.26,.24,.1);cy(g,.014,.24,M.steel,.24,.58,-.08);bake(g)}
const eyes=[-.14,.14].map(x=>{const e=put(headR,new T.CapsuleGeometry(.045,.06,4,12),glow('#6ff3ff'),x,.27,.28);e.scale.z=.3;return e}),tipR=put(headR,new T.SphereGeometry(.05,14,10),glow('#ffad62'),.24,.71,-.08);
let route=[],heading=0,velocity=0,hop=0,look=null;const keys=new Set();
function plan(x,z){const p=rover.position,hits=(a,b)=>{for(let k=0;k<=24;k++){const X=lerp(a[0],b[0],k/24),Z=lerp(a[1],b[1],k/24);if(abs(X)>1.05&&abs(Z)>1.05)return true}return false};route=[];if(hits([p.x,p.z],[x,z]))route.push(abs(p.x)>1.05&&abs(p.z)>1.05?[0,0]:[clamp(p.x,-.6,.6)*(abs(p.x)<1.05),0]);route.push([x,z])}
function drive(dt,time){
 const p=rover.position;let gx=0,gz=0,goalSpeed=0;
 if(keys.size&&active<0){const f=(keys.has('ArrowUp')?1:0)-(keys.has('ArrowDown')?1:0),r=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0),a=cam.az;gx=-sin(a)*f+cos(a)*r;gz=-cos(a)*f-sin(a)*r;if(gx||gz){goalSpeed=5;route=[]}}
 else if(route.length){gx=route[0][0]-p.x;gz=route[0][1]-p.z;const d=hypot(gx,gz);if(d<.12){route.shift()}else goalSpeed=min(9,2+d*3)}
 velocity=lerp(velocity,goalSpeed,min(1,dt*9));
 if(goalSpeed){const h=atan2(gx,gz);let d=((h-heading+PI)%TAU+TAU)%TAU-PI;heading+=d*min(1,dt*13);const n=hypot(gx,gz)||1,st=min(velocity*dt,route.length?n:9);p.x=clamp(p.x+gx/n*st,-8.7,8.7);p.z=clamp(p.z+gz/n*st,-8.7,8.7)}
 else if(active>=0){const s=stations[active],c=s.root.localToWorld(V(0,0,0)),h=atan2(c.x-p.x,c.z-p.z);let d=((h-heading+PI)%TAU+TAU)%TAU-PI;heading+=d*min(1,dt*6)}
 p.y=(abs(p.x)>1.25&&abs(p.z)>1.25)?lerp(p.y,.14,min(1,dt*12)):lerp(p.y,0,min(1,dt*12));hop=max(0,hop-dt);const j=hop?abs(sin(hop*7))*.45:0;body.position.y=j;headR.position.y=.62+j+(calm?0:.012*sin(time*3));
 rover.rotation.y=heading;wheels.forEach(w=>{w.rotation.x+=velocity*dt*4.5;w.position.y=.2+j});
 let yaw=0,pitch=0;if(look){const q=rover.worldToLocal(look.clone()).sub(headR.position);yaw=clamp(atan2(q.x,q.z),-1.2,1.2);pitch=clamp(-atan2(q.y-.2,hypot(q.x,q.z)),-.7,.3)}headR.rotation.y=lerp(headR.rotation.y,yaw,min(1,dt*7));headR.rotation.x=lerp(headR.rotation.x,pitch,min(1,dt*7));
 const blink=!calm&&(time%4.1)<.12?.12:1;eyes.forEach(e=>e.scale.y=blink);tipR.scale.setScalar(1+.25*sin(time*5));
 if(active<0&&keys.size)site.forEach(([x,z],i)=>{if(abs(p.x-x)<3.2&&abs(p.z-z)<3.2)travel(i)})
}

/* ---------- 鏡頭 ---------- */
let W=1,H=1,active=-1,tour=-1,tourT=0,stay=0;
const cam={az:.72,el:.72,d:60,t:V(0,.2,0)},goal={az:.72,el:.66,d:40,t:V(0,.2,0)};let extra={az:0,el:0,zoom:1};
const fit=(w,h)=>{const k=Math.tan(15*PI/180);return max(h/2/k,w/2/(k*W/H))};
function aimCam(){
 if(active<0){goal.t.set(0,.55,0);goal.el=clamp(.66+extra.el,.28,1.2);goal.az=.72+extra.az;goal.d=fit(27.2,15.5)*extra.zoom}
 else{const s=stations[active],p=s.pose;goal.t.copy(s.root.localToWorld(V(...p.t)));goal.az=p.az+site[active][2]+clamp(extra.az,-1.1,1.1);goal.el=clamp(p.el+extra.el,.1,1.25);goal.d=fit(p.w,p.h)*extra.zoom}
}
function moveCam(dt){
 aimCam();const k=calm?1:1-exp(-dt*(dragging==='orbit'?14:3.6));let d=((goal.az-cam.az+PI)%TAU+TAU)%TAU-PI;if(active<0&&dragging==='orbit')d=goal.az-cam.az;
 cam.az+=d*k;cam.el=lerp(cam.el,goal.el,k);cam.d=lerp(cam.d,goal.d,k);cam.t.lerp(goal.t,k);
 camera.position.set(cam.t.x+cam.d*sin(cam.az)*cos(cam.el),cam.t.y+cam.d*sin(cam.el),cam.t.z+cam.d*cos(cam.az)*cos(cam.el));camera.lookAt(cam.t);
 scene.fog.near=cam.d*1.02;scene.fog.far=cam.d*2.2+10;
 const ext=active<0?13.5:5.2,c=sun.shadow.camera;if(c.right!==ext){c.left=c.bottom=-ext;c.right=c.top=ext;c.updateProjectionMatrix()}
 sun.target.position.copy(goal.t);sun.position.copy(goal.t).add(V(-9,17,9))
}
function toScreen(s,p){const v=s.root.localToWorld(p.clone()).project(camera);return {x:(v.x+1)/2*W,y:(1-v.y)/2*H}}

/* ---------- 標籤與提示圈 ---------- */
const markers=stations.map((s,i)=>{const b=document.createElement('button');b.className='marker';b.style.setProperty('--tone',tones[i]);b.onclick=()=>{tour=-1;travel(i)};pins.append(b);return b});
const labels=stations.flatMap(s=>s.tags.map(g=>{const el=document.createElement('span');el.style.setProperty('--tone',tones[s.i]);pins.append(el);return {s,g,el,txt:null,hint:/拖動/.test(typeof g.text==='string'?g.text:'')}}));
const pulse=new T.Mesh(new T.RingGeometry(.42,.47,48),new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.8,depthTest:false,fog:false}));pulse.renderOrder=9;scene.add(pulse);
function overlay(time){
 const map=active<0;markers.forEach((b,i)=>{b.hidden=!map;if(!map)return;const a=cam.az-site[i][2],p=toScreen(stations[i],V(sin(a)*3.05,.2,cos(a)*3.05)),w=b.offsetWidth/2+6;b.style.left=clamp(p.x,w,W-w)+'px';b.style.top=min(H-b.offsetHeight-8,p.y)+'px'});
 const on=!map&&goal.t.distanceTo(cam.t)<1.2;
 for(const l of labels){const show=on&&l.s.i===active&&l.g.show()&&(!l.hint||stay<9);l.el.hidden=!show;if(!show)continue;const x=t(typeof l.g.text==='function'?l.g.text():l.g.text),c='tag '+(typeof l.g.cls==='function'?l.g.cls():l.g.cls||'');if(x!==l.txt)l.el.textContent=l.txt=x;if(l.el.className!==c)l.el.className=c;const p=toScreen(l.s,l.g.at()),w=l.el.offsetWidth/2+4;l.el.style.transform='translate('+clamp(p.x,w,W-w).toFixed(1)+'px,'+clamp(p.y,30,H-12).toFixed(1)+'px)'}
 const s=stations[active],h=s?.handles[0];pulse.visible=on&&!s.touched&&stay<9&&!!h?.spot;if(pulse.visible){const k=calm?.4:(time*.9)%1;pulse.position.copy(s.root.localToWorld(h.spot().clone()));pulse.quaternion.copy(camera.quaternion);pulse.scale.setScalar(.8+k*.8);pulse.material.opacity=.9*(1-k)}
}

/* ---------- 任務面板 ---------- */
let lives=[];
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
const val=v=>t(typeof v==='function'?v():v);
function builder(root){
 const u={button(label,fn,cls=''){const b=el('button',cls,val(label));b.onclick=()=>{const s=stations[active];if(s&&!cls.includes('plainly'))hands(s);fn()};root.append(b);if(typeof label==='function')lives.push(()=>{const x=val(label);if(b.textContent!==x)b.textContent=x});return b},
 row(){const r=el('div','trio');root.append(r);return builder(r)},
 range(label,a,z,get,set,unit='',step=1,fmt){const l=el('label','dial'),n=el('span','',val(label)),o=el('output'),i=el('input');i.type='range';i.min=a;i.max=z;i.step=step;i.oninput=()=>{const s=stations[active];if(s)hands(s);set(+i.value)};l.append(n,o,i);root.append(l);lives.push(()=>{const v=get();if(document.activeElement!==i||abs(+i.value-v)>step)i.value=v;o.textContent=fmt?fmt():Math.round(v)+unit})},
 meter(label,get,fmt){const d=el('div','gauge'),n=el('span','',val(label)),o=el('b'),bar=el('i'),f=el('em');bar.append(f);d.append(n,o,bar);root.append(d);lives.push(()=>{f.style.transform='scaleX('+clamp(get()).toFixed(3)+')';o.textContent=fmt()})},
 stat(get){const p=el('p','stat');root.append(p);lives.push(()=>p.textContent=get())}};return u
}
function panel(){
 lives=[];task.textContent='';const s=stations[active],nav=$('#stations');
 nav.replaceChildren(...names.map((n,i)=>{const b=el('button','',t(n));b.setAttribute('aria-pressed',i===active);b.style.setProperty('--tone',tones[i]);b.onclick=()=>{tour=-1;travel(i)};return b}));
 markers.forEach((b,i)=>b.textContent=t(names[i]));$('#back').hidden=!s;$('#back').textContent=t('← 全景|← Overview');$('#where').textContent=s?t(names[active]):'ISPR Lab 3D';
 $('#expand').setAttribute('aria-label',t(section.classList.contains('full')?'離開全畫面|Exit full view':'全畫面|Full view'));$('#turn').setAttribute('aria-label',t(s?'重設視角|Reset view':'旋轉地圖|Rotate map'));
 const ui=builder(task),h=x=>task.append(el('h2','',t(x))),p=(x,c)=>task.append(el('p',c,t(x)));
 if(!s){h('走進 3D 實驗室|Step into the 3D lab');p('四個研究主題，四座會動的展示。點一座走近看，也可以直接伸手拖動裡面的燈具、手臂和感測器。|Four research topics, four working exhibits. Tap one for a closer look, and feel free to drag the lamp, the arm or the sensor yourself.');
 ui.button('開始自動導覽|Start the guided tour',()=>{tour=0;tourT=0;travel(0)},'action');p('拖曳可以轉動實驗室。點地板或按方向鍵，小車會跟著跑。|Drag to turn the lab. Tap the floor or use the arrow keys to drive the rover.','small');return}
 h(s.ui.title);const now=el('p','now');task.append(now);lives.push(()=>{const x=t(s.msgT>0?s.msg:s.now());if(now.textContent!==x)now.textContent=x});p(s.ui.text);s.ui.build(ui);
 const r=ui.row();r.button(()=>s.auto?'暫停演示|Pause demo':'繼續演示|Resume demo',()=>{if(s.auto){hands(s);s.paused=true}else{s.auto=true;s.paused=false}},'plainly');r.button('相關論文|Related paper',()=>{full(false);paperAt(featured[active])},'plainly');r.button('研究案例|Research cases',()=>{full(false);field(active)},'plainly');lives.forEach(f=>f())
}
function travel(i){
 if(active>=0)stations[active].leave?.();active=i;stay=0;extra={az:0,el:0,zoom:1};canvas.style.touchAction=i<0?'pan-y':'none';keys.clear();
 if(i<0)plan(.6,.65);else{const s=stations[i];s.enter?.();hop=calm?0:.45;const p=s.root.localToWorld(V(s.park[0],0,s.park[1]));plan(p.x,p.z)}
 if(calm&&route.length){const e=route.at(-1);rover.position.set(e[0],i<0?0:.14,e[1]);route=[]}
 panel()
}
window.enterStation=i=>{tour=-1;travel(i);section.scrollIntoView({block:'start'})};
window.translateGame=()=>{stations.forEach(s=>s.refresh?.());panel()};

/* ---------- 滑鼠、觸控、鍵盤 ---------- */
const ray=new T.Raycaster(),ndc=new T.Vector2(),ground=new T.Plane(V(0,1,0),0),touches=new Map();let dragging=null,held=null,first=null,pinch=0;
function aimAt(e){const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(ndc,camera)}
function pick(tapOnly){if(active<0)return null;const s=stations[active];for(const list of [tapOnly?[]:s.handles.filter(h=>h.move),s.handles.filter(h=>!h.move)]){const hit=ray.intersectObjects(list.map(h=>h.mesh),false)[0];if(hit)return {h:list.find(h=>h.mesh===hit.object),hit}}return null}
canvas.onpointerdown=e=>{
 aimAt(e);touches.set(e.pointerId,[e.clientX,e.clientY]);try{canvas.setPointerCapture(e.pointerId)}catch(_){}
 if(touches.size===2){if(dragging==='grab')held.h.up?.();dragging='pinch';const [a,b]=[...touches.values()];pinch=hypot(a[0]-b[0],a[1]-b[1])/extra.zoom**-1;first=null;return}
 if(touches.size>2)return;first={x:e.clientX,y:e.clientY,az:extra.az,el:extra.el,moved:false};held=pick();
 if(held?.h.move){dragging='grab';held.h.down?.(held.hit);canvas.classList.add('moving')}else dragging='orbit'
};
canvas.onpointermove=e=>{
 aimAt(e);if(touches.has(e.pointerId))touches.set(e.pointerId,[e.clientX,e.clientY]);
 if(!dragging){if(e.pointerType==='mouse')canvas.style.cursor=pick()?'pointer':'grab';return}
 if(dragging==='pinch'){if(touches.size<2)return;const [a,b]=[...touches.values()];extra.zoom=clamp(pinch/hypot(a[0]-b[0],a[1]-b[1]),.55,1.35);return}
 if(!first)return;const dx=e.clientX-first.x,dy=e.clientY-first.y;if(hypot(dx,dy)>6)first.moved=true;
 if(dragging==='grab'){if(first.moved){hands(stations[active]);held.h.move()}}
 else if(first.moved){extra.az=first.az-dx*.0075;extra.el=active<0?extra.el:clamp(first.el+dy*.005,-.5,.8)}
};
function release(e){
 touches.delete(e.pointerId);canvas.classList.remove('moving');if(dragging==='pinch'){if(!touches.size)dragging=null;return}
 const tap=e.type==='pointerup'&&first&&!first.moved;if(dragging==='grab'&&first?.moved)held.h.up?.();
 if(tap){aimAt(e);if(held&&!held.h.tap){if(dragging==='grab')held.h.up?.();held=pick(true)}if(held){if(held.h.tap){hands(stations[active]);held.h.tap(held.hit)}}
 else if(active<0){const p=ray.ray.intersectPlane(ground,V());if(p&&abs(p.x)<9.2&&abs(p.z)<9.2){const i=site.findIndex(([x,z])=>abs(p.x-x)<3.6&&abs(p.z-z)<3.6);if(i>=0)travel(i);else plan(p.x,p.z)}else{const i=nearest(e);if(i>=0)travel(i)}}}
 dragging=held=first=null
}
function nearest(e){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let k=-1,d=W*.12;stations.forEach((s,i)=>{const p=toScreen(s,V(0,1.6,0)),q=hypot(p.x-x,p.y-y);if(q<d){d=q;k=i}});return k}
canvas.onpointerup=canvas.onpointercancel=release;
canvas.onkeydown=e=>{if(/^[1-4]$/.test(e.key))travel(+e.key-1);else if(e.key==='Escape'&&active>=0){travel(-1);e.stopPropagation()}else if(e.key.startsWith('Arrow')){e.preventDefault();if(active<0)keys.add(e.key);else{extra.az+=(e.key==='ArrowRight'?.15:e.key==='ArrowLeft'?-.15:0);extra.el=clamp(extra.el+(e.key==='ArrowUp'?.1:e.key==='ArrowDown'?-.1:0),-.5,.8)}}};
canvas.onkeyup=e=>keys.delete(e.key);canvas.onblur=()=>keys.clear();
canvas.addEventListener('wheel',e=>{if(!section.classList.contains('full')&&!e.ctrlKey)return;e.preventDefault();extra.zoom=clamp(extra.zoom*exp(e.deltaY*.0012),.55,1.35)},{passive:false});
$('#back').onclick=()=>{tour=-1;travel(-1)};
$('#turn').onclick=()=>{if(active<0)extra.az+=PI/2;else extra={az:0,el:0,zoom:1}};
function full(on){section.classList.toggle('full',on);document.documentElement.classList.toggle('locked',on);panel()}
$('#expand').onclick=()=>full(!section.classList.contains('full'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&section.classList.contains('full')&&!$('#detail').open)full(false)});

/* ---------- 主迴圈 ---------- */
let running=false,last=0,time=0,slow=0,ratio=min(2,window.devicePixelRatio||1),lastUi=0;
function resize(){W=world.clientWidth;H=world.clientHeight;if(!W||!H)return;renderer.setPixelRatio(ratio);renderer.setSize(W,H,false);camera.aspect=W/H;camera.updateProjectionMatrix()}
function step(dt){
 time+=dt;stay+=dt;stations.forEach((s,i)=>{s.root.visible=!(active>=0&&i===active+2&&cam.d<goal.d*1.5);if(active>=0&&i!==active)return;
 s.msgT=max(0,s.msgT-dt);if(s.auto){if(!calm)s.show(dt)}else if(!s.paused&&dragging!=='grab'&&(s.idle+=dt)>15&&!calm){s.auto=true;s.idle=0}s.tick(dt,time,i===active)});
 if(tour>=0&&(tourT+=dt)>stations[tour].stay){tourT=0;tour=tour<3?tour+1:-1;travel(tour)}
 flow.forEach(d=>{const k=((d.userData.n+time*(calm?0:.9))%4)/4,m=k*1.35;d.position.set(Math.sign(d.userData.x)*m,.02,Math.sign(d.userData.z)*m);d.material.transparent=true;d.material.opacity=sin(PI*k)*.9});
 look=active>=0?stations[active].root.localToWorld((stations[active].handles[0].spot?.()||V(0,1,0)).clone()):null;
 drive(dt,time);moveCam(dt);scene.updateMatrixWorld();camera.updateMatrixWorld();overlay(time);if(time-lastUi>.08){lastUi=time;lives.forEach(f=>f())}
}
function frame(now){if(!running)return;const raw=(now-last)/1000,dt=clamp(raw,0,.05);last=now;step(dt);renderer.render(scene,camera);
 if(raw<.2){slow=slow*.95+raw*.05;if(slow>.034&&ratio>1.05&&time>3){ratio=max(1,ratio*.75);slow=.016;resize()}}requestAnimationFrame(frame)}
new ResizeObserver(resize).observe(world);resize();
new IntersectionObserver(([e])=>{const v=e.isIntersecting;if(v===running)return;running=v;if(v){last=performance.now();slow=.016;requestAnimationFrame(frame)}else stations[active]?.leave?.()}).observe(world);
canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
travel(queued>=0?queued:-1);section.classList.add('ready');
if(location.hash==='#labtest')window.__lab={toScreen,V,rover,step,render:()=>renderer.render(scene,camera),stations,travel,cam,info:renderer.info,stop(){running=false},get active(){return active}};
}
})();
