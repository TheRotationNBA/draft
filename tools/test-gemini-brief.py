import importlib.util, json
from pathlib import Path
spec=importlib.util.spec_from_file_location('brief',Path(__file__).with_name('gemini-brief.py'))
brief=importlib.util.module_from_spec(spec);spec.loader.exec_module(brief)
p=Path(__file__).resolve().parent.parent/'sports-season-snapshot.json'
f=brief.facts(json.loads(p.read_text()))
assert len(f['NBA'])>=5 and len(f['NFL'])>=5
fixture={l:[{'fact_ids':['T1'],'commentary':'The leading record provides context for comparison.'}] for l in ('NBA','NFL')}
result=brief.validate(fixture,f)
assert result['NBA']['insights'][0]['facts']==[f['NBA']['T1']]
for bad in ['<script>unsafe text</script>','The team scored 100 points.','Visit https://example.com for more.']:
    try:
        brief.validate({'NBA':[{'fact_ids':['T1'],'commentary':bad}],'NFL':fixture['NFL']},f)
        raise AssertionError('bad output accepted')
    except ValueError:pass
try:
    brief.validate({'NBA':[{'fact_ids':['UNKNOWN'],'commentary':'A statistically grounded comparison.'}],'NFL':fixture['NFL']},f)
    raise AssertionError('unknown fact reference accepted')
except ValueError:pass
print('PASS: Gemini briefing fact grounding and unsafe-output checks (no model request)')
