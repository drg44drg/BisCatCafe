// Bauplätze an der Straße: Wo etwas Neues entsteht (Marktplatz, Caspars-Eis, Park, Hundeschule ...),
// steht zuerst eine offene Baustelle zum Mithelfen. Jede fertige Runde baut ein sichtbares Stück,
// und das bleibt. Ist alles fertig, steht dort der neue Ort.
import * as THREE from './vendor/three.module.min.js';
import { rbox, cyl, sphere, at, signTexture, pick } from './toy.js';
import { t } from './i18n.js';

// max = so viele fertige Runden, bis der Ort fertig ist
export const LOTS = {
  marketplace: { x: -80, max: 6, icon: '🧺', key: 'street.marketplace', color: '#dfe9d6' },
  icecream: { x: -60, max: 5, icon: '🍦', key: 'street.icecream', color: '#fde2ec' },
  park: { x: 40, max: 12, icon: '🌳', key: 'street.park', color: '#cfeec0' },
  dogschool: { x: 50, max: 6, icon: '🐕', key: 'street.dogschool', color: '#ffe7c2' },
  vet: { x: 60, max: 5, icon: '🩺', key: 'street.vet', color: '#d6eee6' },
  bakery: { x: 70, max: 5, icon: '🥨', key: 'street.bakery', color: '#f6e3c4' },
  patisserie: { x: 80, max: 5, icon: '🧁', key: 'street.patisserie', color: '#f3e4f0' },
  salon: { x: 90, max: 5, icon: '💇', key: 'street.salon', color: '#fde2ef' },
  museum: { x: 100, max: 6, icon: '🏛️', key: 'street.museum', color: '#eee6d6' },
  pool: { x: 110, max: 6, icon: '🏊', key: 'street.pool', color: '#d6f0fb' },
  football: { x: 120, max: 6, icon: '⚽', key: 'street.football', color: '#dff3d6' },
};

export function lotCount(p, id) { return id === 'park' ? (p?.site || 0) : (p?.builds?.[id] || 0); }
export function lotDone(p, id) { return lotCount(p, id) >= LOTS[id].max; }
// Welcher Ort ist gerade zu sehen: der fertige Ort oder seine Baustelle?
export function lotScene(p, id) { return lotDone(p, id) ? id : (id === 'park' ? 'site' : 'lot_' + id); }
// Hundeschule kommt erst, wenn der Park fertig ist (dort ist danach wieder eine Baustelle)
export function lotOpen(p, id) { return id !== 'dogschool' || lotDone(p, 'park'); }

export function lotWork(p, id) {
  if (id === 'park') return (p.siteWork = p.siteWork || {});
  p.lotWork = p.lotWork || {};
  return (p.lotWork[id] = p.lotWork[id] || {});
}

export function addLotWork(p, id, type) {
  const w = lotWork(p, id);
  w[type] = (w[type] || 0) + 1;
  if (id === 'park') p.site = (p.site || 0) + 1;
  else { p.builds = p.builds || {}; p.builds[id] = (p.builds[id] || 0) + 1; }
}

const STRIPES = ['#e8463c', '#3c8ce8', '#45b860', '#ffc93c', '#e85aa8', '#ff8f3c'];

// kleiner Marktstand (für die Vorschau und die Straße)
export function miniStall(color, icons = []) {
  const g = new THREE.Group();
  g.add(at(rbox(1.3, 0.6, 0.6, '#c98b4a', 0.05), 0, 0.3, 0));
  for (const dx of [-0.6, 0.6]) g.add(at(cyl(0.04, 0.04, 1.4, '#8a5a3a', 6), dx, 0.7, -0.25));
  for (let i = 0; i < 4; i++) g.add(at(rbox(0.36, 0.08, 0.9, i % 2 ? '#ffffff' : color, 0.02), -0.54 + i * 0.36, 1.45, 0.0));
  icons.forEach((c, i) => g.add(at(sphere(0.12, c, 8, 6), -0.4 + i * 0.4, 0.68, 0.05)));
  return g;
}

