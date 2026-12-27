(()=>{
const canvas=$('#lab'),g=canvas.getContext('2d'),task=$('#task'),pins=$('#pins'),{sin,cos,PI,hypot,min,max}=Math
const labs=[[-2.9,-2.9,'#75eaff','影像辨識|Vision'],[2.9,-2.9,'#ffad62','智慧製造|Factory'],[-2.9,2.9,'#ffe27c','訊號處理|Signals'],[2.9,2.9,'#8af5bf','物聯網|IoT']]
const puzzles=[
['在相機畫面中找出瑕疵零件。哪一片少了一個接點？|Inspect the camera feed. Which chip is missing a contact?',['A','B','C'],1,'第二片的右下方缺少接點。機器視覺會檢查位置和數量，找出異常。|Chip B is missing its lower-right contact. Machine vision checks both position and count.','比對每一片右側的金色接點。|Compare the gold contacts on the right.'],
['手臂已對準零件。請選擇安全的搬運順序。|The arm is aligned above the part. Choose the safe sequence.',['先平移，再夾取|Move sideways, then grip','下降、夾取、平移、上升|Lower, grip, move sideways, lift','下降、夾取、上升、平移|Lower, grip, lift, move sideways'],2,'先抬高零件再平移，就能避開工作台。首頁的手臂也使用這個動作順序。|Lifting before moving sideways clears the workbench. Watch the same sequence on the homepage.','平移前，要先讓零件離開工作台。|Clear the workbench before moving sideways.'],
['馬達正常運轉時振幅穩定。哪一段出現短暫異常？|The motor usually vibrates steadily. Which segment shows a transient spike?',['A','B','C'],0,'A 段有一個短暫尖峰。找出異常時段後，還要對照機台紀錄才能判斷原因。|A shows a short spike. Machine logs help identify what caused it.','比較三段波形的最高點。|Compare the peak heights.'],
['網路暫時中斷，產線仍須即時辨識瑕疵。該在哪裡執行模型？|The network is down. Where should the model run to keep inspecting parts?',['遠端雲端伺服器|Remote cloud server','產線旁的邊緣裝置|On-site edge device','等網路恢復再處理|Wait for reconnection'],1,'將模型部署在產線端，即使斷線也能持續推論，復線後再同步資料。|On-site inference keeps running offline. Results can sync after reconnection.','哪個裝置不需要連上外部網路？|Which option works without an external connection?']]
let W,H,S,angle=.49,target=angle,time=0,live=false,last=0,done=new Set(),active=-1,moving=false,won=false,rover=[0,0],goal=[0,0],drag,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const marks=labs.map((l,i)=>{let b=document.createElement('button');b.className='marker';b.style.setProperty('--tone',l[2]);b.onclick=()=>travel(i);pins.append(b);return b})
let arrival,start,origin
function travel(i){
 clearTimeout(arrival);start=performance.now();origin=rover.slice()
 active=i;won=false;goal=i<0?[0,0]:labs[i].slice(0,2).map(x=>x*.46);moving=true
 if(reduce){rover=goal.slice();moving=false}else arrival=setTimeout(()=>{moving=false;rover=goal.slice();panel();draw()},650)
 panel()
}
function illustration(i){
 if(i===0)return '<svg viewBox="0 0 300 90" role="img" aria-label="'+t('B 右側少一個金色接點|One gold contact missing on B')+'">'+[0,1,2].map(j=>'<g transform="translate('+(50+j*100)+' 31)"><rect x="-24" y="-24" rx="5" width="48" height="48" fill="#284961" stroke="#79a6c2"/><circle cx="-15" cy="-15" r="3" fill="#9abdd0"/>'+Array.from({length:j===1?7:8},(_,k)=>'<rect x="'+(k<4?-34:24)+'" y="'+(-19+k%4*11)+'" width="10" height="5" fill="#fdd380"/>').join('')+'<text y="47" text-anchor="middle" fill="white">'+('ABC'[j])+'</text></g>').join('')+'</svg>'
 if(i!==2)return ''
 return '<svg viewBox="0 0 300 96" role="img" aria-label="'+t('A 段有尖峰|Spike in A')+'">'+[0,1,2].map(j=>'<g transform="translate('+100*j+' 0)"><rect y="1" width="94" height="62" rx="5" fill="#15324e"/><polyline stroke="#67edce" stroke-width="2" fill="none" points="'+Array.from({length:90},(_,k)=>(k+2)+','+(32-sin(k*.43)*(j===0&&k>=44&&k<54?30:9))).join(' ')+'"/><text x="47" y="85" text-anchor="middle" fill="white">'+('ABC'[j])+'</text></g>').join('')+'</svg>'
}
function panel(){
 const i=active,p=puzzles[i];$('#score').textContent=done.size+' / 4';
 marks.forEach((b,j)=>{b.innerHTML='<span>'+(done.has(j)?'✓':'0'+(j+1))+'</span>'+t(labs[j][3]);b.classList.toggle('selected',i===j)})
 const title=s=>'<h2>'+t(s)+'</h2>',para=s=>'<p>'+t(s)+'</p>'
 task.innerHTML='<div class="dots">'+labs.map((_,j)=>'<span class="'+(done.has(j)?'done':'')+'"></span>').join('')+'</div>'
 function btn(label,fn,cl=''){let b=document.createElement('button');b.className=cl;b.textContent=t(label);b.onclick=fn;task.append(b);return b}
 if(moving){task.innerHTML+=title('小車移動中…|Rover in transit…');return}
 if(won){task.innerHTML+=title('四站全數完成！|All stations cleared!')+para('你已完成影像檢測、零件搬運、訊號診斷與邊緣推論。點選地圖上的研究站，可以回顧任務。|You inspected a chip, planned a lift, located a signal spike and kept a production line online. Select a station to review it.');btn('再玩一次 ↻|Play again ↻',()=>{done.clear();travel(-1)},'action');btn('瀏覽得獎作品 →|See student awards →',()=>$('#honors').scrollIntoView(),'link');return}
 if(i<0){task.innerHTML+=title('探險 ISPR Lab|Explore ISPR Lab')+para('點選地圖上的研究站，帶小車完成四項任務。左右拖曳可以旋轉實驗室。|Choose a station to guide the rover through four challenges. Drag sideways to rotate the lab.');btn('開始探險 →|Start exploring →',()=>travel(0),'action');return}
 task.innerHTML+=title(t(labs[i][3])+(done.has(i)?' ✓':''))
 if(done.has(i)){task.innerHTML+=para(p[3]);btn(done.size===4?'完成探險 ✦|Finish quest ✦':'前往下一站 →|Next station →',()=>{if(done.size===4){won=true;rover=[0,0];active=-1;panel()}else travel(labs.findIndex((_,k)=>!done.has(k)))},'action');btn('探索相關研究 ↗|Related research ↗',()=>field(i),'link');return}
 task.innerHTML+=para(p[0])+illustration(i)
 const feedback=document.createElement('p');feedback.className='feedback'
 p[1].forEach((a,j)=>{let b=btn(a,()=>{if(j===p[2]){done.add(i);panel()}else{feedback.textContent=t(p[4]);b.classList.add('bad')}});if(i===0||i===2)b.style.cssText='display:inline-block;width:31%;margin-right:2%;text-align:center'})
 task.append(feedback)
}
window.enterStation=i=>{travel(i);$('#quest').scrollIntoView({block:'start'})};window.translateGame=panel;panel()
const proj=(x,y,z=0)=>[W*.5+S*(x*cos(angle)-y*sin(angle)),H*.56+S*((y*cos(angle)+x*sin(angle))*.57-z*.822)]
function path(pts,color,stroke=0){
 g.beginPath();for(let p of pts)g.lineTo(...proj(...p))
 if(stroke){g.lineWidth=stroke;g.strokeStyle=color;g.stroke()}else{g.closePath();g.fillStyle=color;g.fill()}
}
function rect(x,y,z,w,h,c){path([[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]],c)}
function box(x,y,z,w,h,d,c,a='#325170',b='#1a3553'){
 let X=x+Math.sign(cos(angle))*w/2,Y=y+Math.sign(sin(angle))*h/2
 path([[X,y-h/2,z],[X,y+h/2,z],[X,y+h/2,z+d],[X,y-h/2,z+d]],b)
 path([[x-w/2,Y,z],[x+w/2,Y,z],[x+w/2,Y,z+d],[x-w/2,Y,z+d]],a)
 rect(x,y,z+d,w,h,c)
}
function ball(x,y,z,r,c){
 let [u,v]=proj(x,y,z),R=r*S,grad=g.createRadialGradient(u-R*.35,v-R*.5,0,u,v,R)
 grad.addColorStop(0,'white');grad.addColorStop(.32,c);grad.addColorStop(1,'#12233a');g.beginPath();g.arc(u,v,R,0,7);g.fillStyle=grad;g.fill()
}
function post(a,b,w,col){g.lineCap='round';path([a,b],'#09182b',w*S+2);path([a,b],col,w*S);path([a,b],'#ffffff55',w*S*.28)}
function station(i){
 let [x,y,c]=labs[i],v=sin(time*2+i),white='#e3f2ff',t=done.has(i)?'#48ffc7':c;
 box(x,y,.03,3.35,3.35,.16,t);box(x,y,.19,3.25,3.25,.12,'#2d4866')
 for(let j of [-1,1])rect(x+j*1.45,y,.32,.04,2.8,t)
 if(i===0){
 box(x,y,.32,2.5,1.5,.53,'#b5cedf');box(x,y,.85,2.75,1.08,.13,'#13283e')
 for(let j=0;j<9;j++)rect(x-1.25+(j*.3+time*.55)%2.6,y,1,.045,1,'#52728c')
 box(x+v*.93,y,1,.48,.56,.13,'#ffc551');box(x,y-.68,.85,.24,.22,1.4,white);box(x,y-.25,2.1,.32,1.1,.22,white);box(x,y,1.74,.62,.65,.49,'#7fbfff','#417fbc');box(x,y,1.59,.35,.35,.15,c,c,c);rect(x,y,1.15,.08,1.18,c)
 }else if(i===1){
 box(x,y,.33,1.42,1.42,.46,white);let a=[x,y,.84],b=[x+.5,y-.35,2.2],d=[x-.7,y+v*.62,1.77+.19*v]
 post(a,b,.51,'#ff801b');post(b,d,.37,'#ff982e');ball(...a,.4,'#536782');ball(...b,.33,'#ff922e');ball(...d,.24,'#606d86')
 post(d,[d[0],d[1],d[2]-.49],.17,white);box(d[0],d[1],d[2]-.83,.39,.39,.33,'#81f1ff','#30adcf')
 }else if(i===2){
 box(x,y,.32,2.7,1.6,.74,white);box(x,y,1.07,2.47,1.48,.12,'#092036')
 let pts=[];for(let j=0;j<=52;j++)pts.push([x-1.11+j*.043,y+.47*sin(j*.5+time*4)*cos(j*.14),1.21]);path(pts,c,2)
 for(let j of [-1,1]){box(x+j,y-.9,.4,.34,.34,1.35,white);ball(x+j,y-.9,1.8,.21,c)}
 }else{
 for(let k of (sin(angle)>0?[-1,1]:[1,-1])){let u=x+k*.64;box(u,y,.32,1.07,1.62,1.96,white);for(let j=0;j<6;j++){let z=.42+j*.29;box(u,y,z,1.1,1.65,.2,'#42647b','#11243e','#203852');rect(u,y,z+.21,1.11,1.66,sin(time*4+j)>.4?c:'#466982')}}
 }
}
function draw(){
 g.clearRect(0,0,W,H)
 for(let j=-14;j<=14;j++){path([[j,-15,0],[j,15,0]],'#89cffe18',1);path([[-15,j,0],[15,j,0]],'#89cffe18',1)}
 box(0,0,-.55,10,10,.4,'#5ceaff','#1b354f','#102840');box(0,0,-.16,10.04,10.04,.16,'#182f49')
 for(let j=-5;j<=5;j++){path([[j,-5,0],[j,5,0]],'#476b8d77',1);path([[-5,j,0],[5,j,0]],'#476b8d77',1)}
 const sizes=marks.map(b=>[b.offsetWidth,b.offsetHeight]);labs.forEach(([x,y,c],i)=>{
 path([[0,0,.02],[x,y,.02]],c+'55',S*.11)
 for(let n=0;n<4;n++){let f=(n+time*1.3)%4/8;rect(x*f,y*f,.03,.11,.11,c)}
 let [u,v]=proj(x,y,2.72),b=marks[i];b.style.left=min(W-sizes[i][0]/2-4,max(sizes[i][0]/2+4,u))+'px';b.style.top=max(sizes[i][1]+9,v)+'px'
 })
 const depth=([x,y])=>x*sin(angle)+y*cos(angle)
 let objects=[...labs,rover];[0,1,2,3,4].sort((a,b)=>depth(objects[a])-depth(objects[b])).forEach(j=>{
 if(j!==4)return station(j)
 const [x,y]=rover
 box(x,y,.09,1.09,.92,.28,'#465e7c','#091424','#101c2c');box(x,y,.37,1.04,.82,.32,'#fbffff','#adcbe1','#7792ac');box(x,y,.69,.78,.62,.36,'#efffff','#082136','#112235')
 ball(x,y,1.1,.15,'#3cffee');rect(x,y,1.06,.48,.16,'#0af')
 })
 if(won)for(let k=0;k<80;k++){g.fillStyle=labs[k%4][2];g.fillRect((.5+.47*sin(k*11+time*.4))*W,(k*71+time*68)%H,4,7)}
}
function frame(now){if(!live)return
 let dt=min(.2,(now-last)/1000);last=now;if(!reduce)time+=dt
 angle+= (target-angle)*(reduce?1:min(1,dt*10))
 if(moving){let u=min(1,max(0,(now-start)/650));u=u*u*(3-2*u);rover=goal.map((v,i)=>origin[i]+(v-origin[i])*u)}
 draw();requestAnimationFrame(frame)
}
new ResizeObserver(()=>{W=canvas.clientWidth;H=canvas.clientHeight;let d=min(2,devicePixelRatio);canvas.width=W*d;canvas.height=H*d;g.setTransform(d,0,0,d,0,0);S=min(W/14.65,H/11.1);draw()}).observe(canvas)
new IntersectionObserver(([e])=>{if(live!==e.isIntersecting){live=e.isIntersecting;if(live)requestAnimationFrame(frame)}}).observe(canvas)
$('#turn').onclick=()=>target+=PI/2
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,target];canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(drag)target=drag[2]+(e.clientX-drag[0])*.011}
canvas.onpointercancel=()=>drag=null
canvas.onpointerup=e=>{if(drag&&hypot(e.clientX-drag[0],e.clientY-drag[1])<7){const r=canvas.getBoundingClientRect();labs.forEach(([x,y],i)=>{let [u,v]=proj(x,y,1);if(hypot(e.clientX-r.left-u,e.clientY-r.top-v)<S*1.77)travel(i)})}drag=null}
canvas.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){target+=e.key==='ArrowLeft'?-.35:.35;e.preventDefault()}if(/^[1-4]$/.test(e.key))travel(+e.key-1)}
})()
