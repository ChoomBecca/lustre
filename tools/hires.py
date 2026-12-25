#!/usr/bin/env python3
"""Collect large originals and candidates in _new/, without touching photos/.

  python3 tools/hires.py                                 originals of the good photos, previews for the weak ones
  python3 tools/hires.py pyrite beryl                    previews for these minerals
  python3 tools/hires.py chosen                          originals of the selection in _new/chosen.json
  python3 tools/hires.py "pyrope=File:Name.jpg" ...      the original of a chosen file
"""
import json
import re
import sys
import time
import urllib.error
import urllib.parse

import photos

photos.PAUSE = 0.5
NEW = photos.ROOT / '_new'
FULL, PREVIEWS = NEW / 'full', NEW / 'previews'
WIDTH = 3840
PER_MINERAL = 24
# Too small or not typical enough: look for something better.
WEAK = '''anorthite forsterite fayalite orthopyroxene hedenbergite hornblende nepheline leucite chlorite sillimanite graphite
sodalite staurolite pyrope garnet spessartine uvarovite sylvite ilmenite zircon serpentine wurtzite marcasite uraninite boracite
ulexite whewellite muscovite andalusite'''.split()
# Further categories, and words in the title that promise the typical look.
MORE = {
    'pyrite': (['Pyrite crystals', 'Cubic pyrite', 'Pyrite cubes', 'Pyrite from Navajún'], r'cub|navaj|crystal|cristal'),
    'diamond': (['Rough diamonds', 'Diamond crystals', 'Raw diamonds', 'Uncut diamonds'], r'octa|rough|crystal|brut|kimberl'),
    'beryl': (['Aquamarine', 'Emerald', 'Aquamarine crystals', 'Emerald crystals', 'Heliodor'], r'aqua|aigue|emerald|emeraud|smaragd|heliodor'),
    'magnetite': (['Magnetite crystals'], r'octa|crystal|cristal'),
    'galena': (['Galena crystals'], r'cub|crystal|cristal|joplin|sweetwater'),
    'grossular': (['Tsavorite', 'Hessonite', 'Grossular'], r'tsavor|hesson|vert|green|jeffrey|asbestos'),
    'apatite': (['Fluorapatite', 'Apatite-(CaF)', 'Apatite crystals'], r'crystal|cristal|durango|cerro|panasqueira'),
    'hematite': (['Specularite', 'Kidney ore', 'Botryoidal hematite', 'Hematite crystals'], r'kidney|botry|specular|glaskopf|elba|oligiste|mamel'),
    'goethite': (['Botryoidal goethite', 'Goethite crystals'], r'botry|glaskopf|mamel|stalact|iris|crystal'),
    'copper': (['Native copper', 'Copper crystals', 'Copper minerals'], r'native|natif|crystal|keweenaw|michigan'),
    'silver': (['Native silver', 'Silver crystals'], r'native|natif|crystal|wire|kongsberg|freiberg|imiter'),
    'gold': (['Native gold', 'Gold nuggets', 'Gold crystals'], r'native|natif|nugget|pepite|crystal|quartz'),
    'platinum': (['Native platinum', 'Platinum nuggets', 'Platinum minerals', 'Isoferroplatinum', 'Tetraferroplatinum'], r'native|natif|nugget|pepite|crystal|konder|ferroplatin'),
    'plagioclase': (['Plagioclase', 'Labradorite', 'Oligoclase', 'Andesine', 'Labradorite (mineral)'], r'labrador|oligoclas|andesin|twin'),
    'sanidine': (['Sanidine'], r'sanidin'),
    'hauyne': (['Haüyne', 'Hauyne', 'Haüynite'], r'ha[uü]yn|mendig|eifel|laach'),
    'augite': (['Augite', 'Augite crystals'], r'augit'),
    'omphacite': (['Omphacite', 'Eclogite'], r'omphac|eclogit|eklogit'),
    'actinolite': (['Actinolite'], r'actinolit'),
    'tremolite': (['Tremolite'], r'tremolit'),
    'glaucophane': (['Glaucophane', 'Blueschist'], r'glaucophan'),
    'arfvedsonite': (['Arfvedsonite'], r'arfvedson'),
    'anthophyllite': (['Anthophyllite'], r'anthophyll'),
    'talc': (['Talc', 'Soapstone'], r'talc|steatit'),
    'topaz': (['Topaz', 'Topaz crystals', 'Imperial topaz'], r'crystal|cristal|topaze'),
    'kaolinite': (['Kaolinite', 'Kaolin'], r'kaolin'),
    'montmorillonite': (['Montmorillonite', 'Bentonite'], r'montmor|benton'),
    'zoisite': (['Zoisite', 'Thulite', 'Tanzanite'], r'zoisit|tanzanit|thulit'),
    'cordierite': (['Cordierite', 'Iolite'], r'cordierit|iolit'),
    'tourmaline': (['Schorl', 'Tourmaline', 'Black tourmaline'], r'schorl|noire'),
    'titanite': (['Titanite', 'Sphene'], r'titanit|sph[eè]ne'),
    'carnallite': (['Carnallite'], r'carnallit'),
    'jadeite': (['Jadeite', 'Jadeite (mineral)'], r'jadeit|jade[iï]te'),
    'bastnasite': (['Bastnäsite', 'Bastnäsite-(Ce)', 'Bastnasite', 'Bastnasite-(Ce)'], r'crystal|cristal|zagi|bastna'),
    'cristobalite': (['Cristobalite', 'Snowflake obsidian'], r'cristobalit'),
    'coesite': (['Coesite'], r'coesit'),
    'stishovite': (['Stishovite'], r'stishovit'),
    'vaterite': (['Vaterite'], r'vaterit'),
    'fluorapatite': (['Fluorapatite', 'Apatite-(CaF)'], r'fluorapatit|apatite-\(caf'),
}
# Hardly photographed: take smaller pictures as well.
RARE = {'vaterite', 'cristobalite', 'coesite', 'stishovite', 'bastnasite', 'platinum', 'hauyne', 'omphacite', 'glaucophane', 'arfvedsonite', 'anthophyllite', 'montmorillonite', 'carnallite', 'kaolinite', 'jadeite', 'sanidine'}
UNWANTED = re.compile(photos.UNWANTED.pattern.replace(r'museum|\bcoll\b|exhibit|display|', '').replace('sample|', '').replace('pegmatit|', '') + r'|\bford\b|f-?150|\bcar\b|\bbars?\b|catalyst', re.I)


