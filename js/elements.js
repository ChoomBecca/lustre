import { ELEMENT_CATEGORIES } from './config.js';
import { searchElements } from './data.js';
import { el, icon } from './dom.js';
import { number, pick, t } from './i18n.js';

const CLOSE = 'M18 6 6 18M6 6l12 12';
const phone = matchMedia('(max-width: 760px)');

// Classic numbering: main groups I to VIII, transition groups with a "b". [label, first column, columns, period it sits above]
const GROUPS = [
  ['I', 1, 1, 1], ['II', 2, 1, 2],
  ['IIIb', 3, 1, 4], ['IVb', 4, 1, 4], ['Vb', 5, 1, 4], ['VIb', 6, 1, 4], ['VIIb', 7, 1, 4], ['VIIIb', 8, 3, 4], ['Ib', 11, 1, 4], ['IIb', 12, 1, 4],
  ['III', 13, 1, 2], ['IV', 14, 1, 2], ['V', 15, 1, 2], ['VI', 16, 1, 2], ['VII', 17, 1, 2], ['VIII', 18, 1, 1],
];
const PERIODS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const MARGIN = 6; // black edge that separates the open tile from the table
const GROW = { duration: 420, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)', fill: 'both' };

/** Lanthanides and actinides sit in two rows of their own below the table. */
function position({ number: z, group, period }) {
  if (z >= 57 && z <= 71) return { row: 9, column: z - 54 };
  if (z >= 89 && z <= 103) return { row: 10, column: z - 86 };
  return { row: Number(period), column: Number(group) };
}

function configuration(text) {
  const node = el('span', { class: 'config' });
  for (const part of text.split(' ')) {
    const [, orbital, count] = part.match(/^(\d[spdf])(\d+)$/) ?? [];
    node.append(orbital ? el('span', {}, orbital, el('sup', {}, count)) : part, ' ');
  }
  return node;
}

function shellDiagram(shells) {
  const size = 200, middle = size / 2, inner = 26;
  const step = (middle - 8 - inner) / Math.max(shells.length - 1, 3);
  const rings = shells.map((count, i) => {
    const r = inner + i * step;
    const dots = Array.from({ length: count }, (_, n) => {
      const angle = 2 * Math.PI * n / count - Math.PI / 2;
      return `<circle cx="${(middle + r * Math.cos(angle)).toFixed(1)}" cy="${(middle + r * Math.sin(angle)).toFixed(1)}" r="${count > 18 ? 2.2 : 3}"/>`;
    }).join('');
    return `<circle class="ring" cx="${middle}" cy="${middle}" r="${r.toFixed(1)}"/>${dots}`;
  }).join('');
  const box = el('div', { class: 'atom', 'aria-hidden': 'true' });
  box.innerHTML = `<svg viewBox="0 0 ${size} ${size}"><circle class="core" cx="${middle}" cy="${middle}" r="11"/>${rings}</svg>`;
  return box;
}

const celsius = value => `${number(value, { maximumFractionDigits: 1 })} °C`;
const signed = value => (Number(value) > 0 ? `+${value}` : value.replace('-', '−'));

function density(value) {
  return value < 0.01 ? `${number(value * 1000, { maximumSignificantDigits: 3 })} g/L` : `${number(value, { maximumSignificantDigits: 4 })} g/cm³`;
}

