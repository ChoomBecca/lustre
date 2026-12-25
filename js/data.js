import { CLASSES, DECKS, ELEMENT_CATEGORIES } from './config.js';

export function parseCsv(text) {
  text = text.replace(/^\uFEFF/, '');
  const header = text.slice(0, text.search(/\r?\n|$/));
  const delimiter = header.includes(';') ? ';' : ',';
  const rows = [];
  let row = [], cell = '', quoted = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    }
    else if (c === '"') quoted = true;
    else if (c === delimiter) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }

  const [names, ...body] = rows;
  return body
    .filter(cells => cells.some(value => value.trim()))
    .map(cells => Object.fromEntries(names.map((name, i) => [name.trim(), (cells[i] ?? '').trim()])));
}

function textColor(hex) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.18 ? '#0f1210' : '#ffffff';
}

function group(definitions, minerals, key) {
  const known = new Set(definitions.map(d => d.name));
  const extra = [...new Set(minerals.map(m => m[key]))]
    .filter(name => !known.has(name))
    .map(name => ({ name, note: '', color: '#4a4a4a' }));
  return [...definitions, ...extra].map(d => ({ ...d, minerals: minerals.filter(m => m[key] === d.name) }));
}

async function loadCsv(path) {
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return parseCsv(await response.text());
}

const symbolsIn = formula => new Set(formula.match(/[A-Z][a-z]?/g));

export async function loadData() {
  const [mineralRows, elements, properties] = await Promise.all(['minerals', 'elements', 'properties'].map(name => loadCsv(`data/${name}.csv`)));
  const minerals = mineralRows.filter(m => m.id && m.name);
  for (const m of minerals) {
    if (!/^#[0-9a-f]{6}$/i.test(m.color)) m.color = '#4a4a4a';
    m.textColor = textColor(m.color);
    m.twins = minerals.filter(other => other !== m && other.formula === m.formula);
    m.symbols = symbolsIn(m.formula);
    m.properties = properties.find(p => p.id === m.id);
  }
  for (const e of elements) {
    e.number = Number(e.number);
    e.category = ELEMENT_CATEGORIES.find(c => c.name === e.category);
    e.minerals = minerals.filter(m => m.symbols.has(e.symbol));
  }
  const decks = group(DECKS, minerals, 'deck');
  const classes = group(CLASSES, minerals, 'class').filter(c => c.minerals.length);
  for (const d of decks) for (const m of d.minerals) m.deckInfo = d;
  for (const c of classes) for (const m of c.minerals) m.classInfo = c;
  return {
    minerals, elements, decks, classes,
  };
}

export function search(minerals, query) {
  const text = query.trim().toLowerCase();
  if (/^[A-Z][a-z]?$/.test(query.trim())) {
    const containing = minerals.filter(m => m.symbols.has(query.trim()));
    if (containing.length) return containing;
  }
  return minerals.filter(m => [m.name, m.name_de, m.formula].some(value => value.toLowerCase().includes(text)));
}

export function searchElements(elements, query) {
  const text = query.trim().toLowerCase();
  const exact = elements.filter(e => e.symbol.toLowerCase() === text || String(e.number) === text);
  if (exact.length || /^\d+$/.test(text)) return exact;
  return elements.filter(e => [e.name, e.name_de].some(name => name.toLowerCase().startsWith(text)));
}
