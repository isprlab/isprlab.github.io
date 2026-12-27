'use strict';
/* 實驗室脈動：把 2025 年至今的論文、學生獲獎與計畫畫成一條訊號。
   新增一筆只要在 beats 加一行：[類別, '年-月', '標題|English', 計畫結束年月]
   類別 paper 論文、award 學生獲獎、project 計畫。月份只用來決定位置，畫面上只顯示年份。 */
(()=>{
const beats=[
['project','2025-01','噴膠工區流程改善|Adhesive spraying improvement','2025-04'],
['project','2025-03','國科會：自動焊接品質檢測|NSTC: automated weld inspection','2026-05'],
['paper','2025-07','Sensors and Materials'],
['paper','2025-08','Mobile Networks and Applications'],
['paper','2025-09','Electronics'],
['project','2025-12','農產品影像檢測|Agricultural product inspection','2026-12'],
['award','2025-12','智慧永續循環專題競賽 優選|Smart Sustainability Competition, Merit Award'],
['paper','2026-04','Journal of Information Science and Engineering'],
['project','2026-06','鋁擠型材影像檢測|Extruded aluminum inspection','2027-05'],
['award','2026-06','智慧醫護創新科技全國應用大賽 第三名|USR Smart Care Competition, Third Place'],
['award','2026-06','智慧醫護創新科技全國應用大賽 佳作|USR Smart Care Competition, Honorable Mention'],
['project','2026-08','國科會：杜蘭小麥分級|NSTC: durum wheat grading','2027-07'],
['award','2026-08','綠點子國際發明暨設計競賽 銀牌|Green Idea Invention & Design, Silver Medal'],
['award','2026-08','綠點子國際發明暨設計競賽 銅牌|Green Idea Invention & Design, Bronze Medal'],
['paper','2026-08','Electronics'],
['paper','2026-11','Sensors and Materials'],
['paper','2026-12','Internet of Things']];
const kinds={paper:['#75eaff','期刊論文|Journal papers','期刊論文|Journal paper',.82],award:['#ffd36e','學生獲獎|Student awards','學生獲獎|Student award',1],project:['#8af5bf','研究計畫|Projects','計畫啟動|Project started',.6]};
const month=(s,end)=>{const [y,m]=s.split('-').map(Number);return (y-2025)*12+m-1+(end?1:0)},today=new Date(),now=(today.getFullYear()-2025)*12+today.getMonth()+today.getDate()/31;
// 同月份的事件稍微錯開，波形才不會疊在一起
const seen={},list=beats.map(([kind,at,title,end])=>{const m=month(at),n=seen[m]=(seen[m]||0)+1;return {kind,year:at.slice(0,4),title,m,x:m+.18+(n-1)*.62,end:end&&month(end,true)}}).sort((a,b)=>a.x-b.x);
const plans=list.filter(e=>e.end),running=()=>plans.filter(e=>e.m<=now&&e.end>now).length,last=Math.max(...plans.map(e=>e.end),now)+.4;
const box=$('#beat'),c=box.querySelector('canvas'),g=c.getContext('2d'),card=$('#beatcard'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),font='"PingFang TC","Microsoft JhengHei",Inter,system-ui,sans-serif';
let W=1,H=1,dpr=1,span=32,left=-.7,head=calm?now:-.5,index=-1,wait=.6,only=null,hold=0,running_=false,lastT=0,clock=0,beatT=9,drag=null;
const shown=()=>list.filter(e=>!only||e.kind===only),X=m=>(m-left)/span*W;
function resize(){W=box.clientWidth;H=box.clientHeight;dpr=Math.min(2,devicePixelRatio||1);c.width=W*dpr;c.height=H*dpr;span=clamp(W/30,9,last+.7);follow(1);draw()}
function follow(k){const to=clamp(head-span*.55,-.7,Math.max(-.7,last-span));left+=(to-left)*k}
const wave=(d,k)=>Math.exp(-((d/(3.4*k))**2))-.2*Math.exp(-(((d+8*k)/(3*k))**2))-.3*Math.exp(-(((d-8*k)/(3.4*k))**2))+.13*Math.exp(-(((d-21*k)/(7*k))**2));
function draw(){
 g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
 const ppm=W/span,k=clamp(ppm/32,.7,1.15),lanes=plans.length,laneH=24,axis=H-26,laneTop=axis-lanes*laneH-8,base=laneTop-34,amp=base-104,items=shown(),nowX=X(now),headX=X(head);
 g.font='500 13px '+font;g.textBaseline='middle';
 for(let q=Math.floor(left/3)*3;q<left+span+1;q+=3){const x=X(q),y=q%12===0;g.strokeStyle=y?'#9ed5ff4d':'#9ed5ff1c';g.lineWidth=1;g.beginPath();g.moveTo(x,64);g.lineTo(x,axis);g.stroke();if(y){g.fillStyle='#c3dcf2';g.fillText(2025+q/12,x+7,axis+13)}}
 // 計畫期程：現在以前實心，之後只描邊
 plans.forEach((e,i)=>{const a=X(e.x-.18),b=X(e.end),y=laneTop+i*laneH,on=e.m<=now&&e.end>now,dim=only&&only!=='project',cut=clamp(nowX,a,b);if(b<-4||a>W+4)return;
 g.globalAlpha=dim?.25:1;g.fillStyle=on?'#8af5bf':'#2c5a62';g.beginPath();g.roundRect(a,y,Math.max(2,cut-a),laneH-6,4);g.fill();if(on){g.strokeStyle='#8af5bf';g.setLineDash([4,4]);g.beginPath();g.roundRect(a,y,b-a,laneH-6,4);g.stroke();g.setLineDash([])}
 const label=t(e.title),x=Math.max(a,0)+9,w=g.measureText(label).width,inside=x+w<(on?cut:b)-6;g.fillStyle=inside?(on?'#06251b':'#d9f3ea'):'#a9e8cd';const beyond=on&&w+16<b-cut;g.fillText(label,inside?x:beyond?Math.max(cut,0)+9:Math.min(b+8,W-w-6),y+9.5);g.globalAlpha=1});
 // 訊號
 const height=x=>{let v=1.6*Math.sin(x*.045+clock*.9)+1.1*Math.sin(x*.13-clock*1.7);for(const e of items){const d=x-X(e.x);if(Math.abs(d)<48*k)v+=amp*kinds[e.kind][3]*wave(d,k)*(e.x<=head+.02?1:.3)}return base-v};
 const trace=(a,b,color,w)=>{if(b<=a)return;g.strokeStyle=color;g.lineWidth=w;g.lineJoin='round';g.beginPath();for(let x=a;x<=b;x+=1.5)g.lineTo(x,height(x));g.stroke()};
 trace(Math.max(0,headX),Math.min(W,nowX),'#4d7699',1.6);trace(0,Math.min(W,headX),'#7fb6dc2e',8);trace(0,Math.min(W,headX),'#d9f1ff',2.2);
 if(nowX<W){g.strokeStyle='#5b85a8';g.setLineDash([2,7]);g.lineWidth=2;g.beginPath();g.moveTo(nowX,base);g.lineTo(W,base);g.stroke();g.setLineDash([])}
 for(const e of items){const x=X(e.x);if(x<-20||x>W+20)continue;const on=e.x<=head+.02,col=kinds[e.kind][0];if(on)trace(x-6*k,x+6*k,col,3);g.fillStyle=on?col:'#4d7699';g.beginPath();g.arc(x,height(x)-9,on?4.4:3,0,7);g.fill()}
 // 現在
 g.strokeStyle='#ffffff8c';g.lineWidth=1;g.beginPath();g.moveTo(nowX,base-16);g.lineTo(nowX,axis);g.stroke();const beat=calm?0:(clock*.8)%1;g.fillStyle='#fff';g.beginPath();g.arc(nowX,base,4,0,7);g.fill();g.strokeStyle='rgba(255,255,255,'+(1-beat)*.8+')';g.beginPath();g.arc(nowX,base,4+beat*15,0,7);g.stroke();g.fillStyle='#fff';g.textAlign='right';g.fillText(t('現在|Now'),nowX-7,axis+13);g.textAlign='left';
 // 目前這一拍
 const e=items[index];if(e&&beatT<9){const x=X(e.x),y=height(x)-9,col=kinds[e.kind][0];if(!calm&&beatT<1){g.globalAlpha=1-beatT;g.strokeStyle=col;g.lineWidth=2;g.beginPath();g.arc(x,y,6+beatT*30,0,7);g.stroke();g.globalAlpha=1}g.strokeStyle=col;g.lineWidth=1.4;g.beginPath();g.moveTo(x,y-7);g.lineTo(x,74);g.stroke()}
 if(!calm&&headX<nowX-3){g.fillStyle='#fff';g.shadowColor='#8fe4ff';g.shadowBlur=14;g.beginPath();g.arc(headX,height(headX),4,0,7);g.fill();g.shadowBlur=0}
 const cx=index>=items.length?nowX:e?X(e.x):headX,cw=card.offsetWidth;card.style.transform='translateX('+clamp(cx-cw/2,10,Math.max(10,W-cw-10)).toFixed(1)+'px)'
}
function tell(){
 const items=shown(),e=items[index];card.hidden=index<0;if(index<0)return;const a=document.createElement('small'),b=document.createElement('b');
 if(e){a.textContent=e.year+'　'+t(kinds[e.kind][2]);a.style.color=kinds[e.kind][0];b.textContent=t(e.title)}else{const n=running();a.textContent=t('現在|Now');a.style.color='#fff';b.textContent=t(n+' 件計畫進行中|'+n+' projects in progress')}
 card.replaceChildren(a,b)
}
function select(i){index=i;beatT=0;tell()}
function step(dt){
 clock+=dt;beatT+=dt;const items=shown();
 if(hold>0&&!drag)hold-=dt;
 if(!drag&&hold<=0){if(wait>0)wait-=dt;else{const next=index+1;if(next>items.length){index=-1;head=-.5;wait=.5;tell()}else{const to=next<items.length?items[next].x:now;head=Math.min(to,head+dt*Math.max(1.1,(to-head)*3.2));if(head>=to-.001){select(next);wait=next<items.length?1.9:3.6}}}}
 follow(1-Math.exp(-dt*4));draw()
}
function frame(at){if(!running_)return;const dt=clamp((at-lastT)/1000,0,.05);lastT=at;step(dt);requestAnimationFrame(frame)}
function jump(i){const items=shown();i=clamp(i,0,items.length);head=i<items.length?items[i].x:now;select(i);hold=5;wait=0;if(calm){follow(1);draw()}}
c.onpointerdown=e=>{drag={x:e.clientX,head,moved:false};try{c.setPointerCapture(e.pointerId)}catch(_){}};
c.onpointermove=e=>{if(!drag)return;const r=c.getBoundingClientRect(),dx=e.clientX-drag.x;if(Math.abs(dx)>5)drag.moved=true;if(!drag.moved)return;head=clamp(span>last?left+(e.clientX-r.left)/W*span:drag.head+dx/W*span*1.4,-.5,now);const items=shown();let i=-1;items.forEach((q,n)=>{if(q.x<=head+.05)i=n});if(i!==index){index=i;beatT=0;tell()}if(calm){follow(1);draw()}};
c.onpointerup=e=>{if(!drag)return;if(!drag.moved){const x=e.clientX-c.getBoundingClientRect().left;let i=-1,d=34;shown().forEach((q,n)=>{const v=Math.abs(X(q.x)-x);if(v<d){d=v;i=n}});if(i>=0)jump(i)}drag=null;hold=Math.max(hold,4)};
c.onpointercancel=()=>{drag=null;hold=2};
c.onkeydown=e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d){e.preventDefault();jump(index+d)}};
window.drawPulse=()=>{
 $('#tally').replaceChildren(...Object.entries(kinds).map(([key,[color,label]])=>{const b=document.createElement('button'),n=document.createElement('strong'),s=document.createElement('span');n.textContent=key==='project'?running():list.filter(e=>e.kind===key).length;s.textContent=key==='project'?t('計畫進行中|Projects in progress'):t(label);b.append(n,s);b.style.setProperty('--tone',color);b.setAttribute('aria-pressed',only===key);b.onclick=()=>{only=only===key?null:key;index=-1;head=calm?now:-.5;wait=.3;hold=0;window.drawPulse()};return b}));
 c.setAttribute('aria-label',t('實驗室 2025 年至今的活動時間軸，左右鍵逐筆查看|Timeline of lab activity since 2025. Use the left and right arrow keys to step through it.'));tell();draw()
};
new ResizeObserver(resize).observe(box);
new IntersectionObserver(([e])=>{if(e.isIntersecting===running_||calm)return;running_=e.isIntersecting;if(running_){lastT=performance.now();requestAnimationFrame(frame)}}).observe(box);
window.drawPulse();if(calm)jump(shown().length);
if(location.hash==='#labtest')window.__pulse={step,stop(){running_=false},get state(){return {index,head,left,span}}}
})();
