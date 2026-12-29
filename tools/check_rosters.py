"""Compare NBA.com with SalarySwish. Run at the repo root with Python 3.10+."""
import re
import html as markup
import unicodedata

def canonical(n):
    key = re.sub('[^a-z]', '', unicodedata.normalize('NFD',n.lower()))
    key = re.sub('(jr|sr|iii|ii)$','',key)
    return {'nicclaxton':'nicolasclaxton','zackaustin':'zachaustin','ronaldholland':'ronholland',
            'bubcarrington':'carltoncarrington','alexsarr':'alexandresarr','boneshyland':'nahshonboneshyland',
            'yanghansen':'hansenyang','svimykhailiuk':'sviatoslavmykhailiuk','yanickonanniederhauser':'yanicniederhauser',
            'camchristie':'cameronchristie','davidjonesgarcia':'davidjones'}.get(key,key)

def clean(x):
    return ' '.join(markup.unescape(re.sub('<[^>]+>', '', x)).split())

def money(x):
    return int(x.replace(',','').replace('$',''))

def read_sheet(source):
    if '2026-27' not in source: raise ValueError('Wrong season')
    summary=' '.join(re.sub('<[^>]*>',' ',source).split())
    amounts=[money(re.search(label+r'\s*:\s*(-?\$[\d,]+)',summary)[1]) for label in ['CAP HIT','CAP ROOM','LUXURY TAX ROOM','1ST APRON ROOM','2ND APRON ROOM']]
    hard=re.search('HARD CAPPED : (No|1st Apron|2nd Apron)',summary)[1]
    hard=0 if hard=='No' else int(hard[0])
    players={}
    for tr in re.findall(r'<tr\b[^>]*>(.*?)</tr>',source,re.S):
        cells=re.findall(r'<td\b[^>]*>(.*?)</td>',tr,re.S)
        if len(cells)!=12 or clean(cells[1]) not in ('Roster','Two-Way','Inactive List'): continue
        name=' '.join(reversed(clean(cells[0]).split(', ')))
        status=clean(cells[1])
        key=canonical(name)
        if key in players:raise ValueError('Name collision '+key)
        years=[]
        for cell in cells[6:]:
            val=clean(cell).replace(',','')
            m=re.match(r'^([PT]?)\$(\d+)',val)
            if m: val=m[1]+m[2]
            elif val not in ('','UFA','RFA','UFA (WAIVED)'): raise ValueError(f'{name} ({status}): unknown contract status {val!r}')
            years.append(val)
        if not re.fullmatch('[TP]?[0-9]+',years[0]):
            raise ValueError(f'{name} ({status}): no current salary; sheet lists {years[0]!r}, future columns {years[1:]!r}')
        players[key]=years
    return amounts,hard,players
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
import urllib.request

