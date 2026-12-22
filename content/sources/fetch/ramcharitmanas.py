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
OUT = 'content/sources/books'
os.makedirs(OUT, exist_ok=True)
def ask(site, **q):
    q.update(format='json', formatversion=2, action='query', maxlag=5)
    for wait in (2, 20, 45, 90):
        time.sleep(wait)
        try:
            req = urllib.request.Request(f'https://{site}/w/api.php', data=urllib.parse.urlencode(q).encode(), headers={'User-Agent': 'text-fetch/1.0', 'Accept-Encoding': 'gzip'})
            with urllib.request.urlopen(req, timeout=60) as r:
                data = r.read()
                if r.headers.get('Content-Encoding') == 'gzip': data = gzip.decompress(data)
            answer = json.loads(data)
            if 'error' not in answer: return answer
            print(answer['error'])
        except Exception as e:
            print('retry', e)
            # The site says how long to wait when it is asked too often.
            after = str(getattr(e, 'headers', None) and e.headers.get('Retry-After') or '')
            if after.isdigit(): time.sleep(min(int(after), 120))
    print('gave up', site, q)
    return {'query': {}}
def titles(site, prefix, ns=0):
    out, more = [], {}
    while True:
        a = ask(site, list='allpages', apprefix=prefix, apnamespace=ns, aplimit=500, **more)
        out += [p['title'] for p in a['query'].get('allpages', [])]
        if 'continue' not in a: return out
        more = a['continue']
def find(site, words, ns='0'):
    return [p['title'] for p in ask(site, list='search', srsearch=words, srnamespace=ns, srlimit=50)['query'].get('search', [])]
def pages(site, names):
    for i in range(0, len(names), 40):
        a = ask(site, prop='revisions|proofread', rvprop='ids|timestamp|content', rvslots='main', titles='|'.join(names[i:i + 40]))
        for p in a['query'].get('pages', []):
            if 'revisions' in p:
                r = p['revisions'][0]
                yield {'site': site, 'title': p['title'], 'rev': r['revid'], 'time': r['timestamp'], 'quality': (p.get('proofread') or {}).get('quality'), 'text': r['slots']['main']['content']}
        time.sleep(1)
HI, MUL, EN = 'hi.wikisource.org', 'wikisource.org', 'en.wikisource.org'
log = {}
def save(book, parts):
    seen, levels = 0, collections.Counter()
    with gzip.open(f'{OUT}/{book}.jsonl.gz', 'wt', encoding='utf8') as f:
        for site, names in parts:
            for page in pages(site, sorted(set(names))):
                f.write(json.dumps(page, ensure_ascii=False) + '\n'); seen += 1; levels[page['quality']] += 1
    log[book] = {'pages': seen, 'quality': dict(levels), 'titles': {s: sorted(set(n))[:60] for s, n in parts}}
    print(book, seen, dict(levels))
log['rights'] = {s: ask(s, meta='siteinfo', siprop='rightsinfo')['query'].get('rightsinfo') for s in (HI, MUL)}
ns = {}
for s in (HI, MUL):
    ns[s] = {v.get('canonical'): int(k) for k, v in ask(s, meta='siteinfo', siprop='namespaces')['query'].get('namespaces', {}).items()}
def P(s): return ns[s].get('Page', 250 if s == HI else 104)
def I(s): return ns[s].get('Index', 252 if s == HI else 106)
save('manas-hi', [(HI, titles(HI, 'रामचरितमानस.pdf/', P(HI)) + titles(HI, 'रामचरितमानस', I(HI)) + titles(HI, 'रामचरितमानस') + titles(HI, 'रामचरित मानस'))])
save('manas-other', [(s, titles(s, 'रामचरित', P(s)) + titles(s, 'रामचरित', I(s)) + titles(s, 'The Rámáyana of Tulsi', P(s)) + titles(s, 'The Rámáyana of Tulsi', I(s)) + titles(s, 'The Rámáyana of Tulsi')) for s in (MUL,)])
save('hanuman-chalisa', [(s, find(s, '"हनुमान चालीसा"') + find(s, '"हनुमानचालीसा"') + find(s, '"कपीस तिहुँ लोक"', f'0|{P(s)}')) for s in (HI, MUL)])
json.dump(log, open(f'{OUT}/manas-log.json', 'w'), ensure_ascii=False, indent=0)
