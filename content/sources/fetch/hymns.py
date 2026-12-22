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
API = 'https://sa.wikisource.org/w/api.php'
def ask(**q):
    q.update(format='json', formatversion=2, action='query', maxlag=5)
    for wait in (1, 15, 30, 45, 60, 60):
        time.sleep(wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(API, data=urllib.parse.urlencode(q).encode(), headers={'User-Agent': 'text-fetch/1.0', 'Accept-Encoding': 'gzip'}), timeout=60) as r:
                data = r.read()
                if r.headers.get('Content-Encoding') == 'gzip': data = gzip.decompress(data)
            answer = json.loads(data)
            if 'error' not in answer: return answer
            print(answer['error'])
        except Exception as e: print('retry', e, getattr(e, 'headers', {}).get('Retry-After'), flush=True)
    raise SystemExit('The site did not answer')
digits = str.maketrans('0123456789', '०१२३४५६७८९')
two, one, brihat = 'शङ्कराचार्यविरचितानि स्तोत्राणि (द्वितीयः भागः)', 'शङ्कराचार्यविरचितानि स्तोत्राणि (प्रथमः भागः)', 'बृहत्स्तोत्ररत्नाकरः (प्रथमः भागः)'
wanted = [(two, 74, 81), (two, 175, 312), (one, 137, 164), (brihat, 166, 189), (brihat, 250, 253), (brihat, 391, 395)]
names = [f'पृष्ठम्:{book}.pdf/' + str(n).translate(digits) for book, first, last in wanted for n in range(first, last + 1)]
os.makedirs('hymn-pages', exist_ok=True)
got = 0
with gzip.open('hymn-pages/pages.jsonl.gz', 'wt', encoding='utf8') as f:
    for i in range(0, len(names), 40):
        for p in ask(prop='revisions', rvprop='ids|timestamp|user|content', rvslots='main', titles='|'.join(names[i:i + 40]))['query']['pages']:
            if 'revisions' not in p: print('missing', p['title']); continue
            r = p['revisions'][0]
            f.write(json.dumps({'title': p['title'], 'rev': r['revid'], 'time': r['timestamp'], 'user': r.get('user'), 'text': r['slots']['main']['content']}, ensure_ascii=False) + '\n'); got += 1
print('asked', len(names), 'saved', got)
