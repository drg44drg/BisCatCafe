// Alle Texte des Spiels. "|" trennt Silben (werden farbig angezeigt),
// beim Vorlesen werden die Striche entfernt.
// Neue Sprachen (en, pl) einfach als weiteren Block ergänzen;
// fehlende Texte fallen auf Deutsch zurück.

const TEXT = {
  de: {
    speechLang: 'de-DE',
    // Speisekarte
    'item.cocoa': 'Ka|kao',
    'item.juice': 'Saft',
    'item.water': 'Was|ser',
    'item.tea': 'Tee',
    'item.milk': 'Milch',
    'item.cake': 'Ku|chen',
    'item.muffin': 'Muf|fin',
    'item.cookie': 'Keks',
    'item.pretzel': 'Bre|zel',
    'item.sandwich': 'But|ter|brot',
    'item.soup': 'Sup|pe',
    'item.noodles': 'Nu|deln',
    'item.crepes': 'Pa|pa Lu|lus Pfann|ku|chen',
    'item.pancakes': 'Ma|ma Ste|pha|nies Pan|cakes',
    'item.dumplings': 'Knö|del mit So|ße',
    // Figuren
    'fig.girl': 'Mäd|chen',
    'fig.boy': 'Jun|ge',
    'fig.woman': 'Frau',
    'fig.man': 'Mann',
    'fig.grandma': 'O|ma',
    'fig.grandpa': 'O|pa',
    'fig.momkid': 'Ma|ma mit Kind',
    'fig.dadkid': 'Pa|pa mit Kind',
    'fig.girls': 'Freun|din|nen',
    'fig.boys': 'Freun|de',
    // Menüs
    'menu.who': 'Wer spielt?',
    'menu.new': 'Neu',
    'menu.choose': 'Wähle dei|ne Fi|gur',
    'menu.colors': 'Far|ben',
    'menu.skin': 'Haut',
    'menu.hair': 'Haa|re',
    'menu.shirt': 'Pul|li',
    'menu.pants': 'Ho|se',
    'menu.name': 'Na|me',
    'menu.level': 'Stu|fe',
    'menu.easy': 'Leicht',
    'menu.big': 'Für Gro|ße',
    'menu.play': 'Los geht\'s!',
    'menu.person1': 'Fi|gur 1',
    'menu.person2': 'Fi|gur 2',
    'menu.delete': 'Lö|schen?',
    'menu.yes': 'Ja',
    'menu.no': 'Nein',
    'menu.sound': 'Ton',
    'menu.home': 'Start',
    // Straße
    'street.cafe': 'Bis|Cat Ca|fé',
    'street.grocery': 'Le|bens|mit|tel',
    'street.catshop': 'Kat|zen|la|den',
    'street.soon': 'Bald ge|öff|net!',
    'street.look': 'Links schau|en, rechts schau|en!',
    'street.green': 'Grün! Jetzt ge|hen.',
    // Café
    'cafe.iwant': 'Ich möch|te',
    'cafe.please': 'bit|te',
    'cafe.and': 'und',
    'cafe.thanks': 'Dan|ke! Le|cker!',
    'cafe.kitchen': 'Kü|che',
    'cafe.tray': 'Ta|blett',
    'cafe.order': 'Be|stel|lung',
    'cafe.bring': 'Zum Gast brin|gen',
    'cafe.count': 'Zäh|le die Mün|zen!',
    'cafe.howmany': 'Wie vie|le Mün|zen?',
    'cafe.coins': 'Mün|zen',
    'cafe.hello': 'Hal|lo!',
    'cafe.bye': 'Tschüss!',
    'cafe.exit': 'Raus',
    'cafe.wait': 'Gleich kommt ein Gast.',
    'cafe.coin1': 'Ei|ne Mün|ze',
    'pay.plus': 'plus',
    'pay.is': 'ist',
    // Einkaufen
    'shop.empty': 'Der Vor|rat ist leer. Wir ge|hen ein|kau|fen!',
    'shop.goto': 'Geh in den Le|bens|mit|tel|la|den.',
    'shop.need': 'Wir brau|chen',
    'shop.hello': 'Hal|lo! Schön, dass du da bist.',
    'shop.checkout': 'Zur Kas|se',
    'shop.howmuch': 'Wie vie|le Sa|chen sind es?',
    'shop.costs': 'Das macht',
    'shop.gift': 'Den Rest schen|ke ich dir!',
    'shop.thanks': 'Dan|ke! Bis bald!',
    'gro.eggs': 'Ei|er', 'gro.milk': 'Milch', 'gro.butter': 'But|ter', 'gro.apple': 'Äp|fel',
    'gro.banana': 'Ba|na|nen', 'gro.strawberry': 'Erd|bee|ren', 'gro.bread': 'Brot', 'gro.cheese': 'Kä|se',
    'gro.carrot': 'Möh|ren', 'gro.chocolate': 'Scho|ko|la|de', 'gro.potato': 'Kar|tof|feln', 'gro.lemon': 'Zi|tro|nen',
    // Katzenladen
    'cs.hello': 'Will|kom|men im Kat|zen|la|den!',
    'cs.treats': 'Le|cker|lis',
    'cs.collar': 'Hals|band',
    'cs.bed': 'Körb|chen',
    'cs.cave': 'Kat|zen|höh|le',
    'cs.tree': 'Kratz|baum',
    'cs.have': 'Das hast du schon.',
    'cs.more': 'Dir feh|len noch',
    'cs.treatsDone': 'Drei Le|cker|lis für dei|ne Kat|zen!',
    'cs.cafeDone': 'Das steht jetzt im Ca|fé!',
    'cs.who': 'Wel|che Kat|ze be|kommt es?',
    'cs.collarDone': 'Das Hals|band ist für',
    'cat.treat': 'Le|cker|li',
    // Leseecke
    'cafe.read': 'Le|se|ecke',
    'read.all': 'Al|le',
    'read.cats': 'Kat|zen',
    'read.animals': 'Tie|re',
    'read.fables': 'Fa|beln',
    'read.poems': 'Lie|der',
    'read.xmas': 'Win|ter',
    'read.listen': 'Vor|le|sen',
    'read.done': 'Ge|le|sen!',
    'read.next': 'Neu|es Buch',
    // Stickeralbum
    'album.title': 'Sti|cker|al|bum',
    'album.hint': 'Mach ei|ne Kat|ze ü|ber|glück|lich, dann klebt ihr Bild hier. Tip|pe 🤍, dann kommt sie ins Ca|fé.',
    'album.new': 'Neu|er Sti|cker!',
    'album.open': 'Al|bum',
    // Katzen
    'cat.food': 'Fut|ter',
    'cat.water': 'Was|ser',
    'cat.ball': 'Ball',
    'cat.rod': 'Maus|an|gel',
    'cat.cuddle': 'Ku|scheln',
    'cat.happy1': 'zu|frie|den',
    'cat.happy2': 'fröh|lich',
    'cat.happy3': 'ü|ber|glück|lich',
    'cat.wants': 'möch|te',
    // Zahlen
    'num.1': 'eins', 'num.2': 'zwei', 'num.3': 'drei', 'num.4': 'vier', 'num.5': 'fünf',
    'num.6': 'sechs', 'num.7': 'sie|ben', 'num.8': 'acht', 'num.9': 'neun', 'num.10': 'zehn',
  },
};

