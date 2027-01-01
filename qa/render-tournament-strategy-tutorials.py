#!/usr/bin/env python3
"""Render ten original Tournament Strategy Studio tutorials from verified local UI."""
import io,json,pathlib,subprocess,math,hashlib,threading,functools
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from PIL import Image,ImageDraw,ImageFont,ImageStat,ImageChops
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path.cwd();OUT=ROOT/'tutorials';WORK=ROOT/'.tournament-tutorial-work';OUT.mkdir(exist_ok=True);WORK.mkdir(exist_ok=True)
SOURCE='a3d36298093b0ca7f6fa2ce1cca95d03d0cf6b39';FONTS='/usr/share/fonts/truetype/dejavu/'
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
    def b(name,where='body'):p.locator(where).get_by_role('button',name=name,exact=True).first.click()
    def field(k,v):fill(p,'ts-field-'+k,v)
    def go():click(p,'ts-run')
    def result():return p.locator('#ts-result').inner_text()
    click(p,'ts-sample')
    if ident=='tournament-swiss-pairing':
        s('Enter your own participant points','Enter fictional participant aliases, current points, and prior idle rounds. List any opponents who have already played each other.','#ts-fields')
        s('Review the excluded matchups','The fictional sample excludes a repeat between Example A and Example B. The exact small-group search tries complete opponent pairings.','#ts-field-past')
        go();assert 'Bye: Example E' in result()
        s('Inspect the no-rematch pairing','Calculate the next Swiss-style round. The tool displays a no-rematch set with the total points gap and the selected bye.','#ts-result')
        download(p,'ts-download','Bye: Example E')
        field(' teams'.strip(),'Example A | 4 | 0\nExample B | 4 | 0\nExample C | 3 | 0\nExample D | 2 | 0')
        field('past','Example A | Example B\nExample A | Example C\nExample A | Example D');go();assert 'No complete' in p.locator('#ts-status').inner_text()
        s('Review an impossible constraint','If all match options for one participant are excluded, the tool reports no complete legal pairing rather than silently adding a rematch.','#ts-status')
    elif ident=='tournament-two-loss':
        s('Choose a fictional participant list','Start a friendly two-loss elimination progression with original aliases. It is a simplified round model, not an official double-elimination bracket.','#ts-fields')
        go();assert 'Round 1' in result()
        s('Review the initial loss bands','Each participant starts with zero losses. The next pairs are prepared within loss bands; manually choose the winner of each match.','#ts-result')
        b('Record round outcomes');assert 'Round 2' in result()
        s('Record the first outcomes','After the first recorded round, check the updated loss records and the next groups. A single recorded loss does not eliminate a participant.','#ts-result')
        b('Record round outcomes');assert 'Eliminated' in result();download(p,'ts-download','Recorded outcomes')
        s('Inspect the elimination decision','After a second recorded loss, that participant is eliminated. Download your worksheet or undo the last round if you entered a result incorrectly.','#ts-result')
    elif ident=='tournament-group-advancement':
        s('Enter group membership','Enter the groups and fictional participants. This sample includes two groups of three, with one qualifying place per group.','#ts-field-entries')
        s('Enter your own group scores','Enter same-group match scores only once. The rule gives three points for a win, one for a draw, and none for a loss.','#ts-field-matches')
        go();assert 'Tie at cut – unresolved' in result()
        s('Review the unresolved cutoff','The first sample group has an exact tie at the cutoff after points, score differential and points for. The tool leaves the tie unresolved.','#ts-result table')
        download(p,'ts-download','Tie at cut');assert 'Advance' in result()
        s('Compare the other group','The other sample group has a clear advancing participant. Download the entered standings. Incomplete groups remain provisional, not official results.','#ts-result .ts-table:last-of-type' if False else '#ts-result table[aria-label="Pool 2 · Complete entered round robin"]')
    elif ident=='tournament-challenge-ladder':
        s('Set the initial rank order','Enter the initial fictional club ladder and a maximum upward challenge gap. A challenger must be below the defender and within that gap.','#ts-fields')
        go()
        s('Inspect the current ladder','Start the ladder and review the current rank order. The manual challenge controls list only the higher-ranked options in range.','#ts-result')
        p.get_by_label('Lower-ranked challenger',exact=True).select_option('Example C');p.get_by_label('Higher-ranked defender',exact=True).select_option('Example A');p.get_by_label('Challenge winner',exact=True).select_option('Example C')
        s('Record an example upset','Choose the challenger and defender. In this fictional example, the lower-ranked Example C beats Example A and moves into that position.','#ts-result .ts-round')
        b('Record challenge outcome');assert 'Example C' in p.get_by_role('table',name='Current ladder').locator('tbody tr').first.inner_text();download(p,'ts-download','Recorded challenges')
        s('See the shifted ranking','The ladder shifts the intervening positions and records the outcome. Download the local record or undo the last challenge.','#ts-result')
    elif ident=='tournament-doubles-rotation':
        s('Enter the individuals','Enter four, eight or twelve fictional individual aliases. The round count cannot exceed the number of individuals minus one.','#ts-field-names')
        field('rounds',2);go();assert '4 distinct partner pairings' in result()
        s('Review the first two rounds','Calculate two doubles rounds. Each individual has a different partner across both rounds; the opponent pair can repeat.','#ts-result')
        field('rounds',3);go();assert '6 distinct partner pairings' in result()
        s('Expand to three partner rounds','This four-person sample can run three rounds, producing all six distinct partner pairings without any repeats.','#ts-result table[aria-label="Round 3"]')
        download(p,'ts-download','Round 3')
        field('rounds',4);go();assert 'Rounds' in p.locator('#ts-status').inner_text()
        s('Respect the unique partner limit','A fourth round with four people would repeat a partner, so the tool refuses it. Use a valid round count and export the plan.','#ts-status')
    elif ident=='tournament-points-series':
        s('Set your event weights','Enter each fictional event and its weight. This example weights the first event twice as much as the second.','#ts-field-events')
        s('Enter event places and points','Enter one place per participant per event, then the place-point scale. The score for each event is its place points times its weight.','#ts-fields')
        go();assert '26' in p.get_by_role('table',name='Aggregate standings').locator('tbody tr').first.inner_text()
        s('Review the calculated totals','The sample leader has twenty-six weighted points, ahead of the other participant. Equal totals would share rank, without a monetary reward.','#ts-result table[aria-label="Aggregate standings"]')
        download(p,'ts-download','Example A | 26')
        field('scale','10,8,3');go();assert '28' in result()
        s('Test a different scoring scale','Adjust the place-point scale to compare a different transparent scoring rule. Export any valid local worksheet for your own review.','#ts-result table[aria-label="Event calculation detail"]')
    elif ident=='tournament-court-slotting':
        s('Enter available court slots','Enter each court and its available numbered slots. Every fictional match takes one equal-length slot, not a real venue booking.','#ts-field-courts')
        s('Enter match constraints','Enter both participant aliases and allowed courts for each match. Choose the number of completely idle slots needed between a shared participant’s matches.','#ts-fields')
        go();assert 'Earliest feasible finish slot 3' in result()
        s('Inspect the earliest feasible plan','The exact small-group search finds a sample schedule finishing in slot three, respecting court availability and the selected idle-slot rule.','#ts-result')
        download(p,'ts-download','Feasible schedule')
        field('rest',2);go();assert 'No feasible' in p.locator('#ts-status').inner_text()
        s('Test a tighter rest rule','Increasing the required idle time makes these sample constraints impossible. The tool reports no feasible schedule instead of overlapping a participant.','#ts-status')
    elif ident=='tournament-tiered-draw':
        s('Supply equally sized tiers','Enter fictional participant aliases with the same number of people in each tier. The sample has two participants in each of three tiers.','#ts-field-entries')
        s('Enter a reproducible seed','Enter a seed label. Identical ordered inputs and the same seed reproduce the same group allocation. This is not a contest or prize draw.','#ts-field-seed')
        go();assert 'One member per tier per group' in result();original=result()
        s('Check the balanced groups','Calculate the tier-balanced allocation, with exactly one participant from every tier in each group. The result is stored locally.','#ts-result')
        download(p,'ts-download','Group 1')
        go();assert result()==original;field('seed','Friendly sample 2');go();assert 'Friendly sample 2' in result()
        s('Try another explicit seed','Reuse the seed to reproduce the result, or try a different seed label. Review the resulting groups and download your private worksheet.','#ts-result')
    elif ident=='tournament-bye-balance':
        s('Enter previous idle counts','Enter the fictional participants and their earlier idle-round counts. This example begins with six participants who have none.','#ts-field-entries')
        s('Choose rounds and idle places','Enter the number of planned rounds and idle places per round. The example assigns two idle places across three rounds.','#ts-fields')
        go();assert 'Fairness totals' in result()
        s('Review round-by-round allocations','The tool avoids consecutive idle rounds when enough participants are available, then prioritizes the fewest accumulated idle rounds.','#ts-result table[aria-label="Idle allocation"]')
        download(p,'ts-download','Fairness totals')
        assert p.get_by_role('table',name='Fairness totals').locator('tbody tr').count()==6
        s('Review fairness totals','Inspect the prior, planned and total idle counts. The example gives each of the six participants one planned idle round.','#ts-result table[aria-label="Fairness totals"]')
    elif ident=='tournament-qualification':
        s('Enter current points','Enter your fictional participants and their current points. No current standings or game forecasts are fetched.','#ts-field-entries')
        s('List the remaining matches','Enter each remaining match and the number of qualifying places. This model gives one point to each winner, with no draws or tie-breaks.','#ts-field-matches')
        go();assert '4 hypothetical completion scenarios' in result() and 'Eliminated' in result()
        s('Review combinatorial outcomes','The two matches create four hypothetical completion scenarios. The table identifies assured, possible and eliminated classifications, not probabilities.','#ts-result')
        download(p,'ts-download','Contingent / tie dependent')
        field('entries','Example A | 2\nExample B | 2');field('matches','');field('slots',1);go();assert '0 / 1' in result() and '1 / 1' in result()
        s('Leave the exact tie unresolved','In this equal-points sample with one qualifying place and no matches left, neither participant is assured. The unresolved tie is not guessed.','#ts-result')
    else:raise ValueError(ident)
    assert len(scenes)==4 and len(set(hashlib.sha256(x['image']).hexdigest() for x in scenes))>=3,ident
    return scenes
