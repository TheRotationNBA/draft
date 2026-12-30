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

# The public repository is deliberately offline-only; live model work is private.
source = Path(__file__).with_name('gemini-brief.py').read_text()
assert 'urllib.request' not in source and 'generativelanguage.googleapis.com' not in source and 'GEMINI_API_KEY' not in source
assert "'provider':'Fixture (not Gemini)'" in source
print('PASS: public editorial validation has no model or key access')
