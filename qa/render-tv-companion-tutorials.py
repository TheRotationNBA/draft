#!/usr/bin/env python3
"""Render four original TV Companion tutorials from verified local UI."""
import io,json,pathlib,subprocess,math,hashlib,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from PIL import Image,ImageDraw,ImageFont,ImageStat,ImageChops
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path.cwd();OUT=ROOT/'tutorials';WORK=ROOT/'.tv-tutorial-work';OUT.mkdir(exist_ok=True);WORK.mkdir(exist_ok=True)
SOURCE='ff5afc3f9edb16061da9f62ed199ff4e648053e8';FONTS='/usr/share/fonts/truetype/dejavu/'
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
    p.route('**/*',guard);p.goto(base+route,wait_until='networkidle')
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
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
    def btn(name,where='body'):p.locator(where).get_by_role('button',name=name,exact=True).first.click()
    if ident=='tv-episode-tracker':
        s('Create your manual series','Enter a series title to build your own private viewing tracker. This example uses an invented title, not a catalog listing.','#tv-show-form')
        fill(p,'tv-show-name','Example Original Series');btn('Add series');fill(p,'tv-season-number',1);fill(p,'tv-season-count',4);btn('Add or update season')
        s('Add a season and episode count','Enter the season number and episode count yourself. The example starts with four episodes, and no official show data is assumed.','#tv-seasons')
        fill(p,'tv-season-number',2);fill(p,'tv-season-count',3);btn('Add or update season')
        p.get_by_role('button',name='S01E01 unwatched, mark watched',exact=True).click();p.get_by_role('button',name='S01E03 unwatched, mark watched',exact=True).click()
        s('Mark watched episodes individually','Select each watched episode. The second episode can stay unwatched even if you have already watched the third.','#tv-seasons')
        assert '2 / 7' in p.locator('#tv-progress').inner_text()
        download(p,'tv-episode-export','S01E03 Watched')
        s('See the next unwatched episode','Review the watched total and next unwatched episode. Download your local episode progress at any time.','#tv-progress')
    elif ident=='tv-spoiler-notes':
        fill(p,'tv-show-name','Example Original Series');btn('Add series');fill(p,'tv-season-number',1);fill(p,'tv-season-count',3);btn('Add or update season')
        s('Choose an episode reference','Select an episode from your own tracker. Each note is tied to that season and episode, and concealed by default.','#tv-note-form')
        select(p,'tv-note-episode','1:2');fill(p,'tv-note-text','Original sample: I liked the fictional mood.');btn('Save note')
        assert 'fictional mood' not in p.locator('#tv-notes').inner_html()
        s('Save an original observation','Write a personal observation and save it. The sample note is now concealed; its text is not displayed in the note list.','#tv-notes')
        p.get_by_role('button',name='Reveal note',exact=True).click();assert 'fictional mood' in p.locator('#tv-notes').inner_text()
        s('Reveal only when ready','Reveal an unwatched episode note only after confirming it may contain spoilers. Hide it again whenever you wish.','#tv-notes')
        p.get_by_role('button',name='Hide note',exact=True).click()
        p.get_by_role('checkbox',name='Only show notes for watched episodes').check()
        download(p,'tv-note-export','Note index')
        s('Filter or export a safe index','Filter to watched episodes if you want. Download the note index without any spoiler text. This is private screen protection, not encrypted storage.','#tv-notes')
    elif ident=='tv-catchup-plan':
        fill(p,'tv-show-name','Example Original Series');btn('Add series');fill(p,'tv-season-count',5);btn('Add or update season')
        p.get_by_role('button',name='S01E01 unwatched, mark watched',exact=True).click()
        s('Start with unwatched episodes','The calculator uses the episodes you entered and marked unwatched. This example has four remaining episodes.','#tv-progress')
        fill(p,'tv-plan-start','2028-02-28');fill(p,'tv-plan-runtime',45);fill(p,'tv-plan-available',90)
        s('Enter your available time','Enter a first date, estimated runtime and minutes you can watch each day. The example allows two forty-five minute episodes per day.','#tv-plan-form')
        btn('Calculate catch-up plan');assert '2028-02-29' in p.locator('#tv-plan-result').inner_text()
        s('Review the calculated dates','The four episodes fit into two days, including the leap day shown here. Episodes are kept whole and no appointment is created.','#tv-plan-result')
        download(p,'tv-plan-export','2028-02-29')
        fill(p,'tv-plan-available',44);btn('Calculate catch-up plan');assert 'full episode' in p.locator('#tv-plan-status').inner_text()
        s('Adjust estimates as needed','If the daily time cannot fit one episode, the calculator asks for a different limit. Export a valid worksheet before changing your estimates.','#tv-plan-form')
    elif ident=='tv-character-map':
        fill(p,'tv-show-name','Example Original Series');btn('Add series')
        s('Start with original characters','Use your own original fictional labels and descriptions. The relationship board supplies no copyrighted show plot, dialogue or pictures.','#tv-char-form')
        for name,note in [('Example Astrid','Imaginary explorer'),('Example Rowan','Imaginary teammate')]:
            fill(p,'tv-char-name',name);fill(p,'tv-char-note',note);btn('Add character')
        s('Record two character labels','Create characters with short original descriptions. This local board has two invented characters ready to connect.','#tv-characters')
        p.locator('#tv-edge-a').select_option(label='Example Astrid');p.locator('#tv-edge-b').select_option(label='Example Rowan');fill(p,'tv-edge-label','Fictional teammates');btn('Save relationship')
        btn('Show connections','#tv-characters');assert 'Fictional teammates' in p.locator('#tv-characters').inner_text()
        s('Add and inspect a connection','Choose two characters and add a relationship label. Open their connections to inspect the linked character and your own description.','#tv-characters')
        btn('Edit relationship','#tv-characters');fill(p,'tv-edge-label','Original alliance');btn('Save relationship');assert 'Original alliance' in p.locator('#tv-characters').inner_text()
        download(p,'tv-map-export','Original alliance')
        s('Edit and export your board','Revise a relationship as your own story notes evolve. Download the original character worksheet. Nothing is sent to other viewers.','#tv-characters')
    else:raise ValueError(ident)
    assert len(scenes)==4 and len(set(hashlib.sha256(x['image']).hexdigest() for x in scenes))>=3
    return scenes
