// Ziffern und Buchstaben zum Nachfahren (Druckschrift).
// Strichfolge und Schreibrichtung folgen den Richtformen für Bayern
// (ISB, Ergänzende Informationen zum LehrplanPLUS "Druckschrift und Ziffern").
// Die Formen selbst sind hier mit eigenen Koordinaten nachgezeichnet; die Vorlage liegt nicht im Repo.
// Koordinaten: x und y von 0 bis 1, y nach unten. Winkel in Grad, im Bild gemessen:
// größer werdend = im Uhrzeigersinn, kleiner werdend = gegen den Uhrzeigersinn.

const T = 0.15, M = 0.465, B = 0.78, X = 0.42, D = 0.95;   // Oberlänge, Mitte (groß), Grundlinie, x-Höhe, Unterlänge

const seg = (...pts) => pts;
const arc = (cx, cy, rx, ry, a0, a1, n = 40) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180;
  return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
});
const join = (...parts) => parts.flat();
const dot = (x, y) => [[x, y]];
const dots = (y, x1 = 0.4, x2 = 0.6) => [dot(x1, y), dot(x2, y)];

// ---------- Ziffern ----------
const DIG = {
  1: [seg([0.36, 0.3], [0.58, T]), seg([0.58, T], [0.58, B])],
  2: [join(arc(0.5, 0.3, 0.2, 0.15, -170, 30), seg([0.28, B], [0.72, B]))],
  3: [join(arc(0.5, 0.3, 0.19, 0.15, -160, 90), arc(0.5, 0.62, 0.21, 0.16, -90, 150))],
  4: [seg([0.56, T], [0.27, 0.6], [0.74, 0.6]), seg([0.62, 0.3], [0.62, B])],
  5: [seg([0.36, T], [0.35, 0.47]), arc(0.5, 0.6, 0.2, 0.18, -140, 150), seg([0.36, T], [0.72, T])],
  6: [join(arc(0.56, 0.6, 0.27, 0.42, -70, -180), arc(0.5, 0.62, 0.21, 0.16, 180, -170))],
  7: [seg([0.28, T], [0.72, T]), seg([0.72, T], [0.4, B]), seg([0.38, 0.48], [0.66, 0.48])],
  8: [join(arc(0.5, 0.3, 0.16, 0.15, -20, -270), arc(0.5, 0.62, 0.19, 0.16, -90, 270, 60), arc(0.5, 0.3, 0.16, 0.15, 90, -20))],
  9: [arc(0.48, 0.33, 0.19, 0.17, -20, -380, 50), seg([0.67, 0.3], [0.6, B])],
  0: [arc(0.5, M, 0.21, 0.31, -90, -450, 60)],
};

