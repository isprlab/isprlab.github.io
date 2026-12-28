'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
let en=false;
const t=s=>s.split('|')[+en]||s.split('|')[0];

/* ---------- 內容 ---------- */
// 四大領域：[圖片, 中文, 英文, 介紹段落]
const topics=[
['traffic','影像處理與辨識','Computer Vision',[
'影像裡的目標常常彼此遮擋，大小差很多，背景也很雜亂。我們研究如何在這樣的畫面中找出物件，並判斷它們的類別。|Targets in real images overlap, vary widely in size and sit against cluttered backgrounds. We study how to locate and classify them.',
'研究範圍包括微小目標偵測、密集物件計數、外觀相近物件的分級，以及反光表面的瑕疵檢測。|Our work covers tiny object detection, dense object counting, grading of visually similar items and defect inspection on reflective surfaces.']],
['plant','智慧製造','Smart Manufacturing',[
'產線上的瑕疵往往很小，又受到反光和表面紋路干擾。我們結合機器視覺與設備監測，找出產品瑕疵，也掌握製程狀態的變化。|Defects on a production line are often small and masked by glare or surface texture. We combine machine vision with equipment monitoring to find them and to follow changes in the process.',
'做法包括表面瑕疵檢測、從用電特徵判斷機台狀態，以及為數位雙生提供即時資料。|Methods include surface inspection, recognizing machine states from power use, and supplying live data to digital twins.']],
['signal','訊號處理與預測','Signal Processing',[
'機台異常往往只出現在很短的時間。我們從振動、電力和熱影像等訊號，研究如何及早發現。|Machine faults often appear only briefly. We use vibration, power and thermal signals to detect them early.',
'重點是故障資料很少的時候，怎麼用時間序列與頻率特徵，把短暫的異常和正常運轉分開。|A central question is how to separate brief anomalies from normal operation with time series and frequency features when few fault examples exist.']],
['iot','物聯網與機電整合','IoT & Mechatronics',[
'從現場感測、設備連線到雲端看板，我們研究如何整合機台狀態、報工及派工資訊。|Our work connects sensors and equipment with cloud dashboards to bring together machine status, production reporting and work dispatch.',
'也研究運算該放在現場還是雲端，讓系統在網路不穩或資源有限時仍能反應。|We also study what should run on site and what in the cloud, so that systems keep responding when networks are unstable or resources are limited.']]];

// 首頁手臂的四個模式（robot.js 使用）
const investigations=['影像辨識|Computer Vision','智慧製造|Smart Manufacturing','訊號處理|Signal Processing','邊雲協同|Edge–Cloud Computing'];
const captions=[
'零件移動時，外圈和中心孔同時被追蹤。|The outer ring and center hole are tracked together as the part moves.',
'手臂取料、搬運、待機，用電曲線各有不同的樣子。|Picking, moving and idling each leave a different shape in the power curve.',
'馬達振動出現短暫尖峰時，波形上立刻看得出來。|A brief spike in motor vibration shows up in the waveform at once.',
'網路中斷時，推論留在產線端繼續執行。|When connectivity drops, inference keeps running on the production line.'];

