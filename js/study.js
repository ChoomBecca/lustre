import { MODES } from './config.js';
import { credit, el, formula, icon, photo, preload } from './dom.js';
import { pick, t } from './i18n.js';

const LEFT = 'm15 18-6-6 6-6';
const RIGHT = 'm9 18 6-6-6-6';
const REVEAL_MS = 650;
const SLIDE_MS = 520;
const EASING = 'cubic-bezier(0.4, 0, 0.15, 1)';
const CLOSE = 'M18 6 6 18M6 6l12 12';

function shuffled(list) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createStudy(root, close) {
  let deck, mode, cards = [], index = 0, revealed = false;

  const count = el('span', { class: 'badge' });
  const front = el('div', { class: 'card-content' });
  const answer = el('section', { class: 'answer', 'aria-live': 'polite' });
  const action = el('button', { class: 'round action', type: 'button', onclick: () => revealed ? step(1) : reveal() });
  const roundButton = (path, onclick) => el('button', { class: 'round', type: 'button', onclick }, icon(path));
  const back = roundButton(CLOSE, close);
  const previous = roundButton(LEFT, () => step(-1));
  const next = roundButton(RIGHT, () => step(1));
  const card = el('section', { class: 'card' }, el('header', { class: 'card-head' }, back, count), front);
  const controls = el('div', { class: 'controls' }, previous, action, next);
  root.append(card, answer, controls);

  const text = {
    name: m => el('h1', { class: pick(m).length > 11 ? 'long' : '' }, pick(m)),
    formula: m => el('p', { class: m.formula.length > 22 ? 'long' : '' }, formula(m.formula)),
  };

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let running = [];

  function settle() {
    running.forEach(animation => animation.cancel());
    running = [];
    root.querySelectorAll('.leaving, .shrinking').forEach(node => node.remove());
    card.style.opacity = '';
  }

  function floatingCopy(node, name) {
    const base = root.getBoundingClientRect();
    const box = node.getBoundingClientRect();
    const copy = node.cloneNode(true);
    copy.classList.add(name);
    copy.inert = true;
    copy.removeAttribute('aria-live');
    Object.assign(copy.style, { left: `${box.left - base.left}px`, top: `${box.top - base.top}px`, width: `${box.width}px`, height: `${box.height}px` });
    return copy;
  }

  // The layout switches at once. What moves is a copy of the card, using only transform and
  // clip-path, so the browser never has to lay out the page or resample the photo while it runs.
  function reveal() {
    settle();
    const from = card.getBoundingClientRect();
    const controlsFrom = controls.getBoundingClientRect();
    const copy = reducedMotion.matches ? null : floatingCopy(card, 'shrinking');
    revealed = true;
    render();
    if (!copy) return;

    const to = card.getBoundingClientRect();
    const dx = from.width - to.width;
    const dy = from.height - to.height;
    const timing = { duration: REVEAL_MS, easing: EASING, fill: 'both' };
    const move = (node, x, y) => running.push(node.animate({ transform: [`translate(${x}px, ${y}px)`, 'none'] }, timing));
    const radius = getComputedStyle(card).borderRadius;

    root.append(copy);
    card.style.opacity = 0;
    const main = copy.animate({ clipPath: [`inset(0 0 0 0 round ${radius})`, `inset(0 ${dx}px ${dy}px 0 round ${radius})`] }, timing);
    running.push(main);

    const image = copy.querySelector('.photo');
    const { naturalWidth: width, naturalHeight: height } = front.querySelector('.photo') ?? {};
    if (image && width) {
      const before = Math.max(from.width / width, from.height / height);
      const after = Math.max(to.width / width, to.height / height);
      const place = (box, scale) => `translate(${(box.width - width * scale) / 2}px, ${(box.height - height * scale) / 2}px) scale(${scale / before})`;
      Object.assign(image.style, { left: 0, top: 0, width: `${width * before}px`, height: `${height * before}px`, transformOrigin: '0 0', willChange: 'transform' });
      running.push(image.animate({ transform: [place(from, before), place(to, after)] }, timing));
    } else if (dy) {
      running.push(copy.querySelector('.card-content').animate({ transform: ['none', `translateY(${-dy / 2}px)`] }, timing));
    }
    running.push(copy.querySelector('.badge').animate({ transform: ['none', `translateX(${-dx}px)`] }, timing));

    for (const part of answer.children) move(part, dx, dy);
    const controlsTo = controls.getBoundingClientRect();
    move(controls, (controlsFrom.width - controlsTo.width) / 2, 0);
    main.finished.then(settle, () => {});
  }

  function step(direction) {
    settle();
    const copies = reducedMotion.matches ? [] : (revealed ? [card, answer] : [card]).map(node => floatingCopy(node, 'leaving'));
    const controlsWidth = controls.getBoundingClientRect().width;
    index = (index + direction + cards.length) % cards.length;
    revealed = false;
    render();
    if (!copies.length) return;

    const timing = { duration: SLIDE_MS, easing: EASING, fill: 'both' };
    const distance = direction * (root.getBoundingClientRect().width + 20);
    root.append(...copies);
    for (const copy of copies) running.push(copy.animate({ transform: ['none', `translateX(${-distance}px)`] }, timing));
    const shift = (controlsWidth - controls.getBoundingClientRect().width) / 2;
    running.push(controls.animate({ transform: [`translateX(${shift}px)`, 'none'] }, timing));
    const main = card.animate({ transform: [`translateX(${distance}px)`, 'none'] }, timing);
    running.push(main);
    main.finished.then(settle, () => {});
  }

  function render() {
    const m = cards[index];
    const byPhoto = mode.front.includes('photo');

    root.classList.toggle('revealed', revealed);
    count.textContent = t('progress', pick(deck), index + 1, cards.length);
    action.textContent = t(revealed ? 'next' : 'show');

    if (!revealed || !front.hasChildNodes()) {
      const background = () => card.style.setProperty('--color', !byPhoto ? deck.color : m.photo ? '#000' : m.color);
      background();
      card.style.setProperty('--text', byPhoto ? m.textColor : '#ffffff');
      const missing = () => el('span', { class: 'missing' }, t('noPhoto'));
      front.replaceChildren(...mode.front.map(field =>
        field === 'photo' ? photo(m, () => { front.replaceChildren(missing()); background(); }, true) ?? missing() : text[field](m)));
    }

    if (!revealed) {
      preload(cards[(index + 1) % cards.length]);
      preload(cards.at(index - 1));
      answer.replaceChildren();
      return;
    }
    answer.replaceChildren(
      ...(mode.back.includes('photo') ? [el('div', { class: 'answer-photo', style: { '--color': m.photo ? '#000' : m.color } }, photo(m, null, true))] : []),
      el('div', { class: 'answer-text' },
        ...mode.back.filter(field => field !== 'photo').map(field => text[field](m)),
        el('p', { class: 'meta' }, pick(m.classInfo)),
        m.twins.length ? el('p', { class: 'meta' }, t('twins', m.twins.map(twin => pick(twin)))) : null,
        credit(m)));
  }

  document.addEventListener('keydown', event => {
    if (root.hidden || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'ArrowRight') step(1);
    else if (event.key === 'ArrowLeft') step(-1);
    else if (event.key === 'Escape') close();
    else if (event.key === ' ' && event.target.tagName !== 'BUTTON') { event.preventDefault(); action.click(); }
  });

  let touch = null;
  root.addEventListener('touchstart', event => {
    const { clientX: x, clientY: y } = event.touches[0];
    const atEdge = x < 24 || x > innerWidth - 24;
    touch = event.touches.length === 1 && !atEdge && !event.target.closest('button') ? { x, y } : null;
  }, { passive: true });
  root.addEventListener('touchend', event => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.x;
    const dy = event.changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  });
  root.addEventListener('touchcancel', () => { touch = null; });

  return {
    ready: () => cards.length > 0,
    start(nextDeck, settings) {
      settle();
      deck = nextDeck;
      mode = MODES[settings.mode];
      cards = settings.shuffle ? shuffled(deck.minerals) : deck.minerals;
      index = 0;
      revealed = false;
      back.setAttribute('aria-label', t('back'));
      previous.setAttribute('aria-label', t('previous'));
      next.setAttribute('aria-label', t('next'));
      render();
    },
    focus: () => action.focus({ preventScroll: true }),
  };
}
