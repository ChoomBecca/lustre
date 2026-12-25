// Leave empty on GitHub Pages: the link is derived from the address.
export const REPO_URL = '';

export const DECKS = [
  { name: 'Beginner', name_de: 'Einsteiger', note: 'The key rock-forming minerals', note_de: 'Die wichtigsten Gesteinsbildner', color: '#7c2436' },
  { name: 'Intermediate', name_de: 'Mittelstufe', note: 'Garnets, amphiboles, pyroxenes and relatives', note_de: 'Granate, Amphibole, Pyroxene und Verwandte', color: '#5a4990' },
  { name: 'Advanced', name_de: 'Fortgeschritten', note: 'Native elements, ores and gems', note_de: 'Elemente, Erze und Schmucksteine', color: '#1c6b50' },
  { name: 'Expert', name_de: 'Experte', note: 'Clay minerals, rare species and high-pressure forms', note_de: 'Tonminerale, seltene Arten und Hochdruckformen', color: '#a84c20' },
];

export const CLASSES = [
  { name: 'Native elements', name_de: 'Elemente', color: '#86680f' },
  { name: 'Sulfides', name_de: 'Sulfide', color: '#6a5c38' },
  { name: 'Halides', name_de: 'Halogenide', color: '#5a4990' },
  { name: 'Oxides & hydroxides', name_de: 'Oxide & Hydroxide', color: '#7a3527' },
  { name: 'Carbonates', name_de: 'Carbonate', color: '#1c6b50' },
  { name: 'Borates', name_de: 'Borate', color: '#4a687c' },
  { name: 'Sulfates & chromates', name_de: 'Sulfate & Chromate', color: '#a84c20' },
  { name: 'Phosphates', name_de: 'Phosphate', color: '#17707a' },
  { name: 'Silicates', name_de: 'Silikate', color: '#7c2436' },
  { name: 'Organic minerals', name_de: 'Organische Minerale', color: '#6b4a2a' },
];

export const MODES = [
  { name: 'Picture', name_de: 'Bild', hint: 'Picture, then name and formula', hint_de: 'Bild, dann Name und Formel', front: ['photo'], back: ['name', 'formula'] },
  { name: 'Name', name_de: 'Name', hint: 'Name, then formula', hint_de: 'Name, dann Formel', front: ['name'], back: ['formula'] },
  { name: 'Formula', name_de: 'Formel', hint: 'Formula, then name and picture', hint_de: 'Formel, dann Name und Bild', front: ['formula'], back: ['photo', 'name'] },
];

export const ELEMENT_CATEGORIES = [
  { name: 'Alkali metals', name_de: 'Alkalimetalle', color: '#7c2436' },
  { name: 'Alkaline earth metals', name_de: 'Erdalkalimetalle', color: '#a84c20' },
  { name: 'Transition metals', name_de: 'Übergangsmetalle', color: '#5a4990' },
  { name: 'Post-transition metals', name_de: 'Metalle des p-Blocks', color: '#4a687c' },
  { name: 'Metalloids', name_de: 'Halbmetalle', color: '#86680f' },
  { name: 'Nonmetals', name_de: 'Nichtmetalle', color: '#1c6b50' },
  { name: 'Halogens', name_de: 'Halogene', color: '#17707a' },
  { name: 'Noble gases', name_de: 'Edelgase', color: '#2f5597' },
  { name: 'Lanthanides', name_de: 'Lanthanoide', color: '#82406c' },
  { name: 'Actinides', name_de: 'Actinoide', color: '#6b4a2a' },
];
