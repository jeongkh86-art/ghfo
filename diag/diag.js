/* 상속세 3분 진단 (2026-12-02 아빠 「3분진단은 상속세 3분진단이 차라리 나을것 같은데」 · 종전 승계·청산·매각 3갈래 진단을 바꿈)
   질문 = 비상장법인 운영 → 직전 3년 이익 → 회사 자산·부채 → 개인 부동산 → 개인 부채 → 개인 현금·금융자산 → 배우자 → 자녀 수
   결과 = ① 지금 상속세(비상장주식 평가액, 상속재산, 공제, 과세표준, 상속세 · 순자산가치 80% 하한 적용 여부)
          ② 5년마다 상속세 변화(지금, 5, 10, 15, 20년 뒤 · 개인 자산·부채, 비상장주식 평가액 연 3%)
          ③ 10년마다 자녀 1명당 1억 / 5억어치(부동산, 주식) 증여하면 총 세금(증여세 + 상속세)이 기존보다 얼마나 줄어드는지
             (2026-12-02 아빠 「자녀당 5억으로 해 … 10년+1일로 하라고」 · 증여 = 지금부터 10년 하루 간격, 상속 = 직전 증여일부터 10년 하루 뒤 = 「10년 뒤, 20년 뒤, 30년 뒤」 · 그래프 = 아빠가 고른 3번 그래프안)
   숫자 = 이 사이트 세무 계산기(calc/)에 들어 있는 엔진 사본(diag/engine.js)만 — 1주 평가 TaxEngine.valuateShare, 상속세 IGTC.inherit, 증여세 IGTC.gift
   이 파일이 하는 계산 = 엔진에 넣을 값 만들기(억원 → 원, 3% 늘리기, 자녀 수만큼 증여 금액 곱하기, 준 재산 빼기, 10년 이내 날짜 판정)와 엔진 값 더하기·빼기뿐
   바깥으로 보내는 것 = 이메일을 넣고 동의한 사람의 진단 보관 신청뿐 */
