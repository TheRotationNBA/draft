"""Refresh the 2026–27 snapshot. Never replace a verified order with a projection."""
import re,json,html,random,sys,os
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
from urllib.request import urlopen,Request
from fractions import Fraction
from time import sleep
teams='ATL BKN BOS CHA CHI CLE DAL DEN DET GSW HOU IND LAC LAL MEM MIA MIL MIN NOP NYK OKC ORL PHI PHX POR SAC SAS TOR UTA WAS'.split()
cities='Atlanta|Brooklyn|Boston|Charlotte|Chicago|Cleveland|Dallas|Denver|Detroit|Golden State|Houston|Indiana|LA Clippers|Los Angeles Lakers|Memphis|Miami|Milwaukee|Minnesota|New Orleans|New York|Oklahoma City|Orlando|Philadelphia|Phoenix|Portland|Sacramento|San Antonio|Toronto|Utah|Washington'.split('|')
codes=dict(zip(cities,teams))
codes.update({'Los Angeles Clippers':'LAC','LA Lakers':'LAL'})
url='https://site.api.espn.com/apis/v2/sports/basketball/nba/standings?season=2027&seasontype=2'
official='https://pr.nba.com/2027-nba-draft-lottery-results/'
def get(url):
 for attempt in range(3):
  try:
   with urlopen(Request(url,headers={'User-Agent':'TheRotationStandings/1.0'}),timeout=30) as r:return r.read().decode()
  except Exception:
   if attempt==2:raise
   sleep(3)
def check(picks):
 if len(picks)!=60:raise ValueError('Missing draft slots')
 for start in (0,30):
  if sorted(t for o,t in picks[start:start+30])!=teams or any(o not in teams for o,t in picks):raise ValueError('Invalid original or recipient team')
def parse_order(page,year=2027):
 text=html.unescape(re.sub('<[^>]+>','\n',page)).replace('\xa0',' ')
 if not re.search(r'NBA Draft Lottery '+str(year),text,re.I):raise ValueError('Unexpected NBA announcement')
 picks=[]
 for m in re.finditer(r'^\s*(\d{1,2})[.)]\s*([^\n]+)',text,re.M):
  n,line=m.groups()
  if int(n)!=len(picks)+1:raise ValueError('Out of sequence')
  owner,_,via=line.strip().partition(' (from ')
  origin=re.split(' via |\\)',via.removeprefix('the '))[0] or owner
  picks.append([codes[owner],codes[origin]])
 check(picks)
 if year==2027 and [x[1] for x in picks[30:46]]!=[x[1] for x in picks[:16]][::-1]:raise ValueError('Check second-round sequence')
 return picks
def extract(d):
 if d['season']['year']!=2027:raise ValueError('Wrong season')
 rows={}
 for c in d['children']:
  for e in c['standings']['entries']:
   t=e['team']['abbreviation']
   t={'NY':'NYK','WSH':'WAS','UTAH':'UTA','SA':'SAS','GS':'GSW','NO':'NOP'}.get(t,t)
   stats={k['name']:k for k in e['stats']}
   rank,w,l=[int(stats[k]['value']) for k in ('playoffSeed','wins','losses')]
   if min(w,l)<0 or not 1<=w+l<=82:raise ValueError('Invalid record')
   rows[t]=dict(name=e['team']['displayName'],conference=c['abbreviation'],rank=rank,w=w,l=l,gb=stats['gamesBehind']['displayValue'],last=stats['Last Ten Games']['displayValue'],streak=stats['streak']['displayValue'])
 if sorted(rows)!=teams or sum(x['w']-x['l'] for x in rows.values()):raise ValueError('Incomplete league snapshot')
 for c in ('East','West'):
  if sorted(v['rank'] for v in rows.values() if v['conference']==c)!=list(range(1,16)):raise ValueError('Missing seed')
 return rows
def forecast(rows,week):
 def key(t):
  r=rows[t];return (Fraction(r['w'],r['w']+r['l']),t)
 def group(lo,hi):return sorted([t for t in rows if lo<=rows[t]['rank']<=hi],key=key)
 seed=group(11,15)+group(9,10)+group(8,8)
 remaining=seed.copy();rng=random.Random(week);first=[]
 for n in range(1,17):
  allowed=[t for t in remaining if not(n==1 and t=='WAS' or n<=5 and t=='UTA')]
  floor=[t for t in remaining if t in seed[:3]]
  if floor and len(floor)==13-n:allowed=floor
  pick=rng.choices(allowed,weights=[([2]*3+[3]*7+[2]*4+[1]*2)[seed.index(t)] for t in allowed])[0]
  first.append(pick);remaining.remove(pick)
 tail=group(1,7);first+=tail
 baseline=json.JSONDecoder().raw_decode(Path('index.html').read_text().split('const projection=')[1])[0]
 one={t:o for o,t in baseline[:30]};two={t:o for o,t in baseline[30:]}
 def pos(t):return first.index(t)+1
 def assign(ts,owners):one.update(zip(sorted(ts.split(),key=pos),owners.split()))
 for t,k,o in [('DAL',2,'CHA'),('DEN',5,'OKC'),('MIA',14,'CHA'),('LAL',4,'MEM'),('NYK',16,'NOP')]:
  one[t]=t if pos(t)<=k else o
 if pos('SAS')<=16:
  one['SAS']='SAC';two['SAC']=two['CHA']='OKC'
 assign('CLE MIN UTA','MEM UTA PHX')
 assign('MIL NOP','NOP ATL' if max(pos('MIL'),pos('NOP'))>4 else 'NOP MIL')
 assign('BKN HOU PHX','HOU HOU BKN')
 pool='LAC OKC'+(' DEN' if pos('DEN')>5 else '')
 order=sorted(pool.split(),key=pos)
 for t in order[:-1]:one[t]='OKC'
 assign(order[-1]+' TOR','LAC TOR')
 result=[[one[t],t] for t in first]+[[two[t],t] for t in first[:16][::-1]+tail]
 check(result)
 return result,seed
def update():
 now=datetime.now(ZoneInfo('America/New_York'));date=now.date().isoformat()
 path=Path('standings.json')
 old=json.loads(path.read_text()) if path.exists() else {}
 if date>'2027-06-30':return
 try:rows=extract(json.loads(Path(sys.argv[1]).read_text() if len(sys.argv)>1 else get(url)))
 except Exception:
  if date<'2027-05-01' or not old:raise
  rows=old['teams']
  print('::warning::Using last complete standings for lottery verification')
 if any(rows[t]['w']+rows[t]['l']<r['w']+r['l'] for t,r in old.get('teams',{}).items()):raise ValueError('Older than saved records')
 projection,seed=forecast(rows,now.strftime('%G-%V'))
 verified=old.get('official')
 if verified:check(verified)
 if date>='2027-05-01' and not verified:
  try:verified=parse_order(get(official))
  except Exception as e:
   print('::warning::No complete verified NBA order yet',str(e))
   if date>='2027-06-01':raise
 data=dict(date=old['date'] if rows == old.get('teams') else date,teams=rows,projected=projection,seed=seed,official=verified,source=official if verified else None)
 if data==old:return
 path.write_text(json.dumps(data,indent=1,ensure_ascii=False)+'\n')
if __name__=='__main__':update()
