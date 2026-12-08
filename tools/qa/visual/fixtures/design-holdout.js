"use strict";

// Held-out synthetic variants. Labels are authored from the injected CSS or markup,
// independently of the audit output. Existing visual/fixtures/labels.json is training.
const examples = [
  ["County budget summary", "#fff", "#111", "#ccc"],
  ["District application status", "#18212b", "#fff", "#38434f"],
  ["Administrative hearing record", "#fcf1da", "#241708", "#dcb987"],
  ["Updated utility rate schedule", "#333", "#fff", "#555"],
  ["Public archive document index", "#eee", "#111", "#b4b4b4"],
  ["Statewide appointment checklist", "#182622", "#fff", "#3c5148"],
  ["Briefing on local water quality", "#f8fbff", "#152235", "#a5bbd0"],
  ["Infrastructure maintenance plan", "#351f28", "#fff", "#694451"],
];

const families = ["contrast.text", "clip.text", "heading.duplicate", "section.empty", "clip.page-overflow"];

function fixture(family, i, defective) {
  const [title, paper, ink, poorInk] = examples[i];
  const x = 28 + i * 4, y = 54 + i * 7;
  const frame = "position:absolute;left:" + x + "px;top:" + y + "px";
  const w = 620 + i * 13, h = 300 + i * 9;
  const text = "<p id='subject' style='margin:0;" + frame + "'>" + title + "</p>";
  let body, region = { x, y, w: 400, h: 100 };
  switch (family) {
    case "contrast.text":
      body = text.replace("margin:0;", "margin:0;color:" + (defective ? poorInk : ink) + ";");
      break;
    case "clip.text":
      body = text.replace("margin:0;", "margin:0;white-space:nowrap;overflow:hidden;width:" + (defective ? 62 + i * 3 : 425) + "px;");
      break;
    case "heading.duplicate":
      body = "<section style='" + frame + "'><h2>" + title + "</h2><h3>" + (defective ? title : "Jurisdiction and effective date") +
        "</h3><p>Published with the supporting record.</p></section>";
      break;
    case "section.empty":
      body = "<section style='" + frame + "'><h2>" + title + "</h2>" +
        (defective ? "" : "<p>There are no public records for this period.</p>") + "</section>";
      break;
    case "clip.page-overflow":
      body = "<div style='" + frame + ";width:" + (w - x + (defective ? 90 + i * 4 : -12)) + "px'>" + title + "</div>";
      region = { x: 0, y: 0, w, h: 40 };
      break;
    default: throw Error("Unknown held-out family");
  }
  return { viewport: { width: w, height: h }, region, markup: "<!doctype html><meta charset=utf-8><style>" +
    "body{font:16px/1.3 Arial;color:" + ink + ";background:" + paper + "}h2,h3,p{margin:0 0 4px}</style>" + body };
}

module.exports = { families, fixture, sampleCount: examples.length };
