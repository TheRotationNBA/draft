"""Compare NBA.com with SalarySwish. Run at the repo root with Python 3.10+."""
import re
import html as markup
import unicodedata
from datetime import date, datetime, timezone
import os

def canonical(n):
    key = re.sub('[^a-z]', '', unicodedata.normalize('NFD',n.lower()))
    key = re.sub('(jr|sr|iii|ii)$','',key)
    return {'nicclaxton':'nicolasclaxton','zackaustin':'zachaustin','ronaldholland':'ronholland',
            'bubcarrington':'carltoncarrington','alexsarr':'alexandresarr','boneshyland':'nahshonboneshyland',
            'yanghansen':'hansenyang','svimykhailiuk':'sviatoslavmykhailiuk','yanickonanniederhauser':'yanicniederhauser',
            'camchristie':'cameronchristie','davidjonesgarcia':'davidjones'}.get(key,key)

def contract_review(book, current, sheets, special):
    """Report every special-contract discrepancy before writing any rows."""
    issues = []
    for row in book:
        name = row[1]
        if name not in special:
            continue
        team = current[name][0]
        years = sheets[team][2][canonical(name)]
        if years != row[4:] or team != row[0]:
            issues.append(f'{name}: saved {row[0]} {row[4:]!r}; source {team} {years!r}')
    return issues

# These exact source contradictions were independently reviewed on Dec 30.
# SalarySwish labels Towns' new deal unconfirmed; reporting identifies a final-year
# option. The Warriors/Wizards transaction was still awaiting league approval.
# Do not change the saved option, move a player, or partially publish any payroll.
# https://www.salaryswish.com/players/karl-anthony-towns
# https://basketball.realgm.com/wiretap/289114/Karl-Anthony-Towns-Extension-Starts-At-Lowest-Salary-For-Next-Season
# https://www.cbsnews.com/sanfrancisco/news/warriors-wizards-trade-anthony-davis-draymond-green/
TRACKED_SPECIAL_REVIEW = {
    'Karl-Anthony Towns': (
        'NYK', ['57078728','49107143','53035714','56964286','P60892857','UFA'],
        'NYK', ['57078728','49107143','53035714','56964286','60892857','UFA']),
    'Draymond Green': (
        'GSW', ['27678571','UFA','','','',''],
        'WAS', ['27678571','UFA','','','','']),
}
REVIEW_START = date(2026,12,30)
REVIEW_END = date(2027,1,3)

def tracked_special_hold(issues, checked):
    """A short-lived known hold, not a reconciliation or a change to eligibility.

    Any unexpected detail, extra issue, empty list, or expired review is a failure.
    This is opt-in in the scheduled production workflow; preflight stays strict.
    """
    expected = {
        f'{name}: saved {old_team} {old_years!r}; source {new_team} {new_years!r}'
        for name,(old_team,old_years,new_team,new_years) in TRACKED_SPECIAL_REVIEW.items()
    }
    return (REVIEW_START <= checked <= REVIEW_END and bool(issues)
            and len(set(issues)) == len(issues) and set(issues) <= expected)

def mark_roster_status(source, checked, state):
    """Only update the visitor-facing review label; do not edit any roster data."""
    if state not in ('held','verified') or type(checked) is not date:
        raise ValueError('Invalid roster review state')
    stamp = checked.strftime('%b %d, %Y').replace(' 0',' ')
    text = (
        '<strong>NBA roster and salary refresh on hold.</strong> '
        'Last checked '+stamp+' (UTC). The last verified payroll remains in use; '
        'reported transactions and disputed contract terms are not applied until reconciled.'
        if state == 'held' else
        '<strong>NBA roster and salary refresh verified.</strong> '
        'All team salary sheets and modeled roster memberships reconciled '+stamp+' (UTC). '
        'Future transactions and contracts may change.'
    )
    paragraph='<p id="rosterDataStatus" role="status">'+text+' <a href="https://github.com/TheRotationNBA/draft/actions/workflows/roster-check.yml" target="_blank" rel="noopener">Data review history</a>.</p>'
    pattern=r'<p id="rosterDataStatus" role="status">.*?</p>'
    marker='<details><summary>Contract data · 2026–27</summary>'
    matches=list(re.finditer(pattern,source,flags=re.S))
    if len(matches)>1 or (not matches and source.count(marker)!=1):
        raise ValueError('NBA roster review label marker is missing or duplicated')
    if matches:
        return re.sub(pattern,lambda _:paragraph,source,count=1,flags=re.S)
    return source.replace(marker,paragraph+marker,1)

