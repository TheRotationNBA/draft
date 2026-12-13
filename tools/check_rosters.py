"""Compare the simulator with NBA.com. Run at the repo root with Python 3.10+."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
import urllib.request

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", type=Path, help="Read local NBA team pages named by team code")
    parser.add_argument("--apply", action="store_true", help="Update verified positions and jersey numbers only")
    args = parser.parse_args()
    page = Path("index.html")
    html = page.read_text(encoding="utf-8")
    clubs = json.loads(html.split("const clubs=", 1)[1].split(",book=", 1)[0])
    raw = html.split(",book=", 1)[1].splitlines()[0]
    book = json.loads(raw)
    if len(clubs) != 30:
        raise RuntimeError("Incomplete team directory")

    def read_team(code):
        url = clubs[code][1]
        if not re.fullmatch(r"https://www\.nba\.com/team/\d+/[a-z0-9-]+", url):
            raise ValueError(url)
        team_id = int(url.split("/")[-2])
        if args.cache:
            source = (args.cache / code).read_text(encoding="utf-8")
        else:
            with urllib.request.urlopen(url, timeout=40) as response:
                source = response.read().decode()
        data = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', source, re.S)
        if not data:
            raise ValueError(f"{code} missing NBA data")
        rows = json.loads(data[1])["props"]["pageProps"]["team"]["roster"]
        if not 10 <= len(rows) <= 25 or any(str(r["SEASON"]) != "2026" or int(r["TeamID"]) != team_id for r in rows):
            raise ValueError(f"{code} wrong team, season or roster size")
        return [(r["PLAYER"], (code, r["POSITION"], str(r["NUM"] or ""))) for r in rows]

    with ThreadPoolExecutor(max_workers=4) as pool:
        pairs = [p for group in pool.map(read_team, clubs) for p in group]
    current = dict(pairs)
    saved = {row[1]:row[0] for row in book}
    if len(current) != len(pairs) or len(saved) != len(book):
        raise ValueError("Duplicate player names require review")
    changes = sorted(n for n in current.keys() | saved.keys() if saved.get(n) != current.get(n, (None,))[0])
    for name in changes:
        print(name, saved.get(name, "new"), "->", current.get(name, ("absent",))[0])
    if changes:
        raise SystemExit("Review contracts, hard caps and pick rights before updating team assignments.")
    count = 0
    for row in book:
        _, pos, num = current[row[1]]
        if not re.fullmatch("[CFG](-[CFG])?", pos) or not re.fullmatch("[0-9]{0,2}", num):
            raise ValueError(f"Invalid metadata for {row[1]}")
        if row[2:4] != [pos,num]:
            print(row[1], row[2:4], "->", [pos,num])
            count += 1
            row[2:4] = [pos,num]
    print(f"{len(book)} players matched across {len(clubs)} teams. {count} metadata changes.")
    if count and args.apply:
        encoded = json.dumps(book, ensure_ascii=False, separators=(",", ":"))
        page.write_text(html.replace(",book="+raw, ",book="+encoded, 1), encoding="utf-8")
    elif count:
        raise SystemExit("Run with --apply to refresh metadata")

if __name__ == "__main__":
    main()
