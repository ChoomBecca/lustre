const listed = (code, names) => new Intl.ListFormat(code, { type: 'conjunction' }).format(names);

const TEXT = {
  en: {
    pageTitle: 'Lustre',
    repo: 'GitHub repo',
    language: 'Language',
    view: 'View',
    learn: 'Learn',
    list: 'List',
    elements: 'Periodic table',
    search: 'Search minerals and elements',
    searchHint: 'Search name or element, e.g. Cu',
    searchElements: 'Search element, e.g. Fe',
    cards: n => `${n} ${n === 1 ? 'card' : 'cards'}`,
    minerals: n => `${n} ${n === 1 ? 'mineral' : 'minerals'}`,
    start: n => `Learn ${n} ${n === 1 ? 'card' : 'cards'}`,
    shuffle: 'Shuffle',
    front: 'Front of the card',
    back: 'Back to decks',
    previous: 'Previous mineral',
    next: 'Next mineral',
    show: 'Show answer',
    progress: (deck, i, n) => `${deck}, ${i} of ${n}`,
    noPhoto: 'No photo yet',
    photo: 'Photo: ',
    twins: names => `Same formula as ${listed('en', names)}`,
    place: (group, deck) => `${group}, ${deck} deck`,
    noMatch: 'No match. Try a shorter search or pick a class.',
    close: 'Close',
    atomicNumber: 'Atomic number',
    mass: 'Atomic mass',
    en: 'Electronegativity',
    oxidation: 'Main oxidation states',
    config: 'Electron configuration',
    group: n => `Group ${n}`,
    period: n => `Period ${n}`,
    atom: isotope => `Atom (${isotope})`,
    particles: (p, n, e) => `${p} protons, ${n} neutrons, ${e} electrons`,
    shells: 'Electrons per shell',
    melting: 'Melting point',
    boiling: 'Boiling point',
    sublimes: 'Sublimes at',
    density: 'Density',
    inMinerals: 'In these minerals',
    identify: 'Identify',
    reset: 'Reset',
    bestTest: 'Best next test',
    noMineral: 'No mineral has all of these. Remove one property.',
    hardness: 'Hardness',
    streak: 'Streak',
    lustre: 'Lustre',
    cleavage: 'Cleavage',
    special: 'Also',
    failed: 'The data could not be loaded. Check the files in data/.',
    needsServer: 'Start a local server: python3 tools/serve.py',
  },
  de: {
    pageTitle: 'Lustre',
    repo: 'GitHub-Repo',
    language: 'Sprache',
    view: 'Ansicht',
    learn: 'Lernen',
    list: 'Liste',
    elements: 'Periodensystem',
    search: 'Minerale und Elemente suchen',
    searchHint: 'Name oder Element suchen, z. B. Cu',
    searchElements: 'Element suchen, z. B. Fe',
    cards: n => `${n} ${n === 1 ? 'Karte' : 'Karten'}`,
    minerals: n => `${n} ${n === 1 ? 'Mineral' : 'Minerale'}`,
    start: n => `${n} ${n === 1 ? 'Karte' : 'Karten'} lernen`,
    shuffle: 'Mischen',
    front: 'Vorderseite der Karte',
    back: 'Zurück zu den Stapeln',
    previous: 'Voriges Mineral',
    next: 'Nächstes Mineral',
    show: 'Antwort zeigen',
    progress: (deck, i, n) => `${deck}, ${i} von ${n}`,
    noPhoto: 'Noch kein Foto',
    photo: 'Foto: ',
    twins: names => `Gleiche Formel wie ${listed('de', names)}`,
    place: (group, deck) => `${group}, Stapel ${deck}`,
    noMatch: 'Kein Treffer. Kürzer suchen oder eine Klasse wählen.',
    close: 'Schließen',
    atomicNumber: 'Ordnungszahl',
    mass: 'Atommasse',
    en: 'Elektronegativität',
    oxidation: 'Wichtige Oxidationsstufen',
    config: 'Elektronenkonfiguration',
    group: n => `Gruppe ${n}`,
    period: n => `Periode ${n}`,
    atom: isotope => `Atom (${isotope})`,
    particles: (p, n, e) => `${p} Protonen, ${n} Neutronen, ${e} Elektronen`,
    shells: 'Elektronen pro Schale',
    melting: 'Schmelzpunkt',
    boiling: 'Siedepunkt',
    sublimes: 'Sublimiert bei',
    density: 'Dichte',
    inMinerals: 'In diesen Mineralen',
    identify: 'Bestimmen',
    reset: 'Zurücksetzen',
    bestTest: 'Bester nächster Test',
    noMineral: 'Kein Mineral hat alle diese Eigenschaften. Nimm eine weg.',
    hardness: 'Härte',
    streak: 'Strich',
    lustre: 'Glanz',
    cleavage: 'Spaltbarkeit',
    special: 'Außerdem',
    failed: 'Die Daten konnten nicht geladen werden. Prüfe die Dateien in data/.',
    needsServer: 'Starte einen lokalen Server: python3 tools/serve.py',
  },
};

let current = 'en';
try { if (localStorage.getItem('language') === 'de') current = 'de'; } catch { /* storage blocked */ }

export const LANGUAGES = Object.keys(TEXT);
export const language = () => current;

export function setLanguage(next) {
  current = next;
  try { localStorage.setItem('language', next); } catch { /* storage blocked */ }
}

export function t(key, ...values) {
  const text = TEXT[current][key];
  return typeof text === 'function' ? text(...values) : text;
}

/** Reads a field in the current language: name_de for German, otherwise name. */
export const pick = (item, field = 'name') => (current === 'de' && item[`${field}_de`]) || item[field];

export const number = (value, options) => Number(value).toLocaleString(current, { maximumFractionDigits: 4, useGrouping: false, ...options });
