// Sichtbare Versionsnummer (unten im ⚙️-Menü und auf dem Startbildschirm)
export const APP_VERSION = '6.6';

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

// Lebensmittelladen: jede Sache kostet 1 Münze
// cat: Regal im Laden (fresh = Obst & Gemüse, cool = Kühlregal, bake = Brot & Süßes)
export const GROCERY = [
  { id: 'eggs', icon: '🥚', cat: 'cool' }, { id: 'milk', icon: '🥛', cat: 'cool' }, { id: 'butter', icon: '🧈', cat: 'cool' },
  { id: 'apple', icon: '🍎', cat: 'fresh' }, { id: 'banana', icon: '🍌', cat: 'fresh' }, { id: 'strawberry', icon: '🍓', cat: 'fresh' },
  { id: 'bread', icon: '🍞', cat: 'bake' }, { id: 'cheese', icon: '🧀', cat: 'cool' }, { id: 'carrot', icon: '🥕', cat: 'fresh' },
  { id: 'chocolate', icon: '🍫', cat: 'bake' }, { id: 'potato', icon: '🥔', cat: 'fresh' }, { id: 'lemon', icon: '🍋', cat: 'fresh' },
  { id: 'croissant', icon: '🥐', cat: 'bake' }, { id: 'honey', icon: '🍯', cat: 'bake' },
];
export const GROCERY_CATS = ['fresh', 'cool', 'bake'];

// Modeladen MartasDesign: Sachen für die Figuren
export const WEAR = [
  { id: 'catears', icon: '😺', price: 3 }, { id: 'necklace', icon: '📿', price: 3 }, { id: 'bracelet', icon: '💜', price: 2 },
  { id: 'dress', icon: '👗', price: 5 }, { id: 'hat', icon: '👒', price: 4 }, { id: 'glasses', icon: '🕶️', price: 2 },
  { id: 'crown', icon: '👑', price: 6 }, { id: 'beanie', icon: '🧢', price: 2 }, { id: 'hairband', icon: '🎀', price: 2 },
];
// Kopfbedeckung schon bei der Figurenwahl (kostenlos, danach auch im Modeladen an- und ausziehen)
export const HEADS = [null, 'beanie', 'hat', 'hairband', 'catears'];

// Katzenladen
export const CATSHOP = [
  { id: 'treats', icon: '🐟', price: 1 },   // 3 Leckerlis
  { id: 'collar', icon: '🎀', price: 3 },   // Halsband für eine Katze
  { id: 'bed', icon: '🧺', price: 4 },      // zweites Körbchen im Café
  { id: 'cave', icon: '⛺', price: 5 },     // Kuschelhöhle
  { id: 'tree', icon: '🌲', price: 6 },     // großer Kratzbaum
];
export const COLLAR_COLORS = ['#e8463c', '#ff8fb8', '#3c8ce8', '#ffd23f', '#45b860', '#9a5ce0'];

// Die 25 Katzen. Biscat und Eva haben feste Felle (echte Familienkatzen),
// die anderen bekommen beim Start zufällige Felle.
export const CAT_NAMES = [
  'Biscat', 'Eva', 'Mimi', 'Luna', 'Felix', 'Minka', 'Momo', 'Krümel', 'Flocke',
  'Karamell', 'Nala', 'Tiger', 'Schnurri', 'Pünktchen', 'Mogli', 'Lilli', 'Keks',
  'Fussel', 'Kiki', 'Bärli', 'Zimt', 'Wolke', 'Pauli', 'Socke', 'Honig',
];

