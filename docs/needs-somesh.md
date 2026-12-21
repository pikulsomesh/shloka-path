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

## Review word breaks and recordings (step D4)

Whenever it suits you. This only removes "unreviewed" labels and holds nothing up.

1. Open <https://pikulsomesh.github.io/shloka-path/#/review>.
2. For each item choose **Approve**, **Correct** or **Leave a note**. Uncertain and long words come first. You can stop at any time.
3. Choose **Save review file** and attach the file in the project chat.

Answers stay on the device you used until you hand over the file.
