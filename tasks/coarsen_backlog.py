"""Fold the 83 fine-grained Linaw issues into a short list of coarse issues.

Each coarse issue keeps the old tasks' acceptance criteria in a collapsible
Details section, gets the union of their assignees, and is scheduled on the
Linaw v1 project roadmap so everything finishes by 2026-12-08. Old issues are
closed as "not planned" with a pointer to their new issue and removed from the
project. Re-running reuses issues already recorded in coarse-backlog.json.
"""

import json
from pathlib import Path
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent
REPO = "hubertsangil/project_isda"
PROJECT_ID = "PVT_kwHOCcP42s4Bu0FY"
MILESTONE = 1
STATE = ROOT / "coarse-backlog.json"

# (key, title, area label, phase option, start, target, summary, old task prefixes/ids)
GROUPS = [
    ("C01", "Project setup and reproducible builds", "setup", "M1 Foundation & identity",
     "2026-12-06", "2026-12-06",
     "Get the app installing, typechecking, building on Android and iOS, and checked in CI.",
     ["SET-01", "SET-02", "SET-03", "SET-04", "SET-06", "SET-07", "SET-08"]),
    ("C02", "Decide the optical and HSI science model", "science-model", "M0 Decisions & feasibility",
     "2026-12-06", "2026-12-06",
     "Agree the licensed optical algorithm, reference dataset and suitability curves for the five species.",
     ["MOD-"]),
    ("C03", "Decide data, sync and privacy policies", "policy", "M0 Decisions & feasibility",
     "2026-12-06", "2026-12-06",
     "Agree session/logout, input defaults, result versioning, conflict, deletion and privacy rules.",
     ["POL-"]),
    ("C04", "App shell and authentication", "auth", "M1 Foundation & identity",
     "2026-12-06", "2026-12-07",
     "Bootstrap and auth routing, sign-in/sign-up, deep links, secure sessions and offline login/logout.",
     ["SET-05", "AUTH-"]),
    ("C05", "Local database and data layer", "data", "M1 Foundation & identity",
     "2026-12-06", "2026-12-07",
     "Safe SQLite schema and migrations, seeded species profiles, owner-scoped queries and atomic saves.",
     ["DATA-"]),
    ("C06", "HSI scoring engine", "hsi", "M2 Offline assessment",
     "2026-12-06", "2026-12-07",
     "Suitability functions, geometric-mean HSI, classes and model provenance on every result.",
     ["HSI-"]),
    ("C07", "Camera and GPS capture", "capture", "M2 Offline assessment",
     "2026-12-06", "2026-12-07",
     "Permissions, guided photo capture, accurate GPS fix and safe handling of photo files.",
     ["CAP-"]),
    ("C08", "Optical water analysis", "optics", "M2 Offline assessment",
     "2026-12-06", "2026-12-07",
     "ROI extraction, glare/dark rejection, FU colour class and relative turbidity on-device.",
     ["OPT-"]),
    ("C09", "Assessment flow and results screen", "assessment-flow", "M2 Offline assessment",
     "2026-12-07", "2026-12-07",
     "Manual inputs, capture to analysis to scoring, a safe save and a ranked results screen.",
     ["FLOW-"]),
    ("C10", "Survey history", "records", "M3 Records, profiles & maps",
     "2026-12-07", "2026-12-07",
     "List, view, edit notes on and delete the active user's saved surveys.",
     ["REC-"]),
    ("C11", "Species profiles", "profiles", "M3 Records, profiles & maps",
     "2026-12-07", "2026-12-08",
     "Show the five offline species profiles and apply validated profile updates.",
     ["PROF-"]),
    ("C12", "Offline map and GeoJSON export", "map", "M3 Records, profiles & maps",
     "2026-12-07", "2026-12-08",
     "Survey markers and callouts, offline map regions, and GeoJSON export with native sharing.",
     ["MAP-", "EXP-"]),
    ("C13", "Cloud backup and sync", "sync", "M4 Cloud & privacy",
     "2026-12-07", "2026-12-08",
     "Supabase backup schema with owner RLS, opt-in upload, restore and deletion sync.",
     ["CLOUD-", "SYNC-"]),
    ("C14", "Privacy and account controls", "privacy", "M4 Cloud & privacy",
     "2026-12-08", "2026-12-08",
     "Privacy and limitations info, clearing cloud backups and account-deletion controls.",
     ["PRIV-"]),
    ("C15", "UI polish and accessibility", "ux", "M5 Verification & release",
     "2026-12-07", "2026-12-08",
     "Apply the Linaw design system across navigation and screens, and verify accessibility.",
     ["UX-"]),
    ("C16", "Testing and verification", "qa", "M5 Verification & release",
     "2026-12-08", "2026-12-08",
     "End-to-end offline check, FU accuracy, performance, security and GIS/cloud scenarios.",
     ["QA-"]),
    ("C17", "Release builds and final report", "release", "M5 Verification & release",
     "2026-12-08", "2026-12-08",
     "Tester builds for Android and iOS, recovery notes, and the final PRD/report reconciliation.",
     ["REL-"]),
]


