/* 홈페이지 C안 계산기 테마 — 표(MAP)는 홈페이지만들기.js 「C 톤 맞춤」과 같게 · 남색 계열 색을 C안 갈색·금색으로 바꿈(스타일시트·나중에 붙는 style·인라인 style 모두) · 계산 안 건드림 · 2026-11-30 */
(function(){
var f=(location.pathname.split('/').pop()||'').replace(/\.html$/,'');document.documentElement.setAttribute('data-ct',f||'index');
var MAP={'1e3a8a':'513528','1e4fd8':'513528','0b3aa8':'513528','172e6e':'241b14','0a1c4e':'241b14','eef2fb':'f3ebdf','eaf0fd':'f3ebdf','f5f7fa':'fbf7f1','f7f8fa':'fbf7f1','f9fafb':'fbf7f1','e5e7eb':'e4d6c3','e5e8eb':'e4d6c3','d1d5db':'d8c6ae','111827':'241b14','191f28':'241b14','374151':'513528','4e5968':'513528','6b7280':'7a6656','7a848f':'7a6656','6b7684':'7a6656','9aa3ad':'a8927e','e4572e':'b09250','c2410c':'8a6f38','fff1e6':'f7eedc','fdeee8':'f7eedc'};
function hex2rgb(h){return parseInt(h.slice(0,2),16)+', '+parseInt(h.slice(2,4),16)+', '+parseInt(h.slice(4),16)}
var RGB={};Object.keys(MAP).forEach(function(k){RGB[hex2rgb(k)]=hex2rgb(MAP[k])});
var reH=new RegExp('#('+Object.keys(MAP).join('|')+')\\b','gi'),reR=new RegExp('rgb(a?)\\(('+Object.keys(RGB).map(function(s){return s.replace(/ /g,' ?')}).join('|')+')','g');
function fix(v){if(!v||(v.indexOf('#')<0&&v.indexOf('rgb')<0))return v;return v.replace(reH,function(m,h){return '#'+MAP[h.toLowerCase()]}).replace(reR,function(m,a,c){return 'rgb'+a+'('+(RGB[c.replace(/ ?, ?/g,', ')]||c)})}
function fixDecl(st){for(var i=0;i<st.length;i++){var p=st[i],v=st.getPropertyValue(p),n=fix(v);if(n!==v)st.setProperty(p,n,st.getPropertyPriority(p))}}
function walk(rules){for(var i=0;i<rules.length;i++){var r=rules[i];if(r.style)fixDecl(r.style);if(r.cssRules)walk(r.cssRules)}}
var done=new WeakSet();
function sheets(){for(var i=0;i<document.styleSheets.length;i++){var s=document.styleSheets[i];if(done.has(s))continue;try{walk(s.cssRules);done.add(s)}catch(e){}}}
function inl(root){if(!root.querySelectorAll)return;if(root.getAttribute&&root.getAttribute('style'))fixDecl(root.style);var a=root.querySelectorAll('[style]');for(var i=0;i<a.length;i++)fixDecl(a[i].style)}
function eyebrow(){if(f!=='sangsokjeolgam'||document.querySelector('.eyebrow'))return;var h=document.querySelector('h1');if(!h)return;var d=document.createElement('div');d.className='eyebrow';d.innerHTML='세금 계산기 · <span class="ex">상속세 절감</span> · 2026년 기준';h.parentNode.insertBefore(d,h)}
var t=0;function soon(){if(t)return;t=setTimeout(function(){t=0;sheets();inl(document.body||document.documentElement)},30)}
function run(){sheets();if(document.body)inl(document.body);eyebrow()}
run();document.addEventListener('DOMContentLoaded',run);window.addEventListener('load',run);
new MutationObserver(function(ms){var go=false;for(var i=0;i<ms.length;i++){var m=ms[i];if(m.type==='attributes'){var v=m.target.getAttribute('style');if(v&&fix(v)!==v)fixDecl(m.target.style)}else go=true}if(go)soon()}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['style']});
})();
