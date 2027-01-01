#!/usr/bin/env python3
"""Render four original Fan Collection Lab tutorials from verified local UI."""
import io,json,pathlib,subprocess,math,hashlib,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from PIL import Image,ImageDraw,ImageFont,ImageStat,ImageChops
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path.cwd();OUT=ROOT/'tutorials';WORK=ROOT/'.collection-tutorial-work';OUT.mkdir(exist_ok=True);WORK.mkdir(exist_ok=True)
SOURCE='60608d5a207254957aba998aa7776d0cfe68019a';FONTS='/usr/share/fonts/truetype/dejavu/'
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
    def f(k,v):fill(p,'cl-'+k,v)
    def sel(k,v):select(p,'cl-'+k,v)
    def piece(n,w,h,x,y):
        for k,v in {'name':n,'w':w,'h':h,'x':x,'y':y}.items():f('piece-'+k,v)
        btn('Place item')
    if ident=='collection-shelf-grid':
        s('Enter your own measurements','Set the shelf width, height and a consistent unit. This is only a two-dimensional rectangle, not an actual shelf safety or capacity check.','#cl-shelf-form')
        piece('Example display A',20,30,0,0)
        s('Place a measured rectangle','Add an item using its measured width, height and left and top positions. The grid shows its planned rectangle at the entered scale.','#cl-grid')
        piece('Example display B',10,10,10,0);assert 'overlaps' in p.locator('#cl-shelf-status').inner_text()
        s('Review overlap warnings','The second example overlaps the first. The planner rejects the overlapping placement instead of changing your existing layout.','#cl-shelf-status')
        piece('Example display B',10,10,20,0);assert '11.7%' in p.locator('#cl-shelf-metrics').inner_text()
        download(p,'cl-shelf-export','Occupied 11.7%')
        s('Arrange and export the plan','Move the example to a valid position. Review the occupied area and download the worksheet. The grid cannot verify depth, support or load.','#cl-grid')
    elif ident=='collection-wishlist-priorities':
        s('Choose your personal criteria','Use a personal item label, then rate meaning, collection fit and display readiness from zero to five. No market prices are involved.','#cl-wish-form')
        for k,v in {'name':'Example keepsake','note':'Personal memory'}.items():f('wish-'+k,v)
        for k,v in {'meaning':5,'focus':4,'space':2}.items():sel('wish-'+k,v)
        s('Set the three personal ratings','This example rates meaning five, fit four, and readiness two. The visible fixed weights are five, three and two respectively.','#cl-wish-form')
        btn('Save wishlist priority');assert '41 / 50' in p.locator('#cl-wish-list').inner_text()
        s('Review the transparent score','The example totals forty-one out of fifty personal alignment points. It represents only your entries, not item value or purchase advice.','#cl-wish-list')
        f('wish-name','Example second');sel('wish-meaning',2);sel('wish-focus',3);sel('wish-space',4);btn('Save wishlist priority')
        download(p,'cl-wish-export','Example keepsake · 41/50')
        s('Rank another item and export','Add another item to compare personal alignment. Edit any criterion and download the worksheet when ready. Nothing is bought or posted.','#cl-wish-list')
    elif ident=='collection-condition-log':
        s('Document your own inspection','Use one item label and the date you personally observed it. Five observation areas help structure your own notes, without calculating a grade.','#cl-inspect-form')
        f('inspect-item','Original example item');f('inspect-date','2027-01-01');p.get_by_label('Surface observation',exact=True).select_option('No issue observed');f('inspect-note','Fictional observation A');btn('Save inspection')
        s('Save the first observation','Choose an observation label for each area and save a dated record. The example uses fictional observations, not an appraisal.','#cl-inspect-list')
        f('inspect-item','Original example item');f('inspect-date','2027-02-01');p.get_by_label('Surface observation',exact=True).select_option('Observation noted');f('inspect-note','Fictional observation B');btn('Save inspection')
        s('Record a later inspection','Create a second entry using precisely the same item label. Keep your actual original observations and avoid guessing a grade or cause.','#cl-inspect-list')
        p.locator('#cl-inspect-a').select_option(label='Original example item · 2027-01-01');p.locator('#cl-inspect-b').select_option(label='Original example item · 2027-02-01');click(p,'cl-inspect-compare');assert '1 of 5 observations differ' in p.locator('#cl-inspect-diff').inner_text()
        download(p,'cl-inspect-export','Surface: Observation noted')
        s('Compare observation labels','Compare both entries to see one of five observation labels differ. The tool does not diagnose damage, assign a grade or assess value.','#cl-inspect-diff')
    elif ident=='collection-provenance-record':
        s('Record your own source summary','Use your own item label, source date, source type and claim topic. Enter a short original claim summary, rather than supplying an authentication.','#cl-source-form')
        for k,v in {'item':'Example item','date':'2027-01-03','topic':'Event date','claim':'Example date A'}.items():f('source-'+k,v)
        btn('Save source record')
        s('Save the first source record','Save the source and its personal review status. This fictional source is unreviewed, which is distinct from verified evidence.','#cl-source-list')
        for k,v in {'item':'Example item','date':'2027-01-04','topic':'Event date','claim':'Example date B'}.items():f('source-'+k,v)
        sel('source-type','Personal recollection');btn('Save source record');assert 'Differing source wording' in p.locator('#cl-source-differences').inner_text()
        s('Review differing source wording','A second fictional summary with the same item and topic uses different wording. It is flagged for review, not a finding of fraud or authenticity.','#cl-source-differences')
        for date,note in [('2027-02-01','Later fictional record'),('2027-01-02','Earlier fictional record')]:
            f('custody-item','Example item');f('custody-date',date);f('custody-note',note);btn('Save custody event')
        assert '2027-01-02' in p.locator('#cl-custody-list article').first.inner_text()
        download(p,'cl-provenance-export','Matching topics with differing wording: 1')
        s('Organize your dated timeline','Record your own custody events and review them in date order. Download a personal worksheet, not a certificate. Nothing is sent to others.','#cl-custody-list')
    else:raise ValueError(ident)
    assert len(scenes)==4 and len(set(hashlib.sha256(x['image']).hexdigest() for x in scenes))>=3
    return scenes
