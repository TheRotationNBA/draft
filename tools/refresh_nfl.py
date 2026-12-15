import json,re,unicodedata,glob,os,datetime
from lxml import html
def read(f):return json.load(open(f))
def doc(f):return html.parse(f)
def norm(s):return re.sub(r'(jr|sr|iii|ii|iv)$','',re.sub('[^a-z]','',unicodedata.normalize('NFD',s.lower())))
def clean(x):return ' '.join(x.text_content().split())
def money(s):return (-1 if '(' in s or '-' in s else 1)*int(re.sub('[^0-9]','',s) or '0')

from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import tempfile,subprocess,sys
from zoneinfo import ZoneInfo
root=Path.cwd()
base=(root/'football.html').read_text()
old=json.loads(base.split('const baseline=')[1].split(';\n')[0])
def pull(item):
 url,path=item.split()
 subprocess.run(['curl','--fail','--silent','--show-error','--location','--proto','=https','--max-time','50','--retry','2','-o',path,url],check=True)
if '--cache' in sys.argv:
 os.chdir(root/'livefeed')
else:
 cache=tempfile.TemporaryDirectory()
 os.chdir(cache.name)
 Path('r').mkdir()
 Path('c').mkdir()
 with ThreadPoolExecutor(4) as pool:
  list(pool.map(pull,"""https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams teams
https://site.api.espn.com/apis/v2/sports/football/nfl/standings stand
https://overthecap.com/salary-cap-space cap
https://www.tankathon.com/nfl/full-draft order
https://www.tankathon.com/nfl/big-board tank
https://www.cbssports.com/nfl/draft/prospect-rankings/ cbs
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/ari/roster r/ARI
https://overthecap.com/salary-cap/arizona-cardinals c/ARI
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/atl/roster r/ATL
https://overthecap.com/salary-cap/atlanta-falcons c/ATL
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/bal/roster r/BAL
https://overthecap.com/salary-cap/baltimore-ravens c/BAL
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/buf/roster r/BUF
https://overthecap.com/salary-cap/buffalo-bills c/BUF
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/car/roster r/CAR
https://overthecap.com/salary-cap/carolina-panthers c/CAR
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/chi/roster r/CHI
https://overthecap.com/salary-cap/chicago-bears c/CHI
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/cin/roster r/CIN
https://overthecap.com/salary-cap/cincinnati-bengals c/CIN
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/cle/roster r/CLE
https://overthecap.com/salary-cap/cleveland-browns c/CLE
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/dal/roster r/DAL
https://overthecap.com/salary-cap/dallas-cowboys c/DAL
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/den/roster r/DEN
https://overthecap.com/salary-cap/denver-broncos c/DEN
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/det/roster r/DET
https://overthecap.com/salary-cap/detroit-lions c/DET
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/gb/roster r/GB
https://overthecap.com/salary-cap/green-bay-packers c/GB
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/hou/roster r/HOU
https://overthecap.com/salary-cap/houston-texans c/HOU
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/ind/roster r/IND
https://overthecap.com/salary-cap/indianapolis-colts c/IND
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/jax/roster r/JAX
https://overthecap.com/salary-cap/jacksonville-jaguars c/JAX
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/kc/roster r/KC
https://overthecap.com/salary-cap/kansas-city-chiefs c/KC
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/lv/roster r/LV
https://overthecap.com/salary-cap/las-vegas-raiders c/LV
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/lac/roster r/LAC
https://overthecap.com/salary-cap/los-angeles-chargers c/LAC
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/lar/roster r/LAR
https://overthecap.com/salary-cap/los-angeles-rams c/LAR
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/mia/roster r/MIA
https://overthecap.com/salary-cap/miami-dolphins c/MIA
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/min/roster r/MIN
https://overthecap.com/salary-cap/minnesota-vikings c/MIN
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/ne/roster r/NE
https://overthecap.com/salary-cap/new-england-patriots c/NE
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/no/roster r/NO
https://overthecap.com/salary-cap/new-orleans-saints c/NO
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/nyg/roster r/NYG
https://overthecap.com/salary-cap/new-york-giants c/NYG
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/nyj/roster r/NYJ
https://overthecap.com/salary-cap/new-york-jets c/NYJ
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/phi/roster r/PHI
https://overthecap.com/salary-cap/philadelphia-eagles c/PHI
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/pit/roster r/PIT
https://overthecap.com/salary-cap/pittsburgh-steelers c/PIT
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/sf/roster r/SF
https://overthecap.com/salary-cap/san-francisco-49ers c/SF
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/sea/roster r/SEA
https://overthecap.com/salary-cap/seattle-seahawks c/SEA
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/tb/roster r/TB
https://overthecap.com/salary-cap/tampa-bay-buccaneers c/TB
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/ten/roster r/TEN
https://overthecap.com/salary-cap/tennessee-titans c/TEN
https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/wsh/roster r/WSH
https://overthecap.com/salary-cap/washington-commanders c/WSH
""".strip().splitlines()))
teams={k['team']['abbreviation']:{'name':k['team']['displayName'],'slug':k['team']['slug'],'color':k['team']['color']} for k in read('teams')['sports'][0]['leagues'][0]['teams']}
for g in read('stand')['children']:
 for e in g['standings']['entries']:
  a=e['team']['abbreviation'];v={i['name']:i['displayValue']for i in e['stats']};teams[a].update(record=v['overall'],conf=g['abbreviation'],pct=float(v['winPercent']),diff=v['pointDifferential'])
