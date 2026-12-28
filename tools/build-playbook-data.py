"""Build Playbook snapshot from existing published simulator data; does not scrape a new source."""
import json,re
from pathlib import Path
root=Path(__file__).resolve().parent.parent
def loadjs(file,name):
 s=(root/file).read_text(); m=re.search(r'\b'+name+r'\s*=\s*(?=[\[{])',s)
 if not m: raise ValueError(name)
 return json.JSONDecoder().raw_decode(s[m.end():])[0]
nba=loadjs('index.html','book'); clubs=loadjs('index.html','clubs')
nba_rights=loadjs('index.html','commitments')
nf=loadjs('football.html','baseline'); nfl_transfers=loadjs('football.html','transfers'); nfl_review=loadjs('football.html','reviewedPicks')
def cash(s):
 if isinstance(s,(int,float)):return s if s>0 else None
 s=str(s).lstrip('PT');return int(s) if s.isdigit() and int(s)>0 else None
def team_nba():
 out={}
 for code, c in clubs.items():
  rs=[]
  for p in nba:
   if p[0]!=code:continue
   rs.append({'id':p[1],'name':p[1],'pos':p[2],'hits':[cash(x) for x in p[4:]]})
  rights=[{'year':2000+int(x[:2]),'round':int(x[2]),'term':x[3:]} for x in nba_rights[code].split() if len(x)>3 and x[:3].isdigit()]
  out[code]={'name':c[0],'link':c[1],'capSource':c[2],'roster':rs,'rights':rights,'other':c[3][0]-c[4],'teamHit':c[3][0]}
 return out
def team_nfl():
 out={}
 for code,c in nf['teams'].items():
  rs=[]
  for p in nf['players']:
   if p[0]!=code:continue
   rs.append({'id':str(p[3]),'name':p[1],'pos':p[2],'age':p[4],'hits':[cash(p[5]),cash(p[6])]+[cash(x) for x in (p[14] or [])],'end':p[9],'dead':cash(p[7]),'injured':bool(p[10])})
  out[code]={'name':c['name'],'link':'https://www.nfl.com/teams/'+c['slug']+'/', 'capSource':'https://www.spotrac.com/nfl/'+c['slug']+'/cap/','roster':rs,'space':c['space'],'rights':[{'year':2027,'round':r,'term':'From '+orig if code!=orig else 'Own', 'owner':owner, 'original':orig} for r,owner,orig in nf['picks'] if owner==code]}
 for year in [2028,2029]:
  for rnd in range(1,8):
   for original in out:
    key=f'{year}-{rnd}-{original}'; owner=nfl_transfers.get(key,original)
    if owner in out:
     out[owner]['rights'].append({'year':year,'round':rnd,'term':'From '+original if owner!=original else 'Own','owner':owner,'original':original,'locked':key in nfl_review})
 return out
stock=json.loads((root/'draft-stock-base.json').read_text())
data={'version':1,'snapshot':'Published 2026–27 simulator data, fixed at Playbook release. Not a current live contract feed.','NBA':{'teams':team_nba(),'cap':164961000,'ceiling':221686000,'board':stock['NBA']['current']},'NFL':{'teams':team_nfl(),'cap':301200000,'board':stock['NFL']['current'],'date':nf['date']},
 'movies':[q for q in loadjs('clubhouse.js','banks')['Movies'] if len(q)>6 and q[6].get('kind')=='context']}
# real NFL team cap varies; avoid treating illustrative use as known league cap
data['NFL'].pop('cap')
(root/'playbook-data.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
print('Teams',len(data['NBA']['teams']),len(data['NFL']['teams']),'NBA players',sum(len(t['roster']) for t in data['NBA']['teams'].values()),'NFL players',sum(len(t['roster']) for t in data['NFL']['teams'].values()),'movie scenes reused',len(data['movies']))