CATALOG=[
('collection-shelf-grid','Interactive Shelf Grid Planner','collection','scope-collection-lab.html#shelf','Arrange measured rectangles, reject overlaps and export a two-dimensional display plan.'),
('collection-wishlist-priorities','Personal Wishlist Prioritizer','collection','scope-collection-lab.html#wishlist','Rank your own wishlist transparently by meaning, collection fit and display readiness.'),
('collection-condition-log','Private Condition Documentation','collection','scope-collection-lab.html#condition','Record structured personal observations and compare two dated sessions, without grades or valuations.'),
('collection-provenance-record','Personal Provenance Evidence Organizer','collection','scope-collection-lab.html#provenance','Record source summaries, compare differing wording and organize your own dated custody events.')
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
    row={'id':ident,'title':title,'group':'Fan Collection Lab','sourceCommit':SOURCE,'sourceRoute':route,'help':teaser,'teaser':teaser,'steps':[x['narr'] for x in scenes],'durationSeconds':round(actual,2),'video':f'tutorials/{ident}.mp4','captions':f'tutorials/{ident}.vtt','poster':f'tutorials/{ident}.jpg','bytes':video.stat().st_size,'meanAudioDb':float(match.group(1)),'representativeFrameMeanDifferences':samples,'narration':'Original Flite slt synthetic spoken tutorial; no music or protected footage.'}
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
manifest={'sourceCommit':SOURCE,'tutorials':rows,'validation':'Actual isolated browser UI with concrete synthetic input, local geometry, personal scoring, observation comparisons and source chronology, no outbound requests; original Flite slt speech only; H264 AAC 720p decoded, four VTT cues and four representative frames checked each. No purchases, valuations, appraisals, authenticity claims, wagers or external messages.'}
(OUT/'collection-lab-tutorial-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
assert len(rows)==4 and len({r['id'] for r in rows})==4
print('Verified four original Fan Collection Lab videos.',flush=True)
