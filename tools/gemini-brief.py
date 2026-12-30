"""Prepare one public-stat Gemini briefing, with bounded input and no public API key.
Manual run only; the artifact is reviewed before it is published by a maintainer.
No player/manager identifiers, private data, or requests from visitors are included.
"""
import argparse, json, os, re, sys, urllib.request, urllib.error
from datetime import datetime, timezone
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
def facts(snapshot):
    out={}
    for league in ('NBA','NFL'):
        data=snapshot['leagues'][league]; teams=data.get('teams',[])
        top=sorted((t for t in teams if isinstance(t.get('leagueRank'),int)),key=lambda t:t['leagueRank'])[:5]
        result={}
        for n,t in enumerate(top,1):
            result['T'+str(n)]=f"{t['name']}: record {t['record']}, league rank {t['leagueRank']}."
        for key,name in [('points','points per game'),('allowed','points allowed per game'),('diff','point margin per game'),('passing','net passing yards/game'),('rushing','rushing yards/game'),('sacks','defensive sacks')]:
            ranked=sorted((t for t in teams if isinstance(t.get('metrics',{}).get(key,{}).get('rank'),int)),key=lambda t:t['metrics'][key]['rank'])
            if ranked:
                t=ranked[0];m=t['metrics'][key];result['M_'+key]=f"{t['name']}: {m['value']:.2f} {name}, rank {m['rank']}."
        if len(result)<5:raise ValueError('Insufficient verified team facts')
        out[league]=result
    return out
def validate(raw, source_facts):
    if not isinstance(raw,dict):raise ValueError('Invalid response')
    leagues={}
    for league in ('NBA','NFL'):
        v=raw.get(league)
        if not isinstance(v,list) or not 1<=len(v)<=4:raise ValueError('Missing league insights')
        insights=[]
        for row in v:
            if not isinstance(row,dict):raise ValueError('Invalid insight')
            comment=row.get('commentary');refs=row.get('fact_ids')
            if not isinstance(comment,str) or not 15<=len(comment)<=650 or not isinstance(refs,list) or not 1<=len(refs)<=3 or any(not isinstance(x,str) or x not in source_facts[league] for x in refs):raise ValueError('Invalid source references')
            # Refuse links/markup, numbers beyond source facts, or instructions to the reader.
            if re.search(r'https?://|<[^>]*>|[0-9]|\b(?:click|buy|bet|gamble|password|api key)\b',comment,re.I):raise ValueError('Unsafe commentary')
            insights.append({'commentary':comment.strip(),'facts':[source_facts[league][x] for x in dict.fromkeys(refs)]})
        leagues[league]={'insights':insights}
    return leagues
def main():
    p=argparse.ArgumentParser();p.add_argument('--output',default=str(ROOT/'generated-ai-brief.json'));p.add_argument('--fixture');a=p.parse_args()
    snap=json.loads((ROOT/'sports-season-snapshot.json').read_text());f=facts(snap)
    if a.fixture:
        raw=json.loads(Path(a.fixture).read_text())
    else:
        key=os.environ.get('GEMINI_API_KEY','').strip();model=os.environ.get('GEMINI_MODEL','gemini-3.1-flash-lite').strip()
        if not key or not re.fullmatch(r'gemini-[a-z0-9.-]{1,60}',model):raise SystemExit('Gemini is not configured; no request made.')
        values=json.dumps(f,ensure_ascii=False);prompt=('Write compact basketball and football analytical commentary for a sports site. Use ONLY the supplied dated public regular-season statistics; no additional factual claims or numbers, no predictions, betting, links, instructions, rumor or attribution to Nick. Provide 2 short insights per league, each with fact_ids drawn from that league and commentary describing why those metrics matter. Return ONLY JSON of shape {"NBA":[{"fact_ids":["T1"],"commentary":"..."}],"NFL":[{"fact_ids":["T1"],"commentary":"..."}]}. Dated public facts: '+values)
        payload={'contents':[{'parts':[{'text':prompt}]}],'generationConfig':{'temperature':0.3,'maxOutputTokens':1200,'responseMimeType':'application/json'}}
        req=urllib.request.Request('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',json.dumps(payload).encode(),{'x-goog-api-key':key,'Content-Type':'application/json'},method='POST')
        try:
            with urllib.request.urlopen(req,timeout=35) as r:res=json.load(r)
        except urllib.error.HTTPError as e:raise SystemExit('Gemini response unavailable (HTTP '+str(e.code)+'). No automatic retry.')
        except OSError:raise SystemExit('Gemini response unavailable. No automatic retry.')
        raw=json.loads(''.join(x.get('text','') for x in res['candidates'][0]['content']['parts']))
    result={'status':'review_required','provider':'Gemini','sourceAsOf':snap['asOf'],'generatedAt':datetime.now(timezone.utc).isoformat(),'leagues':validate(raw,f)}
    Path(a.output).write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print('Validated briefing artifact. Review and publish separately; no public API key or account data included.')
if __name__=='__main__':main()
