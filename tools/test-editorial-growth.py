"""Actual editorial public page; synthetic report interception only, no publishing."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
from datetime import date
import json, os, struct
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    context=browser.new_context(viewport={'width':390,'height':844},accept_downloads=True,service_workers='block')
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    payload=[None]
    def route(r):
        name=urlparse(r.request.url).path.lstrip('/')
        if name=='editorial-popularity.json':
            if payload[0] is None:return r.fulfill(body='null',content_type='application/json')
            return r.fulfill(json=payload[0])
        if name in ['scope-editorial-growth.html','scope-editorial-growth.css','scope-editorial-growth.js','scope-editorial-core.js','nick-articles.js','fullscope-fiesta.svg']:
            typ='text/html' if name.endswith('.html') else 'text/css' if name.endswith('.css') else 'image/svg+xml' if name.endswith('.svg') else 'text/javascript'
            return r.fulfill(path=ROOT/name,content_type=typ)
        return r.fulfill(status=404,body='not found')
    context.route('https://**',lambda r:r.abort())
    context.route('https://editorial.test/**',route)
    page.goto('https://editorial.test/scope-editorial-growth.html')
    expect(page.locator('#popular')).to_contain_text('No approved publisher readership report is available.')
    expect(page.locator('#popular .rank')).to_have_count(0)
    articles=page.evaluate('window.ScopeNickArticles')
    expect(page.locator('#articles .article')).to_have_count(len(articles))
    page.locator('#search').fill(articles[0]['title'])
    expect(page.locator('#articles .article')).to_have_count(1)
    expect(page.locator('#articles a').first).to_have_attribute('href','https://thefullscope.substack.com/p/'+articles[0]['slug'])
    with page.expect_download() as d:page.get_by_role('button',name='Download graphic').click()
    data=d.value.path().read_bytes()
    assert data[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',data[16:24])==(1080,1080)
    assert d.value.suggested_filename=='full-scope-'+articles[0]['slug']+'.png'
    expect(page.get_by_role('link',name='Send a reader mailbag idea')).to_have_attribute('href','./playbook.html?view=Reader%20Mailbag')
    expect(page.get_by_role('link',name='Ask Nick a question')).to_have_attribute('href','./playbook.html?view=Ask%20Nick')
    # Actual published file stays null; these counts exist only in fixture traffic.
    payload[0]={'schema':1,'source':'The Full Scope Substack publisher report','coverage':'reported-catalog-articles','metric':'Unique readers','start':'2025-12-01','end':'2025-12-31','approvedOn':date.today().isoformat(),'articles':[{'slug':articles[0]['slug'],'count':11},{'slug':articles[1]['slug'],'count':28}]}
    page.reload();expect(page.locator('#popular h3').first).to_have_text('Most-read among reported articles')
    expect(page.locator('#popular .article h3').first).to_have_text(articles[1]['title'])
    expect(page.locator('#popular .rank').first).to_contain_text('#1 · 28 unique readers')
    expect(page.locator('#popular')).to_contain_text('Coverage: 2 of '+str(len(articles)))
    payload[0]['metric']='Article views';page.reload();expect(page.locator('#popular h3').first).to_have_text('Most-viewed among reported articles')
    payload[0]['metric']='Audio plays';page.reload();expect(page.locator('#popular')).to_contain_text('No approved publisher readership report')
    assert not errors,errors
    for width in (320,390,1440):
        page.set_viewport_size({'width':width,'height':844})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),('editorial overflow',width)
    context.close();browser.close()
print('PASS public editorial archive, inactive/approved-source readership ranks, local 1080px PNG, existing moderation links and responsive layout')