// 期刊論文：[年份, 期刊, 題目, 作者]，* 為通訊作者
const papers=[
["2026", "Internet of Things", "MIST: A Resource-Aware Edge-Cloud Collaborative Framework for IoT-Enabled Continuous Micro-Affective Monitoring", "Cheng-Hui Chen, Zi-En Huang, Yu-Huei Cho, and Chen-Kun Tsung*", "SCIE Q1 (31/266) · IF 7.1"],
["2026", "Electronics", "Power-Aware State Recognition for Digital Twins: Non-Intrusive Industrial Monitoring of Solder Paste Printers", "Chen-Kun Tsung, Cheng-Hui Chen*, and Hsiao-Yu Wang*", "SCIE Q2"],
["2026", "Sensors and Materials · Accepted", "A Selective Kernel Attention Framework for Tiny Bee Detection in Agricultural Monitoring", "Ming-Te Chen, Cheng-Hui Chen*, Yu-Min Tu, and Yi-Ying Chang", "SCIE"],
["2026", "Journal of Information Science and Engineering · Accepted", "Efficient Component Counting Framework Based on Connected Component–Driven Minimum Bounding Rectangle Generation", "Chuan-Kang Liu, Wei-Jyun Wang, Shin-Yu Liu, Cheng-Hui Chen, Shao-Wei Chu, Fu-Hsing Wu, Ching-Tung Peng, Chuen-Horng Lin, Mao-Hsiang Chan, Jiunn-Lin Wu, and Ruey-Feng Chang", "SCIE"],
["2025", "Mobile Networks and Applications", "An Anomaly Detection Mechanism Based on Multiscale Frequency Features for Transient Signals", "Hsiao-Yu Wang and Cheng-Hui Chen*", "SCIE Q3"],
["2025", "Electronics", "Private 5G and AIoT in Smart Agriculture: A Case Study of Black Fungus Cultivation", "Cheng-Hui Chen, Wei-Han Kuo, and Hsiao-Yu Wang*", "SCIE Q2"],
["2025", "Sensors and Materials", "Enhancing YOLOv8 by Adding Global Attention Mechanism to Identify Targets in Complex Backgrounds", "Ming-Te Chen*, Cheng-Hui Chen, Chun-Ting Lin, and Yi-Ying Chang", "SCIE"],
["2023", "Sensors and Materials", "Time-series-based Equipment Failure Diagnosis Mechanism in the Context of Minority Failure Samples", "Cheng-Hui Chen, Yung-Kuan Chan*, and Shyr-Shen Yu", "SCIE"],
["2023", "International Journal of Applied Science and Engineering", "An Automated Optical Shelf Welding Pre-inspection System", "Cheng-Hui Chen, Zi-Yi Lim*, Hsien-Chou Liao, Bo-Yin Cai, and Ci-Yi Lai"],
["2022", "Applied Sciences", "Designing a Hybrid Equipment-Failure Diagnosis Mechanism under Mixed-Type Data with Limited Failure Samples", "Cheng-Hui Chen, Chen-Kun Tsung*, and Shyr-Shen Yu", "SCIE Q2"]];

// 研究計畫：[期間, 計畫名稱, 委託單位, 角色]
const PI='計畫主持人|Principal Investigator',CO='協同主持人|Co-Principal Investigator',SUB='分項主持人|Subproject Lead',NSTC='國科會|NSTC',MOEA='經濟部技術司|Ministry of Economic Affairs';
const projects=[
['2026/08–2027/07','基於深度學習之即時杜蘭小麥細粒度分級與異物辨識雙階段決策平台設計與研究|Two-stage deep learning for real-time durum wheat grading and foreign object detection',NSTC,PI],
['2026/06–2027/05','鋁擠型材影像檢測系統開發計畫|Vision inspection system for extruded aluminum profiles','富聿工業',PI],
['2025/12–2026/12','農產品加工影像辨識與品質檢測計畫|Visual recognition and quality inspection in agricultural processing','頡亨資訊',PI],
['2025/03–2026/05','應用人工智慧於自動焊接品質檢測與預測平台之研究與設計|AI platform for automated weld quality inspection and prediction',NSTC,PI],
['2025/01–2025/04','人工生產轉（半）自動化生產輔導之現有噴膠工區改善計畫|Semi-automation and process improvement for adhesive spraying','欣上原',PI],
['2024/01–2024/07','自適應人工智慧生產決策技術計畫|Adaptive AI for production decisions',MOEA,CO],
['2023/06–2024/06','關鍵製程報工系統暨人機優化|Production reporting and human–machine optimization for key processes','益張實業',PI],
['2023/01–2023/12','韌性生產決策支援系統開發與應用計畫（2/4）|Decision support for resilient production (2/4)',MOEA,CO],
['2022/01–2022/12','韌性生產決策支援系統開發與應用計畫（1/4）|Decision support for resilient production (1/4)',MOEA,SUB],
['2021','智慧生產品質決策支援應用技術計畫（4/4）|Decision support for smart production quality (4/4)',MOEA,SUB]];

