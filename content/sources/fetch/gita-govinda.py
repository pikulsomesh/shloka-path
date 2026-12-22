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

import json, os, time, urllib.parse, urllib.request
API = 'https://sa.wikisource.org/w/api.php?'
def ask(**q):
    q.update(format='json', formatversion=2, action='query', maxlag=5)
    for wait in (0.5, 15, 45, 90, 120):
        time.sleep(wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(API.rstrip('?'), data=urllib.parse.urlencode(q).encode(), headers={'User-Agent': 'text-fetch/1.0'}), timeout=60) as r:
                answer = json.loads(r.read())
            if 'error' not in answer: return answer
            print(answer['error'])
        except Exception as e: print('retry', e)
    raise SystemExit('The site did not answer')
digits = str.maketrans('0123456789', '०१२३४५६७८९')
names = ['पृष्ठम्:गीतगोविन्दम् - जयदेवः.pdf/' + str(i).translate(digits) for i in range(1, 210)]
names += [p['title'] for p in ask(list='allpages', apprefix='गीतगोविन्दम्', aplimit=100)['query']['allpages']]
out = []
for i in range(0, len(names), 12):
    for p in ask(prop='revisions', rvprop='ids|timestamp|content', rvslots='main', titles='|'.join(names[i:i + 12]))['query']['pages']:
        if 'revisions' in p:
            r = p['revisions'][0]
            out.append({'title': p['title'], 'rev': r['revid'], 'time': r['timestamp'], 'text': r['slots']['main']['content']})
json.dump(out, open('gita-govinda-raw.json', 'w'), ensure_ascii=False, indent=0)
print(len(out))