let lang = 'de';

export function setLang(l) { if (TEXT[l]) lang = l; }
export function getLang() { return lang; }
export function speechLang() { return t('speechLang'); }

// Text mit Silbenstrichen
export function raw(key) {
  return (TEXT[lang] && TEXT[lang][key]) ?? TEXT.de[key] ?? key;
}
// Text ohne Silbenstriche (zum Vorlesen)
export function t(key) { return raw(key).replace(/\|/g, ''); }
export function plain(s) { return s.replace(/\|/g, ''); }

// HTML mit farbigen Silben. Ganze Wörter sind antippbar und werden vorgelesen.
export function syllableHTML(s) {
  let n = 0;
  return s.split(' ').map(word => {
    const parts = word.split('|').map(p => `<span class="syl s${(n++) % 2}">${esc(p)}</span>`).join('');
    return parts;
  }).join(' ');
}

// Ein Element mit farbigen Silben, das beim Antippen vorgelesen wird.
export function wordEl(keyOrText, { isKey = true, cls = '' } = {}) {
  const s = isKey ? raw(keyOrText) : keyOrText;
  const el = document.createElement('span');
  el.className = 'word ' + cls;
  el.innerHTML = syllableHTML(s);
  el.dataset.say = plain(s);
  return el;
}

function esc(s) {
  return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
