import functools, http.server, json, os, threading, re
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent if Path(__file__).resolve().parent.name=='tools' else Path(__file__).resolve().parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
locker={}
award_vote=None
alert_headlines=[]
def feed(route):
    global award_vote
    url=route.request.url
    obj=None
    if '/functions/v1/scope-playbook' in url:
        assert route.request.post_data_json.get('token')=='b'*64
        payload=route.request.post_data_json
        if payload.get('op')=='vote':
            assert payload['payload']['id']==123 and payload['payload']['choice']==0
            award_vote=0
            obj={'ok':True}
        else: obj={'weekly':41,'score':139,'entries':5,'predictions':8,'cards':[{'id':123,'kind':'Awards','title':'Fixture award ballot','body':'Choose your player','choices':['Fixture Player A','Fixture Player B'],'closed':False,'resolved':None,'vote':award_vote,'counts':{'0':3+(award_vote==0),'1':2}}]}
    elif '/functions/v1/scope-competition' in url:
        assert route.request.post_data_json.get('token')=='b'*64
        obj={'leaders':[{'code':'FixtureOther','points':99,'mine':False},{'code':'FixtureMine','points':41,'mine':True}]}
    elif '/rpc/rotation_sync' in url:
        data=route.request.post_data_json
        assert re.fullmatch(r'[a-f0-9]{64}',data['access_key'])
        if 'body' in data:
            assert re.fullmatch(r'[A-Za-z0-9+/=]+',data['body'])
            current=locker.get(data['access_key'])
            if data['expected']!=(current['rev'] if current else 0):
                route.fulfill(status=409,json={'message':'Version conflict'},headers={'access-control-allow-origin':'*'}); return
            locker[data['access_key']]={'body':data['body'],'rev':data['expected']+1}
        obj=locker.get(data['access_key'])
    elif '/rpc/rotation_remove' in url:
        data=route.request.post_data_json
        current=locker.get(data['access_key'])
        obj=bool(current and current['rev']==data['expected'])
        if obj: del locker[data['access_key']]
    elif 'scope_news' in url: obj=[{'league':'nba','title':'Spurs report: team news','posted':'2026-12-28T10:00:00Z','link':'https://news.google.com/rss/articles/test','publisher':'Fixture'}, *alert_headlines]
    elif 'scope_home' in url:
        assert route.request.post_data_json.get('secret')=='a'*64
        obj={'teams':[{'sport':'NBA','title':'Fixture Fantasy League','name':'Fixture GM','stage':'season','period':4,'lock':'2026-12-30T23:00:00Z','offers':2,'activity':[]}]}
    elif 'scope_arena' in url: obj={'games':[]}
    elif '/teams?limit=' in url:
        l='nba' if '/nba/' in url else 'nfl'
        obj={'sports':[{'leagues':[{'teams':[{'team':{'id':'24','abbreviation':'SA' if l=='nba' else 'NE','displayName':'San Antonio Spurs' if l=='nba' else 'New England Patriots'}}]}]}]}
    elif '/types/2/teams/' in url and url.endswith('/leaders'):
        nba='/nba/' in url
        obj={'categories':[{'name':'pointsPerGame' if nba else 'totalTackles','leaders':[{'athlete':{'id':'99999' if nba else '4362890'},'team':{'id':'24' if nba else '17'},'value':17.5 if nba else 12}]}]}
    elif '/athletes/88888/stats' in url:
        obj={'categories':[{'name':'averages','displayName':'Regular Season Averages','names':['avgPoints'],'labels':['PTS'],'displayNames':['Points Per Game'],'statistics':[{'teamId':'2','teamSlug':'boston-celtics','season':{'year':2027,'displayName':'2026-27'},'stats':['22.0']}],'totals':['18.0']}]}
    elif '/teams/bos/roster' in url:
        obj={'athletes':[{'id':'88888','displayName':'Fixture Boston Guard','position':{'abbreviation':'G'}}]}
    elif '/athletes/99999/stats' in url:
        obj={'categories':[{'name':'averages','displayName':'Regular Season Averages','names':['avgPoints'],'labels':['PTS'],'displayNames':['Points Per Game'],'statistics':[{'teamId':'24','teamSlug':'san-antonio-spurs','season':{'year':2027,'displayName':'2026-27'},'stats':['17.5']}],'totals':['12.4']}]}
    elif '/teams/24/roster' in url:
        obj={'athletes':[{'position':'Guard','items':[{'id':'99999','displayName':'Jordan McLaughlin','position':{'abbreviation':'G'},'jersey':'0','age':30,'displayHeight':'6 ft 0 in','headshot':{'href':'https://a.espncdn.com/i/headshots/nba/players/full/99999.png'}}]}]} if '/nba/' in url else {'athletes':[{'id':'4362890','displayName':'Ben Brown','position':{'abbreviation':'C'},'jersey':'66','age':28}]}
    elif '/teams/24/schedule' in url:
        obj={'events':[{'id':'12345','date':'2026-12-28T23:00:00Z','competitions':[{'competitors':[{'homeAway':'away','team':{'abbreviation':'SA' if '/nba/' in url else 'NE','id':'24'},'score':{'value':102}},{'homeAway':'home','team':{'abbreviation':'BOS' if '/nba/' in url else 'BUF','id':'2'},'score':{'value':100}}],'status':{'type':{'state':'post','completed':True,'shortDetail':'Final'}}}]}]}
    if obj is not None or '/rpc/rotation_sync' in url: route.fulfill(json=obj,headers={'access-control-allow-origin':'*'})
    elif route.request.resource_type=='image': route.fulfill(status=200,content_type='image/svg+xml',body='<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="30" fill="#4bddd0"/></svg>')
    else: route.abort()
