"""Add blockers, dependency-ordered dates and sort order to the coarse Linaw issues.

Blockers come from the fine-grained task dependencies, reduced to direct edges.
The data layer <-> HSI cycle is broken by making HSI wait on the data layer
(the data layer's "save survey with results" step lands after HSI exists).
Writes native GitHub "blocked by" links, a "Blocked by" section in each body,
a `ready` label on unblocked issues, Start/Target dates up to 2026-12-08 and
the project item order. Safe to re-run.
"""

import json
from pathlib import Path
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent
REPO = "hubertsangil/project_isda"
PROJECT_ID = "PVT_kwHOCcP42s4Bu0FY"
CYCLE_BREAK = ("C05", "C06")  # drop "data layer blocked by HSI"
# Dependency depth -> day. Ten levels packed into the three days before the deadline.
DAY_BY_LEVEL = {0: "2026-12-06", 1: "2026-12-06", 2: "2026-12-06",
                3: "2026-12-07", 4: "2026-12-07", 5: "2026-12-07", 6: "2026-12-07",
                7: "2026-12-08", 8: "2026-12-08", 9: "2026-12-08"}


def gh(*args, stdin=None):
    out = subprocess.run(["gh", *args], capture_output=True, text=True, encoding="utf-8", input=stdin)
    if out.returncode:
        raise RuntimeError(f"gh {' '.join(args[:3])} failed: {out.stderr.strip()}")
    return out.stdout


def gql(query, **variables):
    args = ["api", "graphql", "-f", f"query={query}"]
    for key, value in variables.items():
        args += ["-f", f"{key}={value}"]
    return json.loads(gh(*args))["data"]


def main():
    tasks = {t["id"]: t for t in json.loads((ROOT / "issue-backlog.json").read_text(encoding="utf-8"))["issues"]}
    state = json.loads((ROOT / "coarse-backlog.json").read_text(encoding="utf-8"))
    coarse = state["issues"]
    group_of = {tid: key for key, issue in coarse.items() for tid in issue["replaces"]}

    deps = {key: set() for key in coarse}
    for key, issue in coarse.items():
        for tid in issue["replaces"]:
            deps[key] |= {group_of[d] for d in tasks[tid]["depends_on"] if group_of[d] != key}
    deps[CYCLE_BREAK[0]].discard(CYCLE_BREAK[1])

    def ancestors(key):
        found = set()
        for d in deps[key]:
            found |= {d} | ancestors(d)
        return found

    blockers = {k: sorted(d for d in deps[k] if not any(d in ancestors(o) for o in deps[k] if o != d))
                for k in coarse}
    level = {}

    def depth(key):
        if key not in level:
            level[key] = 1 + max((depth(d) for d in blockers[key]), default=-1)
        return level[key]

    order = sorted(coarse, key=lambda k: (depth(k), coarse[k]["number"]))

    gh("label", "create", "ready", "--repo", REPO, "--color", "0e8a16",
       "--description", "Not blocked: can start now", "--force")

    fields = gql("query($p:ID!){node(id:$p){...on ProjectV2{fields(first:50){nodes{...on ProjectV2FieldCommon{id name}}}"
                 " items(first:100){nodes{id content{...on Issue{number}}}}}}}", p=PROJECT_ID)["node"]
    field_id = {f["name"]: f["id"] for f in fields["fields"]["nodes"] if f}
    item_id = {i["content"]["number"]: i["id"] for i in fields["items"]["nodes"] if i["content"]}

    previous_item = None
    for key in order:
        issue = coarse[key]
        number = issue["number"]
        day = DAY_BY_LEVEL[level[key]]
        data = json.loads(gh("api", f"repos/{REPO}/issues/{number}"))

        # Native "blocked by" links.
        linked = {i["number"] for i in json.loads(gh("api", f"repos/{REPO}/issues/{number}/dependencies/blocked_by"))}
        for b in blockers[key]:
            blocker = coarse[b]["number"]
            if blocker not in linked:
                blocker_id = json.loads(gh("api", f"repos/{REPO}/issues/{blocker}"))["id"]
                gh("api", "-X", "POST", f"repos/{REPO}/issues/{number}/dependencies/blocked_by",
                   "-F", f"issue_id={blocker_id}", "--silent")

        # Body: a Blocked by section and the new dates.
        if blockers[key]:
            section = "## Blocked by\n\n" + "\n".join(
                f"- #{coarse[b]['number']} {coarse[b]['title']}" for b in blockers[key])
        else:
            section = "## Blocked by\n\nNothing. **This can start now.**"
        body = re.sub(r"\n## Blocked by\n.*?(?=\n## Checklist)", "", data["body"], flags=re.S)
        body = re.sub(r"\*\*When:\*\* \S+ to \S+", f"**When:** {day}", body)
        body = body.replace("\n## Checklist", f"\n{section}\n\n## Checklist", 1)
        if body != data["body"]:
            with tempfile.TemporaryDirectory() as d:
                path = Path(d) / "body.md"
                path.write_text(body, encoding="utf-8")
                gh("issue", "edit", str(number), "--repo", REPO, "--body-file", str(path))

        labels = {l["name"] for l in data["labels"]}
        if not blockers[key] and "ready" not in labels:
            gh("issue", "edit", str(number), "--repo", REPO, "--add-label", "ready")
        if blockers[key] and "ready" in labels:
            gh("issue", "edit", str(number), "--repo", REPO, "--remove-label", "ready")

        # Project dates and order.
        item = item_id[number]
        for field in ("Start date", "Target date"):
            gql(f'mutation($p:ID!,$i:ID!,$f:ID!){{updateProjectV2ItemFieldValue(input:{{projectId:$p,itemId:$i,'
                f'fieldId:$f,value:{{date:"{day}"}}}}){{projectV2Item{{id}}}}}}',
                p=PROJECT_ID, i=item, f=field_id[field])
        if previous_item:
            gql("mutation($p:ID!,$i:ID!,$a:ID!){updateProjectV2ItemPosition(input:{projectId:$p,itemId:$i,afterId:$a})"
                "{items(first:1){totalCount}}}", p=PROJECT_ID, i=item, a=previous_item)
        else:
            gql("mutation($p:ID!,$i:ID!){updateProjectV2ItemPosition(input:{projectId:$p,itemId:$i})"
                "{items(first:1){totalCount}}}", p=PROJECT_ID, i=item)
        previous_item = item

        issue.update(start=day, target=day, blocked_by=blockers[key], order=order.index(key) + 1)
        print(f"{order.index(key) + 1:2}. #{number} {day} {issue['title']} <- "
              f"{', '.join('#%d' % coarse[b]['number'] for b in blockers[key]) or 'READY'}")

    (ROOT / "coarse-backlog.json").write_text(json.dumps(state, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