(function () {
  var root = document.getElementById('dg'); if (!root) return;
  var E = window.DIAG_ENG || {};
  var TE = E.TaxEngine, IGTC = E.IGTC, ACQ = E.ACQ;   /* 2026-12-04 일꾼 계산기누락맵 — 총 세금에 부동산 취득세(증여 받은 부동산, 상속 받은 부동산) 넣음 · 되돌리기 _구버전/diag_누락맵전_261204.js */
  var EOK = 100000000, Y = (new Date()).getFullYear();
  var SH = 10000, GROW = 1.03, PTS = [0, 5, 10, 15, 20], NS = [10, 20, 30], PLANS = [0, 1 * EOK, 5 * EOK], DAY = 1 / 365;   // PLANS = 자녀 1명당 한 번 증여 금액(2026-12-02 · 종전 = 총액을 자녀 수로 나눔)
  /* 날짜 = { y 년, d 일 } · 3% 늘림 = 날짜 비례(1일 = 1/365년)
     증여 k번째 = 지금부터 10년 하루 간격(0, 10년 1일, 20년 2일 …) → 앞 증여와 10년이 넘어 합산(상증법 §47②) 안 되고 증여재산공제 다시 씀
     상속(그래프 「n년 뒤」) = 직전 증여일부터 10년 하루 뒤(n년 n/10일 뒤) → 상속 전 10년 이내 가산(§13①1호) 안 됨 · 그날 증여는 안 함(상속일 전 증여만)
     10년 이내 = 상속일 − 10년 ≤ 증여일 — 딱 10년(같은 날)은 가산(ISV 「N ≤ 10」과 같음), 10년 + 1일은 가산 안 함 */
  function tY(T) { return T.y + T.d * DAY; }
  function ymd(T) { var d = new Date(); d.setFullYear(d.getFullYear() + T.y); d.setDate(d.getDate() + T.d); return d.toISOString().slice(0, 10); }
  function acqT(o) { if (!ACQ || !(o.price > 0)) return 0; var r = ACQ.calc(o); return r && !r.err ? (r.total10 != null ? r.total10 : r.total) : 0; }   /* 취득세 + 지방교육세 + 농어촌특별세(엔진 total) · 부동산 = 주택 아닌 일반 부동산 가정 */
  function within10(G, I) { return I.y - 10 < G.y || (I.y - 10 === G.y && I.d <= G.d); }
  function giftDate(k) { return { y: 10 * k, d: k }; }
  function inhDate(n, exact) { return { y: n, d: n / 10 - (exact ? 1 : 0) }; }   // exact = 직전 증여일부터 딱 10년(경계 시험용)
  /* 꺾은선 색 = 홈페이지 톤앤매너(site.css 색만 · 2026-12-02 아빠 「톤앤매너가 안맞잖아」) — 세 선은 명도와 선 모양으로 구분
     증여 안 함 = 진갈색 실선 · 1억씩 = 골드 실선 · 5억씩 = 연갈색 점선 · 5년 그래프 = 진갈색 실선 */
  var LN = [{ c: '#513528', t: '#513528', d: '', m: 'f' }, { c: '#B09250', t: '#8A6F38', d: '', m: 'f' }, { c: '#B8A285', t: '#7A6656', d: '6 5', m: 'o' }];
  var PL = ['증여 안 함', '1억씩', '5억씩'], PLL = ['증여 안 함', '자녀 1명당 10년마다 1억씩', '자녀 1명당 10년마다 5억씩'];
  /* 증여 그래프 = 3번 그래프안(2026-12-02 아빠 고름) : 위 = 총 세금 세 선(증여 안 함 진갈색 실선, 1억씩 골드 실선, 5억씩 연갈색 점선 · 세로축 아래 물결 줄임)
     아래 = 「그래서 얼마나 줄어드나」 줄어든 총 세금 두 선(1억씩 골드, 5억씩 갈색) */
  var GL = [{ c: '#241B14', t: '#241B14', d: '' }, { c: '#B09250', t: '#8A6F38', d: '' }, { c: '#A88B72', t: '#7A6656', d: '6 4' }];
  var SL = [{ c: '#B09250', t: '#8A6F38', d: '' }, { c: '#513528', t: '#513528', d: '' }];

  function fl(v) { return Math.floor(+(Math.max(0, +v || 0)).toPrecision(15)); }
  function comma(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function wonFull(v) { v = Math.round(+v || 0); return (v < 0 ? '−' : '') + comma(Math.abs(v)) + '원'; }
  function won(v) {
    var neg = v < 0; v = fl(Math.abs(v)); if (!v) return '0원';
    var s = v >= EOK ? comma((Math.round(v / 1e6) / 100).toFixed(2)) + '억원' : v >= 10000 ? comma(Math.round(v / 10000)) + '만원' : comma(v) + '원';
    return (neg ? '−' : '') + s;
  }
  function short(v) { v = fl(v); if (!v) return '0'; if (v >= EOK) return (Math.round(v / 1e7) / 10).toFixed(1) + '억'; if (v >= 10000) return comma(Math.round(v / 10000)) + '만'; return comma(v); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function eokIn(s) { var x = parseFloat(String(s == null ? '' : s).replace(/[−–]/g, '-').replace(/[,\s억원]/g, '')); return isFinite(x) ? x : 0; }
  function toWon(x) { return Math.round(x * EOK); }
  function gr(v, t) { return Math.round(v * Math.pow(GROW, t)); }

  /* ── 질문 ── k = 'pick'(단추) | 'num'(억원 칸) · skip = 비상장법인 없으면 건너뜀 */
  var QS = [
    { id: 'biz', k: 'pick', q: '비상장법인을 운영 중이신가요?', help: '대표님이 주식을 가진 비상장 회사가 있으면 그 주식도 상속재산이 되어 세법으로 평가합니다. 없으시면 회사 질문은 건너뜁니다.',
      opts: [{ l: '예', v: true }, { l: '아니오', v: false }] },
    { id: 'ni', k: 'num', skip: 1, q: '회사의 직전 3년 이익(당기순이익)은 얼마인가요?', help: '최근 결산부터 1년 전, 2년 전, 3년 전 순서로 넣으세요. 손실이 난 해는 칸 앞 「이익」 단추를 눌러 「손실」로 바꾸세요. 세법은 최근 해에 3, 그다음 2, 그 전 1 비중을 둬 평균을 냅니다.',
      f: [{ id: 'ni1', l: '1년 전(최근 결산)', neg: 1 }, { id: 'ni2', l: '2년 전', neg: 1 }, { id: 'ni3', l: '3년 전', neg: 1 }] },
    { id: 'co', k: 'num', skip: 1, q: '회사의 자산과 부채는 얼마인가요?', help: '최근 재무상태표의 자산 총계와 부채 총계를 넣으세요. 자산에서 부채를 뺀 순자산이 주식 평가에 쓰입니다.',
      f: [{ id: 'ca', l: '회사 자산 총액' }, { id: 'cd', l: '회사 부채 총액' }] },
    { id: 're', k: 'num', q: '보유하고 계신 부동산은 얼마인가요?', help: '대표님 개인 명의 부동산(주택, 상가, 토지 등)의 시가 합계예요. 대략 넣으셔도 됩니다.',
      f: [{ id: 're', l: '개인 부동산 시가 합계' }] },
    { id: 'pd', k: 'num', q: '개인 부채는 얼마인가요?', help: '대표님 개인 명의 대출, 임대보증금 등 갚아야 할 돈의 합계예요. 상속재산에서 빠집니다.',
      f: [{ id: 'pd', l: '개인 부채 합계' }] },
    { id: 'cash', k: 'num', q: '보유하고 계신 현금과 금융자산은 얼마인가요?', help: '예금, 적금, 펀드, 상장주식, 채권 등의 합계예요. 금융재산 상속공제(최대 2억원)를 계산합니다.',
      f: [{ id: 'cash', l: '현금, 금융자산 합계' }] },
    { id: 'sp', k: 'pick', q: '배우자가 계신가요?', help: '배우자가 있으면 배우자 상속공제를 받습니다. 배우자가 법정상속분(배우자 1.5 : 자녀 1)만큼 실제로 상속받는다고 보고 계산합니다(최소 5억원, 한도 30억원).',
      opts: [{ l: '있음', v: true }, { l: '없음', v: false }] },
    { id: 'kids', k: 'pick', q: '자녀는 몇 명인가요?', help: '자녀 수로 인적공제와 일괄공제(5억원) 중 큰 쪽을 고릅니다. 증여 그래프는 자녀 1명당 10년마다 1억원씩, 5억원씩 줄 때를 계산합니다(자녀 2명이면 한 번에 2억원, 10억원).',
      opts: [{ l: '없음', v: 0 }, { l: '1명', v: 1 }, { l: '2명', v: 2 }, { l: '3명', v: 3 }, { l: '4명', v: 4 }, { l: '5명', v: 5 }] }
  ];

  /* ── 계산(엔진 직접 호출) ── A = { biz, ni1, ni2, ni3, ca, cd, re, pd, cash(원), sp, kids } */
  /* 주식 = 지금 평가액 × 1.03^t(2026-12-02 아빠 「주식도 똑같이 3%증가로 바꾸자 실제랑은 조금 다르지만 · 그래야 계산이 쉽게」 · 종전 = 이익, 자산, 부채를 3% 늘려 해마다 다시 평가) */
  function stockAt(A, t) {
    if (!A.biz) return null;
    var v = TE.valuateShare({ shares: SH, netIncomes: [A.ni1, A.ni2, A.ni3], netAsset: A.ca - A.cd, realEstateRatio: 0, isMaxShareholder: true, isSME: true });
    return { value: gr(v.finalValue * SH, t), v0: v.finalValue * SH, income: v.incomePerShare * SH, asset: v.assetPerShare * SH, weighted: v.weightedValue * SH, floor: v.netAssetFloor * SH, floorApplied: !!v.floorApplied, goodwill: Math.round(v.goodwill || 0), method: v.method };
  }
  /* 증여안 G(자녀 1명당 원, 0 = 증여 안 함) · 상속 날짜 T({ y, d } · 숫자면 그해 같은 날) · 증여 = giftDate(0, 1, 2 …) 중 상속일보다 앞선 것 */
  function at(A, T, G) {
    if (typeof T === 'number') T = { y: T, d: 0 };
    var t = tY(T), st = stockAt(A, t), stock = st ? st.value : 0;
    var re = gr(A.re, t), pd = gr(A.pd, t), cash = gr(A.cash, t);
    var gTax = 0, gAcq = 0, reSh = (stock0 => stock0 + A.re > 0 ? A.re / (stock0 + A.re) : 0)(st ? st.v0 : 0), prior = 0, pBase = 0, pTax = 0, shortOf = false, gifts = [], given = 0, stock0 = st ? st.v0 : 0;
    if (G && A.kids > 0) {
      var per = G, tot = per * A.kids;
      for (var k = 0; tY(giftDate(k)) < t; k++) {
        var D = giftDate(k), g = tY(D), add = within10(D, T);
        var avail = gr(stock0 + A.re + A.cash, g) - gifts.reduce(function (s, h) { return s + gr(h.tot, g - h.t); }, 0);
        if (avail < tot) shortOf = true;
        var r = IGTC.gift({ amount: per, rel: 'parent' });
        gTax += r.payable10 * A.kids;
        var reG = Math.round(Math.min(per, Math.max(0, avail) / A.kids) * reSh), aG = acqT({ kind: 'land', cause: 'gift', owner: 'person', metro: '', price: reG, part: reG, date: ymd(D) }) * A.kids; gAcq += aG;   /* 증여한 몫 중 부동산 몫(지금 부동산 : 주식 비율) × 증여 취득세(시가인정액 · 지방세법 §10의2①) */
        if (add) { prior += tot; pBase += r.taxBase * A.kids; pTax += r.calculatedTax * A.kids; }
        gifts.push({ at: D, t: g, tot: tot, per: per, tax: r.payable10 * A.kids, acq: aG, added: add });
        given += gr(tot, t - g);
      }
    }
    /* 증여 재산 = 부동산이나 주식(2026-12-02 아빠 「현금으로만 주는게 아니야 부동산이나 주식으로 주는걸 가정」) → 준 만큼(3% 늘린 값) 부동산, 주식에서 먼저 빼고 모자라면 현금에서 · 모든 재산이 3%로 같이 늘어 어디서 빼도 상속재산 합계는 같음, 금융재산 공제만 지킴 */
    var nc = stock + re, fromNc = Math.min(given, nc);
    if (nc) { var rs = Math.round(fromNc * stock / nc); stock -= rs; re -= fromNc - rs; }
    cash -= given - fromNc;
    var o = { estate: stock + re + cash, debts: pd, spouse: !!A.sp, kids: A.kids, financial: Math.max(0, cash - pd) };
    /* 배우자 = spouseActual 안 넣음 → 엔진이 법정상속분 상당액(배우자 1.5 : 자녀 1)을 실제 받는 금액으로 봄 · 공제 = 최소 5억, 법정상속분 한도, 30억 한도(공개 계산기 「상속세 절감 비교」와 같음 · 2026-12-02 아빠 「법정한도분까지 해야지」) */
    if (prior) { o.prior = prior; o.priorBase = pBase; o.priorTax = pTax; o.priorHeir = prior; }
    var h = IGTC.inherit(o), iAcq = acqT({ kind: 'land', cause: 'inh', price: Math.max(0, re), date: ymd(T) });   /* 상속 받은 부동산 취득세(시가표준액 = 시가 가정 · 상속세 절감 비교 탭 기본값과 같음 · 지방세법 §10의2②1호) */
    return { t: T.y, T: T, G: G, prior: prior, st: st, stock: stock, re: re, cash: cash, pd: pd, h: h, inh: h.payable10, giftTax: gTax, giftAcq: gAcq, inhAcq: iAcq, acq: gAcq + iAcq, total: gTax + h.payable10 + gAcq + iAcq, gifts: gifts, short: shortOf };
  }
  function calc(A) {
    var now = at(A, 0, 0);
    var five = PTS.map(function (t) { return t ? at(A, { y: t, d: 0 }, 0) : now; });
    var gift = A.kids > 0 ? NS.map(function (n) { return PLANS.map(function (G) { return at(A, inhDate(n), G); }); }) : null;
    return { now: now, five: five, gift: gift };
  }

  /* ── 화면 ── */
  var S = { i: 0, a: {}, raw: {} };
  function steps() { return QS.filter(function (q) { return !(q.skip && S.a.biz && S.a.biz.v === false); }); }
  function sgn(id, x) { return S.raw[id + '_m'] ? -Math.abs(x) : x; }   // 손실 단추(2026-12-02 아빠 「고객이 마이너스 넣기 어려우니 앞쪽에 -를 체크」)
  function wonHint(id) { var x = sgn(id, eokIn(S.raw[id])); return S.raw[id] != null && String(S.raw[id]).trim() !== '' ? '= ' + wonFull(toWon(x)) : ''; }
  function render() {
    var qs = steps();
    if (S.i >= qs.length) return renderResult();
    var q = qs[S.i], body;
    if (q.k === 'pick') {
      body = '<div class="dgOpts' + (q.opts.length > 2 ? ' dgOpts3' : '') + '" role="group" aria-label="' + esc(q.q) + '">' + q.opts.map(function (o, j) {
        var on = S.a[q.id] && S.a[q.id].v === o.v; return '<button type="button" class="dgO' + (on ? ' on' : '') + '" data-j="' + j + '">' + esc(o.l) + '</button>'; }).join('') + '</div>';
    } else {
      body = '<div class="dgNums">' + q.f.map(function (f) {
        return '<div class="dgNum"><label for="dg_' + f.id + '">' + esc(f.l) + '</label><div class="dgIn">' + (f.neg ? '<button type="button" class="dgSg' + (S.raw[f.id + '_m'] ? ' m' : '') + '" data-id="' + f.id + '" aria-pressed="' + (S.raw[f.id + '_m'] ? 'true' : 'false') + '" aria-label="' + esc(f.l) + ' 이익 또는 손실">' + (S.raw[f.id + '_m'] ? '− 손실' : '+ 이익') + '</button>' : '') + '<input id="dg_' + f.id + '" data-id="' + f.id + '" type="text" inputmode="decimal" autocomplete="off" placeholder="예) ' + (f.neg ? '3.5' : '12.5') + '" value="' + esc(S.raw[f.id] == null ? '' : S.raw[f.id]) + '"><span>억원</span></div><div class="dgWe" id="we_' + f.id + '">' + esc(wonHint(f.id)) + '</div></div>';
      }).join('') + '</div><p class="dgTip">모르시는 칸은 비워 두시면 0원으로 계산합니다.</p><button type="button" class="btn dgNext">다음 →</button>';
    }
    root.innerHTML = '<div class="dgTop"><span class="dgBr">상속세 3분 진단</span><span class="dgN">질문 ' + (S.i + 1) + ' / ' + qs.length + '</span></div>' +
      '<div class="dgBar"><i style="width:' + Math.round(S.i / qs.length * 100) + '%"></i></div>' +
      '<div class="card dgQ"><h2 class="dgQt">' + esc(q.q) + '</h2>' + body + '<details class="dgHelp"><summary>용어 설명</summary><p>' + esc(q.help) + '</p></details></div>' +
      (S.i ? '<div class="dgNav"><button type="button" class="dgBack">‹ 이전 질문</button></div>' : '');
    if (q.k === 'pick') [].forEach.call(root.querySelectorAll('.dgO'), function (b) { b.onclick = function () { S.a[q.id] = q.opts[+b.dataset.j]; S.i++; render(); top(); }; });
    else {
      [].forEach.call(root.querySelectorAll('.dgIn input'), function (x) {
        x.oninput = function () { S.raw[x.dataset.id] = x.value; document.getElementById('we_' + x.dataset.id).textContent = wonHint(x.dataset.id); };
        x.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); next(); } };
      });
      [].forEach.call(root.querySelectorAll('.dgSg'), function (b) { b.onclick = function () { var id = b.dataset.id, m = S.raw[id + '_m'] = !S.raw[id + '_m']; b.className = 'dgSg' + (m ? ' m' : ''); b.setAttribute('aria-pressed', m ? 'true' : 'false'); b.textContent = m ? '− 손실' : '+ 이익'; document.getElementById('we_' + id).textContent = wonHint(id); }; });
      root.querySelector('.dgNext').onclick = next;
    }
    var bk = root.querySelector('.dgBack'); if (bk) bk.onclick = function () { S.i--; render(); top(); };
    function next() { q.f.forEach(function (f) { var v = toWon(sgn(f.id, eokIn(S.raw[f.id]))); S.a[f.id] = { v: f.neg ? v : Math.max(0, v), l: wonFull(f.neg ? v : Math.max(0, v)) }; }); S.i++; render(); top(); }
  }
  function input() {
    var a = S.a, g = function (k) { return a[k] ? a[k].v : 0; }, biz = !!(a.biz && a.biz.v);
    return { biz: biz, ni1: biz ? g('ni1') : 0, ni2: biz ? g('ni2') : 0, ni3: biz ? g('ni3') : 0, ca: biz ? g('ca') : 0, cd: biz ? g('cd') : 0,
      re: g('re'), pd: g('pd'), cash: g('cash'), sp: !!(a.sp && a.sp.v), kids: a.kids ? a.kids.v : 0 };
  }
  function row(id, k, v, sub, cls) { return '<div class="dgRow' + (cls ? ' ' + cls : '') + '" data-id="' + id + '" data-v="' + Math.round(v) + '"><div class="k">' + esc(k) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div><div class="v">' + (v < 0 ? '−' : '') + won(Math.abs(v)) + '</div></div>'; }
  function renderResult() {
    var A = input(), R;
    try { R = calc(A); } catch (e) { R = null; }
    if (!R) { root.innerHTML = '<div class="card"><p>계산 엔진을 불러오지 못했습니다. 새로 고침 뒤 다시 해 주세요.</p></div>'; return; }
    var n = R.now, h = n.h, st = n.st;
    /* ① 지금 상속세 */
    var rows = '';
    if (st) {
      rows += row('stock', '비상장주식 평가액', st.value, '지분 100%, 순손익가치 3 : 순자산가치 2 가중평균과 순자산가치 80% 중 큰 값');
      rows += '<div class="dgSub">' + row('incV', '순손익가치', st.income, '3년 이익 3 : 2 : 1 가중평균 ÷ 10%') + row('astV', '순자산가치', st.asset, '회사 자산 − 회사 부채' + (st.goodwill > 0 ? ' + 영업권 ' + won(st.goodwill) : '')) + row('wV', '가중평균(3 : 2)', st.weighted, '') + '</div>';
      rows += '<p class="dgFloor" data-floor="' + Math.round(st.floor) + '" data-applied="' + (st.floorApplied ? 1 : 0) + '">순자산가치 80% 하한 : ' + esc(won(st.floor)) + ' — ' + (st.floorApplied ? '적용됨(가중평균이 하한보다 낮아 하한으로 평가)' : st.floor > 0 ? '적용 안 됨(가중평균이 하한 이상)' : '적용 안 됨(순자산가치가 0원 이하)') + '</p>';
    }
    rows += row('estate', '상속재산 합계', h.grossEstate, (st ? '주식 ' + won(n.stock) + ', ' : '') + '부동산 ' + won(n.re) + ', 현금, 금융 ' + won(n.cash));
    rows += row('minus', '− 부채, 장례비용', h.debts + h.funeralDeduction, '개인 부채 ' + won(h.debts) + ', 장례비용 ' + won(h.funeralDeduction) + '(최소 금액)');
    rows += row('ded', '− 상속공제', h.totalDeduction, dedSub(h));
    rows += row('base', '= 과세표준', h.taxBase, '세율 ' + Math.round(h.marginalRate * 100) + '% 구간');
    rows += row('inh', '예상 상속세', h.payable10, '신고세액공제 3% 반영, ' + wonFull(h.payable10), 'big');
    /* ② 5년마다 */
    var tbl = '<table class="dgT"><thead><tr><th></th>' + R.five.map(function (x) { return '<th>' + (x.t ? x.t + '년 뒤' : '지금') + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (st ? '<tr><th>주식 평가액</th>' + R.five.map(function (x) { return '<td>' + short(x.stock) + '</td>'; }).join('') + '</tr>' : '') +
      '<tr><th>상속재산</th>' + R.five.map(function (x) { return '<td>' + short(x.h.grossEstate) + '</td>'; }).join('') + '</tr>' +
      '<tr><th>상속세</th>' + R.five.map(function (x) { return '<td data-t="' + x.t + '">' + short(x.inh) + '</td>'; }).join('') + '</tr></tbody></table>';
    var up = R.five[4].inh - R.five[0].inh;
    /* ③ 10년마다 증여 */
    var gHtml, GX = NS.map(function (n) { return n + '년 뒤'; });
    var leg = function (sts, ls) { return '<div class="dgLeg">' + ls.map(function (l, i) { return '<span><svg width="30" height="12" aria-hidden="true"><line x1="1" y1="6" x2="29" y2="6" stroke="' + sts[i].c + '" stroke-width="3"' + (sts[i].d ? ' stroke-dasharray="' + sts[i].d + '"' : '') + '/></svg>' + l + '</span>'; }).join('') + '</div>'; };
    if (!R.gift) gHtml = '<p class="dgNote">자녀가 없어 계산 안 함</p>';
    else {
      gHtml = leg(GL, PLL) +
        '<div class="dgCh" data-ch="gift" role="img" aria-label="' + esc('10년마다 증여하면 총 세금 : ' + R.gift.map(function (g, gi) { return GX[gi] + ' 상속 ' + g.map(function (x, pi) { return PL[pi] + ' ' + (x.short ? '재산 부족' : won(x.total)); }).join(', '); }).join(' / ')) + '"></div>' +
        '<hr class="dgHr"><h4 class="dgH4">그래서 얼마나 줄어드나</h4><p class="dgCap">증여 안 함 대비 줄어든 총 세금</p>' + leg(SL, PLL.slice(1)) +
        '<div class="dgCh" data-ch="save" role="img" aria-label="' + esc('줄어든 총 세금 : ' + R.gift.map(function (g, gi) { return GX[gi] + ' ' + [1, 2].map(function (pi) { return PL[pi] + ' ' + (g[pi].short ? '재산 부족' : won(g[0].total - g[pi].total)); }).join(', '); }).join(' / ')) + '"></div>' +
        '<table class="dgT dgGt"><thead><tr><th>상속 시점</th>' + PL.map(function (l, pi) { return '<th>' + (pi ? '1명당 ' : '') + l + '</th>'; }).join('') + '</tr></thead><tbody>' +
        R.gift.map(function (g, gi) {
          return '<tr><th>' + GX[gi] + '</th>' + g.map(function (x, pi) {
            if (x.short) return '<td class="dgGc" data-n="' + NS[gi] + '" data-p="' + pi + '" data-short="1"><span class="dgShort">재산 부족</span></td>';
            var d = g[0].total - x.total;
            return '<td class="dgGc" data-n="' + NS[gi] + '" data-p="' + pi + '" data-v="' + x.total + '" data-acq="' + (x.acq || 0) + '" data-gift="' + x.giftTax + '" data-inh="' + x.inh + '" data-prior="' + x.prior + '" data-save="' + d + '" title="' + PL[pi] + ', 증여세 ' + wonFull(x.giftTax) + ' + 상속세 ' + wonFull(x.inh) + '">' + won(x.total) +
              (pi && !g[0].short ? '<em class="' + (d >= 0 ? 'dn' : 'upx') + '">' + won(Math.abs(d)) + (d >= 0 ? ' 줄어듦' : ' 늘어남') + '</em>' : '') + (x.giftTax ? '<small>증여세 ' + won(x.giftTax) + ' 포함</small>' : '') + (x.acq ? '<small>취득세 ' + won(x.acq) + ' 포함</small>' : '') + '</td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody></table>';
    }
    var assume = [
      st ? '비상장주식 = 대표님 1인이 지분 100% 보유, 발행주식 10,000주로 계산(1주 값 원 미만 버림)' : '',
      st ? '회사 = 일반법인(순손익가치 3 : 순자산가치 2), 중소기업(최대주주 할증 없음), 순손익가치 환원율 10%' : '',
      st ? '회사 이익 = 세법상 순손익액으로 봄(실제는 세무조정 뒤 금액), 회사 자산, 부채 = 장부 금액' : '',
      st ? '영업권 = 세법 식대로 자동 계산(3년 이익 50% − 순자산 10%가 0보다 크면 더함)' : '',
      A.sp ? '배우자 상속공제 = 배우자가 법정상속분만큼 실제로 상속받는다고 가정(상속세 신고기한 다음날부터 9개월 안 분할, 등기 필요) — 법정상속분 = 배우자 1.5 : 자녀 1, 공제는 최소 5억원, 한도 30억원' : '',
      '자녀 모두 성년, 일괄공제 5억원과 기초 2억원 + 자녀 1명당 5천만원 중 큰 쪽' + (A.sp && !A.kids ? '(배우자만 상속하면 일괄공제 안 됨 → 기초 2억원)' : ''),
      '금융재산 상속공제 = 현금, 금융자산 − 개인 부채(개인 부채를 금융 부채로 봄), 장례비용 = 최소 500만원',
      '가업상속공제, 동거주택공제, 10년 안에 이미 한 증여 없음',
      R.gift ? '총 세금의 부동산 취득세 = 주택이 아닌 일반 부동산 가정(증여 4%, 상속 3.16% · 지방교육세, 농어촌특별세 포함) — 증여 = 시가, 상속 = 시가표준액을 시가로 봄(실제 공시가격이면 더 적음), 증여한 몫 중 부동산 몫 = 지금 부동산 : 주식 비율' : '',
      '5년마다 = 개인 부동산, 현금, 부채와 비상장주식 평가액이 모두 해마다 3%씩 늘어남(주식은 지금 평가액에서 3%씩 늘린다고 단순하게 봄, 실제 이익, 자산 변화와는 다를 수 있음)',
      R.gift ? '증여 = 자녀 1명당 10년마다 1억원어치씩 또는 5억원어치씩(부동산이나 주식)' + (A.kids > 1 ? '(자녀 ' + A.kids + '명이면 한 번에 ' + A.kids + '억원 또는 ' + A.kids * 5 + '억원)' : '') + ', 지금부터 10년 하루 간격으로 줘서 앞 증여와 합산되지 않고 증여재산공제(성년 5천만원)를 다시 씀, 증여세는 자녀가 냄' : '',
      R.gift ? '상속은 직전 증여일부터 10년 하루 뒤로 봄(상증법 §13①1호 10년 이내 가산 피함) — 「10년 뒤」 = 10년 1일 뒤, 「20년 뒤」 = 20년 2일 뒤, 「30년 뒤」 = 30년 3일 뒤, 상속일에는 증여하지 않음' : '',
      R.gift ? '증여한 부동산, 주식이 해마다 3%(날짜 비례) 늘었을 금액만큼 상속재산에서 빠짐, 현금, 금융자산은 그대로라 금융재산 상속공제도 그대로(부동산, 주식이 모자랄 때만 현금에서 뺌), 재산이 모자라면 「재산 부족」' : ''
    ].filter(Boolean);
    var check = ['실제 주식 가치는 세무조정계산서와 부동산 시가로 다시 평가해야 정확함 — 회사 부동산 비율이 50%를 넘으면 순손익 2 : 순자산 3으로 바뀜',
      '배우자가 실제로 받는 금액, 자녀 나이, 이미 한 증여에 따라 상속세가 크게 달라짐 — 상담에서 다시 계산'];
    var y5 = function (x) { return (x.t ? x.t + '년 뒤 ' : '지금 ') + won(x.inh); };
    var h1 = '<div id="dgResult" class="dgRes">' +
      '<div class="card dgHead"><div class="eb">RESULT · 지금 상속이 일어나면</div><h2 class="dgRt">예상 상속세 <b data-v="' + h.payable10 + '">' + won(h.payable10) + '</b></h2>' +
      '<div class="dgRows">' + rows + '</div></div>' +
      '<div class="card dgFive"><div class="eb">EVERY 5 YEARS · 5년마다 상속세 변화</div><h3>20년 뒤 상속세 ' + won(R.five[4].inh) + (up > 0 ? ', 지금보다 ' + won(up) + ' 늘어남' : '') + '</h3>' +
      '<p class="dgCap">재산과 비상장주식 가치가 해마다 3%씩 늘어날 때(물가상승률 3% 가정)</p><div class="dgCh" data-ch="five" role="img" aria-label="' + esc('5년마다 상속세 : ' + R.five.map(y5).join(', ')) + '"></div>' + tbl + '</div>' +
      '<div class="card dgGift"><div class="eb">GIFT EVERY 10 YEARS · 10년마다 증여하면</div><h3>자녀에게 10년마다 재산을 증여하면 총 세금</h3><p class="dgCap">총 세금 = 그때까지 낸 증여세 + 상속세 + 부동산 취득세(증여, 상속 받을 때)' + (A.kids ? ', 자녀 1명당 10년마다 1억씩 / 5억씩' + (A.kids > 1 ? '(자녀 ' + A.kids + '명이면 한 번에 ' + A.kids + '억 / ' + A.kids * 5 + '억)' : '') + '<br>상속은 직전 증여일부터 10년 하루 뒤' : '') + '</p>' + gHtml + (R.gift ? '<div class="dgFund"><p class="dgFundA">1억원, 5억원은 자녀가 증여세를 자기 돈으로 낼 수 있는 수준(자금출처)을 고려해 가정한 금액입니다.</p><p class="dgFundB"><b>GH FAMILY OFFICE CENTER</b>는 자녀의 자금출처 없이도 자산을 추가로 이전하는 전략을 <b>다수 보유</b>하고 있습니다.</p><a class="dgFundGo" href="contact.html?area=' + encodeURIComponent('상속·사전증여 설계') + '#form">자금출처 없는 이전 전략 상담 →</a></div>' : '') + '</div>' +
      '<div class="card dgEtc"><h4>가정</h4><ul>' + assume.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<h4>확인 필요</h4><ul>' + check.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<details class="dgHelp"><summary>넣은 답과 계산 근거</summary><ul class="dgAns">' + steps().map(function (q) { return q.k === 'pick' ? '<li><span>' + esc(q.q) + '</span><b>' + esc(S.a[q.id] ? S.a[q.id].l : '') + '</b></li>' : q.f.map(function (f) { return '<li><span>' + esc(f.l) + '</span><b>' + esc(S.a[f.id] ? S.a[f.id].l : '0원') + '</b></li>'; }).join(''); }).join('') + '</ul><ul>' +
      '<li>비상장주식 = 상속세 및 증여세법 시행령 제54조~제56조(순손익가치 3 : 순자산가치 2, 순자산가치 80% 하한), 제59조(영업권)</li><li>상속세 = 상속세 및 증여세법 제13조(사전증여 합산), 제14조, 제18조~제24조(공제), 제26조(세율), 제28조(증여세액공제), 제69조(신고세액공제 3%)</li><li>증여세 = 같은 법 제53조(증여재산공제 성년 자녀 5천만원), 제56조, 제69조</li>' +
      '<li>세법 기준 = ' + Y + '년 12월 시행 중 법령, 홈페이지 세무 계산기와 같은 계산 엔진</li></ul></details>' +
      '<p class="dgDisc">이 결과는 넣으신 금액과 위 가정으로 낸 참고 값입니다. 실제 세금은 회사 자료와 가족 상황에 따라 달라지며, 상담에서 다시 계산해 드립니다.</p></div>' +
      '</div>' +
      '<div class="dgAct"><a class="btn" id="dgGo" href="contact.html?area=' + encodeURIComponent('상속세 절감 비교') + '#form">이 결과로 상담 신청</a><button type="button" class="btn ghost" id="dgPdf">PDF로 받기</button><button type="button" class="btn ghost" id="dgRe">처음부터 다시</button></div>' +
      '<div class="card dgMail"><h4>결과를 이메일과 함께 보관하기(선택)</h4><p>이메일을 남기시면 상담 때 이 진단을 바로 이어서 봅니다. 남기지 않아도 PDF는 받으실 수 있어요.</p>' +
      '<form class="cf" id="dgMailF" novalidate><div class="full"><label for="dgEm">이메일</label><input id="dgEm" type="email" autocomplete="email" placeholder="예) name@example.com"></div><input class="hpf" name="hp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<div class="full note"><label class="ag"><input type="checkbox" id="dgAg"> 개인정보 수집·이용 동의(이메일, 진단 답 · 보관 1년)</label> (<a href="privacy.html" style="color:#513528;font-weight:700">개인정보처리방침</a>)</div>' +
      '<div class="full"><button class="btn" type="submit">결과 보관 신청</button><div class="formMsg" id="dgMsg" role="status"></div></div></form></div>';
    root.innerHTML = h1;
    LAST = R; draw();
    var summary = '지금 상속세 ' + won(h.payable10) + (st ? '(비상장주식 ' + won(st.value) + ', 80% 하한 ' + (st.floorApplied ? '적용' : '미적용') + ')' : '') + ' / 5년마다 ' + R.five.map(y5).join(', ') +
      (R.gift ? ' / 30년 뒤 총 세금 : 증여 안 함 ' + won(R.gift[2][0].total) + ', 자녀 1명당 1억씩 ' + (R.gift[2][1].short ? '재산 부족' : won(R.gift[2][1].total)) + ', 5억씩 ' + (R.gift[2][2].short ? '재산 부족' : won(R.gift[2][2].total)) : '');
    var ansTxt = steps().map(function (q) { return q.k === 'pick' ? q.q.replace(/[?？]$/, '') + ' : ' + (S.a[q.id] ? S.a[q.id].l : '') : q.f.map(function (f) { return f.l + ' : ' + (S.a[f.id] ? S.a[f.id].l : '0원'); }).join('\n'); }).join('\n');
    document.getElementById('dgGo').onclick = function () {
      try { sessionStorage.setItem('ghfoDiag', JSON.stringify({ area: '상속세 절감 비교', owner: A.biz, memo: '[상속세 3분 진단]\n' + ansTxt + '\n결과 : ' + summary })); } catch (e) {}
    };
    document.getElementById('dgPdf').onclick = function () { [].forEach.call(root.querySelectorAll('#dgResult details'), function (d) { d.open = true; }); document.title = '상속세 3분 진단 결과 — GH FAMILY OFFICE CENTER'; window.print(); };
    document.getElementById('dgRe').onclick = function () { LAST = null; S.i = 0; S.a = {}; S.raw = {}; render(); top(); };
    var f = document.getElementById('dgMailF'), m = document.getElementById('dgMsg');
    function say(t, ok) { m.textContent = t; m.style.display = 'block'; m.style.color = ok ? '#513528' : '#8A2E1E'; }
    f.onsubmit = function (e) {
      e.preventDefault();
      var em = document.getElementById('dgEm').value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return say('이메일 주소를 확인해 주세요.');
      if (!document.getElementById('dgAg').checked) return say('개인정보 수집·이용에 동의해 주세요.');
      if (f.elements.hp.value) return say('보관했습니다.', 1);
      var a = {}; steps().forEach(function (q) { if (q.k === 'pick') a[q.id] = S.a[q.id] ? S.a[q.id].l : ''; else q.f.forEach(function (x) { a[x.id] = S.a[x.id] ? S.a[x.id].l : '0원'; }); });
      var b = f.querySelector('button[type=submit]'); b.disabled = true; say('보내는 중입니다…', 1);
      (window.GHFO_POST ? window.GHFO_POST({ t: 'diag', email: em, agree: true, branch: '상속세', answers: a, summary: summary, page: location.pathname }) : Promise.resolve(''))
        .then(function (t) { if (t === 'ok') say('보관했습니다. 상담 때 이 진단을 이어서 보겠습니다.', 1); else say('지금은 보관하지 못했습니다. 잠시 후 다시 눌러 주세요.'); })
        .then(function () { b.disabled = false; });
    };
  }
  function dedSub(h) {
    var p = [(h.soleSpouse ? '기초공제 ' : h.lumpUsed ? '일괄공제 ' : '기초 + 자녀 공제 ') + won(h.personalDeduction)];
    if (h.spouseDeduction) p.push('배우자 ' + won(h.spouseDeduction));
    if (h.financialDeduction) p.push('금융재산 ' + won(h.financialDeduction));
    if (h.deductionLimitApplied) p.push('공제 한도 적용');
    return p.join(', ');
  }
  /* ── 꺾은선(SVG · 화면 폭 그대로 1 : 1 그림 · 글자 16px · 점 위 값 = 억 줄임 · 겹치면 위아래로 비킴) ── */
  var LAST = null, FS = 16, GAP = 19;
  function tw(t) { var n = 0; for (var i = 0; i < t.length; i++) n += /[가-힣]/.test(t[i]) ? 1 : /[0-9]/.test(t[i]) ? 0.6 : 0.35; return n * FS; }
  function svgLine(W, H, xs, series, opt) {
    var padL = 36, padR = 36, padT = opt.padT, padB = 34, all = [];
    series.forEach(function (sr) { sr.v.forEach(function (v) { if (v != null) all.push(v); }); });
    var lo = opt.zero ? 0 : Math.min.apply(null, all.concat([Infinity])), hi = Math.max.apply(null, all.concat([1]));
    if (!isFinite(lo)) lo = 0; if (hi - lo < 1) { lo = Math.max(0, lo - 1); hi = hi + 1; }
    if (!opt.zero) { var pd = (hi - lo) * 0.12; lo = Math.max(0, lo - pd); hi += pd; }
    var X = function (i) { return padL + (W - padL - padR) * (xs.length > 1 ? i / (xs.length - 1) : 0.5); };
    var Yb = H - padB, Y = function (v) { return Yb - (Yb - padT) * (v - lo) / (hi - lo); };
    var o = '<svg class="dgSvg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true">';
    o += '<line x1="' + (padL - 18) + '" y1="' + Yb + '" x2="' + (W - padR + 18) + '" y2="' + Yb + '" stroke="#E4D6C3" stroke-width="1"/>';
    xs.forEach(function (x, i) { o += '<line x1="' + X(i) + '" y1="' + padT + '" x2="' + X(i) + '" y2="' + Yb + '" stroke="#F3EBDF" stroke-width="1"/><text x="' + X(i) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="' + FS + '" fill="#7A6656">' + x + '</text>'; });
    if (opt.area && series.length === 1) {
      var sv = series[0].v, pts = sv.map(function (v, i) { return X(i) + ',' + Y(v); });
      o += '<polygon points="' + X(0) + ',' + Yb + ' ' + pts.join(' ') + ' ' + X(sv.length - 1) + ',' + Yb + '" fill="#F3EBDF" opacity=".7"/>';
    }
    var labs = [];
    series.forEach(function (sr) {
      var st = sr.st, seg = [], segs = [];
      sr.v.forEach(function (v, i) { if (v == null) { if (seg.length) segs.push(seg); seg = []; } else seg.push(X(i) + ',' + Y(v)); });
      if (seg.length) segs.push(seg);
      segs.forEach(function (g) { if (g.length > 1) o += '<polyline points="' + g.join(' ') + '" fill="none" stroke="' + st.c + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"' + (st.d ? ' stroke-dasharray="' + st.d + '"' : '') + '/>'; });
      sr.v.forEach(function (v, i) {
        if (v == null) return;
        o += '<circle class="dgPt" data-s="' + sr.k + '" data-i="' + i + '" data-v="' + v + '" cx="' + X(i) + '" cy="' + Y(v) + '" r="5" fill="' + (st.m === 'o' ? '#fff' : st.c) + '" stroke="' + st.c + '" stroke-width="2.5"><title>' + esc(sr.name + ' ' + xs[i] + ' ' + wonFull(v)) + '</title></circle>';
        labs.push({ i: i, py: Y(v), t: short(v), c: st.t });
      });
    });
    /* 같은 x 의 값 글자 = 점 위에 놓되 서로 19px 이상 떨어지게(위에서부터 차례로), 맨 위가 넘치면 통째로 내림 */
    xs.forEach(function (x, i) {
      var L = labs.filter(function (l) { return l.i === i; }).sort(function (a, b) { return a.py - b.py; });
      L.forEach(function (l, j) { l.y = l.py - 11; if (j && l.y < L[j - 1].y + GAP) l.y = L[j - 1].y + GAP; });
      var sh = L.length ? FS - L[0].y : 0; if (sh > 0) L.forEach(function (l) { l.y += sh; });
    });
    labs.forEach(function (l) { o += '<text class="dgLb" x="' + X(l.i) + '" y="' + l.y + '" text-anchor="middle" font-size="' + FS + '" font-weight="700" fill="' + l.c + '" stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke">' + esc(l.t) + '</text>'; });
    return o + '</svg>';
  }
  function draw() {
    var R = LAST; if (!R) return;
    [].forEach.call(root.querySelectorAll('.dgCh'), function (el) {
      var W = Math.max(260, Math.floor(el.clientWidth || 320)), k = el.dataset.ch;
      if (k === 'five') el.innerHTML = svgLine(W, 230, R.five.map(function (x) { return x.t ? x.t + '년 뒤' : '지금'; }), [{ k: 0, name: '상속세', st: LN[0], v: R.five.map(function (x) { return x.inh; }) }], { zero: 1, area: 1, padT: 30 });
      else if (k === 'gift' && R.gift) el.innerHTML = svgG(W, 270, GXS, PL.map(function (l, pi) { return { k: pi, name: PLL[pi], st: GL[pi], v: R.gift.map(function (g) { return g[pi].short ? null : g[pi].total; }), lab: pi === 0 ? 'all' : pi === 2 ? 'last' : '', fmt: short }; }), { brk: 1 });
      else if (k === 'save' && R.gift) el.innerHTML = svgG(W, 230, GXS, [1, 2].map(function (pi, j) { return { k: pi, name: PLL[pi], st: SL[j], v: R.gift.map(function (g) { return g[pi].short || g[0].short ? null : g[0].total - g[pi].total; }), lab: 'all', fmt: saveT }; }), { zero: 1 });
    });
  }
  /* ── 증여 그래프(3번 그래프안) — 글자 13~14px, 점 값 글자는 눈금·가로축·다른 값 글자와 안 겹치는 자리(위 → 아래 → 더 멀리)로 ── */
  var GXS = NS.map(function (n) { return n + '년 뒤'; });
  function tw2(t, fs) { var n = 0; for (var i = 0; i < t.length; i++) n += /[가-힣]/.test(t[i]) ? 1.02 : /[0-9]/.test(t[i]) ? 0.62 : /[.,]/.test(t[i]) ? 0.34 : 0.62; return n * fs + 4; }
  function nice(x) { var p = Math.pow(10, Math.floor(Math.log(x) / Math.LN10)), f = x / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
  function eokT(v) { if (!v) return '0'; var a = Math.abs(v); return (v < 0 ? '−' : '') + (a >= EOK ? +(a / EOK).toFixed(2) + '억' : comma(Math.round(a / 1e4)) + '만'); }
  function saveT(v) { if (!v) return '0'; var a = Math.abs(v); return (v < 0 ? '−' : '') + (a >= EOK ? (a / EOK).toFixed(2) + '억' : comma(Math.round(a / 1e4)) + '만'); }
  function svgG(W, H, xs, series, o) {
    var L = 60, R = 14, T = 24, B = 34, bot = H - B, all = [];
    series.forEach(function (sr) { sr.v.forEach(function (v) { if (v != null) all.push(v); }); });
    if (!all.length) all = [0];
    var mn = Math.min.apply(null, all), mx = Math.max.apply(null, all), span = mx - mn;
    if (o.zero) { mn = Math.min(0, mn); mx = Math.max(0, mx); span = mx - mn; }
    if (span <= 0) span = Math.max(Math.abs(mx), EOK / 10);
    var step = nice(span / 4), pad = span * 0.1;
    var lo = Math.floor((mn - pad) / step) * step, hi = Math.ceil((mx + pad) / step) * step;
    if (mn >= 0 && lo < 0) lo = 0;
    var brk = !!(o.brk && lo > 0), gb = brk ? 16 : 0;
    var X = function (i) { return L + 34 + (W - L - R - 68) * (xs.length > 1 ? i / (xs.length - 1) : 0.5); };
    var Y = function (v) { return T + (bot - gb - T) * (1 - (v - lo) / (hi - lo)); };
    var g = '<svg class="dgSvg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true">', box = [];
    var put = function (x, y, t, fs, an, fill, wt, cls) {
      var w = tw2(t, fs), x0 = an === 'end' ? x - w : an === 'start' ? x : x - w / 2;
      box.push([x0, y - fs * 0.95, x0 + w, y + fs * 0.3]);
      return '<text' + (cls ? ' class="' + cls + '"' : '') + ' x="' + x + '" y="' + y + '" font-size="' + fs + '" text-anchor="' + an + '" fill="' + fill + '"' + (wt ? ' font-weight="' + wt + '" stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke"' : '') + '>' + esc(t) + '</text>';
    };
    for (var v = lo; v <= hi + step / 1e6; v += step) {
      var vy = Y(v); if (brk && v === lo) continue;
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + vy + '" y2="' + vy + '" stroke="' + (v === 0 && lo < 0 ? '#C9B79F' : '#EFE6D8') + '"/>' + put(L - 7, vy + 4, eokT(v), 13, 'end', '#8A7B6A');
    }
    if (brk) {
      var by = bot - gb / 2;
      g += '<line x1="' + L + '" x2="' + L + '" y1="' + T + '" y2="' + bot + '" stroke="#D8C9B4"/>' + put(L - 7, bot + 4, '0', 13, 'end', '#8A7B6A');
      g += '<rect x="' + (L - 4) + '" y="' + (by - 5) + '" width="8" height="10" fill="#fff"/>';
      [-3, 3].forEach(function (d) { g += '<path d="M' + (L - 9) + ',' + (by + d + 3) + ' q4.5,-6 9,0 t9,0" fill="none" stroke="#B09250" stroke-width="1.8"/>'; });
      g += put(W - R, by + 4, '세로축 0~' + eokT(lo) + ' 줄임', 13, 'end', '#8A6F38', 0, 'dgBrk');
    }
    xs.forEach(function (x, i) { g += put(X(i), H - 9, x, 14, 'middle', '#513528'); });
    var labs = [];
    series.forEach(function (sr) {
      var st = sr.st, seg = [], segs = [], last = -1;
      sr.v.forEach(function (v, i) { if (v == null) { if (seg.length) segs.push(seg); seg = []; } else { seg.push(X(i) + ',' + Y(v)); last = i; } });
      if (seg.length) segs.push(seg);
      segs.forEach(function (q) { if (q.length > 1) g += '<polyline points="' + q.join(' ') + '" fill="none" stroke="' + st.c + '" stroke-width="2.6" stroke-linejoin="round"' + (st.d ? ' stroke-dasharray="' + st.d + '"' : '') + '/>'; });
      sr.v.forEach(function (v, i) {
        if (v == null) return;
        g += '<circle class="dgPt" data-s="' + sr.k + '" data-i="' + i + '" data-v="' + v + '" cx="' + X(i) + '" cy="' + Y(v) + '" r="4" fill="#fff" stroke="' + st.c + '" stroke-width="2"><title>' + esc(sr.name + ' ' + xs[i] + ' ' + wonFull(v)) + '</title></circle>';
        if (sr.lab === 'all' || (sr.lab === 'last' && i === last)) labs.push({ i: i, py: Y(v), t: sr.fmt(v), c: st.t });
      });
    });
    /* 같은 시점 = 위 점은 위로, 아래 점은 아래로 먼저 · 겹치면 반대쪽 → 더 멀리 */
    var hit = function (b) { return b[1] < 2 || b[3] > H - 2 || b[0] < 2 || b[2] > W - 2 || box.some(function (c) { return b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1]; }); };
    xs.forEach(function (x, i) {
      var Ls = labs.filter(function (l) { return l.i === i; }).sort(function (a, b) { return a.py - b.py; });
      Ls.forEach(function (l, j) {
        var fs = 14, w = tw2(l.t, fs), up = j === 0 || Ls.length === 1 ? 1 : 0, c = [], y;
        for (var k = 0; k < 6; k++) { c.push(up ? l.py - 9 - k * 8 : l.py + 20 + k * 8); c.push(up ? l.py + 20 + k * 8 : l.py - 9 - k * 8); }
        for (var m = 0; m < c.length; m++) { var b = [X(i) - w / 2, c[m] - fs * 0.95, X(i) + w / 2, c[m] + fs * 0.3]; if (!hit(b)) { y = c[m]; break; } }
        if (y == null) y = c[0];
        g += put(X(i), y, l.t, fs, 'middle', l.c, 700, 'dgLb');
      });
    });
    return g + '</svg>';
  }
  var rzT = 0, rzW = innerWidth; addEventListener('resize', function () { if (innerWidth === rzW) return; rzW = innerWidth; clearTimeout(rzT); rzT = setTimeout(draw, 120); });
  function top() { var y = root.getBoundingClientRect().top + scrollY - 110; if (scrollY > y) scrollTo(0, Math.max(0, y)); }
  window.DIAG_TEST = { QS: QS, S: S, calc: calc, at: at, stockAt: stockAt, input: input, render: render, won: won, inhDate: inhDate, within10: within10 };
  render();
})();