CATALOG=[
('tv-episode-tracker','Multi-Season Episode Tracker','tv','scope-tv-companion.html#episodes','Track your own series seasons, watched episodes and next unwatched episode.'),
('tv-spoiler-notes','Spoiler-Safe Episode Notes','tv','scope-tv-companion.html#spoilers','Keep personal episode notes concealed and reveal them only when you are ready.'),
('tv-catchup-plan','Catch-Up Schedule Calculator','tv','scope-tv-companion.html#catchup','Use your own episode estimates and viewing time to calculate whole-episode daily plans.'),
('tv-character-map','Original Character Relationship Board','tv','scope-tv-companion.html#relationships','Create editable character connections from your own original labels and notes.')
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
    row={'id':ident,'title':title,'group':'TV Series Companion','sourceCommit':SOURCE,'sourceRoute':route,'help':teaser,'teaser':teaser,'steps':[x['narr'] for x in scenes],'durationSeconds':round(actual,2),'video':f'tutorials/{ident}.mp4','captions':f'tutorials/{ident}.vtt','poster':f'tutorials/{ident}.jpg','bytes':video.stat().st_size,'meanAudioDb':float(match.group(1)),'representativeFrameMeanDifferences':samples,'narration':'Original Flite slt synthetic spoken tutorial; no music or protected footage.'}
    print(f'{ident}: {actual:.2f}s, {video.stat().st_size} bytes, 4 frames, audio {match.group(1)} dB',flush=True)
    return row

rows=[];captured=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for entry in CATALOG:
        ctx,page,errors,external=UI(browser,entry[3])
        try:
            scenes=make_scenes(page,entry[0]);assert not errors,(entry[0],errors);assert not external,(entry[0],external);captured.append((entry,scenes));print('Captured actual '+entry[0],flush=True)
        finally:ctx.close()
    browser.close()
server.shutdown()
for entry,scenes in captured:rows.append(render(entry,scenes))
manifest={'sourceCommit':SOURCE,'tutorials':rows,'validation':'Actual isolated browser UI with concrete synthetic input, manual episode records, original notes and local outcomes, no outbound requests; original Flite slt speech only; H264 AAC 720p decoded, four VTT cues and four representative frames checked each. No copied show plots/dialogue or external requests.'}
(OUT/'tv-companion-tutorial-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
assert len(rows)==4 and len({r['id'] for r in rows})==4
print('Verified four original TV Companion videos.',flush=True)
