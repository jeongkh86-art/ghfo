/* 공용 동작 — 메뉴, 글자 크게, FAQ 탭, 폼(보내지 않음), 챗봇 모형(미리 쓴 답만) · 바깥 호출 0 */
(function(){
var FAQ=[{"q":"가업상속공제는 얼마까지 받을 수 있나요?","a":"피상속인이 10년 이상 경영한 중소기업 등의 가업상속 재산가액을 공제하며, 한도는 경영기간 10년 이상 20년 미만 300억원, 20년 이상 30년 미만 400억원, 30년 이상 600억원입니다. 직전 3개 연도 매출액 평균 5천억원 이상 기업은 제외됩니다. (상속세 및 증여세법 제18조의2 제1항)","c":"가업승계"},{"q":"가업상속공제를 받은 뒤에도 지켜야 할 것이 있나요?","a":"있습니다. 상속개시일부터 5년 안에 정당한 사유 없이 가업용 자산 처분, 가업 미종사, 지분 감소 등에 해당하면 공제받은 금액에 일정 비율을 곱해 상속세가 다시 부과됩니다. (상속세 및 증여세법 제18조의2 제5항)","c":"가업승계"},{"q":"살아 있을 때 회사 주식을 자녀에게 넘기는 특례가 있나요?","a":"가업승계 증여세 과세특례가 있습니다. 18세 이상 자녀가 60세 이상 부모로부터 가업 주식을 증여받아 승계하면, 가업자산상당액에서 10억원을 공제하고 10%(과세표준 120억원 초과분은 20%) 세율을 적용합니다. 한도는 부모 경영기간에 따라 300억원, 400억원, 600억원입니다. (조세특례제한법 제30조의6 제1항)","c":"가업승계"},{"q":"가업상속공제와 증여세 과세특례 중 무엇이 유리한가요?","a":"회사 주식 가치 추이, 다른 상속재산, 사후관리 요건을 지킬 수 있는지에 따라 달라집니다. 같은 자료로 두 방법과 일반 증여의 가족 전체 총세금을 한 표로 비교해 드립니다.","c":"가업승계"},{"q":"승계 준비는 언제 시작하는 것이 좋나요?","a":"요건에 경영기간, 지분 보유, 가업 종사 기간이 걸려 있어 미리 점검할수록 선택지가 넓어집니다. 회사 주식 평가부터 먼저 해 보시기를 권합니다.","c":"가업승계"},{"q":"상속세·증여세 세율은 어떻게 되나요?","a":"과세표준 1억원 이하 10%, 5억원 이하 20%, 10억원 이하 30%, 30억원 이하 40%, 30억원 초과 50%의 누진세율입니다. 증여세도 같은 세율을 씁니다. (상속세 및 증여세법 제26조, 제56조)","c":"상속·증여"},{"q":"자녀에게 세금 없이 증여할 수 있는 금액이 있나요?","a":"증여재산 공제가 있습니다. 10년 합계로 배우자 6억원, 직계존속으로부터 5천만원(미성년자 2천만원), 직계비속으로부터 5천만원, 그 밖의 4촌 이내 혈족·3촌 이내 인척 1천만원입니다. (상속세 및 증여세법 제53조)","c":"상속·증여"},{"q":"예전에 한 증여도 다시 합쳐지나요?","a":"증여세는 같은 사람(직계존속이면 그 배우자 포함)에게 10년 안에 받은 증여재산을 합쳐 계산합니다. 상속세는 상속개시일 전 10년 안에 상속인에게, 5년 안에 상속인이 아닌 사람에게 준 증여재산을 상속재산에 더합니다. (상속세 및 증여세법 제47조 제2항, 제13조 제1항)","c":"상속·증여"},{"q":"상속세 신고는 언제까지 해야 하나요?","a":"상속개시일이 속하는 달의 말일부터 6개월 안입니다. 피상속인이나 상속인이 외국에 주소를 둔 경우 9개월입니다. (상속세 및 증여세법 제67조 제1항, 제4항)","c":"상속·증여"},{"q":"증여세 신고 기한은요?","a":"증여받은 날이 속하는 달의 말일부터 3개월 안입니다. (상속세 및 증여세법 제68조 제1항)","c":"상속·증여"},{"q":"상속공제는 기본으로 얼마인가요?","a":"거주자의 사망으로 상속이 개시되면 기초공제와 그 밖의 인적공제 합계와 5억원 중 큰 금액을 일괄공제로 받을 수 있습니다. 배우자가 단독 상속하면 일괄공제를 쓸 수 없습니다. (상속세 및 증여세법 제21조)","c":"상속·증여"},{"q":"배우자 상속공제는 얼마까지인가요?","a":"배우자가 실제 상속받은 금액을 법정상속분 등으로 계산한 한도와 30억원 중 작은 금액까지 공제합니다. 배우자상속재산분할기한까지 분할해야 합니다. (상속세 및 증여세법 제19조 제1항, 제2항)","c":"상속·증여"},{"q":"상속·증여할 재산은 어떤 값으로 평가하나요?","a":"상속개시일 또는 증여일 현재의 시가가 원칙이고, 시가를 알기 어려우면 법에서 정한 보충적 평가방법으로 평가합니다. (상속세 및 증여세법 제60조 제1항)","c":"비상장주식 평가"},{"q":"비상장주식은 어떻게 평가하나요?","a":"1주당 순손익가치와 순자산가치를 3 : 2로 가중평균합니다. 부동산과다보유법인은 2 : 3입니다. 가중평균액이 순자산가치의 80%보다 낮으면 순자산가치의 80%로 합니다. (상속세 및 증여세법 시행령 제54조 제1항)","c":"비상장주식 평가"},{"q":"평가에 어떤 자료가 필요한가요?","a":"최근 3개 사업연도 재무제표와 세무조정계산서, 주주명부(주식등변동상황명세서), 법인 등기, 회사 보유 부동산 목록입니다.","c":"비상장주식 평가"},{"q":"평가 시점에 따라 주식 가치가 달라지나요?","a":"순손익가치는 최근 3년 순손익의 가중평균이라 이익 흐름과 평가 시점에 따라 값이 달라집니다. 연도별 예상 주식 가치를 함께 보여 드립니다.","c":"비상장주식 평가"},{"q":"개인 임대 부동산을 법인으로 바꾸면 양도소득세가 바로 나오나요?","a":"사업용고정자산을 현물출자하거나 사업 양도·양수 방법으로 법인으로 전환하면 양도소득세 이월과세를 적용받을 수 있습니다. 주택은 제외되며, 새 법인 자본금 요건과 신청 절차가 있습니다. (조세특례제한법 제32조 제1항~제3항)","c":"법인전환"},{"q":"이월과세를 받은 뒤 주의할 점은요?","a":"법인 설립등기일부터 5년 안에 일정한 사유(사업 폐지, 주식 처분 등)가 생기면 이월과세액을 납부해야 합니다. (조세특례제한법 제32조 제5항)","c":"법인전환"},{"q":"법인전환에 드는 비용은 무엇이 있나요?","a":"취득세, 등록면허세, 국민주택채권, 인지세, 각종 수수료 등입니다. 방법(현물출자, 사업 양수도)과 소재지에 따라 달라 함께 계산해 드립니다.","c":"법인전환"},{"q":"법인전환이 상속에도 도움이 되나요?","a":"가족 지분 구조, 법인 주식 평가 방식, 법인 자금 인출 방법에 따라 효과가 달라집니다. 개인 보유와 법인 보유의 총세금을 비교해 판단합니다.","c":"법인전환"},{"q":"부동산을 자녀에게 증여할지 파는 게 나을지 모르겠어요.","a":"증여세·취득세와 양도소득세는 계산 방식이 달라 같은 부동산도 결과가 크게 다릅니다. 증여, 부담부증여, 양수도를 같은 조건으로 비교해 드립니다.","c":"부동산"},{"q":"부담부증여는 무엇인가요?","a":"부동산에 걸린 채무를 받는 사람이 함께 인수하는 증여입니다. 채무 부분은 증여한 사람의 양도로 보아 양도소득세가, 나머지는 증여세가 과세됩니다. (소득세법 제88조 제1호, 상속세 및 증여세법 제47조 제1항)","c":"부동산"},{"q":"부동산은 상속·증여 때 어떤 값으로 평가되나요?","a":"시가가 원칙이며, 매매사례가액·감정가액 등이 시가로 인정될 수 있습니다. 시가가 없으면 공시가격 등 보충적 평가방법을 씁니다. (상속세 및 증여세법 제60조)","c":"부동산"},{"q":"가족끼리 시세보다 싸게 사고팔면 문제가 되나요?","a":"특수관계인 간 저가·고가 거래는 증여세, 양도소득세 부당행위계산, 취득세에서 시가 기준으로 다시 계산될 수 있습니다. 거래 전에 금액을 함께 점검하시기 바랍니다.","c":"부동산"},{"q":"해외에 사는 자녀가 증여를 받으면 공제가 되나요?","a":"증여재산 공제는 거주자가 증여받은 경우에 적용됩니다. 비거주자인 자녀는 공제를 받지 못합니다. (상속세 및 증여세법 제53조 본문)","c":"비거주자"},{"q":"부모님이 해외에 사시다 돌아가셨어요. 상속세 신고 기한이 다른가요?","a":"피상속인이나 상속인이 외국에 주소를 둔 경우 신고 기한은 상속개시일이 속하는 달의 말일부터 9개월입니다. (상속세 및 증여세법 제67조 제4항)","c":"비거주자"},{"q":"비거주자가 사망하면 상속세는 어떻게 되나요?","a":"과세 범위와 공제가 거주자와 다릅니다. 예를 들어 일괄공제·배우자 상속공제는 거주자의 사망에 적용되며, 사전 증여재산 합산도 국내 재산만 합니다. 개별 상담으로 확인해 드립니다. (상속세 및 증여세법 제13조 제2항, 제19조, 제21조)","c":"비거주자"},{"q":"상담은 어떻게 진행되나요?","a":"상담 신청 → 첫 상담(가족, 회사, 재산 현황) → 자료 받기 → 방법별 비교 보고서 설명 → 실행·사후관리 순서입니다.","c":"상담 절차"},{"q":"상담 비용과 보고서 작성 기간은요?","a":"정본 필요 — 비용, 기간 기준표 (확정 뒤 기재)","c":"상담 절차"},{"q":"제 자료는 안전하게 관리되나요?","a":"받은 자료는 상담 목적으로만 쓰며, 고객 동의 없이 외부에 공유하지 않습니다. 개인정보처리방침은 정본 필요 — 원문 확정 뒤 기재.","c":"상담 절차"}];
var nav=document.getElementById('nav'),mb=document.getElementById('menuBtn');
mb.addEventListener('click',function(){var o=nav.classList.toggle('open');mb.setAttribute('aria-expanded',o)});
nav.addEventListener('click',function(e){if(e.target.closest('a')){nav.classList.remove('open');mb.setAttribute('aria-expanded',false)}});
/* 메뉴 v3 — 폴드7 접힘(960 이하)에서 ▾ 단추로 하위 메뉴 펼침 */
[].forEach.call(document.querySelectorAll('#nav .ddt'),function(b){b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();var d=b.parentNode,o=d.classList.toggle('open');b.setAttribute('aria-expanded',o)})});
var big=document.getElementById('bigTxt');try{if(localStorage.getItem('fsBig')==='1')document.body.classList.add('big')}catch(e){}
big.addEventListener('click',function(e){e.preventDefault();var on=document.body.classList.toggle('big');try{localStorage.setItem('fsBig',on?'1':'0')}catch(x){}});
var tabs=document.getElementById('faqTabs');
if(tabs)tabs.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
 [].forEach.call(tabs.children,function(x){x.classList.toggle('on',x===b)});
 [].forEach.call(document.querySelectorAll('#faqList details'),function(d){d.style.display=(!b.dataset.c||d.dataset.c===b.dataset.c)?'':'none'})});
