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
log = {'rights': ask(meta='siteinfo', siprop='rightsinfo')['query']['rightsinfo'], 'found': {}}
names = set()
for s in ['आदित्यहृदय', 'भज गोविन्द', 'भजगोविन्द', 'मोहमुद्गर', 'चर्पटपञ्जरिका', 'द्वादशमञ्जरिका', 'शिवताण्डव', 'शिव ताण्डव', 'रावणकृत', 'ललितात्रिशती', 'ललिता त्रिशती', 'श्रीललितात्रिशती', 'शिवसहस्रनाम', 'शिव सहस्रनाम', 'श्रीशिवसहस्र', 'सौन्दर्यलहरी', 'सौंदर्यलहरी']:
    t = [p['title'] for p in ask(list='allpages', apprefix=s, aplimit=60)['query']['allpages']]
    log['found']['prefix ' + s] = t; names |= set(t)
for s in ['intitle:आदित्यहृदय', 'intitle:गोविन्दम्', 'intitle:मुद्गर', 'intitle:ताण्डव', 'intitle:त्रिशती', 'intitle:शिवसहस्रनाम', 'intitle:लहरी',
          '"रावणस्य वधार्थाय"', '"युद्धपरिश्रान्तं"', '"मूढमते"', '"जटाटवीगलज्जल"', '"ककाररूपा कल्याणी"', '"स्थिरः स्थाणुः प्रभुर्भीमः"', '"स्थिरः स्थाणुः प्रभुर्भानुः"', '"शिवः शक्त्या युक्तो"', '"क्वणत्काञ्चीदामा"']:
    hits = ask(list='search', srsearch=s, srnamespace='*', srlimit=25)['query']['search']
    log['found'][s] = [[h['title'], h['size']] for h in hits]
    names |= {h['title'] for h in hits if h['size'] < 400000}
    time.sleep(0.3)
names = sorted(names); os.makedirs('hymn-pages', exist_ok=True)
with gzip.open('hymn-pages/pages.jsonl.gz', 'wt', encoding='utf8') as f:
    for i in range(0, len(names), 20):
        for p in ask(prop='revisions', rvprop='ids|timestamp|content', rvslots='main', titles='|'.join(names[i:i + 20]))['query']['pages']:
            if 'revisions' in p:
                r = p['revisions'][0]
                f.write(json.dumps({'title': p['title'], 'rev': r['revid'], 'time': r['timestamp'], 'text': r['slots']['main']['content']}, ensure_ascii=False) + '\n')
        time.sleep(1)
json.dump(log, open('hymn-pages/found.json', 'w'), ensure_ascii=False, indent=0)
