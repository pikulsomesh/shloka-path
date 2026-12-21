# Needs Somesh

Each item has exact steps. Nothing here stops other work unless it says so.

## Protect `main` (step B1)

Do this once the first pull request shows a finished `check`. Until then, auto-merge has nothing to wait for.

1. Open <https://github.com/pikulsomesh/shloka-path/settings/rules/new?target=branch>.
2. Name the ruleset `main` and set **Enforcement status** to **Active**.
3. Under **Target branches**, choose **Add target**, then **Include default branch**.
4. Tick **Require a pull request before merging** and leave required approvals at **0**.
5. Tick **Require status checks to pass**, choose **Add checks**, type `check` and pick it.
6. Leave **Block force pushes** ticked.
7. Choose **Create**.
