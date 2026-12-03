/* Bill Reality Check — calculation core (no DOM, no network).
   Every formula is the one printed on the page:
     kWh  = watts x hours/day x days/month x duty / 1000 x qty
     cost = kWh x all-in rate
     rate = bill total / kWh on the bill
   Loaded by index.html and by the QA harness (tests/run_js_tests.py). */
var BillMath = (function () {
  "use strict";

  var VERSION = "1.0.0";

  function num(v) {
    if (typeof v === "number") return isFinite(v) ? v : null;
    if (typeof v === "string") {
      var t = v.replace(/[^0-9.\-]/g, "");
      if (t === "" || t === "-" || t === ".") return null;
      var n = parseFloat(t);
      return isFinite(n) ? n : null;
    }
    return null;
  }

  function nonNeg(v) {
    var n = num(v);
    return n === null || n < 0 ? null : n;
  }

  function allInRate(billTotal, kwhOnBill) {
    var b = nonNeg(billTotal), k = nonNeg(kwhOnBill);
    if (b === null || k === null || k <= 0) return null;
    return b / k;
  }

  function sanitize(row) {
    row = row || {};
    var qty = nonNeg(row.qty);
    var duty = nonNeg(row.duty);
    return {
      name: typeof row.name === "string" ? row.name : "",
      watts: nonNeg(row.watts),
      hoursPerDay: nonNeg(row.hoursPerDay),
      daysPerMonth: nonNeg(row.daysPerMonth),
      duty: duty === null ? 1 : (duty > 1 ? duty / 100 : duty),
      qty: qty === null ? 1 : qty
    };
  }

  function kwhFor(row) {
    var r = sanitize(row);
    if (r.watts === null || r.hoursPerDay === null || r.daysPerMonth === null) return 0;
    return (r.watts * r.hoursPerDay * r.daysPerMonth * r.duty * r.qty) / 1000;
  }

  function costFor(row, rate) {
    var rr = num(rate);
    if (rr === null || rr < 0) return 0;
    return kwhFor(row) * rr;
  }

  function audit(rows, rate, billTotal) {
    var list = [], totalKwh = 0, totalCost = 0, i, c;
    rows = rows || [];
    for (i = 0; i < rows.length; i++) {
      c = costFor(rows[i], rate);
      if (c <= 0 && kwhFor(rows[i]) <= 0) continue;
      list.push({
        name: sanitize(rows[i]).name,
        kwh: kwhFor(rows[i]),
        cost: c
      });
    }
    list.sort(function (a, b) { return b.cost - a.cost; });
    for (i = 0; i < list.length; i++) {
      totalKwh += list[i].kwh;
      totalCost += list[i].cost;
    }
    for (i = 0; i < list.length; i++) {
      list[i].share = totalCost > 0 ? list[i].cost / totalCost : 0;
    }
    var bill = nonNeg(billTotal);
    return {
      items: list,
      totalKwh: totalKwh,
      totalCost: totalCost,
      coverage: (bill !== null && bill > 0) ? totalCost / bill : null,
      top: list.length ? list[0] : null
    };
  }

  /* Monthly saving from cutting one appliance's run time by pct (0-1). */
  function reduceBy(row, rate, pct) {
    var p = num(pct);
    if (p === null || p <= 0) return 0;
    if (p > 1) p = p / 100;
    if (p > 1) p = 1;
    return costFor(row, rate) * p;
  }

  /* Months until a replacement pays for itself, or null if it never does. */
  function payback(o) {
    o = o || {};
    var oldW = nonNeg(o.oldWatts), newW = nonNeg(o.newWatts);
    var price = nonNeg(o.price), rate = num(o.rate);
    if (oldW === null || newW === null || price === null || rate === null) return null;
    if (price <= 0 || rate <= 0) return null;
    if (newW >= oldW) return null;
    var base = sanitize({
      watts: oldW - newW,
      hoursPerDay: o.hoursPerDay,
      daysPerMonth: o.daysPerMonth,
      duty: o.duty,
      qty: o.qty
    });
    var monthly = costFor(base, rate);
    if (monthly <= 0) return null;
    return price / monthly;
  }

  function compareState(rate, avgCents) {
    var r = num(rate), a = num(avgCents);
    if (r === null || a === null || a <= 0) return null;
    var mine = r * 100;
    var diffPct = (mine - a) / a;
    var kind = diffPct > 0.02 ? "above" : (diffPct < -0.02 ? "below" : "even");
    return { mineCents: mine, avgCents: a, diffPct: diffPct, diffCents: mine - a, kind: kind };
  }

  return {
    VERSION: VERSION,
    num: num,
    nonNeg: nonNeg,
    allInRate: allInRate,
    sanitize: sanitize,
    kwhFor: kwhFor,
    costFor: costFor,
    audit: audit,
    reduceBy: reduceBy,
    payback: payback,
    compareState: compareState
  };
})();

if (typeof module !== "undefined" && module.exports) { module.exports = BillMath; }