def category(name, contact=None):
    files, below = [], []
    answer = photos.ask(contact, {'action': 'query', 'format': 'json', 'formatversion': 2, 'list': 'categorymembers',
                                  'cmtitle': f'Category:{name}', 'cmtype': 'file|subcat', 'cmlimit': 500})
    for page in answer['query']['categorymembers']:
        (below if page['ns'] == 14 else files).append(page['title'])
    time.sleep(photos.PAUSE)
    return files, below


def find(row):
    terms = [*photos.TERMS.get(row['id'], [row['name'].lower()]), *photos.OTHER_NAMES.get(row['id'], [])]
    has_term = lambda title: any(term in photos.fold(title) for term in terms)
    titles = []
    for term in terms[:3]:
        files, below = category(term.capitalize())
        titles += files
        for name in [name for name in below if has_term(name) and not UNWANTED.search(name)][:6]:
            titles += category(name.partition(':')[2])[0]
    extra, typical = MORE.get(row['id'], ([], r'(?!)'))
    for name in extra:
        titles += category(name)[0]
    for account in photos.ACCOUNTS['descouens'] + photos.ACCOUNTS['gery']:
        titles += [name for name in photos.uploads(account, None) if has_term(name)]
    titles = [t for t in dict.fromkeys(titles) if re.search(r'\.jpe?g$', t, re.I) and not UNWANTED.search(re.sub(photos.IGNORED, ' ', photos.fold(t)))]
    typical = re.compile(typical, re.I)
    titles.sort(key=lambda title: (not typical.search(photos.fold(title)), not has_term(title)))
    photos.WIDTH, hits = 500, []
    for start in range(0, min(len(titles), 400), 40):
        hits += photos.query(None, 4, titles='|'.join(titles[start:start + 40]))
        time.sleep(photos.PAUSE)

    def points(hit):
        size = max(hit['width'], hit['height'])
        author = photos.fold(hit['photo_credit'])
        return (min(size, 4000) / 1000 + 2 * has_term(hit['title']) + 3 * bool(typical.search(photos.fold(hit['title']))) + 2 * ('descouens' in author) + ('gery' in author)
                - 2 * len(set(photos.OTHER_MINERAL.findall(photos.fold(hit['title']))) - set(terms)))
    long, short = (700, 450) if row['id'] in RARE else (1600, 1000)
    hits = [hit for hit in hits if max(hit['width'], hit['height']) >= long and min(hit['width'], hit['height']) >= short]
    best, count = [], {}
    for hit in sorted(hits, key=points, reverse=True):
        count[hit['photo_credit']] = count.get(hit['photo_credit'], 0) + 1
        if count[hit['photo_credit']] <= 5:
            best.append(hit)
    return best[:PER_MINERAL]


