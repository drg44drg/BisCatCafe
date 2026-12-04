// Spieldaten: Speisekarte, Katzen, Figuren, Farben.
// Alle Texte stehen in i18n.js, hier nur Schlüssel.

// Speisekarte. kind: 'drink' kostet 1 Münze, 'food' 2 Münzen (große Stufe).
// icon: Emoji, oder 'svg:knoedel' für ein eigenes Bild.
export const MENU = [
  { id: 'cocoa', icon: '☕', kind: 'drink' },
  { id: 'juice', icon: '🧃', kind: 'drink' },
  { id: 'water', icon: '💧', kind: 'drink' },
  { id: 'tea', icon: '🍵', kind: 'drink' },
  { id: 'milk', icon: '🥛', kind: 'drink' },
  { id: 'cake', icon: '🍰', kind: 'food' },
  { id: 'muffin', icon: '🧁', kind: 'food' },
  { id: 'cookie', icon: '🍪', kind: 'food' },
  { id: 'pretzel', icon: '🥨', kind: 'food' },
  { id: 'sandwich', icon: '🥪', kind: 'food' },
  { id: 'soup', icon: '🍲', kind: 'food' },
  { id: 'noodles', icon: '🍝', kind: 'food' },
  { id: 'crepes', icon: '🫓', kind: 'food' },
  { id: 'pancakes', icon: '🥞', kind: 'food' },
  { id: 'dumplings', icon: 'svg:knoedel', kind: 'food' },
];

export const PRICE = { drink: 1, food: 2 };

// Die 25 Katzen. Biscat und Eva haben feste Felle (echte Familienkatzen),
// die anderen bekommen beim Start zufällige Felle.
export const CAT_NAMES = [
  'Biscat', 'Eva', 'Mimi', 'Luna', 'Felix', 'Minka', 'Momo', 'Krümel', 'Flocke',
  'Karamell', 'Nala', 'Tiger', 'Schnurri', 'Pünktchen', 'Mogli', 'Lilli', 'Keks',
  'Fussel', 'Kiki', 'Bärli', 'Zimt', 'Wolke', 'Pauli', 'Socke', 'Honig',
];

// Feste Felle
export const FIXED_COATS = {
  Biscat: {
    base: '#c9c1b4', stripe: '#6f6a66', white: '#f7f4ef', pattern: 'tabby',
    eyes: '#6fa8dc', nose: '#e9a3a8', whiteChest: true, whitePaws: true, whiteMuzzle: false,
    stripedLegs: true, stripedTail: true, headStripes: true,
  },
  Eva: {
    base: '#1f1d22', stripe: '#1f1d22', white: '#f7f5f2', pattern: 'tuxedo',
    eyes: '#d8b23a', nose: '#e9a3a8', whiteChest: true, whitePaws: true, whiteMuzzle: true,
    noseSpot: true,
  },
};

// Zufällige Fellvarianten für die anderen Katzen
export const RANDOM_COATS = [
  { base: '#f0a04b', stripe: '#c46a1f', pattern: 'tabby' },         // rot getigert
  { base: '#f3e3c3', stripe: '#d9b98a', pattern: 'tabby' },         // creme
  { base: '#8e9aa6', stripe: '#8e9aa6', pattern: 'plain' },         // blaugrau
  { base: '#2a2729', stripe: '#2a2729', pattern: 'plain' },         // schwarz
  { base: '#fbf8f3', stripe: '#fbf8f3', pattern: 'plain' },         // weiß
  { base: '#fbf8f3', stripe: '#e88c3a', pattern: 'spots', spot2: '#2a2729' }, // glückskatze
  { base: '#9c8f80', stripe: '#4f4740', pattern: 'tabby' },         // braun getigert
  { base: '#fbf8f3', stripe: '#7a7a7a', pattern: 'spots' },         // grau gefleckt
  { base: '#d9a066', stripe: '#d9a066', pattern: 'plain' },         // karamell
  { base: '#2a2729', stripe: '#2a2729', pattern: 'tuxedo' },        // schwarz-weiß
];
export const EYE_COLORS = ['#7fbf4d', '#d8b23a', '#6fa8dc', '#e0a030'];

// Figuren. members: Liste der Personen; die erste ist die Spielfigur,
// weitere laufen mit.
export const FIGURES = [
  { id: 'girl', members: [{ age: 'child', look: 'girl' }] },
  { id: 'boy', members: [{ age: 'child', look: 'boy' }] },
  { id: 'woman', members: [{ age: 'adult', look: 'woman' }] },
  { id: 'man', members: [{ age: 'adult', look: 'man' }] },
  { id: 'grandma', members: [{ age: 'adult', look: 'grandma' }] },
  { id: 'grandpa', members: [{ age: 'adult', look: 'grandpa' }] },
  { id: 'momkid', members: [{ age: 'adult', look: 'woman' }, { age: 'child', look: 'girl' }] },
  { id: 'dadkid', members: [{ age: 'adult', look: 'man' }, { age: 'child', look: 'boy' }] },
  { id: 'girls', members: [{ age: 'child', look: 'girl' }, { age: 'child', look: 'girl2' }] },
  { id: 'boys', members: [{ age: 'child', look: 'boy' }, { age: 'child', look: 'boy2' }] },
];

export const PALETTE = {
  skin: ['#ffdcc2', '#f5c29b', '#d9a074', '#a86f48', '#7a4b2c'],
  hair: ['#4a2f1d', '#2b2220', '#e8c060', '#c8642a', '#9a6b3f', '#d8d4cf', '#e86aa8'],
  shirt: ['#e8463c', '#3c8ce8', '#f5c531', '#45b860', '#9a5ce0', '#ff8fb8', '#ff9a2e', '#2ec4c4'],
  pants: ['#2f5aa8', '#e8463c', '#45b860', '#f5c531', '#6b4a3a', '#9a5ce0', '#3a3a48'],
};

// Standardfarben je Aussehen (Index in PALETTE)
export const DEFAULT_COLORS = {
  girl: { skin: 0, hair: 3, shirt: 5, pants: 3 },
  girl2: { skin: 2, hair: 1, shirt: 3, pants: 5 },
  boy: { skin: 1, hair: 0, shirt: 1, pants: 1 },
  boy2: { skin: 3, hair: 1, shirt: 6, pants: 2 },
  woman: { skin: 1, hair: 4, shirt: 2, pants: 0 },
  man: { skin: 0, hair: 0, shirt: 3, pants: 6 },
  grandma: { skin: 0, hair: 5, shirt: 4, pants: 5 },
  grandpa: { skin: 1, hair: 5, shirt: 7, pants: 4 },
};
