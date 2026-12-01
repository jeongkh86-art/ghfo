/* 우리 회사 3분 진단 — 갈래(승계, 청산, 매각) → 질문 5개 → 예상 세금 범위 + 맞는 전략 한 장
   숫자 = 공개 계산기(calc/)에 들어 있는 엔진 사본(diag/engine.js : IGT, CIT, IGTC, CGT, ACQ, ISV, DIVT)만 · 범위 = 고른 구간 양 끝을 엔진으로 돌린 값
   엔진에 없는 계산은 넣지 않고 「확인 필요」로 남김 · 바깥으로 보내는 것 = 이메일을 넣고 동의한 사람의 진단 보관 신청뿐 */
(function () {
  var root = document.getElementById('dg'); if (!root) return;
  var E = window.DIAG_ENG || {};
  var IGT = E.IGT, IGTC = E.IGTC, DIVT = E.DIVT, ISV = E.ISV;
  var EOK = 100000000, Y = (new Date()).getFullYear();

  function fl(v) { return Math.floor(+(Math.max(0, +v || 0)).toPrecision(15)); }
  function comma(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function won(v) {
    v = fl(v); if (!v) return '0원';
    if (v >= EOK) return comma((Math.round(v / 1e6) / 100).toFixed(2)) + '억원';
    if (v >= 10000) return comma(Math.round(v / 10000)) + '만원';
    return comma(v) + '원';
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ── 갈래별 질문 · 답 v = 계산에 넣는 값(금액 구간 = [아래 끝, 위 끝] 원) ── */
  var VAL = [
    { l: '10억원 이하', v: [5 * EOK, 10 * EOK], a: '10억원 이하 = 5억원~10억원으로 계산' },
    { l: '10억원~30억원', v: [10 * EOK, 30 * EOK] },
    { l: '30억원~100억원', v: [30 * EOK, 100 * EOK] },
    { l: '100억원~300억원', v: [100 * EOK, 300 * EOK] }
  ];
  var B = {
    '승계': {
      d: '자녀에게 회사를 물려줍니다', area: '가업승계',
      qs: [
        { id: 'val', q: '자녀에게 넘길 회사 주식의 가치는 어느 정도인가요?', help: '대표님 몫 주식 가운데 자녀에게 넘길 부분을 세법으로 평가한 값이에요. 정확히 모르시면 대략 고르세요. 상담에서 회사 자료로 다시 평가해 드립니다.', opts: VAL },
        { id: 'yrs', q: '대표님이 회사를 경영하신 지 몇 년 되셨나요?', help: '부모님이 10년 넘게 계속 경영한 회사여야 가업승계 증여세 특례를 받을 수 있어요. 경영 기간에 따라 특례 한도도 달라집니다.', opts: [
          { l: '10년 미만', v: 0 }, { l: '10년~20년', v: 10 }, { l: '20년~30년', v: 20 }, { l: '30년 이상', v: 30 }] },
        { id: 'age', q: '대표님 나이가 60세 이상이신가요?', help: '가업승계 증여세 특례는 60세 이상 부모님이 주실 때 쓸 수 있어요.', opts: [
          { l: '예', v: 'y' }, { l: '아니오', v: 'n' }] },
        { id: 'kid', q: '회사를 물려받을 자녀가 18세 이상이고, 회사 일을 맡을 예정인가요?', help: '특례를 받으면 자녀가 회사 일을 맡고 지분을 그대로 지켜야 해요. 아직 정하지 않으셨으면 「아직 정하지 않음」을 고르세요.', opts: [
          { l: '예', v: 'y' }, { l: '아니오', v: 'n' }, { l: '아직 정하지 않음', v: 'u' }] },
        { id: 'size', q: '회사 규모는 어느 쪽인가요?', help: '중소기업과 중견기업(최근 3년 평균 매출 5천억원 미만)만 특례 대상이에요.', opts: [
          { l: '중소기업', v: 'sme' }, { l: '중견기업(평균 매출 5천억원 미만)', v: 'mid' }, { l: '그보다 큰 회사', v: 'big' }, { l: '모름', v: 'u' }] }
      ]
    },
    '청산': {
      d: '회사를 정리하고 자금을 회수합니다', area: '기타',
      qs: [
        { id: 'left', q: '회사를 정리하면 대표님 몫으로 돌아올 돈은 어느 정도인가요?', help: '회사 재산을 현금으로 바꾸고 빚과 회사 세금을 낸 뒤, 대표님 지분만큼 받게 될 돈이에요.', opts: VAL },
        { id: 'cost', q: '대표님이 그 주식을 얻으려고 처음 낸 돈은 어느 정도인가요?', help: '설립 때 낸 자본금이나 주식을 산 값이에요. 받는 돈에서 이 금액을 뺀 부분에 배당소득세가 붙습니다.', opts: [
          { l: '1억원 이하', v: [0.5 * EOK, 1 * EOK], a: '1억원 이하 = 5천만원~1억원으로 계산' }, { l: '1억원~5억원', v: [1 * EOK, 5 * EOK] }, { l: '5억원~20억원', v: [5 * EOK, 20 * EOK] },
          { l: '모름', v: [0, 0], a: '처음 낸 돈 모름 = 0원으로 계산(세금이 많은 쪽 · 실제로는 액면가액을 뺌)' }] },
        { id: 'other', q: '그 해 대표님의 다른 소득(급여, 사업소득 등)은 어느 정도인가요?', help: '배당소득은 다른 소득과 합쳐 누진세율로 계산해요. 공제 뒤 과세표준 기준으로 대략 고르세요.', opts: [
          { l: '없음', v: [0, 0] }, { l: '1억원 이하', v: [0, 1 * EOK] }, { l: '1억원~3억원', v: [1 * EOK, 3 * EOK] }, { l: '3억원 넘음', v: [3 * EOK, 10 * EOK], a: '다른 소득 3억원 넘음 = 3억원~10억원으로 계산' }] },
        { id: 'when', q: '언제 정리할 계획인가요?', help: '배당소득에 더하는 비율(배당가산율)이 받는 해에 따라 달라져요.', opts: [
          { l: '올해', v: 0 }, { l: '내년 이후', v: 1 }] },
        { id: 'land', q: '회사에 부동산(땅, 건물)이 있나요?', help: '부동산이 있으면 팔지, 그대로 나눌지, 법인으로 남길지에 따라 세금이 크게 달라져요.', opts: [
          { l: '있음', v: 'y' }, { l: '없음', v: 'n' }] }
      ]
    },
    '매각': {
      d: '제3자에게 회사를 팝니다', area: '비상장주식 평가',
      qs: [
        { id: 'price', q: '대표님 몫 주식의 예상 매각 가격은 어느 정도인가요?', help: '사려는 쪽과 이야기 중인 금액이나 기대하는 금액이에요.', opts: VAL },
        { id: 'acq', q: '그 주식을 얻으려고 처음 낸 돈은 어느 정도인가요?', help: '설립 때 낸 자본금이나 주식을 산 값이에요. 파는 값에서 이 금액을 뺀 차익에 양도소득세가 붙습니다.', opts: [
          { l: '1억원 이하', v: [0.5 * EOK, 1 * EOK], a: '1억원 이하 = 5천만원~1억원으로 계산' }, { l: '1억원~5억원', v: [1 * EOK, 5 * EOK] }, { l: '5억원~20억원', v: [5 * EOK, 20 * EOK] },
          { l: '모름', v: [0, 0], a: '처음 낸 돈 모름 = 0원으로 계산(세금이 많은 쪽)' }] },
        { id: 'sme', q: '회사가 중소기업인가요?', help: '주식을 산 지 1년이 안 됐을 때 중소기업이 아니면 더 높은 세율이 붙어요.', opts: [
          { l: '예', v: true }, { l: '아니오', v: false }, { l: '모름', v: false, a: '중소기업 여부 모름 = 중소기업 아님으로 계산(세금이 많은 쪽)' }] },
        { id: 'hold', q: '그 주식을 가지신 지 1년이 넘었나요?', help: '1년 미만이면 세율이 달라질 수 있어요.', opts: [
          { l: '1년 넘음', v: 5 }, { l: '1년 안 됨', v: 0.5 }] },
        { id: 'pre', q: '팔기 전에 자녀에게 지분 일부를 넘길 생각이 있으신가요?', help: '팔기 전에 지분을 가족에게 나누면 매각 대금이 가족에게 나뉘어 들어가요. 다만 미리 넘긴 주식을 곧바로 팔면 따로 따져 볼 점이 있어 상담에서 함께 봅니다.', opts: [
          { l: '예', v: 'y' }, { l: '아니오', v: 'n' }, { l: '아직 모름', v: 'u' }] }
      ]
    }
  };

  /* ── 센터 전략 한 장(전략 메뉴 1~6번 중) ── */
  var ST = {
    1: { t: '가업승계 전략', who: '회사 주식 → 회사를 이을 자녀', does: ['세법 기준 주식 가치 평가', '가업승계 증여세 특례 요건(업력, 대표 재직, 지분) 하나씩 대조', '사업과 관계없는 자산 비율 정리', '증여 뒤 5년 사후관리와 상속 때 합산까지 한 장으로'] },
    2: { t: '사전증여·양수도 전략', who: '회사 주식 → 자녀가 세운 법인', does: ['임원 퇴직금 규정 정비로 회사 가치와 대표 소득 함께 설계', '자녀법인에 주식을 넘기는 증여, 양도 비교', '배당은 해를 나눠 받는 일정', '남은 재산의 상속세까지 같은 표로'] },
    3: { t: '법인전환 전략', who: '부동산 → 임대법인 → 자녀', does: ['회사를 다 정리하지 않고 부동산을 임대법인으로 남기는 길', '팔고 나누는 경우와 세금 합계 비교', '임대법인 주식을 자녀에게 나눠 넘기는 일정', '취득세, 법인세, 배당까지 같은 표로'] },
    5: { t: '자녀 지분이전 4안', who: '회사 지분 일부 → 자녀 또는 자녀법인', does: ['증여, 양도, 자녀법인 양도 등 네 가지 길을 같은 숫자로 비교', '주식 가치가 낮아지는 해를 골라 나눠 옮김', '자녀 자금출처와 세금 낼 돈까지 점검', '매각이나 상속 때 가족 전체 세금 합계로 판단'] }
  };

  /* ── 계산(엔진 직접 호출) ── */
  function gen(v) { return IGTC.gift({ amount: v, rel: 'parent' }).payable10; }                      // 일반 증여세(성년 자녀, 신고세액공제 반영)
  function spc(v) { return fl(IGT.specialTax(Math.max(0, v - IGT.R.special.deduct))); }             // 가업승계 증여세 특례(신고세액공제 없음)
  function liq(left, cost, other, year) { return fl(DIVT.tax(DIVT.amount(left, cost), other, { year: year }).total); }
  function sell(price, acq, sme, hold) { return ISV.stockCGT({ price: price, acq: acq, sme: sme, hold: hold }).total; }

  var CALC = {
    '승계': function (A) {
      var V = A.val.v, r = { rows: [], assume: [], check: [], basis: [] };
      r.rows.push({ id: 'gen', k: '일반 증여로 넘기면 증여세', lo: gen(V[0]), hi: gen(V[1]), sub: '성년 자녀 1명에게 한 번에, 신고세액공제 3% 반영' });
      var no = [];
      if (A.yrs.v < 10) no.push('경영 기간 10년 미만');
      if (A.age.v === 'n') no.push('대표님 60세 미만');
      if (A.kid.v === 'n') no.push('자녀가 18세 미만이거나 회사 일을 맡지 않음');
      if (A.size.v === 'big') no.push('중견기업 매출 기준을 넘는 회사');
      var sure = !no.length && A.kid.v === 'y' && A.size.v !== 'u';
      if (!no.length) {
        var cap = IGT.bizInhCap(A.yrs.v), lo = spc(V[0]), hi = spc(V[1]);
        r.rows.push({ id: 'spc', k: '가업승계 증여세 특례를 쓰면', lo: lo, hi: hi, sub: (sure ? '요건이 맞을 때' : '요건을 맞추면') + ', 10억원 공제 뒤 10%(120억원 넘는 부분 20%), 한도 ' + won(cap) });
        r.rows.push({ id: 'save', k: '줄어드는 세금', lo: gen(V[0]) - lo, hi: gen(V[1]) - hi, sub: '같은 주식 가치에서 일반 증여세 − 특례 세금', soft: 1 });
        r.strat = 1; r.why = '특례 요건에 맞을 수 있어, 특례와 가업상속공제를 함께 설계하는 전략이 맞습니다.';
        if (!sure) r.check.push('특례 요건(자녀 가업 종사, 회사 규모) 확인 필요 — 맞지 않으면 일반 증여세 줄만 해당');
      } else {
        r.note = '가업승계 증여세 특례를 쓰기 어려운 이유 : ' + no.join(', ');
        r.strat = 5; r.why = '특례를 쓰기 어려워, 지분을 해마다 나눠 옮기거나 자녀법인을 쓰는 길을 같은 숫자로 비교하는 전략이 맞습니다.';
      }
      if (A.val.a) r.assume.push(A.val.a);
      r.assume.push('자녀 1명, 성년, 최근 10년 안에 같은 부모님께 받은 증여 없음');
      r.check.push('주식 가치는 회사 결산 자료로 다시 평가해야 정확함');
      r.check.push('회사에 사업과 관계없는 자산(빌려준 돈, 임대 부동산 등)이 있으면 특례 대상 금액이 줄어듦 — 상담에서 계산');
      r.check.push('특례로 받은 주식은 나중에 상속세를 계산할 때 다시 합산됨');
      r.basis.push('일반 증여세 = 상속세 및 증여세법 세율, 증여재산공제 5천만원, 신고세액공제 3%');
      r.basis.push('특례 = 조세특례제한법 제30조의6(10억원 공제, 10%, 과세표준 120억원 넘는 부분 20%, 신고세액공제 없음)');
      return r;
    },
    '청산': function (A) {
      var L = A.left.v, C = A.cost.v, O = A.other.v, yr = Y + A.when.v, r = { rows: [], assume: [], check: [], basis: [] };
      r.rows.push({ id: 'div', k: '배당소득세(지방소득세 포함)', lo: liq(L[0], C[1], O[0], yr), hi: liq(L[1], C[0], O[1], yr), sub: '받는 돈 − 처음 낸 돈 = 배당으로 보고 다른 소득과 합쳐 계산' });
      if (A.land.v === 'y') { r.strat = 3; r.why = '회사에 부동산이 있어, 다 팔고 나누는 길과 임대법인으로 남겨 자녀에게 넘기는 길을 비교하는 전략이 맞습니다.'; }
      else { r.strat = 2; r.why = '퇴직금을 먼저 받고 배당을 해마다 나누면 한 해에 몰리는 누진세를 줄일 수 있어, 퇴직금 규정과 자금 회수 순서를 설계하는 전략이 맞습니다.'; }
      [A.left, A.cost, A.other].forEach(function (x) { if (x.a) r.assume.push(x.a); });
      r.assume.push('남는 돈을 한 해에 모두 받음, 다른 금융소득 없음');
      r.assume.push('배당가산율 = 받는 해 기준 ' + Math.round(DIVT.guRate(yr) * 100) + '%(' + yr + '년)');
      r.check.push('회사 단계 청산소득 법인세(부동산 등 값이 오른 부분)는 빠짐 — 장부 자료로 상담에서 계산');
      r.check.push('잉여금 구성에 따라 배당가산 대상이 달라질 수 있음');
      if (A.land.v === 'y') r.check.push('회사 부동산을 팔 때의 법인세, 현물로 나눌 때의 취득세는 빠짐 — 부동산 자료로 상담에서 계산');
      r.basis.push('소득세법 제17조(의제배당, 배당가산) · 제55조(종합소득세율) · 지방소득세 10%');
      return r;
    },
    '매각': function (A) {
      var P = A.price.v, Q = A.acq.v, r = { rows: [], assume: [], check: [], basis: [] };
      r.rows.push({ id: 'cgt', k: '양도소득세, 지방소득세, 증권거래세', lo: sell(P[0], Q[1], A.sme.v, A.hold.v), hi: sell(P[1], Q[0], A.sme.v, A.hold.v), sub: '파는 값 − 처음 낸 돈 = 양도차익, 기본공제 250만원 뒤 계산' });
      if (A.pre.v === 'n') { r.strat = 2; r.why = '매각 대금이 들어온 뒤 자녀에게 옮기는 일정(퇴직금, 자녀법인, 사전증여)을 미리 짜 두는 전략이 맞습니다.'; }
      else { r.strat = 5; r.why = '팔기 전에 지분 일부를 자녀나 자녀법인에 옮기는 네 가지 길을 같은 숫자로 비교하는 전략이 맞습니다.'; }
      [A.price, A.acq, A.sme].forEach(function (x) { if (x.a) r.assume.push(x.a); });
      r.assume.push('대표님 = 대주주(지분이 많은 주주)로 계산 — 지분이 적은 소액주주면 세율이 다름');
      r.check.push('매각 가격이 세법 평가액과 크게 다르면 따로 따져 볼 점이 있음 — 상담에서 확인');
      r.check.push('주식 대신 사업을 넘기는 방식(사업 양도)은 세금 종류가 달라 빠짐');
      if (A.pre.v !== 'n') r.check.push('자녀에게 넘긴 주식을 곧바로 팔면 증여자 취득가액으로 다시 계산될 수 있음 — 넘기는 시기를 상담에서 설계');
      r.basis.push('소득세법 제104조(대주주 비상장주식 20%, 과세표준 3억원 넘는 부분 25%) · 제103조 기본공제 · 지방소득세 10% · 증권거래세 0.35%');
      return r;
    }
  };

  /* ── 화면 ── */
  var S = { b: null, i: 0, a: {} };
  var qb = decodeURIComponent((location.search.match(/[?&]b=([^&]+)/) || [])[1] || '');
  if (B[qb]) S.b = qb;

  function render() {
    if (!S.b) return renderPick();
    var qs = B[S.b].qs;
    if (S.i >= qs.length) return renderResult();
    var q = qs[S.i];
    var h = '<div class="dgTop"><span class="dgBr">' + esc(S.b) + ' · ' + esc(B[S.b].d) + '</span><span class="dgN">질문 ' + (S.i + 1) + ' / ' + qs.length + '</span></div>' +
      '<div class="dgBar"><i style="width:' + Math.round(S.i / qs.length * 100) + '%"></i></div>' +
      '<div class="card dgQ"><h2 class="dgQt">' + esc(q.q) + '</h2><div class="dgOpts" role="group" aria-label="' + esc(q.q) + '">' +
      q.opts.map(function (o, j) { var on = S.a[q.id] === o; return '<button type="button" class="dgO' + (on ? ' on' : '') + '" data-j="' + j + '">' + esc(o.l) + '</button>'; }).join('') +
      '</div><details class="dgHelp"><summary>용어 설명</summary><p>' + esc(q.help) + '</p></details></div>' +
      '<div class="dgNav"><button type="button" class="dgBack">‹ ' + (S.i ? '이전 질문' : '다른 길 고르기') + '</button></div>';
    root.innerHTML = h;
    [].forEach.call(root.querySelectorAll('.dgO'), function (b) {
      b.onclick = function () { S.a[q.id] = q.opts[+b.dataset.j]; S.i++; render(); top(); };
    });
    root.querySelector('.dgBack').onclick = function () { if (S.i) S.i--; else { S.b = null; S.a = {}; } render(); top(); };
  }
  function renderPick() {
    root.innerHTML = '<p class="dgLead">회사를 어떻게 하실지 하나를 고르세요.</p><div class="dgPick">' + Object.keys(B).map(function (k) {
      return '<button type="button" class="card dgP" data-k="' + k + '"><b>' + k + '</b><span>' + esc(B[k].d) + '</span><em>질문 ' + B[k].qs.length + '개 →</em></button>';
    }).join('') + '</div>';
    [].forEach.call(root.querySelectorAll('.dgP'), function (b) { b.onclick = function () { S.b = b.dataset.k; S.i = 0; S.a = {}; render(); top(); }; });
  }
  function range(x) { return x.lo === x.hi ? '약 ' + won(x.lo) : '약 ' + won(Math.min(x.lo, x.hi)) + ' ~ ' + won(Math.max(x.lo, x.hi)); }
  function renderResult() {
    var r;
    try { r = CALC[S.b](S.a); } catch (e) { r = null; }
    if (!r) { root.innerHTML = '<div class="card"><p>계산 엔진을 불러오지 못했습니다. 새로 고침 뒤 다시 해 주세요.</p></div>'; return; }
    var st = ST[r.strat], qs = B[S.b].qs;
    var ans = qs.map(function (q) { return '<li><span>' + esc(q.q) + '</span><b>' + esc(S.a[q.id].l) + '</b></li>'; }).join('');
    var h = '<div id="dgResult" class="dgRes">' +
      '<div class="card dgHead"><div class="eb">RESULT · 진단 결과</div><h2 class="dgRt">' + esc(S.b) + ' — ' + esc(B[S.b].d) + '</h2>' +
      '<div class="dgRows">' + r.rows.map(function (x) {
        return '<div class="dgRow' + (x.soft ? ' soft' : '') + '" data-id="' + x.id + '" data-lo="' + fl(Math.min(x.lo, x.hi)) + '" data-hi="' + fl(Math.max(x.lo, x.hi)) + '"><div class="k">' + esc(x.k) + '<small>' + esc(x.sub) + '</small></div><div class="v">' + range(x) + '</div></div>';
      }).join('') + '</div>' + (r.note ? '<p class="dgNote">' + esc(r.note) + '</p>' : '') + '</div>' +
      '<div class="card dgSt"><div class="eb">STRATEGY · 맞는 전략</div><h3>' + esc(st.t) + '<small>센터 전략 ' + r.strat + '번 · ' + esc(st.who) + '</small></h3><p>' + esc(r.why) + '</p><ul class="chk">' + st.does.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="card dgEtc"><h4>가정</h4><ul>' + r.assume.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<h4>확인 필요</h4><ul>' + r.check.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<details class="dgHelp"><summary>고른 답과 계산 근거</summary><ul class="dgAns">' + ans + '</ul><ul>' + r.basis.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '<li>세법 기준 = ' + Y + '년 12월 시행 중 법령, 홈페이지 세무 계산기와 같은 계산 엔진</li></ul></details>' +
      '<p class="dgDisc">이 결과는 고르신 구간으로 낸 참고 값입니다. 실제 세금은 회사 자료와 가족 상황에 따라 달라지며, 상담에서 다시 계산해 드립니다.</p></div>' +
      '</div>' +
      '<div class="dgAct"><a class="btn" id="dgGo" href="contact.html?area=' + encodeURIComponent(B[S.b].area) + '#form">이 결과로 상담 신청</a><button type="button" class="btn ghost" id="dgPdf">PDF로 받기</button><button type="button" class="btn ghost" id="dgRe">처음부터 다시</button></div>' +
      '<div class="card dgMail"><h4>결과를 이메일과 함께 보관하기(선택)</h4><p>이메일을 남기시면 상담 때 이 진단을 바로 이어서 봅니다. 남기지 않아도 PDF는 받으실 수 있어요.</p>' +
      '<form class="cf" id="dgMailF" novalidate><div class="full"><label for="dgEm">이메일</label><input id="dgEm" type="email" autocomplete="email" placeholder="예) name@example.com"></div><input class="hpf" name="hp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<div class="full note"><label class="ag"><input type="checkbox" id="dgAg"> 개인정보 수집·이용 동의(이메일, 진단 답 · 보관 1년)</label> (<a href="privacy.html" style="color:#513528;font-weight:700">개인정보처리방침</a>)</div>' +
      '<div class="full"><button class="btn" type="submit">결과 보관 신청</button><div class="formMsg" id="dgMsg" role="status"></div></div></form></div>';
    root.innerHTML = h;
    var summary = r.rows.map(function (x) { return x.k + ' ' + range(x); }).join(' / ') + ' / 추천 전략 : ' + st.t;
    var ansTxt = qs.map(function (q) { return q.q.replace(/[?？]$/, '') + ' : ' + S.a[q.id].l; }).join('\n');
    document.getElementById('dgGo').onclick = function () {
      try { sessionStorage.setItem('ghfoDiag', JSON.stringify({ area: B[S.b].area, memo: '[3분 진단 · ' + S.b + ']\n' + ansTxt + '\n결과 : ' + summary })); } catch (e) {}
    };
    document.getElementById('dgPdf').onclick = function () { [].forEach.call(root.querySelectorAll('#dgResult details'), function (d) { d.open = true; }); document.title = '3분 진단 결과 — GH패밀리오피스센터'; window.print(); };
    document.getElementById('dgRe').onclick = function () { S.b = null; S.i = 0; S.a = {}; render(); top(); };
    var f = document.getElementById('dgMailF'), m = document.getElementById('dgMsg');
    function say(t, ok) { m.textContent = t; m.style.display = 'block'; m.style.color = ok ? '#513528' : '#8A2E1E'; }
    f.onsubmit = function (e) {
      e.preventDefault();
      var em = document.getElementById('dgEm').value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return say('이메일 주소를 확인해 주세요.');
      if (!document.getElementById('dgAg').checked) return say('개인정보 수집·이용에 동의해 주세요.');
      if (f.elements.hp.value) return say('보관했습니다.', 1);
      var a = {}; qs.forEach(function (q) { a[q.id] = S.a[q.id].l; });
      var b = f.querySelector('button[type=submit]'); b.disabled = true; say('보내는 중입니다…', 1);
      (window.GHFO_POST ? window.GHFO_POST({ t: 'diag', email: em, agree: true, branch: S.b, answers: a, summary: summary, page: location.pathname }) : Promise.resolve(''))
        .then(function (t) { if (t === 'ok') say('보관했습니다. 상담 때 이 진단을 이어서 보겠습니다.', 1); else say('지금은 보관하지 못했습니다. 잠시 후 다시 눌러 주세요.'); })
        .then(function () { b.disabled = false; });
    };
  }
  function top() { var y = root.getBoundingClientRect().top + scrollY - 110; if (scrollY > y) scrollTo(0, Math.max(0, y)); }
  window.DIAG_TEST = { B: B, CALC: CALC, S: S, render: render, won: won };
  render();
})();
