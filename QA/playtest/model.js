// ---------------------------------------------------------------------------
// REPUBLIC — internal playtest model.
//
// One file holds every question, every fixed choice and every capture the two
// pages show. The pages build themselves from it, and the export checker and
// the tests read the same file, so a question cannot exist on one side only.
//
// Rules this file makes easy to keep:
//   - The six areas are the six the owner asked for, and nothing else.
//   - Every session fact is a fixed choice. Nothing is read from the browser:
//     no user agent, no screen size, no language, no time zone.
//   - A statement the tester did not reach is "not seen", never a low score.
//   - A capture is a name on a path. A path that is missing fails the test.
// ---------------------------------------------------------------------------
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.REPUBLIC_PLAYTEST = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // The six areas, in the owner's order. Three statements each: short, and
  // each one names a thing a tester can point at on the screen.
  const SECTIONS = [
    {
      id: "graphics",
      name: "Graphics",
      lead: "How the game looks. Look at the picture, not at the code.",
      statements: [
        { id: "G1", text: "The art fits its screen. It is not stretched, cut or blurry." },
        { id: "G2", text: "I can read the text that sits over the art." },
        { id: "G3", text: "The screens look like one game, not many." }
      ]
    },
    {
      id: "immersion",
      name: "Immersion",
      lead: "Does the world feel like a real political career?",
      statements: [
        { id: "I1", text: "The political world feels alive around me." },
        { id: "I2", text: "People and papers react to what I did." },
        { id: "I3", text: "The writing sounds like the place it describes." }
      ]
    },
    {
      id: "depth",
      name: "Gameplay depth",
      lead: "Do your choices decide the result?",
      statements: [
        { id: "D1", text: "My choices change the result." },
        { id: "D2", text: "Each option is a real decision, not the same choice in new words." },
        { id: "D3", text: "I understand why something happened." }
      ]
    },
    {
      id: "navigation",
      name: "Navigation",
      lead: "Can you find your way without help?",
      statements: [
        { id: "N1", text: "I reach the screen I want in two clicks." },
        { id: "N2", text: "I know where I am and what to do next." },
        { id: "N3", text: "I can recover from a mistake." }
      ]
    },
    {
      id: "enjoyment",
      name: "Enjoyment",
      lead: "Do you want to keep playing?",
      statements: [
        { id: "E1", text: "I want to play one more quarter." },
        { id: "E2", text: "The game respects my time." },
        { id: "E3", text: "I would tell a friend about this." }
      ]
    },
    {
      id: "replayability",
      name: "Replayability",
      lead: "Would a second career be different?",
      statements: [
        { id: "R1", text: "A second career would play differently." },
        { id: "R2", text: "There are paths I did not take and want to try." },
        { id: "R3", text: "A different style of play is rewarded." }
      ]
    }
  ];

  // 1 to 5, in words a tester can use without a rubric.
  const SCALE = [
    { v: 1, t: "No" },
    { v: 2, t: "Mostly no" },
    { v: 3, t: "Mixed" },
    { v: 4, t: "Mostly yes" },
    { v: 5, t: "Yes" }
  ];
  // A statement the tester has not reached. It is not a zero and not a three.
  const NOT_SEEN = { v: 0, t: "Not seen" };

  // Fixed choices only. The tester picks; the page detects nothing.
  const SESSION = [
    { id: "screen", label: "Screen", options: ["1080p", "1440p", "wider", "other"] },
    { id: "zoom", label: "Zoom", options: ["100%", "125%", "150%", "other"] },
    { id: "minutes", label: "Minutes played", options: ["15", "30", "60", "90 or more"] },
    { id: "progress", label: "How far did you get", options: ["setup", "first office", "first election", "second term", "later"] },
    { id: "input", label: "Input", options: ["keyboard", "keyboard and mouse", "other"] }
  ];

  const SEVERITY = [
    { id: "blocks", t: "It stops me from playing" },
    { id: "annoys", t: "It annoys me, but I go on" },
    { id: "small", t: "It is small" }
  ];

  // What the review sheet can say about one picture. No fourth option: a
  // painting is kept, held for a later look, or needs a new picture. It is not
  // approved by a robot.
  const VERDICTS = [
    { id: "keep", t: "Keep it" },
    { id: "hold", t: "Hold for now" },
    { id: "new", t: "Needs a new picture" }
  ];

  // The paired captures the owner reviews. Every number below is copied from
  // QA/screenshots/art-desktop-polish/metrics-before.json and metrics-after.json
  // at the revision that produced these images; the page measures nothing.
  const DIR = "../screenshots/art-desktop-polish";
  const CAPTURES = [
    {
      screen: "executive",
      name: "Executive",
      scene: "governor-office",
      asset: "assets/scenes/governor-office.webp",
      focus: "the room banner",
      before: DIR + "/before/executive.png",
      after: DIR + "/after/executive.png",
      beforeFull: DIR + "/before/executive-full.png",
      afterFull: DIR + "/after/executive-full.png",
      after2x: DIR + "/after@2x/executive.png",
      numbers: { beforeScale: 1.424, afterScale: 1.0, beforeShown: 0.248, afterShown: 0.353, contrast: 15.11, sharpness: 2.465 }
    },
    {
      screen: "office",
      name: "Office",
      scene: "legislative-office",
      asset: "assets/scenes/legislative-office.webp",
      focus: "the office header",
      before: DIR + "/before/office.png",
      after: DIR + "/after/office.png",
      beforeFull: DIR + "/before/office-full.png",
      afterFull: DIR + "/after/office-full.png",
      after2x: DIR + "/after@2x/office.png",
      numbers: { beforeScale: 1.424, afterScale: 1.0, beforeShown: 0.381, afterShown: 0.561, contrast: 14.86, sharpness: 5.825 }
    },
    {
      screen: "people",
      name: "People",
      scene: "portrait",
      asset: "assets/portraits/cast214c.webp",
      focus: "the colleague portrait",
      before: DIR + "/before/people.png",
      after: DIR + "/after/people.png",
      beforeFull: DIR + "/before/people-full.png",
      afterFull: DIR + "/after/people-full.png",
      after2x: DIR + "/after@2x/people.png",
      numbers: { beforeScale: 0.15, afterScale: 0.15, beforeShown: 0.967, afterShown: 1.0, contrast: 15.25, sharpness: 4.726 }
    },
    {
      screen: "elections",
      name: "Elections",
      scene: "portrait",
      asset: "assets/portraits/cast295b.webp",
      focus: "the candidate portrait",
      before: DIR + "/before/elections.png",
      after: DIR + "/after/elections.png",
      beforeFull: DIR + "/before/elections-full.png",
      afterFull: DIR + "/after/elections-full.png",
      after2x: DIR + "/after@2x/elections.png",
      numbers: { beforeScale: 0.158, afterScale: 0.158, beforeShown: 0.992, afterShown: 0.992, contrast: 10.53, sharpness: 2.75 }
    },
    {
      screen: "press",
      name: "Press",
      scene: "portrait",
      asset: "assets/portraits/cast295b.webp",
      focus: "the press lead portrait",
      before: DIR + "/before/press.png",
      after: DIR + "/after/press.png",
      beforeFull: DIR + "/before/press-full.png",
      afterFull: DIR + "/after/press-full.png",
      after2x: DIR + "/after@2x/press.png",
      numbers: { beforeScale: 0.163, afterScale: 0.163, beforeShown: 0.962, afterShown: 1.0, contrast: 12.55, sharpness: 3.996 }
    },
    {
      screen: "legislature",
      name: "Chamber",
      scene: "legislative-chamber",
      asset: "assets/scenes/legislative-chamber.webp",
      focus: "the floor plan",
      before: DIR + "/before/legislature.png",
      after: DIR + "/after/legislature.png",
      after2x: DIR + "/after@2x/legislature.png",
      numbers: null
    },
    {
      screen: "courts",
      name: "Courts",
      scene: "courts",
      asset: null,
      focus: "the bench band",
      before: DIR + "/before/courts.png",
      after: DIR + "/after/courts.png",
      after2x: DIR + "/after@2x/courts.png",
      numbers: null
    }
  ];

  // The export shape. Nothing outside these keys is accepted, so a private
  // field cannot travel by accident: it would fail the check, not pass it.
  const FEEDBACK_SCHEMA = {
    schema: "republic.playtest.feedback/1",
    top: ["schema", "at", "consent", "session", "areas", "biggest", "notes"],
    areas: SECTIONS.map(function (s) { return s.id; }),
    session: SESSION.map(function (s) { return s.id; }),
    bigKeys: ["area", "severity", "note"],
    noteMax: 500
  };

  const ART_SCHEMA = {
    schema: "republic.playtest.art-review/1",
    top: ["schema", "at", "consent", "verdicts"],
    rowKeys: ["screen", "scene", "asset", "verdict", "note"],
    noteMax: 300
  };

  // A string that looks like private data. The checker refuses to pass it and
  // names the field, so the tester can remove it before the file leaves.
  const PRIVATE = [
    { id: "email", re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/ },
    { id: "home-path", re: /(C:|D:)\\[^\s]*\\Users\\|[A-Za-z]:\\Users\\|\/Users\/[^/\s]+\/|\/home\/[^/\s]+\// },
    { id: "long-number", re: /(?:\+?\d[\s.-]?){10,}/ },
    { id: "url-query", re: /https?:\/\/[^\s]*\?[^\s]*=/ }
  ];

  return {
    SECTIONS: SECTIONS,
    SCALE: SCALE,
    NOT_SEEN: NOT_SEEN,
    SESSION: SESSION,
    SEVERITY: SEVERITY,
    VERDICTS: VERDICTS,
    CAPTURES: CAPTURES,
    FEEDBACK_SCHEMA: FEEDBACK_SCHEMA,
    ART_SCHEMA: ART_SCHEMA,
    PRIVATE: PRIVATE
  };
});
