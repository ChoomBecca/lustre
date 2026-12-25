import { t } from './i18n.js';

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') node.className = value;
    else if (key === 'style') for (const [name, v] of Object.entries(value)) node.style.setProperty(name, v);
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (value !== false && value != null) node.setAttribute(key, value);
  }
  node.append(...children.filter(child => child != null && child !== ''));
  return node;
}

export function icon(path) {
  const box = document.createElement('span');
  box.className = 'icon';
  box.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
  return box;
}

export function formula(text) {
  const node = el('span', { class: 'formula' });
  for (const part of text.split(/(?<=[A-Za-z)\]⁺])(\d+(?:\.\d+)?)/)) {
    if (part) node.append(/^[\d.]+$/.test(part) ? el('sub', {}, part) : part);
  }
  return node;
}

const photoUrl = (mineral, folder = '') => `photos/${folder}${encodeURIComponent(mineral.photo)}`;

// Decoded in advance and kept, so a large photo does not hold up the animation.
const ready = new Map();

export function preload(mineral) {
  if (!mineral.photo || ready.has(mineral.photo)) return;
  const image = new Image();
  image.src = photoUrl(mineral);
  image.decode().catch(() => {});
  ready.set(mineral.photo, image);
  if (ready.size > 4) ready.delete(ready.keys().next().value);
}

export function photo(mineral, onMissing, now = false) {
  if (!mineral.photo) return null;
  let small = !now;
  const image = el('img', { class: 'photo', src: photoUrl(mineral, small ? 'small/' : ''), alt: '', decoding: now ? 'sync' : 'async', loading: now ? 'eager' : 'lazy' });
  image.addEventListener('error', () => {
    if (small) { small = false; image.src = photoUrl(mineral); return; }
    console.warn(`Photo not found: photos/${mineral.photo}`);
    mineral.photo = '';
    if (!image.isConnected) return;
    image.remove();
    onMissing?.();
  });
  return image;
}

function licenseUrl(name) {
  if (/^CC0/.test(name)) return 'https://creativecommons.org/publicdomain/zero/1.0/';
  const [, type, version, country] = name.match(/^CC (BY(?:-SA)?) (\d\.\d)(?: ([a-z]{2}))?$/) ?? [];
  return type ? `https://creativecommons.org/licenses/${type.toLowerCase()}/${version}/${country ? `${country}/` : ''}` : '';
}

export function credit(mineral, { links = true } = {}) {
  if (!mineral.photo || !mineral.photo_credit) return null;
  const part = (text, url) => links && /^https:/.test(url ?? '') ? el('a', { href: url, target: '_blank', rel: 'noopener' }, text) : text;
  const license = mineral.photo_license;
  return el('span', { class: 'credit' }, t('photo'), part(mineral.photo_credit, mineral.photo_source),
    license ? ', ' : null, license ? part(license, licenseUrl(license)) : null);
}