// Steckbriefe: Alter, Lieblingsspielzeug, Lieblingsfutter, Eigenart (Texte in i18n: pf.*)
// Biscat und Eva sind echte Familienkatzen. Eva: Angaben der Familie (5.12.). Biscat: Vorlieben unbekannt (Lukas 6.12.),
// darum nette erfundene Angaben ohne Alter: kuschelt gern, spielt am liebsten mit Kartons.
export const CAT_INFO = {
  Biscat: [null, 'box', 'chicken', 'cuddle'], Eva: [7, 'rod', 'fish', 'evaplay'],
  Mimi: [2, 'wool', 'tuna', 'curious'], Luna: [6, 'feather', 'salmon', 'sun'], Felix: [8, 'ball', 'chicken', 'jump'],
  Minka: [3, 'box', 'fish', 'cuddle'], Momo: [5, 'tunnel', 'treats', 'sleepy'], 'Krümel': [2, 'paper', 'treats', 'play'],
  Flocke: [7, 'feather', 'salmon', 'shy'], Karamell: [4, 'ball', 'tuna', 'purr'], Nala: [3, 'mouse', 'chicken', 'climb'],
  Tiger: [9, 'rod', 'fish', 'jump'], Schnurri: [11, 'wool', 'treats', 'purr'], 'Pünktchen': [2, 'ball', 'salmon', 'curious'],
  Mogli: [6, 'tunnel', 'chicken', 'climb'], Lilli: [4, 'feather', 'tuna', 'window'], Keks: [3, 'paper', 'treats', 'play'],
  Fussel: [7, 'box', 'fish', 'sleepy'], Kiki: [2, 'mouse', 'tuna', 'jump'], 'Bärli': [10, 'box', 'chicken', 'cuddle'],
  Zimt: [5, 'rod', 'salmon', 'sun'], Wolke: [8, 'wool', 'fish', 'shy'], Pauli: [3, 'ball', 'treats', 'curious'],
  Socke: [6, 'tunnel', 'tuna', 'window'], Honig: [9, 'paper', 'salmon', 'sun'],
};

// Feste Felle
// Hunde (Tier-Schalter im Rädchen: Katzen, Hunde oder gemischt). Biscat und Eva sind immer da.
export const DOG_NAMES = ['Bello', 'Waldi', 'Lumpi', 'Paula', 'Fiete', 'Kalle', 'Frieda', 'Bruno', 'Sammy', 'Wuschel', 'Toffee', 'Pepper'];
export const DOG_COATS = {
  Bello: { base: '#c98b4a', ear: '#8a5a3a' }, Waldi: { base: '#7a4a2a', ear: '#4a2a1a', long: true }, Lumpi: { base: '#ffffff', ear: '#3b3b42', spots: '#3b3b42' },
  Paula: { base: '#e8c890', ear: '#c98b4a' }, Fiete: { base: '#3b3b42', ear: '#2b2b30', chest: '#ffffff' }, Kalle: { base: '#b8b8c0', ear: '#8a8a92' },
  Frieda: { base: '#f4e6d0', ear: '#d9b88a', fluffy: true }, Bruno: { base: '#5a3a2a', ear: '#3a2418', chest: '#c98b4a' }, Sammy: { base: '#ffd9a0', ear: '#e8b060' },
  Wuschel: { base: '#ffffff', ear: '#f0e6d8', fluffy: true }, Toffee: { base: '#b07a4a', ear: '#ffffff', chest: '#ffffff' }, Pepper: { base: '#2b2b30', ear: '#2b2b30', spots: '#ffffff' },
};
export const isDog = (n) => DOG_NAMES.includes(n);
// Welche Tiere kommen ins Café? p.pets: 'cats' (Standard) | 'dogs' | 'mixed'
// Namen zur Auswahl für die Katzenkinder
export const KITTEN_NAMES = ['Mausi', 'Flöckchen', 'Tiger', 'Bohne', 'Knopf', 'Kekschen', 'Wolli', 'Sternchen', 'Pünktli', 'Muffin', 'Krümelchen', 'Schnuppi', 'Löckchen', 'Zwirbel', 'Kiwi'];
export function petPool(p) { const m = p?.pets || 'cats'; return m === 'dogs' ? DOG_NAMES : m === 'mixed' ? CAT_NAMES.concat(DOG_NAMES) : CAT_NAMES; }
export const petSeed = (n) => isDog(n) ? 0.5 : (CAT_NAMES.indexOf(n) + 1) / 26;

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