for row in doc('cap').xpath('//*[@id="season-2027"]//tr[td]'):
 a=row.xpath('.//a/@class')[0].split()[-1].replace('WAS','WSH');teams[a]['space']=money(clean(row[1]))
picks=[]
for r,table in enumerate(doc('order').xpath('//table[@class="full-draft"]'),1):
 for tr in table.xpath('.//tr'):
  ts=[x.split('/')[-1].split('.')[0].upper() for x in tr.xpath('.//img/@src')]
  picks.append([r,ts[0],ts[-1]])
assert all(t in teams for p in picks for t in p[1:]) and 245<=len(picks)<=265
players=[];seen=set()
for a,t in teams.items():
 assert 'space' in t and 'record' in t
 d=doc('c/'+a);sheets={}
 for yr in range(2026,2033):
  for row in d.xpath(f'//*[@id="y{yr}"]//table[contains(@class,"contracted-players")]//tr[td]'):
   cells=row.xpath('./td')
   if len(cells)<15 or 'Void' in clean(cells[1]) or not cells[0].xpath('.//a'):continue
   n=norm(clean(cells[0]));hit=money(clean(cells[11]));dead=cells[13].xpath('.//*[@class="trade"]');late=cells[13].xpath('.//*[@class="june_1_trade"]')
   if not hit or not dead:continue
   sheets.setdefault(n,{})[yr]=[hit,money(clean(dead[0])),max(0,hit-money(clean(cells[2]))-money(clean(cells[3]))),money(clean(late[0])) if late else None,money(clean(cells[1])),money(clean(cells[9]))]
 assert sum(2027 in v for v in sheets.values())>10,a
 reserves={}
 for table in d.xpath('//*[@id="y2026"]//table[contains(@class,"non-active")]'):
  if table.getprevious() is None or clean(table.getprevious()) not in ('Injured Reserve','Physically Unable to Perform','Non-Football Injury'):continue
  for row in table.xpath('./tbody/tr[td]|./tr[td]'):
   if len(row)!=2 or not row[0].xpath('.//a'):continue
   key=norm(clean(row[0]))
   reserves[key]=money(clean(row[1])) if key not in reserves else 0
 for group in read('r/'+a)['athletes']:
  if group['position'] in ['practiceSquad','suspended']:continue
  for p in group['items']:
   if p['id'] in seen:continue
   seen.add(p['id']);name=p['fullName'];k=norm(name);sh=sheets.get(k,{})
   players.append([a,name,p['position']['abbreviation'],int(p['id']),p.get('age',0),sh.get(2026,[reserves.get(k,0) if group['position']=='injuredReserveOrOut' else 0])[0],*sh.get(2027,[0,0,0])[:3],max(sh,default=0),group['position']=='injuredReserveOrOut', *sh.get(2027,[0,0,0,None,None,None])[3:],[sh.get(y,[0])[0] for y in range(2028,2033)],sh.get(2026,[None]*5)[4],[sh.get(y,[None]*5)[4] for y in range(2028,2033)]])
   contract=p.get('contract') or {}
   amount=contract.get('salary')
   if players[-1][15] is None and (contract.get('season') or {}).get('year')==2026 and isinstance(amount,int) and 0<amount<200000000:
    players[-1].append(amount)
