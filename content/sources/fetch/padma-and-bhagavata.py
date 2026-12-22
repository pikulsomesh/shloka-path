# Waits 3 seconds before every request, and as long as the site asks when it says "too many requests".
import time as _t, urllib.error as _e, urllib.request as _r
_open = _r.urlopen
def _polite(*a, **k):
    for turn in range(6):
        _t.sleep(3)
        try: return _open(*a, **k)
        except _e.HTTPError as e:
            if e.code not in (429, 503) or turn == 5: raise
            after = str(e.headers.get('Retry-After') or '')
            wait = min(int(after) + 2 if after.isdigit() else 60, 600)
            print('asked to wait', wait, 'seconds', flush=True); _t.sleep(wait)
_r.urlopen = _polite

import collections, gzip, json, os, time, urllib.parse, urllib.request
API = 'https://sa.wikisource.org/w/api.php'
def ask(**q):
    q.update(format='json', formatversion=2, action='query', maxlag=5)
    for wait in (0.5, 15, 45, 90, 120):
        time.sleep(wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(API, data=urllib.parse.urlencode(q).encode(), headers={'User-Agent': 'text-fetch/1.0', 'Accept-Encoding': 'gzip'}), timeout=60) as r:
                data = r.read()
                if r.headers.get('Content-Encoding') == 'gzip': data = gzip.decompress(data)
            answer = json.loads(data)
            if 'error' not in answer: return answer
            print(answer['error'])
        except Exception as e: print('retry', e)
    raise SystemExit('The site did not answer')
def titles(prefix):
    out, more = [], {}
    while True:
        a = ask(list='allpages', apprefix=prefix, aplimit=500, **more)
        out += [p['title'] for p in a['query']['allpages']]
        if 'continue' not in a: return out
        more = a['continue']
os.makedirs('content/sources/books', exist_ok=True)
rights = ask(meta='siteinfo', siprop='rightsinfo')['query']['rightsinfo']
def pages(names):
    for i in range(0, len(names), 40):
        for p in ask(prop='revisions', rvprop='ids|timestamp|user|content', rvslots='main', titles='|'.join(names[i:i + 40]))['query']['pages']:
            if 'revisions' in p:
                r = p['revisions'][0]
                yield {'title': p['title'], 'rev': r['revid'], 'time': r['timestamp'], 'user': r.get('user'), 'text': r['slots']['main']['content']}
        time.sleep(1)
log = {'rights': rights}
for book, starts in {'padma-purana': ['पद्मपुराणम्', 'पद्मपुराण'], 'bhagavata': ['श्रीमद्भागवत', 'भागवतपुराण', 'भागवत', 'श्रीमद् भागवत']}.items():
    names = sorted({t for s in starts for t in titles(s)})
    log[book] = names
    groups = collections.Counter(n.split('/')[0] for n in names)
    print(book, len(names), groups.most_common(12))
    n = 0
    with gzip.open(f'content/sources/books/{book}.jsonl.gz', 'wt', encoding='utf8') as f:
        for page in pages(names):
            f.write(json.dumps(page, ensure_ascii=False) + '\n'); n += 1
    print(book, 'saved', n)
    if n < len(names): print('::warning::some pages of', book, 'did not come through')
json.dump(log, open('content/sources/books/titles.json', 'w'), ensure_ascii=False, indent=0)
