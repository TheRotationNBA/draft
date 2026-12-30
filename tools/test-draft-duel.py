"""Two independent browser profiles exercise the invite, snake draft, and resume UI.
The SQL regression tests exercise the actual server separately."""
import json, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright, expect

URL='https://ttgtgkurnnfimdwaknsb.supabase.co/rest/v1/rpc/scope_club'
ROOM='A1B2C3D4E5F60708'
def test(browser,base,league,width):
    required={'G':2,'F':2,'C':1} if league=='NBA' else {'QB':1,'RB':1,'WR':2,'TE':1}
    pool=[[f'{pos} Player {i+1}',pos,100-i*5-j,'TEST'] for j,(pos,count) in enumerate(required.items()) for i in range(count*2+2)]
    data={'room':ROOM,'size':2,'stage':'lobby','names':[],'rules':{'config':{'duel':'yes'}},'picks':[],'duelValues':{},'duelPositions':{}}
    tokens=[];errors=[];hold=[None];held=[]
    def owner(i): return 2-i%2 if i//2%2 else i%2+1
    def rpc(r):
        if r.request.method=='OPTIONS':
            r.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'apikey,content-type','Access-Control-Allow-Methods':'POST,OPTIONS'});return
        q=r.request.post_data_json; act=q['act']; p=q['payload']; secret=q['secret']
        assert q['sport_id']==league
        if act=='feed': result={'pool':pool}
        else:
            if act=='new': tokens.append(secret);data['names'].append(p['name'])
            elif act=='join': assert len(tokens)==1;tokens.append(secret);data['names'].append(p['name'])
            elif act=='draft': assert secret==tokens[0] and len(tokens)==2;data['stage']='draft'
            elif act=='pick':
                i=len(data['picks']); assert p['turn']==i and secret==tokens[owner(i)-1]
                player=next(x for x in pool if x[0]==p['player'])
                assert player[0] not in data['picks']
                count=sum(data['duelPositions'][name]==player[1] for j,name in enumerate(data['picks']) if owner(j)==owner(i))
                assert count<required[player[1]]
                data['picks'].append(player[0]);data['duelPositions'][player[0]]=player[1];data['duelValues'][player[0]]=player[2]
                if len(data['picks'])==10:
                    data['stage']='ready';data['duelPoints']={str(side):sum(data['duelValues'][name] for j,name in enumerate(data['picks']) if owner(j)==side) for side in (1,2)}
            elif act!='view': raise AssertionError(act)
            result={'data':data,'me':tokens.index(secret)+1 if secret in tokens else 0}
        if act=='view' and hold[0] is r.request.frame.page:
            hold[0]=None; held.append((r,json.loads(json.dumps(result))));return
        r.fulfill(json=result,headers={'Access-Control-Allow-Origin':'*'})
    contexts=[browser.new_context(viewport={'width':width,'height':900}) for _ in range(2)]
    pages=[]
    try:
        for c in contexts:
            p=c.new_page();p.set_default_timeout(15000);p.on('pageerror',lambda e:errors.append(str(e)))
            p.route('https://**',lambda r:r.abort());p.route(URL,rpc);pages.append(p)
        a,b=pages
        a.goto(base+f'draft-duel.html?league={league}')
        expect(a.locator('.rotationDesk')).to_have_count(1)
        a.get_by_label('Your team name').fill('Test Alpha')
        a.get_by_role('button',name='Create room').click()
        expect(a.get_by_role('heading',name='Room '+ROOM)).to_be_visible()
        assert a.url.endswith('room='+ROOM) and tokens[0] not in a.url
        b.goto(a.url);b.get_by_label('Your team name').fill('Test Beta')
        b.get_by_role('button',name='Join duel').click()
        expect(b.get_by_text('Waiting for the host to start.')).to_be_visible()
        assert len(tokens)==2 and tokens[0]!=tokens[1] and tokens[1] not in b.url
        a.get_by_role('button',name='Refresh',exact=True).click()
        a.get_by_role('button',name='Start five-round draft').click()
        expect(a.get_by_role('heading',name='Round 1 · You are on the clock')).to_be_visible()
        for i in range(10):
            p=pages[owner(i)-1];other=pages[2-owner(i)]
            for page in [p,other]:
                page.get_by_role('button',name='Refresh',exact=True).click()
            expect(p.get_by_role('heading',name=f'Round {i//2+1} · You are on the clock')).to_be_visible()
            if i==9:
                expect(other.get_by_text('Your roster is complete. Waiting for the final pick from your opponent.')).to_be_visible()
                expect(other.locator('.duel-player button')).to_have_count(0)
            else:
                expect(other.locator('.duel-player button').first).to_be_disabled()
            p.get_by_label('Search available players').fill('Player')
            p.get_by_label('Filter position').select_option('')
            expect(p.locator('.duel-player button').first).to_be_enabled()
            if i==0:
                # Hold an in-flight Refresh response and click Draft while it is pending.
                hold[0]=p
                p.get_by_role('button',name='Refresh',exact=True).click()
                for _ in range(125):
                    if held: break
                    p.wait_for_timeout(50)
                assert held, 'Expected refresh to be in flight'
                p.locator('.duel-player button').first.click()
                assert len(data['picks'])==0
                route,payload=held.pop();route.fulfill(json=payload,headers={'Access-Control-Allow-Origin':'*'})
            else:
                p.locator('.duel-player button').first.click()
            expect(p.locator('.duel-pick b').nth(i)).not_to_have_text('—',timeout=10000)
            assert p.evaluate('document.documentElement.scrollWidth')<=width
        for p in pages:
            p.get_by_role('button',name='Refresh',exact=True).click()
            expect(p.locator('.duel-winner')).to_be_visible()
            expect(p.get_by_text('5/5 selected')).to_have_count(2)
            assert p.evaluate('document.documentElement.scrollWidth')<=width
        assert a.locator('.duel-winner').inner_text()==b.locator('.duel-winner').inner_text()
        a.reload();expect(a.locator('.duel-winner')).to_be_visible()
        a.get_by_role('button',name='Back to rooms').click()
        a.get_by_role('button',name='Resume '+ROOM).click()
        expect(a.locator('.duel-winner')).to_be_visible()
        assert not errors,errors
        print(f'PASS {league}: two independent local profiles, private invite, all ten snake picks, locked positions, live shared winner, reload and resume at {width}px',flush=True)
    finally:
        for c in contexts: c.close()

if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        b=p.chromium.launch()
        for league,width in [('NBA',390),('NFL',320),('NBA',1440)]: test(b,f'http://127.0.0.1:{server.server_port}/',league,width)
        b.close()
    server.shutdown()