// kleines Eiscafé-Häuschen in Schritten
function iceSteps(g) {
  return [
    () => g.add(at(rbox(3.0, 0.2, 2.2, '#e6ddd0', 0.04), 0, 0.1, -0.6)),
    () => { g.add(at(rbox(3.0, 1.6, 0.15, '#fde2ec', 0.04), 0, 1.0, -1.6)); for (const dx of [-1.45, 1.45]) g.add(at(rbox(0.15, 1.6, 2.0, '#fde2ec', 0.04), dx, 1.0, -0.6)); },
    () => { g.add(at(rbox(2.2, 0.9, 0.5, '#ffffff', 0.05), 0, 0.65, 0.2)); for (let i = 0; i < 4; i++) g.add(at(sphere(0.16, ['#ffb3c6', '#fff3c4', '#8a5a3a', '#9fe0b0'][i], 8, 6), -0.6 + i * 0.4, 1.15, 0.2)); },
    () => { g.add(at(rbox(3.3, 0.25, 2.5, '#9fd3f0', 0.05), 0, 1.9, -0.6)); for (let i = 0; i < 8; i++) g.add(at(rbox(0.41, 0.08, 0.8, i % 2 ? '#ffffff' : '#ff8fb8', 0.02), -1.45 + i * 0.41, 1.75, 0.75)); },
    () => {
      g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 12), new THREE.MeshStandardMaterial({ color: '#e0b070' })), 0, 2.55, -0.6));
      g.children[g.children.length - 1].rotation.x = Math.PI;
      g.add(at(sphere(0.38, '#ffb3c6', 14, 10), 0, 3.1, -0.6));
      g.add(at(sphere(0.32, '#fff3c4', 14, 10), 0, 3.55, -0.6));
    },
  ];
}

function marketSteps(g) {
  const put = (x, z, c, icons) => { const s = miniStall(c, icons); at(s, x, 0, z); g.add(s); };
  return [
    () => put(-1.3, -1.2, STRIPES[0], ['#ffffff', '#e8463c']),
    () => put(0.2, -1.2, STRIPES[1], ['#9aa0a6', '#c0d8f0']),
    () => put(1.6, -1.2, STRIPES[2], ['#e8463c', '#ff8f3c', '#45b860']),
    () => put(-1.3, 0.8, STRIPES[3], ['#ffd23f', '#fff3c4']),
    () => put(0.2, 0.8, STRIPES[4], ['#ff5d8f', '#ffd23f', '#9a7ec8']),
    () => { g.add(at(cyl(0.07, 0.07, 3.2, '#ffffff', 8), 1.6, 1.6, 0.8)); for (let i = 0; i < 6; i++) g.add(at(rbox(0.1, 0.25, 0.1, i % 2 ? '#3c8ce8' : '#ffffff', 0.02), 1.6, 0.5 + i * 0.45, 0.85)); g.add(at(sphere(0.3, '#45b860', 10, 8), 1.6, 3.3, 0.8)); },
  ];
}

// kleines Haus in fünf Schritten (Katzenarzt, Bäckerei, Patisserie): Boden, Wände, Fenster, Dach, Schild
function houseSteps(g, wall, roofCol, icon) {
  return [
    () => g.add(at(rbox(3.4, 0.2, 2.6, '#e6ddd0', 0.04), 0, 0.1, -0.8)),
    () => { g.add(at(rbox(3.2, 1.8, 0.15, wall, 0.04), 0, 1.1, -2.0)); for (const dx of [-1.55, 1.55]) g.add(at(rbox(0.15, 1.8, 2.4, wall, 0.04), dx, 1.1, -0.8)); },
    () => { g.add(at(rbox(3.2, 1.8, 0.15, wall, 0.04), 0, 1.1, 0.4)); for (const dx of [-0.9, 0.9]) g.add(at(rbox(0.8, 0.8, 0.06, '#9fd3f0', 0.03), dx, 1.3, 0.5)); g.add(at(rbox(0.6, 1.2, 0.06, '#8a5a3a', 0.03), 0, 0.8, 0.5)); },
    () => { const r = new THREE.Mesh(new THREE.ConeGeometry(2.5, 1.2, 4), new THREE.MeshStandardMaterial({ color: roofCol })); r.rotation.y = Math.PI / 4; r.scale.z = 0.75; at(r, 0, 2.6, -0.8); g.add(r); },
    () => { const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshBasicMaterial({ map: signTexture(icon, { bg: '#ffffff', fg: '#333', w: 128, h: 128 }) })); at(sg, 0, 2.25, 0.5); g.add(sg); },
  ];
}