export function createElements(root, elements, showMinerals) {
  let table, tiles, legend, sheet, popup = null;
  let open = null, query = '', category = null;

  function details(e) {
    const shells = e.shells.split('-').map(Number);
    const fact = (label, value, size = '') => value ? el('div', { class: `fact ${size}` }, el('dt', {}, label), el('dd', {}, value)) : null;
    const sublimes = e.melting === 'sublimes';
    const neutrons = e.isotope - e.number;

    return el('div', { class: 'element-details' },
      el('button', { class: 'round element-close', type: 'button', 'aria-label': t('close'), onclick: () => select(null) }, icon(CLOSE)),
      el('div', { class: 'element-main' },
        el('div', { class: 'nuclide', 'aria-hidden': 'true' },
          el('span', { class: 'nuclide-numbers' }, el('span', {}, e.isotope), el('span', {}, String(e.number))), e.symbol),
        el('h1', { class: pick(e).length > 11 ? 'long' : '' }, pick(e)),
        el('p', {}, pick(e.category)),
        shellDiagram(shells),
        el('p', { class: 'shells' }, `${t('shells')}: ${shells.join(', ')}`)),
      el('div', { class: 'element-facts' },
        el('dl', {},
          fact(t('atomicNumber'), String(e.number)),
          fact(t('mass'), e.mass.startsWith('[') ? `${e.mass} u` : `${number(e.mass)} u`),
          fact(t('en'), e.en ? number(e.en, { minimumFractionDigits: 1 }) : '–', 'first'),
          fact(t('oxidation'), e.oxidation.split(' ').filter(Boolean).map(signed).join(', '), 'half'),
          fact(t('config'), configuration(e.config), 'full'),
          fact(t('atom', `${e.symbol}-${e.isotope}`), t('particles', e.number, neutrons, e.number), 'full'),
          sublimes ? null : fact(t('melting'), e.melting && celsius(e.melting)),
          fact(t(sublimes ? 'sublimes' : 'boiling'), e.boiling && celsius(e.boiling)),
          fact(t('density'), e.density && density(Number(e.density)))),
        e.minerals.length ? el('div', { class: 'element-minerals' },
          el('span', {}, t('inMinerals')),
          el('button', { class: 'pill', type: 'button', onclick: () => showMinerals(e.symbol) }, t('minerals', e.minerals.length)),
          el('p', {}, e.minerals.slice(0, 6).map(m => pick(m)).join(', ') + (e.minerals.length > 6 ? ' …' : ''))) : null));
  }

  /** Centers the open tile on its element, but keeps it inside the view. */
  function place(node, tile) {
    const base = root.getBoundingClientRect(), from = tile.node.getBoundingClientRect();
    const width = Math.min(680, base.width - 40), height = Math.min(430, base.height);
    const clamp = (value, max) => Math.max(0, Math.min(value, max));
    const left = clamp(from.left - base.left + from.width / 2 - width / 2, base.width - width);
    const top = clamp(from.top - base.top + from.height / 2 - height / 2, base.height - height);
    Object.assign(node.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
    const x = from.left - base.left - left, y = from.top - base.top - top;
    return { x, y, right: width - x - from.width, bottom: height - y - from.height };
  }

  /** Grows from the tile (or shrinks back into it) by clipping, so nothing in the table moves. */
  function animate(popup, inset, closing) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { if (closing) popup.remove(); return; }
    const timing = { ...GROW, duration: closing ? 280 : GROW.duration, direction: closing ? 'reverse' : 'normal' };
    const clip = (grow, radius) => `inset(${[inset.y, inset.right, inset.bottom, inset.x].map(v => `${v - grow}px`).join(' ')} round ${radius}px)`;
    popup.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
    const [body] = popup.children;
    const main = popup.animate({ clipPath: [clip(MARGIN, 12 + MARGIN), `inset(0px round ${26 + MARGIN}px)`] }, timing);
    body.animate({ clipPath: [clip(0, 12), `inset(${MARGIN}px round 26px)`] }, timing);
    body.firstChild.animate({ opacity: [0, 0, 1] }, timing);
    if (closing) main.finished.then(() => popup.remove(), () => {});
  }

  function update() {
    const found = query ? new Set(searchElements(elements, query)) : null;
    root.classList.toggle('has-open', Boolean(open));
    for (const { element, node, button } of tiles) {
      node.classList.toggle('open', element === open);
      node.classList.toggle('dim', element !== open && ((found && !found.has(element)) || (category !== null && element.category !== category)));
      button.setAttribute('aria-expanded', element === open);
    }
    for (const button of legend.children) button.setAttribute('aria-pressed', button.category === category);
  }

  function closePopup() {
    if (!popup) return;
    popup.node.inert = true;
    popup.node.classList.add('closing');
    animate(popup.node, place(popup.node, popup.tile), true);
    popup = null;
  }

  function select(element) {
    const previous = tiles.find(tile => tile.element === open);
    const next = tiles.find(tile => tile.element === element);
    open = element;
    closePopup();
    if (next && !phone.matches) {
      const node = el('div', { class: 'element-popup', style: { '--color': element.category.color } }, el('div', { class: 'element-body' }, details(element)));
      root.append(node);
      animate(node, place(node, next), false);
      popup = { node, tile: next };
    }
    if (previous && !next) previous.button.focus({ preventScroll: true });
    sheet.inert = !element;
    if (element && phone.matches) {
      sheet.style.setProperty('--color', element.category.color);
      sheet.replaceChildren(details(element));
    } else if (!phone.matches) sheet.replaceChildren(); // on the phone the content stays while the sheet slides out
    update();
    if (next && phone.matches) next.node.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }

  function build() {
    const selected = open;
    open = popup = null;
    tiles = elements.map(element => {
      const { row, column } = position(element);
      const button = el('button', { class: 'element-closed', type: 'button', 'aria-label': `${pick(element)}, ${element.symbol}`, title: pick(element), onclick: () => select(element === open ? null : element) },
        el('span', { class: 'element-number' }, String(element.number)), el('span', { class: 'element-symbol' }, element.symbol));
      const node = el('div', { class: 'element', style: { '--color': element.category.color, 'grid-row': row + 1, 'grid-column': column + 1 } }, button);
      return { element, node, button };
    });
    legend = el('div', { class: 'legend' }, ...ELEMENT_CATEGORIES.map(item => {
      const button = el('button', { type: 'button', style: { '--color': item.color }, onclick: () => { category = category === item ? null : item; update(); } }, pick(item));
      button.category = item;
      return button;
    }));
    const placeholder = (row, text) => el('div', { class: 'element-range', style: { 'grid-row': row + 1, 'grid-column': 4 } }, text);
    const groups = GROUPS.map(([text, column, span, period]) =>
      el('span', { class: 'group-label', title: t('group', span > 1 ? `${column}–${column + span - 1}` : column), style: { 'grid-row': period, 'grid-column': `${column + 1} / span ${span}` } }, text));
    const periods = PERIODS.map((text, i) => el('span', { class: 'period-label', title: t('period', i + 1), style: { 'grid-row': i + 2, 'grid-column': 1 } }, text));
    table = el('div', { class: 'ptable' }, legend, ...groups, ...periods, placeholder(6, '57–71'), placeholder(7, '89–103'), ...tiles.map(tile => tile.node));
    sheet = el('div', { class: 'element-sheet' });
    root.replaceChildren(el('div', { class: 'ptable-scroll', onclick: event => { if (open && !event.target.closest('button')) select(null); } }, table), sheet);
    select(selected);
  }
  build();

  new ResizeObserver(() => { if (popup && !root.hidden) place(popup.node, popup.tile); }).observe(root);
  phone.addEventListener('change', () => select(open));
  document.addEventListener('keydown', event => {
    if (root.hidden || !open || event.ctrlKey || event.metaKey || event.altKey || event.target.tagName === 'INPUT') return;
    if (event.key === 'Escape') select(null);
    else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') select(elements[open.number - 1 + (event.key === 'ArrowRight' ? 1 : -1)] ?? open);
  });

  return {
    translate: build,
    filter(value) { query = value.trim(); update(); },
    openMatch() {
      const found = query ? searchElements(elements, query) : [];
      if (found.length) select(found[0]);
    },
  };
}
