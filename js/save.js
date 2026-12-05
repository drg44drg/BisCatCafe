// Spielstände, lokal auf dem Gerät (einer pro Kind).
const KEY = 'biscatcafe.v1';

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || { profiles: [], settings: { sound: true } }; }
  catch { return { profiles: [], settings: { sound: true } }; }
}
let data = load();

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { console.warn('Speichern nicht möglich', e); }
}

export const save = {
  profiles() { return data.profiles; },
  get(id) { return data.profiles.find(p => p.id === id); },
  upsert(p) {
    const i = data.profiles.findIndex(x => x.id === p.id);
    if (i >= 0) data.profiles[i] = p; else data.profiles.push(p);
    persist();
  },
  remove(id) { data.profiles = data.profiles.filter(p => p.id !== id); persist(); },
  settings() { return data.settings; },
  setSetting(k, v) { data.settings[k] = v; persist(); },
  flush: persist,
};

export function newProfile() {
  return {
    id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: '',
    figure: 'girl',
    colors: null,      // pro Person {skin, hair, shirt, pants}
    level: 'easy',     // 'easy' | 'big'
    coins: 0,
    served: 0,
    cats: {},          // name -> { food, water, play, cuddle }
    stickers: [],      // Katzen, die schon überglücklich waren (Stickeralbum)
    favs: [],          // Lieblingskatzen, die immer ins Café kommen
    read: [],          // gelesene Geschichten der Leseecke
    collars: {},       // Katze -> Halsbandfarbe
    owned: {},         // gekaufte Sachen aus dem Katzenladen
    treats: 0,         // Leckerlis
    shopping: null,    // Einkaufszettel, wenn der Vorrat leer ist
    basket: null,      // gekaufter Vorrat im Korb, bis er in der Café-Küche ausgepackt ist
    portrait: null,
  };
}