// ---------- Großbuchstaben ----------
const O_ = () => arc(0.5, M, 0.25, 0.31, -90, -450, 60);
const P_ = () => join(seg([0.3, T], [0.5, T]), arc(0.5, (T + 0.5) / 2, 0.2, (0.5 - T) / 2, -90, 90), seg([0.5, 0.5], [0.3, 0.5]));
const A_ = () => [seg([0.26, B], [0.5, T]), seg([0.5, T], [0.74, B]), seg([0.35, 0.56], [0.65, 0.56])];
const U_ = () => [join(seg([0.28, T], [0.28, 0.55]), arc(0.5, 0.55, 0.22, 0.23, 180, 0), seg([0.72, 0.55], [0.72, T]))];
const UP = {
  A: A_(),
  B: [seg([0.3, T], [0.3, B]), join(seg([0.3, T], [0.52, T]), arc(0.52, (T + M) / 2, 0.17, (M - T) / 2, -90, 90), seg([0.52, M], [0.3, M], [0.55, M]), arc(0.55, (M + B) / 2, 0.19, (B - M) / 2, -90, 90), seg([0.55, B], [0.3, B]))],
  C: [arc(0.52, M, 0.23, 0.31, -40, -320, 50)],
  D: [seg([0.3, T], [0.3, B]), join(seg([0.3, T], [0.45, T]), arc(0.45, M, 0.27, (B - T) / 2, -90, 90), seg([0.45, B], [0.3, B]))],
  E: [seg([0.3, T], [0.3, B]), seg([0.3, T], [0.7, T]), seg([0.3, M], [0.62, M]), seg([0.3, B], [0.7, B])],
  F: [seg([0.3, T], [0.3, B]), seg([0.3, T], [0.7, T]), seg([0.3, M], [0.62, M])],
  G: [arc(0.52, M, 0.23, 0.31, -40, -360, 50), seg([0.52, M], [0.75, M])],
  H: [seg([0.28, T], [0.28, B]), seg([0.72, T], [0.72, B]), seg([0.28, M], [0.72, M])],
  I: [seg([0.5, T], [0.5, B])],
  J: [join(seg([0.62, T], [0.62, 0.62]), arc(0.47, 0.62, 0.15, 0.16, 0, 180))],
  K: [seg([0.3, T], [0.3, B]), seg([0.32, 0.5], [0.72, T]), seg([0.32, 0.5], [0.74, B])],
  L: [seg([0.3, T], [0.3, B]), seg([0.3, B], [0.7, B])],
  M: [seg([0.25, T], [0.25, B], [0.25, T]), seg([0.25, T], [0.5, 0.6]), seg([0.5, 0.6], [0.75, T]), seg([0.75, T], [0.75, B])],
  N: [seg([0.28, T], [0.28, B], [0.28, T]), seg([0.28, T], [0.72, B]), seg([0.72, B], [0.72, T])],
  O: [O_()],
  P: [seg([0.3, T], [0.3, B]), P_()],
  Q: [O_(), seg([0.55, 0.62], [0.76, 0.84])],
  R: [seg([0.3, T], [0.3, B]), P_(), seg([0.45, 0.5], [0.72, B])],
  S: [join(arc(0.5, (T + M) / 2, 0.2, (M - T) / 2, -20, -270), arc(0.5, (M + B) / 2, 0.22, (B - M) / 2, -90, 160))],
  T: [seg([0.5, T], [0.5, B]), seg([0.25, T], [0.75, T])],
  U: U_(),
  V: [seg([0.26, T], [0.5, B]), seg([0.5, B], [0.74, T])],
  W: [seg([0.18, T], [0.33, B]), seg([0.33, B], [0.5, T]), seg([0.5, T], [0.67, B]), seg([0.67, B], [0.82, T])],
  X: [seg([0.27, T], [0.73, B]), seg([0.73, T], [0.27, B])],
  Y: [seg([0.26, T], [0.5, 0.5]), seg([0.5, 0.5], [0.74, T]), seg([0.5, 0.5], [0.5, B])],
  Z: [seg([0.27, T], [0.73, T]), seg([0.73, T], [0.27, B]), seg([0.27, B], [0.73, B])],
};
UP['Ä'] = [...A_(), ...dots(0.06)];
UP['Ö'] = [O_(), ...dots(0.06)];
UP['Ü'] = [...U_(), ...dots(0.06)];

