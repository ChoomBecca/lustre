import { REPO_URL } from './config.js';
import { loadData } from './data.js';
import { createElements } from './elements.js';
import { createIdentify } from './identify.js';
import { LANGUAGES, language, setLanguage, t } from './i18n.js';
import { createLearn } from './learn.js';
import { createList } from './list.js';
import { createStudy } from './study.js';

const $ = id => document.getElementById(id);
const views = ['learn', 'study', 'list', 'elements', 'identify'];

function repoUrl() {
  if (REPO_URL) return REPO_URL;
  const user = location.hostname.match(/^(.+)\.github\.io$/)?.[1];
  const name = location.pathname.split('/')[1];
  return user && name ? `https://github.com/${user}/${name}` : '';
}

function translatePage() {
  document.documentElement.lang = language();
  document.title = t('pageTitle');
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t(node.dataset.text);
  for (const node of document.querySelectorAll('[data-label]')) {
    node.setAttribute('aria-label', t(node.dataset.label));
    if (node.tagName === 'A') node.title = t(node.dataset.label);
  }
}

async function start() {
  const url = repoUrl();
  if (url) { $('repo').href = url; $('repo').hidden = false; }

  translatePage();
  const { minerals, elements, decks, classes } = await loadData();
  const input = $('search');

  const study = createStudy($('study'), () => { location.hash = '/learn'; });
  const learn = createLearn($('learn'), decks, (deck, settings) => { study.start(deck, settings); location.hash = '/study'; });
  const list = createList($('list'), minerals, classes, () => { input.value = ''; filter(); }, linkMineral);
  const table = createElements($('elements'), elements, symbol => {
    input.value = symbol;
    filter();
    location.hash = '/list';
  });

  const identify = createIdentify($('identify'), minerals);

  /** Keeps the address on the open mineral, so that it can be shared: #/list/quartz */
  function linkMineral(id) {
    if (/^#\/list(\/|$)/.test(location.hash)) history.replaceState(null, '', id ? `#/list/${id}` : '#/list');
  }

  function filter() {
    list.filter(input.value);
    table.filter(input.value);
  }

  const buttons = LANGUAGES.map(code => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = code.toUpperCase();
    button.addEventListener('click', () => {
      if (code === language()) return;
      setLanguage(code);
      markLanguage();
      translatePage();
      for (const view of [learn, list, table, identify]) view.translate();
      show();
    });
    return button;
  });
  const markLanguage = () => buttons.forEach((button, i) => button.setAttribute('aria-pressed', LANGUAGES[i] === language()));
  markLanguage();
  $('languages').append(...buttons);

  function show() {
    let [view, id] = location.hash.slice(2).split('/');
    if (!views.includes(view) || (view === 'study' && !study.ready())) view = 'learn';
    for (const id of views) $(id).hidden = id !== view;
    document.body.dataset.view = view;
    for (const link of document.querySelectorAll('.switch a')) {
      if (link.hash === `#/${view}`) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    if (view !== 'list' && view !== 'elements' && input.value && document.activeElement !== input) { input.value = ''; filter(); }
    input.placeholder = t(view === 'elements' ? 'searchElements' : 'searchHint');
    if (view === 'list') {
      if (id) list.show(id);
      linkMineral(list.openId());
    }
    if (view === 'study') study.focus();
  }

  input.addEventListener('input', () => {
    filter();
    if (input.value.trim() && !['list', 'elements'].includes(document.body.dataset.view)) location.hash = '/list';
  });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && document.body.dataset.view === 'elements') table.openMatch();
  });
  window.addEventListener('hashchange', show);
  show();
}

start().catch(error => {
  console.error(error);
  $('error').textContent = location.protocol === 'file:'
    ? t('needsServer')
    : t('failed');
  $('error').hidden = false;
});
