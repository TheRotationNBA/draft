#!/usr/bin/env python3
"""Render eight older sports visitor tutorials from verified local UI."""
import io,json,pathlib,subprocess,math,hashlib,threading,functools,datetime as dt
from zoneinfo import ZoneInfo
from urllib.parse import urlparse,parse_qs
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from PIL import Image,ImageDraw,ImageFont,ImageStat,ImageChops
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path.cwd();OUT=ROOT/'tutorials';WORK=ROOT/'.sports-older-tutorial-work';OUT.mkdir(exist_ok=True);WORK.mkdir(exist_ok=True)
SOURCE='5d85c329bd3ee85ca6a0b6a69b1a0046534025f0';FONTS='/usr/share/fonts/truetype/dejavu/'
def font(size,bold=False):return ImageFont.truetype(FONTS+('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf'),size)
def run(*args):
    try:subprocess.run(list(args),check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
    except subprocess.CalledProcessError as e:raise RuntimeError(e.stderr.decode(errors='replace')) from e
def probe(path):return json.loads(subprocess.check_output(['ffprobe','-v','error','-show_format','-show_streams','-of','json',str(path)]))
def wrap(draw,s,f,w):
    out=[];line=''
    for word in s.split():
        candidate=(line+' '+word).strip()
        if draw.textlength(candidate,font=f)>w and line:out.append(line);line=word
        else:line=candidate
    if line:out.append(line)
    return out
def textblock(d,txt,x,y,f,color,w,spacing=9):
    for line in wrap(d,txt,f,w):d.text((x,y),line,font=f,fill=color);y+=f.size+spacing
    return y
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'

NOW=dt.datetime.now(dt.timezone.utc)
TODAY=NOW.astimezone(ZoneInfo('America/New_York')).date()
TEAMS={
'NBA':[('901','EXN','Example North'),('902','EXB','Example Bay'),('903','EXW','Example West')],
'NFL':[('911','DEM','Demo East'),('912','DOW','Demo West'),('913','DOS','Demo South')]}
def team(t):
    return {'id':t[0],'abbreviation':t[1],'displayName':t[2],'name':t[2]}
def standings(l):
    rows=[]
    for i,t in enumerate(TEAMS[l]):
        vals={'wins':12-i*2,'losses':8+i*2,'winPercent':round((12-i*2)/20,3),'playoffSeed':i+1,'gamesBehind':i*2,'lastTen':'6-4','streak':'W1','ties':0,'pointsFor':112-i*5,'pointsAgainst':105+i*3,'pointDifferential':7-i*8}
        rows.append({'team':team(t),'stats':[{'name':k,'value':v,'displayValue':str(v)} for k,v in vals.items()]})
    return {'children':[{'name':'Illustrative standings group','standings':{'entries':rows}}]}
def event(l,day,phase='post'):
    a,b=TEAMS[l][:2];id=str(int(day.strftime('%Y%m%d'))*10+(1 if l=='NBA' else 2))
    stamp=day.isoformat()+'T22:00:00Z';stat={'state':phase,'completed':phase=='post','shortDetail':'Final' if phase=='post' else 'Scheduled','description':'Illustrative sample only'}
    teams=[{'team':team(a),'homeAway':'away','score':'96' if phase=='post' else None,'linescores':[{'displayValue':str(x)} for x in [20,25,24,27]]},{'team':team(b),'homeAway':'home','score':'104' if phase=='post' else None,'linescores':[{'displayValue':str(x)} for x in [26,24,28,26]]}]
    return {'id':id,'date':stamp,'competitions':[{'date':stamp,'competitors':teams,'status':{'type':stat}}]}
def summary(l,id):
    d=dt.datetime.strptime(str(id)[:-1],'%Y%m%d').date();g=event(l,d);a,b=TEAMS[l][:2]
    totals=[{'team':team(t),'statistics':[{'name':'fieldGoals','label':'Field goals','displayValue':v},{'name':'rebounds','label':'Rebounds','displayValue':r}]} for t,v,r in [(a,'35-80','38'),(b,'40-82','45')]]
    players=[]
    for i,(t,arr) in enumerate([(a,[('991','Example Player One',['28','6','7','4-8']),('992','Example Player Two',['14','12','3','0-2'])]),(b,[('993','Example Player Three',['24','8','5','3-6'])])]):
        players.append({'team':team(t),'statistics':[{'name':'scoring','text':'Sample player statistics','labels':['PTS','REB','AST','3PT'],'athletes':[{'athlete':{'id':j,'displayName':n},'stats':v} for j,n,v in arr]}]})
    return {'header':{'id':id,'competitions':g['competitions']},'boxscore':{'teams':totals,'players':players}}
NEWS=[{'league':'nba','title':'DEMO: Example basketball practice report','publisher':'Sample desk A','posted':NOW.isoformat(),'link':'https://news.google.com/rss/articles/sample-a'},{'league':'nba','title':'DEMO: Example basketball roster discussion','publisher':'Sample desk B','posted':(NOW-dt.timedelta(minutes=2)).isoformat(),'link':'https://news.google.com/rss/articles/sample-b'},{'league':'nfl','title':'DEMO: Example football coaching notes','publisher':'Sample desk C','posted':(NOW-dt.timedelta(minutes=3)).isoformat(),'link':'https://news.google.com/rss/articles/sample-c'}]
def UI(browser,route):
    ctx=browser.new_context(viewport={'width':820,'height':660},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True,service_workers='block')
    p=ctx.new_page();errors=[];external=[];mock=[]
    p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.dismiss())
    def guard(r):
        u=urlparse(r.request.url);path=u.path;query=parse_qs(u.query);l='NFL' if '/football/nfl/' in path else 'NBA'
        if r.request.url.startswith(base):r.continue_();return
        if u.hostname=='ttgtgkurnnfimdwaknsb.supabase.co' and path.endswith('/scope_news'):
            data=NEWS
        elif u.hostname=='site.api.espn.com':
            if path.endswith('/standings'):data=standings(l)
            elif path.endswith('/scoreboard'):
                raw=query.get('dates',[TODAY.strftime('%Y%m%d')])[0]
                day=dt.datetime.strptime(raw,'%Y%m%d').date()
                data={'events':[event(l,day,'post' if day<TODAY else 'pre')]}
            elif path.endswith('/schedule'):
                data={'events':[event(l,TODAY-dt.timedelta(days=1),'post'),event(l,TODAY+dt.timedelta(days=1),'pre')]}
            elif path.endswith('/summary') and 'event' in query:data=summary(l,query['event'][0])
            else:external.append(r.request.url);r.abort();return
        else:external.append(r.request.url);r.abort();return
        mock.append(path)
        r.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Content-Type':'application/json'},body=json.dumps(data))
    p.route('**/*',guard);p.goto(base+route,wait_until='domcontentloaded')
    p.wait_for_timeout(1000)
    # Visual label on the captured source surface, separate from the product code.
    p.evaluate("""()=>{let x=document.createElement('div');x.textContent='ISOLATED TUTORIAL SAMPLE • NOT LIVE DATA';x.style.cssText='position:fixed;top:0;right:0;z-index:2147483647;background:#f5c66e;color:#182419;padding:4px 8px;font:700 11px system-ui;pointer-events:none';document.body.append(x)}""")
    return ctx,p,errors,external,mock
