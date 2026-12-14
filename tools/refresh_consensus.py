"""Update the five linked boards only when all 300 ranks can be checked."""
import argparse, json, re, unicodedata
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import urlsplit

class Page(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.rows, self.headings, self.names, self.text = [], [], [], []
        self.skip, self.cell, self.head, self.name, self.row = False, None, None, None, []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        if tag in ('script','style'): self.skip=True
        if tag=='tr': self.row=[]
        if tag in ('td','th'): self.cell=[]
        if tag in ('h2','h3'): self.head=[]
        if 'mock-row-name' in dict(attrs).get('class','').split(): self.name=[]

    def handle_data(self, data):
        if self.skip: return
        for dest in (self.head,self.cell,self.name,self.text):
            if dest is not None: dest.append(data)

    def handle_endtag(self,tag):
        if tag in ('script','style'): self.skip=False
        if tag in ('td','th') and self.cell is not None:
            self.row.append(' '.join(''.join(self.cell).split()))
            self.cell=None
        if tag=='tr': self.rows.append(self.row)
        if tag in ('h2','h3') and self.head is not None:
            self.headings.append(' '.join(''.join(self.head).split()))
            self.head=None
        if tag=='div' and self.name is not None:
            self.names.append(''.join(self.name).strip())
            self.name=None

def names(page,n):
    if n==0: return list(enumerate(page.names,1))
    if n==1: return [(int(k),p.strip()) for k,p in re.findall(r'#(\d+)\.\s*([^|#]+?)\s*\|',''.join(page.text))]
    if n==2: return [(int(r[0]),r[1]) for r in page.rows if len(r)>=7 and r[0].isdigit()]
    if n==3: return [(int(r[0]),re.split(r'\s+[–-]\s+',r[1])[0]) for r in page.rows if len(r)>1 and r[0].isdigit()]
    return [(int(m[1]),m[2].strip()) for item in page.headings+[r[0] for r in page.rows if r] if (m:=re.match(r'^(\d+)\.\s+([^|]+)',item))]

def norm(s):
    k=re.sub('(iii|ii|jr|sr)$','',re.sub('[^a-z]','',unicodedata.normalize('NFD',s.lower())))
    return {'matthewable':'mattable','milonmomcilovic':'milanmomcilovic','junimobley':'johnmobley','nikkhamenia':'nikolaskhamenia'}.get(k,k)

def download(url):
    import subprocess
    return subprocess.check_output(['curl','--fail','--silent','--show-error','--location','--proto','=https','--retry','1','--max-time','35',url],timeout=85).decode()

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--cache',type=Path)
    parser.add_argument('--apply',action='store_true')
    args=parser.parse_args()
    path=Path('index.html')
    html=path.read_text()
    sources=json.loads(html.split('const boardSources=')[1].splitlines()[0])
    original=html.split('const rankRows=')[1].splitlines()[0]
    previous=json.loads(original)
    board={norm(p.split(' — ')[0]):[p,[61]*5] for p,v in previous}
    hosts=['www.tankathon.com','www.noceilingsnba.com','www.cbssports.com','nbadraftroom.com','sports.yahoo.com']
    if len(sources)!=5 or len(board)!=len(previous): raise ValueError('Check board identity mapping')
    for j,(label,url) in enumerate(sources):
        if urlsplit(url).hostname!=hosts[j] or not url.startswith('https://'): raise ValueError('Unexpected source')
        if args.cache:
            data=(args.cache/(['tank','nc','cbs','room','yahoo'][j]+'.html')).read_text()
        else:
            data=download(url)
        if '2027' not in data: raise ValueError('Unexpected draft year')
        rows=names(Page(data),j)[:60]
        if [k for k,p in rows]!=list(range(1,61)): raise ValueError(f'{label} incomplete or out of order')
        for k,p in rows:
            key=norm(p)
            if key not in board: raise ValueError(f'{label} needs a verified player and position for {p[:60]}')
            if board[key][1][j]!=61: raise ValueError('Duplicate prospect')
            board[key][1][j]=k
        print(label, '60 verified')
    ranked=sorted(board.values(),key=lambda x:(sum(x[1]),x[0].lower()))
    if any(min(v)>60 for p,v in ranked): raise ValueError('Prospect dropped from all boards')
    if previous==ranked:
        print('Unchanged')
        return
    if args.apply:
        path.write_text(html.replace('const rankRows='+original,'const rankRows='+json.dumps(ranked,ensure_ascii=False,separators=(',',':')),1))
    else:print('New rankings available')

if __name__=='__main__': main()
