import { el, formula, icon, photo } from './dom.js';
import { language, number, pick, t } from './i18n.js';
import { NOTES, REMARKS, TESTS } from './tests.js';

const RESET = 'M3 12a9 9 0 1 0 3-6.700L3 8M3 3v5h5';
const pair = values => values?.[language() === 'de' ? 1 : 0];
const split = value => (value ? value.split('|') : []);
const range = value => { const [from, to = from] = value.split('-').map(Number); return [from, to]; };

function matches(mineral, test, option) {
  const p = mineral.properties;
  if (option.range) { const [from, to] = range(p.hardness); return from <= option.range[1] && to >= option.range[0]; }
  const values = split(p[test.key]);
  return [option.key, ...(option.also ?? [])].some(key => values.includes(key));
}

function createMinerals(minerals) {
  const known = minerals.filter(m => m.properties);
  const chosen = new Map(TESTS.map(test => [test.key, new Set()]));
  const tiles = new Map();
  let openTest = TESTS[0].key, openTile = null, blocks, head, grid, empty, node;

  const fits = (m, skip) => TESTS.every(test => test === skip || [...chosen.get(test.key)].every(option => matches(m, test, option)));

  /** The unused test that leaves the fewest minerals on average. */
  function bestTest(left) {
    if (left.length < 2) return null;
    const rated = TESTS.filter(test => !chosen.get(test.key).size && !test.several && test.key !== 'colors').map(test => {
      const sizes = test.options.map(option => left.filter(m => matches(m, test, option)).length).filter(Boolean);
      const total = sizes.reduce((a, b) => a + b, 0);
      return { test, rest: sizes.reduce((sum, size) => sum + size * size, 0) / total };
    }).sort((a, b) => a.rest - b.rest);
    return rated[0] && rated[0].rest < left.length - 0.01 ? rated[0].test : null;
  }

  function toggle(test, option) {
    const set = chosen.get(test.key);
    if (set.has(option)) set.delete(option);
    else { if (!test.several) set.clear(); set.add(option); }
    if (!test.several && set.size) openTest = null;
    update();
  }

  function createBlock(test) {
    const value = el('span', { class: 'test-value' });
    const chips = test.options.map(option => {
      const swatch = option.swatch ? el('span', { class: `swatch${option.swatch === 'clear' ? ' clear' : ''}`, style: { '--swatch': option.swatch === 'clear' ? 'transparent' : option.swatch } }) : null;
      const button = el('button', { class: 'chip', type: 'button', onclick: () => toggle(test, option) }, swatch, pick(option));
      return { button, option };
    });
    const title = el('button', { class: 'test-title', type: 'button', onclick: () => { openTest = openTest === test.key ? null : test.key; update(); } }, el('span', {}, pick(test)), value);
    const block = el('section', { class: 'test', style: { '--color': test.color } }, title,
      el('div', { class: 'test-body' }, el('p', {}, pick(test, 'hint')), el('div', { class: 'chips' }, ...chips.map(chip => chip.button))));
    return { test, block, title, value, chips };
  }

  function facts(m) {
    const p = m.properties;
    const names = key => split(p[key]).map(value => pick(TESTS.find(test => test.key === key).options.find(option => option.key === value))).join(' / ');
    const figures = value => value.split('-').map(v => number(v)).join('–');
    const remarks = split(p.special).filter(key => key !== 'heavy').map(key => pair(REMARKS[key]) ?? pick(TESTS.at(-1).options.find(option => option.key === key)));
    const fact = (label, value) => el('div', { class: 'fact' }, el('dt', {}, label), el('dd', {}, value));
    return el('div', { class: 'tile-details' }, formula(m.formula),
      el('dl', {}, fact(t('hardness'), figures(p.hardness)), fact(t('density'), `${figures(p.density)} g/cm³`), fact(t('streak'), names('streak')),
        fact(t('lustre'), names('lustre')), fact(t('cleavage'), names('cleavage')), remarks.length ? fact(t('special'), remarks.join(', ')) : ''),
      NOTES[m.id] ? el('p', {}, pair(NOTES[m.id])) : null);
  }

  function createTile(m) {
    const tile = el('button', { class: 'tile', type: 'button', 'aria-expanded': 'false', style: { '--color': m.color, '--text': m.textColor }, onclick: () => { openTile = openTile === m ? null : m; update(); } },
      el('span', { class: 'tile-label' }, el('span', { class: 'tile-name' }, pick(m)), facts(m)));
    const image = photo(m, () => tile.classList.remove('has-photo'));
    if (image) { tile.classList.add('has-photo'); tile.prepend(image); }
    return tile;
  }

  function update() {
    const left = known.filter(m => fits(m)), best = bestTest(left), any = TESTS.some(test => chosen.get(test.key).size);
    if (!left.includes(openTile)) openTile = null;
    for (const { test, block, title, value, chips } of blocks) {
      const set = chosen.get(test.key), others = known.filter(m => fits(m, test.several ? null : test));
      block.classList.toggle('open', openTest === test.key);
      block.classList.toggle('best', any && best === test);
      title.setAttribute('aria-expanded', openTest === test.key);
      value.textContent = set.size ? [...set].map(option => pick(option)).join(', ') : any && best === test ? t('bestTest') : '';
      for (const { button, option } of chips) {
        button.setAttribute('aria-pressed', set.has(option));
        button.disabled = !set.has(option) && !others.some(m => matches(m, test, option));
      }
    }
    for (const [m, tile] of tiles) {
      tile.hidden = !left.includes(m);
      tile.classList.toggle('open', m === openTile);
      tile.setAttribute('aria-expanded', m === openTile);
    }
    grid.dataset.size = left.length <= 1 ? 1 : left.length <= 4 ? 2 : left.length <= 9 ? 3 : 4;
    head.count.textContent = t('minerals', left.length);
    head.reset.hidden = !any;
    empty.hidden = left.length > 0;
    if (openTile) requestAnimationFrame(() => tiles.get(openTile)?.scrollIntoView({ block: 'nearest' }));
  }

  function build() {
    blocks = TESTS.map(createBlock);
    tiles.clear();
    for (const m of known) tiles.set(m, createTile(m));
    grid = el('div', { class: 'matches' }, ...tiles.values());
    empty = el('p', { class: 'matches-empty' }, t('noMineral'));
    head = { count: el('strong', { 'aria-live': 'polite' }), reset: el('button', { class: 'chip reset', type: 'button', onclick: () => { for (const set of chosen.values()) set.clear(); openTest = TESTS[0].key; update(); } }, icon(RESET), t('reset')) };
    node = el('div', { class: 'find' }, el('div', { class: 'tests' }, ...blocks.map(block => block.block)),
      el('div', { class: 'found' }, el('div', { class: 'found-head' }, head.count, head.reset), grid, empty));
    update();
    return node;
  }
  return build;
}

export function createIdentify(root, minerals) {
  const create = createMinerals(minerals), build = () => root.replaceChildren(create());
  build();
  return { translate: build };
}
