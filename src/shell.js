/* Interface shell choice (Chamber 08). Kept out of menu.js on purpose: the Settings row is added by wrapping setH(),
   so the shared settings module and its pinned evidence stay untouched. ST.shell: 0 current, 1 Ledger, 2 Dispatch. */
(function () {
  if (typeof setH !== "function" || typeof setRow !== "function") return;
  const base = setH;
  setH = function () {
    const html = base.apply(this, arguments), at = html.indexOf("Executive desk (preview)"), marker = at < 0 ? -1 : html.lastIndexOf('<div class="setr">', at);
    const row = setRow("Interface shell (preview)", "Choose the navigation and status layout. Current restores the standard shell.",
      `<select id="shell-sel" aria-label="Interface shell" onchange="stSet('shell',Number(this.value))">${SHELLS.map((s, i) => `<option value="${i}" ${(+ST.shell || 0) === i ? "selected" : ""}>${s}</option>`).join("")}</select>`);
    return marker < 0 ? html : html.slice(0, marker) + row + html.slice(marker);
  };
})();
