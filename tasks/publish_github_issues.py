"""Preview or publish Linaw issue drafts using an explicitly authenticated gh CLI."""

import argparse
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile


ROOT = Path(__file__).resolve().parent
MANIFEST = ROOT / "issue-backlog.json"
REPOSITORY = "hubertsangil/project_isda"
STATE_FILE = ROOT / "github-issue-publication.json"


def ordered_tasks(manifest):
    if manifest.get("repository") != REPOSITORY:
        raise ValueError("Manifest repository does not match the intended repository.")
    tasks = manifest["issues"]
    by_id = {task["id"]: task for task in tasks}
    if len(by_id) != len(tasks):
        raise ValueError("Duplicate task IDs in manifest.")
    result, visiting, visited = [], set(), set()

    def visit(task_id):
        if task_id in visited:
            return
        if task_id not in by_id:
            raise ValueError(f"Unknown dependency: {task_id}")
        if task_id in visiting:
            raise ValueError(f"Dependency cycle: {task_id}")
        visiting.add(task_id)
        task = by_id[task_id]
        marker = f"<!-- linaw-fine-task:{task_id} -->"
        if marker not in task["body"]:
            raise ValueError(f"Missing stable publication marker: {task_id}")
        for dependency in task["depends_on"]:
            visit(dependency)
        visiting.remove(task_id)
        visited.add(task_id)
        result.append(task)

    for task in tasks:
        visit(task["id"])
    return result


def gh(arguments):
    completed = subprocess.run(
        ["gh", *arguments], capture_output=True, text=True,
        encoding="utf-8", timeout=30, check=False,
    )
    if completed.returncode:
        raise RuntimeError(
            f"GitHub CLI failed for '{arguments[0]}'. Check repository access and "
            "run gh auth status. No automatic credential extraction is attempted."
        )
    return completed.stdout.strip()


def read_remote_issues():
    pages = json.loads(gh([
        "api", "--paginate", "--slurp",
        f"repos/{REPOSITORY}/issues?state=all&per_page=100",
    ]))
    issues = [issue for page in pages for issue in page if "pull_request" not in issue]
    if any("isda-prd-task:" in (issue.get("body") or "") for issue in issues):
        raise RuntimeError(
            "Previously published broad backlog issues were found. Reconcile their "
            "scope/links before publishing the refined backlog; no new issues created."
        )
    return issues


def matching_issue(task, remote):
    marker = f"<!-- linaw-fine-task:{task['id']} -->"
    matches = [issue for issue in remote if
               marker in (issue.get("body") or "") or issue["title"] == task["title"]]
    if len(matches) > 1:
        raise RuntimeError(f"Ambiguous duplicate issues for {task['id']}; reconcile first.")
    return matches[0] if matches else None


def save_state(state):
    temporary = STATE_FILE.with_suffix(".tmp")
    temporary.write_text(json.dumps(state, indent=2) + "\n", encoding="utf-8")
    temporary.replace(STATE_FILE)


def resolved_body(task, published):
    body = task["body"]
    for dependency in task["depends_on"]:
        body = body.replace(
            f"**{dependency}** (replace with actual issue link on publication)",
            f"[{dependency}]({published[dependency]['url']})",
        )
    return body


AREA_NAMES = {
    "SET": "setup", "POL": "policy", "MOD": "science-model", "AUTH": "auth",
    "DATA": "data", "HSI": "hsi", "CAP": "capture", "OPT": "optics",
    "FLOW": "assessment-flow", "REC": "records", "PROF": "profiles", "MAP": "map",
    "EXP": "export", "CLOUD": "cloud", "SYNC": "sync", "PRIV": "privacy",
    "UX": "ux", "QA": "qa", "REL": "release",
}


def task_labels(task):
    return [f"phase:{task['phase']}", f"priority:{task['priority']}",
            f"area:{AREA_NAMES[task['id'].split('-')[0]]}"]


def ensure_labels(tasks):
    existing = set(gh(["label", "list", "--repo", REPOSITORY, "--limit", "500",
                       "--json", "name", "--jq", ".[].name"]).splitlines())
    colors = {"phase": "c5def5", "priority": "d93f0b", "area": "0e8a16"}
    for label in sorted({l for t in tasks for l in task_labels(t)}):
        if label not in existing:
            gh(["label", "create", label, "--repo", REPOSITORY,
                "--color", colors[label.split(":")[0]]])


def publish(tasks):
    if not shutil.which("gh"):
        raise RuntimeError("Install GitHub CLI, then explicitly authenticate with gh auth login.")
    gh(["auth", "status", "--hostname", "github.com"])
    remote = read_remote_issues()
    ensure_labels(tasks)
    state = {"repository": REPOSITORY, "issues": {}}
    if STATE_FILE.exists():
        state = json.loads(STATE_FILE.read_text(encoding="utf-8"))
        if state.get("repository") != REPOSITORY:
            raise ValueError("Publication state belongs to a different repository.")
    published = {}
    for task in tasks:
        task_id = task["id"]
        existing = matching_issue(task, remote)
        if existing:
            record = {"number": existing["number"], "url": existing["html_url"], "action": "reused"}
        else:
            if task_id in state["issues"]:
                raise RuntimeError(f"Saved issue {task_id} is missing remotely; reconcile before retry.")
            body = resolved_body(task, published)
            with tempfile.TemporaryDirectory(prefix="linaw-issue-") as directory:
                body_file = Path(directory) / "body.md"
                body_file.write_text(body, encoding="utf-8")
                try:
                    output = gh([
                        "issue", "create", "--repo", REPOSITORY,
                        "--title", task["title"], "--body-file", str(body_file),
                        "--label", ",".join(task_labels(task)),
                    ])
                    match = re.search(
                        rf"https://github\.com/{re.escape(REPOSITORY)}/issues/(\d+)", output
                    )
                    if not match:
                        raise RuntimeError("Create response did not contain an issue URL.")
                    record = {"number": int(match[1]), "url": match[0], "action": "created"}
                except (RuntimeError, subprocess.TimeoutExpired):
                    # A timed-out create may already have succeeded; never retry it blindly.
                    remote = read_remote_issues()
                    recovered = matching_issue(task, remote)
                    if not recovered:
                        raise RuntimeError(
                            f"Publication outcome uncertain/failed for {task_id}. Stopping. "
                            "Inspect remote issues before rerunning; stable markers prevent duplicates."
                        ) from None
                    record = {"number": recovered["number"], "url": recovered["html_url"], "action": "recovered"}
            remote.append({"title": task["title"], "body": body,
                           "number": record["number"], "html_url": record["url"]})
        published[task_id] = record
        state["issues"][task_id] = record
        save_state(state)
        print(f"{task_id}: {record['action']} {record['url']}")
    print(f"Complete: {len(tasks)} tasks mapped to real issues. State: {STATE_FILE}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="Create issues; default is offline preview only.")
    arguments = parser.parse_args()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    tasks = ordered_tasks(manifest)
    if not arguments.apply:
        print(f"OFFLINE PREVIEW: {len(tasks)} tasks for {REPOSITORY}; no network requests or writes.")
        for task in tasks:
            print(f"{task['id']}: {task['title']} | after: {', '.join(task['depends_on']) or 'none'}")
        return
    publish(tasks)


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, ValueError, OSError, subprocess.TimeoutExpired) as error:
        raise SystemExit(str(error)) from None
