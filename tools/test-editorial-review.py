"""Staff editorial review regression: fixture-only auth and API. No real account or production mutations."""
from pathlib import Path
from datetime import datetime,timezone
from playwright.sync_api import sync_playwright,expect
import os
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    page=browser.new_page(viewport={'width':390,'height':844},accept_downloads=True)
    captured=[]
    leagues=[
        {'id':'00000000-0000-0000-0000-000000000111','sport':'NFL','title':'Test','stage':'lobby','teams':1,'capacity':2,'listed':'true','notice':'','code':'1234567890ABCDEF'},
        {'id':'00000000-0000-0000-0000-000000000222','sport':'NBA','title':'Test','stage':'draft','teams':2,'capacity':4,'listed':'false','notice':'','code':'FEDCBA0987654321'}
    ]
    page.on('dialog',lambda d:d.accept())
    def local(route):
        from urllib.parse import urlparse
        f=urlparse(route.request.url).path
        if f in ['/admin.html','/control.js','/nick-articles.js','/scope-editorial-core.js']:
            route.fulfill(path=ROOT/f[1:],content_type='text/javascript' if f.endswith('.js') else 'text/html')
        else:route.fulfill(status=404,body='not found')
    model={'role':'admin','team':[],'assets':{},'pages':[]}
    def mock(route):
        req=route.request
        hd={'access-control-allow-origin':'*'}
        if req.method=='OPTIONS':
            return route.fulfill(status=200,headers={**hd,'access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'})
        x=req.post_data_json or {}
        captured.append(x)
        output={}
        if '/auth/v1/token' in req.url:output={'access_token':'test-only-session','expires_at':int(datetime.now(timezone.utc).timestamp())+3600,'user':{'email':'mock@example.test'}}
        elif x.get('action')=='list':output=model
        elif x.get('action')=='save':
            model['pages']=[{'id':'d1','revision':1,'draft':x['page'],'touched':'2026-12-31T11:00:00Z'}];output={'id':'d1'}
        elif x.get('action')=='publish':
            model['pages']=[{'id':'d1','revision':2,'draft':x['page'],'live':x['page'],'touched':'2026-12-31T11:00:00Z'}];output={'id':'d1'}
        elif x.get('action')=='stats':
            q=x.get('message','').lower()
            output={'days':[],'votes':0,'entries':0,'leagues':[{k:v for k,v in l.items() if k!='code'} for l in leagues if not q or q in l['title'].lower() or q==l['code'].lower()]}
        elif x.get('action')=='delete_league':
            target=[l for l in leagues if l['id']==x.get('target') and l['title']==x.get('message')]
            assert len(target)==1, 'fixture delete confirmation or exact target failed'
            leagues.remove(target[0])
            output={'ok':True,'deleted':True}
        elif x.get('op')=='admin_stats':output={'days':[],'features':[],'subscribers':[],'takes':[],'targets':[]}
        route.fulfill(json=output,headers=hd)
    page.route('https://studio.test/**',local)
    page.route('https://ttgtgkurnnfimdwaknsb.supabase.co/**',mock)
    page.goto('https://studio.test/admin.html')
    page.locator('#email').fill('mock@example.test');page.locator('#pw').fill('mock-auth-only')
    page.locator('#login').click();page.locator('#add').click()
    page.locator('#title').fill('Mock Audio');page.locator('#body').fill('Synthetic test text');page.locator('#link').fill('https://example.test/audio')
    page.locator('#publish').click();expect(page.get_by_text('Complete the release review before publishing or scheduling.')).to_be_visible()
    assert not [x for x in captured if x.get('action')=='publish']
    page.locator('#save').click();expect(page.get_by_text('Draft saved',exact=True)).to_be_visible()
    assert len([x for x in captured if x.get('action')=='save'])==1
    for i in range(3):page.locator('#review'+str(i)).check()
    page.locator('#body').fill('Edited synthetic test');expect(page.locator('#review0')).not_to_be_checked()
    for i in range(3):page.locator('#review'+str(i)).check()
    page.locator('#publish').click();expect(page.get_by_text('Published',exact=True).first).to_be_visible()
    assert len([x for x in captured if x.get('action')=='publish'])==1
    page.locator('#tab3').click();page.locator('#eTitle').fill('Synthetic item');page.locator('#eLink').fill('https://example.test/story')
    page.locator('#eSource').fill('Mock report');page.locator('#eStart').fill('2026-12-01');page.locator('#eEnd').fill('2026-12-31');page.locator('#eCount').fill('0')
    page.locator('#eAdd').click();expect(page.get_by_text('Confirm this is an actual source-reported count.')).to_be_visible()
    page.locator('#eConfirm').check();page.locator('#eAdd').click();expect(page.locator('#eRows')).to_contain_text('Synthetic item · 0')
    with page.expect_download() as result:page.locator('#eDownload').click()
    assert result.value.suggested_filename=='full-scope-editorial-evidence.csv'
    csv=result.value.path().read_text();assert 'Synthetic item' in csv and 'Mock report' in csv and 'mock@example' not in csv and 'test-only-session' not in csv
    assert not any(x.get('action')=='event' or x.get('op')=='admin_take' for x in captured)
    # Public snapshot is unavailable for unrelated evidence, becomes available
    # only for exact known publisher articles, matching metric and report dates.
    expect(page.locator('#ePublicExport')).to_be_disabled()
    expect(page.locator('#ePublicStatus')).to_contain_text('Awaiting at least two')
    import json
    articles=page.evaluate('window.ScopeNickArticles.slice(0,2)')
    for post,n in zip(articles,[17,31]):
        page.locator('#eTitle').fill(post['title'])
        page.locator('#eLink').fill('https://thefullscope.substack.com/p/'+post['slug'])
        page.locator('#eSource').fill('Substack dashboard')
        page.locator('#eMetric').select_option('Unique readers')
        page.locator('#eStart').fill('2025-12-01');page.locator('#eEnd').fill('2025-12-31')
        page.locator('#eCount').fill(str(n));page.locator('#eConfirm').check();page.locator('#eAdd').click()
    expect(page.locator('#ePublicReport')).to_have_count(1)
    expect(page.locator('#ePublicExport')).to_be_disabled()
    page.locator('#ePublicApprove').check();expect(page.locator('#ePublicExport')).to_be_enabled()
    before=len(captured)
    with page.expect_download() as result:page.locator('#ePublicExport').click()
    assert result.value.suggested_filename=='editorial-popularity.json'
    snapshot=json.loads(result.value.path().read_text())
    assert snapshot['metric']=='Unique readers' and snapshot['source']=='The Full Scope Substack publisher report'
    assert snapshot['articles']==[{'slug':articles[1]['slug'],'count':31},{'slug':articles[0]['slug'],'count':17}]
    assert 'Mock report' not in json.dumps(snapshot) and 'test-only-session' not in json.dumps(snapshot)
    assert len(captured)==before, 'public snapshot export must not publish or mutate the backend'
    expect(page.locator('#ePublicExport')).to_be_disabled()
    for width in (320,390,1440):
        page.set_viewport_size({'width':width,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),('analytics overflow',width)
    # Administrator search applies exact invite codes and delete targets.
    page.set_viewport_size({'width':390,'height':844})
    page.locator('#tab2').click()
    expect(page.get_by_role('heading',name='Fantasy leagues')).to_be_visible()
    expect(page.get_by_role('heading',name='Test',exact=True)).to_have_count(2)
    page.locator('#leagueFind').fill('1234567890ABCDEF')
    page.locator('#searchLeague').click()
    expect(page.get_by_role('heading',name='Test',exact=True)).to_have_count(1)
    expect(page.get_by_text('NFL · lobby',exact=True)).to_be_visible()
    page.get_by_text('Delete league',exact=True).click()
    expect(page.locator('#deleteLeague0')).to_be_disabled()
    page.locator('#deleteTitle0').fill('Wrong')
    expect(page.locator('#deleteLeague0')).to_be_disabled()
    assert not any(x.get('action')=='delete_league' for x in captured)
    page.locator('#deleteTitle0').fill('Test')
    expect(page.locator('#deleteLeague0')).to_be_enabled()
    page.locator('#deleteLeague0').click()
    expect(page.get_by_text('League deleted.',exact=True)).to_be_visible()
    assert len(leagues)==1 and leagues[0]['sport']=='NBA'
    assert [x for x in captured if x.get('action')=='delete_league']==[{'target':'00000000-0000-0000-0000-000000000111','message':'Test','action':'delete_league'}]
    page.locator('#clearLeagueSearch').click()
    expect(page.get_by_text('NBA · draft',exact=True)).to_be_visible()
    for width in (320,390,1440):
        page.set_viewport_size({'width':width,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),('league deletion overflow',width)
    browser.close()
print('PASS mock staff authorization, draft/review controls, publication, evidence worksheet, CSV, administrator exact-target deletion/search at 320/390/1440px')
