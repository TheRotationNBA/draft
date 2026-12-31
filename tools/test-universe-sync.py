"""Two independent browsers against an isolated encrypted locker fixture; no production writes."""
import os,re,threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright, expect
def check(browser,base):
    locker={};calls=[]
    def feed(r):
        if '/rpc/rotation_sync' not in r.request.url and '/rpc/rotation_remove' not in r.request.url:r.abort();return
        data=r.request.post_data_json;key=data['access_key'];assert re.fullmatch(r'[a-f0-9]{64}',key)
        assert set(data)<= {'access_key','body','expected'}
        current=locker.get(key);headers={'access-control-allow-origin':'*'}
        if '/rpc/rotation_remove' in r.request.url:
            ok=bool(current and data['expected']==current['rev'])
            if ok:del locker[key]
            r.fulfill(json=ok,headers=headers);return
        if 'body' in data:
            assert re.fullmatch(r'[A-Za-z0-9+/=]+',data['body']) and 'Fixture Watch' not in data['body']
            calls.append(data['expected'])
            if data['expected']!=(current['rev'] if current else 0):
                r.fulfill(status=409,json={'error':'revision conflict'},headers=headers);return
            current=locker[key]={'body':data['body'],'rev':data['expected']+1}
        r.fulfill(status=200,body=__import__('json').dumps(current),content_type='application/json',headers=headers)
    pages=[]
    for width in [320,412]:
        page=browser.new_page(viewport={'width':width,'height':880});page.set_default_timeout(12000)
        page.route('https://**/*',feed);page.on('dialog',lambda d:d.accept());page.goto(base+'scope-universe.html?view=sync',wait_until='domcontentloaded')
        expect(page.get_by_role('heading',name='Your Universe · Cloud Saves')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth')<=width
        pages.append(page)
    a,b=pages
    a.evaluate("""()=>{localStorage.setItem('scopeUniverse:watch',JSON.stringify([{id:'fixture',title:'Fixture Watch',date:'2027-01-01',done:false}]));localStorage.setItem('scopeUniverse:lineup:NBA',JSON.stringify(['tim-duncan']));localStorage.setItem('scopeManager','fixture-a-private')}""")
    b.evaluate("""()=>{localStorage.setItem('scopeUniverse:watch',JSON.stringify([{id:'other',title:'Other local watch',date:'',done:false}]));localStorage.setItem('scopeManager','fixture-b-private')}""")
    a.get_by_role('button',name='Create encrypted save').click()
    expect(a.get_by_text('Encrypted cloud version 1 created.',exact=False)).to_be_visible();code=a.get_by_label('Private Universe code').input_value();assert re.fullmatch(r'UN-[A-Za-z0-9_-]{43}',code)
    b.get_by_label('Private Universe code').fill(code)
    b.get_by_role('button',name='Open cloud preview').click()
    expect(b.get_by_role('heading',name='Cloud version 1')).to_be_visible()
    assert b.evaluate("JSON.parse(localStorage.getItem('scopeUniverse:watch'))[0].title")=='Other local watch'
    expect(b.get_by_role('button',name='Save this device to cloud')).to_be_disabled()
    b.get_by_role('button',name='Restore cloud to this device').click()
    expect(b.get_by_text('Cloud progress restored on this device.')).to_be_visible()
    assert b.evaluate("JSON.parse(localStorage.getItem('scopeUniverse:watch'))[0].title")=='Fixture Watch'
    assert b.evaluate("JSON.parse(localStorage.getItem('scopeUniverse:lineup:NBA'))[0]")=='tim-duncan'
    assert b.evaluate("localStorage.getItem('scopeManager')")=='fixture-b-private'
    b.evaluate("()=>{let w=JSON.parse(localStorage.getItem('scopeUniverse:watch'));w[0].done=true;localStorage.setItem('scopeUniverse:watch',JSON.stringify(w))}")
    b.get_by_role('button',name='Save this device to cloud').click()
    expect(b.get_by_text('Encrypted cloud version 2 saved.')).to_be_visible()
    a.get_by_role('button',name='Save this device to cloud').click()
    expect(a.get_by_text('Cloud action not confirmed.',exact=False)).to_be_visible()
    assert a.evaluate("JSON.parse(localStorage.getItem('scopeUniverse:watch'))[0].done") is False
    a.get_by_role('button',name='Open cloud preview').click()
    expect(a.get_by_role('heading',name='Cloud version 2')).to_be_visible()
    a.get_by_role('button',name='Restore cloud to this device').click()
    expect(a.get_by_text('Cloud progress restored on this device.')).to_be_visible()
    assert a.evaluate("JSON.parse(localStorage.getItem('scopeUniverse:watch'))[0].done") is True
    assert a.evaluate("localStorage.getItem('scopeManager')")=='fixture-a-private'
    a.get_by_role('button',name='Delete cloud copy').click()
    expect(a.get_by_text('Cloud copy deleted;',exact=False)).to_be_visible()
    assert not locker and calls==[0,1,1]
    for p in pages:p.close()
    print('PASS encrypted Universe cross-device preview, restore, stale-write rejection, unrelated private-state isolation and deletion at 320/412px',flush=True)
if __name__=='__main__':
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self,*args):pass
    srv=ThreadingHTTPServer(('127.0.0.1',0),Quiet);threading.Thread(target=srv.serve_forever,daemon=True).start()
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'));check(b,f'http://127.0.0.1:{srv.server_port}/');b.close()
    srv.shutdown()
