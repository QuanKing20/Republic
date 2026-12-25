/* Desktop graphics sprint: presentation only. Never reads or mutates G, saves or RNG. */
(() => {
  "use strict";
  const root = document.documentElement;
  let observer, frame = 0;
  const text = node => (node?.textContent || "").trim();
  const element = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value != null) node.textContent = value;
    return node;
  };
  // Compare the displayed quantities, not underlying model values. Only an exact
  // visible match may be consolidated; differing/unknown readings stay separate.
  function sameReading(a, b) {
    const normalize = value => value.replace(/\u2212/g, "-").replace(/,/g, "").replace(/\s+/g, "");
    a = normalize(a); b = normalize(b);
    const first = /^(-?\d+(?:\.\d+)?)(.*)$/.exec(a);
    const second = /^(-?\d+(?:\.\d+)?)(.*)$/.exec(b);
    if (!first || !second || Number(first[1]) !== Number(second[1])) return false;
    const unit = value => value === "¢" ? "¢/kWh" : value;
    return unit(first[2]) === unit(second[2]);
  }
  function consolidateReadings(report, panel, kind) {
    const strip = report.querySelector(".kpis");
    if (!strip || strip.dataset.gdReadings) return;
    const links = kind === "Economy" ? {
      "Real growth": "Real growth", "Inflation": "Inflation",
      "Unemployment": "Unemployment", "Fed policy rate": "Federal policy rate"
    } : {"Electricity price": "Retail electricity price", "Spare capacity": "Spare capacity", "Emissions": "Carbon emissions"};
    let moved = 0;
    for (const metric of [...strip.children]) {
      const name = text(metric.querySelector(":scope > small"));
      const title = links[name];
      if (!title) continue;
      const plot = [...panel.querySelectorAll(".ch76-trend")].find(node => text(node.querySelector("h4")) === title);
      if (!plot || !sameReading(text(metric.querySelector(":scope > b")), text(plot.querySelector(".ch76-reading strong")))) continue;
      metric.classList.add("gd-context-kpi");
      plot.append(metric); // Retains native contextual text, warning state and yearly deltas.
      moved++;
    }
    strip.dataset.gdReadings = "1";
    if (moved) {
      strip.classList.add("gd-summary-strip");
      if (strip.children.length) panel.append(strip);
      else strip.hidden = true;
    }
  }
  function clarifyPlots(panel) {
    for (const plot of panel.querySelectorAll(".ch76-trend")) {
      if (plot.dataset.gdPlot) continue;
      plot.dataset.gdPlot = "1";
      const change = plot.querySelector(".ch76-reading > span");
      if (change) {
        const value = text(change);
        if (value.endsWith(" QoQ")) change.textContent = value.replace(" points QoQ", " points from previous quarter").replace(" QoQ", " from previous quarter");
        else if (value === "Single model reading") change.textContent = "One recorded value · no trend yet";
        else if (value === "No adjacent reading") change.textContent = "No previous-quarter reading";
      }
      // Preserve the original point coordinates, gaps, titles and complete SVG
      // accessible label. Do not invent interpolated history for a fresh career.
      if (Number(plot.dataset.ch76Count) < 2) plot.classList.add("gd-sparse-trend");
    }
  }
  function foldRepeatedHistory(report, kind) {
    const targets = kind === "Economy" ? ["Growth, prices and jobs"] : ["Price, reserve and emissions"];
    for (const card of report.querySelectorAll(".c")) {
      if (card.dataset.gdHistory) continue;
      const heading = card.querySelector(":scope > h3");
      if (!heading || !targets.includes(text(heading))) continue;
      const details = element("details", "gd-history");
      const summary = element("summary");
      summary.append(heading, element("span", "gd-history-label", "Longer history · up to 60 quarters"));
      const body = element("div", "gd-history-body");
      while (card.firstChild) body.append(card.firstChild);
      details.append(summary, body);
      card.append(details);
      card.classList.add("gd-history-card");
      card.dataset.gdHistory = "1";
    }
  }
  function apply() {
    frame = 0;
    observer?.disconnect();
    try {
      if (root.dataset.graphicsSprint !== "1" || !matchMedia("(min-width: 1000px)").matches) return;
      const main = document.querySelector('main.view:is([data-screen="Economy"],[data-screen="Energy"])');
      const report = main?.querySelector(".economic-report");
      const panel = report?.querySelector(".ch76-workspace");
      if (!report || !panel) return;
      report.dataset.graphicsData = main.dataset.screen.toLowerCase();
      clarifyPlots(panel);
      consolidateReadings(report, panel, main.dataset.screen);
      foldRepeatedHistory(report, main.dataset.screen);
    } finally {
      if (document.body) observer?.observe(document.body, {childList: true, subtree: true});
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(apply);
  }
  window.graphicsDataLayout = {apply};
  observer = new MutationObserver(schedule);
  if (document.body) observer.observe(document.body, {childList: true, subtree: true});
  schedule();
})();
