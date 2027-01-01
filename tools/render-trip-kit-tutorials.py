#!/usr/bin/env python3
"""Render five original Trip Kit tutorials from verified local UI."""
import io,json,pathlib,subprocess,math,hashlib,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from PIL import Image,ImageDraw,ImageFont,ImageStat,ImageChops
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path.cwd();OUT=ROOT/'tutorials';WORK=ROOT/'.trip-tutorial-work';OUT.mkdir(exist_ok=True);WORK.mkdir(exist_ok=True)
SOURCE='3be3d70f0bd92f663fa37abc44e7e75cbcd40d50';FONTS='/usr/share/fonts/truetype/dejavu/'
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
    if ident=='trip-outing-comparison':
        s('Enter your own estimates','Start with the outing name and number of attendees. All costs are your own estimates, never current ticket quotes or recommendations.','#outing-name')
        for k,v in {'name':'Example option A','people':3,'ticket':20,'fees':5,'travel':'10.01','food':10,'other':0}.items():fill(p,'outing-'+k,v)
        s('Separate group and per-person costs','Enter ticket, fees and food per person, with travel and other costs for the whole group. Review every input before calculating.','#outing-fees')
        click(p,'outing-submit');assert '$115.01' in p.locator('#outing-list').inner_text()
        s('Review the exact total','This hypothetical three-person example totals one hundred fifteen dollars and one cent. The tool distributes leftover cents exactly.','#outing-list')
        for k,v in {'name':'Example option B','people':2,'ticket':30,'fees':5,'travel':10,'food':8,'other':0}.items():fill(p,'outing-'+k,v)
        click(p,'outing-submit');assert p.locator('#outing-list article').count()==2
        download(p,'outing-export','Example option B')
        s('Compare and export','Add another option, compare each group total and per-person share, then download the worksheet. No tickets or services are purchased.','#outing-list')
    elif ident=='trip-expense-sharing':
        s('Set anonymous participants','Enter nicknames rather than contact details. This tool divides already paid expenses using your own relative share weights.','#split-rows')
        click(p,'split-add')
        for i,(nick,paid) in enumerate([('Fan A','1.00'),('Fan B','0'),('Fan C','0')],1):
            p.get_by_label(f'Participant {i} Nickname').fill(nick);p.get_by_label(f'Participant {i} Share weight').fill('1');p.get_by_label(f'Participant {i} Already paid ($)').fill(paid)
        s('Enter paid amounts and weights','Here, Fan A paid one dollar and three participants have equal share weights. The example uses exact cents.','#split-rows article:last-child')
        click(p,'split-run');assert 'Fan B owes Fan A $0.33' in p.locator('#split-output').inner_text()
        s('Review balanced cent shares','The allocated shares are thirty four, thirty three, and thirty three cents. Every cent is assigned with no rounding loss.','#split-output')
        download(p,'split-export','Fan C owes Fan A $0.33')
        s('Download the worksheet','The settlement worksheet shows the arithmetic each participant can review. Download it yourself; no transfer or payment request is made.','#split-result')
    elif ident=='trip-season-budget':
        fill(p,'season-budget',500);p.get_by_role('button',name='Save budget',exact=True).click()
        s('Save your own budget','Enter your own season budget as a personal tracking limit. This example is five hundred dollars, not a financial recommendation.','#season-metrics')
        for k,v in {'name':'Example planned game','date':'2027-01-10','amount':'120.50','status':'planned'}.items():
            select(p,'season-'+k,v) if k=='status' else fill(p,'season-'+k,v)
        click(p,'season-submit')
        s('Log a commitment','Add a named outing commitment, date if you have one, amount and planned or paid status. Your entries stay on this device.','#season-list')
        for k,v in {'name':'Example paid game','date':'2027-01-11','amount':'100','status':'paid'}.items():
            select(p,'season-'+k,v) if k=='status' else fill(p,'season-'+k,v)
        click(p,'season-submit');assert '$279.50' in p.locator('#season-metrics').inner_text()
        s('Review the remaining total','The example has one hundred dollars paid and one hundred twenty dollars fifty cents planned, leaving two hundred seventy nine dollars and fifty cents.','#season-metrics')
        button(p,'#season-list','Mark paid');download(p,'season-export','Paid $220.50')
        s('Update or export the ledger','Mark a commitment paid when it actually changes, edit or delete it, and export the whole ledger. This is arithmetic only.','#season-list')
    elif ident=='trip-access-checklist':
        s('Choose practical needs','Select practical access topics that matter to your visit. This worksheet creates questions to verify, not venue-specific advice or guarantees.','#access-needs')
        labelcheck(p,'Step-free route');labelcheck(p,'Arrival / entry');fill(p,'access-note','Example: confirm entry route and door time directly.')
        s('Choose access prompts','This example selects step-free access and arrival. Add an optional private planning note without entering diagnoses or contact details.','#access-note')
        click(p,'access-build');assert '2 selected planning prompts' in p.locator('#access-status').inner_text()
        s('Build your checklist','Build the checklist to see concrete questions about entrances, route, and venue door procedures. Verify information directly with official venue resources.','#access-tasks')
        labelcheck(p,'Mark reviewed: Step-free route');download(p,'access-export','[Reviewed] Step-free route')
        s('Mark reviewed and export','Mark an item reviewed only after you have checked it yourself. Download the worksheet to keep your remaining questions handy.','#access-tasks')
    elif ident=='trip-transport-worksheet':
        s('Enter trip legs','Add your own transport leg labels, mode, departure time and estimated duration. This worksheet does not provide live directions or bookings.','#route-name')
        for k,v in {'name':'Example station leg','mode':'Public transit','date':'2027-01-10','time':'23:30','duration':30,'buffer':15}.items():
            select(p,'route-'+k,v) if k=='mode' else fill(p,'route-'+k,v)
        click(p,'route-submit')
        s('Allow a buffer','This first hypothetical leg starts at eleven thirty at night and includes thirty travel minutes plus a fifteen minute buffer, after midnight.','#route-list')
        for k,v in {'name':'Example next leg','mode':'Walk','date':'2027-01-11','time':'00:05','duration':20,'buffer':0}.items():
            select(p,'route-'+k,v) if k=='mode' else fill(p,'route-'+k,v)
        click(p,'route-submit');assert 'OVERLAP 10 min' in p.locator('#route-list').inner_text()
        s('Spot a time overlap','The next departure overlaps the previous estimate by ten minutes. Review and edit the times using your own confirmed information.','#route-list')
        fill(p,'pack-name','Charged phone');p.get_by_role('button',name='Add pack item').click();labelcheck(p,'Packed: Charged phone');download(p,'route-export','[Packed] Charged phone')
        s('Pack and download','Add and mark items on your private pack list, then download the transport worksheet. Times are user estimates in one local zone.','#pack-list')
    else:raise ValueError(ident)
    assert len(scenes)==4
    assert len(set(hashlib.sha256(x['image']).hexdigest() for x in scenes))>=3
    return scenes
