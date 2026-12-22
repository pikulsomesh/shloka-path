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
API = 'https://sa.wikisource.org/w/api.php?'
def ask(**q):
    q.update(format='json', formatversion=2, action='query', maxlag=5)
    for wait in (0.5, 15, 45, 90, 120):
        time.sleep(wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(API.rstrip('?'), data=urllib.parse.urlencode(q).encode(), headers={'User-Agent': 'text-fetch/1.0', 'Accept-Encoding': 'gzip'}), timeout=60) as r:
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
names = {'महानारायणोपनिषत्'}
for s in ['महानारायणोपनिषत्', 'याज्ञिक्युपनिषत्', 'नारायणोपनिषत्']:
    t = titles(s); print(s, len(t)); names |= set(t[:40])
names = sorted(names); log['names'] = names
with gzip.open('content/sources/books/vedic-3.jsonl.gz', 'wt', encoding='utf8') as f:
    for page in pages(names): f.write(json.dumps(page, ensure_ascii=False) + '\n')
json.dump(log, open('content/sources/books/vedic-3-titles.json', 'w'), ensure_ascii=False, indent=0)
