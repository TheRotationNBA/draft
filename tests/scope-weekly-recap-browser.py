import datetime, json, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright

today=datetime.datetime.now(ZoneInfo('America/New_York')).date()
monday=today-datetime.timedelta(days=today.weekday()+7)
fixture_date=str(monday)
server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/scope-weekly-recap.html'
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1)
    page.add_init_script("localStorage.setItem('scopeSportsPrefs',JSON.stringify({teams:['NBA:SAS'],players:[],ranks:{},sport:'NBA'}))")
    errors=[];requests=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    mock_js=f"""
window.__mockCalls=[];window.__subscription=false;
window.ScopeAccount={{enabled:true,weeklyRecapEnabled:true,
getSession:async()=>({{authenticated:true,userId:'test-owner'}}),
callFanCompetition:async(op,payload)=>({{gm:[{{sport:'NBA',date:'{fixture_date}',score:88}}]}}),
callWeeklyRecap:async(op,payload)=>{{window.__mockCalls.push({{op,payload}});if(op==='subscribe')window.__subscription=true;if(op==='unsubscribe')window.__subscription=false;return {{enabled:window.__subscription,deliveryReady:true}}}}
}};
"""
    def route(r):
        req=r.request.url
        if 'scope-account-api.js' in req:
            r.fulfill(status=200,content_type='text/javascript',body=mock_js)
        elif 'site.api.espn.com/' in req:
            requests.append(req)
            date=fixture_date+'T18:00:00Z'
            ev={'id':'123456','date':date,'competitions':[{'date':date,'status':{'type':{'completed':True,'state':'post','description':'Final'}},'competitors':[{'homeAway':'away','team':{'abbreviation':'SAS'},'score':'110'},{'homeAway':'home','team':{'abbreviation':'DAL'},'score':'100'}]}]}
            r.fulfill(status=200,content_type='application/json',body=json.dumps({'events':[ev]}))
        elif req.startswith(f'http://127.0.0.1:{server.server_port}/'):
            r.continue_()
        else:
            r.abort()
    page.route('**/*',route)
    page.goto(url,wait_until='networkidle')
    assert page.get_by_role('heading',name='My Weekly Recap').is_visible()
    assert page.locator('#subscribe').is_disabled()
    assert page.locator('#consent').is_disabled()
    assert len(requests)==0
    assert page.evaluate('window.__mockCalls.length')==0
    page.get_by_label('Final results for favorite teams').check()
    page.get_by_label('My verified account-ranked challenge scores').check()
    page.get_by_label('Nick’s latest selected articles').check()
    page.get_by_role('button',name='Select followed teams').click()
    page.get_by_role('button',name='Save device-only preferences').click()
    assert 'No subscription created' in page.locator('#preview-status').inner_text()
    page.get_by_role('button',name='Check approved account').click()
    page.wait_for_function("document.querySelector('#subscription-status').textContent.includes('No active weekly email')")
    assert page.locator('#subscribe').is_disabled()
    page.get_by_label('I explicitly agree to receive one personalized weekly email').check()
    assert page.locator('#subscribe').is_disabled()
    page.get_by_role('button',name='Build my preview').click()
    page.wait_for_function("document.querySelector('#preview-status').textContent.includes('Preview ready')")
    value=page.locator('#recap-text').input_value()
    assert fixture_date in value and 'SAS 110' in value and '88/100' in value and 'The Art of the Comeback' in value,value
    assert len(requests)==7
    assert not page.locator('#subscribe').is_disabled()
    page.get_by_role('button',name='Enable weekly email').click()
    page.wait_for_function("document.querySelector('#subscription-status').textContent.includes('subscription confirmed')")
    calls=page.evaluate('window.__mockCalls')
    assert [x['op'] for x in calls]==['status','subscribe'],calls
    assert calls[1]['payload']['consent'] is True and calls[1]['payload']['teams']==['NBA:SAS']
    assert 'email' not in calls[1]['payload'] and 'ownerId' not in calls[1]['payload']
    page.get_by_role('button',name='Turn off weekly email').click()
    page.wait_for_function("document.querySelector('#subscription-status').textContent.includes('subscription disabled')")
    assert page.evaluate('window.__mockCalls.at(-1).op')=='unsubscribe'
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors,errors
    browser.close()
server.shutdown()
print('Mock-only browser: mobile layout, no default opt-in/calls, accurate results, challenge and article preview, explicit subscription and revocation passed.')
