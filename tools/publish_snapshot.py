"""Publish a checked snapshot without overwriting a concurrent repository update.

Run from a clean CI checkout after generation and validation of the specified
tracked file. Only a normal fast-forward push to main is permitted.
"""
import argparse
import os
import subprocess
import sys
import time
from pathlib import Path


def git(*args, check=True):
    return subprocess.run(["git", *args], text=True, capture_output=True, check=check)


def value(*args):
    return git(*args).stdout.strip()


def same(left, right, path=None):
    args = ["diff", "--quiet", left, right]
    if path:
        args += ["--", path]
    result = git(*args, check=False)
    if result.returncode not in (0, 1):
        raise RuntimeError(result.stderr.strip())
    return result.returncode == 0


def checked(result):
    if result.returncode:
        raise RuntimeError(result.stderr.strip() or result.stdout.strip() or "Git command failed")


def report(published):
    output = os.environ.get("GITHUB_OUTPUT")
    if output:
        with open(output, "a", encoding="utf-8") as stream:
            stream.write(f"published={str(published).lower()}\n")


def publish(path, message):
    if os.environ.get("GITHUB_REF", "refs/heads/main") != "refs/heads/main":
        raise RuntimeError("Snapshot publishing is limited to main")
    if Path(path).is_absolute() or ".." in Path(path).parts:
        raise RuntimeError("Expected a repository-relative snapshot path")
    git("ls-files", "--error-unmatch", "--", path)
    base = value("rev-parse", "HEAD")
    if git("diff", "--cached", "--quiet", check=False).returncode != 0:
        raise RuntimeError("Checkout contains pre-staged changes")
    dirty = value("diff", "--name-only").splitlines()
    if not dirty:
        print("Snapshot unchanged.")
        report(False)
        return
    if dirty != [path]:
        raise RuntimeError("Unexpected tracked changes; refusing to publish")
    git("add", "--", path)
    git("-c", "user.name=github-actions[bot]", "-c",
        "user.email=41898282+github-actions[bot]@users.noreply.github.com",
        "commit", "-m", message)
    generated = value("rev-parse", "HEAD")
    previous_remote = None
    remote_ref = "refs/remotes/origin/main"
    for attempt in range(3):
        git("fetch", "--no-tags", "origin", "refs/heads/main:" + remote_ref)
        remote = value("rev-parse", remote_ref)
        checked(git("merge-base", "--is-ancestor", base, remote, check=False))
        if same(generated, remote, path):
            print("Identical snapshot already published.")
            report(False)
            return
        if not same(base, remote, path):
            raise RuntimeError(f"{path} changed on main after generation; run a fresh refresh. No overwrite.")
        if previous_remote == remote:
            raise RuntimeError("Push failed without a new main commit; review repository permissions or connectivity.")
        if value("rev-parse", "HEAD^") != remote:
            # Replay only the validated snapshot commit over unrelated changes.
            parent = value("rev-parse", "HEAD^")
            result = git("-c", "user.name=github-actions[bot]", "-c",
                         "user.email=41898282+github-actions[bot]@users.noreply.github.com",
                         "rebase", "--onto", remote, parent, check=False)
            if result.returncode:
                git("rebase", "--abort", check=False)
                checked(result)
        if not same(generated, "HEAD", path):
            raise RuntimeError("Rebased snapshot differs from the validated snapshot")
        result = git("push", "origin", "HEAD:refs/heads/main", check=False)
        if result.returncode == 0:
            print("Published verified snapshot:", value("rev-parse", "HEAD"))
            report(True)
            return
        print(f"Push attempt {attempt + 1} did not complete; checking main again.", file=sys.stderr)
        previous_remote = remote
        time.sleep(1)
    raise RuntimeError("Main continued changing; run a fresh refresh rather than force-push")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path")
    parser.add_argument("message")
    args = parser.parse_args()
    try:
        publish(args.path, args.message)
    except (RuntimeError, subprocess.CalledProcessError) as exc:
        print("Snapshot publication stopped:", exc, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
