"""Local bare-repository tests; no real repository or credentials required."""
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "tools" / "publish_snapshot.py"


class PublishTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.remote = self.root / "remote.git"
        self.first = self.root / "first"
        self.second = self.root / "second"
        self.git(self.root, "init", "--bare", "--initial-branch=main", str(self.remote))
        self.git(self.root, "clone", str(self.remote), str(self.first))
        self.config(self.first)
        (self.first / "snapshot.json").write_text("old\n")
        (self.first / "site.html").write_text("old site\n")
        self.git(self.first, "add", ".")
        self.git(self.first, "commit", "-m", "initial")
        self.git(self.first, "push", "origin", "main")
        self.git(self.root, "clone", str(self.remote), str(self.second))
        self.config(self.second)

    def git(self, cwd, *args):
        return subprocess.run(["git", *args], cwd=cwd, capture_output=True, text=True, check=True).stdout.strip()

    def config(self, cwd):
        self.git(cwd, "config", "user.name", "Test")
        self.git(cwd, "config", "user.email", "test@example.invalid")

    def other_update(self, path, contents):
        (self.second / path).write_text(contents)
        self.git(self.second, "add", path)
        self.git(self.second, "commit", "-m", "concurrent update")
        self.git(self.second, "push", "origin", "main")

    def run_publish(self, path="snapshot.json", ref="refs/heads/main"):
        output = self.root / "output"
        output.write_text("")
        return subprocess.run([sys.executable, str(SCRIPT), path, "verified refresh"],
                              cwd=self.first, capture_output=True, text=True,
                              env={**os.environ, "GITHUB_OUTPUT": str(output), "GITHUB_REF": ref})

    def remote_file(self, path):
        return self.git(self.remote, "show", "main:" + path)

    def generated(self, contents="new\n"):
        (self.first / "snapshot.json").write_text(contents)

    def assert_success(self, result, changed):
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual((self.root / "output").read_text(), f"published={str(changed).lower()}\n")

    def test_clean_publication(self):
        self.generated()
        self.assert_success(self.run_publish(), True)
        self.assertEqual(self.remote_file("snapshot.json"), "new")

    def test_unrelated_concurrent_commit_preserved(self):
        self.generated()
        self.other_update("site.html", "new site\n")
        self.assert_success(self.run_publish(), True)
        self.assertEqual(self.remote_file("site.html"), "new site")
        self.assertEqual(self.remote_file("snapshot.json"), "new")

    def test_same_target_concurrent_commit_refused(self):
        self.generated()
        self.other_update("snapshot.json", "other\n")
        result = self.run_publish()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("No overwrite", result.stderr)
        self.assertEqual(self.remote_file("snapshot.json"), "other")

    def test_identical_concurrent_snapshot_is_noop(self):
        self.generated()
        self.other_update("snapshot.json", "new\n")
        self.assert_success(self.run_publish(), False)

    def test_unchanged_is_noop(self):
        self.assert_success(self.run_publish(), False)

    def test_unrelated_dirty_file_refused(self):
        self.generated()
        (self.first / "site.html").write_text("unexpected\n")
        self.assertNotEqual(self.run_publish().returncode, 0)
        self.assertEqual(self.remote_file("snapshot.json"), "old")

    def test_staged_changes_refused(self):
        self.generated()
        self.git(self.first, "add", "snapshot.json")
        self.assertNotEqual(self.run_publish().returncode, 0)

    def test_other_branch_refused(self):
        self.generated()
        self.assertNotEqual(self.run_publish(ref="refs/heads/test").returncode, 0)
        self.assertEqual(self.remote_file("snapshot.json"), "old")

    def test_push_race_retried(self):
        self.generated()
        hook = self.first / ".git" / "hooks" / "pre-push"
        hook.write_text("#!/bin/sh\nset -eu\nif [ ! -e race-done ]; then\n"
                        "  touch race-done\n"
                        f"  git -C '{self.second}' push origin main\n"
                        "fi\n")
        hook.chmod(0o755)
        (self.second / "site.html").write_text("racing site\n")
        self.git(self.second, "add", "site.html")
        self.git(self.second, "commit", "-m", "racing commit")
        self.assert_success(self.run_publish(), True)
        self.assertEqual(self.remote_file("site.html"), "racing site")
        self.assertEqual(self.remote_file("snapshot.json"), "new")


if __name__ == "__main__":
    unittest.main()
