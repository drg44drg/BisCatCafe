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
    'menu.name2': 'Na|me 2',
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
    'menu.home': 'Start', 'menu.update': 'Nach Up|date su|chen',
    // Straße
    'street.cafe': 'Bis|Cat Ca|fé',
    'street.grocery': 'Le|bens|mit|tel',
    'street.catshop': 'Kat|zen|la|den',
    'street.fashion': 'Mar|tas|De|sign',
    'street.playground': 'Spiel|platz', 'pg.hello': 'Hur|ra, der Spiel|platz!',
    'pg.slide': 'Rut|sche', 'pg.swing': 'Schau|kel', 'pg.seesaw': 'Wip|pe', 'pg.throw': 'Bäl|le wer|fen',
    'pg.go.slide': 'Rut|schen!', 'pg.go.swing': 'An|schub|sen!', 'pg.go.seesaw': 'Wip|pen!',
    'pg.wii': 'Wiii!', 'pg.great': 'Toll ge|macht!', 'pg.star': 'Du be|kommst ei|nen Stern!', 'pg.try': 'Pro|bier den an|de|ren Ei|mer!',
    'pg.throw1': 'Wirf {n} Ball in den {c} Ei|mer!', 'pg.throwN': 'Wirf {n} Bäl|le in den {c} Ei|mer!',
    'col.red': 'ro|ten', 'col.blue': 'blau|en', 'col.yellow': 'gel|ben',
    'wear.catears': 'Kat|zen|oh|ren', 'wear.necklace': 'Ket|te', 'wear.bracelet': 'Arm|band', 'wear.dress': 'Kleid',
    'wear.hat': 'Hut', 'wear.glasses': 'Son|nen|bril|le', 'wear.crown': 'Kro|ne',
    'fd.hello': 'Will|kom|men bei Mar|tas|De|sign!', 'fd.who': 'Wer soll es tra|gen?', 'fd.on': 'An|zie|hen', 'fd.off': 'Aus|zie|hen',
    'fd.done': 'Das steht dir toll!',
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
    'cafe.orderTpl': 'Ich möch|te {list}, bit|te!',
    'shop.itemTpl': '{times} {item}',
    'times.1': 'ein|mal', 'times.2': 'zwei|mal', 'times.3': 'drei|mal',
    'menu.lang': 'Spra|che',
    'cat.is': 'ist',
    'pay.plus': 'plus',
    'pay.is': 'ist',
    // Einkaufen
    'shop.empty': 'Der Vor|rat ist leer. Wir ge|hen ein|kau|fen!', 'shop.please': 'Bit|te ein|kau|fen ge|hen!',
    'shop.goto': 'Geh in den Le|bens|mit|tel|la|den.',
    'shop.need': 'Wir brau|chen',
    'shop.hello': 'Hal|lo! Schön, dass du da bist.',
    'shop.checkout': 'Zur Kas|se',
    'shop.howmuch': 'Wie vie|le Sa|chen sind es?',
    'shop.costs': 'Das macht',
    'shop.gift': 'Den Rest schen|ke ich dir!',
    'shop.thanks': 'Dan|ke! Bis bald!',
    'shop.basket': 'Bring den Korb in die Kü|che vom Ca|fé.',
    'shop.unpacked': 'Su|per! Der Vor|rat ist wie|der voll.',
    'gro.eggs': 'Ei|er', 'gro.milk': 'Milch', 'gro.butter': 'But|ter', 'gro.apple': 'Äp|fel',
    'gro.banana': 'Ba|na|nen', 'gro.strawberry': 'Erd|bee|ren', 'gro.bread': 'Brot', 'gro.cheese': 'Kä|se',
    'gro.carrot': 'Möh|ren', 'gro.chocolate': 'Scho|ko|la|de', 'gro.potato': 'Kar|tof|feln', 'gro.lemon': 'Zi|tro|nen',
    'gro.croissant': 'Crois|sant', 'gro.honey': 'Ho|nig',
    'mk.cart': 'Ein|kaufs|wa|gen', 'mk.drag': 'Zieh die Sa|chen in den Wa|gen.', 'mk.fresh': 'Obst und Ge|mü|se', 'mk.cool': 'Kühl|re|gal', 'mk.bake': 'Brot und Sü|ßes', 'mk.till': 'Kas|se',
    'mk.allgot': 'Al|les da! Jetzt zur Kas|se.', 'mk.notyet': 'Hol erst al|les vom Zet|tel.',
    'mk.notlist': 'Das steht nicht auf dem Zet|tel.', 'mk.enough': 'Da|von ha|ben wir ge|nug.',
    'mk.pick': 'Tip|pe so vie|le Mün|zen an, wie du brauchst.', 'mk.coinsok': 'Das reicht schon!',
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
    'cs.buy': 'Kau|fen', 'cs.done': 'Fer|tig',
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
    'pf.title': 'Steck|brief', 'pf.hello': 'Hal|lo, ich bin {name}!', 'pf.age': 'Ich bin {n} Jah|re alt.',
    'pf.toy': 'Am liebs|ten spie|le ich mit {toy}.', 'pf.food': 'Ich fres|se gern {food}.',
    'album.locked': 'Die|se Kat|ze hast du noch nicht ge|sam|melt.',
    'toy.ball': 'dem Ball', 'toy.mouse': 'der Spiel|zeug|maus', 'toy.rod': 'der Maus|an|gel', 'toy.box': 'Kar|tons',
    'toy.wool': 'dem Woll|knäu|el', 'toy.feather': 'Fe|dern', 'toy.tunnel': 'dem Tun|nel', 'toy.paper': 'Pa|pier|ku|geln',
    'food.fish': 'Fisch', 'food.tuna': 'Thun|fisch', 'food.chicken': 'Hühn|chen', 'food.salmon': 'Lachs', 'food.treats': 'Le|cker|lis',
    'trait.sun': 'Ich schla|fe gern in der Son|ne.', 'trait.climb': 'Ich klet|te|re gern ganz hoch.', 'trait.cuddle': 'Ich ku|schle sehr gern.',
    'trait.curious': 'Ich bin sehr neu|gie|rig.', 'trait.shy': 'Am An|fang bin ich ein biss|chen schüch|tern.', 'trait.purr': 'Ich schnur|re ganz laut.',
    'trait.window': 'Ich schau|e gern aus dem Fens|ter.', 'trait.jump': 'Ich sprin|ge sehr hoch.', 'trait.sleepy': 'Ich schla|fe sehr viel.',
    'trait.play': 'Ich spie|le den gan|zen Tag.',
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
    'cat.happy0': 'neu|gie|rig',
    'cat.happy1': 'zu|frie|den',
    'cat.happy2': 'fröh|lich',
    'cat.happy3': 'ü|ber|glück|lich',
    'cat.wants': 'möch|te',
    // Zahlen
    'num.1': 'eins', 'num.2': 'zwei', 'num.3': 'drei', 'num.4': 'vier', 'num.5': 'fünf',
    'num.6': 'sechs', 'num.7': 'sie|ben', 'num.8': 'acht', 'num.9': 'neun', 'num.10': 'zehn',
  },
  en: {
    speechLang: 'en-GB',
    'item.cocoa': 'Co|coa', 'item.juice': 'Juice', 'item.water': 'Wa|ter', 'item.tea': 'Tea', 'item.milk': 'Milk',
    'item.cake': 'Cake', 'item.muffin': 'Muf|fin', 'item.cookie': 'Cook|ie', 'item.pretzel': 'Pret|zel',
    'item.sandwich': 'Sand|wich', 'item.soup': 'Soup', 'item.noodles': 'Noo|dles',
    'item.crepes': 'Pa|pa Lu|lu’s Crêpes', 'item.pancakes': 'Ma|ma Ste|pha|nie’s Pan|cakes', 'item.dumplings': 'Dump|lings with Gra|vy',
    'fig.girl': 'Girl', 'fig.boy': 'Boy', 'fig.woman': 'Wo|man', 'fig.man': 'Man', 'fig.grandma': 'Gran|ny', 'fig.grandpa': 'Grand|pa',
    'fig.momkid': 'Mum and Child', 'fig.dadkid': 'Dad and Child', 'fig.girls': 'Girl|friends', 'fig.boys': 'Bud|dies',
    'menu.who': 'Who is play|ing?', 'menu.new': 'New', 'menu.choose': 'Choose your fig|ure', 'menu.colors': 'Col|ours',
    'menu.skin': 'Skin', 'menu.hair': 'Hair', 'menu.shirt': 'Top', 'menu.pants': 'Trou|sers', 'menu.name': 'Name', 'menu.name2': 'Name 2',
    'menu.level': 'Lev|el', 'menu.easy': 'Ea|sy', 'menu.big': 'For big kids', 'menu.play': 'Let’s go!',
    'menu.person1': 'Fig|ure 1', 'menu.person2': 'Fig|ure 2', 'menu.delete': 'De|lete?', 'menu.yes': 'Yes', 'menu.no': 'No',
    'menu.sound': 'Sound', 'menu.home': 'Start', 'menu.update': 'Check for up|dates', 'menu.lang': 'Lan|guage',
    'street.cafe': 'Bis|Cat Ca|fé', 'street.grocery': 'Gro|cer', 'street.catshop': 'Cat Shop', 'street.fashion': 'Mar|tas|De|sign',
    'street.playground': 'Play|ground', 'pg.hello': 'Hoo|ray, the play|ground!', 'pg.slide': 'Slide', 'pg.swing': 'Swing', 'pg.seesaw': 'See|saw', 'pg.throw': 'Throw balls',
    'pg.go.slide': 'Slide!', 'pg.go.swing': 'Push!', 'pg.go.seesaw': 'Up and down!', 'pg.wii': 'Wheee!', 'pg.great': 'Well done!', 'pg.star': 'You get a star!', 'pg.try': 'Try the oth|er buck|et!',
    'pg.throw1': 'Throw {n} ball in|to the {c} buck|et!', 'pg.throwN': 'Throw {n} balls in|to the {c} buck|et!', 'col.red': 'red', 'col.blue': 'blue', 'col.yellow': 'yel|low',
    'wear.catears': 'Cat ears', 'wear.necklace': 'Neck|lace', 'wear.bracelet': 'Brace|let', 'wear.dress': 'Dress', 'wear.hat': 'Hat',
    'wear.glasses': 'Sun|glass|es', 'wear.crown': 'Crown', 'fd.hello': 'Wel|come to Mar|tas|De|sign!', 'fd.who': 'Who will wear it?',
    'fd.on': 'Put on', 'fd.off': 'Take off', 'fd.done': 'That looks great on you!', 'street.soon': 'O|pen soon!',
    'street.look': 'Look left, look right!', 'street.green': 'Green! Now we go.',
    'cafe.orderTpl': 'I would like {list}, please!', 'cafe.and': 'and', 'cafe.thanks': 'Thank you! Yum|my!',
    'cafe.kitchen': 'Kitch|en', 'cafe.tray': 'Tray', 'cafe.order': 'Or|der', 'cafe.bring': 'Bring it',
    'cafe.count': 'Count the coins!', 'cafe.howmany': 'How ma|ny coins?', 'cafe.coins': 'coins', 'cafe.coin1': 'One coin',
    'cafe.hello': 'Hel|lo!', 'cafe.bye': 'Bye|bye!', 'cafe.exit': 'Out', 'cafe.wait': 'A guest is com|ing soon.',
    'pay.plus': 'plus', 'pay.is': 'is',
    'shop.empty': 'We ran out of food. Let’s go shop|ping!', 'shop.please': 'Please go shop|ping!', 'shop.goto': 'Go to the gro|cer.', 'shop.need': 'We need',
    'shop.itemTpl': '{item}: {n}',
    'shop.hello': 'Hel|lo! Nice to see you.', 'shop.checkout': 'Pay', 'shop.howmuch': 'How ma|ny things?',
    'shop.costs': 'That makes', 'shop.gift': 'The rest is a pre|sent from me!', 'shop.thanks': 'Thank you! See you soon!',
    'shop.basket': 'Take the bas|ket to the ca|fé kitch|en.', 'shop.unpacked': 'Great! The kitch|en is full a|gain.',
    'gro.eggs': 'Eggs', 'gro.milk': 'Milk', 'gro.butter': 'But|ter', 'gro.apple': 'Ap|ples', 'gro.banana': 'Ba|na|nas',
    'gro.strawberry': 'Straw|ber|ries', 'gro.bread': 'Bread', 'gro.cheese': 'Cheese', 'gro.carrot': 'Car|rots',
    'gro.chocolate': 'Choc|o|late', 'gro.potato': 'Po|ta|toes', 'gro.lemon': 'Lem|ons',
    'gro.croissant': 'Crois|sant', 'gro.honey': 'Hon|ey',
    'mk.cart': 'Shop|ping cart', 'mk.drag': 'Drag the things in|to the cart.', 'mk.fresh': 'Fruit and veg|e|ta|bles', 'mk.cool': 'Fridge', 'mk.bake': 'Bread and sweets', 'mk.till': 'Till',
    'mk.allgot': 'We have ev|ery|thing! Now to the till.', 'mk.notyet': 'First get ev|ery|thing on the list.',
    'mk.notlist': 'That is not on the list.', 'mk.enough': 'We have e|nough of that.',
    'mk.pick': 'Tap as ma|ny coins as you need.', 'mk.coinsok': 'That is e|nough!',
    'cs.hello': 'Wel|come to the cat shop!', 'cs.treats': 'Treats', 'cs.collar': 'Col|lar', 'cs.bed': 'Cat bed',
    'cs.cave': 'Cat cave', 'cs.tree': 'Scratch|ing tree', 'cs.have': 'You al|rea|dy have that.', 'cs.more': 'You still need',
    'cs.treatsDone': 'Three treats for your cats!', 'cs.cafeDone': 'It is in the ca|fé now!', 'cs.who': 'Which cat gets it?',
    'cs.collarDone': 'The col|lar is for', 'cs.buy': 'Buy', 'cs.done': 'Done',
    'cafe.read': 'Read|ing Cor|ner', 'read.all': 'All', 'read.cats': 'Cats', 'read.animals': 'An|i|mals', 'read.fables': 'Fa|bles',
    'read.poems': 'Songs', 'read.xmas': 'Win|ter', 'read.listen': 'Read a|loud', 'read.done': 'I read it!', 'read.next': 'New book',
    'pf.title': 'Pro|file', 'pf.hello': 'Hel|lo, I am {name}!', 'pf.age': 'I am {n} years old.',
    'pf.toy': 'I love to play with {toy}.', 'pf.food': 'I like to eat {food}.', 'album.locked': 'You have not col|lect|ed this cat yet.',
    'toy.ball': 'the ball', 'toy.mouse': 'my toy mouse', 'toy.rod': 'the cat wand', 'toy.box': 'box|es', 'toy.wool': 'wool',
    'toy.feather': 'feath|ers', 'toy.tunnel': 'the tun|nel', 'toy.paper': 'pa|per balls',
    'food.fish': 'fish', 'food.tuna': 'tu|na', 'food.chicken': 'chick|en', 'food.salmon': 'salm|on', 'food.treats': 'treats',
    'trait.sun': 'I love to sleep in the sun.', 'trait.climb': 'I like to climb up high.', 'trait.cuddle': 'I love to cud|dle.',
    'trait.curious': 'I am ve|ry cu|ri|ous.', 'trait.shy': 'At first I am a bit shy.', 'trait.purr': 'I purr ve|ry loud|ly.',
    'trait.window': 'I like to look out of the win|dow.', 'trait.jump': 'I can jump ve|ry high.', 'trait.sleepy': 'I sleep a lot.',
    'trait.play': 'I play all day long.',
    'album.title': 'Stick|er Al|bum', 'album.hint': 'Make a cat su|per hap|py and its pic|ture sticks here. Tap 🤍 and it comes to the ca|fé.',
    'album.new': 'New stick|er!', 'album.open': 'Al|bum',
    'cat.food': 'Food', 'cat.water': 'Wa|ter', 'cat.ball': 'Ball', 'cat.rod': 'Cat toy', 'cat.cuddle': 'Cud|dle', 'cat.treat': 'Treat',
    'cat.is': 'is', 'cat.happy0': 'cu|ri|ous', 'cat.happy1': 'con|tent', 'cat.happy2': 'hap|py', 'cat.happy3': 'su|per hap|py', 'cat.wants': 'would like',
    'num.1': 'one', 'num.2': 'two', 'num.3': 'three', 'num.4': 'four', 'num.5': 'five',
    'num.6': 'six', 'num.7': 'sev|en', 'num.8': 'eight', 'num.9': 'nine', 'num.10': 'ten',
  },
  pl: {
    speechLang: 'pl-PL',
    'item.cocoa': 'Ka|ka|o', 'item.juice': 'Sok', 'item.water': 'Wo|da', 'item.tea': 'Her|ba|ta', 'item.milk': 'Mle|ko',
    'item.cake': 'Cia|sto', 'item.muffin': 'Muf|fin|ka', 'item.cookie': 'Ciast|ko', 'item.pretzel': 'Pre|cel',
    'item.sandwich': 'Ka|nap|ka', 'item.soup': 'Zu|pa', 'item.noodles': 'Ma|ka|ron',
    'item.crepes': 'Na|leś|ni|ki Ta|ty Lu|lu', 'item.pancakes': 'Pan|ca|ki Ma|my Ste|pha|nie', 'item.dumplings': 'Kne|dle z so|sem',
    'acc.water': 'wo|dę', 'acc.tea': 'her|ba|tę', 'acc.soup': 'zu|pę', 'acc.sandwich': 'ka|nap|kę', 'acc.muffin': 'muf|fin|kę',
    'fig.girl': 'Dziew|czyn|ka', 'fig.boy': 'Chło|piec', 'fig.woman': 'Ko|bie|ta', 'fig.man': 'Męż|czy|zna', 'fig.grandma': 'Bab|cia', 'fig.grandpa': 'Dzia|dek',
    'fig.momkid': 'Ma|ma z dziec|kiem', 'fig.dadkid': 'Ta|ta z dziec|kiem', 'fig.girls': 'Przy|ja|ciół|ki', 'fig.boys': 'Ko|le|dzy',
    'menu.who': 'Kto gra?', 'menu.new': 'No|wy', 'menu.choose': 'Wy|bierz po|stać', 'menu.colors': 'Ko|lo|ry',
    'menu.skin': 'Skó|ra', 'menu.hair': 'Wło|sy', 'menu.shirt': 'Blu|za', 'menu.pants': 'Spodnie', 'menu.name': 'I|mię', 'menu.name2': 'I|mię 2',
    'menu.level': 'Po|ziom', 'menu.easy': 'Ła|twy', 'menu.big': 'Dla du|żych', 'menu.play': 'Za|czy|na|my!',
    'menu.person1': 'Po|stać 1', 'menu.person2': 'Po|stać 2', 'menu.delete': 'U|su|nąć?', 'menu.yes': 'Tak', 'menu.no': 'Nie',
    'menu.sound': 'Dźwięk', 'menu.home': 'Start', 'menu.update': 'Szu|kaj ak|tu|ali|za|cji', 'menu.lang': 'Ję|zyk',
    'street.cafe': 'Bis|Cat Ca|fé', 'street.grocery': 'Spo|żyw|czy', 'street.catshop': 'Sklep dla ko|tów', 'street.fashion': 'Mar|tas|De|sign',
    'street.playground': 'Plac za|baw', 'pg.hello': 'Hur|ra, plac za|baw!', 'pg.slide': 'Zjeż|dżal|nia', 'pg.swing': 'Huś|taw|ka', 'pg.seesaw': 'Huś|taw|ka wa|go|wa', 'pg.throw': 'Rzu|ca|nie pi|łek',
    'pg.go.slide': 'Zjeż|dżaj!', 'pg.go.swing': 'Pchnij!', 'pg.go.seesaw': 'Bu|ja|my!', 'pg.wii': 'Juhu!', 'pg.great': 'Bra|wo!', 'pg.star': 'Do|sta|jesz gwiazd|kę!', 'pg.try': 'Spró|buj in|ne|go wia|dra!',
    'pg.throw1': 'Wrzuć {n} pił|kę do {c} wia|dra!', 'pg.throwN': 'Wrzuć {n} pił|ki do {c} wia|dra!', 'col.red': 'czer|wo|ne|go', 'col.blue': 'nie|bie|skie|go', 'col.yellow': 'żół|te|go',
    'wear.catears': 'Ko|cie usz|ka', 'wear.necklace': 'Na|szyj|nik', 'wear.bracelet': 'Bran|so|let|ka', 'wear.dress': 'Su|kien|ka',
    'wear.hat': 'Ka|pe|lusz', 'wear.glasses': 'O|ku|la|ry', 'wear.crown': 'Ko|ro|na', 'fd.hello': 'Wi|ta|my w Mar|tas|De|sign!',
    'fd.who': 'Kto bę|dzie to no|sić?', 'fd.on': 'Za|łóż', 'fd.off': 'Zdej|mij', 'fd.done': 'Wy|glą|dasz świet|nie!', 'street.soon': 'Wkrót|ce o|twar|te!',
    'street.look': 'Pa|trz w le|wo, pa|trz w pra|wo!', 'street.green': 'Zie|lo|ne! Idzie|my.',
    'cafe.orderTpl': 'Po|pro|szę {list}!', 'cafe.qtyTpl': '{n} ra|zy {item}', 'cafe.and': 'i', 'cafe.thanks': 'Dzię|ku|ję! Pysz|ne!',
    'cafe.kitchen': 'Kuch|nia', 'cafe.tray': 'Tac|ka', 'cafe.order': 'Za|mó|wie|nie', 'cafe.bring': 'Za|nieś',
    'cafe.count': 'Po|licz mo|ne|ty!', 'cafe.howmany': 'Ile mo|net?', 'cafe.coins': 'mo|ne|ty', 'cafe.coins5': 'mo|net', 'cafe.coin1': 'Jed|na mo|ne|ta',
    'cafe.hello': 'Cześć!', 'cafe.bye': 'Pa pa!', 'cafe.exit': 'Wyj|ście', 'cafe.wait': 'Za|raz przyj|dzie gość.',
    'pay.plus': 'plus', 'pay.is': 'to',
    'shop.empty': 'Za|pa|sy się skoń|czy|ły. Idzie|my na za|ku|py!', 'shop.please': 'Pro|szę iść na za|ku|py!', 'shop.goto': 'Idź do skle|pu spo|żyw|cze|go.', 'shop.need': 'Po|trze|bu|je|my:',
    'shop.itemTpl': '{item}: {n}',
    'shop.hello': 'Dzień do|bry! Miło cię wi|dzieć.', 'shop.checkout': 'Do ka|sy', 'shop.howmuch': 'Ile to rze|czy?',
    'shop.costs': 'Ra|zem', 'shop.gift': 'Resz|tę ci da|ru|ję!', 'shop.thanks': 'Dzię|ku|ję! Do zo|ba|cze|nia!',
    'shop.basket': 'Za|nieś ko|szyk do kuch|ni w ka|wiar|ni.', 'shop.unpacked': 'Su|per! Za|pa|sy są zno|wu peł|ne.',
    'gro.eggs': 'Jaj|ka', 'gro.milk': 'Mle|ko', 'gro.butter': 'Ma|sło', 'gro.apple': 'Jabł|ka', 'gro.banana': 'Ba|na|ny',
    'gro.strawberry': 'Tru|skaw|ki', 'gro.bread': 'Chleb', 'gro.cheese': 'Ser', 'gro.carrot': 'Mar|chew|ki',
    'gro.chocolate': 'Cze|ko|la|da', 'gro.potato': 'Ziem|nia|ki', 'gro.lemon': 'Cy|try|ny',
    'gro.croissant': 'Ro|ga|lik', 'gro.honey': 'Miód',
    'mk.cart': 'Wó|zek', 'mk.drag': 'Prze|ciąg|nij rze|czy do wóz|ka.', 'mk.fresh': 'Owo|ce i wa|rzy|wa', 'mk.cool': 'Lo|dów|ka', 'mk.bake': 'Chleb i sło|dy|cze', 'mk.till': 'Ka|sa',
    'mk.allgot': 'Mamy wszyst|ko! Te|raz do ka|sy.', 'mk.notyet': 'Najpierw weź wszyst|ko z lis|ty.',
    'mk.notlist': 'Te|go nie ma na liś|cie.', 'mk.enough': 'Te|go ma|my już dość.',
    'mk.pick': 'Do|tknij tyle mo|net, ile po|trze|bu|jesz.', 'mk.coinsok': 'To wy|star|czy!',
    'cs.hello': 'Wi|ta|my w skle|pie dla ko|tów!', 'cs.treats': 'Przy|sma|ki', 'cs.collar': 'Ob|ro|ża', 'cs.bed': 'Le|go|wi|sko',
    'cs.cave': 'Dom|ek dla ko|ta', 'cs.tree': 'Dra|pak', 'cs.have': 'To już masz.', 'cs.more': 'Bra|ku|je jesz|cze',
    'cs.treatsDone': 'Trzy przy|sma|ki dla two|ich ko|tów!', 'cs.cafeDone': 'To stoi te|raz w ka|wiar|ni!', 'cs.who': 'Któ|ry kot to do|sta|nie?',
    'cs.collarDone': 'Ob|ro|ża jest dla', 'cs.buy': 'Ku|puj', 'cs.done': 'Go|to|we',
    'cafe.read': 'Kącik czy|tel|ni|czy', 'read.all': 'Wszyst|ko', 'read.cats': 'Ko|ty', 'read.animals': 'Zwie|rzę|ta', 'read.fables': 'Baj|ki',
    'read.poems': 'Pio|sen|ki', 'read.xmas': 'Zi|ma', 'read.listen': 'Czy|taj', 'read.done': 'Prze|czy|ta|ne!', 'read.next': 'No|wa książ|ka',
    'pf.title': 'Wi|zy|tów|ka', 'pf.hello': 'Cześć, je|stem {name}!', 'pf.age': 'Mam {n} lat.', 'pf.age234': 'Mam {n} la|ta.',
    'pf.toy': 'Naj|bar|dziej lu|bię ba|wić się {toy}.', 'pf.food': 'Lu|bię jeść {food}.', 'album.locked': 'Tej kot|ki jesz|cze nie ma w al|bu|mie.',
    'toy.ball': 'pił|ką', 'toy.mouse': 'my|szką', 'toy.rod': 'węd|ką', 'toy.box': 'kar|to|na|mi', 'toy.wool': 'kłęb|kiem weł|ny',
    'toy.feather': 'piór|ka|mi', 'toy.tunnel': 'w tu|ne|lu', 'toy.paper': 'pa|pie|ro|wy|mi kul|ka|mi',
    'food.fish': 'ry|bę', 'food.tuna': 'tuń|czy|ka', 'food.chicken': 'kur|cza|ka', 'food.salmon': 'ło|so|sia', 'food.treats': 'sma|ko|ły|ki',
    'trait.sun': 'Lu|bię spać na słoń|cu.', 'trait.climb': 'Lu|bię wspi|nać się wy|so|ko.', 'trait.cuddle': 'Bar|dzo lu|bię się przy|tu|lać.',
    'trait.curious': 'Wszyst|ko mnie cie|ka|wi.', 'trait.shy': 'Na po|czą|tku je|stem tro|chę nie|śmia|ła.', 'trait.purr': 'Mru|czę bar|dzo gło|śno.',
    'trait.window': 'Lu|bię pa|trzeć przez ok|no.', 'trait.jump': 'Ska|czę bar|dzo wy|so|ko.', 'trait.sleepy': 'Bar|dzo du|żo śpię.',
    'trait.play': 'Ba|wię się ca|ły dzień.',
    'album.title': 'Al|bum z na|klej|ka|mi', 'album.hint': 'Gdy kot jest su|per szczęś|li|wy, je|go zdję|cie tra|fia tu|taj. Do|tknij 🤍, a przyj|dzie do ka|wiar|ni.',
    'album.new': 'No|wa na|klej|ka!', 'album.open': 'Al|bum',
    'cat.food': 'Je|dze|nie', 'cat.water': 'Wo|da', 'cat.ball': 'Pił|ka', 'cat.rod': 'Wędka z my|szką', 'cat.cuddle': 'Przy|tu|las', 'cat.treat': 'Przy|smak',
    'catw.water': 'wo|dę', 'catw.ball': 'pił|kę', 'catw.cuddle': 'się przy|tu|lić', 'catw.food': 'jeść',
    'cat.is': 'czu|je się', 'cat.happy0': 'spo|koj|nie', 'cat.happy1': 'do|brze', 'cat.happy2': 'świet|nie', 'cat.happy3': 'su|per', 'cat.wants': 'chce',
    'num.1': 'je|den', 'num.2': 'dwa', 'num.3': 'trzy', 'num.4': 'czte|ry', 'num.5': 'pięć',
    'num.6': 'sześć', 'num.7': 'sie|dem', 'num.8': 'o|siem', 'num.9': 'dzie|więć', 'num.10': 'dzie|sięć',
  },
};

let lang = 'de';

export const LANGS = [{ id: 'de', flag: '🇩🇪' }, { id: 'en', flag: '🇬🇧' }, { id: 'pl', flag: '🇵🇱' }];
export function setLang(l) { if (TEXT[l]) { lang = l; document.documentElement.lang = l; } }
export function has(key) { return !!(TEXT[lang] && TEXT[lang][key]); }
// "zwei Münzen" / "two coins" / "pięć monet"
export function coinsText(n) {
  if (n === 1) return t('cafe.coin1');
  const word = lang === 'pl' && n >= 5 ? t('cafe.coins5') : t('cafe.coins');
  return t('num.' + n) + ' ' + word;
}
// Text mit Platzhaltern {name}
// wie fill, aber mit Silbenstrichen (für farbige Silben)
export function rawFill(key, vals) { return raw(key).replace(/\{(\w+)\}/g, (_, k) => vals[k] ?? ''); }
export function fill(key, vals) { return t(key).replace(/\{(\w+)\}/g, (_, k) => vals[k] ?? ''); }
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
