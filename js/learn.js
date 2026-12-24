import { MODES } from './config.js';
import { el } from './dom.js';
import { pick, t } from './i18n.js';

export function createLearn(root, decks, startDeck) {
  const settings = { mode: 0, shuffle: false };
  let open = 0;
  let board, items;

  function createDeck(deck, index) {
    const hint = el('span');
    const modes = MODES.map((mode, i) =>
      el('button', { class: 'pill', type: 'button', onclick: () => { settings.mode = i; update(); } }, pick(mode)));
    const shuffle = el('button', { class: 'check', type: 'button', onclick: () => { settings.shuffle = !settings.shuffle; update(); } }, t('shuffle'));

    const closed = el('button', { class: 'deck-closed', type: 'button', onclick: () => { open = index; update(); } },
      el('span', { class: 'deck-title' }, pick(deck)), el('span', {}, t('cards', deck.minerals.length)));

    const start = el('button', { class: 'pill start', type: 'button', onclick: () => startDeck(deck, settings) }, t('start', deck.minerals.length));
    start.disabled = !deck.minerals.length;

    const panel = el('div', { class: 'deck-open' },
      el('div', { class: 'deck-head' }, el('h1', { class: pick(deck).length > 12 ? 'long' : '' }, pick(deck)), el('p', {}, pick(deck, 'note'))),
      el('div', { class: 'deck-controls' },
        el('div', { class: 'deck-options' }, hint, shuffle),
        el('div', { class: 'deck-buttons' }, el('div', { class: 'modes', role: 'group', 'aria-label': t('front') }, ...modes), start)));

    const node = el('section', { class: 'deck', style: { '--color': deck.color } }, closed, panel);
    return { node, closed, panel, hint, modes, shuffle };
  }

  function update() {
    board.classList.toggle('wide-open', open >= 3);
    items.forEach((item, i) => {
      item.node.classList.toggle('open', i === open);
      item.closed.inert = i === open;
      item.panel.inert = i !== open;
      item.hint.textContent = pick(MODES[settings.mode], 'hint');
      item.modes.forEach((button, m) => button.setAttribute('aria-pressed', m === settings.mode));
      item.shuffle.setAttribute('aria-pressed', settings.shuffle);
    });
  }

  function build() {
    items = decks.map(createDeck);
    const nodes = items.map(item => item.node);
    board = el('div', { class: 'decks' },
      el('div', { class: 'deck-row' }, ...nodes.slice(0, 3)),
      el('div', { class: 'deck-row wide' }, ...nodes.slice(3)));
    update();
    root.replaceChildren(board);
  }
  build();

  return { translate: build };
}
