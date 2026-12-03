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
window.DIAG_ENG={IGT:IGT,CIT:CIT,IGTC:IGTC,TaxEngine:window.TaxEngine};
})();
