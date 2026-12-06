// Die eigene Familie in der Welt: die Figuren der anderen Spielstände kommen
// als Gäste ins Café, fahren Rad oder stehen mal hinter der Ladentheke.
import { Person } from './people.js';
import { FIGURES } from './data.js';
import { save } from './save.js';
import { rand, pick } from './toy.js';

// alle Figuren aus den anderen Spielständen (bei Paaren beide)
export function familyPeople(app) {
  const out = [];
  for (const p of save.profiles()) {
    if (app.profile && p.id === app.profile.id) continue;
    const fig = FIGURES.find(f => f.id === p.figure);
    if (!fig) continue;
    fig.members.forEach((m, i) => out.push({
      look: m.look, age: m.age, colors: p.colors?.[i] || null, wear: p.wear?.[i] || [],
      name: ((i ? p.name2 : p.name) || '').trim(), key: p.id + ':' + i, hairdo: p.hairdo?.[i] || null,
    }));
  }
  return out;
}

export function makePerson(fp) {
  const person = new Person({ look: fp.look, age: fp.age, colors: fp.colors });
  if (fp.wear && fp.wear.length) person.setWear(fp.wear);
  if (fp.hairdo) person.setHairdo(fp.hairdo);
  person.family = fp;
  return person;
}

export function randomColors() {
  return { skin: Math.floor(rand(0, 5)), hair: Math.floor(rand(0, 7)), shirt: Math.floor(rand(0, 8)), pants: Math.floor(rand(0, 7)) };
}

// Wer heute im Laden bedient: meistens wechselnde Leute, ab und zu jemand aus der Familie
export function staffPerson(app) {
  const fam = familyPeople(app).filter(f => f.age === 'adult');
  if (fam.length && Math.random() < 0.35) return makePerson(pick(fam));
  const look = pick(['woman', 'man', 'grandma', 'grandpa']);
  return new Person({ look, age: 'adult', colors: randomColors() });
}
