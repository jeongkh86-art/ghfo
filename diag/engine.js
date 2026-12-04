/* 상속세 3분 진단 계산 엔진 — 이 사이트 세무 계산기(calc/)에 들어 있는 엔진 글자 그대로 (상속세 절감 비교 탭 : IGT, CIT, IGTC · 크레탑 보고서 탭 : TaxEngine 1주 평가) */
(function(){
var IGT = (function () {
  var R = {
    
    rate: [[0, 0.10, 0], [100000000, 0.20, 10000000], [500000000, 0.30, 60000000], [1000000000, 0.40, 160000000], [3000000000, 0.50, 460000000]],
    minBase: 500000,                                      
    report: 0.03,                                         
    skip: { normal: 0.30, large: 0.40, over: 2000000000 }, 
    
    giftDed: { spouse: 600000000, adult: 50000000, minor: 20000000, relative: 10000000, other: 0, marriageBirth: 100000000 },
    
    inh: { basic: 200000000, child: 50000000, lump: 500000000, spouseMin: 500000000, spouseMax: 3000000000,
           finFloor: 20000000, finRate: 0.20, finMax: 200000000, houseMax: 600000000 },
    
    special: { deduct: 1000000000, lowLimit: 12000000000, low: 0.10, high: 0.20 },
    
    startup: { deduct: 500000000, rate: 0.10, limit: 5000000000, limitHire: 10000000000 },
    
    
    
    bizInh: [[10, 30000000000], [20, 40000000000], [30, 60000000000]],
    bizInhReform: { from: 2027, fromDate: '2027-07-01', perYear: 2000000000, cap: 100000000000, minYears: 20, fullYears: 30, follow: 10 },
    bizInhFollow: 5,   
    
    rentRate: 0.12,   
    excludedDed: 30000000, feeMax: { appraisal: 5000000, stockEval: 10000000 }
  };
  
  function rateTax(base, T) {
    T = T || R.rate;
    if (!(base > 0)) return { rate: 0, deduct: 0, tax: 0 };
    for (var i = 0; i < T.length; i++) {
      var lim = T[i + 1] ? T[i + 1][0] : Infinity;
      if (base <= lim) return { rate: T[i][1], deduct: T[i][2], tax: base * T[i][1] - T[i][2] };
    }
  }
  
  
  function bizInhCap(years) {
    var c = 0;
    for (var i = 0; i < R.bizInh.length; i++) if (years >= R.bizInh[i][0]) c = R.bizInh[i][1];
    return c;
  }
  
  function bizInhCapReform(years) {
    var F = R.bizInhReform, y = Math.floor((+years || 0) + 1e-9);
    return y >= F.minYears ? Math.min(y * F.perYear, F.cap) : 0;
  }
  
  function bizInhReformOn(ymd) { return !!ymd && String(ymd).slice(0, 10) >= R.bizInhReform.fromDate; }
  
  function bizInhCapAt(years, ymd) { return bizInhReformOn(ymd) ? bizInhCapReform(years) : bizInhCap(years); }
  
  function bizInhRule(years, ymd) {
    var F = R.bizInhReform, on = bizInhReformOn(ymd), y = Math.floor((+years || 0) + 1e-9);
    return on ? { reform: true, min: F.minYears, follow: F.follow + Math.max(0, F.fullYears - y), cap: bizInhCapReform(y) }
              : { reform: false, min: R.bizInh[0][0], follow: R.bizInhFollow, cap: bizInhCap(y) };
  }
  
  function xlRate(ref, T) {
    T = T || R.rate; var f = '', cl = '';
    for (var i = 0; i < T.length; i++) {
      var term = ref + '*' + T[i][1] + (T[i][2] ? '-' + T[i][2] : '');
      if (i === T.length - 1) { f += term; break; }
      f += 'IF(' + ref + '<=' + T[i + 1][0] + ',' + term + ','; cl += ')';
    }
    return f + cl;
  }
  function belowMin(base) { return base > 0 && base < R.minBase; }
  
  function skipRate(minor, amount) { return (minor && amount > R.skip.over) ? R.skip.large : R.skip.normal; }
  
  function specialTax(base, lowLimit) {
    var L = (typeof lowLimit === 'number') ? lowLimit : R.special.lowLimit;
    var low = Math.min(base, L), high = Math.max(0, base - low);
    return low * R.special.low + high * R.special.high;
  }
  
  function finDeduct(net) {
    if (!(net > 0)) return 0;
    if (net <= R.inh.finFloor) return net;
    return Math.min(Math.max(net * R.inh.finRate, R.inh.finFloor), R.inh.finMax);
  }
  
  function spouseDed(actual, limit) {
    return Math.min(Math.max(actual, R.inh.spouseMin), Math.max(limit, R.inh.spouseMin), R.inh.spouseMax);
  }
  
  function lumpSum(personal, soleSpouse) { return soleSpouse ? personal : Math.max(personal, R.inh.lump); }
  
  function houseDed(x) { return Math.min(x, R.inh.houseMax); }
  
  function reinheritRate(years) { return years > 10 ? 0 : (years <= 1 ? 1 : 1 - 0.1 * (Math.ceil(years) - 1)); }
  
  
  
  
  function legalShares(o) {
    o = o || {};
    var k = Math.max(0, Math.round(o.kids || 0)), p = Math.max(0, Math.round(o.parents || 0));
    var n = k > 0 ? k : p, w = k > 0 ? 'kids' : (p > 0 ? 'parents' : '');
    var sp = o.spouse ? 1.5 : 0, tot = sp + n;
    if (!(tot > 0)) return { spouse: 0, each: 0, with: w };
    return { spouse: sp / tot, each: n > 0 ? 1 / tot : 0, with: w };
  }
  
  
  function deemedInsurance(amount, paidBy, totalPremium) {
    if (!(totalPremium > 0)) return 0;
    return Math.max(0, amount) * Math.min(1, Math.max(0, paidBy) / totalPremium);
  }
  
  
  
  function insuranceGift(o) {
    o = o || {};
    var b = Math.max(0, o.benefit || 0), T = o.totalPremium || 0;
    var no1 = deemedInsurance(b, o.otherPaid || 0, T);
    var no2 = (o.giftedPaid > 0) ? Math.max(0, deemedInsurance(b, o.giftedPaid, T) - o.giftedPaid) : 0;
    return { no1: no1, no2: no2, value: no1 + no2 };
  }
  
  
  
  function giftBase(o) {
    o = o || {};
    var a = Math.max(0, o.amount || 0), t = o.type || 'normal';
    var pre = t === 'excluded' ? Math.max(0, a - R.excludedDed) : (t === 'normal' ? Math.max(0, a - Math.max(0, o.deduction || 0)) : a);
    var fee = Math.min(R.feeMax.appraisal, Math.max(0, o.appraisalFee || 0));
    (o.stockEvalFees || []).forEach(function (f) { fee += Math.min(R.feeMax.stockEval, Math.max(0, f || 0)); });
    return { beforeFee: pre, fee: fee, base: Math.max(0, pre - fee) };
  }
  
  
  function inKindLimit(o) {
    o = o || {};
    var byRatio = o.estate > 0 ? (o.tax || 0) * (o.reSec || 0) / o.estate : 0;
    var byFin = (o.tax || 0) - (o.financial || 0) - (o.listed || 0);
    return { byRatio: byRatio, byFin: byFin, limit: Math.max(0, Math.min(byRatio, byFin)) };
  }
  
  function inKindUnlisted(o) {
    o = o || {};
    var other = Math.max(0, o.otherEstate || 0);
    return { otherEstate: other, able: Math.max(0, (o.tax || 0) - other) };
  }
  
  
  function inKindPrice(price, steps) {
    var p = price;
    (steps || []).forEach(function (s) {
      p = Math.floor(s.type === 'paid' ? (p + (s.pay || 0) * s.ratio) / (1 + s.ratio) : p / (1 + s.ratio));
    });
    return p;
  }
  
  
  function dueDate(kind, y, m, d, o) {
    o = o || {};
    var add = kind === 'gift' ? 3 : (o.abroad ? 9 : 6);
    var t = new Date(Date.UTC(y, m - 1 + add + 1, 0));   
    if (o.weekend) { while (t.getUTCDay() === 0 || t.getUTCDay() === 6) t = new Date(t.getTime() + 86400000); }
    return t.getUTCFullYear() * 10000 + (t.getUTCMonth() + 1) * 100 + t.getUTCDate();
  }
  
  
  function useRefund(tax, from, to) {
    var F = Date.UTC(from[0], from[1] - 1, from[2]), E = Date.UTC(to[0], to[1] - 1, to[2] + 1);   
    var mo = (to[0] - from[0]) * 12 + (to[1] - from[1]);
    while (mo > 0 && Date.UTC(from[0], from[1] - 1 + mo, from[2]) > E) mo--;
    if (Date.UTC(from[0], from[1] - 1 + mo, from[2]) < E) mo++;   
    return { months: mo, refund: Math.max(0, tax) * mo / 60 };
  }
  
  
  
  
  function securedValue(o) {
    o = o || {};
    var rentConv = (o.deposit || 0) + (o.monthlyRent || 0) * 12 / R.rentRate;
    var base = o.market > 0 ? o.market : Math.max(o.std || 0, (o.deposit || o.monthlyRent) ? rentConv : 0);
    var collat = (o.securedDebt || 0) + (o.lease || 0);
    return { rentConv: rentConv, base: base, collat: collat, value: Math.max(base, collat) };
  }
  
  function divDiff(par, rate, days, shares) { return (par || 0) * (rate || 0) * (days || 0) / 365 * (shares == null ? 1 : shares); }
  
  
  function convBond(o) {
    o = o || {};
    var accrued = (o.face || 0) * (o.rate || 0) * (o.days || 0) / (o.yearDays || 365);
    var bond = (o.face || 0) + accrued;
    var stock = o.convShares ? o.convShares * (o.price || 0) - (o.divDiff || 0) : 0;
    return { accrued: accrued, bond: bond, stock: stock, value: Math.max(bond, stock) };
  }
  
  function warrantValue(price, strike, shares) { return Math.max(0, (price || 0) - (strike || 0)) * (shares || 0); }
  
  function irr(flows) {
    var lo = -0.99, hi = 10;
    var npv = function (r) { return flows.reduce(function (s, c, t) { return s + c / Math.pow(1 + r, t); }, 0); };
    for (var i = 0; i < 200; i++) { var mid = (lo + hi) / 2; if (npv(mid) > 0) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }
  
  function cryptoDayAvg(list) { var a = (list || []).filter(function (x) { return x > 0; }); return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : 0; }
  
  
  function splitDeduction(amounts, ded) {
    var s = 0; (amounts || []).forEach(function (a) { s += Math.max(0, a || 0); });
    return (amounts || []).map(function (a) { return s > 0 ? ded * Math.max(0, a || 0) / s : 0; });
  }
  
  
  
  function startupTax(amount, prior, hire10) {
    var S = R.startup, lim = hire10 ? S.limitHire : S.limit;
    function t(x) { var b = Math.max(0, Math.min(x, lim) - S.deduct); return b * S.rate; }
    var p = Math.max(0, prior || 0), tot = p + Math.max(0, amount || 0);
    var inLim = Math.min(tot, lim);
    return { total: tot, inLimit: inLim, over: Math.max(0, tot - lim), base: Math.max(0, inLim - S.deduct),
             tax: t(tot), taxNow: t(tot) - t(p) };
  }
  
  
  
  
  function giftCreditByHeir(o) {
    var H = o.heirs || [], gb = 0, es = 0;
    H.forEach(function (h) { gb += Math.max(0, h.giftBase || 0); es += Math.max(0, h.estate || 0); });
    var rest = Math.max(0, (o.taxBase || 0) - gb), total = 0;
    var rows = H.map(function (h) {
      var direct = Math.max(0, h.giftBase || 0), indirect = es > 0 ? rest * Math.max(0, h.estate || 0) / es : 0;
      var base = direct + indirect, tax = (o.taxBase > 0) ? (o.calcTax || 0) * base / o.taxBase : 0;
      var cap = base > 0 ? tax * direct / base : 0, credit = Math.min(Math.max(0, h.giftTax || 0), cap);
      total += credit;
      return { direct: direct, indirect: indirect, base: base, tax: tax, cap: cap, credit: credit };
    });
    return { rows: rows, credit: total };
  }
  
  
  function netWithdrawal(o) {
    o = o || {};
    var reinv = Math.max(0, (o.deposited || 0) - (o.notReinvested || 0));
    return Math.max(0, (o.withdrawn || 0) - reinv);
  }
  return { R: R, rateTax: rateTax, bizInhCap: bizInhCap, bizInhCapReform: bizInhCapReform, bizInhReformOn: bizInhReformOn, bizInhCapAt: bizInhCapAt, bizInhRule: bizInhRule, xlRate: xlRate, belowMin: belowMin, skipRate: skipRate, specialTax: specialTax, finDeduct: finDeduct,
    spouseDed: spouseDed, lumpSum: lumpSum, houseDed: houseDed, reinheritRate: reinheritRate,
    legalShares: legalShares, deemedInsurance: deemedInsurance, insuranceGift: insuranceGift, netWithdrawal: netWithdrawal,
    securedValue: securedValue, divDiff: divDiff, convBond: convBond, warrantValue: warrantValue, irr: irr, cryptoDayAvg: cryptoDayAvg,
    inKindLimit: inKindLimit, inKindUnlisted: inKindUnlisted, inKindPrice: inKindPrice, dueDate: dueDate, useRefund: useRefund,
    giftBase: giftBase, splitDeduction: splitDeduction, startupTax: startupTax, giftCreditByHeir: giftCreditByHeir };
})();
var CIT = (function () {
  var R = {
    cur: [[0, 0.10, 0], [200000000, 0.20, 20000000], [20000000000, 0.22, 420000000], [300000000000, 0.25, 9420000000]],
    y2023: [[0, 0.09, 0], [200000000, 0.19, 20000000], [20000000000, 0.21, 420000000], [300000000000, 0.24, 9420000000]],
    local: 0.10,
    smallFrom: 2025
  };
  
  function table(o) {
    o = o || {};
    if (o.T) return o.T;
    var y = +o.year;
    return (y >= 2023 && y <= 2025) ? R.y2023 : R.cur;
  }
  function isSmall(o) { return !!(o && o.small) && !(+o.year && +o.year < R.smallFrom); }
  function locRate(o) { return (o && o.local != null && o.local !== false) ? (o.local === true ? R.local : +o.local) : 0; }
  
  function row(x, o) {
    var T = table(o), r = T[0];
    for (var i = 0; i < T.length; i++) if (x > T[i][0]) r = T[i];
    var sm = isSmall(o) && T[1];
    if (sm && r === T[0]) r = T[1];
    return { rate: r[1], deduct: sm ? Math.max(0, r[2] - T[1][2]) : r[2] };
  }
  function tax(x, o) {
    if (!(x > 0)) return 0;
    var r = row(x, o);
    return x * r.rate - r.deduct;
  }
  
  function brackets(o) {
    var T = table(o), u = (o && o.unit) || 1;
    var rows = T.map(function (r, i) { return { limit: T[i + 1] ? (u === 1 ? T[i + 1][0] : T[i + 1][0] / u) : Infinity, rate: r[1] }; });
    return isSmall(o) ? rows.slice(1) : rows;
  }
  function steps(x, o) {
    var B = brackets(o), out = [], prev = 0, sub = 0;
    if (x > 0) {
      for (var i = 0; i < B.length; i++) {
        if (x > prev) { var amt = Math.min(x, B[i].limit) - prev, t = amt * B[i].rate; out.push({ from: prev, limit: B[i].limit, amount: amt, rate: B[i].rate, tax: t }); sub += t; prev = B[i].limit; }
        else break;
      }
    }
    return { steps: out, subtotal: sub, withLocal: sub * (1 + R.local) };
  }
  
  
  function xlTax(ref, o) {
    var T = table(o), sm = isSmall(o) && T[1], cut = sm ? T[1][2] : 0, rows = sm ? T.slice(1) : T, f = '', cl = '';
    for (var i = 0; i < rows.length; i++) {
      var d = Math.max(0, rows[i][2] - cut), term = ref + '*' + rows[i][1] + (d ? '-' + d : '');
      if (i === rows.length - 1) { f += term; break; }
      f += 'IF(' + ref + '<=' + rows[i + 1][0] + ',' + term + ','; cl += ')';
    }
    return f + cl;
  }
  
  function marginal(x, o) {
    var r = row(x, o).rate, l = locRate(o);
    return l ? r * (1 + l) : r;
  }
  return { R: R, table: table, row: row, tax: tax, xlTax: xlTax, brackets: brackets, steps: steps, marginal: marginal };
})();
var IGTC = (function () {
  var G = (typeof IGT !== 'undefined' && IGT) || (typeof require === 'function' ? require('./상증세_엔진.js').IGT : null);
  var C = (typeof CIT !== 'undefined' && CIT) || (typeof require === 'function' ? require('./법인세_엔진.js').CIT : null);
  if (!G || !C) throw new Error('IGTC : 상증세_엔진.js(IGT) · 법인세_엔진.js(CIT) 가 먼저 있어야 함');
  var R = {
    sumFloor: 10000000,                 
    inh: {
      minorPerYear: 10000000,           
      minorAge: 19,
      elderly: 50000000,                
      disabledPerYear: 10000000,        
      funeralMin: 5000000, funeralMax: 10000000, bonganMax: 5000000,   
      limitFloor: 500000000             
    },
    fee: { appraisal: 5000000, stockEval: 10000000 },   
    sp45: { ctrl: 0.30, threshold: 100000000, lowRate: 0.30, lowAmt: 300000000, selfFrom: '1900-01-01' }   ,   
    presume: { y1: 200000000, y2: 500000000, rate: 0.20, cap: 200000000 },   
    
    inst: { rate: 0.031, rateLaw: '국세기본법 시행규칙 §19의3(연 1천분의 31 · 2026.03.20. 시행)', min: 20000000, perMin: 10000000,
      years: { inh: 10, inhBiz: 20, gift: 5, giftBiz: 15 }, defer: 10 },   
    s35: { relRate: 30, relCap: 300000000, othRate: 30, othDed: 300000000 }   
  };
  function num(v) {
    if (v === null || v === undefined || v === '') return 0;
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    var n = parseFloat(String(v).replace(/[,\s원]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function has(v) { return v !== undefined && v !== null && v !== ''; }
  function w(x) { return Math.round(x).toLocaleString('ko-KR') + '원'; }
  function baseTax(b) { return G.rateTax(num(b), G.R.rate); }
  
  
  function pay10(x) { return Math.max(0, Math.floor((x + 1e-6) / 10) * 10); }
  
  var REL = {
    spouse:   { ded: 'spouse',   lab: '배우자',                      law: '§53 1호' },
    parent:   { ded: 'lineal',   lab: '직계존속(부모 등)',            law: '§53 2호' },
    child:    { ded: 'lineal_adult', lab: '직계비속(자녀 등)',        law: '§53 3호' },
    grand:    { ded: 'lineal',   lab: '조부모 등(세대생략)',          law: '§53 2호 · §57' },
    relative: { ded: 'relative', lab: '기타친족(4촌 이내 혈족, 3촌 이내 인척)', law: '§53 4호' },
    other:    { ded: 'other',    lab: '그 밖의 사람',                 law: '§53(공제 없음)' }
  };
  function dedCap(key, minor) {
    var D = G.R.giftDed;
    if (key === 'spouse') return D.spouse;
    if (key === 'lineal') return minor ? D.minor : D.adult;
    if (key === 'lineal_adult') return D.adult;
    if (key === 'lineal_minor') return D.minor;
    if (key === 'relative') return D.relative;
    return D.other;
  }

  
  function giftSpecial(o) {
    var st = o.special === 'startup', amt = Math.max(0, num(o.amount) - num(o.debt)), sp = Math.max(0, num(o.specialPrior));
    var ratio = st ? 1 : (has(o.bizRatio) ? Math.min(1, Math.max(0, num(o.bizRatio))) : 1);
    var spAmt = Math.floor(amt * ratio + 1e-6), lim, ded, inLim, base, tax, rate;
    if (st) { var S = G.startupTax(spAmt, sp, !!o.hire10); lim = o.hire10 ? G.R.startup.limitHire : G.R.startup.limit; ded = G.R.startup.deduct;
      inLim = Math.max(0, Math.min(spAmt, lim - sp)); base = Math.max(0, Math.min(sp + inLim, lim) - ded); tax = Math.max(0, S.taxNow); rate = G.R.startup.rate; }
    else { lim = G.bizInhCap(num(o.bizYears)); ded = G.R.special.deduct; inLim = Math.max(0, Math.min(spAmt, lim - sp)); base = Math.max(0, sp + inLim - ded);
      tax = Math.max(0, G.specialTax(base) - (sp > 0 ? G.specialTax(Math.max(0, sp - ded)) : 0)); rate = base > G.R.special.lowLimit ? G.R.special.high : G.R.special.low; }
    tax = Math.floor(tax + 1e-6);
    var over = Math.max(0, amt - inLim), gen = over > 0 ? gift(Object.assign({}, o, { special: null, amount: over, debt: 0 })) : null;
    var payable = tax + (gen ? gen.payableTax : 0);
    var nm = st ? '창업자금 과세특례(조특법 §30의5)' : '가업승계 주식 과세특례(조특법 §30의6)', law = st ? '조특법 §30의5①' : '조특법 §30의6①', L = [];
    L.push({ k: '증여재산가액', v: amt, law: '§47①' });
    if (!st && ratio < 1) L.push({ k: '  그중 가업자산상당액(' + Math.round(ratio * 10000) / 100 + '%)', v: spAmt, law: '조특령 §27의6⑩' });
    if (sp > 0) L.push({ k: '+ 앞서 받은 같은 특례 증여(합산)', v: sp, law: st ? '조특법 §30의5①' : '조특법 §30의6①' });
    L.push({ k: '= ' + nm + ' 과세가액' + (lim > 0 ? '(한도 ' + w(lim) + ')' : '(부모 경영 10년 미만 — 특례 안 됨)'), v: sp + inLim, law: law });
    L.push({ k: '− 특례 공제', v: Math.min(sp + inLim, ded), law: law });
    L.push({ k: '= 과세표준(특례분)', v: base, law: law });
    L.push({ k: '× 세율', v: rate, rate: true, deduct: 0, law: law });
    L.push({ k: '= 산출세액(특례분)' + (sp > 0 ? ' — 앞 특례분 세액 뺌' : ''), v: tax, law: law, sub: '신고세액공제 없음(조특법 §30의5⑪' + (st ? '' : ' · §30의6⑤ 준용') + ')' });
    if (gen) { L.push({ k: '한도·가업자산 밖 몫 = 일반 증여', v: over, law: '상증법 §47 · §53 · §56' }); L.push({ k: '  일반 증여 납부할 세액', v: gen.payableTax, law: '§56 · §58 · §69' }); }
    L.push({ k: '= 납부할 세액', v: payable, law: '', big: true });
    var payable10 = pay10(payable);
    if (payable10 !== Math.floor(payable + 1e-6)) L.push({ k: '  고지·납부 금액(10원 미만 버림)', v: payable10, law: '국고금 관리법 §47①' });
    return { kind: 'gift', special: { kind: o.special, limit: lim, inLimit: inLim, prior: sp, ratio: ratio, base: base, tax: tax, over: over, general: gen }, grossGift: amt, priorGifts: 0, taxableTotal: sp + inLim,
      deduction: Math.min(sp + inLim, ded), taxBase: base, belowTaxMinimum: false, marginalRate: rate, progressiveDeduct: 0, calculatedTax: tax + (gen ? gen.calculatedTax : 0),
      genSkip: false, genSkipSurcharge: 0, prepaidTax: gen ? gen.prepaidTax : 0, reportCredit: gen ? gen.reportCredit : 0, payableTax: payable, payable10: payable10, lines: L };
  }

  
  function gift(o) {
    o = o || {};
    if (o.special === 'startup' || o.special === 'biz') return giftSpecial(o);   
    var rel = REL[o.rel] ? o.rel : null;
    var key = o.dedKey || (rel ? REL[rel].ded : 'other');
    var minor = !!o.minor;
    var skip = (o.skip !== undefined) ? !!o.skip : (rel === 'grand' && !o.parentDead);
    var gross = Math.max(0, num(o.amount) - num(o.debt));
    var prior = num(o.prior), priorIn = prior;
    var priorBelowFloor = prior > 0 && prior < R.sumFloor;
    if (priorBelowFloor) prior = 0;
    var taxableTotal = gross + prior;
    var cap = dedCap(key, minor);
    
    var smallDed = 0;
    if (priorBelowFloor) { var cl0 = Math.max(0, cap - num(o.usedDed)); smallDed = Math.min(has(o.priorDed) ? Math.max(0, num(o.priorDed)) : priorIn, priorIn, cl0); }
    var deduction = Math.max(0, cap - num(o.usedDed) - smallDed);
    var capLeft = deduction;
    var priorDedIn = has(o.priorDed) ? Math.max(0, num(o.priorDed)) : null;
    var priorDedRaw = priorDedIn; if (priorDedIn !== null && priorDedIn > capLeft) priorDedIn = capLeft;   
    if (priorDedIn !== null && prior > 0) deduction = Math.min(priorDedIn, prior) + Math.min(Math.max(0, cap - num(o.usedDed) - priorDedIn), gross);
    var mbOK = !!o.marriage && (rel ? (rel === 'parent' || rel === 'grand') : true);   
    var mb = mbOK ? Math.max(0, G.R.giftDed.marriageBirth - num(o.marriageUsed)) : 0;   
    var dedGen = deduction;
    deduction += mb;
    deduction = Math.min(deduction, taxableTotal);
    var taxBase = Math.max(0, Math.floor(taxableTotal - deduction + 1e-6));   
    var b = baseTax(taxBase), calculated = Math.max(0, b.tax);
    var belowMin = G.belowMin(taxBase);
    if (belowMin) calculated = 0;
    var surcharge = 0, skipGross = 0, priorSur = 0, priorSurAssumed = false, sRate = 0;
    
    var priorGross = (prior > 0 && has(o.priorGross)) ? Math.max(prior, num(o.priorGross)) : prior;
    if (skip) {
      skipGross = Math.max(0, num(o.amount)) + priorGross;
      sRate = G.skipRate(minor, skipGross);
      if (has(o.priorSurcharge)) priorSur = Math.max(0, num(o.priorSurcharge));
      else if (prior > 0) {
        var uIn = (priorDedIn !== null) ? priorDedIn : capLeft;
        var psBase = Math.max(0, prior - Math.min(prior, uIn));
        priorSur = (psBase >= G.R.minBase) ? Math.max(0, baseTax(psBase).tax) * G.skipRate(minor, priorGross) : 0;
        priorSurAssumed = priorSur > 0;
      }
      surcharge = Math.max(0, calculated * sRate - priorSur);
    }
    var beforeCredit = calculated + surcharge;
    var prepaid = num(o.priorTax);
    var pBase = Math.max(0, prior - Math.min(prior, priorDedIn !== null ? priorDedIn : capLeft));
    var prepaidCap = taxBase > 0 ? calculated * Math.min(1, pBase / taxBase) : 0;
    var prepaidIn = prepaid > 0 ? prepaid : 0, prepaidCapped = false, prepaidAuto = false;
    if (prepaid > 0) { if (prepaid > prepaidCap) { prepaid = prepaidCap; prepaidCapped = true; } }
    else if (prior > 0 && taxBase > 0 && pBase > 0 && !has(o.priorTax)) { prepaid = Math.min(Math.max(0, baseTax(pBase).tax), prepaidCap); prepaidAuto = true; }   
    else prepaid = 0;
    var afterPrepaid = Math.max(0, beforeCredit - prepaid);
    var reportCredit = Math.floor(afterPrepaid * G.R.report + 1e-6);   
    var payable = Math.max(0, afterPrepaid - reportCredit);
    var L = [];
    
    if (num(o.debt) > 0) { L.push({ k: '증여재산가액', v: num(o.amount), law: '§47①' }); L.push({ k: '− 인수채무(부담부증여)', v: Math.min(num(o.debt), num(o.amount)), law: '§47①' }); }
    else L.push({ k: '증여재산가액', v: gross, law: '§47①' });
    if (priorIn > 0) L.push({ k: priorBelowFloor ? '10년 내 같은 사람 증여 — 1천만원 미만, 합산 안 함' : '+ 10년 내 같은 사람 증여 합산', v: prior, law: '§47②' });
    L.push({ k: '= 증여세 과세가액', v: taxableTotal, law: '§47' });
    L.push({ k: '− 증여재산공제(' + (rel ? REL[rel].lab : key) + ')', v: dedGen > taxableTotal ? taxableTotal : dedGen, law: rel ? REL[rel].law : '§53', sub: '한도 ' + w(cap) + (num(o.usedDed) > 0 ? ', 10년 안에 다른 사람에게서 쓴 공제 ' + w(num(o.usedDed)) + ' 뺌' + (num(o.usedDed) > cap ? '(한도 ' + w(cap) + '보다 많이 넣음 → 남은 공제 0 · 넣은 값 확인 필요)' : '') : '') + (smallDed > 0 ? ', 1천만원 미만이라 합산 안 한 같은 사람 증여 때 쓴 공제 ' + w(smallDed) + ' 뺌(§53 10년 통산)' : '') + (priorDedRaw !== null && priorDedRaw > priorDedIn ? ', 앞 증여 때 쓴 공제 ' + w(priorDedRaw) + ' 넣음 → 한도 안 ' + w(priorDedIn) + '으로 봄(§53 10년 통산 · 넣은 값 확인 필요)' : '') });
    if (mb > 0) L.push({ k: '− 혼인·출산 증여재산공제', v: deduction - Math.min(dedGen, taxableTotal), law: '§53의2' });
    L.push({ k: '= 과세표준', v: taxBase, law: '§55①' });
    L.push({ k: '× 세율', v: b.rate, rate: true, deduct: b.deduct, law: '§56(§26 세율)' });
    L.push({ k: '= 산출세액' + (belowMin ? '(과세표준 50만원 미만 — 부과 안 함)' : ''), v: calculated, law: belowMin ? '§55②' : '§56' });
    if (skip) L.push({ k: '+ 세대생략 할증(' + Math.round(sRate * 100) + '%)', v: surcharge, law: '§57 · 령 §46의3', sub: priorSur > 0 ? '종전 할증 ' + w(priorSur) + ' 뺌' : '' });
    if (prepaid > 0 || prior > 0) L.push({ k: '− 납부세액공제(10년 내 합산분)', v: prepaid, law: '§58', sub: '한도 ' + w(prepaidCap) });
    L.push({ k: '− 신고세액공제(' + Math.round(G.R.report * 100) + '%)', v: reportCredit, law: '§69' });
    L.push({ k: '= 납부할 세액', v: payable, law: '', big: true });
    var payable10 = pay10(payable);
    if (payable10 !== Math.floor(payable + 1e-6)) L.push({ k: '  고지·납부 금액(10원 미만 버림)', v: payable10, law: '국고금 관리법 §47①' });
    return {
      kind: 'gift', grossGift: gross, priorGifts: prior, priorInput: priorIn, priorBelowFloor: priorBelowFloor, taxableTotal: taxableTotal,
      deductionCap: cap, deductionGeneral: Math.min(dedGen, taxableTotal), marriageDeduction: deduction - Math.min(dedGen, taxableTotal), deduction: deduction,
      taxBase: taxBase, belowTaxMinimum: belowMin, marginalRate: b.rate, progressiveDeduct: b.deduct, calculatedTax: calculated,
      genSkip: skip, genSkipRate: skip ? sRate : 0, genSkipSurcharge: surcharge, genSkipGross: skipGross, priorGrossUsed: priorGross !== prior, priorSurcharge: priorSur, priorSurchargeAssumed: priorSurAssumed,
      prepaidTax: prepaid, prepaidTaxInput: prepaidIn, prepaidTaxCap: prepaidCap, prepaidTaxCapped: prepaidCapped, prepaidTaxAuto: prepaidAuto, priorGiftTaxBase: pBase,
      priorDeductionAssumed: prior > 0 && priorDedIn === null, priorDedCapped: priorDedRaw !== null && priorDedRaw > priorDedIn ? { input: priorDedRaw, used: priorDedIn } : null, usedDedOver: num(o.usedDed) > cap, smallPriorDed: smallDed, reportCredit: reportCredit, payableTax: payable, payable10: payable10, effectiveRate: gross > 0 ? payable / gross : 0, lines: L
    };
  }

  
  
  function jointPrep(o) {
    var J = o.priorJoint; if (!J || !(num(o.prior) > 0) || !(has(J.tax) || has(J.base) || num(J.other) > 0)) return { o: o, info: null };
    var p = Math.max(0, num(o.prior)), ot = Math.max(0, num(J.other)), tot = p + ot, sh = tot > 0 ? p / tot : 1, n = Object.assign({}, o);
    var ded = has(J.ded) ? Math.max(0, num(J.ded)) : G.R.giftDed.adult, jb = has(J.base) ? Math.max(0, num(J.base)) : Math.max(0, tot - Math.min(tot, ded));
    
    var ord = J.order === 'dead' || J.order === 'spouse' ? J.order : 'same', dTot = Math.max(0, tot - Math.min(tot, jb)), dDead, dSp;
    if (ord === 'dead') { dDead = Math.min(p, dTot); dSp = Math.min(ot, dTot - dDead); }
    else if (ord === 'spouse') { dSp = Math.min(ot, dTot); dDead = Math.min(p, dTot - dSp); }
    else { dDead = null; dSp = null; }
    n.priorBase = ord === 'same' ? Math.floor(jb * sh + 1e-6) : Math.max(0, p - dDead); delete n.priorDed;
    var taxSeq = null;
    if (has(J.tax)) {
      n.priorTax = Math.floor(Math.max(0, num(J.tax)) * sh + 1e-6);
      if (ord === 'dead') taxSeq = Math.min(num(J.tax), Math.max(0, baseTax(n.priorBase).tax));
      else if (ord === 'spouse') taxSeq = Math.max(0, num(J.tax) - Math.max(0, baseTax(Math.max(0, ot - dSp)).tax));
    }
    return { o: n, info: { share: sh, other: ot, order: ord, dedTotal: dTot, dedDead: ord === 'same' ? Math.max(0, p - n.priorBase) : dDead, dedSpouse: ord === 'same' ? null : dSp, jointTax: has(J.tax) ? num(J.tax) : null, jointBase: jb, baseAssumed: !has(J.base), tax: has(J.tax) ? n.priorTax : null, taxSeq: taxSeq, base: n.priorBase } };
  }
  
  function presumedInherit(p) {
    p = p || {}; var P = R.presume, a = Math.max(0, num(p.amount)), u = Math.min(a, Math.max(0, num(p.unexplained))), two = num(p.within) === 2;
    var th = two ? P.y2 : P.y1, hit = a >= th, ded = Math.min(a * P.rate, P.cap), amt = hit && u >= ded ? Math.floor(u - ded + 1e-6) : 0;
    return { amount: amt, hit: hit, th: th, ded: ded, unexplained: u, base: a, within: two ? 2 : 1 };
  }
  
  function bizInhPrep(o) {
    var B = o.bizInh; if (!B || !(num(B.asset) > 0)) return null;
    var asset = Math.max(0, num(B.asset)), yrs = Math.max(0, num(B.years)), cap = yrs >= 10 ? (G.bizInhCapAt ? G.bizInhCapAt(yrs, B.date || '') : G.bizInhCap(yrs)) : 0;
    var RU = G.bizInhRule ? G.bizInhRule(yrs, B.date || '') : { reform: false, min: 10, follow: 5 };   
    var I = { asset: asset, years: yrs, cap: cap, ded: Math.min(asset, cap), rule: RU, fail: B.fail ? String(B.fail) : (yrs < RU.min ? '피상속인 경영 ' + RU.min + '년 미만' + (RU.reform ? '(2027.7.1. 이후 상속 = 개정법 20년)' : '') : ''), mid: !!B.mid, pay: null };
    if (I.fail) I.ded = 0;
    if (I.mid && I.ded > 0) {
      var n = Object.assign({}, o); delete n.bizInh; var R0 = inherit(n);
      var den = Math.max(0, R0.grossEstate + R0.priorGifts - R0.debts), other = Math.max(0, num(B.heirOther)), hd = Math.max(0, num(B.heirDebt));
      var sh = has(B.heirShare) ? Math.min(1, Math.max(0, num(B.heirShare))) : den > 0 ? Math.min(1, Math.max(0, asset + other - hd) / den) : 1;
      var net = Math.max(0, other - hd), heirTax = Math.floor(R0.payableTax * sh + 1e-6), lim = heirTax * 2;
      I.pay = { other: other, debt: hd, net: net, share: sh, shareAssumed: !has(B.heirShare), taxNoBiz: R0.payableTax, heirTax: heirTax, limit: lim, fail: net > lim };
      if (I.pay.fail) { I.ded = 0; I.fail = '중견기업 납부능력 요건 — 가업상속인의 그 밖 상속재산 ' + w(net) + ' > 공제 없을 때 그 상속인 상속세 ' + w(heirTax) + ' × 200%(' + w(lim) + ')'; }
    }
    return I;
  }
  function inherit(o) {
    o = o || {}; var JP = jointPrep(o); o = JP.o;
    var BI = bizInhPrep(o), bizDed = BI ? BI.ded : 0;
    var PZ = o.presumedCalc ? presumedInherit(o.presumedCalc) : null;   
    var gross = num(o.estate) + (PZ ? PZ.amount : 0), prior = num(o.prior), debts = num(o.debts);
    var funeralGiven = has(o.funeral) || has(o.bongan);
    var funeralAssumed = !funeralGiven && !o.noFuneral;
    var fD = funeralAssumed ? R.inh.funeralMin : 0, fB = 0;
    if (funeralGiven) { fD = Math.min(R.inh.funeralMax, Math.max(R.inh.funeralMin, Math.max(0, num(o.funeral)))); fB = Math.min(R.inh.bonganMax, Math.max(0, num(o.bongan))); }
    var funeralDeduct = fD + fB;
    var taxable = Math.max(0, gross - debts - funeralDeduct + prior);
    var kids = Math.max(0, Math.round(num(o.kids))), parents = Math.max(0, Math.round(num(o.parents)));
    var childDed = kids * G.R.inh.child;
    var minorYrs = Math.max(0, Math.ceil(num(o.minorYears)));
    var minorDed = minorYrs * R.inh.minorPerYear;
    var elderlyDed = Math.max(0, Math.round(num(o.elderly))) * R.inh.elderly;
    var disYrs = Math.max(0, Math.ceil(num(o.disabledYears)));
    var disDed = disYrs * R.inh.disabledPerYear;
    var dBasic = G.R.inh.basic + childDed + minorDed + elderlyDed + disDed;
    var mode = o.deductMode || 'auto';
    var hasSp = !!o.spouse;
    var soleSpouse = hasSp && kids === 0 && parents === 0;
    if (soleSpouse) mode = 'personal';
    var personal = mode === 'personal' ? dBasic : mode === 'lump' ? G.R.inh.lump : G.lumpSum(dBasic, false);
    var lumpUsed = mode !== 'personal' && personal === G.R.inh.lump && dBasic <= G.R.inh.lump;
    
    var spBaseC = has(o.priorHeir) ? Math.max(0, num(o.priorHeir)) : prior;
    var spBase = Math.max(0, gross - Math.max(0, num(o.presumed)) - (PZ ? PZ.amount : 0) - debts - Math.max(0, num(o.bequestNonHeir)) + spBaseC);
    var spLegalRaw = 0, share = null;
    
    if (hasSp) { share = G.legalShares({ spouse: true, kids: kids, parents: kids ? 0 : parents }); spLegalRaw = Math.floor(spBase * share.spouse + 1e-6); }
    var spE = Math.max(0, num(o.spousePriorBase)), spLegal = Math.max(0, spLegalRaw - spE);
    var spActual = has(o.spouseActual) ? num(o.spouseActual) : spLegalRaw;
    var spouseDeduct = hasSp ? Math.floor(G.spouseDed(spActual, spLegal) + 1e-6) : 0;   
    var finDeduct = num(o.financial) > 0 ? G.finDeduct(num(o.financial)) : 0;
    var houseDeduct = G.houseDed(num(o.house));
    var before = personal + spouseDeduct + finDeduct + houseDeduct + bizDed;   
    
    var SPG = o.priorSpecial && (num(o.priorSpecial.amount) > 0 || num(o.priorSpecial.tax) > 0) ? { amount: Math.max(0, num(o.priorSpecial.amount)), tax: Math.max(0, num(o.priorSpecial.tax)) } : null;
    var priorPos = Math.max(0, prior - (SPG ? SPG.amount : 0)), priorBase, priorBaseAssumed = false;
    if (has(o.priorBase)) priorBase = Math.min(priorPos, Math.max(0, num(o.priorBase)));
    else if (has(o.priorDed)) priorBase = Math.max(0, priorPos - Math.max(0, num(o.priorDed)));
    else { priorBase = Math.max(0, priorPos - Math.min(priorPos, G.R.giftDed.adult)); priorBaseAssumed = priorPos > 0; }
    var l1 = Math.max(0, num(o.bequestNonHeir)), l2 = Math.max(0, num(o.renounced)), l3 = taxable > R.inh.limitFloor ? priorBase : 0;
    var limit = Math.max(0, taxable - l1 - l2 - l3);
    var totalDeduct = Math.min(before, limit), limitApplied = before > limit;
    var fee = Math.min(R.fee.appraisal, Math.max(0, num(o.appraisalFee)));
    var taxBase = Math.max(0, Math.floor(taxable - totalDeduct - fee + 1e-6));   
    var b = baseTax(taxBase), calculated = Math.max(0, b.tax), belowMin = G.belowMin(taxBase);
    if (belowMin) calculated = 0;
    
    var skipDen = gross + (has(o.priorHeir) ? Math.max(0, num(o.priorHeir)) : prior);
    var skipShare = has(o.skipShare) ? Math.min(1, Math.max(0, num(o.skipShare))) : (o.skipAuto && num(o.skipEstate) > 0 && skipDen > 0 ? Math.min(1, num(o.skipEstate) / skipDen) : 0);
    var sRate = G.skipRate(!!o.skipMinor && has(o.skipEstate), num(o.skipEstate));
    var surcharge = skipShare > 0 ? calculated * skipShare * sRate : 0;
    var beforeCredit = calculated + surcharge;
    var gIn = Math.max(0, num(o.priorTax)), gCap = 0, gBlocked = false;
    
    var nhB = 0, nhT = 0, gCapH = 0, gCapN = 0, gSplit = false;
    if (o.priorNonHeir && (num(o.priorNonHeir.base) > 0 || num(o.priorNonHeir.tax) > 0)) { gSplit = true; nhB = Math.min(priorBase, Math.max(0, num(o.priorNonHeir.base))); nhT = Math.min(gIn, Math.max(0, num(o.priorNonHeir.tax))); }
    if (gIn > 0) { if (taxable <= R.inh.limitFloor) gBlocked = true; else if (taxBase > 0) {
      if (!gSplit) gCap = calculated * Math.min(1, priorBase / taxBase);
      else { var tDen = taxBase - nhB; gCapH = tDen > 0 ? calculated * Math.min(1, (priorBase - nhB) / tDen) : 0; gCapN = calculated * Math.min(1, nhB / taxBase); gCap = gCapH + gCapN; } } }
    var giftCredit = gBlocked ? 0 : gSplit ? Math.min(Math.min(gIn - nhT, gCapH) + Math.min(nhT, gCapN), beforeCredit) : Math.min(gIn, gCap, beforeCredit);
    var spCredit = SPG ? Math.min(SPG.tax, Math.max(0, beforeCredit - giftCredit)) : 0;   
    
    var RI = o.reinherit, reRate = 0, reRaw = 0, reCap = 0, reCredit = 0;
    if (RI && num(RI.prevTax) > 0 && num(RI.prevEstate) > 0 && num(RI.reAmt) > 0) {
      reRate = G.reinheritRate(Math.max(0, num(RI.years))); reRaw = Math.floor(num(RI.prevTax) * Math.min(1, num(RI.reAmt) / num(RI.prevEstate)) * reRate + 1e-6);
      reCap = Math.max(0, beforeCredit - giftCredit - spCredit); reCredit = Math.min(reRaw, reCap); }
    var afterCredit = Math.max(0, beforeCredit - giftCredit - spCredit - reCredit);
    var reportCredit = Math.floor(afterCredit * G.R.report + 1e-6);   
    var payable = Math.max(0, afterCredit - reportCredit);
    var L = [];
    L.push({ k: '상속재산가액', v: gross, law: '§7~§15' });
    if (PZ && PZ.base > 0) L.push({ k: '  그중 추정상속재산(용도 입증 못 한 처분·인출·채무)' + (PZ.amount ? '' : ' — 추정 안 함'), v: PZ.amount, law: '§15① · 령 §11④',
      sub: (PZ.within === 2 ? '2년 안 ' : '1년 안 ') + w(PZ.base) + (PZ.hit ? '(기준 ' + w(PZ.th) + ' 이상)' : '(기준 ' + w(PZ.th) + ' 미만 — 추정 안 함)') + ', 입증 못 한 ' + w(PZ.unexplained) + ' − MIN(20%, 2억원) ' + w(PZ.ded) });
    L.push({ k: '− 공과금, 채무', v: debts, law: '§14①1·3호' });
    L.push({ k: '− 장례비용' + (funeralAssumed ? '(모름 → 최소 500만원)' : ''), v: funeralDeduct, law: '§14①2호 · 령 §9②' });
    if (prior > 0) L.push({ k: '+ 사전증여재산(상속인 10년, 그 밖 5년)', v: prior, law: '§13①' });
    L.push({ k: '= 상속세 과세가액', v: taxable, law: '§13' });
    L.push({ k: soleSpouse ? '− 기초공제 + 인적공제(배우자 단독상속 — 일괄공제 안 됨)' : lumpUsed ? '− 일괄공제' : '− 기초공제 + 인적공제(일괄공제보다 큼)', v: personal, law: soleSpouse ? '§18 · §20 · §21②' : '§18 · §20 · §21①',
      sub: '기초 ' + w(G.R.inh.basic) + (childDed ? ', 자녀 ' + kids + '명 ' + w(childDed) : '') + (minorDed ? ', 미성년 ' + w(minorDed) : '') + (elderlyDed ? ', 65세 이상 ' + w(elderlyDed) : '') + (disDed ? ', 장애인 ' + w(disDed) : '') + ' = ' + w(dBasic) + (soleSpouse ? '' : ', 일괄공제 ' + w(G.R.inh.lump) + '과 큰 쪽') });
    if (hasSp) L.push({ k: '− 배우자상속공제', v: spouseDeduct, law: '§19①④', sub: '실제 받는 금액 ' + w(spActual) + ', 법정상속분 한도 ' + w(spLegal) + ', 최소 ' + w(G.R.inh.spouseMin) + ', 최대 ' + w(G.R.inh.spouseMax) });
    if (finDeduct) L.push({ k: '− 금융재산상속공제', v: finDeduct, law: '§22' });
    if (houseDeduct) L.push({ k: '− 동거주택상속공제', v: houseDeduct, law: '§23의2' });
    if (BI) L.push({ k: '− 가업상속공제' + (BI.fail ? '(요건 안 됨 — 공제 0)' : ''), v: bizDed, law: BI.pay ? '§18의2①② · 령 §15⑥⑦' : '§18의2①',
      sub: '가업상속 재산가액 ' + w(BI.asset) + ', 경영 ' + BI.years + '년 → 한도 ' + w(BI.cap) + (BI.fail ? ' · ' + BI.fail : '') + (BI.pay && !BI.pay.fail ? ' · 중견 납부능력 요건 통과(그 밖 재산 ' + w(BI.pay.net) + ' ≤ 그 상속인 상속세 ' + w(BI.pay.heirTax) + ' × 200%)' : '') + (BI.rule && BI.rule.reform ? ' · 개정법(2027.7.1. 이후 상속 · 2026.12.2. 국회 통과) 사후관리 ' + BI.rule.follow + '년(가업용 자산 처분, 가업 종사, 지분, 고용) 어기면 추징(§18의2⑤) · 일정 규모 이상 가업 = 사후관리기간 매년 국세청 홈페이지 공시(§18의2⑭ · 시정요구 불응 과태료 5천만원 이하 §87) · 업종 737개(필수의료 병·의원 = 시행령 요건, 박물관 운영업 포함)' : ' · 사후관리 5년(가업용 자산 40% 처분, 가업 종사, 지분, 고용) 어기면 추징(§18의2⑤)') });
    if (limitApplied) L.push({ k: '공제 종합한도 적용 → 공제 합계', v: totalDeduct, law: '§24', sub: '공제 전 ' + w(before) + ', 한도 ' + w(limit) });
    if (fee) L.push({ k: '− 감정평가수수료', v: fee, law: '§25①2호' });
    L.push({ k: '= 과세표준', v: taxBase, law: '§25' });
    L.push({ k: '× 세율', v: b.rate, rate: true, deduct: b.deduct, law: '§26' });
    L.push({ k: '= 산출세액' + (belowMin ? '(과세표준 50만원 미만 — 부과 안 함)' : ''), v: calculated, law: belowMin ? '§25②' : '§26' });
    if (surcharge) L.push({ k: '+ 세대생략 할증(' + Math.round(sRate * 100) + '%)', v: surcharge, law: '§27' });
    if (JP.info) { var JI = JP.info, ordLab = JI.order === 'dead' ? '피상속인 증여가 먼저 → 공제를 피상속인 몫에서 먼저 뺌' : JI.order === 'spouse' ? '배우자 증여가 먼저 → 공제를 배우자 몫에서 먼저 빼고 남은 공제만 피상속인 몫' : '같은 날(동시) 증여 → 공제를 증여가액 비율로 안분';   
      L.push({ k: '  사전증여 = 배우자 증여와 합산 신고분 → 피상속인 몫(증여가액 비율 ' + Math.round(JI.share * 10000) / 100 + '%)', v: JI.tax != null ? JI.tax : JI.base, law: '§28① · 재산세과-81', sub: (JI.jointTax != null ? '합산 산출세액 ' + w(JI.jointTax) + ' → 피상속인 몫 ' + w(JI.tax) + '(증여가액 비율 안분), ' : '') + '증여재산공제 ' + w(JI.dedTotal) + ' 배분 = ' + ordLab + '(상증령 §46①) → 피상속인 몫 공제 ' + w(JI.dedDead) + ', 과세표준 ' + w(JI.base) + '(합산 과세표준 ' + w(JI.jointBase) + (JI.baseAssumed ? ' · 모름 → 합산 가액 − 성년 공제' : '') + ' · §24 3호, §28②)' });
      if (JI.taxSeq != null && JI.taxSeq !== JI.tax) L.push({ k: '  ⚠ 증여세액공제 산출세액을 증여 순서로 나누면', v: JI.taxSeq, law: '§28① · 서울고법 2026누3401 은 배척', sub: (JI.order === 'spouse' ? '합산 산출세액 − 먼저 받은 배우자 증여 단독 산출세액' : '먼저 받은 피상속인 증여 단독 산출세액') + ' · 본값 = 증여가액 비율 안분 ' + w(JI.tax) + '(재산세과-81, 2013.03.18. · 서울고법 2026누3401, 2026.10.08.)' }); }
    if (gIn > 0) L.push({ k: '− 증여세액공제' + (gBlocked ? '(과세가액 5억원 이하 — 공제 안 됨)' : ''), v: giftCredit, law: gSplit ? '§28② 후단, 영 §20의4' : '§28', sub: gBlocked ? '' : gSplit ? '상속인 몫 한도 ' + w(gCapH) + '(§28② 후단) + 상속인 아닌 사람 몫 한도 ' + w(gCapN) : '한도 ' + w(gCap) });
    if (SPG) L.push({ k: '− 증여세액공제(가업승계 증여특례 주식)', v: spCredit, law: '조특법 §30의6⑤ · §30의5⑩', sub: '특례 증여세액 ' + w(SPG.tax) + ' 전부(§28② 한도 없음 · 넘는 몫 환급 안 함) · 특례 증여가액 ' + w(SPG.amount) + ' = 기간 관계없이 가산, 공제 종합한도에서 안 뺌(§30의5⑨)' });
    if (reRaw > 0) L.push({ k: '− 단기재상속 세액공제(' + Math.round(reRate * 100) + '%)', v: reCredit, law: '§30', sub: '전 산출세액 ' + w(num(RI.prevTax)) + ' × 재상속분 ' + w(num(RI.reAmt)) + ' ÷ 전 상속재산 ' + w(num(RI.prevEstate)) + ' × ' + Math.round(reRate * 100) + '% = ' + w(reRaw) + ', 한도 ' + w(reCap) + '(산출세액 − 증여세액공제 · §30③)' });
    L.push({ k: '− 신고세액공제(' + Math.round(G.R.report * 100) + '%)', v: reportCredit, law: '§69' });
    L.push({ k: '= 납부할 세액', v: payable, law: '', big: true });
    var payable10 = pay10(payable);
    if (payable10 !== Math.floor(payable + 1e-6)) L.push({ k: '  고지·납부 금액(10원 미만 버림)', v: payable10, law: '국고금 관리법 §47①' });
    return {
      kind: 'inherit', specialGiftCredit: spCredit, bizInhDeduction: bizDed, bizInh: BI, presumedCalc: PZ, reinheritCredit: reCredit, reinheritRaw: reRaw, reinheritRate: reRate, genSkipShare: skipShare, genSkipRate: skipShare > 0 ? sRate : 0, priorJoint: JP.info, grossEstate: gross, debts: debts, funeralDeduction: funeralDeduct, funeralAssumed: funeralAssumed, priorGifts: prior, taxableEstate: taxable,
      personalDeduction: personal, personalBasic: dBasic, lumpUsed: lumpUsed, soleSpouse: soleSpouse, childDeduction: childDed, minorDeduction: minorDed, elderlyDeduction: elderlyDed, disabledDeduction: disDed,
      spouseDeduction: spouseDeduct, spouseActual: spActual, spouseLegalShare: spLegal, spouseLimitBase: spBase, spouseShareRate: share ? share.spouse : 0,
      financialDeduction: finDeduct, houseDeduction: houseDeduct, deductionBeforeLimit: before, deductionLimit: limit, deductionLimitApplied: limitApplied, totalDeduction: totalDeduct,
      priorGiftTaxBase: priorBase, priorGiftBaseAssumed: priorBaseAssumed, appraisalDeduction: fee, taxBase: taxBase, belowTaxMinimum: belowMin, marginalRate: b.rate, progressiveDeduct: b.deduct,
      calculatedTax: calculated, genSkipSurcharge: surcharge, giftTaxCredit: giftCredit, giftTaxCreditCap: gCap, giftTaxCreditBlocked: gBlocked, giftTaxCreditSplit: gSplit ? { heirCap: gCapH, nonHeirCap: gCapN, nonHeirBase: nhB, nonHeirTax: nhT } : null,
      reportCredit: reportCredit, payableTax: payable, payable10: payable10, effectiveRate: taxable > 0 ? payable / taxable : 0, lines: L
    };
  }

  
  var SH = {
    self: { lab: '증여자 본인', fam: true, ded: null }, spouse: { lab: '배우자', fam: true, ded: 'spouse' },
    adultChild: { lab: '성년 자녀', fam: true, ded: 'adult' }, minorChild: { lab: '미성년 자녀', fam: true, ded: 'minor' },
    adultGrand: { lab: '성년 손자녀(세대생략)', fam: true, ded: 'adult', skip: true }, minorGrand: { lab: '미성년 손자녀(세대생략)', fam: true, ded: 'minor', skip: true, minor: true },
    relative: { lab: '기타친족', fam: true, ded: 'relative' }, other: { lab: '친족 아닌 주주', fam: false, ded: 'other' },
    parent: { lab: '부모(증여자의 직계존속)', fam: true, ded: 'adult' }   
  };
  SH.minorChild.minor = true;
  
  
  
  function credited(cur, prior, rel, useSkip, used, px) {
    if (px && (has(px.priorTax) || has(px.priorDed) || has(px.priorSur) || has(px.priorGross))) {
      var s0 = SH[rel] || SH.adultChild, KEY = { adult: 'lineal_adult', minor: 'lineal_minor', spouse: 'spouse', relative: 'relative', other: 'other' };
      if (!s0.ded) return { ded: 0, base: 0, rawTax: 0, total: 0, priorCredit: 0, finalTax: 0 };
      var gg = gift({ amount: cur, dedKey: KEY[s0.ded], minor: !!s0.minor, skip: !!s0.skip, prior: prior || 0, priorTax: has(px.priorTax) ? px.priorTax : undefined, priorDed: has(px.priorDed) ? px.priorDed : undefined,
        priorSurcharge: has(px.priorSur) ? px.priorSur : undefined, priorGross: has(px.priorGross) ? px.priorGross : undefined, usedDed: used || 0 });
      var tot = gg.calculatedTax + (useSkip ? gg.genSkipSurcharge : 0);
      return { ded: gg.deduction, base: gg.taxBase, rawTax: gg.calculatedTax, total: tot, priorCredit: Math.min(gg.prepaidTax, tot), finalTax: Math.max(0, tot - gg.prepaidTax), gift: gg };
    }
    prior = prior || 0; var small = prior > 0 && prior < R.sumFloor ? prior : 0; if (small) prior = 0;   
    var s = SH[rel] || SH.adultChild, ded = s.ded ? Math.max(0, G.R.giftDed[s.ded] - Math.max(0, num(used))) : 0;
    ded = Math.max(0, ded - Math.min(small, ded));   
    var comb = cur + prior, base = Math.max(0, comb - ded);
    var gt = function (x) { return x > 0 ? Math.max(0, baseTax(x).tax) : 0; };
    var ts = function (x, g) { var t = gt(x); if (s.skip) t *= 1 + G.skipRate(!!s.minor, g === undefined ? x : g); return t; };
    var raw = gt(base), total = useSkip ? ts(base, comb) : raw;
    var pBase = Math.max(0, prior - Math.min(prior, ded));
    var alone = useSkip ? ts(pBase, prior) : gt(pBase);
    var pro = base > 0 ? total * (pBase / base) : 0;
    var credit = prior > 0 ? Math.min(alone, pro) : 0;
    return { ded: ded, base: base, rawTax: raw, total: total, priorCredit: credit, finalTax: Math.max(0, total - credit) };
  }
  
  function corpTax(amount, other, loss, small, sme) {
    var base = Math.max(0, amount), loss0 = Math.max(0, loss || 0);
    var offset18 = Math.min(loss0, base), taxable = base - offset18;
    var grossIncome = (other || 0) + taxable;
    var isSme = !small && sme !== false;
    var capRate = isSme ? 1 : 0.8;
    var used13 = Math.min(loss0 - offset18, grossIncome * capRate);
    if (!(used13 > 0)) used13 = 0;
    var total = Math.max(0, grossIncome - used13);
    var st = C.steps(total, { small: !!small });
    var ap = (total > 0 && grossIncome > 0) ? Math.min(1, taxable / grossIncome) : 0;
    return { offset18: offset18, taxable: taxable, grossIncome: grossIncome, lossUsed13: used13, lossCapRate: capRate, totalIncome: total,
      steps: st.steps, subtotal: st.subtotal, withLocal: st.withLocal, apportion: ap, national: st.subtotal * ap, nationalWithLocal: st.withLocal * ap };
  }
  
  function corpTaxHS(amount, other, loss, small, sme) {   
    var r = corpTax(0, Math.max(0, other || 0) + Math.max(0, amount), loss, small, sme), gi = r.grossIncome;
    var ap = (r.totalIncome > 0 && gi > 0) ? Math.min(1, Math.max(0, amount) / gi) : 0;
    return Object.assign({}, r, { taxable: Math.max(0, amount), offset18: 0, apportion: ap, national: r.subtotal * ap, nationalWithLocal: r.withLocal * ap });
  }
  function corpGift(o) {
    o = o || {};
    var LB = null;
    if (o.lowBuy) { var lv = Math.max(0, Math.round(num(o.lowBuy.fmv))), lp = Math.max(0, Math.round(num(o.lowBuy.price))), ld = Math.max(0, lv - lp);
      LB = { fmv: lv, price: lp, diff: ld, th: Math.floor(lv * R.sp45.lowRate + 1e-6), amt: R.sp45.lowAmt }; LB.hit = ld > 0 && (ld >= LB.th || ld >= LB.amt); }
    
    var HS = null;
    if (!LB && o.highSell) { var hv = Math.max(0, Math.round(num(o.highSell.fmv))), hp = Math.max(0, Math.round(num(o.highSell.price))), hd = Math.max(0, hp - hv);
      HS = { fmv: hv, price: hp, diff: hd, th: Math.floor(hv * R.sp45.lowRate + 1e-6), amt: R.sp45.lowAmt }; HS.hit = hd > 0 && (hd >= HS.th || hd >= HS.amt); }
    var gross = LB ? (LB.hit ? LB.diff : 0) : HS ? (HS.hit ? HS.diff : 0) : Math.max(0, num(o.amount)), small = !!o.small;
    var ct = HS ? corpTaxHS(gross, num(o.other), num(o.loss), small, o.sme) : corpTax(LB ? 0 : gross, num(o.other), num(o.loss), small, o.sme);
    if (LB) ct = Object.assign({}, ct, { subtotal: 0, withLocal: 0, national: 0 });   
    
    var FL = function (v) { return Math.floor(+(Math.max(0, +v || 0)).toPrecision(15)); };   
    var national = LB ? 0 : (typeof o.national === 'number' && o.national >= 0) ? o.national : FL(ct.national);
    var net = Math.max(0, gross - national);
    var H = (o.holders || []).map(function (h) { return { ratio: Math.max(0, num(h.ratio)), rel: SH[h.rel] ? h.rel : 'other', prior: num(h.prior), used: Math.max(0, num(h.usedDed)),
      px: { priorTax: has(h.priorTax) ? num(h.priorTax) : undefined, priorDed: has(h.priorDed) ? num(h.priorDed) : undefined, priorSur: has(h.priorSur) ? num(h.priorSur) : undefined, priorGross: has(h.priorGross) ? num(h.priorGross) : undefined } }; });
    var famRatio = H.reduce(function (a, h) { return a + (SH[h.rel].fam ? h.ratio : 0); }, 0);
    var special = famRatio >= R.sp45.ctrl - 1e-12;
    var date = /^\d{4}-\d{2}-\d{2}$/.test(o.date || '') ? o.date : (function () { var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); })();
    var selfR = H.reduce(function (a, h) { return a + (h.rel === 'self' ? h.ratio : 0); }, 0), othMax = H.reduce(function (a, h) { return h.rel !== 'self' && SH[h.rel].fam ? Math.max(a, h.ratio) : a; }, 0);
    var selfCtrl = selfR > 0 && selfR >= othMax - 1e-12, oldNoTax = selfCtrl && date < R.sp45.selfFrom && !o.ignoreOld;
    var alt = oldNoTax && special ? corpGift(Object.assign({}, o, { ignoreOld: true })) : null;
    if (oldNoTax) special = false;
    var rows = H.map(function (h) {
      var s = SH[h.rel], ratio = h.ratio, isGift = special && s.fam && h.rel !== 'self';
      var alloc = FL(gross * ratio), deemed = FL(net * ratio), corpShare = FL(national * ratio);
      var over = isGift && deemed >= R.sp45.threshold;
      var r = { rel: h.rel, relLabel: s.lab, ratio: ratio, prior: h.prior, usedDed: h.used, alloc: alloc, deemed: isGift ? deemed : 0, corpShare: corpShare, target: isGift, over: over,
        ded: 0, base: 0, rateTax: 0, preSkipTax: 0, cap: 0, capApplied: false, limitedTax: 0, skipAdd: 0, priorCredit: 0, beforeCredit: 0, reportCredit: 0, payable: 0, directTax: 0 };
      if (!isGift) return r;
      var direct = credited(alloc, h.prior, h.rel, true, h.used, h.px);
      r.directTax = FL(FL(direct.finalTax) * (1 - G.R.report));
      
      var capCalc = credited(over ? alloc : 0, h.prior, h.rel, true, h.used, h.px);
      r.cap = Math.max(0, FL(capCalc.finalTax) - (over ? corpShare : 0));
      var st = credited(over ? deemed : 0, h.prior, h.rel, true, h.used, h.px), stT = FL(st.finalTax);
      var pre = FL(credited(over ? deemed : 0, h.prior, h.rel, false, h.used, h.px).finalTax);
      r.ded = st.ded; r.base = st.base; r.priorCredit = st.priorCredit; r.rateTax = st.rawTax; r.rawStructTax = stT; r.preSkipTax = pre;
      r.beforeCredit = over ? Math.min(stT, r.cap) : 0; r.capApplied = over && stT > r.cap;
      r.limitedTax = stT > 0 ? FL(r.beforeCredit * pre / stT) : 0;
      r.skipAdd = r.beforeCredit - r.limitedTax;
      r.reportCredit = Math.floor(r.beforeCredit * G.R.report + 1e-6); r.payable = Math.floor((r.beforeCredit - r.reportCredit) / 10 + 1e-9) * 10;
      var rk = G.rateTax(st.base, G.R.rate); r.marginalRate = st.base > 0 ? rk.rate : 0;
      return r;
    });
    var sum = function (k) { return rows.reduce(function (a, c) { return a + (c[k] || 0); }, 0); };
    var L = [];
    if (LB) { L.push({ k: '시가 − 대가(싸게 산 금액)', v: LB.diff, law: '상증령 §34의5④1호다목' }); L.push({ k: LB.hit ? '차액 ≥ 시가 30% 또는 3억원 → 현저히 낮은 대가' : '차액 < 시가 30%, 3억원 → 증여의제 없음', v: LB.th, law: '상증령 §34의5⑦' }); L.push({ k: '법인세 상당액(싸게 산 부동산 = 그해 법인세 없음)', v: 0, law: '상증령 §34의5④2호 · 서면-2024-법규재산-4676' }); }
    else if (HS) { L.push({ k: '대가 − 시가(비싸게 받은 금액)', v: HS.diff, law: '상증령 §34의5④1호다목' }); L.push({ k: HS.hit ? '차액 ≥ 시가 30% 또는 3억원 → 현저히 높은 대가' : '차액 < 시가 30%, 3억원 → 증여의제 없음', v: HS.th, law: '상증령 §34의5⑦' }); L.push({ k: '이익으로 보는 금액(비싸게 받은 금액 = 법인 처분이익에 들어감)', v: gross, law: '법인세법 §15①' }); }
    else L.push({ k: '법인이 받은 재산(자산수증이익)', v: gross, law: '법인세법 §15①' });
    if (ct.offset18) L.push({ k: '− 이월결손금 보전 충당(익금불산입)', v: ct.offset18, law: '법인세법 §18 6호' });
    if (!LB) L.push({ k: '+ 그 밖 각 사업연도 소득', v: num(o.other), law: '법인세법 §14' });
    if (!LB) {
      if (ct.lossUsed13) L.push({ k: '− 이월결손금 공제(' + Math.round(ct.lossCapRate * 100) + '% 한도)', v: ct.lossUsed13, law: '법인세법 §13①1호' });
      L.push({ k: '= 과세표준', v: ct.totalIncome, law: '법인세법 §13' });
      L.push({ k: '법인세 산출세액(' + (small ? '소규모 성실신고 법인' : '일반 법인') + ')', v: ct.subtotal, law: '법인세법 §55①' });
      L.push({ k: '법인 실부담(지방소득세 10% 포함)', v: ct.withLocal, law: '지방세법 §103의20' });
      L.push({ k: '법인세 상당액(산출세액 × 이 ' + (HS ? '이익' : '증여 이익') + ' ÷ 소득금액)', v: national, law: '상증령 §34의5④2호' });
    }
    L.push({ k: '특정법인의 이익(' + (LB ? '싸게 산 금액' : HS ? '비싸게 받은 금액' : '증여가액') + ' − 법인세 상당액)', v: net, law: '상증령 §34의5④' });
    L.push({ k: '지배주주등 지분 합계 ' + (famRatio >= R.sp45.ctrl - 1e-12 ? '30% 이상 → 특정법인' : '30% 미만 → 특정법인 아님(주주 증여세 없음)'), v: famRatio, pct: true, law: '§45의5①' });
    if (oldNoTax) L.push({ k: '⚠ ' + date + ' 거래 = 2025.12.31. 이전 · 증여자 본인이 지배주주 → 거래상대방(「지배주주의 특수관계인」)이 아님 → 주주 증여의제 없음(구 §45의5① 문언) · 과세하면 주주 증여세 ' + w(alt ? alt.giftTaxTotal : 0), v: alt ? alt.giftTaxTotal : 0, law: '구 §45의5① · 법률 제21219호' });
    var corpW = LB ? 0 : ct.withLocal;
    return { kind: 'corp', gross: gross, corp: ct, national: national, net: net, famRatio: famRatio, special: special, rows: rows, lowBuy: LB, highSell: HS, date: date, selfCtrl: selfCtrl, oldNoTax: oldNoTax,
      altGiftTotal: alt ? alt.giftTaxTotal : null, altTotalBurden: alt ? alt.totalBurden : null,
      corpTaxNational: LB ? 0 : ct.subtotal, corpTaxWithLocal: corpW, giftTaxTotal: sum('payable'), directTaxTotal: sum('directTax'), anyOver: rows.some(function (c) { return c.over; }),
      totalBurden: corpW + sum('payable'), lines: L };
  }

  
  function lowBuy(o) {
    o = o || {};
    var S = R.s35, V = Math.max(0, Math.round(num(o.fmv))), P = Math.max(0, Math.round(num(o.price))), related = o.related !== false;
    var direct = related && !!o.direct, paid = o.paid !== false, d = V - P;
    var r = { fmv: V, price: P, diff: d, related: related, direct: direct, paid: paid, presumed: false, hit: false, th: 0, ded: 0, value: 0, minPrice: null, law: '' };
    if (direct && !paid) {
      r.presumed = true; r.hit = true; r.value = V; r.minPrice = null;
      r.law = '상증법 §44① : 배우자·직계존비속에게 양도한 재산 = 증여 추정(대가 지급 사실 입증 못 함 · §44③5호) → 재산가액 전부 증여재산가액';
      return r;
    }
    if (related) {
      r.th = Math.min(Math.floor(V * S.relRate / 100), S.relCap); r.ded = r.th;
      r.hit = d > 0 && d >= r.th; r.value = r.hit ? d - r.th : 0; r.minPrice = Math.max(0, V - r.th);
      r.law = '상증법 §35① · 시행령 §26② : 차액 ≥ MIN(시가 30%, 3억원) → 차액 − MIN(시가 30%, 3억원)';
    } else {
      r.th = Math.floor(V * S.othRate / 100); r.ded = S.othDed;
      r.hit = !o.reason && d > 0 && d >= r.th; r.value = r.hit ? Math.max(0, d - r.ded) : 0;
      r.minPrice = o.reason ? 0 : Math.max(0, V - Math.min(V, Math.max(r.ded, r.th - 1)));
      r.law = '상증법 §35② · 시행령 §26③④ : 거래 관행상 정당한 사유 없이 차액 ≥ 시가 30% → 차액 − 3억원' + (o.reason ? ' · 정당한 사유 있음 → 적용 안 함' : '');
    }
    return r;
  }
  
  function lowGift(o, g) {
    var b = lowBuy(o), t = b.value > 0 ? gift(Object.assign({}, g || {}, { amount: b.value, debt: 0 })) : null;
    return { b: b, tax: t, payable: t ? t.payableTax : 0, payable10: t ? t.payable10 : 0 };
  }
  
  function instAdd(d, y) { var p = String(d).split('-'), Y = +p[0] + y, M = +p[1], D = +p[2], L = new Date(Date.UTC(Y, M, 0)).getUTCDate(); return Y + '-' + (M < 10 ? '0' : '') + M + '-' + (Math.min(D, L) < 10 ? '0' : '') + Math.min(D, L); }
  function instDays(a, b) { var f = function (x) { var p = x.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }; return Math.round((f(b) - f(a)) / 864e5); }
  function instPart(T, n, defer, d0, rate, lab) {
    var per = Math.floor(T / (n + 1)), first = T - per * n, P = T - first, rows = [], left = P, prev = d0, it = 0;
    for (var k = 1; k <= n; k++) {
      var due = instAdd(d0, (defer ? R.inst.defer : 0) + k), days = instDays(prev, due), intr = Math.floor(left * days * rate / 365 + 1e-6);
      rows.push({ n: k, due: due, bal: left, days: days, principal: per, interest: intr, pay: per + intr, lab: lab }); it += intr; left -= per; prev = due;
    }
    return { lab: lab, tax: T, years: n, defer: !!defer, first: first, permitted: P, per: per, rows: rows, interest: it };
  }
  function instMax(T, cap) { return Math.max(0, Math.min(cap, Math.ceil(T / R.inst.perMin - 1e-9) - 2)); }   
  function installment(o) {
    o = o || {}; var I = R.inst, T = Math.max(0, Math.floor(num(o.tax))), gift = o.kind === 'gift', biz = !!o.biz, rate = has(o.rate) ? num(o.rate) : I.rate;
    var d0 = /^\d{4}-\d{2}-\d{2}$/.test(o.date || '') ? o.date : (function (d) { var z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); })(new Date());
    var law = '상증법 §71, §72 · 령 §68, §69 · ' + I.rateLaw;
    var r = { ok: false, kind: gift ? 'gift' : 'inh', tax: T, rate: rate, date: d0, parts: [], rows: [], interest: 0, first: 0, notes: [], law: law, maxYears: 0, bizMax: 0 };
    if (!(T > I.min)) { r.reason = '납부세액 ' + w(T) + ' = 2천만원 이하 → 연부연납 못 함(§71①)'; return r; }
    var capO = gift ? I.years.gift : I.years.inh, capB = gift ? I.years.giftBiz : (o.defer ? I.defer : I.years.inhBiz);
    var TB = biz ? Math.min(T, has(o.bizTax) ? Math.max(0, Math.floor(num(o.bizTax))) : T) : 0, TO = T - TB;
    r.maxYears = TO > 0 ? instMax(TO, capO) : 0; r.bizMax = TB > 0 ? instMax(TB, capB) : 0;
    var nO = TO > 0 ? Math.min(r.maxYears, has(o.years) ? Math.max(0, Math.floor(num(o.years))) : r.maxYears) : 0;
    var nB = TB > 0 ? Math.min(r.bizMax, has(o.bizYears) ? Math.max(0, Math.floor(num(o.bizYears))) : r.bizMax) : 0;
    if (has(o.years) && num(o.years) > r.maxYears && TO > 0) r.notes.push('신청 기간 ' + num(o.years) + '년 → ' + r.maxYears + '년으로 줄임(§71② 단서 각 회분 1천만원 초과 · 법정 최대 ' + capO + '년)');
    if (has(o.bizYears) && num(o.bizYears) > r.bizMax && TB > 0) r.notes.push((gift ? '과세특례 증여' : '가업') + ' 몫 기간 ' + num(o.bizYears) + '년 → ' + r.bizMax + '년으로 줄임');
    if (TB > 0) r.parts.push(nB > 0 ? instPart(TB, nB, !gift && !!o.defer && nB > 0, d0, rate, gift ? '과세특례(조특 §30의6) 증여 몫' : '가업·중소/중견 상속재산 몫') : { lab: '가업 몫', tax: TB, years: 0, first: TB, permitted: 0, rows: [], interest: 0 });
    if (TO > 0) r.parts.push(nO > 0 ? instPart(TO, nO, false, d0, rate, TB > 0 ? '그 밖 몫' : (gift ? '증여세' : '상속세')) : { lab: '그 밖 몫', tax: TO, years: 0, first: TO, permitted: 0, rows: [], interest: 0 });
    if (!r.parts.some(function (p) { return p.years > 0; })) { r.reason = '각 회분 1천만원 초과가 되는 기간이 없음(§71② 단서)'; return r; }
    var by = {};
    r.parts.forEach(function (p) { r.first += p.first; r.interest += p.interest; p.rows.forEach(function (x) { var b = by[x.due] || (by[x.due] = { due: x.due, principal: 0, interest: 0, pay: 0, bal: 0, days: x.days }); b.principal += x.principal; b.interest += x.interest; b.pay += x.pay; b.bal += x.bal; }); });
    r.rows = Object.keys(by).sort().map(function (k, i) { by[k].n = i + 1; return by[k]; });
    r.ok = true; r.years = Math.max(nO, nB); r.permitted = T - r.first; r.total = T + r.interest; r.extra = r.interest;
    r.notes.push('분할납부기한 = 신고기한(' + d0 + ') 뒤 해마다 같은 날 · 가산금 이율 연 ' + Math.round(rate * 1000) / 10 + '% 그대로(바뀌면 바뀐 날부터 새 이율 · 령 §69②) · 나눈 끝수 = 신고기한 때 냄 · 가산금 원 미만 버림');
    r.notes.push('담보 제공 필요(§71① · 국세징수법 §18 납세담보 = 금전·국공채·납세보증보험증권 등이면 신청일에 허가 본 것으로 봄) · 연부연납 신청서 = 신고와 함께(령 §67①)');
    if (biz && !gift) r.notes.push('가업 몫 = 상속세 × (기업상속재산 − 가업상속공제) ÷ (총상속재산 − 가업상속공제)(령 §68②) · 요건 = 령 §68③(최대주주 40%↑ 5년, 피상속인 경영 5년 등, 상속인 18세↑·임원 취임)');
    if (o.defer && !gift && TB > 0) r.notes.push('10년 거치 = 허가 후 10년이 되는 날부터 10년 나눠 냄(§71②1호가 · 령 §68①1호) · 가산금 = §72 문언대로 거치 기간 몫을 첫 회분에 더함(해마다 내도 합계 같음)');
    return r;
  }
  return { R: R, REL: REL, SH: SH, num: num, gift: gift, giftSpecial: giftSpecial, presumedInherit: presumedInherit, inherit: inherit, corpTax: corpTax, corpGift: corpGift, credited: credited, lowBuy: lowBuy, lowGift: lowGift, installment: installment };
})();
var ACQ = (function () {
  var P = 1000;                      
  var R = {
    base: 2 * P,                     
    lo: 600000000, hi: 900000000,    
    giftHeavy: 300000000,            
    luxStd: 900000000,               
    lowCap: 100000000, lowNon: 200000000, 
    reliefMax: 1200000000,           
    firstCut: 2000000, firstSmall: 3000000, firstEnd: '2028-12-31',
    
    firstFrom: '2020-07-10', firstNowFrom: '2022-06-21', firstSmallFrom: '2025-01-01',
    lawAsOf: '2026-01-01',           
    birthCut: 5000000, birthEnd: '2028-12-31', birthFrom: '2024-01-01',
    nongArea: 85,                    
    nongAreaRural: 100,              
    
    lowStdMax: 100000000,            
    undueAmt: 300000000, undueRate: 5,   
    famAmt: 300000000, famRate: 30,  
    selfFrom: '2024-01-10', selfTo: '2027-12-31', selfUnsoldTo: '2025-12-31', 
    penNo: 20, penNoFraud: 40, penUnder: 10, penUnderFraud: 40, 
    penDay: 22, penDayD: 100000, penCap: 75, 
    penSell: 80,                     
    
    holFixed: ['01-01', '03-01', '05-05', '06-06', '08-15', '10-03', '10-09', '12-25'], 
    holNew: ['05-01', '07-17'], holNewFrom: '2026-05-11', 
    holSub: ['03-01', '05-05', '08-15', '10-03', '10-09', '12-25'], 
    holSubNew: ['05-01', '07-17'],   
    cut10: 10,                       
    
    hLo: 1 * P, hHi: 3 * P,          
    hrDiv: 300000000, hrSub: 3,      
    sBuy: 4 * P, sBuyFarm: 3 * P,    
    sGift: 3.5 * P,                  
    sInh: 2.8 * P, sInhFarm: 2.3 * P, 
    sNew: 2.8 * P,                   
    heavyStd: 4 * P,                 
    h8Add: 4 * P, h12Add: 8 * P,     
    luxAdd: 8 * P,                   
    hqAdd: 4 * P,                    
    estSub: 4 * P, metroMul: 3,      
    nongStd: 2 * P                   
  };
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }
  function lastDay(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function addDays(s, n) { var t = new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10) + n)); return ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); }
  
  function dow(s) { return new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))).getUTCDay(); }
  function isHol(s, extra) {
    var md = s.slice(5), w = dow(s);
    if (w === 0 || w === 6) return true;
    if ((extra || []).indexOf(s) >= 0) return true;
    if (R.holFixed.indexOf(md) >= 0) return true;
    if (s >= R.holNewFrom && R.holNew.indexOf(md) >= 0) return true;
    {   
      for (var k = 1; k <= 3; k++) { var h = addDays(s, -k), hw = dow(h), hm = h.slice(5);
        if ((R.holSub.indexOf(hm) >= 0 || (h >= R.holNewFrom && R.holSubNew.indexOf(hm) >= 0)) && (hw === 0 || hw === 6)) {
          var d = addDays(h, 1); while (dow(d) === 0 || dow(d) === 6 || R.holFixed.indexOf(d.slice(5)) >= 0 || (d >= R.holNewFrom && R.holNew.indexOf(d.slice(5)) >= 0)) d = addDays(d, 1);
          if (d === s) return true; } }
    }
    return false;
  }
  function nextBiz(s, extra) { var d = s, n = 0; while (isHol(d, extra) && n < 15) { d = addDays(d, 1); n++; } return d; }
  function floor10(v) { return Math.floor(Math.round(v) / R.cut10) * R.cut10; }
  function addY(s, n) { var y = +s.slice(0, 4) + n, m = +s.slice(5, 7), d = +s.slice(8, 10); return ymd(y, m, Math.min(d, lastDay(y, m))); }
  function monthEndPlus(s, k) { 
    var y = +s.slice(0, 4), m = +s.slice(5, 7) + k; y += Math.floor((m - 1) / 12); m = ((m - 1) % 12) + 1; return ymd(y, m, lastDay(y, m));
  }
  function mulDiv(a, b, c) { return Number(BigInt(Math.round(a)) * BigInt(Math.round(b)) / BigInt(c)); } 
  function won0(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원'; }
  function pct(r) { var s = (r / P).toFixed(3).replace(/0+$/, '').replace(/\.$/, ''); return s + '%'; }

  
  function houseRate(v) {
    if (v <= R.lo) return R.hLo;
    if (v > R.hi) return R.hHi;
    var N = 2 * v - R.hrSub * R.hrDiv, D = R.hrDiv / 100;          
    return Math.floor((2 * N + D) / (2 * D)) * 10;   
  }

  
  function exCheck(I) {
    var k = I.ex, ok = true, why = '';
    if (k === 'low') { var lim = I.cap ? R.lowCap : R.lowNon; ok = I.std > 0 && I.std <= lim; why = ok ? '' : '시가표준액 ' + (I.cap ? '1억원' : '2억원') + ' 이하 아님(시가표준액 입력 확인)'; }
    if (k === 'unsold') { ok = !I.cap && I.area <= 85 && I.price <= 600000000 && I.date >= '2026-01-01' && I.date <= '2026-12-31'; why = ok ? '' : '수도권 밖, 85㎡ 이하, 6억원 이하, 2026.1.1.~12.31. 취득 중 못 맞춘 것 있음'; }
    if (k === 'popRent') { ok = I.date >= '2026-01-01' && I.date <= '2026-12-31'; why = ok ? '' : '2026.1.1.~12.31. 취득분만'; }
    return { ok: ok, why: why };
  }

  
  function selfCheck(I) {
    var k = I.selfEx, ok = true, w = [];
    if (k === 'newSmall' || k === 'oldSmall') {
      if (!(I.date >= R.selfFrom && I.date <= R.selfTo)) { ok = false; w.push('2024.1.10.~2027.12.31. 유상승계취득 아님'); }
      if (!(I.area > 0 && I.area <= 60)) { ok = false; w.push('전용 60㎡ 이하 아님(면적 입력 확인)'); }
      var cap = I.cap === false ? 300000000 : 600000000;
      if (!(I.price <= cap)) { ok = false; w.push('취득당시가액 ' + (I.cap === false ? '3억원' : '6억원(수도권)') + ' 이하 아님'); }
    } else if (k === 'unsold') {
      if (!(I.date >= R.selfFrom && I.date <= R.selfUnsoldTo)) { ok = false; w.push('2024.1.10.~2025.12.31. 최초 유상승계취득 아님'); }
      if (I.cap !== false) { ok = false; w.push('수도권 밖 아님'); }
      if (!(I.area > 0 && I.area <= 85)) { ok = false; w.push('전용 85㎡ 이하 아님'); }
      if (!(I.price <= 600000000)) { ok = false; w.push('취득당시가액 6억원 이하 아님'); }
    } else return null;
    var n = { newSmall: '신축 소형주택(다가구·연립·다세대·도시형, 영 §28의4②1호)', oldSmall: '소형 기축주택 + 60일 안 임대등록(영 §28의4②2호)', unsold: '지방 준공 후 미분양 아파트(영 §28의4②3호)' }[k];
    return { ok: ok, why: w, n: n };
  }
  var HXN = { inh: '상속 5년 안(영 §28의4⑥3호)', low: '시가표준액 1억원 이하 주택(⑥1호가 · 정비구역 등 제외)', off: '시가표준액 1억원 이하 오피스텔(⑥4호)', land: '시가표준액 1억원 이하 부속토지만(⑥5호)',
    small: '2024.1.10.~ 소형 신축·기축, 신축 오피스텔 등(⑥7~9호)', etc: '그 밖(가정어린이집·노인복지·사원임대·주택건설사업자 신축 보유·혼인 전 주택 등 ⑥1·2·6호)' };

  
  function calc(Iin) {
    if (Iin && !Iin._sub && !Iin._decl && Iin.cause === 'buy' && Iin.related && !(+Iin.part > 0) && !(Iin.fam && !Iin.famProof)) {   
      var mv0 = Math.round(+Iin.mv || 0), pr0 = Math.round(+Iin.price || 0), gp0 = mv0 - pr0;
      if (pr0 > 0 && gp0 > 0 && (gp0 >= R.undueAmt || gp0 * 100 >= mv0 * R.undueRate)) {
        var d = calc0(Object.assign({}, Iin, { _decl: 1 }));
        if (d.err) return d;
        var m = calc0(Object.assign({}, Iin, { price: mv0, related: false, _decl: 1 }));
        if (m.err) return m;
        m.undue = { gap: gp0, total: m.total, base: m.base, rate: m.rate, add: m.total - d.total, adopted: 'mv', decl: { total: d.total, total10: d.total10, base: d.base, rate: d.rate } };
        m.declared = d;
        if (d.famLow) m.famLow = d.famLow;
        m.dual = (m.dual || []).concat((d.dual || []).filter(function (s) { return /^배우자·직계존비속 저가 매매/.test(s); }));
        m.dual.unshift('특수관계인 저가 취득 — 차액 ' + won0(gp0) + (gp0 >= R.undueAmt ? '(3억원 이상)' : '(시가인정액의 5% 이상)') + ' : 시가인정액 ' + won0(mv0) + ' 기준(본값 · 지방자치단체가 부당행위로 결정할 때) ' + won0(m.total) + ' / 신고가액(사실상취득가격) ' + won0(pr0) + ' 기준 ' + won0(d.total) + '(−' + won0(m.total - d.total) + ') — §10의3②, 영 §18의2 「결정할 수 있다」');
        (m.notes = m.notes || []).unshift('취득당시가액 = 시가인정액 ' + won0(mv0) + '(특수관계인에게서 싸게 산 부당행위 · §10의3② · 영 §18의2) — 실제 낸 값 ' + won0(pr0));
        m.baseSrc = 'undueMv';
        return m;
      }
    }
    return calc0(Iin);
  }

  function calc0(Iin) {
    var I = JSON.parse(JSON.stringify(Iin));
    ['price', 'std', 'mv'].forEach(function (k) { I[k] = Math.round(+I[k] || 0); });
    I.share = +I.share || 100; I.area = +I.area || 0;
    var err = [];
    if (!(I.price > 0)) err.push('가액을 넣어 주세요');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(I.date || '')) err.push('취득일을 넣어 주세요');
    if (I.share <= 0 || I.share > 100) err.push('지분은 0 초과 100 이하');
    if (err.length) return { err: err };

    
    var bx = { src: '', notes: [], dual: [], defaults: [] };
    
    if (I.cause === 'buy' && I.fam && !I.famProof && !I.part) {
      bx.src = 'fam'; I.cause = 'gift'; I.famGift = true;
      if (I.mv > 0) I.price = I.mv; else bx.defaults.push('시가인정액 칸 비움 → 매매 대가를 시가인정액으로 둠');
    }
    var house = I.kind === 'house', c = I.cause, corp = I.owner === 'corp';
    
    var base = +I.part > 0 ? Math.round(+I.part) : Math.floor(I.price * I.share / 100);
    var baseSrc = +I.part > 0 ? 'part' : { buy: 'real', gift: 'mv', inh: 'std', 'new': 'real' }[c] || 'real';
    
    var lowStd = c === 'gift' && !(+I.part > 0) && I.std > 0 && I.std <= R.lowStdMax;
    if (lowStd) {
      if (I.basePick === 'std') { base = Math.floor(I.std * I.share / 100); baseSrc = 'std'; }
      else if (!I.basePick) bx.defaults.push('시가표준액 1억원 이하 무상취득 — 과세표준 고르기 칸 비움 → 시가인정액(가액 칸)으로 계산 · 시가표준액을 고르면 ' + won0(Math.floor(I.std * I.share / 100)) + '(§10의2②2호)');
    }
    var S, hb = false, why = [], mode = 'std', sp15 = false, lux = false, metro = '';
    var t2 = null, exr = null, cnt = null, cntRaw = null, cntX = null;

    if (house) {
      if (c === 'buy') { S = houseRate(I.price); hb = true; why.push('주택 유상 표준세율 ' + pct(S) + (I.price > R.lo && I.price <= R.hi ? '(6억원 초과 9억원 이하 구간식)' : '') + ', §11①8호'); }
      else if (c === 'gift') { S = R.sGift; why.push('무상취득 표준세율 3.5%, §11①2호'); }
      else if (c === 'inh') { S = R.sInh; why.push('상속 표준세율 2.8%, §11①1호나목'); }
      else { S = R.sNew; why.push('원시취득 표준세율 2.8%, §11①3호'); }
      var adj = !!I.adj && !I.preAdj;
      if (I.adj && I.preAdj) why.push('조정대상지역 지정고시일 전 계약 → 지정 전 취득으로 봄(§13의2④)');

      if (c === 'buy') {
        
        var hxSum = 0, hxL = [];
        if (I.hx) Object.keys(HXN).forEach(function (k) { var v = Math.max(0, Math.round(+I.hx[k] || 0)); if (v) { hxSum += v; hxL.push(HXN[k] + ' ' + v); } });
        var sx = I.selfEx ? selfCheck(I) : null;
        cntRaw = 1 + (+I.nH || 0) + (+I.nI || 0) + (+I.nB || 0) + (+I.nO || 0);
        cnt = Math.max(1, cntRaw - (+I.nX || 0) - hxSum - (sx && sx.ok ? 1 : 0));
        cntX = { raw: cntRaw, nX: +I.nX || 0, hx: hxSum, hxL: hxL, self: sx };
        if (hxL.length) why.push('주택 수 제외 ' + hxSum + '(' + hxL.join(', ') + '), 영 §28의4⑥');
        if (sx && sx.ok) why.push(sx.n + ' → 이번 취득 주택은 주택 수에서 뺌(기존 주택 수 세율), 영 §28의4②');
        var firstOK = !corp && I.relief === 'first' && I.price <= R.reliefMax && I.date <= R.firstEnd && I.date >= R.firstNowFrom;   
        if (I.ex) exr = exCheck(I);
        var exOK = exr && exr.ok;
        if (corp) {
          if (exOK && !I.corpNew) why.push('법인이지만 중과 제외 주택 → 표준세율(영 §28의2, 「2026 주택과 세금」 p.47)');
          else { mode = 'h12'; why.push('법인 주택 유상취득 12%(4% + 2% × 4), §13의2①1호' + (exOK && I.corpNew ? ', 중과 제외 주택이지만 대도시 신설 5년 안 법인 → 높은 세율(§13②, §16⑤)' : '')); }
        } else if (firstOK) {
          why.push('생애최초 감면 대상 → 중과세율 적용 안 함(지특법 §36의3① 괄호)');
        } else if (exOK) {
          why.push('중과 제외 주택 → 주택 수와 무관하게 표준세율(영 §28의2)');
        } else {
          if (adj) {
            if (cnt === 2) {
              if (I.temp2) { why.push('조정대상지역 2주택이지만 일시적 2주택 → 표준세율(§13의2①2호 괄호, 영 §28의5)'); t2 = { years: I.prevAdj ? 2 : 3 }; t2.until = addY(I.date, t2.years); }
              else { mode = 'h8'; why.push('조정대상지역 1세대 2주택 8%(4% + 2% × 2), §13의2①2호'); }
            } else if (cnt >= 3) { mode = 'h12'; why.push('조정대상지역 1세대 ' + cnt + '주택 12%(4% + 2% × 4), §13의2①3호'); }
            else why.push('1세대 1주택 → 표준세율');
          } else {
            if (cnt === 3) { mode = 'h8'; why.push('조정대상지역 밖 1세대 3주택 8%, §13의2①2호'); }
            else if (cnt >= 4) { mode = 'h12'; why.push('조정대상지역 밖 1세대 ' + cnt + '주택 12%, §13의2①3호'); }
            else why.push('조정대상지역 밖 ' + cnt + '주택 → 표준세율');
          }
        }
      } else if (c === 'gift' && I.divSplit) {
        
        sp15 = true; why.push('이혼 재산분할 특례 3.5% − 2% = 1.5%, §15①6호' + (adj && I.std >= R.giftHeavy ? ' · 조정대상지역 3억원 이상이어도 무상 중과 제외(영 §28의6②2호)' : ''));
      } else if (c === 'gift') {
        if (adj && I.std >= R.giftHeavy && !(I.donorOne && !corp)) { mode = 'h12'; why.push('조정대상지역 시가표준액 3억원 이상 주택 무상취득 12%, §13의2②, 영 §28의6①'); }
        else if (adj && I.std >= R.giftHeavy) why.push('조정대상지역 3억원 이상이지만 1세대 1주택자로부터 배우자·직계존비속 증여 → 중과 제외(영 §28의6②)');
        else if (adj) why.push('조정대상지역이지만 시가표준액 3억원 미만 → 3.5%');
      } else if (c === 'inh' && I.inhNone) { sp15 = true; why.push('무주택 가구 1주택 상속 특례 2.8% − 2% = 0.8%, §15①2호가목'); }
      
      if (corp && c !== 'buy' && mode === 'std' && (I.corpNew || I.metro === 'est' || I.metro === 'both')) { metro = 'est'; why.push('대도시 설립·전입 5년 안 법인 주택 ' + ({ gift: '무상', inh: '상속', 'new': '원시' }[c] || '') + '취득 → 표준세율 × 3 − 4%, §13②'); }
      if (I.lux) { lux = true; why.push('고급주택 + 8%(2% × 4), §13⑤3호' + (mode !== 'std' ? ', §13의2③' : '')); }
    } else {
      var farm = !!I.farm;
      if (c === 'buy') { S = farm ? R.sBuyFarm : R.sBuy; why.push((farm ? '농지 유상 3%, §11①7호가목' : '부동산 유상 4%, §11①7호나목')); }
      else if (c === 'gift') { S = R.sGift; why.push('무상취득 3.5%, §11①2호'); if (I.divSplit) { sp15 = true; why.push('이혼 재산분할 특례 3.5% − 2% = 1.5%, §15①6호'); } }
      else if (c === 'inh') { S = farm ? R.sInhFarm : R.sInh; why.push(farm ? '농지 상속 2.3%, §11①1호가목' : '상속 2.8%, §11①1호나목'); if (farm && I.selfFarm) { sp15 = true; why.push('자경농지 상속 특례 2.3% − 2%, §15①2호나목'); } }
      else { S = R.sNew; why.push('원시취득 2.8%, §11①3호'); }
      if (corp && I.metro) {
        metro = I.metro;
        
        
        var hqLand = !!I.hqLand && c !== 'new';
        if ((metro === 'hq' || metro === 'both') && c !== 'new' && !hqLand) { why.push('§13① 본점 중과는 신축·증축 건축물과 그 부속토지만 — 신축·증축 건축물의 부속토지가 아니라 ' + (metro === 'both' ? '§13②만 적용' : '적용 안 함')); metro = metro === 'both' ? 'est' : ''; }
        if (hqLand && (metro === 'hq' || metro === 'both')) why.push('본점·주사무소용 신축·증축 건축물의 부속토지 → §13① 「건축물 … 과 그 부속토지」');
        if (metro === 'hq') why.push('과밀억제권역 본점 신축' + (hqLand ? ' 부속토지' : '') + ' + 4%(2% × 2), §13①');
        if (metro === 'est') why.push('대도시 법인 중과 표준세율 × 3 − 4%, §13②');
        if (metro === 'both') why.push('§13①, ② 동시 = 표준세율 × 3, §13⑥');
      }
    }

    
    function acqRate(s, heavyStd) {
      var r;
      if (mode === 'h8') r = heavyStd + R.h8Add;
      else if (mode === 'h12') r = heavyStd + R.h12Add;
      else if (sp15) r = s - R.base;               
      else r = s;
      if (metro === 'hq') r = s + R.hqAdd;
      if (metro === 'est') r = R.metroMul * s - R.estSub;
      if (metro === 'both') r = R.metroMul * s;
      if (lux) r += R.luxAdd;
      return r;
    }
    var rate = acqRate(S, R.heavyStd);
    var eRate;
    if (mode !== 'std') eRate = (R.heavyStd - R.base) / 5;                 
    else { eRate = hb ? S / 10 : Math.max(S - R.base, 0) / 5; if (metro === 'est' || metro === 'both') eRate *= R.metroMul; }
    var nongEx = '';
    var nA = I.rural ? R.nongAreaRural : R.nongArea;   
    if (house && I.area <= nA) nongEx = '전용 ' + I.area + '㎡ — 국민주택규모(' + nA + '㎡' + (I.rural ? ' · 수도권 밖 도시지역 아닌 읍·면, 주택법 §2 6호' : '') + ') 이하 주택 비과세(농특세법 §4 11호, 영 §4⑤)';
    else if (sp15 && I.divSplit) nongEx = '§15①6호 재산분할 — 농특세 = 표준세율 2%로 계산한 취득세(2% − 중과기준세율 2% = 0)의 10%(농특세법 §5①6호 문언) → 0';
    else if (sp15) nongEx = '§15①2호 특례 취득 비과세(농특세법 §4 10의4호)';
    var nRate = nongEx ? 0 : acqRate(R.nongStd, R.nongStd) / 10;

    var acq0 = mulDiv(base, rate, 100 * P), edu = mulDiv(base, eRate, 100 * P), nong = mulDiv(base, nRate, 100 * P);

    
    var red = null;
    if (house && c === 'buy' && !corp && I.relief) {
      var tax11 = mulDiv(base, S, 100 * P), ok = true, rw = [];
      if (I.price > R.reliefMax) { ok = false; rw.push('취득당시가액 12억원 초과'); }
      if (I.relief === 'first') {
        if (I.date > R.firstEnd) { ok = false; rw.push('2028.12.31. 뒤 취득'); }
        
        if (I.date < R.firstFrom) { ok = false; rw.push('2020.7.10. 전 취득 — 생애최초 감면(지특법 §36의3)은 2020.7.10. 이후 취득분부터(부칙 2020.8.12. 제17474호 §4)'); }
        else if (I.date < R.firstNowFrom) { ok = false; rw.push('2022.6.21. 전 취득 — 지금 감면(12억원 이하, 200만원 공제)은 2022.6.21. 이후 취득분부터(부칙 2023.3.14. 제19232호 §5) · 그때 법(부부 합산소득 7천만원 이하, 3억원(수도권 4억원) 이하, 1.5억원 이하 면제 · 초과 50% 경감)은 이 계산기에 없음 [확인 필요]'); }
        var smallOld = I.small && I.date < R.firstSmallFrom;   
        var cut0 = I.small && !smallOld ? R.firstSmall : R.firstCut, cut = cut0, jn = '';
        if (smallOld) bx.notes.push('소형주택 300만원 한도(지특법 §36의3①1호)는 2025.1.1. 이후 납세의무 성립분부터(부칙 2024.12.31. 제20632호 §2) → 그 전 취득은 200만원');
        
        
        if (I.share < 100) {
          if (I.coRelief !== '' && I.coRelief != null && isFinite(+I.coRelief)) { cut = Math.max(0, cut0 - Math.max(0, Math.round(+I.coRelief))); jn = '총 한도 ' + won0(cut0) + ' − 다른 공동 취득자 감면 ' + won0(Math.max(0, Math.round(+I.coRelief))); }
          else if (I.coFirst === 'n') jn = '다른 공동 취득자 감면 없음 → 총 한도 ' + won0(cut0) + ' 그대로';
          else {
            cut = Math.floor(cut0 * I.share / 100); jn = '총 한도 ' + won0(cut0) + ' × 지분 ' + I.share + '%';
            if (I.coFirst !== 'y') bx.defaults.push('공동 취득 — 다른 공동 취득자도 생애최초 감면을 받는지 칸 비움 → 받는 것으로 보고 총 한도 ' + won0(cut0) + '(지특법 §36의3②)를 지분 비율로 나눔 = ' + won0(cut));
          }
        }
        red = { n: '생애최초 주택 구입 감면(지특법 §36의3①' + (I.small && !smallOld ? '1호' : '2호') + (jn ? ', ②' : '') + ')', cut: cut };
        if (jn) { red.cut0 = cut0; red.joint = jn; }   
      } else {
        var b = I.birthD || '';
        if (!b) { ok = false; rw.push('출산일 없음'); }
        else {
          if (b > R.birthEnd) { ok = false; rw.push('2028.12.31. 뒤 출산'); }
          if (I.date < R.birthFrom) { ok = false; rw.push('2024.1.1. 전 취득'); }
          if (I.date > addY(b, 5) || I.date < addY(b, -1)) { ok = false; rw.push('출산일부터 5년 안(출산 전 1년 안 포함) 취득 아님'); }
        }
        red = { n: '출산·양육 주택 취득 감면(지특법 §36의5①)', cut: R.birthCut };
      }
      red.tax11 = tax11; red.ok = ok; red.why = rw;
      red.amt = ok ? Math.min(tax11, red.cut, acq0) : 0;
      red.nong = (ok && !nongEx) ? Math.floor(red.amt * 20 / 100) : 0;   
    }
    var acq = acq0 - (red ? red.amt : 0);
    var nongT = nong + (red ? red.nong : 0);
    
    var exempt17 = base > 0 && base <= 500000;
    if (exempt17) { acq = 0; edu = 0; nongT = 0; }
    var total = acq + edu + nongT;

    
    var due, dueWhy;
    if (c === 'inh') { due = monthEndPlus(I.date, I.abroad ? 9 : 6); dueWhy = '상속개시일이 속하는 달의 말일부터 ' + (I.abroad ? '9' : '6') + '개월'; }
    else if (c === 'gift') { due = monthEndPlus(I.date, 3); dueWhy = '취득일(증여계약일)이 속하는 달의 말일부터 3개월'; }
    else if (I.burden) { due = monthEndPlus(I.date, 3); dueWhy = '부담부 증여 — 취득일이 속하는 달의 말일부터 3개월'; }
    else { due = addDays(I.date, 60); dueWhy = '취득일부터 60일'; }
    var dueRaw = due; due = nextBiz(dueRaw, I.holidays);
    if (due !== dueRaw) dueWhy += ' · 그 날(' + dueRaw + ')이 토·일·공휴일 → 다음 날(지방세기본법 §24①)';

    var out = { I: I, base: base, S: S, rate: rate, eRate: eRate, nRate: nRate, nongEx: nongEx, mode: mode, sp15: sp15, lux: lux, metro: metro,
      acq0: acq0, acq: acq, edu: edu, nong: nong, nongT: nongT, total: total, red: red, why: why, cnt: cnt, t2: t2, exr: exr,
      sumRate: rate + eRate + nRate, due: due, dueWhy: dueWhy, dueRaw: dueRaw };
    
    out.acq10 = floor10(acq); out.edu10 = floor10(edu); out.nong10 = floor10(nongT); out.total10 = out.acq10 + out.edu10 + out.nong10;
    
    if (exempt17) out.exempt17 = true; if (exempt17) bx.defaults.push('취득가액 50만원 이하 → 취득세 면세점(지방세법 §17①) · 1년 안에 붙은 토지, 건축물을 또 취득하면 합쳐서 판정(§17②)');
    out.baseSrc = baseSrc; out.lowStd = lowStd; out.cntX = cntX; out.famGift = !!I.famGift;
    out.dual = bx.dual; out.defaults = bx.defaults;
    if (sp15 && I.divSplit && !(house && I.area <= (I.rural ? R.nongAreaRural : R.nongArea))) {   
      var nAlt = mulDiv(base, R.nongStd / 10, 100 * P);   
      out.nongAlt = nAlt; out.dual.push('재산분할 농어촌특별세 : 0원(농특세법 §5①6호 문언 · 표준세율 2%로 계산한 취득세가 §15① 특례 뒤 0) = 합계 ' + won0(total) + ' / 과세로 볼 때(§4 10의4호 비과세는 지방세법 §15①1~3호만 · 6호 재산분할은 빠짐) ' + won0(nAlt) + ' = 합계 ' + won0(total + nAlt) + ' · 예규, 심판례, 판례 못 찾음');
    }
    if (red && red.ok && red.amt > 0 && edu > 0) {   
      var eduR = edu - mulDiv(edu, red.amt, acq0);
      out.dual.push('지방교육세 : 조문 문언(지방세법 §151①1호다목1)은 감면율을 정한 경우만 → 공제액 방식 감면은 본문) = ' + won0(edu) + ' / 감면 비율만큼 줄인 값(일부 계산기) = ' + won0(eduR) + '(차이 ' + won0(edu - eduR) + ') · 예규, 심판례 못 찾음 — 문언 기준 값으로 둠');
    }
    var sub = function (o2) { o2 = Object.assign({}, Iin, o2, { _sub: 1 }); delete o2.pen; return calc0(o2); };
    if (!Iin._sub) {
      
      if (t2) { var h2 = sub({ temp2: false }); if (!h2.err) { t2.heavyRate = h2.rate; t2.extra = h2.total - total; t2.extraAcq = h2.acq - acq; } }
      
      if (c === 'buy' && I.related && !Iin._decl && I.mv > I.price && !(+I.part > 0)) {
        var gap = I.mv - I.price, hit = gap >= R.undueAmt || gap * 100 >= I.mv * R.undueRate;
        if (hit) { var u = sub({ price: I.mv, related: false }); out.undue = { gap: gap, total: u.total, base: u.base, rate: u.rate, add: u.total - total };
          out.dual.push('특수관계인 저가 취득 — 차액 ' + won0(gap) + (gap >= R.undueAmt ? '(3억원 이상)' : '(시가인정액의 5% 이상)') + ' : 신고가액(사실상취득가격) 기준 ' + won0(total) + ' / 지방자치단체가 부당행위로 시가인정액 ' + won0(I.mv) + ' 기준 결정 시 ' + won0(u.total) + '(+' + won0(u.total - total) + ') — §10의3②, 영 §18의2 「결정할 수 있다」'); }
        else bx.notes.push('특수관계인 거래지만 차액 ' + won0(gap) + ' < 3억원이고 시가인정액의 5% 미만 → 부당행위 아님(영 §18의2)');
      }
      
      if (c === 'buy' && I.fam && I.famProof && I.mv > I.price && !(+I.part > 0)) {
        var g2 = I.mv - I.price;
        if (g2 >= R.famAmt || g2 * 100 >= I.mv * R.famRate) { var fg = sub({ fam: true, famProof: false });
          out.famLow = { gap: g2, total: fg.total, rate: fg.rate };
          out.dual.push('배우자·직계존비속 저가 매매 — 차액 ' + won0(g2) + ' : 유상(대가 증명) ' + won0(total) + ' / 증여로 볼 때(§7⑪4호 단서, 2026 개정 · 「2026 주택과 세금」 p.24 「차액 3억원 또는 30% 이상」) ' + won0(fg.total) + ' — 위임 시행령 조문 원문 못 찾음 [확인 필요]'); }
      }
    }
    if (I.pen && !Iin._sub) out.pen = penalty(I.pen, out);
    out.notes = bx.notes;
    out.steps = steps(I, out, { house: house, c: c, corp: corp, hb: hb, cnt: cnt });
    out.flags = flags(I, out);
    return out;
  }

  
  
  
  function daysBetween(a, b) { return Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 86400000); }
  function addM(s, k) { var y = +s.slice(0, 4), m = +s.slice(5, 7) + k, d = +s.slice(8, 10); y += Math.floor((m - 1) / 12); m = ((m - 1) % 12) + 1; return ymd(y, m, Math.min(d, lastDay(y, m))); }
  function penalty(p, o) {
    var due = o.due, acq = o.acq, edu = o.edu, L = [], t = { acqRep: 0, acqDay: 0, eduDay: 0, sell: 0 };
    var ok = function (s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || ''); };
    var payD = ok(p.payD) ? p.payD : (ok(p.asOf) ? p.asOf : ''), repD = ok(p.reportD) ? p.reportD : '';
    if (!payD && !repD) return { err: '신고일·납부일(또는 계산 기준일)을 넣어 주세요', total: 0, lines: [] };
    var noRep = !repD || repD > due, rAmt = p.reportAmt === '' || p.reportAmt == null ? acq : Math.max(0, Math.round(+p.reportAmt));
    if (p.sellNoReport && noRep) {
      t.sell = mulDiv(acq, R.penSell, 100);
      L.push('신고 없이 매각 : 산출세액 ' + won0(acq) + ' × 80% = ' + won0(t.sell) + ' (§21② — 무신고·납부지연 가산세 대신)');
    } else {
      if (noRep) {
        var r0 = p.fraud ? R.penNoFraud : R.penNo, a0 = mulDiv(acq, r0, 100), cut = 0, cutW = '';
        if (repD) { var m1 = addM(due, 1), m3 = addM(due, 3), m6 = addM(due, 6);
          cut = repD <= m1 ? 50 : repD <= m3 ? 30 : repD <= m6 ? 20 : 0; cutW = cut ? ' − 기한 후 신고 ' + (repD <= m1 ? '1개월' : repD <= m3 ? '3개월' : '6개월') + ' 안 감면 ' + cut + '%(지방세기본법 §57②2호)' : ''; }
        t.acqRep = a0 - mulDiv(a0, cut, 100);
        L.push((repD ? '기한 후 신고' : '무신고') + ' 가산세 : ' + won0(acq) + ' × ' + r0 + '%' + cutW + ' = ' + won0(t.acqRep) + ' (지방세기본법 §53' + (p.fraud ? '②' : '①') + ')');
      } else if (rAmt < acq) {
        var r1 = p.fraud ? R.penUnderFraud : R.penUnder; t.acqRep = mulDiv(acq - rAmt, r1, 100);
        L.push('과소신고 가산세 : (' + won0(acq) + ' − 신고 ' + won0(rAmt) + ') × ' + r1 + '% = ' + won0(t.acqRep) + ' (지방세기본법 §54' + (p.fraud ? '②' : '①') + ')');
      }
      
      var unpaid = payD && payD > due ? (noRep ? acq : Math.max(0, acq - rAmt)) : 0, dd = payD ? Math.max(0, daysBetween(due, payD)) : 0;
      if (unpaid > 0 && dd > 0) {
        var x = mulDiv(unpaid * dd, R.penDay, R.penDayD), cap = mulDiv(unpaid, R.penCap, 100);
        t.acqDay = Math.min(x, cap);
        L.push('납부지연 가산세(취득세) : ' + won0(unpaid) + ' × ' + dd + '일 × 22/100,000 = ' + won0(x) + (x > cap ? ' → 한도 75% ' + won0(cap) : '') + ' (지방세기본법 §55①1호, 영 §34①)');
      }
    }
    var eUnpaid = payD && payD > due && noRep && !(p.sellNoReport) ? edu : 0, ed = payD ? Math.max(0, daysBetween(due, payD)) : 0;   
    if (eUnpaid > 0 && ed > 0) { var ex = mulDiv(eUnpaid * ed, R.penDay, R.penDayD), ec = mulDiv(eUnpaid, R.penCap, 100); t.eduDay = Math.min(ex, ec);
      L.push('납부지연 가산세(지방교육세) : ' + won0(eUnpaid) + ' × ' + ed + '일 × 22/100,000 = ' + won0(t.eduDay) + ' — 지방교육세는 신고불성실 가산세 없음 (§153①②)'); }
    
    t.nongDay = 0;
    var nUnpaid = payD && payD > due && noRep && !(p.sellNoReport) ? (o.nongT || 0) : 0;
    if (nUnpaid > 0 && ed > 0) { var nd = Math.min(ed, 1826); t.nongDay = mulDiv(nUnpaid * nd, R.penDay, R.penDayD);
      L.push('납부지연 가산세(농어촌특별세) : ' + won0(nUnpaid) + ' × ' + nd + '일 × 22/100,000 = ' + won0(t.nongDay) + ' — 국세기본법 §47의4①1호 · 농특세 무신고 가산세 없음(§47의2① 괄호)'); }
    var tot = t.acqRep + t.acqDay + t.eduDay + t.sell + t.nongDay;
    var tot10 = floor10(t.acqRep + t.acqDay + t.sell) + floor10(t.eduDay) + floor10(t.nongDay);
    return { lines: L, parts: t, total: tot, total10: tot10, days: ed, payD: payD, reportD: repD, noReport: noRep, payNow: o.total + tot, payNow10: (o.total10 != null ? o.total10 : o.total) + tot10 };
  }

  
  function steps(I, o, x) {
    var S = [], add = function (id, n, v, law, s) { S.push({ id: id, n: n, v: v, law: law || '', s: s || '' }); };
    var BL = { real: ['사실상취득가격', '§10의3①'], mv: ['시가인정액', '§10의2①'], std: [x.c === 'inh' ? '시가표준액(상속)' : '시가표준액(1억원 이하 선택)', x.c === 'inh' ? '§10의2②1호' : '§10의2②2호, 영 §14의2'], part: ['나눈 몫(부담부증여)', '§10의2⑥, 영 §14의4'] };
    var bl = BL[o.baseSrc] || BL.real; if (x.c === 'new' && o.baseSrc === 'real') bl = ['사실상취득가격(원시)', '§10의4'];
    if (I.tradeLaw && o.baseSrc === 'real') bl = [I.tradeName || '교환·대물변제 취득당시가액', I.tradeLaw];   
    add('base', '과세표준', o.base, bl[1], bl[0] + (I.share < 100 ? ' × 지분 ' + I.share + '%' : '') + (o.famGift ? ' · 배우자·직계존비속 매매 → 증여(§7⑪)' : ''));
    if (x.house && x.c === 'buy') { var cx = o.cntX, xn = cx ? cx.nX + cx.hx + (cx.self && cx.self.ok ? 1 : 0) : 0;
      add('cnt', x.corp ? '취득자 = 법인' : '1세대 주택 수', x.corp ? '주택 수 무관' : o.cnt + '주택', x.corp ? '§13의2①1호' : '§13의3, 영 §28의4', !x.corp && xn ? '이번 주택 포함 ' + cx.raw + '개 − 제외 ' + xn : (x.corp ? '' : '이번 주택 포함')); }
    add('std', '표준세율', pct(o.S), x.house && x.c === 'buy' ? '§11①8호' : x.c === 'inh' ? '§11①1호' : x.c === 'gift' ? '§11①2호' : x.c === 'new' ? '§11①3호' : '§11①7호');
    var hv = o.mode === 'h8' ? '8% 중과' : o.mode === 'h12' ? '12% 중과' : '중과 아님';
    if (x.house && (x.c === 'buy' || x.c === 'gift')) add('heavy', '주택 중과 판정', hv, x.c === 'gift' ? '§13의2②, 영 §28의6' : '§13의2①, 영 §28의2·§28의5', o.t2 ? '일시적 2주택' : '');
    if (o.sp15) add('sp15', '세율 특례(− 2%)', pct(o.rate), I.divSplit ? '§15①6호' : '§15①2호');
    if (o.lux) add('lux', '고급주택 + 8%', '중과', '§13⑤3호' + (o.mode !== 'std' ? ', §13의2③' : ''));
    if (o.metro) add('metro', '과밀억제권역 법인 중과', { hq: '§13① + 4%', est: '§13② × 3 − 4%', both: '§13⑥ × 3' }[o.metro], '§13①②⑥, §16⑤');
    add('rate', '적용 세율(취득세)', pct(o.rate), '', '합계 ' + pct(o.sumRate) + ' = 취득세 ' + pct(o.rate) + ' + 지방교육세 ' + pct(o.eRate) + ' + 농특세 ' + pct(o.nRate));
    add('acq0', '산출세액', o.acq0, '과세표준 × 세율');
    if (o.red) add('red', '감면', o.red.ok ? -o.red.amt : '요건 미달', I.relief === 'first' ? '지특법 §36의3' : '지특법 §36의5');
    if (o.exempt17) add('ex17', '면세점', '취득가액 50만원 이하 → 부과 안 함', '§17①', '1년 안 인접 토지·건축물 취득은 합쳐 판정(§17②)');
    add('acq', '취득세', o.acq);
    add('edu', '지방교육세', o.edu, '§151①1호');
    add('nong', '농어촌특별세', o.nongT, '농특세법 §5①', o.nongEx ? '비과세' : '');
    add('total', '납부할 세액', o.total, '', '취득세 + 지방교육세 + 농특세');
    if (o.total10 !== o.total) add('total10', '납부할 세액(세목별 10원 미만 버림)', o.total10, '국고금 관리법 §47①, 지방세기본법 §59', '취득세 ' + won0(o.acq10) + ' + 지방교육세 ' + won0(o.edu10) + ' + 농특세 ' + won0(o.nong10));
    add('due', '신고·납부 기한', o.due, '§20①' + (o.dueRaw && o.dueRaw !== o.due ? ', 지방세기본법 §24①' : ''), o.dueWhy);
    if (o.pen && !o.pen.err) add('pen', '가산세', o.pen.total, '지방세기본법 §53~55', '가산세 포함 ' + won0(o.pen.payNow));
    return S;
  }

  
  
  
  function burden(Iin) {
    var I = JSON.parse(JSON.stringify(Iin)), V = Math.round(+I.price || 0), D0 = Math.round(+I.debt || 0), D = Math.min(D0, V), f = [], dual = [], dflt = [];
    if (!(V > 0)) return { err: ['시가인정액(전체)을 넣어 주세요'] };
    if (D0 > V) f.push('채무부담액 ' + won0(D0) + ' > 시가인정액 → 시가인정액 한도로 둠(영 §14의4①)');
    var share = +I.share || 100, debtAsGift = !!I.fam && !I.famProof;
    var Vs = Math.floor(V * share / 100), Ds = Math.min(D, Vs);
    var base = { kind: I.kind || 'house', owner: I.owner || 'person', price: V, share: 100, burden: true };
    var giftPart = debtAsGift ? Vs : Vs - Ds;
    var g = giftPart > 0 ? calc(Object.assign({}, I, base, { cause: 'gift', part: giftPart, fam: false, relief: '' })) : null;
    var b = (!debtAsGift && Ds > 0) ? calc(Object.assign({}, I, base, { cause: 'buy', price: Ds, part: Ds, fam: false, inhNone: false })) : null;
    if ((g && g.err) || (b && b.err)) return { err: (g && g.err) || b.err };
    if (debtAsGift && D > 0) f.push('배우자·직계존비속 부담부 증여 — 채무 인수 대가(취득자 소득, 재산 처분 등) 증명이 없으면 채무분도 증여로 봄(§7⑫ 단서 → §7⑪) · 증명하면 「대가 증명」을 켜서 채무분 유상으로');
    if (!debtAsGift && D > 0) f.push('채무부담액 = 취득일이 속하는 달 말일부터 3개월 안 인수를 입증한 채무(저당권·금융채무·임대보증금 등, 영 §14의4②) · 유상분 세율 판정 가액 = 채무부담액(§11①8 취득당시가액, §10의2⑥ · 전체 주택 가액 환산은 지분 취득만)');
    var tot = (g ? g.total : 0) + (b ? b.total : 0), S = [], pr = function (k, fm) { return [['무상분', g ? fm(g[k]) : '—'], ['유상분', b ? fm(b[k]) : '—']]; }, id = function (v) { return v; };
    var add = function (i2, n, v, law, s2, pair) { S.push({ id: i2, n: n, v: v, law: law || '', s: s2 || '', pair: pair || null }); };
    add('split', '과세표준 나누기', Vs, '§7⑫, §10의2⑥, 영 §14의4', debtAsGift ? '채무분도 증여(§7⑪)' : '시가인정액 − 채무부담액 / 채무부담액', [['무상분', giftPart], ['유상분', b ? Ds : 0]]);
    if (b && (I.kind || 'house') === 'house') add('cnt', '유상분 1세대 주택 수', b.cnt + '주택', '§13의3, 영 §28의4');
    add('std', '표준세율', '', '§11①2호 · §11①8호', '', pr('S', pct));
    add('heavy', '중과 판정', '', '§13의2①②', '', [['무상분', g ? (g.mode === 'std' ? '중과 아님' : '12% 중과') : '—'], ['유상분', b ? (b.mode === 'h8' ? '8% 중과' : b.mode === 'h12' ? '12% 중과' : '중과 아님') : '—']]);
    add('rate', '적용 세율(취득세)', '', '', '', pr('rate', pct));
    add('acq', '취득세', (g ? g.acq : 0) + (b ? b.acq : 0), '', '', pr('acq', id));
    add('edu', '지방교육세', (g ? g.edu : 0) + (b ? b.edu : 0), '§151①1호', '', pr('edu', id));
    add('nong', '농어촌특별세', (g ? g.nongT : 0) + (b ? b.nongT : 0), '농특세법 §5①', '', pr('nongT', id));
    add('total', '납부할 세액', tot, '', '무상분 + 유상분');
    add('due', '신고·납부 기한', (g || b).due, '§20①', '취득일이 속하는 달의 말일부터 3개월');
    return { steps: S, V: V, D: D, share: share, debtAsGift: debtAsGift, gift: g, buy: b, giftPart: giftPart, buyPart: b ? Ds : 0, total: tot, total10: (g ? g.total10 : 0) + (b ? b.total10 : 0),
      acq: (g ? g.acq : 0) + (b ? b.acq : 0), edu: (g ? g.edu : 0) + (b ? b.edu : 0), nongT: (g ? g.nongT : 0) + (b ? b.nongT : 0),
      due: (g || b).due, dueWhy: '부담부 증여 — 취득일이 속하는 달의 말일부터 3개월(§20①)', flags: f, dual: dual, defaults: dflt };
  }

  function flags(I, o) {
    var f = [], house = I.kind === 'house', c = I.cause;
    
    if (I.date && I.date < R.lawAsOf) f.push('취득일 ' + I.date.replace(/-/g, '.') + '. — 이 계산은 ' + R.lawAsOf.slice(0, 4) + '년 현행 세율, 중과, 감면 규정 그대로 · 그때 법(예 다주택 중과 §13의2 = 2020.8.12. 신설, 생애최초 감면 = 2020.7.10. 이후분)과 다를 수 있음 [확인 필요]');
    var tdy = I.today || (function () { var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); })();
    if (o.due && o.due < tdy && !o.pen) f.push('신고·납부 기한 ' + o.due.replace(/-/g, '.') + '.이 이미 지남 → 무신고, 납부지연 가산세 대상(지방세기본법 §53, §55) — 특수 사례 「늦게 신고·납부함(가산세)」에 신고·납부일을 넣으면 가산세까지 계산');
    
    if (o.cntX && o.cntX.self && !o.cntX.self.ok) f.push(o.cntX.self.n + ' 요건 미달 — ' + o.cntX.self.why.join(', ') + ' → 이번 주택을 주택 수에서 빼지 않음');
    if (o.cntX && o.cntX.self && o.cntX.self.ok) f.push(o.cntX.self.n + ' : 주택 유형(건축물대장), 최초 유상승계 여부, 임대등록(2호 = 60일 안 · 임대의무기간 안 매각·증여 시 제외) 서류 확인(영 §28의4②)');
    if (o.cntX && o.cntX.hx) f.push('주택 수 제외(영 §28의4⑥) 항목별 요건 확인 — 상속 = 상속개시일부터 5년(입주권·분양권이 주택이 되면 5년 안이라도 주택), 1억원 이하 = 주택 수 산정일 현재 시가표준액, 공동상속은 지분 가장 큰 상속인(같으면 거주자 → 연장자) 주택(⑤, 「2026 주택과 세금」 p.39~43)');
    if (o.famGift) f.push('배우자·직계존비속에게서 산 주택 → 대가 지급 증명(취득자 소득, 소유재산 처분·담보, 상속·증여재산, 그 밖 재산) 없으면 증여로 봄 — 증명 서류가 있으면 「대가 증명」을 켜면 유상으로 다시 계산(§7⑪4호)');
    if (o.lowStd) f.push('시가표준액 1억원 이하 무상취득 = 시가인정액과 시가표준액 중 납세자가 정한 가액(§10의2②2호, 영 §14의2 · 지분이면 전체 지분 시가표준액, 부속토지만이면 전체 주택 시가표준액)');
    if (I.cause === 'gift' && I.kind !== 'house' && !o.lowStd && !(+I.part > 0)) f.push('무상취득 과세표준 = 시가인정액(취득일 전 6개월~후 3개월 매매·감정·경매·공매가액, 영 §14①) · 산정이 어려우면 시가표준액(§10의2②3호) · 감정가액 신고는 감정기관 둘(시가표준액 10억원 이하는 하나, 영 §14의3①)');
    if (o.pen && !o.pen.err) f.push('가산세 : 과소신고·신고 없이 매각 때 지방교육세·농어촌특별세 납부지연 가산세는 계산 안 함 · 정당한 사유 감면(지방세기본법 §57①), 고지 뒤 3%·월 0.66%(§55①3·4호)는 반영 안 함 [확인 필요] · 농특세 납부지연 = 국세기본법 §47의4(무신고 가산세 없음 §47의2① 괄호)');
    if (o.pen || o.dueRaw !== o.due) f.push('신고·납부 기한 특례(지방세기본법 §24①) : 토·일, 양력 공휴일(1.1., 3.1., 5.5., 6.6., 8.15., 10.3., 10.9., 12.25. · 2026.5.11.부터 5.1. 노동절, 7.17. 제헌절)과 그 대체공휴일만 자동 — 설·추석·부처님 오신 날·선거일·임시공휴일은 자동 반영 안 됨 — 기한 끝날이 이런 날이면 다음 날로 직접 확인 [확인 필요]');
    if (o.total10 !== o.total) f.push('낼 돈 = 세목마다 10원 미만 버림 ' + won0(o.total10) + '(국고금 관리법 §47①, 지방세기본법 §59) · 원 단위 합계 ' + won0(o.total));
    if (o.t2 && o.t2.extra > 0) f.push('일시적 2주택 기한 안 못 팔면 추가 납부 ' + won0(o.t2.extra) + '(중과 ' + pct(o.t2.heavyRate) + ' − 이번 신고) — 사유발생일부터 60일 안 신고·납부하면 가산세 없음(2026 개정, 「2026 주택과 세금」 p.24)');
    if (I.kind === 'house' && I.adj) f.push('조정대상지역 지정 현황(2025.10.16. 현재 37곳 · 「2026 주택과 세금」 p.308) : 서울 전 지역, 경기 과천·광명·성남 분당·수정·중원·수원 영통·장안·팔달·안양 동안·용인 수지·의왕·하남 — 그 뒤 지정·해제는 국토교통부 공고로 확인');
    if (o.exr && !o.exr.ok) f.push('중과 제외 주택으로 골랐지만 요건 미달 — ' + o.exr.why + ' → 중과 판정에서 빼지 않음');
    if (o.exr && o.exr.ok && ['rural', 'demolish', 'etc', 'popRent'].indexOf(I.ex) >= 0) f.push('중과 제외 주택 요건(용도, 기간 안 멸실·사용·등록 등)은 서류로 확인, 못 맞추면 중과세율로 추징(영 §28의2 각 호 단서)');
    if (o.t2) f.push('일시적 2주택 : ' + o.t2.until.replace(/-/g, '.') + '.까지(신규 주택 취득일부터 ' + o.t2.years + '년) 종전 주택등 처분, 못 팔면 사유발생일부터 60일 안 8%와 차액 신고·납부(2026 개정, 가산세 없음, 「2026 주택과 세금」 p.24, p.47), [확인 필요] 현행 영 §28의5①(2026.10.1. 시행 원문)은 「종전, 신규 모두 조정대상지역이면 2년」, 「2026 주택과 세금」 p.32~33은 「3년」 → 법령 원문 기준으로 둠');
    if (house && c === 'buy' && I.owner !== 'corp' && o.cnt >= 2) f.push('주택 수 ' + o.cnt + ' = 1세대(배우자, 미혼 30세 미만 자녀 포함, 소득 있는 30세 미만 자녀, 65세 이상 부모 동거봉양 합가는 별도 세대) 기준, 주택 수에서 빼는 것 요건 확인(영 §28의3, §28의4, 「2026 주택과 세금」 p.35~44)');
    if (house && c === 'buy' && I.adj) f.push('조정대상지역 여부는 취득일(잔금일) 현재, 지정고시일 전 계약은 지정 전 취득으로 봄, 해제는 잔금일 기준(「2026 주택과 세금」 p.32)');
    if (house && c === 'gift') f.push('증여 과세표준 = 시가인정액(매매사례가액, 감정가액 등, §10의2①), 3억원 판정은 시가표준액(공시가격, 지분 증여도 전체 주택 기준), 증여 중과 판정 때는 1억원 이하 등 중과 제외 주택과 주택 수 제외 규정을 안 씀(「2026 주택과 세금」 p.48~49)');
    if (house && c === 'buy') f.push('배우자, 직계존비속에게서 산 경우 증여로 봄, 대가 지급(소득, 재산 처분 등) 증명 시 유상, 2026 개정 : 대가와 시가인정액 차액이 3억원 이상 또는 30% 이상인 저가 매매는 증여(3.5%, 조정 3억원 이상은 12%)로 봄(§7⑪, 「2026 주택과 세금」 p.24) — 해당하면 원인을 「무상」으로 바꿔 비교');
    if (o.red) {
      if (!o.red.ok) f.push(o.red.n + ' 요건 미달 — ' + o.red.why.join(', ') + ' → 감면 안 함');
      else {
        f.push(o.red.n + ' 요건(무주택, 거주, 1가구 1주택 등)과 3년 안 매각·증여·임대 시 추징(§36의3④, §36의5②) 확인');
        f.push('감면 때 지방교육세는 줄이지 않고 계산(감면율이 아닌 정액 공제 — §151①1호다목1) 문언 「감면율을 정하는 경우」 · 예규, 심판례 못 찾음 · 줄인 값은 [⚠ 두 값])' + (o.nongEx ? '' : ', 농어촌특별세 = 10% 분(표준세율 2% 기준) + 감면세액 20%로 둠 [확인 필요]'));
      }
      if (I.relief === 'first') f.push('생애최초 기한 : 「2026 주택과 세금」 p.52~53 본문은 「~2025.12.31.」, 요약표 p.22와 현행 지특법 §36의3①은 「2028.12.31.까지」 → 법령 원문 기준');
      if (I.relief === 'first' && o.red.joint) f.push('공동 취득 생애최초 : 그 주택 총 감면액 ' + won0(o.red.cut0) + ' 이하(지특법 §36의3②) → 이 사람 한도 ' + won0(o.red.cut) + '(' + o.red.joint + ') · 공동 취득자끼리 나누는 방법은 법에 없음(지분 비율로 봄) → 관할 지자체 확인 · 감면 여부는 사람마다 판단(법제처 22-0447, 2022.11.25.)');
    }
    if (o.lux) f.push('고급주택 요건(시가표준액 9억원 초과 + 면적·시설) 확인, 고급주택 농어촌특별세는 「표준세율 2% + 8%」 × 10%로 계산([확인 필요])');
    if (o.metro) f.push('과밀억제권역 중과 : 법인 설립·전입 5년 안 취득, 대도시 중과 제외 업종(영 §26), 사업용 여부, 산업단지 해당 여부 확인, 책에 사례 없음, 법령 원문만으로 계산(§13①②⑥, §151①1호가목) — [확인 필요]');
    if (o.metro && I.hqLand && (I.metro === 'hq' || I.metro === 'both') && c !== 'new') f.push('§13① 부속토지 : 본점·주사무소 사업용(영 §25 — 사무소용, 복지후생시설 제외) 건축물을 신축·증축하는 경우만 · 토지를 먼저 사고 5년 안에 본점 건축물을 신축하면 §13① 세율로 추징(§16①1호), 이미 §13② 로 낸 토지는 차액만 추가(조심 2020지0532, 2021.06.24.) · 본점용·다른 용도 겸용이면 부속토지를 면적으로 안분 [확인 필요]');
    if (!house && c === 'buy' && I.owner === 'corp' && !I.metro) f.push('법인이 대도시(수도권 과밀억제권역)에서 설립 5년 안이면 §13② 중과 여부 확인');
    if (!house) f.push('주택 외 세율 = 법령 원문(§11①, §151, 농특세법 §5)으로 계산');
    if (o.I.share < 100) f.push('지분 취득 : 세율 판정은 전체 주택 가액, 과세표준은 지분만큼으로 둠(§11①8호 후단은 시가표준액 비율로 환산 — 직접 확인)');
    if (house && o.nongEx && I.area > 0) f.push('국민주택규모 = 전용 85㎡(수도권 밖 도시지역 아닌 읍·면 100㎡, 주택법 §2 6호), 부속토지는 용도지역별 배율 안만 비과세(농특세법 시행령 §4⑤)');
    f.push('끝수 : 원 미만 버림, 납부할 세액은 세목마다 10원 미만 버림 반영, 지방교육세 조례 가감(§151②)은 반영 안 함');
    return f;
  }

  
  function split(tot, hb, hl, cb, cl) {
    var h = hb + hl, cm = cb + cl, all = h + cm; if (!(all > 0)) return null;
    var hEx = Math.floor(tot * h / all), cEx = tot - hEx;
    var hP = Math.round(h * 1000 / all), cP = 1000 - hP;   
    return { h: h, c: cm, all: all, hEx: hEx, cEx: cEx, hP: hP, cP: cP, hBook: Math.round(tot * hP / 1000), cBook: Math.round(tot * cP / 1000) };
  }

  
  
  
  function sumRate(o) {
    o = o || {};
    var r = calc({ kind: o.kind || 'land', cause: o.cause || 'buy', owner: o.owner || 'person', metro: o.metro || '', hqLand: !!o.hqLand, adj: !!o.adj, std: o.std || 0,
      area: o.area || 0, nH: o.nH || 0, price: o.price || 1000000000, date: o.date || '2026-01-01' });
    if (r.err) throw new Error('ACQ.sumRate: ' + r.err.join(', '));
    var D = 100 * P;
    return { sum: r.sumRate / D, main: r.rate / D, edu: r.eRate / D, nong: r.nRate / D };
  }

  
  
  function xlTable() {
    var D = 100 * P, r = function (v) { return v / D; };
    return [
      ['G', '세율'], ['BASE', '중과기준세율', '§6 19호', r(R.base), 'r'],
      ['HLO', '주택 유상 6억원 이하', '§11①8호가목', r(R.hLo), 'r'], ['HHI', '주택 유상 9억원 초과', '§11①8호다목', r(R.hHi), 'r'],
      ['LO', '주택 유상 구간 아래(이하)', '§11①8호', R.lo, 'w'], ['HI', '주택 유상 구간 위(이하)', '§11①8호', R.hi, 'w'],
      ['HRDIV', '6억~9억 구간식 나누는 값(3억원)', '§11①8호나목 (가액 × 2/3억원 − 3) × 1/100', R.hrDiv, 'w'], ['HRSUB', '6억~9억 구간식 빼는 값', '§11①8호나목', R.hrSub, 'n'],
      ['SBUY', '주택 외 유상', '§11①7호나목', r(R.sBuy), 'r'], ['SBUYF', '농지 유상', '§11①7호가목', r(R.sBuyFarm), 'r'],
      ['SGIFT', '무상취득(증여)', '§11①2호', r(R.sGift), 'r'], ['SINH', '상속', '§11①1호나목', r(R.sInh), 'r'], ['SINHF', '농지 상속', '§11①1호가목', r(R.sInhFarm), 'r'],
      ['SNEW', '원시취득(신축)', '§11①3호', r(R.sNew), 'r'],
      ['G', '중과, 특례'], ['HEAVYSTD', '중과 산식 표준세율(1천분의 40)', '§13의2①②', r(R.heavyStd), 'r'], ['H8ADD', '8% 중과 = 중과기준세율 × 2', '§13의2①2호', r(R.h8Add), 'r'],
      ['H12ADD', '12% 중과 = 중과기준세율 × 4', '§13의2①1·3호, ②', r(R.h12Add), 'r'], ['LUXADD', '고급주택 + 중과기준세율 × 4', '§13⑤3호', r(R.luxAdd), 'r'],
      ['HQADD', '과밀억제권역 본점 신축 + 중과기준세율 × 2', '§13①', r(R.hqAdd), 'r'], ['METROMUL', '대도시 법인 표준세율 배수', '§13②⑥', R.metroMul, 'n'],
      ['ESTSUB', '대도시 법인 빼는 세율(중과기준세율 × 2)', '§13②', r(R.estSub), 'r'], ['NSTD', '농특세 계산용 표준세율', '농특세법 §5①6호', r(R.nongStd), 'r'],
      ['GIFTHEAVY', '무상 중과 시가표준액(이상)', '영 §28의6①', R.giftHeavy, 'w'], ['LOWSTD', '무상 시가표준액 선택 가능(이하)', '§10의2②2호, 영 §14의2', R.lowStdMax, 'w'],
      ['NONGAREA', '농특세 비과세 국민주택규모(㎡ 이하)', '농특세법 §4 11호', R.nongArea, 'n'],
      ['G', '감면'], ['RMAX', '생애최초, 출산·양육 취득당시가액(이하)', '지특법 §36의3①, §36의5①', R.reliefMax, 'w'], ['FCUT', '생애최초 감면 한도', '지특법 §36의3①2호', R.firstCut, 'w'],
      ['FSMALL', '생애최초 소형주택 감면 한도', '지특법 §36의3①1호', R.firstSmall, 'w'], ['BCUT', '출산·양육 감면 한도', '지특법 §36의5①', R.birthCut, 'w'],
      ['G', '가산세'], ['PNO', '무신고', '지방세기본법 §53①', R.penNo, 'p'], ['PNOF', '무신고(부정행위)', '지방세기본법 §53②', R.penNoFraud, 'p'],
      ['PU', '과소신고', '지방세기본법 §54①', R.penUnder, 'p'], ['PUF', '과소신고(부정행위)', '지방세기본법 §54②', R.penUnderFraud, 'p'],
      ['PDAY', '납부지연 1일(분자)', '지방세기본법 §55①1호, 영 §34①', R.penDay, 'n'], ['PDAYD', '납부지연 1일(분모)', '영 §34①', R.penDayD, 'n'],
      ['PCAP', '납부지연 한도(미납세액의)', '지방세기본법 §55①', R.penCap, 'p'], ['PSELL', '신고 없이 매각(산출세액의)', '§21②', R.penSell, 'p']
    ].map(function (a) { return a.length === 2 ? { sec: a[1] } : { k: a[0], n: a[1], law: a[2], v: a[3], fmt: a[4] }; });
  }

  
  
  
  function tradeBase(o) {
    o = o || {}; var n = function (k) { return Math.max(0, Math.round(+o[k] || 0)); }, mvIn = n('mvIn');
    if (o.type === 'dpay') { var dv = n('dpay') + n('payOut'), b1 = Math.max(dv, mvIn);
      return { base: b1, a: dv, b: mvIn, why: '대물변제 취득당시가액 = 대물변제액 ' + won0(dv) + (dv < mvIn ? ' < 시가인정액 → 시가인정액 ' + won0(mvIn) : ''), law: '영 §18의4①1호가목' }; }
    var out = Math.max(0, n('mvOut') + n('payOut') + n('debtIn') - n('payIn') - n('debtOut')), b2 = Math.max(mvIn, out);
    return { base: b2, a: mvIn, b: out, why: '교환 취득당시가액 = MAX(받는 부동산 시가인정액 ' + won0(mvIn) + ', 내주는 부동산 시가인정액 ± 정산금·채무 ' + won0(out) + ') = ' + won0(b2), law: '영 §18의4①1호나목' };
  }

  return { R: R, P: P, calc: calc, tradeBase: tradeBase, xlTable: xlTable, burden: burden, penalty: penalty, selfCheck: selfCheck, HXN: HXN, houseRate: houseRate, split: split, pct: pct, addY: addY, monthEndPlus: monthEndPlus, addDays: addDays, sumRate: sumRate, won0: won0 };
})();
(function (root) {
  'use strict';

  
  
  
  function stdRows(table, T) {
    return T.map(function (r, i) {
      return { limit: T[i + 1] ? T[i + 1][0] : Infinity, rate: r[1], deduct: r[2] };
    });
  }
  
  function stdRowsSmall(table, T) {
    var cut = T[1] ? T[1][0] * T[0][1] : 0;
    return stdRows(table, T).slice(1).map(function (r) {
      return { limit: r.limit, rate: r.rate, deduct: Math.max(0, r.deduct - cut) };
    });
  }

  var CONST = {
    VERSION: '1.1.0',
    LAST_UPDATED: '2026-08-16',
    BASIS: '상증법·조특법 (2026년 시행 기준)',

    
    RATE_TABLE: stdRows('상속증여세율', IGT.R.rate),   

    
    GIFT_DEDUCT: {
      spouse:        IGT.R.giftDed.spouse,    
      lineal_adult:  IGT.R.giftDed.adult,     
      lineal_minor:  IGT.R.giftDed.minor,     
      relative:       10000000,  
      other:                  0
    },
    GIFT_DEDUCT_PERIOD_YEARS: 10,

    
    MARRIAGE_BIRTH_DEDUCT: IGT.R.giftDed.marriageBirth,   

    
    INHERIT_DEDUCT: {
      basic:               IGT.R.inh.basic,      
      lump_sum:            IGT.R.inh.lump,       
      spouse_min:          IGT.R.inh.spouseMin,  
      spouse_max:          IGT.R.inh.spouseMax,  
      financial_max:       IGT.R.inh.finMax,     
      financial_rate:      IGT.R.inh.finRate,    
      financial_floor:     IGT.R.inh.finFloor,   
      house_max:           IGT.R.inh.houseMax,   
      minor_per_year:        10000000, 
      elderly:               50000000, 
      disabled_per_year:     10000000  
    },
    
    FUNERAL: { direct_min: 5000000, direct_max: 10000000, bongan_max: 5000000 },
    
    APPRAISAL_FEE: { appraisal_max: 5000000, stock_eval_max: 10000000 },

    
    REPORT_CREDIT_RATE: IGT.R.report,   

    
    TAX_MINIMUM_BASE: IGT.R.minBase,   
    
    INHERIT_LIMIT_PRIOR_GIFT_FLOOR: 500000000,

    
    GEN_SKIP_SURCHARGE: IGT.R.skip.normal,        
    GEN_SKIP_SURCHARGE_LARGE: IGT.R.skip.large,   
    GEN_SKIP_LARGE_THRESHOLD: IGT.R.skip.over,

    
    VALUATION: {
      CAP_RATE: 0.10,              
      W_INCOME_NORMAL: 3,          
      W_ASSET_NORMAL: 2,           
      W_INCOME_REALESTATE: 2,      
      W_ASSET_REALESTATE: 3,
      NET_ASSET_FLOOR_RATE: 0.80,  
      REALESTATE_RATIO_MID: 0.50,  
      REALESTATE_RATIO_HIGH: 0.80, 
      STOCK_RATIO_HIGH: 0.80,      
      YEAR_WEIGHTS: [3, 2, 1],     
      YEAR_WEIGHT_SUM: 6,
      PREMIUM_RATE: 0.20,          
      GOODWILL_ANNUITY: (function () { var a = 0; for (var n = 1; n <= 5; n++) a += 1 / Math.pow(1.1, n); return a; })(),
                                   
                                   
      GOODWILL_EQUITY_RATE: 0.10,  
      GOODWILL_INCOME_RATE: 0.50   
    },

    
    FAMILY_BIZ_INHERIT: IGT.R.bizInh.map(function (r) { return { years: r[0], limit: r[1] }; }),   

    
    FAMILY_BIZ_GIFT: {
      deduction:   IGT.R.special.deduct,     
      low_rate:    IGT.R.special.low,        
      low_limit:   IGT.R.special.lowLimit,   
      high_rate:   IGT.R.special.high        
    },
    
    FAMILY_BIZ_GIFT_HISTORY: [
      { year: 0,    deduct:  500000000, low: Infinity,    cap: [3000000000, 3000000000, 3000000000] },
      { year: 2015, deduct:  500000000, low: 3000000000,  cap: [10000000000, 10000000000, 10000000000] },
      { year: 2023, deduct: 1000000000, low: 6000000000,  cap: IGT.R.bizInh.map(function (r) { return r[1]; }) },   
      { year: 2024, deduct: IGT.R.special.deduct, low: IGT.R.special.lowLimit, cap: IGT.R.bizInh.map(function (r) { return r[1]; }) }
    ],

    
    STARTUP_GIFT: {
      deduction: 500000000,
      rate:            0.10,
      limit_normal:  5000000000,
      limit_hire:   10000000000
    },

    
    SPECIFIC_CORP: {
      MIN_THRESHOLD: 100000000,  
      CORP_TAX_RATE_DEFAULT: 0.20
    },

    
    
    CORP_TAX_TABLE: stdRows('법인세율', CIT.R.cur),   
    
    CORP_TAX_TABLE_SMALL: stdRowsSmall('법인세율', CIT.R.cur),
    LOCAL_TAX_RATE: 0.10  
  };

  
  function num(v) {
    if (v === null || v === undefined || v === '') return 0;
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    var n = parseFloat(String(v).replace(/[,\s원]/g, ''));
    return isFinite(n) ? n : 0;
  }

  
  function applyTable(base, table) {
    base = num(base);
    if (base <= 0) return { tax: 0, rate: 0, deduct: 0 };
    for (var i = 0; i < table.length; i++) {
      if (base <= table[i].limit) {
        return {
          tax: base * table[i].rate - table[i].deduct,
          rate: table[i].rate,
          deduct: table[i].deduct
        };
      }
    }
    var last = table[table.length - 1];
    return { tax: base * last.rate - last.deduct, rate: last.rate, deduct: last.deduct };
  }

  
  function calcBaseTax(taxBase) {
     
    return IGT.rateTax(num(taxBase), IGT.R.rate);   
  }

  
  
  function calcCorpTax(taxBase, type) {
    var r = applyTable(taxBase, (type === 'small')
      ? CONST.CORP_TAX_TABLE_SMALL : CONST.CORP_TAX_TABLE);
    r.localTax = Math.max(0, r.tax) * CONST.LOCAL_TAX_RATE;
    r.total = Math.max(0, r.tax) + r.localTax;
    return r;
  }

  
  
  function calcGiftTax(p) {
    p = p || {};
    var gross = num(p.giftValue) - num(p.debtAssumed);
    if (gross < 0) gross = 0;
    var prior = num(p.priorGifts);
    
    var priorBelowFloor = prior > 0 && prior < 10000000;
    if (priorBelowFloor) prior = 0;
    var taxableTotal = gross + prior;

    var cap = CONST.GIFT_DEDUCT[p.relation] !== undefined
      ? CONST.GIFT_DEDUCT[p.relation] : 0;
    
    
    var smallDed = 0;
    if (priorBelowFloor) {
      var pd0 = (p.priorDeduction !== undefined && p.priorDeduction !== null && p.priorDeduction !== '') ? Math.max(0, num(p.priorDeduction)) : num(p.priorGifts);
      smallDed = Math.min(pd0, num(p.priorGifts), Math.max(0, cap - num(p.usedDeduction)));
    }
    var deduction = Math.max(0, cap - num(p.usedDeduction) - smallDed);
    var capLeft = deduction;   
    var priorDedIn = (p.priorDeduction !== undefined && p.priorDeduction !== null && p.priorDeduction !== '') ? Math.max(0, num(p.priorDeduction)) : null;
    if (priorDedIn !== null && priorDedIn > capLeft) priorDedIn = capLeft;   
    
    if (priorDedIn !== null && prior > 0) {
      deduction = Math.min(priorDedIn, prior) + Math.min(Math.max(0, cap - num(p.usedDeduction) - priorDedIn), gross);
    }
    if (p.marriageBirth) deduction += CONST.MARRIAGE_BIRTH_DEDUCT;
    deduction = Math.min(deduction, taxableTotal);

    var taxBase = Math.max(0, taxableTotal - deduction);
    var b = calcBaseTax(taxBase);
    var calculated = Math.max(0, b.tax);
    
    var belowMin = taxBase > 0 && taxBase < CONST.TAX_MINIMUM_BASE;
    if (belowMin) calculated = 0;

    
    var surcharge = 0, skipGross = 0, priorSur = 0, priorSurAssumed = false;
    if (p.generationSkip) {
      skipGross = Math.max(0, num(p.giftValue)) + prior;
      var rate = IGT.skipRate(p.isMinor, skipGross);   
      if (p.priorSurcharge !== undefined && p.priorSurcharge !== null && p.priorSurcharge !== '') priorSur = Math.max(0, num(p.priorSurcharge));
      else if (prior > 0) {
        var uIn = (priorDedIn !== null) ? priorDedIn : capLeft;   
        var psBase = Math.max(0, prior - Math.min(prior, uIn));
        var psRate = IGT.skipRate(p.isMinor, prior);
        priorSur = (psBase >= CONST.TAX_MINIMUM_BASE) ? Math.max(0, calcBaseTax(psBase).tax) * psRate : 0;
        priorSurAssumed = priorSur > 0;
      }
      surcharge = Math.max(0, calculated * rate - priorSur);
    }

    var beforeCredit = calculated + surcharge;
    
    
    var prepaid = num(p.prepaidTax);
    var usedIn = priorDedIn;   
    var pBase = Math.max(0, prior - Math.min(prior, usedIn !== null ? usedIn : capLeft));
    var prepaidCap = (taxBase > 0) ? calculated * Math.min(1, pBase / taxBase) : 0;
    var prepaidIn = prepaid > 0 ? prepaid : 0, prepaidCapped = false;
    if (prepaid > 0) {
      if (prepaid > prepaidCap) { prepaid = prepaidCap; prepaidCapped = true; }
    } else if (prior > 0 && taxBase > 0 && pBase > 0 && !(p.prepaidTax !== undefined && p.prepaidTax !== null && p.prepaidTax !== '')) {
      
      var pTax = Math.max(0, calcBaseTax(pBase).tax);
      prepaid = Math.min(pTax, prepaidCap);
    } else prepaid = 0;
    var afterPrepaid = Math.max(0, beforeCredit - prepaid);
    var reportCredit = afterPrepaid * CONST.REPORT_CREDIT_RATE;
    var payable = Math.max(0, afterPrepaid - reportCredit);

    return {
      grossGift: gross,
      priorGifts: prior,
      taxableTotal: taxableTotal,
      deduction: deduction,
      taxBase: taxBase,
      belowTaxMinimum: belowMin,
      marginalRate: b.rate,
      calculatedTax: calculated,
      genSkipSurcharge: surcharge,
      genSkipGross: skipGross,
      priorSurcharge: priorSur,
      priorSurchargeAssumed: priorSurAssumed,
      prepaidTax: prepaid,
      prepaidTaxInput: prepaidIn,
      prepaidTaxCap: prepaidCap,
      prepaidTaxCapped: prepaidCapped,
      priorGiftTaxBase: pBase,
      priorDeductionAssumed: prior > 0 && usedIn === null,
      reportCredit: reportCredit,
      payableTax: payable,
      effectiveRate: gross > 0 ? payable / gross : 0
    };
  }

  
  
  function calcInheritanceTax(p) {
    p = p || {};
    
    var PJ = p.priorJoint, hv = function (v) { return v !== undefined && v !== null && v !== ''; };
    if (PJ && num(p.priorGifts) > 0 && (hv(PJ.tax) || hv(PJ.base) || num(PJ.other) > 0)) {
      var jp = Math.max(0, num(p.priorGifts)), jo = Math.max(0, num(PJ.other)), jt = jp + jo, jsh = jt > 0 ? jp / jt : 1, jd = hv(PJ.ded) ? Math.max(0, num(PJ.ded)) : CONST.GIFT_DEDUCT.lineal_adult;
      var jb = hv(PJ.base) ? Math.max(0, num(PJ.base)) : Math.max(0, jt - Math.min(jt, jd));
      p = Object.assign({}, p); p.priorGiftTaxBase = Math.floor(jb * jsh + 1e-6); delete p.priorGiftDeduction;
      if (hv(PJ.tax)) p.prepaidGiftTax = Math.floor(Math.max(0, num(PJ.tax)) * jsh + 1e-6);
    }
    var gross = num(p.grossEstate) + num(p.deemedEstate);
    var prior = num(p.priorGifts);
    var debts = num(p.debts);
    
    var hasFun = function (v) { return v !== undefined && v !== null && v !== ''; };
    var funeralGiven = hasFun(p.funeralCost) || hasFun(p.bonganCost);
    var funeralDirect = 0, funeralBongan = 0;
    
    
    var nonRes = p.nonResident === true;
    if (nonRes) funeralGiven = false;
    var funeralAssumed = !funeralGiven && p.noFuneralMin !== true && !nonRes;
    if (funeralAssumed) funeralDirect = CONST.FUNERAL.direct_min;
    if (funeralGiven) {
      funeralDirect = Math.min(CONST.FUNERAL.direct_max, Math.max(CONST.FUNERAL.direct_min, Math.max(0, num(p.funeralCost))));
      funeralBongan = Math.min(CONST.FUNERAL.bongan_max, Math.max(0, num(p.bonganCost)));
    }
    var funeralDeduct = funeralDirect + funeralBongan;
    var taxableEstate = Math.max(0, gross - debts - funeralDeduct + prior);

    
    
    
    var kidsForDed = Math.max(0, Math.round(num(p.kidsCount)));
    var childDed = (p.childDeduct !== undefined) ? num(p.childDeduct) : kidsForDed * 50000000;
    
    var minorYrs = 0;
    if (hasFun(p.minorYears)) minorYrs = Math.max(0, Math.ceil(num(p.minorYears)));
    else if (Object.prototype.toString.call(p.minorAges) === '[object Array]') {
      p.minorAges.forEach(function (a) {
        if (!hasFun(a)) return;
        var ag = num(a); if (ag < 0 || ag >= 19) return;
        minorYrs += Math.max(1, Math.ceil(19 - ag));
      });
    }
    var minorDed = minorYrs * CONST.INHERIT_DEDUCT.minor_per_year;
    var elderlyDed = Math.max(0, Math.round(num(p.elderlyCount))) * CONST.INHERIT_DEDUCT.elderly;
    var disabledYrs = Math.max(0, Math.ceil(num(p.disabledYears)));
    var disabledDed = disabledYrs * CONST.INHERIT_DEDUCT.disabled_per_year;
    var otherPersonal = minorDed + elderlyDed + disabledDed;
    var dBasic = CONST.INHERIT_DEDUCT.basic + childDed + otherPersonal + num(p.otherDeductions);
    var dLump  = CONST.INHERIT_DEDUCT.lump_sum;
    var dMode  = p.deductMode || (p.useLumpSum === false ? 'personal' : 'auto');
    
    var soleSpouse = (p.spouseOnly === true) ||
      (p.spouseAuto === true && Math.max(0, Math.round(num(p.kidsCount))) === 0);
    if (soleSpouse) dMode = 'personal';
    var personal = (dMode === 'personal') ? dBasic
                 : (dMode === 'lump')     ? dLump
                 : IGT.lumpSum(dBasic, false);   
    var personalMode = soleSpouse ? '기초공제+인적공제 (배우자 단독상속 — 일괄공제 배제)'
                     : (dMode === 'personal') ? '기초공제+인적공제'
                     : (personal === dLump)   ? '일괄공제 5억원'
                                              : '기초공제+인적공제 (일괄공제보다 유리)';
    if (nonRes) { personal = CONST.INHERIT_DEDUCT.basic; personalMode = '기초공제 2억원 (비거주자 — 상증법 §18)'; }

    
    
    
    var spBaseC = hasFun(p.priorGiftsHeir) ? Math.max(0, num(p.priorGiftsHeir)) : prior;
    var spBase = Math.max(0, gross - Math.max(0, num(p.presumedEstate)) - debts - Math.max(0, num(p.bequestToNonHeirs)) + spBaseC);
    var spAuto = null;
    if (p.spouseAuto === true) {
      var kidsN = Math.max(0, Math.round(num(p.kidsCount)));
      spAuto = spBase * (1.5 / (1.5 + kidsN));
    }
    var spActual = (spAuto !== null && !(num(p.spouseActual) > 0)) ? spAuto : num(p.spouseActual);
    var spLegal  = (spAuto !== null && !(num(p.spouseLegalShare) > 0)) ? spAuto : num(p.spouseLegalShare);
    var hasSp = (p.hasSpouse === true) || (p.spouseAuto === true) || spActual > 0 || spLegal > 0;
    
    var spE = Math.max(0, num(p.spousePriorGiftBase)), spLegalLim = spLegal;
    if (spE > 0) {
      if (spAuto === null && spLegal >= CONST.INHERIT_DEDUCT.spouse_max && p.kidsCount !== undefined)
        spLegalLim = spBase * (1.5 / (1.5 + Math.max(0, Math.round(num(p.kidsCount)))));   
      spLegalLim = Math.max(0, spLegalLim - spE);
    }
    var spouseDeduct = 0;
    if (hasSp) {
      spouseDeduct = IGT.spouseDed(spActual, spLegalLim);   
    }

    
    var nf = num(p.netFinancial), finDeduct = 0;
    if (nf > 0) finDeduct = IGT.finDeduct(nf);   

    var houseDeduct = IGT.houseDed(num(p.houseDeduct));   
    var bizDeduct = num(p.familyBizDeduct);
    
    var spouseUnsplit = hasSp && p.spouseUnsplit === true;
    if (spouseUnsplit) spouseDeduct = CONST.INHERIT_DEDUCT.spouse_min;
    if (nonRes) { spouseDeduct = 0; finDeduct = 0; houseDeduct = 0; bizDeduct = 0; }

    var deductBeforeLimit = personal + spouseDeduct + finDeduct + houseDeduct + bizDeduct;

    
    var priorPos = Math.max(0, prior);
    var priorBaseAssumed = false, priorBase;
    if (p.priorGiftTaxBase !== undefined && p.priorGiftTaxBase !== null && p.priorGiftTaxBase !== '') {
      priorBase = Math.min(priorPos, Math.max(0, num(p.priorGiftTaxBase)));
    } else if (p.priorGiftDeduction !== undefined && p.priorGiftDeduction !== null && p.priorGiftDeduction !== '') {
      priorBase = Math.max(0, priorPos - Math.max(0, num(p.priorGiftDeduction)));
    } else {
      
      priorBase = Math.max(0, priorPos - Math.min(priorPos, CONST.GIFT_DEDUCT.lineal_adult));
      priorBaseAssumed = priorPos > 0;
    }
    var limit1 = Math.max(0, num(p.bequestToNonHeirs));
    var limit2 = Math.max(0, num(p.renouncedToNext));
    var limit3 = (taxableEstate > CONST.INHERIT_LIMIT_PRIOR_GIFT_FLOOR) ? priorBase : 0;
    var deductLimit = Math.max(0, taxableEstate - limit1 - limit2 - limit3);
    var totalDeduct = Math.min(deductBeforeLimit, deductLimit);
    var limitApplied = deductBeforeLimit > deductLimit;
    
    var feeUnits = hasFun(p.stockEvalUnits) ? Math.max(0, Math.round(num(p.stockEvalUnits))) : 1;
    var feeAppr = Math.min(CONST.APPRAISAL_FEE.appraisal_max, Math.max(0, num(p.appraisalFee)));
    var feeStock = Math.min(CONST.APPRAISAL_FEE.stock_eval_max * feeUnits, Math.max(0, num(p.stockEvalFee)));
    var feeTang = Math.min(CONST.APPRAISAL_FEE.appraisal_max, Math.max(0, num(p.tangibleAppraisalFee)));
    var appraisalDeduct = feeAppr + feeStock + feeTang;
    var taxBase = Math.max(0, taxableEstate - totalDeduct - appraisalDeduct);

    var b = calcBaseTax(taxBase);
    var calculated = Math.max(0, b.tax);
    
    var belowMin = taxBase > 0 && taxBase < CONST.TAX_MINIMUM_BASE;
    if (belowMin) calculated = 0;
    
    
    var skipBase = (p.skipEstate === undefined || p.skipEstate === null) ? null : num(p.skipEstate);
    var skipRate = IGT.skipRate(p.isMinor && skipBase !== null, skipBase);   
    
    var skipShareGiven = p.skipShare !== undefined && p.skipShare !== null && p.skipShare !== '';
    var skipShare = skipShareGiven ? Math.min(1, Math.max(0, num(p.skipShare))) : 1;
    var surcharge = p.generationSkip ? calculated * skipShare * skipRate : 0;

    var beforeCredit = calculated + surcharge;
    
    var giftCreditIn = Math.max(0, num(p.prepaidGiftTax));
    var giftCreditCap = 0, giftCreditBlocked = false;
    if (giftCreditIn > 0) {
      if (taxableEstate <= CONST.INHERIT_LIMIT_PRIOR_GIFT_FLOOR) giftCreditBlocked = true;
      else if (taxBase > 0) giftCreditCap = calculated * Math.min(1, priorBase / taxBase);
    }
    var giftCredit = giftCreditBlocked ? 0 : Math.min(giftCreditIn, giftCreditCap, beforeCredit);
    
    var giftCreditSpIn = Math.max(0, num(p.prepaidSpecialTax));
    var giftCreditSp = 0;
    if (giftCreditSpIn > 0) {
      if (taxableEstate <= CONST.INHERIT_LIMIT_PRIOR_GIFT_FLOOR) giftCreditBlocked = true;
      else giftCreditSp = Math.min(giftCreditSpIn, Math.max(0, beforeCredit - giftCredit));
    }
    giftCredit += giftCreditSp;
    var afterCredit = Math.max(0, beforeCredit - giftCredit);
    var reportCredit = afterCredit * CONST.REPORT_CREDIT_RATE;
    var payable = Math.max(0, afterCredit - reportCredit);

    return {
      taxableEstate: taxableEstate,
      personalDeduction: personal,
      personalDeductionMode: personalMode,
      childDeduction: childDed,
      personalDetail: (personal === dLump && !soleSpouse && dMode !== 'personal')
        ? '일괄공제 5억 (기초 2억 + 자녀공제 ' + (childDed / 1e8).toFixed(1).replace(/\.0$/, '') + '억' + (num(p.otherDeductions) ? ' + 기타' : '') + ' = ' + (dBasic / 1e8).toFixed(1).replace(/\.0$/, '') + '억보다 큼)'
        : '기초공제 2억 + 자녀공제 ' + (childDed / 1e8).toFixed(1).replace(/\.0$/, '') + '억' + (otherPersonal ? ' + 미성년자·연로자·장애인 ' + (otherPersonal / 1e8).toFixed(2).replace(/\.?0+$/, '') + '억' : '') + (num(p.otherDeductions) ? ' + 기타 인적공제' : ''),
      minorDeduction: minorDed,
      minorYears: minorYrs,
      elderlyDeduction: elderlyDed,
      disabledDeduction: disabledDed,
      funeralDeduction: funeralDeduct,
      funeralDirect: funeralDirect,
      funeralBongan: funeralBongan,
      funeralApplied: funeralGiven || funeralAssumed,
      funeralAssumed: funeralAssumed,
      appraisalFeeDeduction: appraisalDeduct,
      personalLumpSum: dLump,
      personalBasicSum: dBasic,
      spouseDeduction: spouseDeduct,
      spouseUnsplit: spouseUnsplit,
      nonResident: nonRes,
      spousePriorGiftBase: spE,
      spouseLegalShareUsed: (spAuto === null) ? null : spAuto,
      spouseLimitBase: spBase,
      financialDeduction: finDeduct,
      houseDeduction: houseDeduct,
      familyBizDeduction: bizDeduct,
      totalDeduction: totalDeduct,
      deductionBeforeLimit: deductBeforeLimit,
      deductionLimit: deductLimit,
      deductionLimitApplied: limitApplied,
      priorGiftTaxBase: priorBase,
      priorGiftBaseAssumed: priorBaseAssumed,
      taxBase: taxBase,
      belowTaxMinimum: belowMin,
      marginalRate: b.rate,
      calculatedTax: calculated,
      genSkipSurcharge: surcharge,
      genSkipRate: p.generationSkip ? skipRate : 0,
      genSkipShare: p.generationSkip ? skipShare : 0,
      genSkipShareAssumed: !!(p.generationSkip && !skipShareGiven),
      genSkipBaseUnknown: !!(p.generationSkip && p.isMinor && skipBase === null),
      giftTaxCredit: giftCredit,
      giftTaxCreditCap: giftCreditCap,
      giftTaxCreditBlocked: giftCreditBlocked,
      giftTaxCreditSpecial: giftCreditSp,
      reportCredit: reportCredit,
      payableTax: payable,
      effectiveRate: taxableEstate > 0 ? payable / taxableEstate : 0
    };
  }

  
  

  
  function toDate(s) {
    if (s instanceof Date) return s;
    var m = /((?:19|20)\d{2})\D{0,2}(\d{1,2})(?:\D{0,2}(\d{1,2}))?/.exec(String(s || ''));
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, m[3] ? +m[3] : 1);
  }
  function dayDiff(a, b) { return Math.round((b - a) / 86400000); }
  
  function toDateEom(s) {
    if (s instanceof Date) return s;
    var m = /((?:19|20)\d{2})\D{0,2}(\d{1,2})(?:\D{0,2}(\d{1,2}))?/.exec(String(s || ''));
    if (!m) return null;
    return m[3] ? new Date(+m[1], +m[2] - 1, +m[3])
                : new Date(+m[1], +m[2], 0);
  }

  
  function capitalChangeAdjust(p) {
    p = p || {};
    
    var evs = (p.events || []).filter(function (e) {
      return e && (e.type === 'increase' || e.type === 'decrease' || e.type === 'cancel') && toDate(e.date) && num(e.shares) > 0 && num(e.pricePerShare) > 0;
    });
    if (!evs.length) return null;

    var rate = p.rate === undefined ? CONST.VALUATION.CAP_RATE : num(p.rate);
    var ends = (p.yearEnds || []).map(toDateEom);
    var n = ends.length;
    if (!n) return null;

    
    var starts = ends.map(function (d, i) {
      if (!d) return null;
      var given = p.yearStarts && toDate(p.yearStarts[i]);
      if (given) return given;
      var s;
      if (ends[i + 1]) { s = new Date(ends[i + 1].getTime()); s.setDate(s.getDate() + 1); return s; }
      s = new Date(d.getFullYear() - 1, d.getMonth() + 1, 0);   
      if (d.getDate() !== new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()) { s = new Date(d.getTime()); s.setFullYear(s.getFullYear() - 1); }
      s.setDate(s.getDate() + 1);
      return s;
    });
    var baseD = p.baseDate ? toDate(p.baseDate) : null;

    var adjustments = [], details = [];
    for (var i = 0; i < n; i++) { adjustments.push(0); }

    evs.forEach(function (e) {
      var d = toDate(e.date);
      var sign = (e.type === 'increase') ? 1 : -1;          
      var amount = num(e.shares) * num(e.pricePerShare) * rate;
      var label = (e.type === 'increase' ? '유상증자' : (e.type === 'cancel' ? '이익소각' : '유상감자'));

      
      var idx = -1;
      for (var k = 0; k < n; k++) {
        if (ends[k] && starts[k] && d >= starts[k] && d <= ends[k]) { idx = k; break; }
      }
      
      var afterLast = (ends[0] && d > ends[0]);
      
      var afterBase = !!(baseD && d > baseD);

      var per = [];
      for (var j = 0; j < n; j++) {
        var a = 0, basis = '';
        if (afterBase) {
          a = 0; basis = '평가기준일 뒤 발생 · 조정 없음';
        } else if (afterLast) {
          a = sign * amount; basis = '최종 결산일 이후 발생 · 전액';
        } else if (idx < 0) {
          a = 0; basis = '평가대상 3개 사업연도 밖';
        } else if (j < idx) {
          a = 0; basis = '증감자 이후 사업연도 · 조정 없음';
        } else if (j === idx) {
          
          var eDay = new Date(d.getTime());
          var mo = 0;
          if (eDay >= starts[j]) {
            mo = (eDay.getFullYear() - starts[j].getFullYear()) * 12 + (eDay.getMonth() - starts[j].getMonth()) + 1;
            if (mo < 1) mo = 1; if (mo > 12) mo = 12;
          }
          a = sign * amount * mo / 12;
          basis = '개시일~증감자일 ' + mo + '개월 / 12 월할 (1개월 미만 1개월 · 상증령 §56⑤)';
        } else {
          a = sign * amount; basis = '증감자 이전 사업연도 · 전액';
        }
        adjustments[j] += a;
        per.push({ year: p.yearEnds[j], amount: a, basis: basis });
      }
      details.push({
        type: e.type, label: label, date: e.date,
        shares: num(e.shares), pricePerShare: num(e.pricePerShare),
        proceeds: num(e.shares) * num(e.pricePerShare),
        interest: amount, sign: sign, fiscalYearIndex: idx, afterLastYearEnd: afterLast, afterBaseDate: afterBase,
        perYear: per
      });
    });

    
    var cur = num(p.currentShares);
    var priorShares = ends.map(function (ye) {
      var s = cur;
      evs.forEach(function (e) {
        var d = toDate(e.date);
        if (!ye || !d || d <= ye) return;                    
        s -= (e.type === 'increase' ? 1 : -1) * num(e.shares);
      });
      return s;
    });

    return {
      rate: rate,
      adjustments: adjustments,                              
      convertedShares: ends.map(function () { return cur; }), 
      priorShares: priorShares,                              
      events: details,
      totalAdjustment: adjustments.reduce(function (a, b) { return a + b; }, 0)
    };
  }

  
  
  function yearWeights(has, two) {
    var w = CONST.VALUATION.YEAR_WEIGHTS;
    if (two && has[0] && has[1] && !has[2]) return [2, 1, 0];
    return w;
  }
  function blank(v) { return v === undefined || v === null || v === ''; }
  function weightedIncome(incomes, two) {
    incomes = incomes || [];
    var w = yearWeights([0, 1, 2].map(function (i) { return !blank(incomes[i]); }), two), sum = 0, used = 0, usedW = 0;
    for (var i = 0; i < w.length; i++) {
      if (blank(incomes[i]) || !w[i]) continue;
      sum += num(incomes[i]) * w[i];
      usedW += w[i];
      used++;
    }
    if (usedW === 0) return { value: 0, yearsUsed: 0 };
    return { value: sum / usedW, yearsUsed: used };
  }

  
  
  function rd(v) {
    if (!isFinite(v)) return 0;
    return v < 0 ? -Math.floor(-v) : Math.floor(v);
  }

  function valuateShare(p) {
    p = p || {};
    var V = CONST.VALUATION;
    
    var KF = !!p.keepFraction;
    var rdA = KF ? function (v) { return isFinite(v) ? v : 0; } : rd;
    var shares = num(p.shares);
    if (shares <= 0) {
      return { error: '발행주식총수 0 · 입력 확인 요', finalValue: 0 };
    }

    
    
    var mode = (p.treasuryMode === 'cancel') ? 'cancel' : 'hold';
    var treasury = num(p.treasuryShares);
    if (treasury < 0) treasury = 0;
    if (treasury >= shares) treasury = 0;
    if (!treasury) mode = 'cancel';                       
    var effShares = (mode === 'hold') ? shares : (shares - treasury);

    var netAsset = num(p.netAsset);                        

    
    var cc = capitalChangeAdjust({
      events: p.capitalEvents, yearEnds: p.fiscalYearEnds,
      currentShares: shares, baseDate: p.baseDate, rate: V.CAP_RATE
    });
    var incomesRaw = (p.netIncomes || []).slice();
    
    var annual = (p.netIncomes || []).map(function (v, i) {
      var st = p.fiscalYearStarts && toDate(p.fiscalYearStarts[i]), en = p.fiscalYearEnds && toDateEom(p.fiscalYearEnds[i]);
      if (!st || !en || en < st) return null;
      var days = dayDiff(st, en) + 1;
      if (days >= 365) return null;
      var mo = (en.getFullYear() - st.getFullYear()) * 12 + (en.getMonth() - st.getMonth()) + 1;
      if (mo < 1) mo = 1;
      if (mo >= 12 && p.annualizeBy !== 'day') return null;
      var f = p.annualizeBy === 'day' ? 365 / days : 12 / mo;
      return { days: days, months: mo, factor: f, by: p.annualizeBy === 'day' ? 'day' : 'month' };
    });
    var incomesUsed = incomesRaw.map(function (v, i) {
      if (v === undefined || v === null || v === '') return v;
      var base = num(v), an = annual[i];
      if (an) base = base * an.factor;
      return base + (cc ? (cc.adjustments[i] || 0) : 0);
    });
    var wi = weightedIncome(incomesUsed, !!p.onlyTwoYears);

    var reRatio = num(p.realEstateRatio);
    var stRatio = num(p.stockRatio);
    var wIncome, wAsset, method;

    
    
    var floorRate = V.NET_ASSET_FLOOR_RATE;   
    var re80 = reRatio >= V.REALESTATE_RATIO_HIGH;
    var st80 = stRatio >= V.STOCK_RATIO_HIGH;
    if (p.forceNetAssetOnly || wi.yearsUsed === 0) {
      wIncome = 0; wAsset = 1;
      method = '순자산가치 단독 (상증령 §54④1호·2호·6호 등)';
    } else if (re80) {
      wIncome = V.W_INCOME_REALESTATE; wAsset = V.W_ASSET_REALESTATE;
      floorRate = 1.00;
      method = '부동산등 80%↑ · MAX[순손익 2 : 순자산 3, 순자산가치 100%] (§54④3호 단서 · 2026.2.27 개정)';
    } else if (st80) {
      var reMid = reRatio >= V.REALESTATE_RATIO_MID;
      wIncome = reMid ? V.W_INCOME_REALESTATE : V.W_INCOME_NORMAL;
      wAsset  = reMid ? V.W_ASSET_REALESTATE  : V.W_ASSET_NORMAL;
      floorRate = 1.00;
      method = '주식등 80%↑ · MAX[순손익 ' + wIncome + ' : 순자산 ' + wAsset +
               ', 순자산가치 100%] (§54④5호 단서 · 2026.2.27 개정)';
    } else if (reRatio >= V.REALESTATE_RATIO_MID) {
      wIncome = V.W_INCOME_REALESTATE; wAsset = V.W_ASSET_REALESTATE;
      method = '부동산과다보유법인 (순손익 2 : 순자산 3)';
    } else {
      wIncome = V.W_INCOME_NORMAL; wAsset = V.W_ASSET_NORMAL;
      method = '일반법인 (순손익 3 : 순자산 2)';
    }

    
    var tYear = [0, 1, 2].map(function (i) {
      if (mode !== 'cancel' || !treasury) return 0;
      var t = p.treasuryByYear && p.treasuryByYear[i];
      if (t === undefined || t === null || t === '') return treasury;
      t = num(t); return (t > 0 && t < shares) ? t : 0;
    });
    var treasuryByYearAssumed = mode === 'cancel' && !!treasury && !(p.treasuryByYear && p.treasuryByYear.some(function (t) { return t !== undefined && t !== null && t !== ''; }));
    var perYear = incomesUsed.map(function (v, i) {
      if (v === undefined || v === null || v === '') return null;
      return rd(num(v) / (shares - (tYear[i] || 0)));
    });
    var wsum = 0, wtot = 0, YW = yearWeights(perYear.map(function (v) { return v !== null; }), !!p.onlyTwoYears);
    perYear.forEach(function (v, i) {
      if (v === null || !YW[i]) return;
      wsum += v * YW[i]; wtot += YW[i];
    });
    var wAvgPerShare = wtot > 0 ? rd(wsum / wtot) : 0;
    if (wAvgPerShare <= 0) wAvgPerShare = 0;
    
    if (num(p.estimatePerShare) > 0) wAvgPerShare = rd(num(p.estimatePerShare));
    var incomePerShare = rd(wAvgPerShare / V.CAP_RATE);
    if (incomePerShare < 0) incomePerShare = 0;

    
    var GA = V.GOODWILL_ANNUITY, GE = V.GOODWILL_EQUITY_RATE, GI = V.GOODWILL_INCOME_RATE;
    
    var GW = p.goodwill || null;
    var gwNote = '';
    var noGoodwill;
    
    var convGW = !!(GW && GW.newBiz && GW.convOk);
    if (GW) {
      noGoodwill = !!(GW.liquidation || re80 || GW.deficit3 || (GW.newBiz && !convGW));
      if (GW.liquidation)      gwNote = '미계상 — §54④1호 (청산·사업계속 곤란) · §55③1호';
      else if (re80)           gwNote = '미계상 — §54④3호 (부동산등 80%↑) · §55③1호';
      else if (GW.deficit3)    gwNote = '미계상 — 3년 계속 결손 법인 · §55③3호';
      else if (convGW)         gwNote = '계상 — §55③2호 단서 (법인전환 · 무형자산 계속 사용 · 개인 + 법인 영위기간 3년 이상)' + (num(GW.convW) ? ' · 순손익 = 개인사업 기간 포함 가중평균 (§59②)' : ' · 순손익 = 법인 기간만 — 개인사업 기간 순손익을 넣어야 정확 [확인 필요]');
      else if (GW.newBiz)
        gwNote = '미계상 — §54④2호 (사업개시 전·3년 미만·휴폐업) · §55③2호 본문 · '
          + '<b>★ 검토 필요</b> — 개인사업자가 §59 무체재산권을 현물출자하거나 조특령 §29② 사업 양도·양수 '
          + '방법으로 법인전환한 경우로서, 그 법인이 해당 사업용 무형자산을 소유·계속 사용하고 '
          + '개인사업자와 법인의 사업 영위기간 합계가 3년 이상이면 §55③2호 <b>단서</b>에 따라 영업권을 계상함. '
          + '해당 여부를 확인해 수기 반영할 것';
      else if (GW.fixedTerm)   gwNote = '계상 — §54④6호(존속기한 3년 이내)는 §55③ 단서 대상 아님';
      else if (st80)           gwNote = '계상 — §54④5호(주식등 80%↑)는 §55③ 단서 대상 아님';
      else                     gwNote = '계상 — §55③ 본문 (단서 사유 미해당)';
    } else {
      noGoodwill = !!(p.forceNetAssetOnly || re80);
      gwNote = noGoodwill ? '미계상 — 순자산가치 단독평가 사유 또는 부동산등 80%↑'
                          : '계상 — §55③ 본문';
    }
    var W = wi.value;                                           
    if (convGW && num(GW.convW)) W = num(GW.convW);             
    
    var PG = Math.max(0, num(p.purchasedGoodwill) || 0);
    var gwLead = GI * W * GA - PG;                              
    var k = 1 - GE * GA;                                        

    var assetPerShare, weighted, floor, treasuryValue = 0;
    var netAssetIncTreasury = netAsset, goodwill = 0, netAssetWithGW = netAsset;
    var wSum = wIncome + wAsset;

    function calcGoodwill(equity) {
      if (noGoodwill) return 0;
      
      var g = (W * GI - Math.max(0, equity) * GE) * GA - PG;   
      return g > 0 ? g : 0;
    }

    if (mode === 'hold') {
      
      var kk = 1, lead = 0;
      var solve = function (kv, lv) {
        var dW = wSum * shares - wAsset * kv * treasury;
        var pW = dW > 0 ? (wIncome * incomePerShare * shares + wAsset * kv * netAsset + wAsset * lv) / dW : 0;
        var dF = shares - floorRate * kv * treasury;
        var pF = dF > 0 ? (floorRate * (kv * netAsset + lv)) / dF : 0;
        return { pW: pW, pF: pF, p: Math.max(pW, pF) };
      };
      
      var s1 = solve(1, 0), pSolved;
      for (var it = 0; it < 4; it++) {
        var gwNow = calcGoodwill(netAsset + treasury * s1.p);
        var want = gwNow > 0;
        var have = (kk === k);
        if (want === have) break;
        kk = want ? k : 1; lead = want ? gwLead : 0;
        s1 = solve(kk, lead);
      }
      
      if (kk === k && netAsset + treasury * s1.p < 0 && calcGoodwill(netAsset + treasury * s1.p) > 0) s1 = solve(1, gwLead);
      pSolved = rdA(s1.p);
      treasuryValue = treasury * pSolved;
      netAssetIncTreasury = netAsset + treasuryValue;
      goodwill = calcGoodwill(netAssetIncTreasury);
      netAssetWithGW = netAssetIncTreasury + goodwill;
      assetPerShare = rdA(netAssetWithGW / shares);
    } else {
      goodwill = calcGoodwill(netAsset);
      netAssetWithGW = netAsset + goodwill;
      assetPerShare = rdA(netAssetWithGW / effShares);
    }
    
    if (assetPerShare < 0) {
      assetPerShare = 0;
      if (mode === 'hold' && treasury) {
        var p0 = wSum > 0 ? rdA(incomePerShare * wIncome / wSum) : 0;
        var na0 = netAsset + treasury * p0;
        if (na0 + calcGoodwill(na0) <= 0) {   
          treasuryValue = treasury * p0; netAssetIncTreasury = na0;
          goodwill = calcGoodwill(na0); netAssetWithGW = na0 + goodwill;
        }
      }
    }

    weighted = wSum > 0 ? rdA((incomePerShare * wIncome + assetPerShare * wAsset) / wSum)
                        : assetPerShare;
    floor = rdA(assetPerShare * floorRate);

    var beforePremium = Math.max(weighted, floor);
    var floorApplied = weighted < floor;
    var floorRateUsed = floorRate;

    
    if (p.capitalImpaired || netAssetWithGW <= 0) beforePremium = Math.max(0, beforePremium);
    if (netAssetWithGW <= 0 && wi.value <= 0) beforePremium = 0;
    
    var exact = null;
    if (KF) {
      exact = { assetPerShare: assetPerShare, weightedValue: weighted, netAssetFloor: floor, beforePremium: beforePremium, treasuryUnit: pSolved };
      beforePremium = rd(beforePremium); assetPerShare = rd(assetPerShare); weighted = rd(weighted); floor = rd(floor);
    }

    
    var premiumExempt = p.premiumExempt ? String(p.premiumExempt) : '';
    
    
    var premLossNet = false;
    if (!premiumExempt && !(p.estimatePerShare > 0)) {
      var ni3 = (p.netIncomes || []).slice(0, 3);
      if (ni3.length === 3 && ni3.every(function (v) { return v !== '' && v !== null && v !== undefined && isFinite(+v); }) && ni3.every(function (v) { return +v < 0; })) premLossNet = true;
    }
    var premiumApplied = !!(p.isMaxShareholder && !p.isSME && !premiumExempt && beforePremium > 0);
    var premium = premiumApplied ? rd(beforePremium * V.PREMIUM_RATE) : 0;
    var premiumNote = !p.isMaxShareholder ? '최대주주등 아님 — 할증 없음'
      : p.isSME ? '중소기업 — 할증 제외 (상증령 §53⑧9호)'
      : premiumExempt ? premiumExempt
      : (premiumApplied ? (premLossNet ? '최대주주 할증 20% (상증법 §63③) — 순손익액만 3년 결손 · 법인세법 §14② 결손금 3년 계속 아님 → 할증 제외 아님 (상증령 §53⑧1호 · 서면-2023-법규재산-3414)' : '최대주주 할증 20% (상증법 §63③)') : '할증 없음 (평가액 0)');
    var finalValue = beforePremium + premium;

    return {
      shares: shares,
      goodwillNote: gwNote,
      goodwillExcluded: noGoodwill,
      goodwillReviewNeeded: !!(GW && GW.newBiz && !GW.liquidation && !re80 && !GW.deficit3),
      treasuryShares: treasury,
      treasuryMode: mode,
      treasuryModeLabel: (mode === 'hold' ? '일시보유·처분 목적 (자산 산입 · 주식수 포함)'
                                          : '소각 목적 (자산 불산입 · 주식수 차감)'),
      treasuryValue: treasuryValue,
      treasuryUnitValue: treasury ? (mode === 'hold' ? treasuryValue / treasury : 0) : 0,
      netAssetIncTreasury: netAssetIncTreasury,
      effectiveShares: effShares,
      netAsset: netAsset,
      goodwill: goodwill,
      goodwillApplied: goodwill > 0,
      netAssetWithGoodwill: netAssetWithGW,
      incomePerShareByYear: perYear,
      incomeDenominators: tYear.map(function (t) { return shares - t; }),   
      treasuryByYearAssumed: treasuryByYearAssumed,                       
      annualized: annual,                                                 
      yearWeightsUsed: YW,                                                
      weightedIncomePerShare: wAvgPerShare,
      capitalChange: cc,
      netIncomesRaw: incomesRaw,
      netIncomesAdjusted: incomesUsed,
      assetPerShare: assetPerShare,
      weightedNetIncome: wi.value,
      yearsUsed: wi.yearsUsed,
      incomePerShare: incomePerShare,
      method: method,
      realEstateRatio: reRatio,
      stockRatio: stRatio,
      weightWeights: [wIncome, wAsset],
      weightedValue: weighted,
      netAssetFloor: floor,
      floorRate: floorRateUsed,
      floorApplied: floorApplied,
      beforePremium: beforePremium,
      premiumApplied: premiumApplied,
      premiumExempt: premiumExempt,      
      premiumNote: premiumNote,          
      premLossNet: !!(premiumApplied && premLossNet),   
      premium: premium,
      finalValue: finalValue,
      totalEquityValue: finalValue * effShares,
      beforePremiumExact: exact ? exact.beforePremium : beforePremium,   
      exact: exact
    };
  }

  
  function valuateTreasuryScenarios(p) {
    p = p || {};
    var t = num(p.treasuryShares), s = num(p.shares);
    if (!(t > 0) || !(s > 0) || t >= s) return null;

    function run(mode) {
      var q = {}; for (var k in p) if (p.hasOwnProperty(k)) q[k] = p[k];
      q.treasuryMode = mode;
      return valuateShare(q);
    }
    var cancel = run('cancel'), hold = run('hold');
    var own = num(p.ownedShares);                      
    function pack(r) {
      return {
        mode: r.treasuryMode, label: r.treasuryModeLabel,
        shares: r.effectiveShares,
        treasuryValue: r.treasuryValue,
        netAsset: r.netAssetIncTreasury,
        goodwill: r.goodwill,
        netAssetWithGoodwill: r.netAssetWithGoodwill,
        assetPerShare: r.assetPerShare,
        incomePerShare: r.incomePerShare,
        weightedValue: r.weightedValue,
        netAssetFloor: r.netAssetFloor,
        floorApplied: r.floorApplied,
        finalValue: r.finalValue,
        ownedRatio: own > 0 ? own / r.effectiveShares : null,
        ownedValue: own > 0 ? own * r.finalValue : null
      };
    }
    var C = pack(cancel), H = pack(hold);
    var acq = num(p.treasuryUnitCost);                 
    return {
      cancel: C, hold: H,
      diffPerShare: C.finalValue - H.finalValue,
      diffRate: H.finalValue ? (C.finalValue - H.finalValue) / H.finalValue : null,
      diffOwnedValue: (C.ownedValue !== null && H.ownedValue !== null)
        ? C.ownedValue - H.ownedValue : null,
      acquisitionUnitCost: acq || null,
      
      acquisitionGapRate: acq ? (C.finalValue / acq) : null,
      lowPriceAcquisition: !!(acq && C.finalValue / acq >= 3),
      recommended: 'hold',
      recommendReason: '평가기준일 현재 보유 중인 자기주식은 상증법상 순자산가액에 ' +
        '§63 평가액으로 산입하는 것이 원칙이므로 [일시보유·처분]을 기본 전제로 함. ' +
        '다만 상법 §341의4①(2026.3.6 신설·시행)에 따라 자기주식은 취득일부터 1년 내 소각이 원칙이고 ' +
        '시행 전 보유분(기존 직접취득분)도 부칙(법률 제21448호) §2①1호에 따라 2026.9.6부터 1년 내 소각해야 하므로' +
        '(기한 말일 2027.9.5 — 민법 §157 단서·§159 · 2026-11-10 확정), 소각 결의·계획이 확정된 경우에는 [소각 목적]으로 ' +
        '전환하여 재산정해야 하며, 계속 보유·처분은 §341의4② 각 호 사유에 해당하고 ' +
        '자기주식보유처분계획을 매년 주주총회에서 승인받은 경우에만 가능하다(§341의4②③).'
    };
  }

  
  
  function familyBizInheritLimit(managedYears) {
    var y = num(managedYears), limit = 0;
    var t = CONST.FAMILY_BIZ_INHERIT;
    for (var i = 0; i < t.length; i++) if (y >= t[i].years) limit = t[i].limit;
    return limit;
  }
  
  function familyBizInheritMulti(list, o) {
    o = o || {};
    var per = o.perCorpCap !== false;
    var rows = (list || []).map(function (c, i) { return { i: i, years: num(c.years), asset: Math.max(0, num(c.asset)) }; })
      .sort(function (a, b) { return b.years - a.years || a.i - b.i; });
    var cap = rows.length ? familyBizInheritLimit(rows[0].years) : 0, left = cap, total = 0;
    rows.forEach(function (r) {
      var own = per ? familyBizInheritLimit(r.years) : Infinity;
      r.ownLimit = per ? own : null;
      r.deduct = Math.max(0, Math.min(r.asset, left, own));
      left -= r.deduct; total += r.deduct;
    });
    var byInput = rows.slice().sort(function (a, b) { return a.i - b.i; });
    return { limit: cap, total: total, rows: byInput, perCorpCap: per };
  }

  
  
  function familyBizGiftRule(year, managedYears) {
    var H = CONST.FAMILY_BIZ_GIFT_HISTORY;
    var y = num(year) || (new Date()).getFullYear();
    var hit = H[0];
    for (var i = 0; i < H.length; i++) if (y >= H[i].year) hit = H[i];
    var m = num(managedYears);
    var idx = (m >= 30) ? 2 : (m >= 20 ? 1 : 0);
    return { year: y, deduct: hit.deduct, low: hit.low, cap: hit.cap[idx],
             capTier: ['10년 이상 20년 미만', '20년 이상 30년 미만', '30년 이상'][idx] };
  }

  
  function calcFamilyBizGiftTax(p) {
    p = p || {};
    var R = familyBizGiftRule(p.giftYear, p.managedYears);
    var prior = num(p.priorSpecialGifts);
    var total = num(p.giftValue) + prior;
    var taxBase = Math.max(0, total - R.deduct);
    var low = Math.min(taxBase, R.low);
    var high = Math.max(0, taxBase - low);
    var tax = IGT.specialTax(taxBase, R.low);   

    
    var priorTaxBase = 0, priorTax = 0;
    if (prior > 0) {
      var PR = familyBizGiftRule(p.priorYear || p.giftYear, p.managedYears);
      priorTaxBase = (p.priorTaxBase !== undefined && p.priorTaxBase !== null)
        ? num(p.priorTaxBase) : Math.max(0, prior - PR.deduct);
      var pLow = Math.min(priorTaxBase, PR.low);
      priorTax = (p.priorSpecialTax !== undefined && p.priorSpecialTax !== null)
        ? num(p.priorSpecialTax)
        : IGT.specialTax(priorTaxBase, PR.low);   
    }
    
    var creditCap = (taxBase > 0 && priorTaxBase > 0) ? tax * (priorTaxBase / taxBase) : 0;
    var credit = Math.min(priorTax, creditCap);
    var current = Math.max(0, tax - credit);
    
    var sdg = Object.prototype.toString.call(p.sameDayGifts) === '[object Array]' ? p.sameDayGifts.map(num) : [];
    var sdgSum = sdg.reduce(function (a, v) { return a + v; }, 0);
    var perDonee = sdgSum > 0 ? sdg.map(function (v) { return current * v / sdgSum; }) : [];
    return {
      rule: R,
      perDoneeTax: perDonee,
      totalGift: total,
      deduction: Math.min(R.deduct, total),
      giftCap: R.cap,
      capTier: R.capTier,
      taxBase: taxBase,
      lowBracket: low,
      highBracket: high,
      totalTax: tax,
      priorTaxBase: priorTaxBase,
      priorTax: priorTax,
      creditLimit: creditCap,
      priorTaxCredit: credit,
      payableTax: current,
      effectiveRate: num(p.giftValue) > 0 ? current / num(p.giftValue) : 0
    };
  }

  
  function calcTransferPricing(p) {
    p = p || {};
    var mv = num(p.marketPrice), px = num(p.dealPrice), sh = num(p.shares);
    var acq = num(p.acquisitionPrice);
    var related   = (p.related === undefined) ? true : !!p.related;            
    var relatedIT = (p.relatedIncomeTax === undefined) ? related : !!p.relatedIncomeTax; 
    var relation = p.relation || 'other';

    var market = mv * sh, deal = px * sh;
    var gap = Math.abs(market - deal);
    var lowBuy = market > deal && gap > 0;      
    var highSell = market < deal && gap > 0;    
    var diffRate = mv > 0 ? (px / mv - 1) : 0;

    
    var thr30 = market * 0.30;
    var thrGift = related ? Math.min(thr30, 300000000) : thr30;   
    var dedGift = related ? Math.min(thr30, 300000000) : 300000000; 
    var giftHit = market > 0 && gap > 0 && gap >= thrGift;
    var giftType = !giftHit ? null : (lowBuy ? 'lowBuy' : 'highSell');
    var giftValue = giftHit ? Math.max(0, gap - dedGift) : 0;

    var G = giftValue > 0 ? calcGiftTax({
      giftValue: giftValue, relation: relation,
      priorGifts: num(p.priorGifts), usedDeduction: num(p.usedDeduction), priorDeduction: p.priorDeduction,   
      generationSkip: !!p.generationSkip, isMinor: !!p.isMinor
    }) : null;
    
    var giftTaxNoCredit = G ? (G.calculatedTax + G.genSkipSurcharge) : 0;
    var giftTaxPayable  = G ? G.payableTax : 0;

    
    var thrIT = Math.min(market * 0.05, 300000000);
    var wrongful = relatedIT && market > 0 && gap >= thrIT;       
    var itType = !wrongful ? null : (lowBuy ? 'lowSale' : 'highSale');
    
    var transferPrice = (itType === 'lowSale') ? market
                      : ((giftType === 'highSell') ? deal - giftValue : deal);
    var acqTotal = acq * sh;
    var gain = Math.max(0, transferPrice - acqTotal);
    var basicDeduct = gain >= 2500000 ? 2500000 : 0;
    var itBase = Math.max(0, gain - basicDeduct);
    var itCalc = itBase > 300000000 ? (300000000 * 0.20 + (itBase - 300000000) * 0.25)
                                    : itBase * 0.20;
    var localTax = itCalc * 0.1;
    var itTotal = itCalc + localTax;

    
    var buyerBasis = (giftType === 'lowBuy') ? deal + giftValue
                   : ((itType === 'highSale') ? market : deal);
    var stt = deal * (p.sttRate === undefined ? 0.0035 : num(p.sttRate));

    return {
      marketPrice: mv, dealPrice: px, shares: sh, diffRate: diffRate,
      market: market, deal: deal, gap: gap,
      related: related, relatedIncomeTax: relatedIT,
      giftThreshold: thrGift, giftDeduction: dedGift,
      giftHit: giftHit, giftType: giftType, giftValue: giftValue,
      giftDetail: G, giftTaxNoCredit: giftTaxNoCredit, giftTax: giftTaxPayable,
      itThreshold: thrIT, wrongful: wrongful, itType: itType,
      transferPrice: transferPrice, acquisitionTotal: acqTotal,
      gain: gain, basicDeduction: basicDeduct, itTaxBase: itBase,
      transferTax: itCalc, localIncomeTax: localTax, transferTaxTotal: itTotal,
      buyerBasis: buyerBasis, securitiesTax: stt,
      totalTax: giftTaxNoCredit + itTotal,
      totalTaxWithCredit: giftTaxPayable + itTotal
    };
  }

  
  

  
  var TaxEngine = {
    CONST: CONST,
    num: num,
    applyTable: applyTable,
    calcBaseTax: calcBaseTax,
    calcCorpTax: calcCorpTax,
    calcGiftTax: calcGiftTax,
    calcInheritanceTax: calcInheritanceTax,
    weightedIncome: weightedIncome,
    valuateShare: valuateShare, valuateTreasuryScenarios: valuateTreasuryScenarios,
    capitalChangeAdjust: capitalChangeAdjust,
    familyBizInheritLimit: familyBizInheritLimit,
    familyBizGiftRule: familyBizGiftRule,
    calcFamilyBizGiftTax: calcFamilyBizGiftTax,
    familyBizInheritMulti: familyBizInheritMulti,
    calcTransferPricing: calcTransferPricing
  };

  if (typeof module === 'object' && module.exports) module.exports = TaxEngine;
  root.TaxEngine = TaxEngine;
})(typeof window !== 'undefined' ? window : this);
window.DIAG_ENG={IGT:IGT,CIT:CIT,IGTC:IGTC,ACQ:ACQ,TaxEngine:window.TaxEngine};
})();
