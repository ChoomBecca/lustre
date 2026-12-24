#!/usr/bin/env python3
"""Fetch mineral photos from Wikimedia Commons, including author and license.

  python3 tools/photos.py                      fill every mineral without a photo
  python3 tools/photos.py malachite azurite    replace with the next suggestion
  python3 tools/photos.py --by descouens       only this photographer, replaces everyone else's photos
  python3 tools/photos.py --by descouens,gery,lavinsky --dark
                                               first match in this order, only with a dark background
  python3 tools/photos.py "malachite=https://commons.wikimedia.org/wiki/File:Name.jpg"
"""
import argparse
import csv
import html
import io
import json
import re
import sys
import tempfile
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    Image = None

API = 'https://commons.wikimedia.org/w/api.php'
ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data' / 'minerals.csv'
PHOTOS = ROOT / 'photos'
SMALL = PHOTOS / 'small'  # for the list, the study cards show the large file
WIDTH = 1920  # Wikimedia only serves fixed widths: 500, 960, 1280, 1920, 3840
PAUSE = 1.0
COLUMNS = ['photo', 'photo_credit', 'photo_license', 'photo_source']

# Commons search terms where the card name alone finds too little or the wrong thing.
TERMS = {
    'k-feldspar': ['orthoclase', 'microcline'],
    'orthopyroxene': ['enstatite', 'orthopyroxene'],
    'chlorite': ['clinochlore', 'chlorite'],
    'apatite': ['fluorapatite', 'apatite'],
    'hornblende': ['hornblende', 'magnesio-hornblende', 'magnesiohornblende'],
    'baryte': ['baryte', 'barite'],
    'sulfur': ['sulfur', 'sulphur'],
}
# Further names, mostly French, for photographers who do not title their files in English.
OTHER_NAMES = {
    'k-feldspar': ['orthose', 'sanidine'], 'olivine': ['peridot', 'forsterite'], 'orthopyroxene': ['bronzite', 'hypersthene'],
    'garnet': ['grenat', 'almandine', 'almandin'], 'chlorite': ['chamosite'], 'andalusite': ['andalousite', 'chiastolite'],
    'kyanite': ['disthene', 'cyanite'], 'gypsum': ['gypse', 'selenite'], 'sphalerite': ['blende'], 'galena': ['galene'],
    'fluorite': ['fluorine'], 'staurolite': ['staurotide'], 'almandine': ['almandin'], 'grossular': ['grossulaire', 'hessonite'],
    'andradite': ['melanite', 'demantoide'], 'uvarovite': ['ouvarovite'], 'corundum': ['corindon'], 'baryte': ['barytine'],
    'serpentine': ['chrysotile', 'lizardite', 'antigorite'], 'diamond': ['diamant'], 'sulfur': ['soufre'],
    'arsenopyrite': ['mispickel'], 'uraninite': ['pechblende'], 'beryl': ['aigue-marine', 'aquamarine', 'emeraude'],
    'nepheline': ['nephelite'], 'hornblende': ['amphibole'],
}
# Commons accounts, so that --by can read the upload list instead of using the often overloaded search.
ACCOUNTS = {'descouens': ['Archaeodontosaurus'], 'gery': ['Géry PARENT', 'Parent Géry']}
# Descouens names the museum that owns the piece, which says nothing about the picture itself.
IGNORED = r'mus[ée]e?um\s+(de\s+)?toulouse|mhnt[\w.]*|coll(ection|\.)?\s+mus[ée]e?um\s*(de\s+)?(toulouse)?'
LICENSE = re.compile(r'^(CC BY(-SA)? \d\.\d( [a-z]{2})?|CC0( 1\.0)?|Public domain)$')
UNWANTED = re.compile(
    r'thin.?section|micrograph|microscop|\bsem\b|structure|diagram|spectr|\bxrd\b|unit.?cell|\bmap\b|^\w+ mine\b|quarry|'
    r'ring\b|necklace|jewel|pendant|brooch|vase|sculpture|statue|carving|bead|faceted|\bcut\b|cabochon|\bcab\b|tumbled|polished|egg\b|\bgem\b|velvet|stamp|'
    r'building|street|station|\buv\b|fluorescen|powder|pigment|locality|outcrop|model|drawing|logo|museum|\bcoll\b|exhibit|display|taill[ée]e?|synth|artificial|\bbeta\b|'
    r'shale|schist|gneiss|sandstone|\bsand\b|cemented|iron.formation|andesi|basalt|granit|pegmatit|amphibolit|diorit|gabbro|syenit|\bin matrix\b|banded|'
    r'landscape|mountain|haze|\bsky\b|\bsea\b|beach|lake|element|sample|bottle|colou?r\b', re.I)