// ---------- Kleinbuchstaben ----------
const oval = (cx = 0.47) => arc(cx, 0.6, 0.16, 0.18, -30, -390, 50);
const bowl = () => arc(0.5, 0.6, 0.17, 0.18, -160, 160, 50);
const a_ = () => [oval(), seg([0.63, X], [0.63, B])];
const o_ = () => arc(0.5, 0.6, 0.17, 0.18, -90, -450, 50);
const u_ = () => [join(seg([0.33, X], [0.33, 0.62]), arc(0.5, 0.62, 0.17, 0.16, 180, 0), seg([0.67, 0.62], [0.67, X])), seg([0.67, X], [0.67, B])];
const LOW = {
  a: a_(),
  b: [seg([0.33, T], [0.33, B]), bowl()],
  c: [arc(0.52, 0.6, 0.16, 0.18, -40, -320)],
  d: [oval(), seg([0.63, T], [0.63, B])],
  e: [seg([0.34, 0.6], [0.66, 0.6]), arc(0.5, 0.6, 0.16, 0.18, 0, -320)],
  f: [join(arc(0.53, 0.25, 0.09, 0.09, -30, -180), seg([0.44, 0.25], [0.44, B])), seg([0.32, X], [0.6, X])],
  g: [oval(), join(seg([0.63, X], [0.63, 0.85]), arc(0.48, 0.85, 0.15, 0.1, 0, 160))],
  h: [seg([0.33, T], [0.33, B]), join(arc(0.5, 0.58, 0.17, 0.15, -170, 0), seg([0.67, 0.58], [0.67, B]))],
  i: [seg([0.5, X], [0.5, B]), dot(0.5, 0.28)],
  j: [join(seg([0.55, X], [0.55, 0.86]), arc(0.45, 0.86, 0.1, 0.09, 0, 160)), dot(0.55, 0.28)],
  k: [seg([0.33, T], [0.33, B]), seg([0.35, 0.62], [0.66, X]), seg([0.35, 0.62], [0.68, B])],
  l: [join(seg([0.45, T], [0.45, 0.7]), arc(0.53, 0.7, 0.08, 0.08, 180, 90), seg([0.53, B], [0.6, B]))],
  m: [seg([0.25, X], [0.25, B]), join(arc(0.37, 0.53, 0.12, 0.1, -170, 0), seg([0.49, 0.53], [0.49, B])), join(arc(0.61, 0.53, 0.12, 0.1, -170, 0), seg([0.73, 0.53], [0.73, B]))],
  n: [seg([0.33, X], [0.33, B]), join(arc(0.5, 0.53, 0.17, 0.11, -170, 0), seg([0.67, 0.53], [0.67, B]))],
  o: [o_()],
  p: [seg([0.33, X], [0.33, D]), bowl()],
  q: [oval(), seg([0.63, X], [0.63, D])],
  r: [seg([0.38, X], [0.38, B]), arc(0.53, 0.52, 0.15, 0.1, -170, -30)],
  s: [join(arc(0.5, 0.51, 0.14, 0.09, -20, -270), arc(0.5, 0.69, 0.15, 0.09, -90, 160))],
  t: [join(seg([0.46, 0.2], [0.46, 0.7]), arc(0.54, 0.7, 0.08, 0.08, 180, 90), seg([0.54, B], [0.6, B])), seg([0.34, X], [0.62, X])],
  u: u_(),
  v: [seg([0.3, X], [0.5, B]), seg([0.5, B], [0.7, X])],
  w: [seg([0.2, X], [0.35, B]), seg([0.35, B], [0.5, X]), seg([0.5, X], [0.65, B]), seg([0.65, B], [0.8, X])],
  x: [seg([0.32, X], [0.68, B]), seg([0.68, X], [0.32, B])],
  y: [seg([0.3, X], [0.5, B]), seg([0.7, X], [0.38, D])],
  z: [seg([0.32, X], [0.68, X]), seg([0.68, X], [0.32, B]), seg([0.32, B], [0.68, B])],
  'ß': [join(seg([0.33, D], [0.33, 0.3]), arc(0.47, 0.3, 0.14, 0.15, 180, 430), seg([0.518, 0.44], [0.44, 0.47]), arc(0.5, 0.62, 0.17, 0.16, -110, 120))],
};
LOW['ä'] = [...a_(), ...dots(0.3, 0.42, 0.58)];
LOW['ö'] = [o_(), ...dots(0.3, 0.42, 0.58)];
LOW['ü'] = [...u_(), ...dots(0.3, 0.42, 0.58)];

// Reihenfolge wie im bayerischen Schulmaterial der 1. Klasse (Häuser 1 bis 6); Laut-Verbindungen kommen später
export const HOUSES = [
  ['L', 'O', 'A', 'M', 'I', 'S', 'T'],
  ['E', 'N', 'D', 'U', 'P', 'K'],
  ['B', 'F', 'R', 'H', 'W'],
  ['G', 'Z'],
  ['Ä', 'Ö', 'Ü', 'V', 'J'],
  ['ß', 'X', 'Y', 'C', 'Q'],
];

export const DIGIT_SHAPES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map(d => ({ id: 'd' + d, text: d, strokes: DIG[d] }));

export const LETTER_SHAPES = HOUSES.flatMap((house, hi) => house.flatMap(ch => {
  const lo = ch === 'ß' ? null : ch.toLowerCase();
  const out = [];
  if (UP[ch]) out.push({ id: 'U' + ch, text: ch, big: true, house: hi + 1, strokes: UP[ch] });
  if (ch === 'ß') out.push({ id: 'Lß', text: 'ß', house: hi + 1, strokes: LOW['ß'] });
  if (lo && LOW[lo]) out.push({ id: 'L' + lo, text: lo, house: hi + 1, strokes: LOW[lo] });
  return out;
}));
