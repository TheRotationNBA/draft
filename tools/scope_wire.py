from lxml import html
from pathlib import Path
from datetime import datetime,timedelta
from zoneinfo import ZoneInfo
import json,sys,subprocess
now=datetime.now(ZoneInfo("America/New_York"))
p=Path("scope-wire.json")
data=json.loads(p.read_text()) if p.exists() else {}
success=False
for league in ["nba","nfl"]:
 try:
  src=Path(league+"trans").read_bytes() if "--cache" in sys.argv else subprocess.check_output(['curl','-fsSL','--max-time','35','--retry','2','https://www.espn.com/'+league+'/transactions'])
  rows=[]
  for block in html.fromstring(src).xpath('//div[@class="ResponsiveTable"]'):
   dt=datetime.strptime(block[0].text_content().strip()+str(now.year),"%A, %B %d%Y").date()
   if dt>now.date()+timedelta(days=1):dt=dt.replace(year=dt.year-1)
   for row in block.xpath('.//tbody/tr'):
    logos=row.xpath('.//img/@alt')
    if not logos or len(row)<2:continue
    detail=' '.join(row[1].text_content().split())
    if not detail or len(detail)>1200:continue
    rows.append([str(dt),logos[0],detail])
   if len(rows)>=15:break
  if not rows or (data.get(league) and rows[0][0]<data[league][0][0]):raise ValueError('empty or older feed')
  data[league]=rows[:15];success=True
  print(league,len(rows),rows[0][0])
 except Exception as ex:print('Retaining previous feed',league,ex)
if not success or len(data)<2:raise SystemExit(1)
p.write_text(json.dumps(data,ensure_ascii=False))
