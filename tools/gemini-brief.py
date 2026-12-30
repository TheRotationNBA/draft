"""Validate offline editorial briefing fixtures. Live model calls run only in the separate private adult editorial workspace."""
import argparse, json, re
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
    p=argparse.ArgumentParser();p.add_argument('--output',default=str(ROOT/'generated-ai-brief.json'));p.add_argument('--fixture',required=True);a=p.parse_args()
    snap=json.loads((ROOT/'sports-season-snapshot.json').read_text());f=facts(snap)
    raw=json.loads(Path(a.fixture).read_text())
    result={'status':'review_required','provider':'Fixture (not Gemini)','sourceAsOf':snap['asOf'],'generatedAt':datetime.now(timezone.utc).isoformat(),'leagues':validate(raw,f)}
    Path(a.output).write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print('Offline fixture validated. No API call made; this is not a publishable Gemini briefing.')
if __name__=='__main__':main()