OTHER_MINERAL = re.compile(r'(?<![^\W\d_])(?!white|site|suite|composite|opposite)[^\W\d_]{3,}ite(?![^\W\d_])')
COMPANIONS = {'orthoclase', 'microcline', 'feldspar', 'silver', 'argent', 'gold', 'copper', 'tourmaline', 'mica', 'topaz'}
PHOTOGRAPHERS = [('descouens', 3), ('lavinsky', 2), ('géry', 1)]


def request(url, contact, tries=5):
    agent = f'mineral-flashcards/1.0 ({contact or "personal study project"}) python-urllib'
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': agent}), timeout=60) as response:
                return response.read()
        except urllib.error.HTTPError as error:
            if error.code not in (429, 503) or attempt == tries - 1:
                raise
            wait = error.headers.get('Retry-After', '')
            seconds = max(int(wait) if wait.isdigit() else 0, 20 * 2 ** attempt)
            print(f'  Wikimedia asks for a break, going on in {seconds} s', flush=True)
            time.sleep(seconds * PAUSE)
        except OSError:  # connection dropped
            if attempt == tries - 1:
                raise
            time.sleep(5 * 2 ** attempt * PAUSE)


def plain(value):
    return ' '.join(html.unescape(re.sub(r'<[^>]+>', ' ', value or '')).split())


class Busy(RuntimeError):
    pass


def ask(contact, params):
    for wait in (4, 10, 20, None):
        answer = json.loads(request(f'{API}?{urllib.parse.urlencode(params)}', contact))
        error = answer.get('error')
        if not error:
            return answer
        if 'busy' not in f"{error.get('code')} {error.get('info')}".lower():
            raise RuntimeError(error.get('info', 'Wikimedia API error'))
        if wait:
            time.sleep(wait * PAUSE)
    raise Busy('Wikimedia search is overloaded, try again later')


def fold(text):
    return ''.join(c for c in unicodedata.normalize('NFKD', text.lower()) if not unicodedata.combining(c))


def query(contact, requests=1, **params):
    params = {
        'action': 'query', 'format': 'json', 'formatversion': 2, 'prop': 'imageinfo',
        'iiprop': 'url|mime|size|extmetadata', 'iiurlwidth': WIDTH,
        'iiextmetadatafilter': 'Artist|Attribution|LicenseShortName|Categories', **params,
    }
    pages, more = {}, {}
    for _ in range(requests):
        answer = ask(contact, {**params, **more})
        for page in answer.get('query', {}).get('pages', []):
            pages.setdefault(page['title'], {}).update(page)
        more = answer.get('continue')
        if not more:
            break
        time.sleep(PAUSE)
    found = []
    for page in sorted(pages.values(), key=lambda p: p.get('index', 0)):
        info = (page.get('imageinfo') or [None])[0]
        if not info or info.get('mime') != 'image/jpeg':
            continue
        meta = {key: plain(str(value.get('value', ''))) for key, value in info.get('extmetadata', {}).items()}
        license_name = meta.get('LicenseShortName', '')
        credit = re.sub(r'\s*[–-]\s*CC.?BY.*$', '', meta.get('Attribution') or meta.get('Artist') or '', flags=re.I)
        if not LICENSE.match(license_name) or (not credit and license_name.startswith('CC BY')):
            continue
        found.append({
            'title': re.sub(r'^File:|\.jpe?g$', '', page['title'], flags=re.I),
            'width': info.get('width', 0), 'height': info.get('height', 0),
            'image': info.get('thumburl') or info['url'],
            'photo_credit': credit or 'Unknown author', 'photo_license': license_name,
            'photo_source': info['descriptionurl'], 'categories': fold(meta.get('Categories', '')),
        })
    return found


