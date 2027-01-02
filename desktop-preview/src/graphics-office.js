/* December desktop graphics sprint: presentation only. Native handlers, state,
   portrait selection, settings and saves remain owned by the original renderers. */
(function () {
  "use strict";
  const active = () => document.documentElement.dataset.graphicsSprint === "1";

  if (typeof window.dkIdentity === "function" && !window.dkIdentity.graphicsOffice) {
    const identity = window.dkIdentity;
    const enhancedIdentity = function () {
      const html = identity.apply(this, arguments);
      if (!active()) return html;
      const office = typeof G !== "undefined" && G ? (typeof officeSceneOff === "function" ? officeSceneOff(G.off) : G.off) : 0;
      const art = office === 2 ? "president" : office === 1 ? "governor" : office < 0 ? "citizen" : "legislative";
      return html.replace(/<header class="dk-id([^"]*)">/, '<header class="dk-id$1" data-office-art="' + art + '">');
    };
    enhancedIdentity.graphicsOffice = true;
    window.dkIdentity = enhancedIdentity;
  }

  if (typeof window.dkA === "function" && !window.dkA.graphicsOffice) {
    const desk = window.dkA;
    const enhancedDesk = function () {
      const html = desk.apply(this, arguments);
      if (!active()) return html;
      try {
        const template = document.createElement("template");
        template.innerHTML = html;
        const read = template.content.querySelector(".dk-read");
        const kicker = read && read.querySelector(":scope > .dk-kick");
        const label = read && read.querySelector(":scope > .it > .row > .pf > span > small.tag");
        if (!kicker || !label) return html;
        const normalize = value => value.trim().replace(/\s+/g, " ").toLowerCase();
        const category = kicker.textContent.replace(/\s*·\s*\d+\s+of\s+\d+\s*$/i, "");
        // Keep the category and position in the decision header. Remove only
        // its exact repeated native item label; other tags remain untouched.
        if (!normalize(category) || normalize(category) !== normalize(label.textContent)) return html;
        label.remove();
        return template.innerHTML;
      } catch (error) {
        console.warn("Office category presentation fell back to the original desk.", error);
        return html;
      }
    };
    enhancedDesk.graphicsOffice = true;
    window.dkA = enhancedDesk;
  }

  if (typeof window.vX === "function" && !window.vX.graphicsOffice) {
    const executive = window.vX;
    const enhancedExecutive = function () {
      const html = executive.apply(this, arguments);
      if (!active()) return html;
      try {
        const template = document.createElement("template");
        template.innerHTML = html;
        const root = template.content.querySelector(".xg-a");
        if (!root) return html;
        const main = root.querySelector(".xg-main");
        const side = root.querySelector(".xg-side");
        const cabinet = main && main.querySelector('[aria-labelledby="xga-c"]');
        if (!main || !side || !cabinet) return html;
        root.classList.add("graphics-exec");
        cabinet.classList.add("graphics-cabinet");
        // Only the passive legislator context moves into the side rail. The
        // officeholder's live decision queue retains its first position.
        const role = Array.from(main.children).find(el => el.classList.contains("xg-sec") && !el.hasAttribute("aria-labelledby"));
        if (role) {
          role.classList.add("graphics-exec-role");
          side.prepend(role);
        }
        const record = main.querySelector(":scope > .cir-exec-record");
        const wrap = root.querySelector(".xg-wrap");
        if (record && wrap) wrap.before(record);
        return template.innerHTML;
      } catch (error) {
        console.warn("Office graphics presentation fell back to the original Executive view.", error);
        return html;
      }
    };
    enhancedExecutive.graphicsOffice = true;
    window.vX = enhancedExecutive;
  }
})();
