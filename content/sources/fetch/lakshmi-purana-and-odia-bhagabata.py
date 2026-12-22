import gzip, json, os, time, urllib.parse, urllib.request
API = 'https://or.wikisource.org/w/api.php?'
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
os.makedirs('content/sources/odia', exist_ok=True)
digits = '୦୧୨୩୪୫୬୭୮୯'
names = ['ମାଣବସା ଲକ୍ଷ୍ମୀ ପୁରାଣ', 'ଓଡ଼ିଆ ଭାଗବତ', 'ଆଲୋଚନା:ଓଡ଼ିଆ ଭାଗବତ'] + ['ଓଡ଼ିଆ ଭାଗବତ/' + ''.join(digits[int(d)] for d in str(n)) for n in range(1, 14)]
print(ask(meta='siteinfo', siprop='rightsinfo')['query']['rightsinfo'])
with gzip.open('content/sources/odia/pages.jsonl.gz', 'wt', encoding='utf8') as f:
    for name in names:
        p = ask(prop='revisions|contributors', pclimit=100, rvprop='ids|timestamp|user|content', rvslots='main', titles=name)['query']['pages'][0]
        if 'revisions' not in p: print('missing', name); continue
        r = p['revisions'][0]
        f.write(json.dumps({'title': p['title'], 'rev': r['revid'], 'time': r['timestamp'], 'contributors': [c['name'] for c in p.get('contributors', [])], 'text': r['slots']['main']['content']}, ensure_ascii=False) + '\n')
        print(name, r['revid'], len(r['slots']['main']['content']))
        time.sleep(1)
