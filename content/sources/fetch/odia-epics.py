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

import gzip, json, os, time, urllib.parse, urllib.request
OR, CM = 'https://or.wikisource.org/w/api.php?', 'https://commons.wikimedia.org/w/api.php?'
def ask(api, **q):
    q.update(format='json', formatversion=2, action='query', maxlag=5)
    for wait in (0.5, 15, 45, 90, 120):
        time.sleep(wait)
        try:
            req = urllib.request.Request(api.rstrip('?'), data=urllib.parse.urlencode(q).encode(), headers={'User-Agent': 'text-fetch/1.0', 'Accept-Encoding': 'gzip'})
            with urllib.request.urlopen(req, timeout=60) as r:
                data = r.read()
                if r.headers.get('Content-Encoding') == 'gzip': data = gzip.decompress(data)
            a = json.loads(data)
            if 'error' not in a: return a
            print(a['error'])
        except Exception as e: print('retry', e)
    raise SystemExit('The site did not answer')
def every(api, key, **q):
    out, more = [], {}
    while True:
        a = ask(api, **q, **more)
        out += a['query'][key]
        if 'continue' not in a or len(out) > 3000: return out
        more = a['continue']
os.makedirs('content/sources/odia', exist_ok=True)
names, log = set(), {'rights': ask(OR, meta='siteinfo', siprop='rightsinfo|namespaces')['query']}
for p in ['ସାରଳା ମହାଭାରତ', 'ମହାଭାରତ', 'ଜଗମୋହନ ରାମାୟଣ', 'ଦାଣ୍ଡି ରାମାୟଣ', 'ରାମାୟଣ', 'ଭଜନ ମାଳା', 'ସାଲବେଗ']:
    for ns in (0, 1):
        got = [x['title'] for x in every(OR, 'allpages', list='allpages', apprefix=p, apnamespace=ns, aplimit=500)]
        log[f'{p} {ns}'] = got; names |= set(got); print(p, ns, len(got))
for s in ['ସାଲବେଗ', 'ସାଲବେଗ ଭଜନ']:
    got = every(OR, 'search', list='search', srsearch=s, srnamespace='*', srlimit=100)
    log['search ' + s] = [x['title'] for x in got]; names |= {x['title'] for x in got}; print(s, len(got))
for s in ['ସାରଳା ଦାସ ମହାଭାରତ', 'ବଳରାମ ଦାସ ରାମାୟଣ', 'ଦାଣ୍ଡି ରାମାୟଣ']:
    got = every(OR, 'search', list='search', srsearch=s, srnamespace='*', srlimit=100)
    log['search ' + s] = [[x['title'], x.get('size')] for x in got]; print(s, len(got))
names |= {'ଲେଖକ:ସାଲବେଗ', 'ଲେଖକ:ସାରଳା ଦାସ', 'ଲେଖକ:ବଳରାମ ଦାସ'}
names = sorted(names); n = 0
with gzip.open('content/sources/odia/pages.jsonl.gz', 'wt', encoding='utf8') as f:
    for i in range(0, len(names), 40):
        for p in ask(OR, prop='revisions', rvprop='ids|timestamp|user|comment|content', rvslots='main', titles='|'.join(names[i:i + 40]))['query']['pages']:
            if 'revisions' in p:
                r = p['revisions'][0]
                f.write(json.dumps({'title': p['title'], 'rev': r['revid'], 'time': r['timestamp'], 'user': r.get('user'), 'text': r['slots']['main']['content']}, ensure_ascii=False) + '\n'); n += 1
        time.sleep(1)
print('saved', n)
for c in ['Sarala Dasa', 'Balarama Dasa', 'Salabega']:
    log['commons ' + c] = [x['title'] for x in every(CM, 'categorymembers', list='categorymembers', cmtitle='Category:' + c, cmlimit=500)]
json.dump(log, open('content/sources/odia/found.json', 'w'), ensure_ascii=False, indent=0)