[].forEach.call(document.querySelectorAll('form[data-mock]'),function(f){f.addEventListener('submit',function(e){e.preventDefault();var m=f.querySelector('.formMsg');if(m)m.style.display='block'})});
var sel=document.getElementById('f3');if(sel){var h=decodeURIComponent((location.search.match(/[?&]area=([^&]+)/)||[])[1]||'');if(h)[].forEach.call(sel.options,function(o){if(o.value===h)sel.value=h})}
var cb=document.getElementById('cb'),log=document.getElementById('cbLog'),inp=document.getElementById('cbIn');
function say(t,who,src){var d=document.createElement('div');d.className='m '+who;d.textContent=t;if(src){var s=document.createElement('small');s.textContent=src;d.appendChild(s)}log.appendChild(d);log.scrollTop=log.scrollHeight;return d}
function chips(list){var d=document.createElement('div');d.className='chips';list.forEach(function(f){var b=document.createElement('button');b.type='button';b.textContent=f.q;b.onclick=function(){ask(f.q)};d.appendChild(b)});log.appendChild(d);log.scrollTop=log.scrollHeight}
function bg(t){t=t.replace(/[^가-힣A-Za-z0-9]/g,'');var o={};for(var i=0;i<t.length-1;i++)o[t.substr(i,2)]=1;return Object.keys(o)}
function score(f,w){var s=0,Q=f.q.replace(/\s/g,''),A=(f.c+f.a).replace(/\s/g,'');bg(w.join('')).forEach(function(x){if(Q.indexOf(x)>=0)s+=3;else if(A.indexOf(x)>=0)s+=1});return s}
function ask(q){say(q,'u');var w=q.replace(/[?.,!]/g,' ').split(/\s+/).filter(Boolean),best=FAQ.map(function(f){return{f:f,s:score(f,w)}}).sort(function(a,b){return b.s-a.s});
 if(!best[0].s){say('미리 준비한 답에서 찾지 못했어요. 상담 신청 쪽에 남겨 주세요.','b');return}
 say(best[0].f.a,'b','['+best[0].f.c+'] '+best[0].f.q);var more=best.slice(1,3).filter(function(x){return x.s>0}).map(function(x){return x.f});if(more.length)chips(more)}