CATALOG=[
('trip-outing-comparison','Game Outing Cost Comparison','trip','scope-game-day-trip.html#outing','Compare your own ticket and outing estimates with exact group and per-person totals.'),
('trip-expense-sharing','Group Expense Shares & Settlement','trip','scope-game-day-trip.html#split','Divide paid group expenses using configurable weights, exact cents and a private worksheet.'),
('trip-season-budget','Season Outing Budget & Commitments','trip','scope-game-day-trip.html#season','Track your own paid and planned outing commitments against a personal budget.'),
('trip-access-checklist','Venue Access & Arrival Checklist','trip','scope-game-day-trip.html#access','Build personal access questions, mark reviewed topics, and download a private checklist.'),
('trip-transport-worksheet','Multi-Leg Transport & Pack Worksheet','trip','scope-game-day-trip.html#route','Plan user-entered transport legs, check timing overlaps and organize a pack list.')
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
    row={'id':ident,'title':title,'group':'Game-Day Trip Kit','sourceCommit':SOURCE,'sourceRoute':route,'help':teaser,'teaser':teaser,'steps':[x['narr'] for x in scenes],'durationSeconds':round(actual,2),'video':f'tutorials/{ident}.mp4','captions':f'tutorials/{ident}.vtt','poster':f'tutorials/{ident}.jpg','bytes':video.stat().st_size,'meanAudioDb':float(match.group(1)),'representativeFrameMeanDifferences':samples,'narration':'Original Flite slt synthetic spoken tutorial; no music or protected footage.'}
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
manifest={'sourceCommit':SOURCE,'tutorials':rows,'validation':'Actual isolated browser UI with concrete synthetic input, exact arithmetic/local outcomes, no outbound requests; original Flite slt speech only; H264 AAC 720p decoded, four VTT cues and four representative frames checked each. No purchases, transfers, directions, bookings, wagers or external messages.'}
(OUT/'trip-kit-tutorial-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
assert len(rows)==5 and len({r['id'] for r in rows})==5
print('Verified all five original Game-Day Trip Kit videos.',flush=True)