def report_roster_state(state):
    if state not in ('held','verified'):
        raise ValueError('Invalid roster review state')
    output=os.environ.get('GITHUB_OUTPUT')
    if output:
        with open(output,'a',encoding='utf-8') as f:
            f.write('roster_status='+state+'\n')
    summary=os.environ.get('GITHUB_STEP_SUMMARY')
    if summary:
        with open(summary,'a',encoding='utf-8') as f:
            if state=='held':
                f.write('## NBA payroll: HELD — NOT REFRESHED\nLast verified payroll retained. The known special-contract source disagreements are unresolved; no roster, player-option, cap or eligibility data was published. The scheduled check will retry sources; new discrepancies or an expired review fail the workflow.\n')
            else:
                f.write('## NBA payroll: VERIFIED\nAll 30 team salary sheets and modeled roster memberships reconciled.\n')

def roster_metadata(position, number):
    """Treat the existing em dash for an unknown jersey as unknown, never a guess."""
    if number == '—' or number is None:
        number = ''
    if not isinstance(position,str) or not re.fullmatch('[CFG](-[CFG])?',position):
        raise ValueError('Invalid roster position')
    if not isinstance(number,str) or not re.fullmatch('[0-9]{0,2}',number):
        raise ValueError('Invalid roster jersey')
    return position,number

def membership_review(team, names, players):
    """Return exact discrepancies, using canonical keys rather than guesses."""
    missing = sorted(set(names) - set(players))
    extra = sorted(set(players) - set(names))
    if not missing and not extra and len(names) == len(players):
        return None
    return f'{team}: missing salary rows {missing!r}; unmatched salary rows {extra!r}; roster {len(names)}, contracts {len(players)}'

def clean(x):
    return ' '.join(markup.unescape(re.sub('<[^>]+>', '', x)).split())

def money(x):
    return int(x.replace(',','').replace('$',''))