var first=true;
document.getElementById('cbBtn').addEventListener('click',function(){cb.classList.toggle('open');if(first){first=false;say('안녕하세요. GH패밀리오피스센터 FAQ 도우미(모형)입니다. 궁금한 것을 적거나 아래를 눌러 보세요.','b');chips([FAQ[0],FAQ[6],FAQ[13]])}if(cb.classList.contains('open'))inp.focus()});
document.getElementById('cbForm').addEventListener('submit',function(e){e.preventDefault();var q=inp.value.trim();if(q){ask(q);inp.value=''}});
})();
/*==홈모션 시작==*/
(function(){
 if(!('IntersectionObserver' in window))return;
 if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 var R=document.documentElement;R.classList.add('mo');
 var each=function(q,f,root){Array.prototype.forEach.call((root||document).querySelectorAll(q),f);};
 /* ① 제목 가림막 : <br> 로 줄 나눔 → 줄마다 가림막 */
 var mask=function(h){if(h.querySelector('.ml'))return;var parts=h.innerHTML.split(/<br\s*\/?>/i);h.innerHTML=parts.map(function(p){return '<span class="ml"><span class="mi">'+p+'</span></span>';}).join('');};
 each('.hero h1',mask);
 var list=[];
 var add=function(el,cls){el.classList.add('rv');if(cls)el.classList.add(cls);list.push(el);};
 var ZOOM=/(^|\s)(card|clink)(\s|$)/,GRID=/(^|\s)(persona|grid\d?|clinks|tl|steps|cards|pgrid|trend|gl)(\s|$)/;
 document.querySelectorAll('main section:not(.hero)').forEach(function(sec){
  var box=sec.querySelector(':scope>.in')||sec;
  Array.prototype.forEach.call(box.children,function(el){
   if(el.matches('h2.H')){mask(el);el.classList.add('mk');list.push(el);return;}
   if(el.classList.contains('proc')){el.classList.add('pr');list.push(el);return;}
   if(el.classList.contains('plans')){Array.prototype.forEach.call(el.children,function(p){add(p);});return;}
   var kids=el.children;
   if(kids.length>=3&&(GRID.test(el.className)||ZOOM.test(kids[0].className||''))){
    Array.prototype.forEach.call(kids,function(k,i){add(k,ZOOM.test(k.className)?'zm':'');k.style.transitionDelay=Math.min(i%4,3)*90+'ms';});
   }else add(el);
  });
 });
 /* ⑥ 절세플랜 그림 = 상자·화살표 차례로 쌓기 */
 each('.plan .pf',function(pf){var i=0;each('.fcap,.fx,.fa,.fh',function(b){b.classList.add('sb');b.style.transitionDelay=Math.min(i++,10)*80+'ms';},pf);list.push(pf);});
 /* ③ 숫자 카운트업 */
 var NUM=[/1,700(?=여)/,/26(?=년 (동안|경력))/,/15(?=년 연속)/,/11(?=개를)/];
 var cus=[];for(var pass=0;pass<4;pass++){var tw=document.createTreeWalker(document.querySelector('main')||document.body,NodeFilter.SHOW_TEXT,null);var tn,todo=[];
 while((tn=tw.nextNode())){if(tn.parentNode.closest('table,script,style,.tbl,.cu'))continue;for(var k=0;k<NUM.length;k++){var m=NUM[k].exec(tn.data);if(m){todo.push([tn,m]);break;}}}
 if(!todo.length)break;todo.forEach(function(t){var n=t[0],m=t[1];var after=n.splitText(m.index);after.splitText(m[0].length);var s=document.createElement('span');s.className='cu';s.setAttribute('data-to',m[0]);s.textContent=m[0];after.parentNode.replaceChild(s,after);cus.push(s);list.push(s);});}
 var count=function(s){var to=+s.getAttribute('data-to').replace(/,/g,''),t0=null,fmt=function(v){return v.toLocaleString('ko-KR');};
  var w=s.getBoundingClientRect().width;s.style.display='inline-block';s.style.minWidth=w+'px';
  var step=function(ts){if(!t0)t0=ts;var p=Math.min(1,(ts-t0)/900),e=1-Math.pow(1-p,3);s.textContent=fmt(Math.round(to*e));if(p<1)requestAnimationFrame(step);else s.textContent=s.getAttribute('data-to');};requestAnimationFrame(step);};
 var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var t=e.target;t.classList.add('on');if(t.classList.contains('cu'))count(t);io.unobserve(t);}});},{rootMargin:'0px 0px -8% 0px',threshold:.05});
 list.forEach(function(el){io.observe(el);});
 setTimeout(function(){list.forEach(function(el){var r=el.getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0&&!el.classList.contains('on')){el.classList.add('on');if(el.classList.contains('cu'))count(el);io.unobserve(el);}});},50);
 addEventListener('beforeprint',function(){list.forEach(function(el){el.classList.add('on');});});
 /* ② 패럴랙스 : 첫 화면 그림, 쪽 머리 그림, 대표 사진 = 글자보다 천천히 */
 var px=[];each('.hero .art,.phd .art',function(el){el.classList.add('px');px.push([el,el.matches('img')?.08:.25]);});
 if(px.length){var busy=false;var run=function(){busy=false;px.forEach(function(a){var el=a[0],r=el.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;var c=(r.top+r.height/2-innerHeight/2);var y=Math.max(0,scrollY)*a[1];el.style.transform='translate3d(0,'+y.toFixed(1)+'px,0)';});};
  addEventListener('scroll',function(){if(!busy){busy=true;requestAnimationFrame(run);}},{passive:true});run();}
 /* ⑦ PC 카드 3D 기울기 */
 if(matchMedia('(hover:hover) and (pointer:fine) and (min-width:961px)').matches){
  each('.card,.clink,.proc .pc',function(c){c.classList.add('tl');
   c.addEventListener('pointermove',function(e){if(c.classList.contains('rv')&&!c.classList.contains('on'))return;var r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.transitionDelay='0ms';c.style.transition='transform .15s ease-out,box-shadow .25s ease';c.style.transform='perspective(800px) rotateX('+(-y*6).toFixed(2)+'deg) rotateY('+(x*6).toFixed(2)+'deg) translateY(-3px)';});
   c.addEventListener('pointerleave',function(){c.style.transform='';});});
 }
})();
/*==홈모션 끝==*/
/*==사례띠 시작==*/
(function(){var bs=document.querySelectorAll('.hcase .cu2');if(!bs.length)return;
 var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;if(rm)return;
 Array.prototype.forEach.call(bs,function(b,i){var to=+b.getAttribute('data-to'),t0=null;b.style.display='inline-block';b.style.minWidth=b.getBoundingClientRect().width+'px';
  setTimeout(function(){var st=function(ts){if(!t0)t0=ts;var p=Math.min(1,(ts-t0)/900),e=1-Math.pow(1-p,3);b.textContent=Math.round(to*e);if(p<1)requestAnimationFrame(st);else b.textContent=b.getAttribute('data-to');};requestAnimationFrame(st);},300+i*150);});
})();
/*==사례띠 끝==*/
/*==업그레이드245 시작==*/
/* 2026-12-01 방문 기록(공개 주소에서만 · 쪽 이름, 들어온 곳 도메인, 화면 폭 구간만 · IP, 쿠키 없음) + 세법 동향 구독, 해지 + 3분 진단 → 상담 신청 채우기
   받는 곳 = 상담 신청과 같은 Apps Script(시트 「방문」「구독」「진단」) · 보내기 실패는 화면에 영향 없음 */
