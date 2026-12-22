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
def ask(site, **q):
    q.update(format='json', formatversion=2, action='query', maxlag=5)
    for wait in (0.5, 15, 45, 90, 120):
        time.sleep(wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(f'https://{site}.wikisource.org/w/api.php', data=urllib.parse.urlencode(q).encode(), headers={'User-Agent': 'text-fetch/1.0', 'Accept-Encoding': 'gzip'}), timeout=60) as r:
                data = r.read()
                if r.headers.get('Content-Encoding') == 'gzip': data = gzip.decompress(data)
            answer = json.loads(data)
            if 'error' not in answer: return answer
            print(answer['error'])
        except Exception as e: print('retry', e)
    raise SystemExit('The site did not answer')
def starting(site, prefix):
    out, more = [], {}
    while True:
        a = ask(site, list='allpages', apprefix=prefix, aplimit=500, **more)
        out += [p['title'] for p in a['query']['allpages']]
        if 'continue' not in a: return out
        more = a['continue']
def found(site, words, namespace='0'):
    return [p['title'] for p in ask(site, list='search', srsearch=words, srnamespace=namespace, srlimit=50)['query']['search']]
out = 'content/sources/books/devi-mahatmyam'
os.makedirs(out, exist_ok=True)
log = {}
for site, starts, searches in (
    ('sa', ['मार्कण्डेय', 'मार्कंडेय', 'दुर्गास', 'दुर्गा स', 'श्रीदुर्गास', 'देवीमाहात्म्य', 'देवी माहात्म्य', 'सप्तशती', 'चण्डी', 'देवीकवच', 'अर्गला', 'कीलक'],
     ['"सावर्णिः सूर्यतनयो"', '"या देवी सर्वभूतेषु"', '"सर्वमङ्गलमाङ्गल्ये"', '"महिषासुरसैन्यवध"', '"चण्डमुण्डवध"', 'दुर्गासप्तशती']),
    ('en', ['Markandeya', 'The Markandeya', 'Devi Mah'], ['"Markandeya Purana" Pargiter', '"Devi-mahatmya"'])):
    names = set()
    for s in starts: names |= set(starting(site, s))
    log[site] = {'rights': ask(site, meta='siteinfo', siprop='rightsinfo')['query']['rightsinfo'], 'started': sorted(names), 'found': {}}
    for s in searches:
        hits = found(site, s); log[site]['found'][s] = hits
        if site == 'sa': names |= set(hits[:20])
    names = sorted(names)[:600]
    n = 0
    with gzip.open(f'{out}/{site}.jsonl.gz', 'wt', encoding='utf8') as f:
        for i in range(0, len(names), 40):
            for p in ask(site, prop='revisions', rvprop='ids|timestamp|user|content', rvslots='main', titles='|'.join(names[i:i + 40]))['query']['pages']:
                if 'revisions' in p:
                    r = p['revisions'][0]
                    f.write(json.dumps({'title': p['title'], 'rev': r['revid'], 'time': r['timestamp'], 'user': r.get('user'), 'text': r['slots']['main']['content']}, ensure_ascii=False) + '\n'); n += 1
            time.sleep(1)
    print(site, len(names), 'saved', n)
json.dump(log, open(f'{out}/titles.json', 'w'), ensure_ascii=False, indent=1)
