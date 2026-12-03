/* Bill Reality Check — UI wiring. Reads window.PARS_CONFIG from index.html. */
(function () {
  "use strict";

  var CFG = window.PARS_CONFIG || {};
  var M = window.BillMath;

  /* U.S. average residential price, EIA Electric Power Monthly Table 5.6.A,
     September 2026 data, released 2026-11-24. Cents per kWh. */
  var STATES = [
    ["US", "U.S. average (18.17\u00a2)", 18.17],
    ["AL", "Alabama (16.64\u00a2)", 16.64],
    ["AK", "Alaska (28.00\u00a2)", 28.00],
    ["AZ", "Arizona (14.92\u00a2)", 14.92],
    ["AR", "Arkansas (14.54\u00a2)", 14.54],
    ["CA", "California (30.86\u00a2)", 30.86],
    ["CO", "Colorado (17.88\u00a2)", 17.88],
    ["CT", "Connecticut (27.09\u00a2)", 27.09],
    ["DE", "Delaware (18.89\u00a2)", 18.89],
    ["DC", "District of Columbia (25.82\u00a2)", 25.82],
    ["FL", "Florida (14.74\u00a2)", 14.74],
    ["GA", "Georgia (16.27\u00a2)", 16.27],
    ["HI", "Hawaii (48.31\u00a2)", 48.31],
    ["ID", "Idaho (14.39\u00a2)", 14.39],
    ["IL", "Illinois (19.14\u00a2)", 19.14],
    ["IN", "Indiana (17.05\u00a2)", 17.05],
    ["IA", "Iowa (14.99\u00a2)", 14.99],
    ["KS", "Kansas (15.83\u00a2)", 15.83],
    ["KY", "Kentucky (13.54\u00a2)", 13.54],
    ["LA", "Louisiana (13.33\u00a2)", 13.33],
    ["ME", "Maine (31.29\u00a2)", 31.29],
    ["MD", "Maryland (21.54\u00a2)", 21.54],
    ["MA", "Massachusetts (30.97\u00a2)", 30.97],
    ["MI", "Michigan (23.17\u00a2)", 23.17],
    ["MN", "Minnesota (17.37\u00a2)", 17.37],
    ["MS", "Mississippi (14.47\u00a2)", 14.47],
    ["MO", "Missouri (16.01\u00a2)", 16.01],
    ["MT", "Montana (15.69\u00a2)", 15.69],
    ["NE", "Nebraska (13.87\u00a2)", 13.87],
    ["NV", "Nevada (13.25\u00a2)", 13.25],
    ["NH", "New Hampshire (29.17\u00a2)", 29.17],
    ["NJ", "New Jersey (24.64\u00a2)", 24.64],
    ["NM", "New Mexico (16.96\u00a2)", 16.96],
    ["NY", "New York (28.42\u00a2)", 28.42],
    ["NC", "North Carolina (15.41\u00a2)", 15.41],
    ["ND", "North Dakota (14.29\u00a2)", 14.29],
    ["OH", "Ohio (19.09\u00a2)", 19.09],
    ["OK", "Oklahoma (15.22\u00a2)", 15.22],
    ["OR", "Oregon (15.73\u00a2)", 15.73],
    ["PA", "Pennsylvania (22.20\u00a2)", 22.20],
    ["RI", "Rhode Island (29.93\u00a2)", 29.93],
    ["SC", "South Carolina (16.50\u00a2)", 16.50],
    ["SD", "South Dakota (16.31\u00a2)", 16.31],
    ["TN", "Tennessee (13.29\u00a2)", 13.29],
    ["TX", "Texas (15.91\u00a2)", 15.91],
    ["UT", "Utah (13.41\u00a2)", 13.41],
    ["VT", "Vermont (24.83\u00a2)", 24.83],
    ["VA", "Virginia (17.74\u00a2)", 17.74],
    ["WA", "Washington (15.00\u00a2)", 15.00],
    ["WV", "West Virginia (16.23\u00a2)", 16.23],
    ["WI", "Wisconsin (19.42\u00a2)", 19.42],
    ["WY", "Wyoming (14.96\u00a2)", 14.96]
  ];

  /* Typical wattages, matching the paid workbook's reference table
     (EWEB "Typical Residential Electricity Use and Cost"; US DOE / VCE BSE-301). */
  var PRESETS = [
    { name: "Space heater", watts: 1500, hours: 5, days: 30, duty: 100, note: "Full power while on" },
    { name: "Water heater (50 gal)", watts: 4500, hours: 1.3, days: 30, duty: 100, note: "Element on-time only" },
    { name: "Refrigerator (ENERGY STAR)", watts: 160, hours: 24, days: 30, duty: 25, note: "Compressor ~25% of the time" },
    { name: "Clothes dryer", watts: 4000, hours: 0.4, days: 30, duty: 100, note: "~25 min per load" },
    { name: "Electric oven / cooktop", watts: 2000, hours: 0.7, days: 30, duty: 100, note: "Elements cycle" },
    { name: "Dishwasher", watts: 1200, hours: 0.7, days: 30, duty: 100, note: "No heated dry" },
    { name: "Desktop PC + monitor", watts: 200, hours: 4, days: 30, duty: 100, note: "Awake hours" },
    { name: 'TV, 55" LED', watts: 90, hours: 4, days: 30, duty: 100, note: "" },
    { name: "Lighting (10 LED bulbs)", watts: 90, hours: 5, days: 30, duty: 100, note: "Total for all 10" },
    { name: "Wi-Fi router + modem", watts: 15, hours: 24, days: 30, duty: 100, note: "Always on" }
  ];

  var $ = function (id) { return document.getElementById(id); };
  var money = function (v, d) {
    d = (d === undefined) ? 2 : d;
    return "$" + Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  };
  var cents = function (v) { return (v * 100).toFixed(1) + "\u00a2"; };
  var pct = function (v) { return Math.round(v * 100) + "%"; };
  var kwhFmt = function (v) { return Number(v).toLocaleString("en-US", { maximumFractionDigits: 0 }) + " kWh"; };

  function rowNode(p) {
    var tr = document.createElement("tr");
    tr.innerHTML =
      '<td class="c-name"><input type="text" class="name" aria-label="Appliance name" value=""></td>' +
      '<td><input type="number" class="watts" min="0" step="10" inputmode="numeric" aria-label="Watts" value=""></td>' +
      '<td><input type="number" class="hours" min="0" step="0.1" inputmode="decimal" aria-label="Hours per day" value=""></td>' +
      '<td><input type="number" class="days" min="0" step="1" inputmode="numeric" aria-label="Days per month" value=""></td>' +
      '<td><input type="number" class="duty" min="0" max="100" step="5" inputmode="numeric" aria-label="Duty cycle percent" value=""></td>' +
      '<td class="c-cost" aria-live="off"><span class="cost">\u2014</span></td>' +
      '<td class="c-del"><button type="button" class="del" aria-label="Remove appliance">\u00d7</button></td>';
    tr.querySelector(".name").value = p.name;
    tr.querySelector(".watts").value = p.watts;
    tr.querySelector(".hours").value = p.hours;
    tr.querySelector(".days").value = p.days;
    tr.querySelector(".duty").value = p.duty;
    return tr;
  }

  function readRows() {
    var out = [], trs = $("rows").querySelectorAll("tr");
    for (var i = 0; i < trs.length; i++) {
      var tr = trs[i];
      out.push({
        name: tr.querySelector(".name").value || "Appliance " + (i + 1),
        watts: tr.querySelector(".watts").value,
        hoursPerDay: tr.querySelector(".hours").value,
        daysPerMonth: tr.querySelector(".days").value,
        duty: tr.querySelector(".duty").value,
        qty: 1
      });
    }
    return out;
  }

  function fillSample() {
    $("bill").value = "180.87";
    $("kwh").value = "996";
    $("state").value = "US";
    $("rows").innerHTML = "";
    PRESETS.forEach(function (p) { $("rows").appendChild(rowNode(p)); });
  }

  function setText(id, txt) { var el = $(id); if (el) el.textContent = txt; }

  function compute() {
    var bill = M.nonNeg($("bill").value);
    var kwh = M.nonNeg($("kwh").value);
    var rate = M.allInRate(bill, kwh);

    /* 1. all-in rate */
    if (rate === null) {
      setText("rate-out", "\u2014");
      setText("rate-note", "Enter your bill total and the kWh printed on it.");
      setText("compare-out", "");
      $("compare-badge").className = "badge";
      $("compare-badge").textContent = "";
    } else {
      setText("rate-out", cents(rate) + " / kWh");
      setText("rate-note", "Your all-in rate: the bill total divided by the kWh you used. It already contains fixed charges and taxes.");
      var st = $("state").value, avg = null;
      for (var i = 0; i < STATES.length; i++) { if (STATES[i][0] === st) avg = STATES[i][2]; }
      var cmp = M.compareState(rate, avg);
      if (cmp) {
        var b = $("compare-badge");
        if (cmp.kind === "above") {
          b.className = "badge above";
          b.textContent = Math.abs(Math.round(cmp.diffPct * 100)) + "% above the state average";
          setText("compare-out", "You pay " + cents(rate) + " against the state average of " + cmp.avgCents.toFixed(2) + "\u00a2. Averages blend every utility and rate plan in the state, so treat this as a rough sign, not a verdict.");
        } else if (cmp.kind === "below") {
          b.className = "badge below";
          b.textContent = Math.abs(Math.round(cmp.diffPct * 100)) + "% below the state average";
          setText("compare-out", "You pay " + cents(rate) + " against the state average of " + cmp.avgCents.toFixed(2) + "\u00a2. Averages blend every utility and rate plan in the state, so treat this as a rough sign, not a verdict.");
        } else {
          b.className = "badge even";
          b.textContent = "In line with the state average";
          setText("compare-out", "You pay " + cents(rate) + " against the state average of " + cmp.avgCents.toFixed(2) + "\u00a2.");
        }
      }
    }

    /* 2. appliance audit */
    var rows = readRows();
    var res = M.audit(rows, rate, rate === null ? null : bill);
    var trs = $("rows").querySelectorAll("tr");
    var maxCost = res.items.length ? res.items[0].cost : 0;
    for (var j = 0; j < trs.length; j++) {
      var r = {
        watts: trs[j].querySelector(".watts").value,
        hoursPerDay: trs[j].querySelector(".hours").value,
        daysPerMonth: trs[j].querySelector(".days").value,
        duty: trs[j].querySelector(".duty").value,
        qty: 1
      };
      var c = M.costFor(r, rate);
      var span = trs[j].querySelector(".cost");
      span.textContent = c > 0 ? money(c) : "\u2014";
      span.parentNode.style.background = "";
      if (maxCost > 0 && c > 0) {
        span.parentNode.style.background = "linear-gradient(90deg, rgba(250,204,21,.35) " + Math.min(100, (c / maxCost) * 100) + "%, transparent 0)";
      }
    }

    setText("total-kwh", kwhFmt(res.totalKwh));
    setText("total-cost", money(res.totalCost));
    if (res.coverage === null) {
      setText("coverage-pct", "\u2014");
      $("coverage-bar").style.width = "0%";
      setText("coverage-note", "Add your bill total above to see how much of it these appliances explain.");
      setText("coverage-state", "");
    } else {
      setText("coverage-pct", pct(res.coverage));
      $("coverage-bar").style.width = Math.min(100, res.coverage * 100) + "%";
      if (res.coverage >= 0.85 && res.coverage <= 1.15) {
        setText("coverage-state", "The model explains your bill");
        setText("coverage-note", "This is a healthy result: your appliance list accounts for most of what you paid. Keep the watts honest and add anything that is not in the list.");
      } else if (res.coverage < 0.85) {
        setText("coverage-state", "Something is missing");
        setText("coverage-note", "These appliances explain " + pct(res.coverage) + " of the bill. The rest is usually something not in the list yet (air conditioning, a second fridge, a pool pump, an EV charger), or a wattage set to the label maximum. Add what is missing and watch this number climb.");
      } else {
        setText("coverage-state", "The list is over the bill");
        setText("coverage-note", "The appliances add up to more than you paid. Usually one wattage is too high, or an appliance runs fewer days than entered. A fridge at 24 hours with 100% duty is the classic culprit.");
      }
    }

    /* 3. biggest lever */
    var top = res.top;
    if (top && rate !== null) {
      setText("top-name", top.name);
      setText("top-cost", money(top.cost) + " a month");
      setText("top-share", pct(top.share) + " of the appliances listed");
      setText("top-save10", money(top.cost * 0.1) + "/mo (" + money(top.cost * 0.1 * 12) + "/yr)");
      var topRow = null;
      for (var k = 0; k < rows.length; k++) { if (rows[k].name === top.name) topRow = rows[k]; }
      var oldW = topRow ? (M.nonNeg(topRow.watts) || 0) : 0;
      if (!$("new-watts").dataset.touched) {
        $("new-watts").value = oldW ? Math.round(oldW * 0.6) : "";
      }
      var pb = M.payback({
        oldWatts: oldW,
        newWatts: $("new-watts").value,
        price: $("new-price").value,
        hoursPerDay: topRow ? topRow.hoursPerDay : 0,
        daysPerMonth: topRow ? topRow.daysPerMonth : 30,
        duty: topRow ? topRow.duty : 100,
        qty: 1,
        rate: rate
      });
      if (pb === null) {
        setText("payback-out", "Enter a new wattage lower than the current one and a price to see the payback.");
      } else {
        var months = Math.ceil(pb);
        setText("payback-out", "Pays for itself in about " + months + (months === 1 ? " month" : " months") +
          " (" + (months / 12).toFixed(1) + " years) at this usage. After that, the saving is yours.");
      }
    } else {
      setText("top-name", "\u2014");
      setText("top-cost", "");
      setText("top-share", "");
      setText("top-save10", "\u2014");
      setText("payback-out", "Fill in your bill to see this.");
    }

    window.__lastResult = { rate: rate, audit: res, rows: rows };
  }

  function summaryText() {
    var r = window.__lastResult;
    if (!r) return "";
    var lines = [];
    lines.push("Bill Reality Check \u2014 " + new Date().toISOString().slice(0, 10));
    lines.push("Bill: " + money(M.nonNeg($("bill").value) || 0) + " for " + kwhFmt(M.nonNeg($("kwh").value) || 0));
    if (r.rate !== null) lines.push("All-in rate: " + cents(r.rate) + "/kWh");
    lines.push("");
    lines.push("Appliance          kWh/mo     $/mo   share");
    r.audit.items.forEach(function (it) {
      lines.push(
        (it.name + "                    ").slice(0, 18) +
        ("       " + Math.round(it.kwh)).slice(-7) +
        ("       " + it.cost.toFixed(2)).slice(-8) +
        ("    " + pct(it.share)).slice(-6)
      );
    });
    lines.push("");
    lines.push("Total: " + kwhFmt(r.audit.totalKwh) + ", " + money(r.audit.totalCost) +
      (r.audit.coverage !== null ? " (" + pct(r.audit.coverage) + " of the bill)" : ""));
    if (r.audit.top) lines.push("Biggest: " + r.audit.top.name + " \u2014 " + money(r.audit.top.cost) + "/mo");
    lines.push("Estimate only \u2014 based on the numbers entered, not a meter reading.");
    return lines.join("\n");
  }

  function init() {
    var sel = $("state");
    STATES.forEach(function (s) {
      var o = document.createElement("option");
      o.value = s[0]; o.textContent = s[1];
      sel.appendChild(o);
    });

    /* Paid-workbook call to action: set in index.html (window.PARS_CONFIG.gumroadUrl). */
    var url = (CFG.gumroadUrl || "").trim();
    document.querySelectorAll("[data-cta]").forEach(function (a) {
      if (/^https:\/\//.test(url)) {
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener";
        a.classList.remove("is-soon");
      } else {
        a.removeAttribute("href");
        a.classList.add("is-soon");
        a.setAttribute("aria-disabled", "true");
        a.textContent = "The workbook is being finished \u2014 check back shortly";
      }
    });

    fillSample();
    compute();

    document.addEventListener("input", function (e) {
      if (e.target && e.target.id === "new-watts") e.target.dataset.touched = "1";
      if (e.target && e.target.id === "new-price") e.target.dataset.touched = "1";
      compute();
    });
    $("state").addEventListener("change", compute);
    $("add-row").addEventListener("click", function () {
      $("rows").appendChild(rowNode({ name: "", watts: "", hours: "", days: 30, duty: 100 }));
      compute();
    });
    $("reset").addEventListener("click", function () {
      $("new-watts").dataset.touched = "";
      $("new-price").dataset.touched = "";
      $("new-price").value = "60";
      fillSample();
      compute();
    });
    $("rows").addEventListener("click", function (e) {
      if (e.target && e.target.classList.contains("del")) {
        var tr = e.target.closest("tr");
        if (tr && $("rows").children.length > 1) { tr.remove(); compute(); }
      }
    });
    $("copy-summary").addEventListener("click", function () {
      var text = summaryText();
      var btn = $("copy-summary");
      var done = function () { btn.textContent = "Copied"; setTimeout(function () { btn.textContent = "Copy my result"; }, 1800); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { window.prompt("Copy this:", text); });
      } else {
        window.prompt("Copy this:", text);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
