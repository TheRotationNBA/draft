"""Check actual media metadata and caption files; no copyrighted or remote video is loaded."""
import json, pathlib, subprocess, re
root=pathlib.Path(__file__).resolve().parents[1]
catalog=json.loads((root/'tutorials/catalog.json').read_text())
assert catalog['version']==1
ids={'nba-draft','nba-trade','nfl-draft','nfl-trade','fantasy','daily-challenges','dream-cast','my-scope','story-pitch','story-trailer','story-character','story-scene','story-review','daily-take','beat-nick','private-draft-duel','fan-passport','arcade-roster-relay','arcade-memory','arcade-draft-order','arcade-stat-sprint','arcade-film-lockbox','nba-lottery','nba-big-board','historical-redraft','expansion-draft','greatest-team-ever','creator-rundown','creator-match-bingo','creator-taste-map','creator-debate-rehearsal','literacy-nba-clock','literacy-nfl-clock','literacy-nba-box','literacy-nfl-box','literacy-catch','fan-night-scheduler','fan-night-replay','fan-night-ready','fan-night-crew','fan-night-draw','fan-night-timer','journal-sports-outings','journal-film-viewings','journal-moments','journal-year-recap','journal-memorabilia'}
assert {item['id'] for item in catalog['items']}==ids and len(catalog['items'])==len(ids)
def ts(s):
 parts=s.split(':');return (int(parts[0])*3600 if len(parts)==3 else 0)+int(parts[-2])*60+float(parts[-1])
for item in catalog['items']:
 f=root/'tutorials'/f"{item['id']}.mp4";vtt=f.with_suffix('.vtt')
 assert 10000<f.stat().st_size<2500000 and f.with_suffix('.jpg').stat().st_size>1000,(f,item)
 data=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(f)]))
 duration=float(data['format']['duration']);assert 25<=duration<=70 and abs(duration-item['seconds'])<1.1,(f,duration)
 video=next(s for s in data['streams'] if s['codec_type']=='video');audio=next(s for s in data['streams'] if s['codec_type']=='audio')
 assert video['codec_name']=='h264' and video['width']>=960 and video['height']>=540 and audio['codec_name']=='aac',(video,audio)
 captions=vtt.read_text();assert captions.startswith('WEBVTT')
 times=re.findall(r'((?:\d\d:)?\d\d:\d\d\.\d{3})\s+-->\s+((?:\d\d:)?\d\d:\d\d\.\d{3})',captions)
 if not times:raise AssertionError(f'No caption timing in {vtt}')
 assert len(times)>=3 and all(0<=ts(a)<ts(b)<=duration+1 for a,b in times) and all(ts(times[i][0])>=ts(times[i-1][0]) for i in range(1,len(times)))
 assert isinstance(item['steps'],list) and len(item['steps'])>=2
 # Decode audio and video samples to catch malformed media, not just container metadata.
 subprocess.check_call(['ffmpeg','-v','error','-i',str(f),'-f','null','-'])
 print('PASS',item['id'],round(duration,2),f.stat().st_size)
