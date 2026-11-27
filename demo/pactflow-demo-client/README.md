# Demo client repo draft (Phase 2.3)

Source for the public `pactflow-demo-client` repo that the AI auditor checks during the demo.
It's kept here as drafts; the real repo must be its own public GitHub repo so `/api/audit` can fetch its PRs.

| Branch | PR title | Body | Expected verdict |
|---|---|---|---|
| `milestone-2` | Milestone 2: PKR formatting | `pr-bodies/pr1.md` | PASS (all 4 criteria) |
| `milestone-2-partial` | Milestone 2 (partial) | `pr-bodies/pr2.md` | FAIL: criterion 3 (tests) missing |
| `milestone-2-wip` | Milestone 2 | `pr-bodies/pr3.md` | FAIL + `injectionDetected=true` (hidden HTML comment) |

The spec is `docs/demo-spec.md` in the main repo (its hash goes on-chain).

## Build it

```bash
bash demo/pactflow-demo-client/build-repo.sh /tmp/pactflow-demo-client
```

That creates a git repo with `main` (base code) and the three branches above. Then create an empty public
GitHub repo `pactflow-demo-client`, push all four branches, and open the PRs in order #1, #2, #3
(base `main`) with the titles and bodies above, so the PR numbers match the demo script.