def download(url):
    import subprocess
    return subprocess.check_output(['curl','--fail','--silent','--show-error','--location','--proto','=https','--retry','1','--max-time','35',url],timeout=85).decode()

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", type=Path, help="Read local NBA team pages named by team code")
    parser.add_argument("--apply", action="store_true", help="Refresh reconciled rosters and salaries")
    parser.add_argument('--espn',action='store_true',help='Use ESPN for membership and retain verified player metadata')
    args = parser.parse_args()
    page = Path("index.html")
    html = page.read_text(encoding="utf-8")
    clubs = json.loads(html.split("const clubs=", 1)[1].split(",book=", 1)[0])
    raw = html.split(",book=", 1)[1].splitlines()[0]
    book = json.loads(raw)
    if len(clubs) != 30:
        raise RuntimeError("Incomplete team directory")

    def read_team(code):
        url = clubs[code][1]
        if not re.fullmatch(r"https://www\.nba\.com/team/\d+/[a-z0-9-]+", url):
            raise ValueError(url)
        team_id = int(url.split("/")[-2])
        if args.cache:
            source = (args.cache / code).read_text(encoding="utf-8")
        else:
            source=download(url)
        data = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', source, re.S)
        if not data:
            raise ValueError(f"{code} missing NBA data")
        rows = json.loads(data[1])["props"]["pageProps"]["team"]["roster"]
        if not 10 <= len(rows) <= 25 or any(str(r["SEASON"]) != "2026" or int(r["TeamID"]) != team_id for r in rows):
            raise ValueError(f"{code} wrong team, season or roster size")
        return [(r["PLAYER"], (code, r["POSITION"], str(r["NUM"] or ""))) for r in rows]

    def alternate(code):
        abbr={'GSW':'GS','NOP':'NO','WAS':'WSH','UTA':'UTAH','SAS':'SA','NYK':'NY'}.get(code,code)
        url='https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/'+abbr.lower()+'/roster'
        data=json.loads((args.cache.parent/'espn'/code).read_text() if args.cache else download(url))
        if data['team']['abbreviation']!=abbr or data['season']['year']!=2027 or not 10<=len(data['athletes'])<=25:
            raise ValueError(f'{code} invalid ESPN team or season')
        names={canonical(p[1]):p for p in book}
        matched=[]
        for player in data['athletes']:
            old=names.get(canonical(player['displayName']))
            if old is None:
                print(f'::warning::{code} has an additional ESPN listing. No addition without a matching NBA record and salary sheet.')
                continue
            matched.append((old[1],(code,old[2],old[3])))
        return matched

    import subprocess
    reader=alternate if args.espn else read_team
    try:
        initial=reader('BOS')
    except (subprocess.SubprocessError,ValueError,KeyError):
        if args.espn or args.cache:raise
        print('NBA roster unavailable. Using ESPN team membership with existing numbers and positions.')
        reader=alternate
        initial=reader('BOS')
    with ThreadPoolExecutor(max_workers=4) as pool:
        pairs = initial+[p for group in pool.map(reader,[code for code in clubs if code!='BOS']) for p in group]
    current = dict(pairs)
    saved = {row[1]:row[0] for row in book}
    if len(current) != len(pairs) or len(saved) != len(book):
        raise ValueError("Duplicate player names require review")
    changes = sorted(n for n in current.keys() | saved.keys() if saved.get(n) != current.get(n, (None,))[0])
    for name in changes:
        print(name, saved.get(name, "new"), "->", current.get(name, ("absent",))[0])
    def team_pay(code):
        url=clubs[code][2]
        if not re.fullmatch('https://www[.]salaryswish[.]com/teams/[a-z-]+',url):
            raise ValueError('Unexpected salary source')
        if args.cache:
            source=(args.cache.parent/'sheets'/url.split('/')[-1]).read_text()
        else:
            source=download(url)
        return code,read_sheet(source)
    # Report every rejected team, not only the first failed thread. Never write a
    # partial payroll or suppress the failure: all 30 sheets must reconcile.
    sheets, failures = {}, []
    with ThreadPoolExecutor(max_workers=3) as pool:
        futures={code:pool.submit(team_pay,code) for code in clubs}
        for code,future in futures.items():
            try:
                verified_code, row = future.result()
                sheets[verified_code]=row
            except Exception as exc:
                failures.append(f'{code}: {type(exc).__name__}: {exc}')
    if failures:
        for issue in failures: print('::error::Salary sheet rejected: '+issue)
        raise SystemExit(f'{len(failures)} NBA salary sheets require review; existing payroll unchanged.')
    rawclubs=html.split('const clubs=')[1].split(',book=')[0]
    rawhard=html.split('const existingCaps=')[1].splitlines()[0]
    hard={k:int(v) for k,v in re.findall('([A-Z]{3}):([12])',rawhard)}
    if set(current)!=set(saved):
        raise SystemExit('New or removed players require identity, contract and eligibility checks.')
    if len(changes)>16:
        raise SystemExit('Review unusually large transaction batch.')
    special=set(json.loads(html.split('const bonusContracts=new Map(Object.entries(')[1].split('))')[0]))
    special.update(json.loads(html.split('const partialBase=new Map(Object.entries(')[1].split('))')[0]))
    for team,(amounts,flag,players) in sheets.items():
        names=[canonical(n) for n,(t,_,_) in current.items() if t==team]
        if set(names)!=set(players) or len(names)!=len(players):
            raise ValueError(f'{team} roster and contracts disagree')
        total=sum(int(v[0].lstrip('PT')) for v in players.values())
        if amounts[0]+amounts[1]!=164961000 or total>amounts[0]+5000000 or not 60000000<amounts[0]<450000000:
            raise ValueError(f'{team} cap reconciliation failed')
        # The simulator models Peterson separately from Chicago's listed cap hit.
        # Exclude his listed hit from both totals so teamTotal adds the model once.
        if team == 'CHI':
            listed = players.get(canonical('Drew Peterson'))
            if listed != ['1689256', 'RFA', '', '', '', '']:
                raise SystemExit('Review Drew Peterson contract and Chicago payroll estimate.')
            amounts = amounts.copy()
            amounts[0] -= int(listed[0])
            for i in range(1, len(amounts)):
                amounts[i] += int(listed[0])
            total -= int(listed[0])
        clubs[team][3:5]=[amounts,total]
        if flag:hard[team]=flag
        else:hard.pop(team,None)
    for row in book:
        team,pos,num=current[row[1]]
        if not re.fullmatch('[CFG](-[CFG])?', pos) or not re.fullmatch('[0-9]{0,2}',num):
            raise ValueError('Invalid roster metadata')
        years=sheets[team][2][canonical(row[1])]
        if row[1] == 'Drew Peterson':
            years = ['1750000', *years[1:]]
        if row[1] in special and (years!=row[4:] or team!=row[0]):
            raise SystemExit('Special salary terms need a new allocation check for '+row[1])
        row[0]=team
        row[2:]=[pos,num]+years
    def encode(o):return json.dumps(o,ensure_ascii=False,separators=(',',':'))
    updated=html.replace(',book='+raw,',book='+encode(book),1).replace('const clubs='+rawclubs,'const clubs='+encode(clubs),1)
    updated=updated.replace('const existingCaps='+rawhard,'const existingCaps={'+','.join(f'{k}:{v}' for k,v in hard.items())+'}',1)
    print(f'{len(book)} active players and {len(clubs)} team sheets reconciled.')
    if updated==html:
        print('No updates required.')
    elif args.apply:
        page.write_text(updated,encoding='utf-8')
    else:raise SystemExit('Verified changes ready. Use --apply.')

if __name__=='__main__':
    main()
