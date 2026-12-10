// One definition of "a control the player can never see", shared by the screen audit and its self-test.
//
// The app frame keeps the window still and scrolls the content column (src/interface.css), so "can the document
// scroll" stopped being the question. A control that overlaps the command bar is a defect only when nothing can
// move it clear: no scrollable ancestor, and no scrollable document. Content that is merely below the fold is
// explicitly not a defect — the audit asks for reachability, not for everything on one screen.
//
// Written as source so the audit can inject the identical function into a page and the self-test can prove both
// directions on synthetic fixtures: a control painted under a fixed bar with nothing scrollable is still found.
const SOURCE = `(view, bar) => {
  if (!view || !bar || !(bar.height > 0) || !Number.isFinite(bar.top)) return [];
  const canScroll = node => {
    for (let n = node.parentElement; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (/(auto|scroll)/.test(s.overflowY) && n.scrollHeight - n.clientHeight > 2) return true;
    }
    const d = document.documentElement, ds = getComputedStyle(d);
    return d.scrollHeight - innerHeight > 2 && !/(hidden|clip)/.test(ds.overflowY);
  };
  const visible = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
  return [...view.querySelectorAll("button,input,select,a")].filter(el => {
    if (!visible(el)) return false;
    const r = el.getBoundingClientRect();
    // the control is inside the bar's own box: either straddling its top edge or painted entirely beneath it
    const overlapsBar = r.top < bar.top + bar.height - 1 && r.bottom > bar.top + 1;
    return overlapsBar && !canScroll(el);
  }).map(el => (el.textContent || "").replace(/\\s+/g, " ").trim().slice(0, 30));
}`;
module.exports = { SOURCE };