// 專利：同一技術在各國的申請合併成一列
const patents=[
['2023','診斷模型的自動優化方法及自動優化系統|Automatic optimization method and system for diagnosis models',['TW202312042A','CN115775037A','US20230076967A1']],
['2020–2022','預測模型的建立裝置、建立方法與產品品質監控系統|Device and method for building prediction models, and product quality monitoring system',['TW I709054','CN112926760B']],
['2022','用於評估振動設備的運作狀態的裝置及方法|Device and method for assessing the operating state of vibrating equipment',['TW I789641','CN114492498A']],
['2017–2019','診斷裝置及診斷方法|Diagnostic device and method',['TW I571716','CN 3402576']],
['2018','排程系統及方法|Scheduling system and method',['TW I616827','CN108121306A']],
['2017','適用於加工機台之用電量預估系統與用電量預估方法|System and method for estimating the electricity use of processing machines',['TW I580145','CN106611233A']],
['2016','工具機耗電量預測系統與方法|System and method for predicting machine tool power consumption',['TW I571820','CN105574058A']]];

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

// 經歷：[期間, 單位, 職稱, 說明, 類別]
const career=[
['2024/08–|2024/08–','國立勤益科技大學|National Chin-Yi University of Technology','資訊工程系 助理教授，兼研究發展處實習就業組組長|Assistant Professor, CSIE; Director, Internship and Employment Section','','學界|Academia'],
['至 2024/07|Until 2024/07','財團法人資訊工業策進會|Institute for Information Industry (III)','綠色製程科技中心 組長|Section Manager, Green Process Technology Center','帶領團隊執行經濟部技術司等計畫，協助製造業改善產品品質與設備穩定。|Led teams on Ministry of Economic Affairs projects that helped manufacturers improve product quality and equipment stability.','產業研發|Industry R&D'],
['合聘|Joint appointment','國立虎尾科技大學|National Formosa University','合聘研究員|Joint Research Fellow','','學界|Academia'],
['2014/05 起|From 2014/05','財團法人資訊工業策進會|Institute for Information Industry (III)','中區產業中心 技術經理、資深工程師|Technical Manager and Senior Engineer, Central Taiwan Industry Center','','產業研發|Industry R&D'],
['資策會之前|Before III','台灣大哥大|Taiwan Mobile','帳務技術處 資深工程師|Senior Engineer, Billing Technology Division','負責帳務系統的開發與維運。|Developed and maintained billing systems.','業界|Industry']];

/* ---------- 畫面 ---------- */
function menu(show){$('header').classList.toggle('show',show);$('#menu').setAttribute('aria-expanded',show)}
$('#menu').onclick=()=>menu(!$('header').classList.contains('show'));
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});

