#!/usr/bin/env python3
"""Render eight original visitor tutorials from verified local UI."""
import io,json,pathlib,subprocess,math,hashlib,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from PIL import Image,ImageDraw,ImageFont,ImageStat,ImageChops
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path.cwd();OUT=ROOT/'tutorials';WORK=ROOT/'.audit-tutorial-work';OUT.mkdir(exist_ok=True);WORK.mkdir(exist_ok=True)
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
def UI(browser,route):
    context=browser.new_context(viewport={'width':820,'height':660},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True,service_workers='block')
    p=context.new_page();errors=[];external=[]
    p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.accept())
    def guard(r):
        if r.request.url.startswith(base):r.continue_()
        else:external.append(r.request.url);r.abort()
    p.route('**/*',guard);p.goto(base+route,wait_until='domcontentloaded')
    p.wait_for_timeout(650)
    p.add_style_tag(content='article img, .un-player img, .nd-card img {visibility:hidden!important}')
    return context,p,errors,external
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
    def btn(name,where='body'):return p.locator(where).get_by_role('button',name=name,exact=True).first
    def label(name):return p.get_by_label(name,exact=True).first
    if ident=='daily-gm-lab':
        s('Read today’s fictional challenge','Open the dated GM challenge. Read the budget and the weights for winning now versus building for the future.','#gm-root .gm-card:first-of-type')
        # Find a legal selection using the transparent published game model, then perform real form actions.
        ids=p.evaluate("""()=>{const C=ScopeGMLab,c=C.challenge(C.day(),'NBA');for(const a of c.groups[0].options)for(const b of c.groups[1].options)for(const d of c.groups[2].options){let x=[a.id,b.id,d.id];if(C.evaluate(c,x).legal)return x}}""")
        assert len(ids)==3
        for i,x in enumerate(ids):p.locator('#gm-root select').nth(i).select_option(x)
        s('Make three decisions','Choose one draft, trade and rebuild option. The visible costs and utility values guide your own fictional decision.','#gm-root .gm-card:nth-of-type(2)')
        btn('Check budget','#gm-root').click();assert 'Legal plan' in p.locator('#gm-root').inner_text()
        s('Check budget before locking','Check the budget. This example is legal, and the tool shows the remaining fictional credits before you lock the choices.','#gm-root .gm-card:nth-of-type(2)')
        btn('Lock GM decisions','#gm-root').click();assert 'Your local result:' in p.locator('#gm-root').inner_text()
        s('Review your local result','Lock the decisions to see your scored utility against the best legal combination. This is a local practice result, never a verified ranking.','#gm-root .gm-card:nth-of-type(2)')
    elif ident=='historical-what-if-lab':
        panel=p.locator('#gm-root .gm-card').first
        s('Start with the historical record','Start with the documented draft or trade decision. The primary source link lets you verify the original record.','#gm-root .gm-card:first-of-type')
        opts=panel.get_by_role('button');assert opts.count()>=2;opts.nth(1).click();assert 'Hypothetical alternate' in panel.inner_text()
        s('Choose an alternate decision','Select a hypothetical choice. The lab changes the immediate rights or draft capital, not the outcomes of future games.','#gm-root .gm-card:first-of-type')
        opts.first.click();assert 'Actual transaction / draft' in panel.inner_text()
        s('Compare against reality','Switch back to the recorded decision to compare what actually happened. Notice which immediate rights or tradeoffs differ.','#gm-root .gm-card:first-of-type h3')
        second=p.locator('#gm-root .gm-card').nth(1);second.get_by_role('button').nth(1).click();assert 'Hypothetical alternate' in second.inner_text()
        s('Explore another historical case','Try another original historical scenario. This tool is a transparent counterfactual exercise, not a forecast or claim about alternate careers.','#gm-root .gm-card:nth-of-type(2)')
    elif ident=='universe-passport':
        s('Open today’s historical quiz','The Daily Passport gives three historical questions for each league on the Eastern calendar date. Your first answers count.','#un-content .un-hero')
        p.locator('.un-answers').nth(0).get_by_role('button').first.click()
        s('Read the first explanation','Choose an answer, then use the explanation to learn from the archive. Correct answers and progress are visible immediately.','.un-answers')
        p.locator('.un-answers').nth(1).get_by_role('button').first.click()
        s('Complete the remaining questions','Answer the next question. Your score, streak and completed answers stay on this device, separately from public competition.','.un-answers:nth-of-type(1)')
        p.locator('.un-answers').nth(2).get_by_role('button').first.click();assert p.get_by_role('link',name='View your collection',exact=True).is_visible()
        assert p.evaluate("JSON.parse(localStorage.getItem('scopeUniverse:passportRewards')).collection.length") == 1
        s('Unlock your collection card','Finish all three questions to earn one card for this league’s daily collection. The finished answers stay locked for today.','#un-content .un-panel .un-stat')
    elif ident=='universe-ownership':
        s('Create a fictional franchise','Choose your own fictional franchise name and home city. This simulation uses modeled credits and fictional results, not actual team finances.','#un-content .un-panel')
        label('Franchise name').fill('Example Comets');label('Home city').fill('Example Bay');btn('Create franchise','#un-content').click();assert 'Example Bay Example Comets' in p.locator('#un-content').inner_text()
        s('Build a development pipeline','Explore fictional draft prospects and scouting costs. Draft a prospect within the separate budget to begin your development pipeline.','[aria-label="Scrollable draft prospects"]')
        btn('Draft prospect','#un-content').click()
        s('Allocate investment credits','Assign a total of one hundred fictional investment credits across roster talent, coaching, scouting and fan experience.','.un-budget')
        btn('Simulate season 1','#un-content').click();assert p.get_by_label('Expansion results').is_visible()
        s('Read the modeled season','Simulate the season and review the resulting fictional record, fan support and draft development. Your choices are saved on this device.','[aria-label="Expansion results"]')
    elif ident=='universe-editorial':
        s('Open Nick’s published archive','Search the curated archive of Nick’s published sports articles. The displayed order is not a claim about popularity.','#un-content .un-hero')
        label('League').select_option('NBA')
        s('Filter by league','Filter the list to NBA articles. Search a title keyword if you already have a particular story in mind.','#un-content .un-panel')
        btn('Save article','#un-content').click();assert p.get_by_role('button',name='Saved ✓',exact=True).count()==1
        s('Save an article privately','Save a published article into your private reading list. The saved status does not sign you up or send information to the publisher.','.un-article')
        btn('Saved articles','#un-content').click();assert p.locator('.un-article').count()==1
        s('Reopen your saved reading list','Toggle Saved articles to see only the story you saved. The Read article link opens the original publication when you decide to visit.','.un-article')
    elif ident=='nicks-picks-debates':
        s('Read the published source','The debates page links to Nick’s actual published articles. Choose a league and read the linked original story before forming an opinion.','#nd-filters')
        btn('NFL','#nd-filters').click();card=p.locator('.nd-card').first
        s('Choose a personal position','Choose your personal response on an article. In this example we select the still deciding option rather than assume a position.','.nd-card')
        card.get_by_label('I’m still deciding',exact=True).check();assert '1 personal response' in p.locator('#nd-status').inner_text()
        s('Keep the response locally','The saved count confirms one personal choice on this browser. It is not a public poll, and no community votes are invented.','.nd-card fieldset')
        card.get_by_role('button',name='Clear this response').click();assert '0 personal response' in p.locator('#nd-status').inner_text()
        s('Clear a response','You can clear an individual response or all your responses. Nothing was posted publicly and no account is needed for local choices.','#nd-status')
    elif ident=='notification-center':
        assert p.locator('#ns-topics input:checked').count()==0
        s('Begin with alerts off','All alert topics start off. Choose only the alerts you want to check while the notification center is open.','#ns-settings')
        p.locator('#ns-topics input').nth(0).check();p.locator('#ns-quiet').check()
        s('Set topic and quiet hours','Choose injuries in this example, then enable local quiet hours. Quiet hours mute announcements while the inbox can still retain selected alerts.','#ns-settings')
        click(p,'ns-save');p.wait_for_timeout(1000);assert p.evaluate("JSON.parse(localStorage.getItem('scopeNotificationPrefsV1')).topics.injury")
        s('Inspect the foreground inbox','Save settings and inspect the inbox. This isolated example has no live feed, so no alert is invented. There is no background push or email.','#ns-inbox')
        click(p,'ns-revoke');assert p.locator('#ns-topics input:checked').count()==0
        s('Revoke anytime','Turn off all topics and clear the inbox with one control. Your preferences remain device local and you can opt back in when you wish.','#ns-settings')
    elif ident=='editorial-article-graphics':
        s('Find a published article','The editorial hub lists published NBA and NFL stories. Search or filter to find an original article you want to share.','#search')
        p.locator('#league').select_option('NFL');assert p.locator('#articles article').count()>0
        s('Choose the article’s graphic','Select an article and use Download graphic to generate original Full Scope promotional artwork for that exact published article.','#articles article')
        with p.expect_download() as d:p.locator('#articles article').first.get_by_role('button',name='Download graphic').click()
        b=pathlib.Path(d.value.path());assert Image.open(b).size==(1080,1080)
        s('Download original artwork','The download is a square original image with the article title, credit and source address. It stays on your device until you choose to share it.','#status')
        p.locator('#league').select_option('NBA');assert p.locator('#articles article').count()>0
        with p.expect_download() as d:p.locator('#articles article').first.get_by_role('button',name='Download graphic').click()
        assert Image.open(pathlib.Path(d.value.path())).size==(1080,1080)
        s('Make another article graphic','Choose a different article and download its distinct artwork. The link and graphic are available, but this tool does not publish anything itself.','#articles article')
    else:raise ValueError(ident)
    assert len(scenes)==4
    assert len(set(hashlib.sha256(x['image']).hexdigest() for x in scenes))>=3,ident
    return scenes
