#!/usr/bin/env python3
"""Render eleven original guide walkthroughs tutorials from verified local UI."""
import io,json,pathlib,subprocess,math,hashlib,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from PIL import Image,ImageDraw,ImageFont,ImageStat,ImageChops
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path.cwd();OUT=ROOT/'tutorials';WORK=ROOT/'.legacy-guide-tutorial-work';OUT.mkdir(exist_ok=True);WORK.mkdir(exist_ok=True)
SOURCE='847c7448656c3c920690584cf49e7dac2e3a699e';FONTS='/usr/share/fonts/truetype/dejavu/'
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
    p.wait_for_timeout(800)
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
    def hide_illustrations():
        # The navigation and link controls are real; omit article, movie and magazine images.
        p.add_style_tag(content='#magazines img,.stories img,.fsCinemaPhoto,.article img,.un-article img{visibility:hidden!important}a:focus{outline:3px solid white!important;outline-offset:3px!important}')
    def nav(route):
        p.goto(base+route,wait_until='domcontentloaded');p.wait_for_timeout(700);hide_illustrations()
    def s(title,narr,target):scenes.append({'title':title,'narr':narr,'image':capture(p,target)})
    def a(href,scope='body'):
        loc=p.locator(scope+' a[href="'+href+'"]').first
        assert loc.count(),(ident,href,scope)
        assert loc.get_attribute('href')==href
        return loc
    def focus(href,scope):
        loc=a(href,scope);loc.focus()
    hide_illustrations()
    if ident=='home-sports-gateways':
        p.locator('#home .rotationDesk').first.wait_for(timeout=20000)
        s('Start on the Full Scope home','Start on the home page. The Full Scope organizes sports coverage, front-office simulations, fan games and original editorial links in one place.','#home .rd-brand-masthead')
        s('Find the score and news desk','The shared scoreboard and headline strip sit near the top. Availability depends on reported sources; this isolated walkthrough does not load live feeds.','#home .rotationDesk')
        assert p.locator('#home .arena .lane').count()>=2
        s('Choose a sport gateway','The basketball and football gateways lead to the respective simulation experiences. Choose the sport you want to explore.','#home .arena')
        s('Find the other destinations','Explore the other category destinations and the feature guide. This is a navigation walkthrough, not a separate scored game or membership service.','#home .scopeHubs')
    elif ident=='meet-nick-torrey':
        p.locator('#scopeAuthor .fsAuthorIntro').wait_for(timeout=20000)
        s('Open the Meet Nick page','The About destination introduces Nick Torrey, founder and writer of The Full Scope. It links his editorial coverage to the site experiences.','#home .scopeDestinationHero')
        s('Read the creator introduction','Read the published author introduction and the sports interests described directly on the site. This walkthrough makes no outside outreach.','#scopeAuthor .fsAuthorIntro')
        assert p.locator('#scopeAuthor .fsAuthorCard').count()==3
        s('Explore the coverage areas','The creator section describes basketball, football, and movies and television. These cards explain the editorial areas, rather than make new claims.','#scopeAuthor .fsAuthorGrid')
        assert p.locator('#scopeAuthor a[href*="linkedin.com"]').count()>0
        s('Choose a publication link','The page includes publication links and a LinkedIn link. You choose whether to visit them. Nothing is sent, subscribed or connected in this walkthrough.','#scopeAuthor .fsAuthorActions')
    elif ident=='subscribe-to-the-full-scope':
        rail='#home .fsSubRail[data-publication="sports"]';p.locator(rail).first.wait_for(timeout=20000)
        s('Locate the sports publication invitation','The home page offers an invitation to Nick’s sports publication. The subscription itself is handled externally by Substack.','#home .fsSubRail[data-publication="sports"]')
        focus('https://thefullscope.substack.com/subscribe',rail)
        s('Check the actual external link','The Subscribe free link points to the Full Scope publication subscription page on Substack. No external page or registration is opened here.','#home .fsSubRail[data-publication="sports"] .fsSubActions')
        nav('football.html?hub=about#home');p.locator('#scopeAuthor .fsAuthorActions').wait_for()
        focus('https://thefullscope.substack.com/subscribe','#scopeAuthor')
        s('Find the invitation from About','You can find the same external sports subscription link from the Meet Nick page. The original site link is verified, but no subscription is created.','#scopeAuthor .fsAuthorActions')
        nav('football.html?hub=magazines#home');p.locator('#magazines').wait_for()
        s('Explore the magazine before deciding','Browse the magazine editions and published writing first if you prefer. Any decision to subscribe, confirm an email or sign in belongs to you on Substack.','#magazines .shelf')
    elif ident=='the-rotation-magazine':
        p.locator('#magazines').wait_for(timeout=20000)
        s('Open The Rotation destination','The Rotation destination collects Nick’s sports magazine editions and associated articles. The issues are published through the external Substack service.','#home .scopeDestinationHero')
        assert p.locator('#magazines .shelf a').count()>=4
        s('Browse the issue shelf','Browse the dated issue cards on the shelf. The guide does not publish or reproduce the contents of the linked magazine editions.','#magazines .shelf')
        first=p.locator('#magazines .shelf a').first
        assert 'thefullscope.substack.com/p/the-rotation' in first.get_attribute('href')
        first.focus()
        s('Identify the original edition link','Each issue card points to its original published Substack edition. Selecting it is your choice; this walkthrough does not open or subscribe to it.','#magazines .shelf a:first-child')
        panel=p.locator('#home .scopeHubPanel').filter(has_text='Interactive magazine & reader features').first
        assert panel.count()
        s('Find related reader features','The destination also links to reader and interactive magazine experiences. Some depend on staff publication or available content; no active vote is claimed.','#home .scopeHubPanel:has-text("Interactive magazine & reader features")')
    elif ident=='latest-articles':
        p.locator('#home .stories').wait_for(timeout=20000)
        section='#home .block:has(.stories)'
        s('Browse the sports article shelf','On the magazine and article destination, browse Nick’s published article titles. These are links to his original writing, not copies of complete articles.','#home .stories')
        a('https://thefullscope.substack.com/archive',section).focus()
        s('Find the original archive','Open the full archive through its actual Substack link when you choose. The external publication controls the article access. We do not open it here.',section)
        nav('scope-editorial-growth.html');p.locator('#articles article').first.wait_for()
        s('Search the on-site article index','For an on-site alternative before visiting Substack, use the editorial hub to search or filter the curated article index.','#search')
        p.locator('#league').select_option('NBA');assert p.locator('#articles article').count()>0
        first=p.locator('#articles article a[href^="https://thefullscope.substack.com/p/"]').first;assert first.count()
        s('Choose a source article','Filter the on-site list by NBA or NFL and inspect a story card. The source links go to the publication. Popularity is not inferred from the order.','#articles article')
    elif ident=='end-credit-takes':
        p.locator('.fsCinemaArticles').wait_for(timeout=20000)
        s('Open the cinema destination','End Credit Takes is Nick’s movie and television destination. It organizes his published commentary and links to the site’s cinema features.','#home .scopeDestinationHero')
        s('Browse the published article carousel','The article carousel lists dated published story titles. Images are omitted in this walkthrough; the actual story links remain available.','.fsCinemaArticles')
        p.get_by_label('Next End Credit Takes article').click();p.wait_for_timeout(300)
        s('Move through the carousel','Advance to the next published story using the carousel controls, or use the play and pause control to navigate at your pace.','.fsCinemaArticles .fsCinemaTrack')
        assert p.locator('#hubPanel-cinema a').count()>0
        s('Find the cinema game links','The cinema destination also links to original site experiences such as film brackets, ranking and challenges. The external publication remains separate.','#hubPanel-cinema')
    elif ident=='subscribe-to-end-credit-takes':
        rail='#home .fsSubRail[data-publication="cinema"]'
        p.locator(rail).first.wait_for(timeout=20000)
        s('Locate the film publication invitation','End Credit Takes has its own external Substack publication and subscription page, separate from Nick’s sports publication.','#home .fsSubRail[data-publication="cinema"]')
        focus('https://endcredittakes.substack.com/subscribe',rail)
        s('Check the actual subscription target','The cinema subscription link points to the End Credit Takes Substack page. In this walkthrough no subscription, contact or sign-in occurs.','#home .fsSubRail[data-publication="cinema"] .fsSubActions')
        s('Browse dated story titles first','Browse the published movie and television article titles on the on-site carousel before deciding to visit the separate publication.','.fsCinemaArticles .fsCinemaHead')
        nav('football.html?hub=about#home');p.locator('#scopeAuthor .fsAuthorActions').wait_for()
        focus('https://endcredittakes.substack.com/subscribe','#scopeAuthor')
        s('Find the same link from About','The creator page also includes the same external End Credit Takes subscription link. Substack handles any email confirmation or account setup you choose.','#scopeAuthor .fsAuthorActions')
    elif ident=='my-scope-account':
        p.locator('#account-login').wait_for(timeout=20000)
        assert p.evaluate('ScopeAccountConfig.publicSignupEnabled===false')
        assert p.locator('#public-auth-options').is_hidden()
        s('Understand approved account access','My Full Scope account sign-in is available only to separately approved accounts. Public registration and password reset are not available in this build.','#account-login')
        s('Review the local fan setup','The local fan experience is still usable without an account. Onboarding lets you choose teams, players and interests for the device.','#fan-onboarding')
        fill(p,'account-name','Example Fan');click(p,'account-name-save');assert 'Private nickname saved' in p.locator('#account-status').inner_text()
        assert p.locator('#account-name').input_value()=='Example Fan'
        s('Set a private local nickname','This walkthrough saves an invented nickname locally, not an email address. It does not open an account or call cloud preference services.','#account-name')
        s('Keep recovery tools separate','Existing recovery links are separate from the approved account locker. Never enter your private recovery codes in a sign-in form or share them elsewhere.','#account-root section:last-child')
    elif ident=='public-fan-competition':
        p.get_by_text('Account-ranked competitions not active',exact=True).wait_for(timeout=20000)
        assert p.evaluate('ScopeAccountConfig.fanCompetitionEnabled===false')
        s('Check the current activation state','The account-ranked competition experience is staged and currently not accepting entries. No verified public ranks or poll votes are being represented here.','#fan-main')
        s('Choose a separate practice route','The page links to separate browser practice experiences. These routes do not activate the account-ranked competition or transfer local results to it.','#fan-main nav')
        p.get_by_role('link',name='Practice GM Lab',exact=True).click();p.locator('#gm-root').wait_for()
        s('Use the fictional GM practice lab','The local Daily GM Challenge offers fictional model choices for practice. Any local score remains separate from an official account-ranked entry.','#gm-root .gm-card:first-of-type')
        nav('scope-fan-competition.html');p.get_by_role('link',name='Fan Lab (local)',exact=True).click();p.wait_for_timeout(800)
        s('Explore a separate local fan lab','The separate local Fan Lab link offers personal activity rather than account-ranked submission. This walkthrough sends no picks or public competition entries.','main')
    elif ident=='start-here':
        p.locator('#start-main .scope-start-card').first.wait_for()
        p.locator('#start-main .scope-start-grid section:nth-child(1) a').first.focus()
        s('Pick a quick challenge','Start Here is a welcome guide. Choose a sports or cinema trivia path if you want an activity that is easy to begin.','#start-main .scope-start-grid section:nth-child(1)')
        p.locator('#start-main .scope-start-grid section:nth-child(2) a').first.focus()
        s('Choose your front office','Choose the front-office path to discover the NBA or NFL simulator or the fictional Daily GM Lab. The guide itself is not a separate simulation.','#start-main .scope-start-grid section:nth-child(2)')
        p.locator('#start-main .scope-start-grid section:nth-child(3) a').first.focus()
        s('Find game-day sports information','The Game Day path links to sports schedules and statistics. Feed availability is separate from this guide, and no predictions are submitted by visiting it.','#start-main .scope-start-grid section:nth-child(3)')
        p.locator('#start-main .scope-start-grid section:nth-child(4) a').first.focus()
        s('Find cinema and the feature guide','The cinema path links to film matchups, the Film Room and personal achievements. Use the feature guide to explore the other site experiences whenever you like.','#start-main .scope-start-grid section:nth-child(4)')
    elif ident=='video-playbook':
        p.locator('#tutorial-list .t-card').first.wait_for(timeout=20000)
        s('Open the video guide','The Video Playbook lists individual narrated tutorials with English captions. It is a help guide, and nothing plays automatically.','.t-hero')
        fill(p,'tutorial-search','NBA Draft')
        assert p.locator('#tutorial-list .t-card').count()>=1
        s('Search for a specific feature','Search a feature name or category to narrow the tutorial catalog. This example looks for the NBA Draft tutorial.','#tutorial-search')
        p.locator('#tutorial-list .t-card').first.get_by_role('button',name='▶ Watch tutorial').click()
        assert p.locator('#tutorial-player').is_visible()
        assert not p.locator('#tutorial-player video').get_attribute('autoplay')
        s('Inspect the player and instruction steps','Open the chosen tutorial. It includes a video player, captions and a written step list. This example does not start video or audio playback.','#tutorial-steps')
        p.locator('#tutorial-player details summary').click();p.locator('#tutorial-transcript').filter(has_not_text='Loading captions').wait_for(timeout=15000)
        assert p.locator('#try-feature').get_attribute('href').startswith('./')
        s('Read captions and try the feature','Read the English transcript or download the captions. The Try this feature link leads to the corresponding local tool; you choose when to open it.','#tutorial-player details')
    else:raise ValueError(ident)
    assert len(scenes)==4 and len(set(hashlib.sha256(x['image']).hexdigest() for x in scenes))>=3,ident
    return scenes
