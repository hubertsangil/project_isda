"""Create the Linaw GitHub Project (board, tracker, roadmap) for the published issues.

Idempotent on the project title: reuses an existing project with the same title.
Every issue gets Status=Todo, Phase, Priority, Start date and Target date; the
final deadline is 2026-12-08 and phases are packed into the days up to it.
"""

import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parent
REPOSITORY = "hubertsangil/project_isda"
OWNER = "hubertsangil"
TITLE = "Linaw v1"
DEADLINE = "2026-12-08"
PHASE_DAYS = {  # (start, target) per phase; everything ends by DEADLINE
    "M0": ("2026-12-06", "2026-12-06"), "M1": ("2026-12-06", "2026-12-06"),
    "M2": ("2026-12-07", "2026-12-07"), "M3": ("2026-12-07", "2026-12-07"),
    "M4": ("2026-12-08", "2026-12-08"), "M5": ("2026-12-08", "2026-12-08"),
}
PHASE_NAMES = {
    "M0": "M0 Decisions & feasibility", "M1": "M1 Foundation & identity",
    "M2": "M2 Offline assessment", "M3": "M3 Records, profiles & maps",
    "M4": "M4 Cloud & privacy", "M5": "M5 Verification & release",
}


def gh(*args):
    out = subprocess.run(["gh", *args], capture_output=True, text=True, encoding="utf-8")
    if out.returncode:
        raise RuntimeError(f"gh {' '.join(args[:3])} failed: {out.stderr.strip()}")
    return out.stdout


def gql(query, **variables):
    args = ["api", "graphql", "-f", f"query={query}"]
    for key, value in variables.items():
        args += ["-F" if isinstance(value, (int, bool)) else "-f", f"{key}={value}"]
    return json.loads(gh(*args))["data"]


def main():
    manifest = json.loads((ROOT / "issue-backlog.json").read_text(encoding="utf-8"))
    published = json.loads((ROOT / "github-issue-publication.json").read_text(encoding="utf-8"))["issues"]

    owner_id = gql("query($l:String!){user(login:$l){id}}", l=OWNER)["user"]["id"]
    repo_id = gql("query($o:String!,$n:String!){repository(owner:$o,name:$n){id}}",
                  o=OWNER, n=REPOSITORY.split("/")[1])["repository"]["id"]

    projects = gql("query($l:String!){user(login:$l){projectsV2(first:50){nodes{id title number url}}}}",
                   l=OWNER)["user"]["projectsV2"]["nodes"]
    project = next((p for p in projects if p["title"] == TITLE), None)
    if not project:
        project = gql("mutation($o:ID!,$t:String!,$r:ID!){createProjectV2(input:{ownerId:$o,title:$t,repositoryId:$r})"
                      "{projectV2{id title number url}}}", o=owner_id, t=TITLE, r=repo_id)["createProjectV2"]["projectV2"]
    pid = project["id"]
    gql("mutation($p:ID!,$d:String!,$r:String!){updateProjectV2(input:{projectId:$p,shortDescription:$d,readme:$r}){projectV2{id}}}",
        p=pid, d=f"Linaw v1 backlog. Final deadline {DEADLINE}.",
        r=(f"# Linaw v1\n\n**Final deadline: {DEADLINE} (Tue).**\n\n"
           "Issues come from `tasks/issue-backlog.json`. Phases are scheduled into the days before the deadline:\n\n"
           + "\n".join(f"- **{PHASE_NAMES[k]}**: {s}" for k, (s, _) in PHASE_DAYS.items())
           + "\n\nViews: **Kanban** (by status), **Tracker** (table grouped by phase), **Roadmap** (start/target dates)."))

    def fields():
        nodes = gql("query($p:ID!){node(id:$p){...on ProjectV2{fields(first:50){nodes{"
                    "...on ProjectV2FieldCommon{id name dataType} ...on ProjectV2SingleSelectField{options{id name}}}}}}}",
                    p=pid)["node"]["fields"]["nodes"]
        return {f["name"]: f for f in nodes}

    existing = fields()

    def single_select(name, options):
        if name in existing:
            return
        opts = ",".join(f'{{name:{json.dumps(o)},color:GRAY,description:""}}' for o in options)
        gql(f"mutation($p:ID!,$n:String!){{createProjectV2Field(input:{{projectId:$p,dataType:SINGLE_SELECT,name:$n,"
            f"singleSelectOptions:[{opts}]}}){{projectV2Field{{...on ProjectV2SingleSelectField{{id}}}}}}}}", p=pid, n=name)

    def date_field(name):
        if name not in existing:
            gql("mutation($p:ID!,$n:String!){createProjectV2Field(input:{projectId:$p,dataType:DATE,name:$n})"
                "{projectV2Field{...on ProjectV2Field{id}}}}", p=pid, n=name)

    single_select("Phase", list(PHASE_NAMES.values()))
    single_select("Priority", ["P0", "P1"])
    date_field("Start date")
    date_field("Target date")
    f = fields()
    option = lambda field, name: next(o["id"] for o in f[field]["options"] if o["name"] == name)

    def set_value(item, field, value):
        gql(f"mutation($p:ID!,$i:ID!,$f:ID!){{updateProjectV2ItemFieldValue(input:{{projectId:$p,itemId:$i,fieldId:$f,"
            f"value:{value}}}){{projectV2Item{{id}}}}}}", p=pid, i=item, f=f[field]["id"])

    for task in manifest["issues"]:
        number = published[task["id"]]["number"]
        content_id = gql("query($o:String!,$n:String!,$x:Int!){repository(owner:$o,name:$n){issue(number:$x){id}}}",
                         o=OWNER, n=REPOSITORY.split("/")[1], x=number)["repository"]["issue"]["id"]
        item = gql("mutation($p:ID!,$c:ID!){addProjectV2ItemById(input:{projectId:$p,contentId:$c}){item{id}}}",
                   p=pid, c=content_id)["addProjectV2ItemById"]["item"]["id"]
        start, target = PHASE_DAYS[task["phase"]]
        set_value(item, "Status", f'{{singleSelectOptionId:"{option("Status", "Todo")}"}}')
        set_value(item, "Phase", f'{{singleSelectOptionId:"{option("Phase", PHASE_NAMES[task["phase"]])}"}}')
        set_value(item, "Priority", f'{{singleSelectOptionId:"{option("Priority", task["priority"])}"}}')
        set_value(item, "Start date", f'{{date:"{start}"}}')
        set_value(item, "Target date", f'{{date:"{target}"}}')
        print(f"{task['id']} -> #{number}")

    print(json.dumps({"project": project, "fields": {k: v["id"] for k, v in f.items()}}, indent=2))


if __name__ == "__main__":
    main()