def score(hit, place, term, terms, names):
    title = fold(hit['title'])
    shape = hit['width'] / max(hit['height'], 1)
    if not re.search(rf'(?<![a-z]){term}(?![a-z])', title) or UNWANTED.search(re.sub(IGNORED, ' ', title)) or hit['width'] < 500 or not 0.6 < shape < 2.2:
        return None
    others = {name for name in names if re.search(rf'(?<![a-z]){re.escape(name)}(?![a-z])', title)}
    others |= set(OTHER_MINERAL.findall(title)) | {name for name in COMPANIONS if re.search(rf'\b{name}\b', title)}
    points = -place / 10 - terms.index(term)
    points += 2 if title.startswith(term) else 0
    points += 2 if re.fullmatch(rf'{term}[-_ ]?\w{{0,12}}', title) else 0  # e.g. "Magnetite-118736"
    points += 1 if min(hit['width'], hit['height']) >= 900 else 0
    points -= 4 * len(others - set(terms))
    points += max((bonus for name, bonus in PHOTOGRAPHERS if name in hit['photo_credit'].lower()), default=0)
    return points


def uploads(account, contact):
    """All file names of an account, kept for a day so that repeated runs start at once."""
    cache = Path(tempfile.gettempdir()) / f'commons-uploads-{account}.json'
    if cache.exists() and time.time() - cache.stat().st_mtime < 86400:
        return json.loads(cache.read_text(encoding='utf-8'))
    titles, more = [], {}
    while True:
        answer = ask(contact, {'action': 'query', 'format': 'json', 'formatversion': 2, 'list': 'allimages', 'aisort': 'timestamp',
                               'aiuser': account, 'ailimit': 500, 'aiprop': 'timestamp', **more})
        titles += [image['title'] for image in answer['query']['allimages']]
        print(f'\rReading the uploads of {account}: {len(titles)} files', end='', flush=True)
        more = answer.get('continue')
        if not more:
            break
        time.sleep(PAUSE)
    print()
    cache.write_text(json.dumps(titles), encoding='utf-8')
    return titles


def titles_starting(term, contact):
    """File names that begin with the mineral, for photographers without an upload list of their own."""
    answer = ask(contact, {'action': 'query', 'format': 'json', 'formatversion': 2, 'list': 'allimages', 'aisort': 'name',
                           'aiprefix': term.capitalize(), 'ailimit': 500, 'aiprop': 'timestamp'})
    time.sleep(PAUSE)
    return [image['title'] for image in answer['query']['allimages']]


def from_titles(titles, terms, names, contact):
    """Best matching files. The categories tell a mineral from an animal or a place with the same name."""
    ranked = []
    for name in titles:
        if not re.search(r'\.jpe?g$', name, re.I):
            continue
        hit = {'title': re.sub(r'^File:|\.jpe?g$', '', name, flags=re.I), 'width': 1000, 'height': 800, 'photo_credit': ''}
        points = max((p for p in (score(hit, 0, term, terms, names) for term in terms) if p is not None), default=None)
        if points is not None:
            ranked.append((points, name))
    best = [name for _, name in sorted(ranked, key=lambda item: -item[0])[:40]]
    hits = []
    for start in range(0, len(best), 20):
        hits += query(contact, titles='|'.join(best[start:start + 20]))
        time.sleep(PAUSE)
    return [hit for hit in hits if not hit['categories'] or any(word in hit['categories'] for word in ['mineral', *terms])]


