"""Read-only public REST smoke test for the published Full Scope site.
Never uses a real account, admin credential, vote, post, or mutation.
Run with Python 3 from any directory. The public client key is read, not printed.
"""
import concurrent.futures
import json
import re
import secrets
import urllib.error
import urllib.request

SITE = 'https://therotationnba.github.io/draft/desk-api.js'
EXPECTED = r"https://ttgtgkurnnfimdwaknsb\.supabase\.co/rest/v1/rpc/"
with urllib.request.urlopen(SITE, timeout=12) as response:
    source = response.read().decode()
match = re.search(r"const base='(" + EXPECTED + r")', key='(sb_publishable_[A-Za-z0-9_-]+)'", source)
assert match, 'Expected known public endpoint and publishable key only'
base, key = match.groups()
token = secrets.token_hex(32)

def rpc(item):
    op, body = item
    request = urllib.request.Request(base + op, data=json.dumps(body).encode(),
                                     headers={'apikey': key, 'Content-Type': 'application/json',
                                              'Accept': 'application/json'}, method='POST')
    try:
        with urllib.request.urlopen(request, timeout=16) as response:
            return response.status, json.load(response)
    except urllib.error.HTTPError as error:
        return error.code, None

checks = [
    ('scope_news', {}),
    ('scope_home', {'secret': token}),
    ('scope_arena', {'token': token, 'kind_id': '', 'ref_id': '', 'vote': None}),
    ('scope_fans', {'token': token, 'league': 'ALL', 'op': 'list', 'payload': {}}),
    ('scope_competition_v1', {'op': 'admin_stats', 'player_hash': token, 'p': {}, 'staff_id': None}),
    ('scope_playbook_v1', {'op': 'admin_list', 'actor_key': token, 'p': {}, 'staff_id': None}),
]
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    results = list(pool.map(rpc, checks))
for (name, _), (status, body) in zip(checks, results):
    if name == 'scope_news':
        assert status == 200 and isinstance(body, list), name
        print('PASS live public news endpoint:', len(body), 'headlines')
    elif name == 'scope_home':
        assert status == 200 and body.get('teams') == [], name
        print('PASS live independent fantasy identity returns no memberships')
    elif name == 'scope_arena':
        assert status == 200 and isinstance(body.get('games'), list)
        assert all(g.get('mine') is None for g in body['games']), name
        print('PASS live arena read:', len(body['games']), 'games, no private picks')
    elif name == 'scope_fans':
        assert status == 200 and isinstance(body.get('cards'), list)
        assert all(not card.get('own') for card in body['cards']), name
        print('PASS live public fan-card read')
    else:
        assert status in (401, 403, 404), (name, status)
        print('PASS public key denied staff-only endpoint:', name, status)