def gh(*args):
    out = subprocess.run(["gh", *args], capture_output=True, text=True, encoding="utf-8")
    if out.returncode:
        raise RuntimeError(f"gh {' '.join(args[:3])} failed: {out.stderr.strip()}")
    return out.stdout


def gql(query, **variables):
    args = ["api", "graphql", "-f", f"query={query}"]
    for key, value in variables.items():
        args += ["-F" if isinstance(value, int) else "-f", f"{key}={value}"]
    return json.loads(gh(*args))["data"]


def matches(task_id, patterns):
    return any(task_id == p or (p.endswith("-") and task_id.startswith(p)) for p in patterns)


def criteria(body):
    block = re.search(r"## Acceptance criteria\s+(.+?)\n\n## ", body, re.S).group(1)
    return [line[6:].strip() for line in block.splitlines() if line.startswith("- [ ] ")]


def main():
    tasks = json.loads((ROOT / "issue-backlog.json").read_text(encoding="utf-8"))["issues"]
    published = json.loads((ROOT / "github-issue-publication.json").read_text(encoding="utf-8"))["issues"]
    state = json.loads(STATE.read_text(encoding="utf-8")) if STATE.exists() else {"issues": {}}

    groups, seen = [], set()
    for key, title, area, phase, start, target, summary, patterns in GROUPS:
        members = [t for t in tasks if matches(t["id"], patterns)]
        seen.update(t["id"] for t in members)
        groups.append(dict(key=key, title=title, area=area, phase=phase, start=start,
                           target=target, summary=summary, members=members))
    missing = {t["id"] for t in tasks} - seen
    if missing or len(seen) != len(tasks):
        raise ValueError(f"Tasks not covered exactly once: {sorted(missing)}")

    fields = gql("query($p:ID!){node(id:$p){...on ProjectV2{fields(first:50){nodes{"
                 "...on ProjectV2FieldCommon{id name} ...on ProjectV2SingleSelectField{options{id name}}}}}}}",
                 p=PROJECT_ID)["node"]["fields"]["nodes"]
    fields = {f["name"]: f for f in fields}
    option = lambda field, name: next(o["id"] for o in fields[field]["options"] if o["name"] == name)

    def set_value(item, field, value):
        gql(f"mutation($p:ID!,$i:ID!,$f:ID!){{updateProjectV2ItemFieldValue(input:{{projectId:$p,itemId:$i,"
            f"fieldId:$f,value:{value}}}){{projectV2Item{{id}}}}}}", p=PROJECT_ID, i=item, f=fields[field]["id"])

    for g in groups:
        members = g["members"]
        assignees = []
        for t in members:
            for a in t["assignees"]:
                if a not in assignees:
                    assignees.append(a)
        priority = "P0" if any(t["priority"] == "P0" for t in members) else "P1"
        old = [published[t["id"]]["number"] for t in members]
        checklist = "\n".join(f"- [ ] {t['title'].split('] ', 1)[1]}" for t in members)
        details = "\n\n".join(
            f"**{t['title'].split('] ', 1)[1]}** (was #{published[t['id']]['number']})\n"
            + "\n".join(f"- {c}" for c in criteria(t["body"]))
            for t in members)
        body = (f"{g['summary']}\n\n**When:** {g['start']} to {g['target']} · final deadline 2026-12-08\n\n"
                f"## Checklist\n\n{checklist}\n\n"
                f"<details><summary>Details and acceptance criteria</summary>\n\n{details}\n\n</details>\n\n"
                f"Replaces {', '.join(f'#{n}' for n in old)}.\n\n<!-- linaw-coarse-task:{g['key']} -->\n")

        record = state["issues"].get(g["key"])
        if not record:
            # A create that errored may still have succeeded: reuse it by marker.
            marker = f"<!-- linaw-coarse-task:{g['key']} -->"
            existing = [i for i in json.loads(gh("issue", "list", "--repo", REPO, "--state", "all",
                                                 "--limit", "300", "--json", "number,url,body"))
                        if marker in (i["body"] or "")]
            if existing:
                number, url = existing[0]["number"], existing[0]["url"]
            else:
                number = url = None
        if not record and number is None:
            with tempfile.TemporaryDirectory() as d:
                path = Path(d) / "body.md"
                path.write_text(body, encoding="utf-8")
                url = gh("issue", "create", "--repo", REPO, "--title", g["title"], "--body-file", str(path),
                         "--label", f"area:{g['area']},priority:{priority}",
                         "--assignee", ",".join(assignees), "--milestone", "Linaw v1 final deadline").strip()
            number = int(url.rsplit("/", 1)[1])
        if not record:
            content = gql("query($o:String!,$n:String!,$x:Int!){repository(owner:$o,name:$n){issue(number:$x){id}}}",
                          o=REPO.split("/")[0], n=REPO.split("/")[1], x=number)["repository"]["issue"]["id"]
            item = gql("mutation($p:ID!,$c:ID!){addProjectV2ItemById(input:{projectId:$p,contentId:$c}){item{id}}}",
                       p=PROJECT_ID, c=content)["addProjectV2ItemById"]["item"]["id"]
            set_value(item, "Status", f'{{singleSelectOptionId:"{option("Status", "Todo")}"}}')
            set_value(item, "Phase", f'{{singleSelectOptionId:"{option("Phase", g["phase"])}"}}')
            set_value(item, "Priority", f'{{singleSelectOptionId:"{option("Priority", priority)}"}}')
            set_value(item, "Start date", f'{{date:"{g["start"]}"}}')
            set_value(item, "Target date", f'{{date:"{g["target"]}"}}')
            record = {"number": number, "url": url, "title": g["title"], "start": g["start"],
                      "target": g["target"], "assignees": assignees, "replaces": [t["id"] for t in members]}
            state["issues"][g["key"]] = record
            STATE.write_text(json.dumps(state, indent=2) + "\n", encoding="utf-8")
        print(f"{g['key']}: #{record['number']} {g['title']} ({len(members)} tasks) {', '.join(record['assignees'])}")

    # Close the old fine-grained issues and drop them from the project.
    items = {}
    cursor = None
    while True:
        page = gql("query($p:ID!,$c:String){node(id:$p){...on ProjectV2{items(first:100,after:$c){"
                   "pageInfo{hasNextPage endCursor} nodes{id content{...on Issue{number}}}}}}}",
                   p=PROJECT_ID, **({"c": cursor} if cursor else {}))["node"]["items"]
        items.update({n["content"]["number"]: n["id"] for n in page["nodes"] if n["content"]})
        if not page["pageInfo"]["hasNextPage"]:
            break
        cursor = page["pageInfo"]["endCursor"]
    for g in groups:
        new = state["issues"][g["key"]]["number"]
        for t in g["members"]:
            n = published[t["id"]]["number"]
            if json.loads(gh("api", f"repos/{REPO}/issues/{n}"))["state"] == "open":
                gh("issue", "close", str(n), "--repo", REPO, "--reason", "not planned",
                   "--comment", f"Folded into #{new} to keep the backlog simple. The details are in that issue.")
            if n in items:
                gql("mutation($p:ID!,$i:ID!){deleteProjectV2Item(input:{projectId:$p,itemId:$i}){deletedItemId}}",
                    p=PROJECT_ID, i=items[n])
    print("Old issues closed and removed from the project.")


if __name__ == "__main__":
    main()