CATALOG=[
('tournament-swiss-pairing','Swiss Round Opponent Pairing','tournament','scope-tournament-strategy.html?tool=swiss','Find a no-rematch next-round pairing using entered points and prior opponents.'),
('tournament-two-loss','Two-Loss Elimination Progression','tournament','scope-tournament-strategy.html?tool=two','Manually record rounds in a two-loss elimination progression and undo entries.'),
('tournament-group-advancement','Group Stage Advancement & Tie Rules','tournament','scope-tournament-strategy.html?tool=group','Calculate entered group scores and resolve only mathematical cutline standings.'),
('tournament-challenge-ladder','Club Challenge Ladder Standings','tournament','scope-tournament-strategy.html?tool=ladder','Record upward challenges and see the resulting positional shifts.'),
('tournament-doubles-rotation','Doubles Partner Rotation','tournament','scope-tournament-strategy.html?tool=doubles','Generate individual partner rotations with no repeated partner pairs.'),
('tournament-points-series','Multi-Event Points Series','tournament','scope-tournament-strategy.html?tool=series','Aggregate entered event placements with transparent scoring weights.'),
('tournament-court-slotting','Constraint-Based Match Slotting','tournament','scope-tournament-strategy.html?tool=court','Find an earliest feasible small schedule with entered court and participant constraints.'),
('tournament-tiered-draw','Tier-Balanced Participant Draw','tournament','scope-tournament-strategy.html?tool=tier','Allocate one participant from each equally sized tier per reproducible group.'),
('tournament-bye-balance','Multi-Round Bye Balance','tournament','scope-tournament-strategy.html?tool=bye','Distribute upcoming idle rounds and inspect fairness totals.'),
('tournament-qualification','Championship Qualification Scenarios','tournament','scope-tournament-strategy.html?tool=qualify','Enumerate hypothetical completion outcomes, with unresolved ties rather than predictions.')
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
    row={'id':ident,'title':title,'group':'Tournament Strategy Studio','sourceCommit':SOURCE,'sourceRoute':route,'help':teaser,'teaser':teaser,'steps':[x['narr'] for x in scenes],'durationSeconds':round(actual,2),'videoDurationSeconds':round(vduration,6),'audioDurationSeconds':round(aduration,6),'avDurationGapSeconds':round(gap,6),'video':f'tutorials/{ident}.mp4','captions':f'tutorials/{ident}.vtt','poster':f'tutorials/{ident}.jpg','bytes':video.stat().st_size,'meanAudioDb':float(match.group(1)),'representativeFrameMeanDifferences':samples,'narration':'Original Flite slt synthetic spoken tutorial; no music or protected footage.'}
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
manifest={'sourceCommit':SOURCE,'tutorials':rows,'validation':'A/V duration difference at most 0.08 seconds; actual isolated browser UI with concrete synthetic input, original fictional entries and transparent local outcomes, no outbound requests; original Flite slt speech only; H264 AAC 720p decoded, four VTT cues and four representative frames checked each. No official results, wagering, payments, prizes, bookings or external contacts.'}
(OUT/'tournament-strategy-tutorial-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
assert len(rows)==10 and len({r['id'] for r in rows})==10
print('Verified all ten original tournament strategy videos.',flush=True)