def fill(p,id,value):p.locator('#'+id).fill(str(value))
def click(p,id):p.locator('#'+id).click()
def select(p,id,value):p.locator('#'+id).select_option(str(value))
def labelcheck(p,label):p.get_by_label(label,exact=True).check()
def button(p,where,name):p.locator(where).get_by_role('button',name=name,exact=True).first.click()
def download(p,id,needle):
    with p.expect_download() as d:click(p,id)
    assert needle in pathlib.Path(d.value.path()).read_text()
def capture(p,target):
    el=p.locator(target).first;assert el.is_visible(),target
    el.evaluate("(e)=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
    p.wait_for_timeout(180)
    return p.screenshot(animations='disabled',caret='hide')

def make_scenes(p,ident):
    scenes=[]
    def s(title,narr,target):scenes.append({'title':title,'narr':narr,'image':capture(p,target)})
    def b(name,scope='body'):return p.locator(scope).get_by_role('button',name=name,exact=True).first
    def lbl(name,scope='body'):return p.locator(scope).get_by_label(name,exact=True).first
    if ident=='news-wire':
        desk=p.locator('#home .rotationDesk').first;desk.locator('.rd-story').filter(has_text='DEMO:').wait_for(timeout=20000)
        s('Read the headline ticker','The news wire rotates links from available sources. This isolated example uses clearly labeled fictional sample headlines, never live news.','#home .rotationDesk .rd-wire')
        story=desk.locator('.rd-story').inner_text();lbl('Next headline','#home .rotationDesk').click();assert desk.locator('.rd-story').inner_text()!=story
        s('Advance and pause','Advance to another headline, or use the play and pause control to manage the ticker at your own pace.','#home .rotationDesk .rd-wire')
        b('All news','#home .rotationDesk').click();p.get_by_role('dialog',name='News & headlines').wait_for()
        assert 'DEMO:' in p.get_by_role('dialog',name='News & headlines').inner_text()
        s('Open the complete news list','Open All news to browse the available headline list. Each item shows its league, publisher and posted time.','dialog.rd-dialog[open]')
        lbl('News league','dialog.rd-dialog').select_option('NBA');lbl('News source','dialog.rd-dialog').select_option('Sample desk B')
        assert p.locator('.rd-news-list article').count()==1
        s('Filter the news by source','Filter by league and publisher. The sample narrows to one NBA headline. In real use, the link opens the original source.','dialog.rd-dialog[open]')
    elif ident=='scoreboard-game-calendar':
        desk=p.locator('#home .rotationDesk').first;desk.locator('.rd-game').first.wait_for(timeout=20000)
        s('Start with the game calendar','The scoreboard is organized by Eastern dates. This tutorial uses fictional matchups and scores to demonstrate controls, not today’s actual schedule.','#home .rotationDesk .rd-calendar')
        lbl('Previous game day','#home .rotationDesk').click()
        b('All games','#home .rotationDesk').click();dialog=p.locator('dialog.rd-dialog[open]');dialog.locator('.rd-game').first.wait_for()
        assert 'Final' in dialog.inner_text()
        s('Review a previous day','Go back a day and open All games. The fictional previous-day matchup is final, with its sample score and box-score link.','dialog.rd-dialog[open]')
        b('Close ×','dialog.rd-dialog').click();b('Today','#home .rotationDesk').click();lbl('Next game day','#home .rotationDesk').click();b('All games','#home .rotationDesk').click();dialog=p.locator('dialog.rd-dialog[open]');dialog.locator('.rd-game').first.wait_for()
        assert 'Game details' in dialog.inner_text()
        s('Explore a future date','Move forward to a future date. Upcoming matchups display start times rather than invented final scores. All data here are instructional samples.','dialog.rd-dialog[open]')
        b('Close ×','dialog.rd-dialog').click();b('Today','#home .rotationDesk').click();desk.locator('.rd-tabs button[data-league="NFL"]').click()
        s('Return to today and filter','Return to today and select NFL, NBA or all sports. In normal use, availability follows the reported source feed.','#home .rotationDesk .rd-tabs')
    elif ident=='box-scores-game-center':
        p.get_by_label('Top 20 Points',exact=True).wait_for(timeout=20000)
        s('Find a game from leader results','Open a box score from a game result or the daily leader list. This instructional feed uses invented players and totals, not actual game records.','#st-content')
        b('Box score','#st-content').click();p.locator('#scopeBox[open]').wait_for();p.get_by_label('Score by quarter',exact=True).wait_for()
        assert 'Final' in p.locator('#bxState').inner_text()
        s('Review quarter and team totals','The example opens the quarter scores and team totals. The display marks a missing figure with a dash rather than assume zero.','#scopeBox')
        b('EXN players','#scopeBox').click();assert 'Example Player One' in p.locator('#bxData').inner_text()
        s('Switch to individual player stats','Select the first team’s players to view their supplied stat columns. In real games, available data may differ by sport and reporting source.','#bxData')
        b('EXB players','#scopeBox').click();assert 'Example Player Three' in p.locator('#bxData').inner_text()
        s('Check the other side','Switch to the other team to compare individual figures, and use Refresh to check reporting again. This example does not represent a real game.','#bxData')
    elif ident=='nba-nfl-standings':
        p.get_by_label('Illustrative standings group',exact=True).wait_for(timeout=20000)
        s('Open league standings','The Stats Center shows league standings. This isolated example contains invented franchise labels and records, not current NBA or NFL results.','#st-content')
        lbl('Find a team','#st-content').fill('Example Bay');assert p.locator('#st-content tbody tr').count()==1
        s('Find a specific team','Search for a team by name or abbreviation. Here the table narrows to one example team and its sample record.','#st-content')
        lbl('Find a team','#st-content').fill('');assert p.locator('#st-content tbody tr').count()==3
        s('Compare the displayed group','Clear the search to review the full sample group. The table shows reported standings columns for the selected league.','#st-content')
        p.locator('.st-hero button[data-league="NFL"]').click();p.get_by_text('Demo East',exact=True).last.wait_for()
        assert 'PF' in p.get_by_label('Illustrative standings group',exact=True).inner_text()
        s('Switch to NFL standings','Select NFL to see its relevant columns, including points for and against. The real site reports sourced statistics when available.','#st-content')
    elif ident=='daily-player-leaders':
        p.get_by_label('Top 20 Points',exact=True).wait_for(timeout=20000)
        s('Choose daily leaders and date','Select Daily Leaders and a game date. This isolated illustrative feed has invented athlete names and values, not actual current statistics.','#st-content .st-controls')
        assert 'Example Player One' in p.get_by_label('Top 20 Points').inner_text()
        s('Read the sample points leaders','The points table ranks the available sample values. The date and source coverage distinguish the games that actually loaded.','#st-content')
        lbl('Stat category','#st-content').select_option('reb');table=p.get_by_label('Top 20 Rebounds',exact=True);table.wait_for()
        assert 'Example Player Two' in table.locator('tbody tr').first.inner_text()
        s('Switch the statistic category','Switch to rebounds. The sample leader changes because the available fictional players now rank by rebounds rather than points.','#st-content')
        b('Today','#st-content').click();p.get_by_text('No completed or in-progress games reported for this date.',exact=True).wait_for()
        s('Recheck another game date','Select Today. This sample has only scheduled games, so there are no daily player leaders to report. Missing values never become invented statistics.','#st-content')
    elif ident=='team-game-logs':
        p.get_by_label('Completed games',exact=True).wait_for(timeout=20000)
        s('Select a franchise game log','Choose Team Game Log to see completed results and upcoming games for an individual team. All examples shown here are fictional.','#st-content .st-controls')
        assert 'L 96–104' in p.get_by_label('Completed games').inner_text()
        s('Read the completed results','A completed sample matchup shows the result from this example team’s perspective. A box-score link is available for reported games.','#st-content [aria-label="Completed games"]')
        p.get_by_label('Team',exact=True).select_option('902');p.get_by_label('Completed games').wait_for()
        assert 'W 104–96' in p.get_by_label('Completed games').inner_text()
        s('Change the selected team','Choose the other example team. The same final game now shows the opposite result, based on the selected team’s own score.','#st-content [aria-label="Completed games"]')
        assert 'Scheduled' in p.get_by_label('Upcoming and live games').inner_text()
        s('Inspect the upcoming schedule','Review the upcoming and live section separately from completed results. Scheduled matchups never receive an invented final score.','#st-content [aria-label="Upcoming and live games"]')
    elif ident=='head-to-head-team-comparisons':
        p.get_by_text('Compare EXN vs EXB',exact=True).wait_for(timeout=20000)
        s('Select your first comparison','The team comparison view compares two sets of reported standings values. This isolated feed uses only invented example teams.','#st-content .st-controls')
        assert 'Win percentage' in p.locator('#st-content').inner_text()
        s('Read the chart values','Read the side-by-side wins and losses, with labeled bars. These values reflect a sample record, never a predicted winner.','#st-content .st-compare')
        lbl('Team B','#st-content').select_option('903')
        assert 'Compare EXN vs EXW' in p.locator('#st-content').inner_text()
        s('Change the second team','Choose another example team to recalculate the visible comparisons. The bars are scaled from the displayed values, not a forecast.','#st-content .st-controls')
        lbl('Team A','#st-content').select_option('902');assert 'Compare EXB vs EXW' in p.locator('#st-content').inner_text()
        s('Review signed scoring measures','Inspect the points-for, points-against and differential values when reported. The source may omit measures; the tool does not invent them.','#st-content .st-compare:last-child')
    elif ident=='nba-draft-order-lottery-projection':
        p.get_by_role('table',name='First round').wait_for(timeout=20000)
        assert 'Projected' in p.locator('#boards').inner_text() or 'Official' in p.locator('#boards').inner_text()
        s('Read the dated projection','This page displays a published NBA order snapshot from the exact archived tutorial source. Check its dated label; it is not a live refresh.','#stamp')
        p.locator('#team').select_option('SAS');assert 'San Antonio Spurs' in p.locator('#highlight').inner_text()
        s('Highlight a team’s pick rights','Choose a team to highlight its listed pick ownership and incoming or outgoing selections. Projected rights are estimates until officially confirmed.','#highlight')
        click(p,'stand');assert p.get_by_role('table',name='Eastern Conference').is_visible()
        s('Review the standings snapshot','Switch to the original standings view to review the dated conference records underlying the projection. This is not a new lottery draw.','[aria-label="Eastern Conference"]')
        click(p,'order');p.get_by_role('table',name='Second round').wait_for()
        s('Return to the two-round order','Return to the published draft order and inspect the second round. Run your own lottery separately if you want a different simulation.','[aria-label="Second round"]')
    else:raise ValueError(ident)
    assert len(scenes)==4
    assert len(set(hashlib.sha256(x['image']).hexdigest() for x in scenes))>=3,ident
    return scenes
CATALOG=[
('news-wire','News Wire','sports','football.html#home','Advance the ticker and filter reported headline links by league and publisher.'),
('scoreboard-game-calendar','Scoreboard & Game Calendar','sports','football.html#home','Navigate past and future game dates, open full score lists and filter by sport.'),
('box-scores-game-center','Box Scores & Game Center','sports','stats.html?view=leaders&league=NBA','Open a game’s reported quarter, team and individual statistics.'),
('nba-nfl-standings','NBA & NFL Standings','sports','stats.html?view=standings&league=NBA','Search the standings table for teams and switch leagues.'),
('daily-player-leaders','Daily Player Leaders','sports','stats.html?view=leaders&league=NBA','Choose a game date and stat category and view available reported leader results.'),
('team-game-logs','Team Game Logs','sports','stats.html?view=schedule&league=NBA','Switch teams and review completed and upcoming reported games.'),
('head-to-head-team-comparisons','Head-to-Head Team Comparisons','sports','stats.html?view=compare&league=NBA','Choose two teams and compare reported standings, records and scoring measures.'),
('nba-draft-order-lottery-projection','NBA Draft Order & Lottery Projection','sports','standings.html#order','Review the dated draft-order snapshot, team ownership estimates and underlying standings.')
]
def compose(title,scene,i,dest,family):
    img=Image.new('RGB',(1280,720),'#0a1825');d=ImageDraw.Draw(img)
    accent='#8df1cf'
    d.rectangle((0,0,410,720),fill='#142c40')
    d.rectangle((0,0,10,720),fill=accent)
    d.rounded_rectangle((24,26,376,64),radius=12,fill='#244656')
    d.text((38,34),'THE FULL SCOPE  •  TUTORIAL',font=font(16,True),fill='#d5f8e8')
    y=textblock(d,title,30,90,font(34,True),'#ffffff',350,6)
    y+=12
    d.rounded_rectangle((29,y,168,y+41),radius=9,fill=accent)
    d.text((43,y+8),f'STEP {i+1} / 4',font=font(20,True),fill='#123040');y+=58
    y=textblock(d,scene['title'],30,y,font(25,True),accent,350,6)+13
    y=textblock(d,scene['narr'],30,y,font(20),'#f2f8ff',350,8)
    assert y<650,(title,scene['title'],y)
    d.text((30,665),'ISOLATED UI  •  NOT LIVE DATA',font=font(14,True),fill='#b8d1da')
    shot=Image.open(io.BytesIO(scene['image'])).convert('RGB')
    assert shot.size==(820,660)
    d.rounded_rectangle((423,23,1257,697),radius=9,fill='#52798b')
    img.paste(shot,(430,30))
    img.save(dest,'PNG')
    return img

def timestamp(sec):
    ms=round(sec*1000);h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000);return f'{h:02}:{m:02}:{s:02}.{ms:03}'