CATALOG=[
('daily-gm-lab','Daily GM Challenge','visitor','gm-lab.html?view=daily&sport=NBA','Make three fictional front-office choices and compare a local budget score.'),
('historical-what-if-lab','Historical What If Lab','visitor','gm-lab.html?view=whatif&sport=NBA','Compare documented historical draft and trade decisions with immediate hypothetical alternatives.'),
('universe-passport','Daily Passport','visitor','scope-universe.html?view=daily&league=NBA','Complete three original history questions and unlock your daily collection card.'),
('universe-ownership','Expansion Ownership Lab','visitor','scope-universe.html?view=owner&league=NBA','Build a fictional franchise, draft prospects and allocate season investment credits.'),
('universe-editorial','Nick’s Editorial Archive','visitor','scope-universe.html?view=editorial','Find published articles, filter and keep a private saved reading list.'),
('nicks-picks-debates','Nick’s Picks & Debates','visitor','nick-debates.html','Read published articles and record your private response without any public vote.'),
('notification-center','Notification Center','visitor','scope-notifications.html','Opt into foreground alerts, set quiet hours and revoke your topics anytime.'),
('editorial-article-graphics','Editorial Article Graphics','visitor','scope-editorial-growth.html','Generate original share artwork from a real published article without automatically posting it.')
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
    d.text((30,665),'ACTUAL LOCAL UI  •  SAMPLE DATA',font=font(14,True),fill='#b8d1da')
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
    row={'id':ident,'title':title,'group':'Public Visitor Tools','sourceCommit':SOURCE,'sourceRoute':route,'help':teaser,'teaser':teaser,'steps':[x['narr'] for x in scenes],'durationSeconds':round(actual,2),'video':f'tutorials/{ident}.mp4','captions':f'tutorials/{ident}.vtt','poster':f'tutorials/{ident}.jpg','bytes':video.stat().st_size,'meanAudioDb':float(match.group(1)),'representativeFrameMeanDifferences':samples,'narration':'Original Flite slt synthetic spoken tutorial; no music or protected footage.'}
    print(f'{ident}: {actual:.2f}s, {video.stat().st_size} bytes, 4 frames, audio {match.group(1)} dB',flush=True)
    return row

rows=[];captured=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for entry in CATALOG:
        ctx,page,errors,external=UI(browser,entry[3])
        try:
            scenes=make_scenes(page,entry[0]);assert not errors,(entry[0],errors);captured.append((entry,scenes));print('Captured actual '+entry[0],flush=True)
        finally:ctx.close()
    browser.close()
server.shutdown()
for entry,scenes in captured:rows.append(render(entry,scenes))
manifest={'sourceCommit':SOURCE,'tutorials':rows,'validation':'Actual isolated browser UI with concrete example choices and local outcomes, external requests blocked; original Flite slt speech only; H264 AAC 720p decoded, four VTT cues and four representative frames checked each. No real sign-in, email, public vote, wagers or external messages.'}
(OUT/'visitor-audit-tutorial-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
assert len(rows)==8 and len({r['id'] for r in rows})==8
print('Verified eight original public visitor tutorials.',flush=True)