def read_sheet(source, team=None):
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
        # Verified Chicago waiver (2026-12-24); SalarySwish retains a stale
        # "Roster" row marked UFA. The published roster already excludes him.
        # https://www.nba.com/bulls/news/bulls-waive-drew-peterson
        # Do not bypass any active charge or any other player's missing salary.
        if team == 'CHI' and key == 'drewpeterson' and status == 'Roster' and years[0] in ('UFA','UFA (WAIVED)') and not any(years[1:]):
            print('CHI: excluded verified waived Peterson from active contracts; team cap summary retained.')
            continue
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
    parser.add_argument('--allow-tracked-hold',action='store_true',help='Scheduled production only: publish a dated hold notice without modifying payroll when all special discrepancies exactly match the active reviewed hold')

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
        return [(r["PLAYER"], (code, r["POSITION"], str(r["NUM"] if r["NUM"] is not None else ""))) for r in rows]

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
                print(f'::warning::{code} has an additional ESPN listing: {ascii(player["displayName"])}. No addition without a matching NBA record and salary sheet.')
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
        return code,read_sheet(source, code)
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
    # ESPN may lag the verified Hepburn signing. Only retain him when the
    # current Utah salary sheet agrees during this short review window.
    # https://www.nba.com/jazz/news/utah-jazz-sign-chucky-hepburn-to-two-way-contract
    today=datetime.now(timezone.utc).date()
    if reader is alternate and today <= date(2027,1,4):
        name,code='Chucky Hepburn','UTA'
        if name in saved and name not in current and saved[name] == code and canonical(name) in sheets[code][2]:
            row=next(p for p in book if p[1]==name)
            current[name]=(code,row[2],row[3])
            print('::warning::Retained verified membership from official Dec 26 record and live contract sheet:',name,code)
    # AP/Reuters and NBA.com player news report the Dec 28 Denver release.
    # The current SalarySwish team sheet moves his $2,449,421 charge to dead cap.
    # The published active roster is already updated. A stale Denver roster
    # listing is not a new signing; never disregard a different team or a new contract.
    # https://www.salaryswish.com/teams/nuggets
    # https://www.nba.com/nuggets/player/201942/demar-derozan
    if today <= date(2027,1,4) and 'DeMar DeRozan' not in saved and current.get('DeMar DeRozan',(None,))[0]=='DEN' and canonical('DeMar DeRozan') not in sheets['DEN'][2]:
        current.pop('DeMar DeRozan')
        print('::warning::Stale Denver roster entry excluded; documented waiver charge retained in team cap.')
    changes = sorted(n for n in current.keys() | saved.keys() if saved.get(n) != current.get(n, (None,))[0])
    if set(current)!=set(saved):
        raise SystemExit('New or removed players require identity, contract and eligibility checks: '+', '.join(sorted(set(current)^set(saved))))
    if len(changes)>16:
        raise SystemExit('Review unusually large transaction batch.')
    special=set(json.loads(html.split('const bonusContracts=new Map(Object.entries(')[1].split('))')[0]))
    special.update(json.loads(html.split('const partialBase=new Map(Object.entries(')[1].split('))')[0]))
    membership_issues=[]
    for team,(_,_,players) in sheets.items():
        names=[canonical(n) for n,(t,_,_) in current.items() if t==team]
        issue=membership_review(team,names,players)
        if issue: membership_issues.append(issue)
    if membership_issues:
        for issue in membership_issues:
            print('::error::Roster and contracts disagree: '+issue)
        raise SystemExit(f'{len(membership_issues)} team memberships require review; existing payroll unchanged.')
    for team,(amounts,flag,players) in sheets.items():
        total=sum(int(v[0].lstrip('PT')) for v in players.values())
        if amounts[0]+amounts[1]!=164961000 or total>amounts[0]+5000000 or not 60000000<amounts[0]<450000000:
            raise ValueError(f'{team} cap reconciliation failed')
        clubs[team][3:5]=[amounts,total]
        if flag:hard[team]=flag
        else:hard.pop(team,None)
    # Validate all team caps and roster metadata before allowing any tracked hold.
    for name,(team,pos,num) in current.items():
        try:
            pos,num=roster_metadata(pos,num)
        except ValueError as exc:
            raise ValueError(f'{name} ({team}): {exc}') from None
        current[name]=(team,pos,num)
    special_issues=contract_review(book,current,sheets,special)
    if special_issues:
        if args.apply and args.allow_tracked_hold and tracked_special_hold(special_issues,today):
            for issue in special_issues:
                print('::warning::Tracked, unresolved special salary review: '+issue)
            # This only inserts/replaces one dated notice; the book, clubs and hard-cap
            # variables in the input HTML are untouched. No model payroll is written.
            held=mark_roster_status(html,today,'held')
            if held!=html:
                page.write_text(held,encoding='utf-8')
            report_roster_state('held')
            print('KNOWN HOLD: NBA payroll NOT REFRESHED. Last verified data retained.')
            return
        for issue in special_issues:
            print('::error::Special salary allocation review: '+issue)
        raise SystemExit(f'{len(special_issues)} special salary terms need new allocation checks; existing payroll unchanged.')
    for row in book:
        team,pos,num=current[row[1]]
        years=sheets[team][2][canonical(row[1])]
        row[0]=team
        row[2:]=[pos,num]+years
    def encode(o):return json.dumps(o,ensure_ascii=False,separators=(',',':'))
    updated=html.replace(',book='+raw,',book='+encode(book),1).replace('const clubs='+rawclubs,'const clubs='+encode(clubs),1)
    updated=updated.replace('const existingCaps='+rawhard,'const existingCaps={'+','.join(f'{k}:{v}' for k,v in hard.items())+'}',1)
    print(f'{len(book)} active players and {len(clubs)} team sheets reconciled.')
    if args.apply:
        updated=mark_roster_status(updated,today,'verified')
        report_roster_state('verified')
    if updated==html:
        print('No updates required.')
    elif args.apply:
        page.write_text(updated,encoding='utf-8')
    else:raise SystemExit('Verified changes ready. Use --apply.')

if __name__=='__main__':
    main()