with sync_playwright() as p:
    opts={'headless':True,'args':['--no-sandbox']}
    if os.environ.get('LOCAL_CHROMIUM'): opts['executable_path']=os.environ['LOCAL_CHROMIUM']
    browser=p.chromium.launch(**opts)
    page=browser.new_page(viewport={'width':390,'height':844})
    page.route('https://**/*',feed)
    def visit(path):
        page.goto(base+'/'+path,wait_until='domcontentloaded')
        page.locator('.sc-hero h1').filter(has_not_text=re.compile(r'^The Full Scope HQ$')).wait_for()
    visit('sports-center.html?view=teams&league=NBA')
    assert page.title()=='The Full Scope HQ | NBA & NFL'
    assert page.locator('.sc-brand span').inner_text()=='SPORTS HQ'
    assert page.locator('.sc-team-link').count()==30
    page.get_by_role('searchbox',name='Search teams').fill('spurs')
    assert page.locator('.sc-team-link').count()==1
    page.locator('.sc-team-link').click()
    page.get_by_text('ESPN roster retrieved now.',exact=False).wait_for()
    assert page.locator('.sc-hero h1').inner_text()=='San Antonio Spurs'
    assert page.locator('.sc-legend').get_by_text('Tim Duncan',exact=True).count()==1
    assert page.locator('.sc-player .sc-avatar img').count()==1
    page.locator('#sc-team-stats .sc-season-stat').first.wait_for()
    assert page.locator('#sc-team-stats .sc-season-stat').count()>=10
    assert 'League standing' in page.locator('#sc-team-stats').inner_text()
    page.locator('#sc-player-stats .sc-stat-table').wait_for()
    assert '17.5' in page.locator('#sc-player-stats .sc-stat-table').inner_text()
    assert 'Jordan McLaughlin' in page.locator('#sc-player-stats .sc-stat-table').inner_text()
    page.locator('#sc-depth').get_by_role('combobox',name='Guards starter').select_option('99999')
    assert 'Your starter' in page.locator('#sc-depth .sc-depth-picked').inner_text()
    assert page.locator('.sc-legend-photo').count()==4
    assert page.locator('.sc-record').count()==5
    assert page.locator('.sc-history-metrics .sc-metric').first.locator('b').inner_text()=='5'
    assert page.locator('.sc-timeline-row').count()==7
    page.get_by_role('button',name='Championships',exact=True).click()
    assert page.locator('.sc-timeline-row').count()==5
    page.get_by_role('button',name='Runner-up finishes',exact=True).click()
    assert page.locator('.sc-timeline-row').count()==2
    page.get_by_role('button',name='Box score',exact=True).wait_for()
    page.get_by_role('button',name='☆ Follow team').click()
    page.get_by_role('button',name='★ Following').wait_for()
    page.locator('.sc-player').click()
    page.get_by_role('heading',name='Jordan McLaughlin',exact=True).wait_for()
    page.get_by_role('table',name='Career Regular Season Averages').wait_for()
    assert '17.5' in page.get_by_role('table',name='Career Regular Season Averages').inner_text()
    assert page.get_by_label('Player trend statistic').is_visible()
    assert page.locator('.sc-hq-chart-row').count()==1
    page.get_by_role('button',name='☆ Follow player').click()
    page.evaluate("localStorage.setItem('scopeManager','a'.repeat(64));localStorage.setItem('scopeCompetitionTokenV1','b'.repeat(64));localStorage.setItem('scopeQuoteBest:NBA','17')")
    # Headless CI does not offer a reliable OS notification service. Exercise
    # the browser API boundary with a deterministic permission-request adapter.
    page.add_init_script(script="""(() => {
      class TestNotification {
        static permission='default';
        static async requestPermission() { TestNotification.permission='granted'; return 'granted'; }
        constructor(title, options) { window.__lastTestNotification={title,options}; }
      }
      Object.defineProperty(window,'Notification',{configurable:true,value:TestNotification});
      window.__testNotifications=[];
      const reg={active:true,async showNotification(title,options){window.__testNotifications.push({title,options});}};
      Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{getRegistration:async()=>reg,ready:Promise.resolve(reg)}});

    })()""")
    visit('sports-center.html?view=my&league=NBA')
    page.get_by_text('San Antonio Spurs',exact=True).wait_for()
    page.get_by_text('Jordan McLaughlin',exact=True).wait_for()
    page.get_by_text('Fixture Fantasy League',exact=False).wait_for()
    page.get_by_text('Fixture GM',exact=True).wait_for()
    page.get_by_text('17 pts',exact=True).wait_for()
    page.get_by_text('Ranked week points',exact=True).wait_for()
    assert page.get_by_text('#2',exact=True).count()==2
    page.get_by_text('Spurs report: team news',exact=True).wait_for()
    page.get_by_role('checkbox',name='Other news').uncheck()
    assert page.get_by_text('Spurs report: team news',exact=True).count()==0
    page.get_by_role('checkbox',name='Other news').check()
    page.get_by_text('Spurs report: team news',exact=True).wait_for()
    page.get_by_role('button',name='Mark all read').click()
    assert page.locator('.sc-exp-unread').count()==0
    notification_buttons=page.get_by_role('button',name=re.compile('browser alerts',re.I))
    assert notification_buttons.count()==1, page.locator('#sc-content').inner_text()[:4000]
    assert notification_buttons.inner_text()=='Enable browser alerts', notification_buttons.inner_text()
    page.get_by_role('button',name='Enable browser alerts').click(timeout=5000)
    page.get_by_role('button',name='Disable browser alerts').wait_for(timeout=5000)
    assert page.evaluate('window.__testNotifications.length')==0
    alert_headlines.append({'league':'nba','title':'Spurs injury report: new fixture','posted':'2026-12-30T14:00:00Z','link':'https://news.google.com/rss/articles/fixture2','publisher':'Fixture'})
    page.get_by_role('button',name='Refresh alerts').click()
    page.get_by_text('Spurs injury report: new fixture',exact=True).wait_for()
    page.wait_for_function('window.__testNotifications.length===1')
    assert page.evaluate('window.__testNotifications[0].options.data.kind')=='scope-sports-alert'
    page.get_by_role('button',name='Refresh alerts').click()
    page.get_by_role('button',name='Refresh alerts').wait_for()
    page.wait_for_function("!Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Refresh alerts').disabled")
    assert page.evaluate('window.__testNotifications.length')==1
    page.get_by_role('button',name='Disable browser alerts').click()
    page.get_by_role('button',name='Enable browser alerts').wait_for(timeout=5000)
    alert_headlines.append({'league':'nba','title':'Spurs signing report: another fixture','posted':'2026-12-30T15:00:00Z','link':'https://news.google.com/rss/articles/fixture3','publisher':'Fixture'})
    page.get_by_role('button',name='Refresh alerts').click()
    page.get_by_text('Spurs signing report: another fixture',exact=True).wait_for()
    assert page.evaluate('window.__testNotifications.length')==1
    visit('sports-center.html?view=compare&league=NBA&team=SAS')
    page.get_by_role('combobox',name='Second team',exact=True).select_option('BOS')
    page.locator('.sc-compare-row').first.wait_for()
    assert page.locator('.sc-compare-row').count()==10
    page.get_by_role('combobox',name='Second player team').select_option('BOS')
    page.get_by_role('combobox',name='First player',exact=True).locator('option[value="99999"]').wait_for(state='attached')
    page.get_by_role('combobox',name='Second player',exact=True).locator('option[value="88888"]').wait_for(state='attached')
    page.get_by_role('combobox',name='First player',exact=True).select_option('99999')
    page.get_by_role('combobox',name='Second player',exact=True).select_option('88888')
    page.get_by_role('button',name='Compare players',exact=True).click()
    page.get_by_text('22.0',exact=True).wait_for()
    for width in (320,390,1440):
        page.set_viewport_size({'width':width,'height':844})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), 'comparison overflow '+str(width)
    page.set_viewport_size({'width':390,'height':844})
    visit('sports-center.html?view=nick&league=NBA')
    assert page.locator('.sc-exp-story').count()==9
    assert page.locator('.sc-exp-story[href$="/the-art-of-the-comeback"]').count()==1
    page.locator('.sc-exp-controls').get_by_role('button',name='NFL',exact=True).click()
    assert page.locator('.sc-exp-story').count()==6
    assert page.locator('.sc-exp-magazines img').count()==4
    visit('sports-center.html?view=gameday&league=NBA')
    page.get_by_role('combobox',name='Choose a franchise').select_option('SAS')
    page.get_by_role('button',name='Box score',exact=True).first.wait_for()
    visit('sports-center.html?view=prospects&league=NBA')
    prospect=min(json.loads((ROOT/'playbook-data.json').read_text())['NBA']['board'],key=lambda p:p['rank'])['name']
    page.get_by_text(prospect,exact=True).wait_for()
    page.get_by_role('button',name='Watch '+prospect,exact=True).click()
    page.get_by_role('button',name='Watchlist',exact=True).click()
    assert page.get_by_text(prospect,exact=True).count()==1
    visit('sports-center.html?view=analysis&league=NBA')
    page.get_by_text('ChatGPT-assisted commentary',exact=False).wait_for()
    page.get_by_text('San Antonio and Boston offer a useful contrast',exact=False).wait_for()
    page.get_by_text('League player leaders',exact=True).wait_for()
    print('PASS: dashboard, alerts, private fantasy membership, depth planner, comparison, editorial, prospects and analysis',flush=True)
    visit('sports-center.html?view=teams&league=NFL')
    assert page.locator('.sc-team-link').count()==32
    page.get_by_role('searchbox',name='Search teams').fill('Patriots')
    page.locator('.sc-team-link').click()
    page.get_by_text('ESPN roster retrieved now.',exact=False).wait_for()
    assert page.locator('.sc-legend').get_by_text('Tom Brady',exact=True).count()==1
    assert page.locator('#sc-roster').get_by_text('Ben Brown',exact=True).count()==1
    assert page.locator('.sc-record').count()==4
    page.locator('#sc-team-stats .sc-season-stat').first.wait_for()
    assert 'Net yards/game' in page.locator('#sc-team-stats').inner_text()
    page.locator('#sc-player-stats').get_by_role('button',name='Defense',exact=True).wait_for()
    page.locator('#sc-player-stats').get_by_role('button',name='Defense',exact=True).click()
    assert 'Ben Brown' in page.locator('#sc-player-stats .sc-stat-table').inner_text()
    assert page.locator('.sc-history-metrics .sc-metric').first.locator('b').inner_text()=='6'
    assert page.locator('.sc-legend-photo').count()>=2
    page.get_by_role('button',name='Box score',exact=True).wait_for()
    for width in (320,390,1440):
        page.set_viewport_size({'width':width,'height':844})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), f'Overflow at {width}'
    for league, count in [('NBA',30),('NFL',32)]:
        visit('sports-center.html?view=history&league='+league)
        assert page.locator('.sc-history-team').count()==count
        page.get_by_role('button',name='No titles',exact=True).click()
        assert 0<page.locator('.sc-history-team').count()<count
        page.get_by_role('button',name='All teams',exact=True).click()
        page.get_by_role('searchbox',name='Search franchise history').fill('Spurs' if league=='NBA' else 'Patriots')
        assert page.locator('.sc-history-team').count()==1
        page.locator('.sc-history-team').click()
        page.locator('#sc-history').wait_for()
        assert page.evaluate('location.hash')=='#sc-history'
    visit('sports-center.html?view=rankings&league=NBA')
    page.locator('.sc-rankline').first.wait_for()
    assert page.locator('.sc-rankline').count()==30
    assert page.locator('.sc-progress').count()==8
    first=page.locator('.sc-rankline').first.inner_text()
    page.locator('.sc-rankline').first.locator('button').last.click()
    assert page.locator('.sc-rankline').first.inner_text()!=first
    # Direct team feed unavailable: dated shared scoreboard still provides team-only games.
    page.unroute('https://**/*',feed)
    today=page.evaluate("new Date().toLocaleDateString('sv-SE',{timeZone:'America/New_York'})").replace('-','')
    def scoreboard_fallback(route):
        url=route.request.url
        if '/nba/scoreboard?dates=' in url:
            from urllib.parse import urlparse,parse_qs
            date=parse_qs(urlparse(url).query)['dates'][0]
            tip=date[:4]+'-'+date[4:6]+'-'+date[6:8]+'T20:00:00Z'
            def event(id,a,b):
                return {'id':id,'date':tip,'competitions':[{'competitors':[{'homeAway':'away','team':{'abbreviation':a},'score':'111'},{'homeAway':'home','team':{'abbreviation':b},'score':'104'}],'status':{'type':{'state':'post','completed':True,'shortDetail':'Final'}}}]}
            route.fulfill(json={'events':[event('56789','SA','BOS'),event('98765','NY','GS')] if date==today else []},headers={'access-control-allow-origin':'*'})
        elif 'scope_' in url or route.request.resource_type=='image': feed(route)
        else: route.abort()
    page.route('https://**/*',scoreboard_fallback)
    visit('sports-center.html?view=team&league=NBA&team=SAS')
    page.locator('#sc-schedule').get_by_text('Shared scoreboard window',exact=False).wait_for()
    assert page.locator('#sc-schedule .sc-game').count()==1
    assert 'SAS' in page.locator('#sc-schedule .sc-game').inner_text()
    assert 'BOS' in page.locator('#sc-schedule .sc-game').inner_text()
    page.locator('#sc-schedule').get_by_role('button',name='Box score',exact=True).wait_for()
    visit('sports-center.html?view=scope360&league=NBA')
    page.locator('.sc-game').first.wait_for()
    assert page.locator('.sc-game').count()==2
    page.get_by_role('checkbox',name='Followed teams only').check()
    assert page.locator('.sc-game').count()==1
    page.get_by_role('button',name='Previous day').click()
    page.get_by_text('No games reported for this date.').wait_for()
    page.locator('#sc-content').get_by_role('button',name='Today',exact=True).click()
    page.locator('.sc-game').first.wait_for()
    page.unroute('https://**/*',scoreboard_fallback)
    page.route('https://**/*',feed)
    visit('sports-center.html?view=explore&league=NBA')
    assert page.locator('.sc-hq-tile').count()==9
    visit('sports-center.html?view=warroom&league=NBA&team=SAS')
    page.get_by_label('Franchise plan').fill('Fixture rebuild')
    page.get_by_role('button',name='Save plan').click()
    page.get_by_text('Franchise plan saved to this device.').wait_for()
    page.get_by_label('Wins so far').fill('20')
    page.get_by_label('Games remaining').fill('42')
    page.get_by_label('Target wins').fill('45')
    page.get_by_text('25 wins needed in 42 remaining games',exact=False).wait_for()
    visit('sports-center.html?view=vault&league=NBA')
    page.get_by_role('searchbox',name='Search history').fill('Tim Duncan')
    page.get_by_text('Tim Duncan',exact=True).first.wait_for()
    assert page.locator('.sc-hq-archive').count()>=1
    visit('sports-center.html?view=awards&league=NBA')
    page.get_by_role('heading',name='Fixture award ballot').wait_for()
    page.get_by_role('button',name='Vote for Fixture Player A').click()
    page.get_by_text('4 votes · Your vote',exact=True).wait_for()
    assert page.get_by_role('button',name='Vote for Fixture Player A').is_disabled()
    visit('sports-center.html?view=daily&league=NBA')
    page.get_by_text('Spurs report: team news',exact=True).wait_for()
    page.get_by_label('Daily reminder time',exact=True).fill('09:15')
    with page.expect_download() as reminder:
        page.get_by_role('button',name='Download calendar reminder (.ics)').click()
    assert reminder.value.suggested_filename=='The-Daily-Scope-NBA.ics'
    ics=reminder.value.path().read_text()
    assert 'RRULE:FREQ=DAILY' in ics and 'T091500' in ics and 'BEGIN:VALARM' in ics
    page.get_by_text('Import it into your calendar',exact=False).wait_for()
    visit('sports-center.html?view=ask&league=NBA')
    page.get_by_text('Enter a question to begin.').wait_for()
    page.get_by_role('searchbox',name='Sports question').fill('Spurs record')
    page.get_by_role('button',name='Look up stats').click()
    page.get_by_role('heading',name='Team record and league rank').wait_for()
    assert page.locator('.sc-hq-leader').get_by_text('San Antonio Spurs',exact=True).is_visible()
    visit('sports-center.html?view=sync&league=NBA')
    page.get_by_role('button',name='Create encrypted sync code').click()
    page.get_by_text('Encrypted cloud version 1 created.',exact=False).wait_for()
    code=page.get_by_label('Private HQ sync code').input_value()
    assert code.startswith('HQ-') and len(code)==46
    page.get_by_role('button',name='Disconnect',exact=True).click()
    page.evaluate("localStorage.setItem('scopeSportsPrefs',JSON.stringify({teams:['NFL:NE']}))")
    page.get_by_label('Private HQ sync code').fill(code)
    page.get_by_role('button',name='Connect and preview').click()
    page.get_by_role('heading',name='Cloud preference preview').wait_for()
    page.evaluate("localStorage.setItem('scopeSportsPrefs',JSON.stringify({teams:['NFL:DAL']}))")
    page.get_by_role('button',name='Restore to this device').click()
    page.get_by_text('This device changed since the preview.',exact=False).wait_for()
    assert page.evaluate("JSON.parse(localStorage.getItem('scopeSportsPrefs')).teams.includes('NFL:DAL')")
    page.get_by_role('button',name='Restore to this device').click()
    page.get_by_text('Dashboard preferences restored.',exact=False).wait_for()
    assert page.evaluate("JSON.parse(localStorage.getItem('scopeSportsPrefs')).teams.includes('NBA:SAS')")
    assert page.evaluate("localStorage.getItem('scopeManager')")== 'a'*64
    assert page.evaluate("localStorage.getItem('scopeCompetitionTokenV1')")== 'b'*64
    page.get_by_role('button',name='Undo last device change').click()
    page.get_by_text('Previous device preferences restored.',exact=False).wait_for()
    assert page.evaluate("JSON.parse(localStorage.getItem('scopeSportsPrefs')).teams.includes('NFL:DAL')")
    page.get_by_role('button',name='Refresh cloud preview').click()
    page.get_by_role('heading',name='Cloud preference preview').wait_for()
    page.get_by_role('button',name='Restore to this device').click()
    page.get_by_text('Dashboard preferences restored.',exact=False).wait_for()
    page.get_by_role('button',name='Save changes to cloud').click()
    page.get_by_text('Encrypted cloud version 2 saved.').wait_for()
    # A separate browser context simulates another device with private storage.
    device2=browser.new_page(viewport={'width':390,'height':844})
    device2.route('https://**/*',feed)
    device2.goto(base+'/sports-center.html?view=sync&league=NFL',wait_until='domcontentloaded')
    device2.get_by_role('heading',name='My Full Scope Sync',exact=True).wait_for()
    device2.evaluate('''() => {localStorage.setItem('scopeSportsPrefs',JSON.stringify({sport:'NFL',teams:['NFL:NE']}));localStorage.setItem('scopeSportsAlertsV1',JSON.stringify({trade:false}));localStorage.setItem('scopeManager','device2-fixture-secret');localStorage.setItem('scopeCompetitionTokenV1','device2-fixture-token');}''')
    device2.get_by_label('Private HQ sync code').fill(code)
    device2.get_by_role('button',name='Connect and preview').click()
    device2.get_by_role('heading',name='Cloud preference preview').wait_for()
    assert device2.get_by_role('button',name='Save changes to cloud').is_disabled()
    device2.get_by_role('button',name='Merge cloud and device').click()
    device2.get_by_text('Dashboard preferences merged on this device.',exact=False).wait_for()
    assert device2.evaluate("JSON.parse(localStorage.getItem('scopeSportsPrefs')).teams.includes('NBA:SAS')")
    assert device2.evaluate("JSON.parse(localStorage.getItem('scopeSportsPrefs')).teams.includes('NFL:NE')")
    assert device2.evaluate("JSON.parse(localStorage.getItem('scopeSportsAlertsV1')).trade") is False
    assert device2.evaluate("localStorage.getItem('scopeManager')")=='device2-fixture-secret'
    assert device2.evaluate("localStorage.getItem('scopeCompetitionTokenV1')")=='device2-fixture-token'
    device2.get_by_role('button',name='Save changes to cloud').click()
    device2.get_by_text('Encrypted cloud version 3 saved.').wait_for()
    # Device 1 now has a stale revision. It must not overwrite the newer copy.
    page.evaluate("localStorage.setItem('scopeSportsPrefs',JSON.stringify({teams:['NBA:SAS','NBA:BOS']}))")
    page.evaluate("Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});document.dispatchEvent(new Event('visibilitychange'))")
    page.get_by_role('heading',name='Cloud preference preview').wait_for()
    assert page.get_by_role('button',name='Save changes to cloud').is_disabled()
    assert page.evaluate("JSON.parse(localStorage.getItem('scopeSportsPrefs')).teams.includes('NBA:BOS')")
    page.get_by_role('button',name='Merge cloud and device').click()
    if page.get_by_text('This device changed since the preview.',exact=False).is_visible():
        page.get_by_role('button',name='Merge cloud and device').click()
    assert page.evaluate("JSON.parse(localStorage.getItem('scopeSportsPrefs')).teams.includes('NFL:NE')")
    assert page.evaluate("JSON.parse(localStorage.getItem('scopeSportsPrefs')).teams.includes('NBA:BOS')")
    page.get_by_role('button',name='Save changes to cloud').click()
    page.get_by_text('Encrypted cloud version 4 saved.').wait_for()
    device2.evaluate("Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});document.dispatchEvent(new Event('visibilitychange'))")
    device2.get_by_role('heading',name='Cloud preference preview').wait_for()
    device2.get_by_role('button',name='Keep this device only').click()
    assert not device2.evaluate("JSON.parse(localStorage.getItem('scopeSportsPrefs')).teams.includes('NBA:BOS')")
    device2.close()
    for v in ['explore','scope360','warroom','vault','awards','daily','ask','sync','community','media']:
        visit('sports-center.html?view='+v+'&league=NBA')
        for width in [320,390,1440]:
            page.set_viewport_size({'width':width,'height':844})
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(v,width)
    page.set_viewport_size({'width':390,'height':844})
    # Offline feed must still show the full published snapshot.
    page.unroute('https://**/*',feed)
    page.route('https://**/*',lambda r:r.abort())
    visit('sports-center.html?view=team&league=NBA&team=SAS')
    page.get_by_text('Live roster unavailable.',exact=False).wait_for()
    assert page.locator('.sc-player').count()>10
    page.locator('#sc-team-stats').get_by_text('Published ESPN snapshot',exact=False).wait_for()
    assert page.locator('#sc-team-stats .sc-season-stat').count()>=10
    assert page.locator('.sc-legend').get_by_text('Tim Duncan',exact=True).count()==1
    browser.close()
server.shutdown()
print('PASS: 62 franchise listings, live and fallback roster, headshots, legends, box scores, profile and favorites, mobile/desktop, history archive, championship filters, team scoreboard fallback, rankings')


