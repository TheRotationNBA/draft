#!/usr/bin/env python3
"""Render eleven original narrated tutorials from actual, isolated Fan Night/Journal UI."""
import io, json, pathlib, subprocess, tempfile, math, hashlib, threading, functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from PIL import Image, ImageDraw, ImageFont, ImageStat, ImageChops
from playwright.sync_api import sync_playwright

ROOT=pathlib.Path.cwd()
OUT=ROOT/'tutorials'
SITE=pathlib.Path('/tmp/fan-tutorial-site')
WORK=ROOT/'.fan-tutorial-work'
OUT.mkdir(exist_ok=True);WORK.mkdir(exist_ok=True)
NIGHT='c5bd96a6f1b93f19ed4e329e713c23519a911bf6'
JOURNAL='ec29e85b39b613310c58bdc62116b6b9670d2d7a'
FONTS='/usr/share/fonts/truetype/dejavu/'
def font(size,bold=False):return ImageFont.truetype(FONTS+('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf'),size)
def run(*args):
    subprocess.run(list(args),check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
def probe(path):
    return json.loads(subprocess.check_output(['ffprobe','-v','error','-show_format','-show_streams','-of','json',str(path)]))
def wrap(draw,s,f,w):
    lines=[];line=''
    for word in s.split():
        candidate=(line+' '+word).strip()
        if draw.textlength(candidate,font=f)>w and line:lines.append(line);line=word
        else:line=candidate
    if line:lines.append(line)
    return lines
def textblock(d,txt,x,y,f,color,w,spacing=9):
    lines=wrap(d,txt,f,w);height=f.size+spacing
    for line in lines:d.text((x,y),line,font=f,fill=color);y+=height
    return y

server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(SITE)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
def UI(browser,kind):
    context=browser.new_context(viewport={'width':820,'height':660},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True)
    page=context.new_page(); errors=[];external=[]
    page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
    def route(r):
        if r.request.url.startswith(base):r.continue_()
        else:external.append(r.request.url);r.abort()
    page.route('**/*',route)
    page.goto(base+('scope-fan-night.html' if kind=='night' else 'scope-fan-journal.html'),wait_until='networkidle')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    return context,page,errors,external

def fill(p,id,v):p.locator('#'+id).fill(str(v))
def click(p,id):p.locator('#'+id).click()
def select(p,id,v):p.locator('#'+id).select_option(str(v))
def check(p,id,v=True):p.locator('#'+id).set_checked(v)
def button(p,selector,name):p.locator(selector).get_by_role('button',name=name,exact=True).first.click()
def download(p,id,contains=None):
    with p.expect_download() as d:click(p,id)
    if contains:assert contains in pathlib.Path(d.value.path()).read_text()
def capture(p,target):
    el=p.locator(target).first
    assert el.is_visible(),target
    el.evaluate("(e)=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
    p.wait_for_timeout(180)
    return p.screenshot(animations='disabled',caret='hide')

def sport(p,title='Spurs family outing',date='2025-12-20',favorite=True,tag='family'):
    fill(p,'sports-title',title);fill(p,'sports-date',date);select(p,'sports-league','NBA');select(p,'sports-experience','Attended');fill(p,'sports-venue','Example venue');fill(p,'sports-result','My score memory: 110 to 102');fill(p,'sports-note','A synthetic family memory.');fill(p,'sports-tags',tag);check(p,'sports-favorite',favorite);click(p,'sports-submit')
def film(p,title='Example movie night',date='2025-12-21',rating='4',rewatch=False,favorite=True,tag='family'):
    fill(p,'films-title',title);fill(p,'films-date',date);select(p,'films-format','Home');select(p,'films-rating',rating);check(p,'films-rewatch',rewatch);fill(p,'films-note','A synthetic viewing memory.');fill(p,'films-tags',tag);check(p,'films-favorite',favorite);click(p,'films-submit')
def item(p,title='Example physical ticket',quantity='2'):
    fill(p,'collection-title',title);select(p,'collection-category','Ticket or program');select(p,'collection-condition','Good');fill(p,'collection-quantity',quantity);fill(p,'collection-date','2025-12-22');fill(p,'collection-location','Example shelf');fill(p,'collection-note','Synthetic keepsake entry.');fill(p,'collection-tags','game night');click(p,'collection-submit')

# Each scene captures real state after its corresponding action. Narration is original.
def make_scenes(p,ident):
    scenes=[]
    def s(title,narr,target):scenes.append({'title':title,'narr':narr,'image':capture(p,target)})
    if ident=='fan-night-scheduler':
        s('Choose your party','Start with your own watch party title, date, and viewing place. This is a private plan, not an official event schedule.','#plan-title')
        fill(p,'plan-title','Example basketball night');fill(p,'plan-venue','Example venue');fill(p,'plan-date','2027-11-07');fill(p,'plan-time','01:30');select(p,'plan-zone','America/New_York');fill(p,'plan-duration','90');select(p,'plan-fold','later')
        s('Set real time','Enter the start time, time zone, and duration. When clocks repeat, select the earlier or later occurrence.','#plan-fold')
        click(p,'plan-submit') if p.locator('#plan-submit').count() else p.get_by_role('button',name='Create local plan').click()
        assert 'Example basketball night' in p.locator('#plan-preview').inner_text()
        s('Review the plan','Create local plan to review the time and venue. Check the actual event and legal viewing access before sharing.','#plan-result')
        download(p,'plan-calendar','DTSTART:20271107T063000Z')
        s('Export a calendar','Download the calendar file and import it yourself. You can also prepare invitation text. Nothing is sent automatically.','#plan-status')
    elif ident=='fan-night-replay':
        s('Protect your replay','The spoiler free queue is for games you want to watch later. No scores or live headlines are loaded.','#replay h2')
        fill(p,'replay-title','Example NBA replay');select(p,'replay-type','NBA');fill(p,'replay-date','2027-01-10')
        s('Add your label','Enter your own replay label, choose the sport, and optionally add a personal watch date.','#replay-form')
        p.get_by_role('button',name='Add protected replay').click();assert 'Example NBA replay' not in p.locator('#replay-items').inner_text()
        s('Keep titles hidden','Your replay is now protected. The queue hides the title until you explicitly choose to reveal it.','#replay-items')
        button(p,'#replay-items','Reveal title');button(p,'#replay-items','Mark watched');assert 'Watched' in p.locator('#replay-items').inner_text()
        s('Reveal and finish','Reveal a title when ready, move items in the queue, or mark a replay watched. Hide titles again whenever needed.','#replay-items')
    elif ident=='fan-night-ready':
        s('Prepare the setup','Use the readiness checklist before your game or film night. It helps you confirm viewing setup without guessing availability.','#ready h2')
        p.locator('#ready-list input').nth(0).check();p.locator('#ready-list input').nth(1).check()
        s('Verify the essentials','Check the legal viewing provider and start time. Tick each item only after you have actually confirmed it.','#ready-list')
        p.locator('#ready-list input').nth(3).check();assert '3 of 6' in p.locator('#ready-progress').inner_text()
        s('Track your progress','Your progress is stored on this device. In this example, three of the six readiness checks are complete.','#ready-progress')
        s('Use official sources','The NBA and NFL viewing links open official information. These sites may reveal results, and access still depends on your region.','#ready .fn-sources')
    elif ident=='fan-night-crew':
        s('Count the crew','Enter anonymous counts rather than guest names. Here there are eight invited, five confirmed, and two maybes.','#crew-invited')
        fill(p,'crew-invited','8');fill(p,'crew-yes','5');fill(p,'crew-maybe','2');check(p,'crew-include');fill(p,'crew-snacks','2');fill(p,'crew-drinks','2');fill(p,'crew-cost','8')
        s('Choose planning totals','Decide whether to include maybes. Set portions, drinks, and your estimated budget per guest using your own numbers.','#crew-cost')
        p.get_by_role('button',name='Calculate crew plan').click();assert '$56.00' in p.locator('#crew-numbers').inner_text()
        s('Calculate the plan','This example plans for seven people, fourteen snack portions, fourteen drinks, and a fifty six dollar budget.','#crew-numbers')
        download(p,'crew-text','Planning for 7 people')
        s('Prepare RSVP text','Review and download a copy ready RSVP draft. You decide who receives it. No invitations, orders, or messages are sent.','#crew-preview')
    elif ident=='fan-night-draw':
        fill(p,'draw-list','Example film A\nExample film B\nExample film C')
        s('Enter your shortlist','Enter two to forty different movie titles, one per line. Use your own shortlist and verify viewing availability separately.','#draw-list')
        p.get_by_role('button',name='Draw an unwatched title').click();a=p.locator('#draw-result').inner_text()
        s('Draw the first title','Draw a title at random. The chosen film is added to this round’s history so it cannot immediately repeat.','#draw-result')
        p.get_by_role('button',name='Draw an unwatched title').click();b=p.locator('#draw-result').inner_text();assert a.split(' · ')[0]!=b.split(' · ')[0]
        s('Keep the round moving','Draw again to select from the remaining titles. The history shows which films have already been chosen in this round.','#draw-history')
        p.get_by_role('button',name='Draw an unwatched title').click();p.get_by_role('button',name='Draw an unwatched title').click()
        s('Reset only when ready','When the shortlist is exhausted, start a new round with reset history. Your selections remain local to this browser.','#draw-result')
    elif ident=='fan-night-timer':
        s('Choose a break','Use the break timer for halftime, intermission, or a quick snack run. Choose a preset or your own duration.','#timer h2')
        fill(p,'timer-min','1');click(p,'timer-reset')
        s('Set the duration','This example uses one minute. Reset applies the selected duration, so you can begin with the exact break you want.','#timer-display')
        click(p,'timer-start');p.wait_for_timeout(1300);assert p.locator('#timer-display').inner_text()!='01:00'
        s('Run the clock','Start the timer and watch the elapsed countdown. The remaining time follows the clock instead of guessed tick counts.','#timer-display')
        click(p,'timer-pause')
        s('Pause or resume','Pause to hold your remaining time, then start again to resume. The timer stays in this page and sends no alerts.','#timer-status')
    elif ident=='journal-sports-outings':
        s('Start a sports memory','The sports diary records games and outings you actually experienced. Enter your own title and real past date.','#sports-title')
        fill(p,'sports-title','Example family game');fill(p,'sports-date','2025-12-20');select(p,'sports-league','NBA');select(p,'sports-experience','Attended');fill(p,'sports-result','My result note');fill(p,'sports-note','Example memory with family');fill(p,'sports-tags','family, trip');check(p,'sports-favorite')
        s('Add your recollection','Choose the sport and how you experienced it. Add a result note, a personal memory, and optional tags.','#sports-note')
        click(p,'sports-submit');assert 'Example family game' in p.locator('#sports-list').inner_text()
        s('Save your own record','Save the entry to your browser. Your score note is your own recollection, not a verified official result.','#sports-list')
        button(p,'#sports-list','Edit');fill(p,'sports-result','Updated example result');click(p,'sports-submit')
        s('Update when needed','Edit or delete any saved entry. Mark the memories you want in your favorite moments timeline, without publishing anything.','#sports-list')
    elif ident=='journal-film-viewings':
        s('Log a film experience','The film diary records each viewing, rather than simply marking a movie watched. Start with a title and watched date.','#films-title')
        fill(p,'films-title','Example movie night');fill(p,'films-date','2025-12-21');select(p,'films-format','Home');select(p,'films-rating','4');fill(p,'films-note','My first viewing memory');fill(p,'films-tags','family');check(p,'films-favorite')
        s('Record a personal rating','Choose how you watched and add an optional personal rating. These ratings belong to individual viewings, not public rankings.','#films-rating')
        click(p,'films-submit')
        s('Keep the first viewing','Save your first viewing with its own date and notes. The diary stays private and is saved on this device.','#films-list')
        film(p,'Example movie night','2025-12-23','2',True,False)
        assert p.locator('#films-list article').count()==2
        s('Log rewatches separately','A later rewatch can have a different date, rating, and notes. Both viewings remain separate in your chronological diary.','#films-list')
    elif ident=='journal-moments':
        sport(p);film(p);film(p,'Another example film','2025-12-24','3',False,True,'friends')
        s('Combine your favorites','Favorite sports and film entries appear together in one private timeline. This example combines memories saved from both diaries.','#moments-list')
        select(p,'moments-year','2025');select(p,'moments-tag','family')
        assert p.locator('#moments-list article').count()==2
        s('Filter the timeline','Choose a year, tag, or search phrase to narrow the timeline. Here the family tag keeps two matching memories.','#moments-tag')
        download(p,'moments-export','THE FULL SCOPE')
        s('Export the selected view','Download your filtered timeline. Private notes are excluded unless you explicitly include them, and locations are never included.','#moments-status')
        button(p,'#moments-list','Remove favorite')
        s('Keep the original diary','Remove a favorite from this timeline without deleting the original sports or film diary entry. Your memories remain under your control.','#moments-list')
    elif ident=='journal-year-recap':
        sport(p);film(p);film(p,'Example movie night','2025-12-23','2',True,False);item(p)
        s('Choose a recorded year','The personal year recap uses only the diary and collection entries you saved. It does not invent attendance or official scores.','#year-select')
        select(p,'year-select','2025');assert '3.00/5' in p.locator('#year-metrics').inner_text()
        s('Review real counts','This example has one sports entry, two film viewings, and a three out of five average from two rated viewings.','#year-metrics')
        s('Explore your season','Break down your actual logged sports and viewing formats by month. Physical items count only if their acquisition date is recorded.','#year .fj-recap')
        download(p,'year-export','Sports outings/viewings: 1')
        s('Keep your recap','Download your personal year recap as text. The figures reflect your local journal entries, and nothing is published automatically.','#year-status')
    elif ident=='journal-memorabilia':
        s('Organize physical items','Track keepsakes you actually own. This organizer is for physical memorabilia, not virtual cards or market price estimates.','#collection-title')
        fill(p,'collection-title','Example physical ticket');select(p,'collection-category','Ticket or program');select(p,'collection-condition','Good');fill(p,'collection-quantity','2');fill(p,'collection-date','2025-12-22');fill(p,'collection-location','Example shelf');fill(p,'collection-tags','game night')
        s('Enter your item details','Choose the category, quantity, and your own condition assessment. Add an acquisition date and private storage location if useful.','#collection-quantity')
        click(p,'collection-submit');assert '2 physical item(s)' in p.locator('#collection-total').inner_text()
        s('Review the inventory','Save the item and view your actual inventory totals. Search or filter by category, and edit details as your collection changes.','#collection-list')
        download(p,'collection-export','Example physical ticket')
        s('Export a private inventory','Download the filtered inventory as a spreadsheet file. Private location and notes are omitted unless you deliberately include them.','#collection-status')
    else:raise ValueError(ident)
    assert len(scenes)==4
    assert len(set(hashlib.sha256(x['image']).hexdigest() for x in scenes))>=3,ident+' distinct UI images'
    return scenes

CATALOG=[
('fan-night-scheduler','Watch Party Scheduler','night','scope-fan-night.html#plan','Turn your own date, time zone and venue into a real calendar invitation draft.'),
('fan-night-replay','Spoiler-Free Replay Queue','night','scope-fan-night.html#replay','Protect replay labels, reveal only when ready, and mark games watched.'),
('fan-night-ready','Viewing Readiness Checklist','night','scope-fan-night.html#ready','Check your legal viewing access and setup before missing a minute.'),
('fan-night-crew','Crew RSVP & Snack Planner','night','scope-fan-night.html#crew','Turn anonymous RSVP counts into portions, drinks and a copy-ready draft.'),
('fan-night-draw','No-Repeat Movie Night Draw','night','scope-fan-night.html#draw','Let your own shortlist choose the next movie without repeating a title.'),
('fan-night-timer','Break Timer','night','scope-fan-night.html#timer','Run an elapsed-time intermission countdown, pause it, and resume.'),
('journal-sports-outings','Sports Outing Diary','journal','scope-fan-journal.html#sports','Save the games you experienced as private, editable fan memories.'),
('journal-film-viewings','Film Viewing Diary','journal','scope-fan-journal.html#films','Log individual film viewings and rewatches with separate personal ratings.'),
('journal-moments','Favorite Moments Timeline','journal','scope-fan-journal.html#moments','Combine and filter favorite sports and film memories, then export your selection.'),
('journal-year-recap','Personal Year Recap','journal','scope-fan-journal.html#year','See authentic totals calculated from your own saved journal entries.'),
('journal-memorabilia','Physical Memorabilia Organizer','journal','scope-fan-journal.html#collection','Organize real keepsakes and export a private, filtered inventory.')
]

def compose(title,scene,i,dest,family):
    img=Image.new('RGB',(1280,720),'#0a1825');d=ImageDraw.Draw(img)
    accent='#8df1cf' if family=='night' else '#efcb91'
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
    row={'id':ident,'title':title,'group':'Fan Night' if family=='night' else 'Fan Memory Journal','sourceCommit':NIGHT if family=='night' else JOURNAL,'sourceRoute':route,'help':teaser,'teaser':teaser,'steps':[x['narr'] for x in scenes],'durationSeconds':round(actual,2),'video':f'tutorials/{ident}.mp4','captions':f'tutorials/{ident}.vtt','poster':f'tutorials/{ident}.jpg','bytes':video.stat().st_size,'meanAudioDb':float(match.group(1)),'representativeFrameMeanDifferences':samples,'narration':'Original Flite slt synthetic spoken tutorial; no music or protected footage.'}
    print(f'{ident}: {actual:.2f}s, {video.stat().st_size} bytes, 4 frames, audio {match.group(1)} dB',flush=True)
    return row

rows=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for entry in CATALOG:
        ctx,page,errors,external=UI(browser,entry[2])
        try:
            scenes=make_scenes(page,entry[0])
            assert not errors,(entry[0],errors)
            assert not external,(entry[0],external)
            rows.append(render(entry,scenes))
        finally:ctx.close()
    browser.close()
server.shutdown()
manifest={'sourceCommits':{'Fan Night':NIGHT,'Fan Memory Journal':JOURNAL},'tutorials':rows,'validation':'Actual browser local UI captures; completed actions asserted; original Flite slt speech; H264 AAC decoded, 720p, four monotonic VTT cues and four representative decoded frames checked per tutorial; no external requests or messages.'}
(OUT/'fan-tools-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
assert len(rows)==11 and len({r['id'] for r in rows})==11
print('Verified all eleven distinct Fan Night and Fan Journal tutorial videos.',flush=True)
