"""Verify crawler-visible static metadata and truthful original-link previews; no network."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import json, re, struct, xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
BASE='https://therotationnba.github.io/draft/'
PUB='https://thefullscope.substack.com/p/'
PAGES=json.loads((ROOT/'tools/seo-pages.json').read_text())
src=(ROOT/'nick-articles.js').read_text()
POSTS=json.loads(src[src.index('['):src.rindex(']')+1])
class Parse(HTMLParser):
    def __init__(self):
        super().__init__();self.meta={};self.canonical=[];self.links=[];self.title='';self._title=False;self._json=False;self.ld=[];self._data='';self.head=True
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag in ('body','main','header','div','nav','section'):self.head=False
        if tag=='meta' and self.head:self.meta.setdefault(a.get('property') or a.get('name'),[]).append(a.get('content',''))
        if tag=='link' and a.get('rel')=='canonical':self.canonical.append(a.get('href'))
        if tag=='a':self.links.append(a.get('href',''))
        if tag=='title' and self.head:self._title=True
        if tag=='script' and a.get('type')=='application/ld+json' and self.head:self._json=True;self._data=''
    def handle_endtag(self,tag):
        if tag=='head':self.head=False
        if tag=='title':self._title=False
        if tag=='script' and self._json:self.ld.append(json.loads(self._data));self._json=False
    def handle_data(self,data):
        if self._title:self.title+=data
        if self._json:self._data+=data
def parse(path):
    p=Parse();p.feed((ROOT/path).read_text());return p
def one(p,name):
    value=p.meta.get(name,[]);assert len(value)==1,(name,value);return value[0]
def image(p):
    url=one(p,'og:image');assert url.startswith(BASE)
    path=ROOT/url.removeprefix(BASE);raw=path.read_bytes()
    assert raw[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',raw[16:24])==(1200,630),path
    assert len(raw)<1_000_000,path
    assert one(p,'og:image:secure_url')==url and one(p,'twitter:image')==url
    assert one(p,'og:image:type')=='image/png' and one(p,'og:image:width')=='1200' and one(p,'og:image:height')=='630'
    assert one(p,'twitter:card')=='summary_large_image' and one(p,'og:image:alt')==one(p,'twitter:image:alt')
def tags(p,title,desc,canonical,ogurl):
    assert p.title==title,(p.title,title);assert p.canonical==[canonical],p.canonical
    assert one(p,'description')==desc and one(p,'og:description')==desc and one(p,'twitter:description')==desc
    assert one(p,'og:title')==title and one(p,'twitter:title')==title and one(p,'og:url')==ogurl
    assert one(p,'og:type')=='website' and one(p,'og:site_name')=='The Full Scope'
    image(p)
sitemap=ET.parse(ROOT/'sitemap.xml')
loc={n.text for n in sitemap.findall('.//{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
assert len(loc)==len(sitemap.findall('.//{http://www.sitemaps.org/schemas/sitemap/0.9}loc'))
for entry in PAGES:
    p=parse(entry['path']);url=BASE+entry['canonical'];tags(p,entry['title'],entry['description'],url,url)
    assert not any('noindex' in x.lower() for x in p.meta.get('robots',[])),entry['path']
    assert url in loc,entry['path'];assert len(p.ld)==1,entry['path']
    data=json.dumps(p.ld[0]);assert 'aggregateRating' not in data and 'reviewRating' not in data and 'schema.org' in data
for path in ['admin.html','scope-account.html','scope-notifications.html','scope-fan-competition.html']:
    p=parse(path);assert any('noindex' in x.lower() for x in p.meta.get('robots',[])),path
    assert BASE+path not in loc,path
assert 'noindex,nofollow' in (ROOT/'entry.js').read_text(), 'private account query directive removed'
editorial=parse('scope-editorial-growth.html')
idx=editorial.ld[0]['mainEntity']['itemListElement']
assert [x['url'] for x in idx]==[PUB+x['slug'] for x in POSTS]
for post in POSTS:
    slug=post['slug'];path='article-previews/'+slug+'.html';original=PUB+slug
    assert original in editorial.links and './'+path in editorial.links,(slug,'static source links absent')
    p=parse(path);title=post['title']+' | Nick Torrey · The Full Scope';desc='Read Nick Torrey’s original '+post['league']+' article on The Full Scope Substack. Published '+post['date']+'.'
    tags(p,title,desc,original,BASE+path)
    assert one(p,'robots')=='noindex,follow' and BASE+path not in loc
    assert original in p.links and not p.ld,(slug,'publisher content must not be represented as article on this site')
assert '# This project is hosted at /draft/' in (ROOT/'robots.txt').read_text()
print(f'PASS {len(PAGES)} public static metadata sets, {len(POSTS)} nonindexable original-link social cards, {len(PAGES)+len(POSTS)} local 1200x630 previews, canonical/sitemap and private route protections')