def previews(row):
    folder = PREVIEWS / row['id']
    if (folder / 'list.json').exists():
        return 'already there'
    found = find(row)
    folder.mkdir(parents=True, exist_ok=True)
    for number, hit in enumerate(found, 1):
        (folder / f'{number:02}.jpg').write_bytes(photos.request(hit['image'], None))
        time.sleep(photos.PAUSE)
    (folder / 'list.json').write_text(json.dumps(found, ensure_ascii=False, indent=1), encoding='utf-8')
    return f'{len(found)} candidates'


def original(row, name):
    target, note = FULL / f"{row['id']}.jpg", FULL / f"{row['id']}.json"
    if target.exists() and note.exists() and json.loads(note.read_text(encoding='utf-8')).get('wanted') == name:
        return 'already there'
    photos.WIDTH = WIDTH
    hit = photos.by_link(name, None)
    data = photos.request(hit['image'], None)
    if not data.startswith(b'\xff\xd8'):
        raise RuntimeError('the download is not a JPG')
    target.write_bytes(data)
    note.write_text(json.dumps({**hit, 'wanted': name}, ensure_ascii=False, indent=1), encoding='utf-8')
    return f"{hit['width']} x {hit['height']}"


def main():
    FULL.mkdir(parents=True, exist_ok=True)
    rows = photos.load()[0]
    if sys.argv[1:] == ['chosen']:
        chosen = json.loads((NEW / 'chosen.json').read_text(encoding='utf-8'))
    else:
        chosen = dict(item.partition('=')[::2] for item in sys.argv[1:])
    unknown = set(chosen) - {row['id'] for row in rows}
    if unknown:
        sys.exit(f'Not in data/minerals.csv: {", ".join(unknown)}')
    jobs = [(row, chosen.get(row['id'])) for row in rows if not chosen or row['id'] in chosen]
    failed = []
    for number, (row, name) in enumerate(jobs, 1):
        try:
            if name or (not chosen and row['id'] not in WEAK):
                result = original(row, name or row['photo_source'])
            else:
                result = previews(row)
            print(f"[{number}/{len(jobs)}] {row['name']}: {result}", flush=True)
        except (RuntimeError, OSError, ValueError, KeyError) as error:
            failed.append(row['id'])
            print(f"[{number}/{len(jobs)}] {row['name']}: {error}", flush=True)
        time.sleep(photos.PAUSE)
    print(f'\nMissing: {" ".join(failed)}. Run the same command again.' if failed else '\nDone.')


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        print('\nStopped. Run the command again to continue.')