// Felle der anderen 23 Katzen, passend zum Namen (immer gleich, damit
// man sie im Stickeralbum wiedererkennt).
export const NAMED_COATS = {
  Mimi: { base: '#fbf8f3', stripe: '#e88c3a', pattern: 'spots', spot2: '#2a2729', eyes: '#7fbf4d' },   // Glückskatze
  Luna: { base: '#2a2729', stripe: '#2a2729', pattern: 'plain', eyes: '#d8b23a' },                     // schwarz
  Felix: { base: '#2a2729', stripe: '#2a2729', pattern: 'tuxedo', eyes: '#7fbf4d' },                   // schwarz-weiß
  Minka: { base: '#9c8f80', stripe: '#4f4740', pattern: 'tabby', eyes: '#7fbf4d', whiteChest: true },  // braun getigert
  Momo: { base: '#8e9aa6', stripe: '#8e9aa6', pattern: 'plain', eyes: '#e0a030' },                     // blaugrau
  Krümel: { base: '#b08a62', stripe: '#6e5034', pattern: 'tabby', eyes: '#7fbf4d', whitePaws: true },  // keksbraun
  Flocke: { base: '#fbf8f3', stripe: '#fbf8f3', pattern: 'plain', eyes: '#6fa8dc' },                   // weiß
  Karamell: { base: '#d9a066', stripe: '#b97a3e', pattern: 'tabby', eyes: '#7fbf4d', whiteChest: true },
  Nala: { base: '#e8c08a', stripe: '#d19a58', pattern: 'plain', eyes: '#e0a030' },                     // sandfarben
  Tiger: { base: '#f0a04b', stripe: '#b85f18', pattern: 'tabby', eyes: '#7fbf4d' },                    // rot getigert
  Schnurri: { base: '#c8c8cc', stripe: '#77777f', pattern: 'tabby', eyes: '#d8b23a', whiteChest: true, whitePaws: true },
  Pünktchen: { base: '#fbf8f3', stripe: '#7a7a7a', pattern: 'spots', eyes: '#6fa8dc' },                // grau gefleckt
  Mogli: { base: '#4a3a30', stripe: '#2b211b', pattern: 'tabby', eyes: '#e0a030' },                    // dunkelbraun
  Lilli: { base: '#f3e3c3', stripe: '#d9b98a', pattern: 'tabby', eyes: '#6fa8dc', whiteChest: true },  // creme
  Keks: { base: '#c99a6a', stripe: '#c99a6a', pattern: 'plain', eyes: '#7fbf4d', whitePaws: true },
  Fussel: { base: '#e6e0d6', stripe: '#b5aa98', pattern: 'spots', eyes: '#e0a030' },
  Kiki: { base: '#fbf8f3', stripe: '#2a2729', pattern: 'spots', eyes: '#7fbf4d' },                     // weiß mit schwarzen Flecken
  Bärli: { base: '#7a5a42', stripe: '#7a5a42', pattern: 'plain', eyes: '#d8b23a', whiteChest: true },  // bärenbraun
  Zimt: { base: '#c46a2f', stripe: '#8e4318', pattern: 'tabby', eyes: '#d8b23a' },                     // zimtrot
  Wolke: { base: '#b9c0c8', stripe: '#b9c0c8', pattern: 'plain', eyes: '#6fa8dc', whiteChest: true },  // hellgrau
  Pauli: { base: '#f0a04b', stripe: '#c46a1f', pattern: 'tabby', eyes: '#6fa8dc', whiteChest: true, whitePaws: true },
  Socke: { base: '#2a2729', stripe: '#2a2729', pattern: 'plain', eyes: '#d8b23a', whitePaws: true },   // schwarz mit weißen Pfoten
  Honig: { base: '#f2c46a', stripe: '#d9a040', pattern: 'tabby', eyes: '#e0a030' },                    // honiggelb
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