const viewer=$('#detail');
viewer.querySelector('.dismiss').onclick=()=>viewer.close();viewer.onclick=e=>{if(e.target===viewer)viewer.close()};
function field(i){
 const [k,zh,eng,copy]=topics[i];$('#large').innerHTML='<img src="'+k+'.png" alt="">';
 $('#areaEn').textContent=en?zh:eng;$('#areaTitle').textContent=en?eng:zh;$('#areaCopy').innerHTML=copy.map(p=>'<p>'+t(p)+'</p>').join('');
 viewer.showModal();viewer.scrollTop=0
}
function drawGallery(){
 $('#gallery').innerHTML=topics.map(([k,zh,eng],i)=>'<button class="project" style="--index:'+i+'"><span class="thumb"><span class="pic" style="background-image:url('+k+'.png)"></span></span><strong>'+eng+'</strong><span class="en">'+(en?'':zh)+'</span></button>').join('');
 all('.project').forEach((b,i)=>b.onclick=()=>field(i))
}
// 清單先列 5 筆，其餘按鈕展開
const open=new Set();
function list(id,items,row,unit){
 const box=$(id),full=open.has(id)||items.length<=7;
 box.innerHTML=(full?items:items.slice(0,5)).map(row).join('')+(items.length>7?'<button class="more" aria-expanded="'+full+'">'+(full?t('收合|Show less'):t('查看全部 '+items.length+' '+unit+'|Show all '+items.length))+'</button>':'');
 const b=box.querySelector('.more');if(b)b.onclick=()=>{if(open.has(id))open.delete(id);else open.add(id);list(id,items,row,unit);if(!open.has(id))box.closest('section').scrollIntoView({block:'start'})}
}
function lists(){
 list('#papers',papers,([year,journal,title,authors,index])=>'<article class="row"><small>'+year+' · '+journal+(index?' <em class="idx'+(index.includes('Q1')?' top':'')+'">'+index+'</em>':'')+'</small><b lang="en">'+title+'</b><div class="authors">'+authors.replace(/Cheng-Hui Chen\*?/,'<strong>$&</strong>')+'</div></article>','篇');
 list('#projects',projects,([time,title,by,role])=>'<div class="line"><small>'+time+'</small><b>'+t(title)+'</b><span><i>'+t(by)+'</i><i>'+t(role)+'</i></span></div>','件');
 list('#patents',patents,([year,title,ids])=>'<div class="line"><small>'+year+'</small><b>'+t(title)+'</b><span>'+ids.map(n=>'<i>'+n+'</i>').join('')+'</span></div>','件')
}
function careers(){
 $('#career').innerHTML=career.map(([time,org,role,note,tag])=>'<li><small>'+t(time)+'</small><div><b>'+t(org)+'</b><span>'+t(role)+'</span>'+(note?'<p>'+t(note)+'</p>':'')+'</div><em class="'+(tag.startsWith('學界')?'':'work')+'">'+t(tag)+'</em></li>').join('')
}
function honors(){
 $('#medals').innerHTML=student.map(([k,y,name,prize])=>'<div>'+medal(k)+'<b>'+t(prize)+'</b><span>'+t(name)+'</span><small>'+y+'</small></div>').join('');
 $('#awards').innerHTML=awards.map(([y,name])=>'<li><small>'+y+'</small>'+t(name)+'</li>').join('')
}
function asks(){
 const mail=(subject,body)=>'mailto:chchen@ncut.edu.tw?subject='+encodeURIComponent(t(subject))+'&body='+encodeURIComponent(t(body));
 $('#asks').innerHTML='<a href="'+mail('想加入 ISPR Lab|Joining ISPR Lab','陳老師您好，\n\n我想了解專題或研究所的加入方式。\n\n系級：\n感興趣的方向：\n做過的作品：\n|Dear Professor Chen,\n\nI would like to learn about joining the lab.\n\nProgram and year: \nInterests: \nPast work: \n')+'">'+t('我是學生，想加入|I am a student')+'</a><a href="'+mail('產學合作洽詢|Industry collaboration','陳老師您好，\n\n我們想洽談合作。\n\n公司：\n想解決的問題：\n目前的設備或資料：\n|Dear Professor Chen,\n\nWe would like to discuss a collaboration.\n\nCompany: \nProblem to solve: \nEquipment or data available: \n')+'">'+t('我是企業，想合作|I represent a company')+'</a>'
}
function render(){
 document.documentElement.lang=en?'en':'zh-Hant';$('#lang').textContent=en?'繁中':'EN';all('[data-t]').forEach(el=>el.textContent=t(el.dataset.t));
 drawGallery();careers();lists();honors();asks();window.translateGame?.();window.updateControls?.();window.refreshMode?.()
}
$('#lang').onclick=()=>{en=!en;render()};render();