CATALOG=[
('home-sports-gateways','Home & Sports Gateways','guide','football.html#home','Navigate the homepage, sport gateways, score desk and destinations.'),
('meet-nick-torrey','Meet Nick Torrey','guide','football.html?hub=about#home','Explore the on-site author introduction and publication links.'),
('subscribe-to-the-full-scope','Subscribe to The Full Scope','guide','football.html#home','Locate the verified on-site link to the separate external sports subscription page.'),
('the-rotation-magazine','The Rotation Magazine','guide','football.html?hub=magazines#home','Browse the issue shelf and related reader destinations.'),
('latest-articles','Latest Articles','guide','football.html?hub=magazines#home','Find the external original article archive and the on-site article search.'),
('end-credit-takes','End Credit Takes','guide','football.html?hub=cinema#home','Explore the cinema destination and published article carousel.'),
('subscribe-to-end-credit-takes','Subscribe to End Credit Takes','guide','football.html?hub=cinema#home','Locate the verified external cinema subscription link without opening or subscribing.'),
('my-scope-account','My Full Scope Account','guide','scope-account.html','Review approved-account access and private local nickname options; public signup remains closed.'),
('public-fan-competition','Verified Fan Competition','guide','scope-fan-competition.html','Review the inactive account-ranked feature and separate practice links.'),
('start-here','Start Here','guide','start-here.html','Use the four welcome paths to choose an on-site experience.'),
('video-playbook','Video Playbook','guide','tutorials.html','Find a tutorial, read written steps and captions, and choose its feature link.')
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
    d.text((30,665),'WALKTHROUGH  •  NO LIVE ACTION',font=font(14,True),fill='#b8d1da')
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
    # Re-align decoded audio to the video stream's exact end time after concatenation.
    aligned=d/'aligned.mp4'
    old_info=probe(video)
    video_length=float(next(x for x in old_info['streams'] if x['codec_type']=='video')['duration'])
    run('ffmpeg','-y','-hide_banner','-loglevel','error','-i',str(video),'-map','0:v:0','-map','0:a:0','-c:v','copy','-af',f'asetpts=N/SR/TB,apad,atrim=duration={video_length:.6f}','-c:a','aac','-ar','24000','-ac','1','-b:a','32k','-movflags','+faststart',str(aligned))
    aligned.replace(video)
    info=probe(video);actual=float(info['format']['duration']);streams=info['streams'];v=next(x for x in streams if x['codec_type']=='video');a=next(x for x in streams if x['codec_type']=='audio')
    assert v['codec_name']=='h264' and v['width']==1280 and v['height']==720 and a['codec_name']=='aac',(ident,streams)
    vduration=float(v['duration']);aduration=float(a['duration']);gap=abs(vduration-aduration)
    assert gap<=.08,(ident,vduration,aduration,gap)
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
    row={'id':ident,'title':title,'group':'Guide Walkthroughs','sourceCommit':SOURCE,'sourceRoute':route,'help':teaser,'teaser':teaser,'steps':[x['narr'] for x in scenes],'durationSeconds':round(actual,2),'videoDurationSeconds':round(vduration,6),'audioDurationSeconds':round(aduration,6),'avDurationGapSeconds':round(gap,6),'video':f'tutorials/{ident}.mp4','captions':f'tutorials/{ident}.vtt','poster':f'tutorials/{ident}.jpg','bytes':video.stat().st_size,'meanAudioDb':float(match.group(1)),'representativeFrameMeanDifferences':samples,'narration':'Original Flite slt synthetic spoken tutorial; no music or protected footage.'}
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
manifest={'sourceCommit':SOURCE,'tutorials':rows,'validation':'A/V duration difference at most 0.08 seconds; actual isolated browser UI with concrete synthetic input, exact-source navigation, public on-site link targets, current account gates and local sample nickname, no outbound requests; original Flite slt speech only; H264 AAC 720p decoded, four VTT cues and four representative frames checked each. External requests blocked; no subscriptions, account activation, external destination visits, public submissions or copied media.'}
(OUT/'legacy-guide-tutorial-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
assert len(rows)==11 and len({r['id'] for r in rows})==11
print('Verified all eleven original guide walkthroughs.',flush=True)
