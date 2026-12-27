'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
let en=false,filter=0,expanded=false;
const t=s=>s.split('|')[+en]||s.split('|')[0];
const groups=['期刊論文|Journals','研討會|Conferences','研究計畫|Projects','專利|Patents'];
const work=[
[['2026 · Internet of Things','MIST: A Resource-Aware Edge-Cloud Collaborative Framework for IoT-Enabled Continuous Micro-Affective Monitoring'],
['2026 · Electronics','Power-Aware State Recognition for Digital Twins: Non-Intrusive Industrial Monitoring of Solder Paste Printers'],
['2026 · Sensors and Materials · Accepted','A Selective Kernel Attention Framework for Tiny Bee Detection in Agricultural Monitoring']],
[['2023 · IS3C','在故障資料有限的條件下預測液壓系統失效|Hydraulic system failure prediction with limited fault data'],['2023 · SGIoT','利用分群演算法優化配送網路|Cluster-based optimization of delivery networks'],['2020 · Frontier Computing','多站式表面黏著製程的品質追溯|Tracing quality across multistation SMT production']],
[['2026–2027 · 國科會 ∙ 計畫主持人|2026–2027 · NSTC · Principal Investigator','杜蘭小麥即時分級與異物辨識的雙階段深度學習系統|Two-stage deep learning for real-time durum wheat grading and foreign object detection'],['2026–2027 · 富聿工業 ∙ 計畫主持人|2026–2027 · 富聿工業 · Principal Investigator','以機器視覺檢查鋁擠型材表面品質|Machine vision for inspecting extruded aluminum profiles'],['2025–2026 · 頡亨資訊 ∙ 計畫主持人|2025–2026 · 頡亨資訊 · Principal Investigator','農產品加工流程的影像辨識與品質檢測|Visual recognition and quality inspection in agricultural processing']],
[['2023 · US20230076967A1 · 美國專利申請公開|2023 · US20230076967A1 · US patent application','診斷模型的自動化最佳化技術|Automated optimization of diagnostic models'],['2022 · TW I789641','以振動資料評估設備運轉狀態|Assessing operating conditions of vibrating equipment'],['2020 · TW I709054','建立預測模型並監測產品品質|Predictive modeling and product quality monitoring']]
];
function rows(list){return list.map(([meta,title])=>'<div class="row"><small>'+t(meta)+'</small><b>'+t(title)+'</b></div>').join('')}
function menu(show){$('header').classList.toggle('show',show);$('#menu').setAttribute('aria-expanded',show)}
$('#menu').onclick=()=>menu(!$('header').classList.contains('show'));
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
const topics=[
['traffic','影像處理與辨識','Computer Vision','街景中的車輛和行人彼此遮擋，目標尺寸也隨距離改變。我們研究如何在複雜背景中找出物件，並判斷它們的類別。|Objects in street scenes overlap and vary in size. We study how to locate and classify targets against complex backgrounds.',1],
['plant','智慧製造','Smart Manufacturing','從鋁擠型材表面到錫膏印刷機的耗電訊號，我們結合機器視覺與設備監測，找出產品瑕疵及製程狀態的變化。|From the surface of an aluminum extrusion to the power draw of a stencil printer, we combine machine vision and sensor data to identify defects and changes in production.',2],
['signal','訊號處理與預測','Signal Processing','熱影像呈現溫度在空間中的差異。結合振動與電力訊號，我們研究如何從短時間的變化辨識機台異常。|Thermal images reveal spatial differences in temperature. Alongside vibration and power signals, they help us study short-lived changes in equipment behavior.',3],
['iot','物聯網與機電整合','IoT & Mechatronics','從現場感測、設備連線到雲端看板，我們研究如何整合機台狀態、報工及派工資訊。|Our work connects sensors and equipment with cloud dashboards to bring together machine status, production reporting and work dispatch.',3],
['field0','微小蜜蜂偵測','Tiny Bee Detection','蜜蜂在整張農田影像中可能只占很少的像素。這項研究使用選擇性卷積核注意力機制，協助模型辨認微小目標。|A bee can occupy only a few pixels in agricultural imagery. This study explores selective kernel attention for detecting these tiny targets.',1,'Sensors and Materials · 2026 · Accepted'],
['field1','杜蘭小麥分級','Durum Wheat Grading','穀粒的顏色、形狀與表面紋理都可能影響分級。這項國科會計畫研究如何以兩階段深度學習辨識異物，並區分外觀近似的品質等級。|This NSTC project explores a two-stage system for identifying foreign objects and distinguishing visually similar grades of durum wheat.',1,'NSTC · 2026–2027'],
['field2','鋁擠型材表面檢測','Aluminum Surface Inspection','金屬反光可能掩蓋細微缺陷。我們研究如何在不同表面紋理和照明條件下，利用影像檢查鋁擠型材的品質。|Reflections can hide fine surface defects. We study visual inspection of extruded aluminum across different textures and lighting conditions.',2,'富聿工業 · 2026–2027'],
['field3','智慧農業與 5G 專網','Private 5G in Agriculture','以黑木耳栽培為例，研究如何透過 5G 專網傳輸物聯網感測資料，協助掌握栽培環境的變化。|A case study of wood ear mushroom cultivation examines private 5G networks and AIoT for monitoring growing conditions.',3,'Electronics · 2025'],
['tech0','邊雲協同推論','Edge–Cloud Inference','MIST 研究如何讓邊緣裝置與雲端共同分析細微情緒變化，並在有限運算資源下兼顧反應速度。|MIST examines how to divide continuous micro-affective monitoring between edge devices and the cloud while accounting for latency and available resources.',3,'Internet of Things · 2026'],
['tech1','數位雙生與設備辨識','Digital Twins','我們利用機台用電特徵辨識錫膏印刷機的運轉狀態，為數位雙生提供非侵入式的觀測方式。|Our work infers the operating state of a solder paste printer from its electrical power profile, providing a non-intrusive input to a digital twin.',2,'Electronics · 2026'],
['tech2','設備異常診斷','Machine Diagnostics','設備故障比正常運轉少見。面對有限的故障紀錄，我們從時間序列與多尺度頻率特徵研究如何辨識短暫的異常變化。|Machine failures are rare compared with normal operation. We use time series and multiscale frequency features to investigate transient anomalies with limited fault examples.',2,'Mobile Networks and Applications · 2025'],
['tech3','視覺元件計數','Visual Component Counting','當許多小型元件密集排列時，如何快速區分相鄰物件？這項研究以連通元件與最小外接矩形為基礎，探討影像中的元件計數。|How can we separate closely spaced components? This work investigates efficient counting using connected components and minimum bounding rectangles.',1,'Journal of Information Science and Engineering · 2026 · Accepted']
];
const fields=[[4,5,11],[6,9],[10],[8,7]];
const viewer=$('#detail');
const investigations=[
'影像辨識|Computer Vision','智慧製造|Smart Manufacturing','訊號處理|Signal Processing','邊雲協同|Edge–Cloud Computing'];
const questions=[
'零件移動時，外圈和中心孔同時被追蹤。|The outer ring and center hole are tracked together as the part moves.',
'手臂取料、搬運、待機，用電曲線各有不同的樣子。|Picking, moving and idling each leave a different shape in the power curve.',
'馬達振動出現短暫尖峰時，波形上立刻看得出來。|A brief spike in motor vibration shows up in the waveform at once.',
'網路中斷時，推論留在產線端繼續執行。|When connectivity drops, inference keeps running on the production line.'];
const featured=[6,1,4,0],sources={4:2,7:5,8:0,9:1,10:4,11:3};
function paperAt(i){
 if(viewer.open)viewer.close();
 setFilter(0,i>2);
 const row=$('#journal-'+i);row.classList.add('chosen');row.focus({preventScroll:true});row.scrollIntoView({block:'center'})
}
function topicMail(i){
 const subject=t('研究方向討論|Research inquiry')+' — '+topics[i][2];
 const body=t('陳老師您好，\n\n我想進一步了解這個研究方向：|Dear Professor Chen,\n\nI would like to learn more about this research direction: ')+t(questions[i])+t('\n\n我的背景與相關修課：\n作品或專題連結：\n想進一步了解的方向：\n|\n\nBackground and relevant courses: \nProject link: \nResearch interests: \n');
 return 'mailto:chchen@ncut.edu.tw?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)
}
function drawGallery(){
 $('#gallery').innerHTML=topics.slice(0,4).map(([k,zh,eng],i)=>'<button class="project" style="--index:'+i+'"><span class="thumb"><span class="pic" style="background-image:url('+k+'.png)"></span><i>↗</i></span><strong>' +eng+'</strong><span class="en">'+(en?'':zh)+'</span></button>').join('');
 all('.project').forEach((b,i)=>b.onclick=()=>field(i))
}
function field(i){
 const [k,z,e,c]=topics[i];$('#large').innerHTML='<img src="'+k+'.png" alt="">';$('#large').setAttribute('aria-label',en?e:z);
 $('#areaEn').textContent=en?z:e;$('#areaTitle').textContent=en?e:z;$('#areaCopy').textContent=t(c);
 $('#cases').innerHTML=fields[i].map(j=>{const [,zh,eg,body,,src]=topics[j];return '<details><summary>'+(en?eg:zh)+'</summary><p>'+t(body)+'</p><small>'+src+'</small></details>'}).join('');
 all('#cases details').forEach((item,n)=>{let idx=sources[fields[i][n]];if(idx===undefined)return;
 let b=document.createElement('button');b.className='cite';b.textContent=t('查看論文|View paper')+' ↗';b.onclick=()=>paperAt(idx);item.append(b)});
 $('#inquiry').innerHTML='<small>'+t('研究方向|Research direction')+'</small><p>'+t(questions[i])+'</p><a href="'+topicMail(i)+'">'+t('我想研究這個 · 聯絡陳老師|Discuss this topic with Dr. Chen')+' ↗</a>';
 viewer.showModal();viewer.scrollTop=0
}
all('dialog').forEach(d=>{d.querySelector('.dismiss').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()}})
const student=[
['silver','2026','綠點子國際發明暨設計競賽|Green Idea International Invention & Design Competition','銀牌|Silver Medal'],
['bronze','2026','綠點子國際發明暨設計競賽|Green Idea International Invention & Design Competition','銅牌|Bronze Medal'],
['third','2026','USR 智慧醫護創新科技全國應用大賽|USR National Smart Care Competition','第三名|Third Place'],
['merit','2026','USR 智慧醫護創新科技全國應用大賽|USR National Smart Care Competition','佳作|Honorable Mention'],
['merit','2025','智慧永續循環專題競賽|Smart Sustainability Project Competition','優選|Merit Award']];
const awards=[
['2023','斐陶斐榮譽學會榮譽會員（國立中興大學）|Phi Tau Phi Honor Society, Honorary Member (National Chung Hsing University)'],
['2023','台灣創新技術博覽會 Best Exhibit Award|Taiwan Innotech Expo, Best Exhibit Award'],
['2023','創新發明應用研討會 最佳論文獎|Conference on Applications of Innovation & Invention, Best Paper Award'],
['2021','資訊工業策進會 Professional Excellence Award|Institute for Information Industry, Professional Excellence Award'],
['2021','台灣創新技術博覽會 銀牌|Taiwan Innotech Expo, Silver Medal'],
['2020','台灣創新技術博覽會 金牌|Taiwan Innotech Expo, Gold Medal'],
['2020','中國電機工程學會 優秀青年電機工程師獎|Chinese Institute of Electrical Engineering, Outstanding Youth Engineer Award']];
const medal=k=>'<svg class="medal '+k+'" viewBox="0 0 64 76" aria-hidden="true"><path class="ribbon" d="M18 2h12l6 24-13 6zM46 2H34l-6 24 13 6z"/><circle cx="32" cy="48" r="24"/><circle class="ring" cx="32" cy="48" r="18.5"/>'+(k==='merit'?'<path class="mark" d="m32 36 3.6 7.6 8.3 1.1-6.1 5.8 1.5 8.3-7.3-4-7.3 4 1.5-8.3-6.1-5.8 8.3-1.1z"/>':'<text x="32" y="56.500">'+(k==='silver'?2:3)+'</text>')+'</svg>';
function honors(){
 $('#moreawards').innerHTML='<h3>'+t('學生獲獎|Student awards')+'</h3><div class="medals">'+student.map(([k,y,name,prize])=>'<div>'+medal(k)+'<b>'+t(prize)+'</b><span>'+t(name)+'</span><small>'+y+'</small></div>').join('')+'</div><h3>'+t('個人與團隊|Individual and team honors')+'</h3><ul class="honorlist">'+awards.map(([y,name])=>'<li><small>'+y+'</small>'+t(name)+'</li>').join('')+'</ul>'
}
work[0].push(
['2026 · Journal of Information Science and Engineering · Accepted','Efficient Component Counting Framework Based on Connected Component–Driven Minimum Bounding Rectangle Generation'],
['2025 · Mobile Networks and Applications','An Anomaly Detection Mechanism Based on Multiscale Frequency Features for Transient Signals'],
['2025 · Electronics','Private 5G and AIoT in Smart Agriculture: A Case Study of Black Fungus Cultivation'],
['2025 · Sensors and Materials','Enhancing YOLOv8 by Adding Global Attention Mechanism to Identify Targets in Complex Backgrounds'],
['2023 · Sensors and Materials','Time-series-based Equipment Failure Diagnosis Mechanism in the Context of Minority Failure Samples'],
['2023 · International Journal of Applied Science and Engineering','An Automated Optical Shelf Welding Pre-inspection System'],
['2022 · Applied Sciences','Designing a Hybrid Equipment-Failure Diagnosis Mechanism under Mixed-Type Data with Limited Failure Samples']);
work[1].splice(2,0,
['2023 · 創新發明應用研討會 · Best Paper Award','從不平衡資料預測故障事件|Fault prediction from imbalanced observations'],
['2021 · IEEE/ACIS SNPD','Pipeline Manager 半自動資料流程分析架構|Pipeline Manager for semi-automated dataflow analysis']);
work[2].push(
['2025–2026 · 國科會 · 計畫主持人|2025–2026 · NSTC · Principal Investigator','自動焊接品質的 AI 檢測與預測平台|AI for automated weld quality inspection and prediction'],
['2025 · 欣上原 · 計畫主持人|2025 · 欣上原 · Principal Investigator','噴膠工區的半自動化與流程改善|Semi-automation and process improvement for adhesive spraying'],
['2024 · 經濟部技術司 · 協同主持人|2024 · Ministry of Economic Affairs · Co-PI','以自適應 AI 支援生產決策|Adaptive AI for production decisions'],
['2023–2024 · 益張實業 · 計畫主持人|2023–2024 · 益張實業 · Principal Investigator','關鍵製程報工及人機協作優化|Production reporting and human–machine coordination'],
['2023 · 經濟部技術司 · 協同主持人|2023 · Ministry of Economic Affairs · Co-PI','韌性生產決策支援系統開發與應用（第二年）|Decision support for resilient production, year two'],
['2022 · 經濟部技術司 · 分項主持人|2022 · Ministry of Economic Affairs · Subproject Lead','韌性生產決策支援系統開發與應用（第一年）|Decision support for resilient production, year one'],
['2021 · 經濟部技術司 · 分項主持人|2021 · Ministry of Economic Affairs · Subproject Lead','智慧製造品質決策支援技術（第四年）|Decision support for manufacturing quality, year four']);
const patents=['診斷模型最佳化方法與系統|Automated optimization of diagnostic models','建立預測模型並監測產品品質|Predictive modeling and product quality monitoring','振動設備的運轉狀態評估|Assessing operating conditions of vibrating equipment','診斷設備及方法|Diagnostic device and method','排程方法與系統|Scheduling method and system','加工設備的用電量估算|Estimating electricity use in machining','工具機的耗電量預測|Predicting machine tool energy consumption'];
work[3]=[['2023 · TW202312042A',0],['2023 · CN115775037A',0],['2023 · US20230076967A1',0],['2022 · CN112926760B',1],['2022 · CN114492498A',2],['2022 · TW I789641',2],['2020 · TW I709054',1],['2019 · CN 3402576',3],['2018 · CN108121306A',4],['2018 · TW I616827B',4],['2017 · CN106611233A',5],['2017 · TW I580145',5],['2017 · TW I571716',3],['2016 · TW I571820',6],['2016 · CN105574058A',6]].map(([meta,i])=>[meta,patents[i]]);
const byline=["Cheng-Hui Chen, Zi-En Huang, Yu-Huei Cho, and Chen-Kun Tsung*","Chen-Kun Tsung, Cheng-Hui Chen*, and Hsiao-Yu Wang*","Ming-Te Chen, Cheng-Hui Chen*, Yu-Min Tu, and Yi-Ying Chang","Chuan-Kang Liu, Wei-Jyun Wang, Shin-Yu Liu, Cheng-Hui Chen, Shao-Wei Chu, Fu-Hsing Wu, Ching-Tung Peng, Chuen-Horng Lin, Mao-Hsiang Chan, Jiunn-Lin Wu, and Ruey-Feng Chang","Hsiao-Yu Wang and Cheng-Hui Chen*","Cheng-Hui Chen, Wei-Han Kuo, and Hsiao-Yu Wang*","Ming-Te Chen*, Cheng-Hui Chen, Chun-Ting Lin, and Yi-Ying Chang","Cheng-Hui Chen, Yung-Kuan Chan*, and Shyr-Shen Yu","Cheng-Hui Chen, Zi-Yi Lim*, Hsien-Chou Liao, Bo-Yin Cai, and Ci-Yi Lai","Cheng-Hui Chen, Chen-Kun Tsung*, and Shyr-Shen Yu"];
function journals(list){
 return list.map(([meta,title],n)=>{
 return '<article class="row" tabindex="-1" id="journal-'+n+'"><small>'+meta+'</small><b lang="en">'+title+'</b><div class="authors">'+byline[n].replace(/Cheng-Hui Chen\*?/,'<strong>$&</strong>')+'</div></article>'
 }).join('')
}
function setFilter(i,full=false){
 filter=i;expanded=full;all('#filters button').forEach((el,j)=>el.setAttribute('aria-pressed',j===i));
 const list=work[i],label=expanded?t('收合清單|Show less'):t('查看全部 '+list.length+' 筆|Show all '+list.length);
 $('#papers').innerHTML=(i===0?'<p class="note">'+t('* 通訊作者|* Corresponding author')+'</p>':i===3?'<p class="note">'+t('含專利申請公開與核准紀錄，依地區分列。|Includes published applications and granted patents by jurisdiction.')+'</p>':'')+(i===0?journals:rows)(expanded?list:list.slice(0,3))+'<button class="more" aria-expanded="'+expanded+'">'+label+'</button>';
 $('.more').onclick=()=>{let wasOpen=expanded;setFilter(filter,!wasOpen);if(wasOpen)$('#work').scrollIntoView({block:'start'});else all('#papers .row')[3]?.scrollIntoView({block:'nearest'})}
}
function tabs(id,list,fn){$(id).innerHTML=list.map(s=>'<button>'+t(s)+'</button>').join('');all(id+' button').forEach((el,i)=>el.onclick=()=>fn(i))}
function asks(){
 const mail=(subject,body)=>'mailto:chchen@ncut.edu.tw?subject='+encodeURIComponent(t(subject))+'&body='+encodeURIComponent(t(body));
 $('#asks').innerHTML='<a href="'+mail('想加入 ISPR Lab|Joining ISPR Lab','陳老師您好，\n\n我想了解專題或研究所的加入方式。\n\n系級：\n感興趣的方向：\n做過的作品：\n|Dear Professor Chen,\n\nI would like to learn about joining the lab.\n\nProgram and year: \nInterests: \nPast work: \n')+'">'+t('我是學生，想加入|I am a student')+'</a><a href="'+mail('產學合作洽詢|Industry collaboration','陳老師您好，\n\n我們想洽談合作。\n\n公司：\n想解決的問題：\n目前的設備或資料：\n|Dear Professor Chen,\n\nWe would like to discuss a collaboration.\n\nCompany: \nProblem to solve: \nEquipment or data available: \n')+'">'+t('我是企業，想合作|I represent a company')+'</a>'
}
function render(){
 document.documentElement.lang=en?'en':'zh-Hant';$('#lang').textContent=en?'繁中':'EN';all('[data-t]').forEach(el=>el.textContent=t(el.dataset.t));
 drawGallery();tabs('#filters',groups,setFilter);setFilter(filter,expanded);
 honors();asks();window.translateGame?.();window.updateControls?.();window.refreshMode?.()
}
$('#lang').onclick=()=>{en=!en;render()};render()