def is_dark(data):
    """True if at least a quarter of the outer edge is nearly black."""
    with Image.open(io.BytesIO(data)) as picture:
        small = picture.convert('L').resize((100, 75))
    edge = sorted(small.getpixel((x, y)) for x in range(100) for y in range(75) if x < 3 or x > 96 or y < 3 or y > 71)
    return edge[len(edge) // 4] <= 40


def has_dark_background(hit, contact):
    """Checks a small preview. Results are kept, so a repeated run does not load it again."""
    cache = Path(tempfile.gettempdir()) / 'commons-dark-backgrounds.json'
    known = json.loads(cache.read_text(encoding='utf-8')) if cache.exists() else {}
    if hit['photo_source'] not in known:
        time.sleep(PAUSE)
        known[hit['photo_source']] = is_dark(request(re.sub(r'/\d+px-', '/250px-', hit['image']), contact))
        cache.write_text(json.dumps(known), encoding='utf-8')
    return known[hit['photo_source']]


def suggestions(row, names, args, authors, taken):
    """Suggestions in order of preference: photographer first, then rank."""
    for author in authors or [None]:
        for hit in candidates(row, names, args.contact, author, taken):
            if not args.dark or has_dark_background(hit, args.contact):
                yield hit


def choose(row, found, explicit):
    """The best suggestion, or the one after the current photo if the mineral was named."""
    before, passed = [], False
    for hit in found:
        if hit['photo_source'] == row['photo_source']:
            passed = True
        elif passed or not explicit or not row['photo']:
            return hit
        else:
            before.append(hit)
    return before[0] if before else None


def candidates(row, names, contact, author=None, taken=()):
    terms = TERMS.get(row['id'], [row['name'].lower()])
    if author:
        terms = [*terms, *OTHER_NAMES.get(row['id'], [])]
    names = [name for name in names if name != row['name'].lower()]
    ranked = {}

    def add(hits, ordered):
        for place, hit in enumerate(hits):
            if author and author not in fold(hit['photo_credit']):
                continue
            points = max((p for p in (score(hit, place if ordered else 0, term, terms, names) for term in terms)
                          if p is not None), default=None)
            old = ranked.get(hit['photo_source'])
            if points is not None and (not old or points > old[0]):
                ranked[hit['photo_source']] = (points, hit)

    if author:
        accounts = ACCOUNTS.get(author)
        titles = [name for account in accounts for name in uploads(account, contact)] if accounts else [
            name for term in terms for name in titles_starting(term, contact)]
        add([hit for hit in from_titles(titles, terms, names, contact) if hit['photo_source'] not in taken], False)
        return [hit for points, hit in sorted(ranked.values(), key=lambda item: -item[0]) if points > 0]

    for term in terms:
        add(query(contact, 6, generator='categorymembers', gcmtitle=f'Category:{term.capitalize()}',
                  gcmtype='file', gcmlimit=50), False)
        time.sleep(PAUSE)
    if sum(points > 0 for points, _ in ranked.values()) < 4:
        try:
            for term in terms:
                add(query(contact, generator='search', gsrnamespace=6, gsrlimit=50,
                          gsrsearch=f'intitle:{term} mineral filetype:bitmap'), True)
                time.sleep(PAUSE)
        except Busy:
            if not any(points > 0 for points, _ in ranked.values()):
                raise
    return [hit for _, hit in sorted(ranked.values(), key=lambda item: -item[0])]


def by_link(link, contact):
    path = urllib.parse.unquote(urllib.parse.urlsplit(link).path if '://' in link else link)
    match = re.search(r'(File:[^/]+)$', path)
    if not match:
        raise RuntimeError('the link must be a Commons page that contains "File:"')
    hits = query(contact, titles=match[1])
    if not hits:
        raise RuntimeError('file not found, not a JPG, or its license does not allow reuse')
    return hits[0]


def load():
    text = DATA.read_text(encoding='utf-8-sig')
    delimiter = ';' if ';' in text.split('\n', 1)[0] else ','
    reader = csv.DictReader(io.StringIO(text, newline=''), delimiter=delimiter)
    rows = [{key: value or '' for key, value in row.items() if key is not None} for row in reader]
    fields = [*reader.fieldnames, *(c for c in COLUMNS if c not in reader.fieldnames)]
    for row in rows:
        for column in COLUMNS:
            row.setdefault(column, '')
    return rows, fields, delimiter


def save(rows, fields, delimiter):
    out = io.StringIO(newline='')
    writer = csv.DictWriter(out, fields, delimiter=delimiter, lineterminator='\n')
    writer.writeheader()
    writer.writerows(rows)
    temporary = DATA.with_suffix('.tmp')
    temporary.write_text(out.getvalue(), encoding='utf-8')
    temporary.replace(DATA)


def store(row, hit, contact):
    data = request(hit['image'], contact)
    if not data.startswith(b'\xff\xd8'):
        raise RuntimeError('the download is not a JPG')
    name = f"{row['id']}.jpg"
    temporary = PHOTOS / f'{name}.tmp'
    temporary.write_bytes(data)
    temporary.replace(PHOTOS / name)
    row.update(photo=name, **{column: hit[column] for column in COLUMNS[1:]})


def update_small(rows):
    """Small versions for the list. Without Pillow an outdated one is removed and the list shows the large photo."""
    SMALL.mkdir(exist_ok=True)
    for row in rows:
        photo, small = PHOTOS / row['photo'], SMALL / row['photo']
        if not row['photo'] or not photo.exists() or (small.exists() and small.stat().st_mtime >= photo.stat().st_mtime):
            continue
        if Image:
            with Image.open(photo) as picture:
                picture = picture.convert('RGB')
                picture.thumbnail((960, 960))
                picture.save(small, 'JPEG', quality=82, progressive=True)
        else:
            small.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('minerals', nargs='*', metavar='id', help='id from data/minerals.csv, or id=link')
    parser.add_argument('--contact', help='mail or website sent to Wikimedia, only needed if it refuses requests')
    parser.add_argument('--by', metavar='name', help='only photos by this photographer, or several in order of preference: descouens,gery,lavinsky')
    parser.add_argument('--dark', action='store_true', help='only photos with a dark background (needs Pillow)')
    args = parser.parse_args()
    authors = [fold(name.strip()) for name in (args.by or '').split(',') if name.strip()]
    if args.dark and not Image:
        sys.exit('--dark needs Pillow. Arch Linux: sudo pacman -S python-pillow')

    rows, fields, delimiter = load()
    known = {row['id']: row for row in rows}
    names = [row['name'].lower() for row in rows]
    links = dict(item.partition('=')[::2] for item in args.minerals)
    unknown = [key for key in links if key not in known]
    if unknown:
        sys.exit(f'Not in data/minerals.csv: {", ".join(unknown)}')

    def fits(row):
        photo = PHOTOS / row['photo'] if row['photo'] else None
        return bool(photo and photo.exists() and (not authors or any(name in fold(row['photo_credit']) for name in authors))
                    and (not args.dark or is_dark(photo.read_bytes())))

    todo = [known[key] for key in links] or [row for row in rows if not fits(row)]
    failed = []
    for number, row in enumerate(todo, 1):
        label = f"[{number}/{len(todo)}] {row['name']}"
        own = not row['photo_source'] and (row['photo'] or (PHOTOS / f"{row['id']}.jpg").exists())
        if own:
            print(f'{label}: skipped, photos/ already has your own photo')
            continue
        try:
            if links.get(row['id']):
                hit = by_link(links[row['id']], args.contact)
            else:
                taken = {other['photo_source'] for other in rows if other is not row and other['photo']}
                hit = choose(row, suggestions(row, names, args, authors, taken), row['id'] in links)
                if not hit:
                    raise RuntimeError('no (further) suitable photo found' + (', kept the current one' if row['photo'] else ''))
            store(row, hit, args.contact)
            save(rows, fields, delimiter)
            print(f"{label}: {hit['title']} ({hit['photo_credit']}, {hit['photo_license']})", flush=True)
        except urllib.error.HTTPError as error:
            if error.code in (403, 429):
                sys.exit(f'{label}: Wikimedia refused the request ({error.code}). '
                         'Wait a few minutes and run the command again, with --contact your@mail if it keeps happening.')
            failed.append(row['id'])
            print(f'{label}: {error}')
        except (RuntimeError, OSError, ValueError, KeyError) as error:
            failed.append(row['id'])
            print(f'{label}: {error}')
        time.sleep(PAUSE)
    update_small(rows)
    if failed:
        print(f'\nWithout a new photo: {" ".join(failed)}')


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        print('\nStopped. Run the command again to continue.')
