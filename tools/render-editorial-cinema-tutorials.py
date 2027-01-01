#!/usr/bin/env python3
"""Render eight original tutorials from exact candidate UI. All remote services are mocked/blocked."""
import io, json, pathlib, subprocess, math, hashlib, threading, functools, re
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from PIL import Image, ImageDraw, ImageFont, ImageStat, ImageChops, ImageOps
from playwright.sync_api import sync_playwright

ROOT=pathlib.Path.cwd();OUT=ROOT/'tutorials';SITE=ROOT;WORK=ROOT/'.cinema-tutorial-work'
OUT.mkdir(exist_ok=True);WORK.mkdir(exist_ok=True)
SOURCE='03534eb088248b7f25d38b1fe7253552973efd14'
FONTS='/usr/share/fonts/truetype/dejavu/'
def font(size,bold=False):return ImageFont.truetype(FONTS+('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf'),size)
def run(*args):
    try:subprocess.run(list(args),check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
    except subprocess.CalledProcessError as e:raise RuntimeError(e.stderr.decode(errors='replace')) from e
def probe(path):return json.loads(subprocess.check_output(['ffprobe','-v','error','-show_format','-show_streams','-of','json',str(path)]))
def wrap(draw,s,f,w):
    lines=[];line=''
    for word in s.split():
        candidate=(line+' '+word).strip()
        if draw.textlength(candidate,font=f)>w and line:lines.append(line);line=word
        else:line=candidate
    if line:lines.append(line)
    return lines
def textblock(d,txt,x,y,f,color,w,spacing=9):
    for line in wrap(d,txt,f,w):d.text((x,y),line,font=f,fill=color);y+=f.size+spacing
    return y

server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(SITE)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
def UI(browser,ident,route):
    context=browser.new_context(viewport={'width':820,'height':660},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True,service_workers='block')
    context.grant_permissions(['clipboard-read','clipboard-write'],origin=base.rstrip('/'))
    page=context.new_page();errors=[];blocked=[];calls=[];mine={};inbox=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('dialog',lambda d:d.accept())
    home={'cards':[],'predictions':0,'nickReceipts':[],'profile':None,'entries':0,'weekly':0,'score':0}
    if ident=='interactive-magazine':
        home['cards']=[{'id':'fixture-mag','title':'Tutorial fixture: issue discussion','body':'Example interactive article card for this local tutorial only. Not a published editorial ballot.','kind':'Article','closed':True,'choices':[],'counts':{},'link':'./football.html#magazines','season':'Local fixture'}]
    elif ident=='receipt-check':
        home['cards']=[{'id':'fixture-receipt','title':'Tutorial fixture: sample resolved prediction','body':'Synthetic example only. Not a real prediction or statement by Nick, and no real community results.','kind':'Prediction','closed':True,'choices':['Example outcome A','Example outcome B'],'counts':{'0':1,'1':0},'resolved':[0],'vote':0,'source':base+'fixture-outcome.html','season':'Local demonstration'}]
        home['predictions']=100
    cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type,apikey,authorization','Access-Control-Allow-Methods':'POST,GET,OPTIONS'}
    def mock(r):
        req=r.request
        if req.method=='OPTIONS':r.fulfill(status=204,headers=cors);return
        if 'scope-playbook' in req.url and req.method=='POST':
            body=req.post_data_json;op=body.get('op');payload=body.get('payload') or {};calls.append((op,payload))
            if op=='home':answer=home
            elif op=='ratings':answer={'community':[],'mine':mine}
            elif op=='rate':
                assert ident=='movie-rankings';mine[payload['film']]=payload['stars'];answer={'ok':True}
            elif op=='my_inbox':answer=inbox
            elif op=='submit_inbox':
                assert ident=='ask-nick' and payload.get('consent') is False and payload.get('kind')=='Ask Nick'
                inbox.append({'kind':'Ask Nick','title':payload['title'],'status':'Local tutorial fixture only — not delivered'})
                answer={'ok':True}
            else:answer={}
            r.fulfill(status=200,headers=cors,content_type='application/json',body=json.dumps(answer));return
        if req.url.startswith(base):
            if req.url.endswith('fixture-outcome.html'):
                r.fulfill(status=200,content_type='text/html',body='<h1>Local demonstration outcome</h1><p>Synthetic fixture only; not an actual verified prediction.</p>');return
            r.continue_();return
        if 'scope_news' in req.url or 'scope_arena' in req.url:
            r.fulfill(status=200,headers=cors,content_type='application/json',body='[]');return
        blocked.append({'url':req.url,'method':req.method});r.abort()
    page.route('**/*',mock)
    page.goto(base+route,wait_until='domcontentloaded')
    return context,page,errors,blocked,calls
def snap(p,target):
    el=p.locator(target).first
    assert el.is_visible(),target
    el.evaluate("(e)=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
    p.wait_for_timeout(160)
    return p.screenshot(animations='disabled',caret='hide')
def dialog_snap(p):
    d=p.locator('dialog[open][aria-label*="SCRIPT FLIP"]').first
    assert d.is_visible()
    if d.locator('.quoteKind').count():assert 'ORIGINAL SCENE CLUE' in d.locator('.quoteKind').inner_text()
    else:assert 'points' in d.inner_text()
    raw=Image.open(io.BytesIO(d.screenshot(animations='disabled'))).convert('RGB')
    raw.thumbnail((820,660),Image.Resampling.LANCZOS)
    canvas=Image.new('RGB',(820,660),'#111e2f');canvas.paste(raw,((820-raw.width)//2,(660-raw.height)//2))
    buf=io.BytesIO();canvas.save(buf,'PNG');return buf.getvalue()

def root(p):return p.locator('#workspace')
def named(p,name):return p.get_by_role('button',name=name,exact=True)
def wait_heading(p,name):p.get_by_role('heading',name=name,exact=True).first.wait_for(state='visible',timeout=30000)
def make_scenes(p,ident,calls):
    scenes=[]
    def s(title,narr,target):scenes.append({'title':title,'narr':narr,'image':snap(p,target)})
    def q(title,narr):scenes.append({'title':title,'narr':narr,'image':dialog_snap(p)})
    if ident=='movie-bracket-battles':
        wait_heading(p,'Movie Bracket Battles')
        named(p,'Start your personal movie bracket').wait_for(timeout=30000)
        s('Choose a personal bracket','Open Movie Bracket Battles and select your personal tournament. This is a free favorite film exercise, not a wager or prize competition.','#workspace h2')
        named(p,'Start your personal movie bracket').click();wait_heading(p,'Your Movie Bracket')
        s('Choose a genre','Select a genre or all films from the existing film collection. Start a local eight film bracket with three rounds.','#workspace select')
        named(p,'Start bracket').click();named(p,'Advance').first.wait_for()
        s('Advance your favorite','Choose the film you prefer in each matchup. Your choices advance through the rounds in this personal practice bracket.','#workspace .grid')
        for i in range(7):named(p,'Advance').first.click();p.wait_for_timeout(80)
        p.get_by_role('heading',name='Your champion').wait_for(timeout=10000)
        s('Review your champion','After the final matchup, the tool displays your chosen champion and the tournament results. No community vote was cast in this tutorial.','#workspace .card')
    elif ident=='movie-rankings':
        wait_heading(p,'Movie Rankings');p.get_by_label('Find a film').wait_for(timeout=30000)
        s('Search the film list','Movie Rankings lets you search real film titles, organize a private watchlist, and choose personal ratings. This tutorial uses a mock service.','#workspace h2')
        p.get_by_label('Find a film').fill('The Shawshank Redemption')
        p.get_by_role('button',name='Add to watchlist',exact=True).first.click()
        s('Save to your watchlist','Search for a title and add it to your watchlist. This local action keeps a film ready for later review.','#workspace .card')
        p.get_by_label('Your rating').first.select_option('4');named(p,'Save rating').first.click();p.wait_for_function("document.querySelector('#workspace select[aria-label]')!==null || document.querySelector('#workspace select')!==null")
        p.wait_for_timeout(300)
        s('Choose your stars','Select one to five stars. Here four stars are saved to an isolated test service, not a real public rating or community average.','#workspace .card')
        root(p).get_by_label('Filter').select_option('My watchlist')
        assert 'The Shawshank Redemption' in root(p).inner_text()
        s('Filter your collection','Switch the filter to your watchlist or personal ratings to review the titles you selected. No real rating was submitted here.','#workspace .row')
    elif ident=='oscar-predictor':
        wait_heading(p,'Oscar Predictor');p.get_by_label('Private preliminary Oscar picks').wait_for(timeout=30000)
        s('Make private predictions','Oscar Predictor is a free personal opinion activity. Official ballots depend on published nominees and staff resolution; this tutorial uses no live ballot.','#workspace h2')
        p.get_by_label('Private preliminary Oscar picks').fill('Demo only: picture — Example Film A; acting — Example Performer B.')
        s('Draft your own opinions','Write preliminary choices in the private draft area. These example names are fictional and are not official nominees or odds.','#workspace textarea')
        named(p,'Save private draft').click()
        p.get_by_text('Preliminary picks saved on this device.').wait_for()
        s('Save on your device','Save private draft stores this text on your own device. It is separate from published ballots, and nothing is posted publicly.','#workspace .status')
        p.reload(wait_until='domcontentloaded');p.get_by_label('Private preliminary Oscar picks').wait_for(timeout=30000)
        assert 'Example Film A' in p.get_by_label('Private preliminary Oscar picks').input_value()
        s('Revisit your picks','Reopen the predictor to see your saved preliminary opinions. You can revise the text whenever you want, without betting or prizes.','#workspace textarea')
    elif ident=='script-flip':
        d=p.locator('dialog[open][aria-label*="SCRIPT FLIP"]').first
        d.wait_for(timeout=30000)
        d.get_by_label('Quote collection').select_option('Original clues')
        # Never capture the initial mixed collection. Original context only.
        for attempt in range(20):
            assert 'ORIGINAL SCENE CLUE' in d.locator('.quoteKind').inner_text()
            if not re.search(r'\b(casino|gambl|betting|wager)\b',d.locator('blockquote').inner_text(),re.I):break
            d.get_by_label('Quote collection').select_option('Original clues')
        assert 'ORIGINAL SCENE CLUE' in d.locator('.quoteKind').inner_text()
        q('Choose original scene clues','In Script Flip, select the Original scene clues collection. This tutorial uses original context descriptions only, with no movie dialogue or footage.')
        d.get_by_role('button',name='Reveal hint 1').click()
        q('Reveal a hint','Read the scene description and choose a hint if you need help. Hints reduce the available practice points by twenty five.')
        d.locator('.choices button').first.click()
        d.locator('.choices button').first.wait_for()
        q('Review the answer','Choose a film title. The game reveals the answer, your earned points, and a reference link when one is available.')
        for i in range(4):
            d.get_by_role('button',name='Next →',exact=True).click()
            assert 'ORIGINAL SCENE CLUE' in d.locator('.quoteKind').inner_text()
            d.locator('.choices button').first.click()
        d.get_by_role('button',name='Results',exact=True).click()
        assert 'points' in d.inner_text()
        q('See your practice result','Finish the five original clues to review your practice score and local device stats. No competitive entry or real public submission is made.')
    elif ident=='universe-film-room':
        wait_heading(p,'End Credit Takes · Film Room')
        studio=p.locator('.un-panel').filter(has=p.get_by_role('heading',name='Fantasy Film Studio',exact=True))
        studio.wait_for(timeout=30000)
        s('Open Fantasy Film Studio','The Film Room includes a fictional film studio. Create your own original project using a fixed entertainment model, not a real movie budget.','.un-panel:has(h2:text-is("Fantasy Film Studio")) h2')
        studio.get_by_label('Original project title').fill('Example original drama')
        studio.get_by_label('Genre').select_option('Drama')
        s('Name your fictional project','Give your fictional project an original title and choose a genre. The model uses one hundred simulated credits.','.un-panel:has(h2:text-is("Fantasy Film Studio")) .un-controls')
        studio.get_by_label('Production').fill('40');studio.get_by_label('Marketing').fill('20')
        assert '100 / 100 credits' in studio.inner_text()
        s('Allocate your credits','Adjust production, cast, marketing, and development until the total returns to one hundred. These are fictional credits, not money.','.un-panel:has(h2:text-is("Fantasy Film Studio")) .un-budget')
        studio.get_by_role('button',name='Release fictional film').click()
        assert 'Example original drama' in studio.get_by_role('table',name='Fictional film results').inner_text()
        s('Review the modeled result','Release the fictional film and review its simulated quality, appeal, revenue and profit. The result stays local and is not a real box office forecast.','.un-panel:has(h2:text-is("Fantasy Film Studio")) .un-table')
    elif ident=='interactive-magazine':
        wait_heading(p,'Interactive Magazine');p.get_by_role('link',name='The Rotation editions',exact=True).wait_for(timeout=30000)
        s('Open the magazine experience','The interactive magazine connects Rotation editions and articles with related reader activities. This tutorial uses a clearly labeled local example card.','#workspace h2')
        s('Find edition links','Use the Rotation editions link for actual published issues, or the Full Scope archive to find original articles and commentary.','#workspace .row')
        s('Review an interactive card','A staff published card can link an article or related challenge. This synthetic tutorial card is not a real editorial publication or ballot.','#workspace .card')
        named(p,'Copy playbook link').click();p.get_by_text('Copied.',exact=True).wait_for(timeout=10000)
        s('Copy a deep link','Copy the playable page link to use in your own reading list or message. Nothing is published or sent automatically.','#workspace .status')
    elif ident=='ask-nick':
        wait_heading(p,'Ask Nick');p.get_by_label('Title').wait_for(timeout=30000)
        s('Ask a focused question','Ask Nick is an editorial question form. Use it to suggest a sports or film topic, without including personal data or recovery codes.','#workspace h2')
        root(p).get_by_label('Title').fill('Tutorial example: team building question')
        root(p).get_by_label('Details').fill('Synthetic draft: What factors would you compare when analyzing team construction?')
        s('Prepare a private draft','Write a clear title and useful details. This sample question is fictional and is not being sent to Nick or staff.','#workspace textarea')
        opt=root(p).get_by_role('checkbox');assert not opt.is_checked()
        s('Review publication consent','The publication consideration checkbox is off by default. Leave it off unless you explicitly want staff to consider sharing the question.','#workspace label.check')
        named(p,'Submit privately').click();p.get_by_text('Sent to the administrator desk.').wait_for(timeout=10000)
        assert any(op=='submit_inbox' for op,_ in calls)
        s('Mock confirmation only','This confirmation comes from an intercepted local test response. In real use staff review is separate; no question was actually sent during this tutorial.','#workspace .status')
    elif ident=='receipt-check':
        wait_heading(p,'Receipt Check');p.get_by_text('Tutorial fixture: sample resolved prediction',exact=True).wait_for(timeout=30000)
        s('Find resolved predictions','Receipt Check revisits published predictions after staff records an outcome. The visible record in this walkthrough is a synthetic local test fixture.','#workspace h2')
        s('Review the example record','A resolved prediction card marks the outcome next to the choices. The example does not represent Nick’s opinion or real participant totals.','#workspace .card')
        p.get_by_text('Correct! +100 prediction points').wait_for()
        s('Read the outcome feedback','The sample feedback shows how a matching choice is recognized. These are fictional practice values, not a real score, wager, or prize.','#workspace .status')
        link=p.get_by_role('link',name='Verified outcome source',exact=True)
        assert link.get_attribute('href')==base+'fixture-outcome.html'
        s('Check the source link','When actual staff resolved content exists, open its cited outcome source. This local example links only to a synthetic fixture, with no real prediction claimed.','#workspace a:has-text("Verified outcome source")')
    else:raise ValueError(ident)
    assert len(scenes)==4
    # Distinct layout/state may share some visual elements; each has actual UI proof and an original caption.
    return scenes

CATALOG=[
('movie-bracket-battles','Movie Bracket Battles','cinema','playbook.html?view=Movie%20Bracket%20Battles','Run an eight-film local favorite bracket and crown your own champion.'),
('movie-rankings','Movie Rankings','fixture','playbook.html?view=Movie%20Rankings','Search real films, manage your local watchlist, and understand personal rating controls.'),
('oscar-predictor','Oscar Predictor','fixture','playbook.html?view=Oscar%20Predictor','Save your own preliminary awards opinions privately, separate from actual published ballots.'),
('script-flip','Script Flip','cinema','football.html?movies=1&quotes=Movies#home','Choose original scene clues, reveal hints, answer and review local practice results.'),
('universe-film-room','End Credit Takes Film Room','cinema','scope-universe.html?view=cinema','Create an original fictional film, allocate 100 modeled credits, and review its simulated result.'),
('interactive-magazine','Interactive Magazine','fixture','playbook.html?view=Interactive%20Magazine','Find original issues, linked activity cards, and copy a playable deep link.'),
('ask-nick','Ask Nick','fixture','playbook.html?view=Ask%20Nick','Draft a private editorial question and review optional publication consent; mock only.'),
('receipt-check','Receipt Check','fixture','playbook.html?view=Receipt%20Check','Understand resolved prediction records and their source links with an explicitly synthetic example.')
]
def compose(title,scene,i,dest,family):
    img=Image.new('RGB',(1280,720),'#0a1825');d=ImageDraw.Draw(img)
    accent='#c9b4ff' if family=='fixture' else '#ffcf94'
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
    d.text((30,665),'LOCAL MOCK ONLY  •  NO LIVE SEND' if family=='fixture' else 'ACTUAL LOCAL UI  •  SAMPLE DATA',font=font(14,True),fill='#b8d1da')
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
    row={'id':ident,'title':title,'group':'Editorial' if ident in ['interactive-magazine','ask-nick','receipt-check'] else 'Cinema','sourceCommit':SOURCE,'sourceRoute':route,'help':teaser,'teaser':teaser,'steps':[x['narr'] for x in scenes],'durationSeconds':round(actual,2),'video':f'tutorials/{ident}.mp4','captions':f'tutorials/{ident}.vtt','poster':f'tutorials/{ident}.jpg','bytes':video.stat().st_size,'meanAudioDb':float(match.group(1)),'representativeFrameMeanDifferences':samples,'narration':'Original Flite slt synthetic spoken tutorial; no music or protected footage.'}
    print(f'{ident}: {actual:.2f}s, {video.stat().st_size} bytes, 4 frames, audio {match.group(1)} dB',flush=True)
    return row

rows=[];captured=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for entry in CATALOG:
        ctx,page,errors,blocked,calls=UI(browser,entry[0],entry[3])
        try:
            scenes=make_scenes(page,entry[0],calls)
            assert not errors,(entry[0],errors)
            captured.append((entry,scenes,len(blocked),len(calls)));print('Captured and verified '+entry[0],flush=True)
        finally:ctx.close()
    browser.close()
server.shutdown()
for entry,scenes,blocked_count,mock_count in captured:
    row=render(entry,scenes);row['blockedNetworkAttemptCount']=blocked_count;row['mockServiceCallCount']=mock_count;row['externalRequestsSent']=0;rows.append(row)
manifest={'sourceCommit':SOURCE,'tutorials':rows,'validation':'Exact candidate browser UI; all remote requests intercepted or blocked; original Flite slt speech only; H264 AAC decoded at 720p, four VTT cues and four representative decoded frames compared per tutorial; no real email, account, vote, rating or submission. Script Flip captures only original scene clues and practice results.'}
(OUT/'editorial-cinema-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
assert len(rows)==8 and len({r['id'] for r in rows})==8
print('Validated all eight original editorial/cinema tutorials.',flush=True)