(function(){
var EP='https://script.google.com/macros/s/AKfycbwBZIbWqYeyFvDY0hA8GdZ4aX8tIeJFvhTWTtQeiOow6rFMSk5_s_nZgMrPgOjYpGWF/exec';
var LIVE=location.protocol==='https:'&&location.hostname==='jeongkh86-art.github.io';
function post(d){try{return fetch(EP,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(d)}).then(function(r){return r.ok?r.text():''}).then(function(t){return String(t||'').trim()},function(){return ''})}catch(e){return Promise.resolve('')}}
window.GHFO_POST=post;
/* 1) 쪽 보기 기록 */
try{if(LIVE&&navigator.sendBeacon&&navigator.doNotTrack!=='1'){
 var pg=(location.pathname.split('/').pop()||'index').replace(/\.html?$/,'')||'index',ref='',r=document.referrer;
 if(r){try{var u=new URL(r);ref=u.hostname===location.hostname?'내부':u.protocol+'//'+u.hostname}catch(e){}}
 var w=window.innerWidth,wb=w<=600?'~600':w<=960?'601~960':w<=1440?'961~1440':'1441~';
 navigator.sendBeacon(EP,new Blob([JSON.stringify({t:'view',page:pg,ref:ref,w:wb})],{type:'text/plain;charset=utf-8'}));
}}catch(e){}
function msg(f){var m=f.querySelector('.formMsg');return function(t,ok){m.textContent='';m.style.display='block';m.style.color=ok?'#513528':'#8A2E1E';if(typeof t==='string')m.textContent=t;else m.appendChild(t)}}
function tok(){var a=new Uint8Array(16),s='';(window.crypto||window.msCrypto).getRandomValues(a);for(var i=0;i<a.length;i++)s+=('0'+a[i].toString(16)).slice(-2);return s}
var RE=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;
/* 2) 세법 동향 구독 */
[].forEach.call(document.querySelectorAll('form.subf'),function(f){f.addEventListener('submit',function(e){e.preventDefault();var say=msg(f),em=(f.elements.email.value||'').trim();
 if(!RE.test(em))return say('이메일 주소를 확인해 주세요.');
 if(!f.elements.agree.checked)return say('개인정보 수집·이용에 동의해 주세요.');
 if(f.elements.hp.value)return say('구독 신청이 접수되었습니다.',1);
 var t=tok(),b=f.querySelector('button[type=submit]');b.disabled=true;say('보내는 중입니다…',1);
 post({t:'sub',email:em,agree:true,tok:t,page:location.pathname}).then(function(r){
  if(r==='ok'){var d=document.createElement('span'),a=document.createElement('a');a.href='unsub.html?tok='+t;a.textContent='개인 해지 주소';a.style.cssText='color:#513528;font-weight:700';
   d.appendChild(document.createTextNode('구독 신청이 접수되었습니다. 해지는 메일 아래 「구독 해지」 또는 '));d.appendChild(a);d.appendChild(document.createTextNode('에서 언제든 하실 수 있습니다.'));say(d,1);f.elements.email.value='';f.elements.agree.checked=false}
  else say('지금은 신청을 받지 못했습니다. 잠시 후 다시 눌러 주세요.');b.disabled=false})})});
/* 3) 구독 해지 쪽 */
var uf=document.getElementById('unsubF');if(uf){var usay=msg(uf),tk=(location.search.match(/[?&]tok=([a-zA-Z0-9]{16,64})/)||[])[1];
 function done(r){if(r==='ok')usay('구독을 해지하고 이메일 주소를 지웠습니다.',1);else if(r==='none')usay('구독 중인 주소를 찾지 못했습니다. 이미 해지되었을 수 있습니다.',1);else usay('지금은 해지하지 못했습니다. 잠시 후 다시 해 주세요. 대표 전화 070-7722-1305 로도 해지하실 수 있습니다.')}
 if(tk){usay('해지하는 중입니다…',1);post({t:'unsub',tok:tk}).then(done)}
 uf.addEventListener('submit',function(e){e.preventDefault();var em=(uf.elements.email.value||'').trim();if(!RE.test(em))return usay('이메일 주소를 확인해 주세요.');var b=uf.querySelector('button[type=submit]');b.disabled=true;usay('해지하는 중입니다…',1);post({t:'unsub',email:em}).then(function(r){done(r);b.disabled=false})})}
/* 4) 3분 진단 → 상담 신청서 채우기(같은 탭 안에서만 · sessionStorage) */
var cf=document.getElementById('cf');if(cf){try{var dg=JSON.parse(sessionStorage.getItem('ghfoDiag')||'null');if(dg){sessionStorage.removeItem('ghfoDiag');
 var mm=cf.elements.memo;if(mm&&!mm.value)mm.value=String(dg.memo||'').slice(0,2900);
 [].forEach.call(cf.querySelectorAll('input[name=area]'),function(c){if(c.value===dg.area)c.checked=true});
 [].forEach.call(cf.querySelectorAll('input[name=situ]'),function(c){if(c.value==='법인 오너')c.checked=true});
 var n=document.createElement('p');n.className='dgFill';n.textContent='3분 진단 답을 요청 내용에 채워 두었습니다. 고치셔도 됩니다.';cf.insertBefore(n,cf.firstChild)}}catch(e){}}
/* 5) 첫 화면 청사진에서 고른 길 → 3분 진단 단추 */
var go=document.getElementById('dgMain');if(go)document.addEventListener('click',function(e){var c=e.target.closest&&e.target.closest('.bp-choice');if(!c)return;var k=c.dataset.k;go.href='diag.html?b='+encodeURIComponent(k);go.textContent=k+' 길로 3분 진단 시작 →'});
})();
/*==업그레이드245 끝==*/
