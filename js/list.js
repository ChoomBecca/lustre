import { search } from './data.js';
import { credit, el, formula, photo } from './dom.js';
import { pick, t } from './i18n.js';

function perRow(count) {
  if (count <= 5) return count;
  return count <= 10 ? Math.ceil(count / 2) : 6;
}

function createTile(m) {
  const label = el('span', { class: 'tile-label' },
    el('span', { class: 'tile-name' }, pick(m)),
    el('span', { class: 'tile-details' },
      formula(m.formula),
      el('span', {}, t('place', pick(m.classInfo), pick(m.deckInfo))),
      m.twins.length ? el('span', {}, t('twins', m.twins.map(twin => pick(twin)))) : null,
      credit(m, { links: false })));
  const tile = el('button', { class: 'tile', type: 'button', 'aria-expanded': 'false', 'data-id': m.id, style: { '--color': m.color, '--text': m.textColor } }, label);
  const image = photo(m, () => tile.classList.remove('has-photo'));
  if (image) { tile.classList.add('has-photo'); tile.prepend(image); }
  return tile;
}

function createTiles(minerals, onToggle) {
  const box = el('div', { class: 'tiles' });
  const size = perRow(minerals.length);
  for (let i = 0; i < minerals.length; i += size) {
    box.append(el('div', { class: 'tile-row' }, ...minerals.slice(i, i + size).map(createTile)));
  }
  box.addEventListener('click', event => {
    const tile = event.target.closest('.tile');
    if (!tile) return;
    const opening = !tile.classList.contains('open');
    for (const open of box.querySelectorAll('.open')) open.classList.remove('open');
    for (const other of box.querySelectorAll('.tile')) other.setAttribute('aria-expanded', opening && other === tile);
    if (opening) { tile.classList.add('open'); tile.parentElement.classList.add('open'); }
    onToggle();
    if (opening) setTimeout(() => tile.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 50);
  });
  return box;
}

/** onToggle is called with the id of the open mineral, or an empty string. */
export function createList(root, minerals, classes, clearSearch, onToggle) {
  const results = el('div', { class: 'results' });
  let open = 0, query = '';

  let items;

  const openId = () => root.querySelector('.tile.open')?.dataset.id ?? '';
  const toggled = () => onToggle(openId());

  const createClass = (group, index) => {
    const count = t('minerals', group.minerals.length);
    const button = el('button', { class: 'class-button', type: 'button', onclick: () => select(index) },
      el('span', { class: 'class-name' }, pick(group)), el('span', { class: 'class-count' }, count));
    const body = el('div', { class: 'class-body' });
    return { group, button, body, node: el('section', { class: 'class', style: { '--color': group.color } }, button, body) };
  };

  function build() {
    items = classes.map(createClass);
    root.replaceChildren(el('div', { class: 'classes' }, ...items.map(item => item.node)), results);
    render();
  }

  function select(index) {
    open = index;
    if (query) clearSearch();
    else { render(); toggled(); }
  }

  function render() {
    root.classList.toggle('searching', Boolean(query));
    items.forEach((item, i) => {
      const active = !query && i === open;
      item.node.classList.toggle('open', active);
      item.button.setAttribute('aria-expanded', active);
      item.body.replaceChildren(...(active ? [createTiles(item.group.minerals, toggled)] : []));
    });
    if (!query) { results.replaceChildren(); return; }
    const found = search(minerals, query);
    results.replaceChildren(found.length ? createTiles(found, toggled) : el('p', {}, t('noMatch')));
  }
  build();

  return {
    translate: build,
    openId,
    show(id) {
      const mineral = minerals.find(m => m.id === id);
      if (!mineral || openId() === id) return;
      const tile = () => root.querySelector(`.tile[data-id="${id}"]`);
      if (!tile()) select(classes.indexOf(mineral.classInfo));
      tile().click();
    },
    filter(value) {
      if (value.trim() === query) return;
      query = value.trim();
      render();
      toggled();
    },
  };
}
