from pathlib import Path
from datetime import date
import json,sys,subprocess,time
p=Path('scope-wire.json')
data=json.loads(p.read_text()) if p.exists() else {}
updated=[]
for league,sport in [('nba','basketball'),('nfl','football')]:
 url=f'https://site.api.espn.com/apis/site/v2/sports/{sport}/{league}/transactions'
 for attempt in range(3):
  try:
   src=Path(league+'api').read_bytes() if '--cache' in sys.argv else subprocess.check_output(['curl','-fsSL','--compressed','--max-time','30',url])
   rows=[]
   for item in json.loads(src)['transactions']:
    dt=date.fromisoformat(item['date'][:10]).isoformat()
    name=item['team']['displayName'].strip()
    detail=' '.join(item['description'].split())
    if name and 0<len(detail)<=1200:rows.append([dt,name,detail])
   rows.sort(key=lambda x:x[0],reverse=True)
   if not rows or (data.get(league) and rows[0][0]<data[league][0][0]):raise ValueError('empty or older feed')
   data[league]=rows[:15];updated.append(league)
   print(league,len(rows),rows[0][0]);break
  except Exception as ex:
   if attempt<2:time.sleep(2**attempt)
   else:print(f'::warning::Retaining previous {league} feed. {ex}')
if not updated or not all(data.get(k) for k in ['nfl','nba']):raise SystemExit(1)
p.write_text(json.dumps(data,ensure_ascii=False))