function dogSteps(g) {
  const hurdle = (x, z) => { for (const dx of [-0.4, 0.4]) g.add(at(cyl(0.04, 0.04, 0.6, '#ffffff', 6), x + dx, 0.3, z)); g.add(at(rbox(0.8, 0.06, 0.06, '#e8463c', 0.02), x, 0.45, z)); };
  return [
    () => g.add(at(rbox(3.6, 0.08, 3.6, '#8fcf7a', 0.03), 0, 0.04, -0.2)),
    () => { for (let i = 0; i < 5; i++) g.add(at(rbox(0.1, 0.6, 0.1, '#c98b4a', 0.02), -1.8 + i * 0.9, 0.3, -2.0)); g.add(at(rbox(3.6, 0.08, 0.05, '#c98b4a', 0.02), 0, 0.5, -2.0)); },
    () => { hurdle(-1.0, -0.8); hurdle(0.2, -0.8); },
    () => { const tun = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.4, 14, 1, true), new THREE.MeshStandardMaterial({ color: '#3c8ce8', side: THREE.DoubleSide })); tun.rotation.z = Math.PI / 2; at(tun, 0.6, 0.35, 0.6); g.add(tun); },
    () => { for (let i = 0; i < 4; i++) g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.4, 10), new THREE.MeshStandardMaterial({ color: '#ff8f3c' })), -1.4 + i * 0.5, 0.2, 1.2)); },
    () => { g.add(at(rbox(1.2, 0.8, 1.0, '#ffd9a0', 0.06), 1.2, 0.4, -1.2)); const roof = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.5, 4), new THREE.MeshStandardMaterial({ color: '#e8463c' })); roof.rotation.y = Math.PI / 4; at(roof, 1.2, 1.05, -1.2); g.add(roof); },
  ];
}

// Was auf dem Bauplatz schon steht: Schild mit Punkten und die fertigen Teile (ca. 4 x 5 groß)
export function buildLotPreview(id, n) {
  const g = new THREE.Group();
  const L = LOTS[id];
  n = Math.min(L.max, n || 0);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.65), new THREE.MeshStandardMaterial({ map: signTexture(t('lot.sign.' + id), { bg: '#ffffff', fg: '#2f6b8f', icon: L.icon }), transparent: true }));
  at(board, 0, 1.75, -2.3); g.add(board);
  for (const dx of [-1.2, 1.2]) g.add(at(cyl(0.05, 0.05, 1.6, '#8a5a3a', 6), dx, 0.8, -2.35));
  for (let i = 0; i < L.max; i++) g.add(at(sphere(0.09, i < n ? '#45b860' : '#d8d2c4', 8, 6), -(L.max - 1) * 0.14 + i * 0.28, 1.3, -2.28));
  const steps = id === 'marketplace' ? marketSteps(g) : id === 'icecream' ? iceSteps(g) : id === 'dogschool' ? dogSteps(g)
    : id === 'vet' ? houseSteps(g, '#d6eee6', '#3cb4a0', '🩺') : id === 'bakery' ? houseSteps(g, '#f6e3c4', '#b8503c', '🥨') : id === 'salon' ? houseSteps(g, '#fde2ef', '#e85aa8', '💇') : id === 'museum' ? houseSteps(g, '#eee6d6', '#8a7a5a', '🏛️') : id === 'pool' ? houseSteps(g, '#d6f0fb', '#2f8fd8', '🏊') : id === 'football' ? houseSteps(g, '#dff3d6', '#2f8f4a', '⚽') : houseSteps(g, '#f3e4f0', '#9a7ec8', '🧁');
  for (let i = 0; i < n; i++) steps[i]?.();
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export { STRIPES };
