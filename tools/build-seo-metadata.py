"""Build static social metadata + original share artwork. No network or publisher content copying."""
from pathlib import Path
import base64, html, io, json, re
from urllib.parse import quote
ROOT=Path(__file__).resolve().parents[1]
BASE='https://therotationnba.github.io/draft/'
PUBLISHER='https://thefullscope.substack.com/p/'
PAGES=json.loads((ROOT/'tools/seo-pages.json').read_text())
def read_articles():
    s=(ROOT/'nick-articles.js').read_text()
    return json.loads(s[s.index('['):s.rindex(']')+1])
POSTS=read_articles()
def H(value):return html.escape(str(value),quote=True)
def J(value):return json.dumps(value,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
def tag(name,value,prop=False):return f'<meta {"property" if prop else "name"}="{H(name)}" content="{H(value)}">'
def meta_block(title,desc,canonical,ogurl,image,alt):
    return '\n'.join([
        f'<title>{H(title)}</title>',f'<link rel="canonical" href="{H(canonical)}">',tag('description',desc),
        tag('og:type','website',True),tag('og:site_name','The Full Scope',True),tag('og:title',title,True),
        tag('og:description',desc,True),tag('og:url',ogurl,True),tag('og:image',image,True),
        tag('og:image:secure_url',image,True),tag('og:image:type','image/png',True),tag('og:image:width','1200',True),
        tag('og:image:height','630',True),tag('og:image:alt',alt,True),tag('twitter:card','summary_large_image'),
        tag('twitter:title',title),tag('twitter:description',desc),tag('twitter:image',image),tag('twitter:image:alt',alt)
    ])
def structured(page):
    url=BASE+page['canonical']
    website={'@type':'WebSite','@id':BASE+'football.html#website','name':'The Full Scope','url':BASE+'football.html','description':PAGES[0]['description']}
    data={'@context':'https://schema.org','@type':'CollectionPage' if page['type']=='CollectionPage' else 'WebPage','@id':url+'#webpage','url':url,'name':page['title'],'description':page['description'],'isPartOf':{'@id':website['@id']},'inLanguage':'en'}
    if page['path']=='football.html':return {'@context':'https://schema.org','@graph':[website,{x:y for x,y in data.items() if x!='@context'}]}
    if page['type']=='WebApplication':data['mainEntity']={'@type':'WebApplication','name':page['cardTitle'],'url':url,'description':page['description'],'applicationCategory':'SportsApplication' if page['path']!='movie-matchups.html' else 'EntertainmentApplication','operatingSystem':'Web browser','isAccessibleForFree':True}
    if page['path']=='scope-editorial-growth.html':data['mainEntity']={'@type':'ItemList','itemListElement':[{'@type':'ListItem','position':i+1,'name':p['title'],'url':PUBLISHER+p['slug']} for i,p in enumerate(POSTS)]}
    return data
def replace_metadata(page):
    path=ROOT/page['path'];s=path.read_text()
    # Only replace existing SEO tags, before the first body element. Some legacy
    # entry pages omit an explicit head tag; HTML parsers create one.
    m=re.search(r'<body\b',s,re.I) or re.search(r'<(?:main|header|div|nav|section)\b',s,re.I)
    if not m:raise ValueError('No body: '+page['path'])
    head,body=s[:m.start()],s[m.start():]
    head=re.sub(r'<title\b[^>]*>.*?</title>','',head,flags=re.I|re.S)
    head=re.sub(r'<link\b(?=[^>]*\brel=["\']canonical["\'])[^>]*>','',head,flags=re.I)
    head=re.sub(r'<meta\b(?=[^>]*\b(?:name|property)=["\'](?:description|og:[^"\']+|twitter:[^"\']+)["\'])[^>]*>','',head,flags=re.I)
    # Remove only our own known JSON-LD block if regenerating.
    head=re.sub(r'<script type="application/ld\+json" id="scope-seo-data">.*?</script>','',head,flags=re.S)
    canonical=BASE+page['canonical'];image=BASE+page['image'];alt='The Full Scope branded graphic: '+page['cardTitle']
    block='\n'+meta_block(page['title'],page['description'],canonical,canonical,image,alt)+'\n'+f'<script type="application/ld+json" id="scope-seo-data">{J(structured(page))}</script>\n'
    # Place before giant embedded icon data and before JavaScript redirects;
    # no executable entry scripts or routing are moved.
    anchor=re.search(r'<meta\b[^>]*\bcharset=(?:["\'][^"\']+["\']|[^\s>]+)[^>]*>',head,re.I)
    if not anchor:raise ValueError('No charset: '+page['path'])
    head=head[:anchor.end()]+block+head[anchor.end():]
    path.write_text(head+body)
def static_articles():
    path=ROOT/'scope-editorial-growth.html';s=path.read_text()
    marker='<div class="grid" id="articles">'
    # Only replace the original empty grid; repeat calls are safe.
    if marker+'</div>' not in s:return
    cards=[]
    for p in POSTS:
        orig=PUBLISHER+p['slug'];preview='./article-previews/'+p['slug']+'.html'
        cards.append(f'<article class="article"><small>{H(p["league"]+" · "+p["date"])}</small><h3><a href="{H(orig)}">{H(p["title"])}</a></h3><div class="row"><a class="button primary" href="{H(orig)}">Read original article ↗</a><a class="button" href="{H(preview)}">Share preview page ↗</a></div></article>')
    s=s.replace(marker+'</div>',marker+'\n'+'\n'.join(cards)+'\n</div>')
    path.write_text(s)
def article_preview(p):
    slug=p['slug'];original=PUBLISHER+slug;preview=BASE+'article-previews/'+slug+'.html'
    title=p['title']+' | Nick Torrey · The Full Scope'
    desc='Read Nick Torrey’s original '+p['league']+' article on The Full Scope Substack. Published '+p['date']+'.'
    image=BASE+'assets/share/articles/'+slug+'.png';alt='Original branded share graphic for '+p['title']+' by Nick Torrey'
    body=f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><meta name="referrer" content="no-referrer">
{meta_block(title,desc,original,preview,image,alt)}
<style>:root{{color-scheme:dark;font-family:system-ui,sans-serif;background:#071321;color:#f3fbff}}*{{box-sizing:border-box}}body{{margin:0;background:radial-gradient(ellipse at top left,#164a51,transparent 65%),#071321}}main{{max-width:880px;margin:auto;padding:clamp(16px,4vw,36px)}}h1{{font-size:clamp(30px,5vw,50px);line-height:1.1;margin:14px 0}}p{{line-height:1.6;color:#cedee8}}small{{color:#8ff4db;font-weight:750}}a{{color:#a3fce9;text-decoration:none}}a:focus-visible{{outline:3px solid #ffce85;outline-offset:4px}}.card{{width:100%;height:auto;border-radius:14px;border:1px solid #506977}}.actions{{display:flex;gap:10px;flex-wrap:wrap;margin:18px 0}}.button{{display:inline-block;padding:12px 16px;background:#8ff4db;color:#071321;border-radius:9px;font-weight:800}}.secondary{{background:#19354b;color:#effbff;border:1px solid #668096}}.url{{overflow-wrap:anywhere;font-size:13px;color:#b1c3d2}}</style></head><body><main>
<a href="../football.html#home">← The Full Scope home</a>
<h1>{H(p["title"])}</h1><p><small>{H(p["league"]+" · "+p["date"]+" · BY NICK TORREY")}</small></p>
<img class="card" src="../assets/share/articles/{H(slug)}.png" width="1200" height="630" alt="{H(alt)}">
<p>This is an original link-preview graphic, not the article cover or a copy of the story. Read Nick’s full article at the original publisher.</p>
<div class="actions"><a class="button" href="{H(original)}" rel="noopener noreferrer">Read the original article ↗</a><a class="button secondary" href="../scope-editorial-growth.html">Browse Nick’s articles</a></div>
<p>Share this preview page using your browser’s share button, or copy its URL:</p><p class="url">{H(preview)}</p>
</main></body></html>
'''
    out=ROOT/'article-previews'/f'{slug}.html';out.parent.mkdir(parents=True,exist_ok=True);out.write_text(body)
def art():
    from PIL import Image,ImageDraw,ImageFont,ImageOps
    from math import sin
    svg=(ROOT/'fullscope-fiesta.svg').read_text()
    logo_data=re.search(r'data:image/webp;base64,([A-Za-z0-9+/=]+)',svg).group(1)
    logo=Image.open(io.BytesIO(base64.b64decode(logo_data))).convert('RGB')
    logo=ImageOps.contain(logo,(244,244),Image.Resampling.LANCZOS)
    font_b='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
    font_r='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
    W,Ht=1200,630
    accents=[(110,245,221),(255,112,177),(255,184,87)]
    bg=Image.new('RGB',(W,Ht))
    bp=bg.load()
    for y in range(Ht):
        for x in range(W):
            t=x/(W-1);v=y/(Ht-1)
            bp[x,y]=(int(6+48*t+6*v),int(29+15*(1-t)-11*t),int(42+6*t+7*v))
    def wrap(d,txt,f,maxw):
        rows=[];line=''
        for word in txt.split():
            nxt=(line+' '+word).strip()
            if line and d.textlength(nxt,font=f)>maxw:rows.append(line);line=word
            else:line=nxt
        if line:rows.append(line)
        return rows
    def make(path,title,subtitle,label,accent):
        im=bg.copy();d=ImageDraw.Draw(im);color=accents[accent]
        d.rounded_rectangle((28,27,1172,603),radius=23,outline=(93,119,130),width=3)
        d.rectangle((48,52,768,58),fill=color)
        d.rectangle((790,52,962,58),fill=accents[(accent+1)%3]);d.rectangle((982,52,1151,58),fill=accents[(accent+2)%3])
        d.text((60,86),'THE FULL SCOPE  /  '+label,font=ImageFont.truetype(font_b,24),fill=color)
        d.rounded_rectangle((890,144,1150,404),radius=18,fill=(9,25,36),outline=color,width=3)
        im.paste(logo,(898+(244-logo.width)//2,152+(244-logo.height)//2))
        max_w=792;size=69
        while True:
            f=ImageFont.truetype(font_b,size);rows=wrap(d,title,f,max_w)
            if len(rows)*int(size*1.2)<=310 or size<=38:break
            size-=3
        y=148
        for line in rows:
            d.text((60,y),line,font=f,fill=(245,250,255),stroke_width=0);y+=int(size*1.19)
        sf=ImageFont.truetype(font_r,27);subs=wrap(d,subtitle,sf,810)
        y=min(max(y+14,390),505)
        for line in subs[:2]:d.text((63,y),line,font=sf,fill=(205,225,235));y+=35
        d.line((60,553,1140,553),fill=(83,116,130),width=2)
        d.text((62,568),'THEROTATIONNBA.GITHUB.IO/DRAFT',font=ImageFont.truetype(font_b,20),fill=color)
        path.parent.mkdir(parents=True,exist_ok=True);im.save(path,'PNG',optimize=True)
    for page in PAGES:make(ROOT/page['image'],page['cardTitle'],page['cardSubtitle'],page['label'],page['accent'])
    for p in POSTS:make(ROOT/'assets/share/articles'/f'{p["slug"]}.png',p['title'],p['league']+' · '+p['date']+' · Original article by Nick Torrey','ARTICLE LINK PREVIEW',1)
if __name__=='__main__':
    for p in PAGES:replace_metadata(p)
    static_articles()
    for p in POSTS:article_preview(p)
    art()
    print(f'Generated {len(PAGES)} public page metadata sets and {len(POSTS)} source-linked article preview cards.')
