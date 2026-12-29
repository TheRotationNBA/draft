"""Test magazine destinations, branded cards and subscription/biography navigation on phone and desktop."""
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright,expect

def check(browser,root,width):
    page=browser.new_page(viewport={'width':width,'height':900});page.set_default_timeout(12000)
    page.route('https://**',lambda r:r.abort())
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(root+'football.html#home',wait_until='domcontentloaded')
    expect(page.locator('#home > .fsSubRail')).to_be_visible()
    expect(page.locator('#home .rd-brand-masthead .seal')).to_be_visible()
    expect(page.locator('#home .scopeHubCard .fsFeatureMark')).to_have_count(4)
    expect(page.locator('#scopeAuthor .fsAuthorIntro h2')).to_have_text('MEET NICK TORREY')
    expect(page.locator('#scopeAuthor .fsAuthorGrid .fsAuthorCard')).to_have_count(3)
    assert page.locator('#scopeAuthor #endCredit').count()==1
    assert page.locator('#scopeAuthor .fsAuthorActions a[href*="linkedin.com"]').count()==1
    assert page.evaluate('document.documentElement.scrollWidth')<=width
    page.goto(root+'football.html?hub=competition#home',wait_until='domcontentloaded')
    expect(page.locator('#hubPanel-competition .scopeHubLinks .fsFeatureMark').first).to_be_visible()
    assert page.locator('#hubPanel-competition .scopeHubLinks .fsFeatureMark').count()>=13
    assert page.evaluate('document.documentElement.scrollWidth')<=width
    page.goto(root+'features.html',wait_until='domcontentloaded')
    expect(page.locator('.featureList .featureCard')).to_have_count(95)
    rows=page.evaluate("window.FullScopeFeatures.map(({id,group,route,image,url})=>({id,group,route,image,url}))")
    assert len(rows)==97 and len(set(x['id'] for x in rows))==97
    assert all(x['route'] and x['image'].startswith('data:image/png;base64,') and x['url'].endswith('feature='+x['id']) for x in rows)
    assert all(x['group']!='Staff only' for x in page.evaluate("[...document.querySelectorAll('.featureList .meta')].map(x=>({group:x.innerText}))"))
    page.get_by_label('Search features').fill('Private 1-v-1 Draft Duel')
    expect(page.locator('.featureList .featureCard')).to_have_count(1)
    page.get_by_role('link',name='Feature details',exact=True).click()
    expect(page.locator('.featureFocus h2')).to_have_text('Private 1-v-1 Draft Duel')
    assert page.locator('.featureFocus a',has_text='Open feature').get_attribute('href')=='draft-duel.html'
    assert page.evaluate('document.documentElement.scrollWidth')<=width
    page.goto(root+'features.html?feature=analytics-subscriber-snapshots',wait_until='domcontentloaded')
    expect(page.locator('.featureFocus p',has_text='Staff use only.')).to_be_visible()
    assert page.locator('.featureFocus a',has_text='Open staff sign-in').get_attribute('href')=='admin.html'
    assert not errors,errors
    page.close();print('PASS original feature marks, publication CTAs, biography, 97 distinct scan destinations (95 public), responsive guide and staff distinction',width,flush=True)

if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        b=p.chromium.launch()
        for w in [320,390,1440]:check(b,f'http://127.0.0.1:{server.server_port}/',w)
        b.close()
    server.shutdown()