def render(entry,scenes):
    ident,title,family,route,teaser=entry
    d=WORK/ident;d.mkdir(exist_ok=True)
    segments=[];durations=[];frames=[]
    for i,scene in enumerate(scenes):
        frame=d/f'scene-{i}.png';frames.append(frame)
        image=compose(title,scene,i,frame,family)
        if i==0:image.save(OUT/f'{ident}.jpg','JPEG',quality=86,optimize=True)
        text=d/f'voice-{i}.txt';text.write_text(scene['narr'],encoding='utf-8')
        wav=d/f'voice-{i}.wav'
        run('ffmpeg','-y','-hide_banner','-loglevel','error','-f','lavfi','-i',f'flite=textfile={text}:voice=slt','-ar','24000','-ac','1',str(wav))
        spoken=float(probe(wav)['format']['duration'])
        duration=math.ceil(max(6.6,spoken+.3)*24)/24
        durations.append(duration)
        seg=d/f'segment-{i}.mp4';segments.append(seg)
        run('ffmpeg','-y','-hide_banner','-loglevel','error','-loop','1','-framerate','24','-i',str(frame),'-i',str(wav),'-af','apad','-t',str(duration),'-c:v','libx264','-preset','veryfast','-tune','stillimage','-crf','29','-pix_fmt','yuv420p','-r','24','-c:a','aac','-b:a','32k','-ar','24000','-ac','1','-threads','2',str(seg))
    concat=d/'concat.txt';concat.write_text(''.join(f"file '{x.resolve()}'\n" for x in segments))
    video=OUT/f'{ident}.mp4'
    run('ffmpeg','-y','-hide_banner','-loglevel','error','-f','concat','-safe','0','-i',str(concat),'-c','copy','-movflags','+faststart',str(video))
    if video.stat().st_size>700000:
        compressed=d/'smaller.mp4'
        run('ffmpeg','-y','-hide_banner','-loglevel','error','-i',str(video),'-c:v','libx264','-preset','veryfast','-crf','34','-tune','stillimage','-pix_fmt','yuv420p','-c:a','aac','-b:a','28k','-movflags','+faststart','-threads','2',str(compressed))
        compressed.replace(video)
    info=probe(video);actual=float(info['format']['duration']);streams=info['streams'];v=next(x for x in streams if x['codec_type']=='video');a=next(x for x in streams if x['codec_type']=='audio')
    assert v['codec_name']=='h264' and v['width']==1280 and v['height']==720 and a['codec_name']=='aac',(ident,streams)
    assert 25<=actual<=50,(ident,actual,durations)
    assert video.stat().st_size<800000,(ident,video.stat().st_size)
    run('ffmpeg','-hide_banner','-v','error','-i',str(video),'-f','null','-')
    volume=subprocess.run(['ffmpeg','-hide_banner','-i',str(video),'-vn','-af','volumedetect','-f','null','-'],capture_output=True,text=True,check=True).stderr
    import re
    match=re.search(r'mean_volume:\s*(-?\d+(?:\.\d+)?) dB',volume);assert match and float(match.group(1))>-45,(ident,volume[-1000:])
    elapsed=0;captions=['WEBVTT',''];samples=[]
    for i,(scene,duration) in enumerate(zip(scenes,durations)):
        end=actual if i==len(scenes)-1 else elapsed+duration
        captions.extend([f'{timestamp(elapsed)} --> {timestamp(end)}',scene['narr'],''])
        sample=d/f'decoded-{i}.png'
        run('ffmpeg','-y','-hide_banner','-loglevel','error','-ss',str(elapsed+min(duration/2,3.0)),'-i',str(video),'-frames:v','1',str(sample))
        decoded=Image.open(sample).convert('RGB');expected=Image.open(frames[i]).convert('RGB')
        assert decoded.size==expected.size==(1280,720)
        mean=sum(ImageStat.Stat(ImageChops.difference(decoded,expected)).mean)/3
        assert mean<22,(ident,i,mean)
        samples.append(round(mean,2));elapsed+=duration
    cap=OUT/f'{ident}.vtt';cap.write_text('\n'.join(captions),encoding='utf-8')
    assert cap.read_text().count('-->')==4 and cap.read_text().startswith('WEBVTT')
    assert Image.open(OUT/f'{ident}.jpg').size==(1280,720)
    row={'id':ident,'title':title,'group':'Sports Desk & Stats','sourceCommit':SOURCE,'sourceRoute':route,'help':teaser,'teaser':teaser,'steps':[x['narr'] for x in scenes],'durationSeconds':round(actual,2),'video':f'tutorials/{ident}.mp4','captions':f'tutorials/{ident}.vtt','poster':f'tutorials/{ident}.jpg','bytes':video.stat().st_size,'meanAudioDb':float(match.group(1)),'representativeFrameMeanDifferences':samples,'narration':'Original Flite slt synthetic spoken tutorial; no music or protected footage.'}
    print(f'{ident}: {actual:.2f}s, {video.stat().st_size} bytes, 4 frames, audio {match.group(1)} dB',flush=True)
    return row

rows=[];captured=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for entry in CATALOG:
        ctx,page,errors,external,mock=UI(browser,entry[3])
        try:
            scenes=make_scenes(page,entry[0]);assert not errors,(entry[0],errors);assert mock or entry[0]=='nba-draft-order-lottery-projection';captured.append((entry,scenes));print('Captured actual '+entry[0],flush=True)
        finally:ctx.close()
    browser.close()
server.shutdown()
for entry,scenes in captured:rows.append(render(entry,scenes))
manifest={'sourceCommit':SOURCE,'tutorials':rows,'validation':'Actual exact-source browser UI with clearly marked fictional sample feeds, archived draft snapshot, external calls intercepted or blocked; original Flite slt speech only; H264 AAC 720p decoded, four VTT cues and four representative frames checked each. No actual games, publishers, live data, wagering, or external messages represented by synthetic fixtures.'}
(OUT/'sports-desk-tutorial-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
assert len(rows)==8 and len({r['id'] for r in rows})==8
print('Verified eight original sports desk tutorials.',flush=True)