assert len(players)>1600
board={}
for e in doc('tank').xpath('//*[@class="mock-row-player"]/..'):
 rank=clean(e[0])
 if rank!='NR' and (not rank.isdigit() or int(rank)>500):continue
 n=clean(e.xpath('.//*[@class="mock-row-name"]')[0]);pos=e.get('data-pos');school=e.xpath('.//img/@alt')[0];dims=e.xpath('.//*[@class="section height-weight"]/div')
 stats=[clean(x[0])+' '+clean(x[1]) for x in e.xpath('.//*[@class="stat"]')if len(x)>1][:4]
 if school=="Notre Dame" and n=="Tae Johnson":n="Brauntae Johnson"
 board.setdefault(norm(n),[n,pos,school,' '.join(map(clean,dims)),int(rank) if rank!='NR' else 0,0,stats,0])
for cell in doc('cbs').xpath('//td[contains(@class,"cell-rank")]'):
 r=cell.getparent();rank,n,school,yr,pos,pr,ht,wt=map(clean,r[:8])
 if school=="Notre Dame" and n=="Tae Johnson":n="Brauntae Johnson"
 x=board.setdefault(norm(n),[n,pos,school,ht+' · '+wt+' lbs',0,0,[],0]);x[5]=int(rank)
 if not x[6]:
  stats=r.getnext().xpath('.//table//tr')
  if len(stats)>1:x[6]=[clean(k)+' '+clean(v)for k,v in zip(stats[0],stats[1])if clean(v)!='—'][:5]

assert '2027' in doc('order').xpath('//title')[0].text and '2027' in doc('tank').xpath('//title')[0].text
assert len(teams)==32 and len(set(t for r,k,t in picks if r==1))==32
assert {p[0] for p in picks}==set(range(1,8)) and sum(p[0]==1 for p in picks)==32
assert len(board)>=len(picks) and len(board)<=650 and len(players)<=3000
assert sum(bool(x[4]) for x in board.values())>=100 and sum(bool(x[5]) for x in board.values())>=100
assert sum(bool(p[6]) for p in players)>1000 and all(sum(x[0]==k for x in players)>=35 for k in teams)
assert all(re.fullmatch('[0-9a-fA-F]{6}',t['color']) for t in teams.values())
assert all(0<=p[6]<200000000 and p[7]>=0 and p[8]>=0 and p[9]<=2032 for p in players)
faces={(norm(p[0]),p[2]):p[7] for p in old['board']}
for p in board.values():p[7]=faces.get((norm(p[0]),p[2]),0)
ranked=sorted(board.values(),key=lambda x:((x[4]or 210)+(x[5]or 235))/2)
data=dict(teams=teams,picks=picks,board=ranked,date=datetime.datetime.now(ZoneInfo('America/New_York')).date().isoformat(),players=players)
out=json.dumps(data,ensure_ascii=False,separators=(',',':'))
assert not re.search(r'[<>`]',out) and len(out)<550000
print(data['date'],len(teams),len(picks),len(players),len(ranked),sum(bool(p[7])for p in ranked))
(root/'nfl-current.json').write_text(out)
