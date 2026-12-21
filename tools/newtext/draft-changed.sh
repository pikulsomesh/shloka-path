#!/usr/bin/env bash
# Run by .github/workflows/draft-text.yml. Drafts every text that the pull request adds, commits the result to its
# branch and says on the pull request what to check.
set -euo pipefail

bot='41898282+github-actions[bot]@users.noreply.github.com'
report=$(mktemp)
part=$(mktemp)
failed=0
found=0

while IFS= read -r -d '' file; do
  id=$(basename "$file" .txt)
  [[ $id == _* ]] && continue
  found=1
  folder="content/texts/$id"
  if git cat-file -e "$BASE:$folder/text.json" 2>/dev/null; then
    printf '**%s** is already in the app, so nothing was drafted. Correct the files in `%s/`.\n\n' "$id" "$folder" >> "$report"
    continue
  fi
  # Corrections made by hand must not be lost, so only the job's own drafts are replaced.
  if [[ -d $folder && $(git log -1 --format=%ae -- "$folder") != "$bot" ]]; then
    printf '**%s** has been corrected by hand, so it was not drafted again. To start over, delete `%s/`.\n\n' "$id" "$folder" >> "$report"
    continue
  fi
  node tools/newtext/cli.ts "$file" --redo --report "$part" || failed=1
  cat "$part" >> "$report"
  [[ -d $folder ]] && git add "$folder"
done < <(git diff -z --name-only --diff-filter=AMR "$BASE...HEAD" -- 'texts/*.txt')

[[ $found == 1 ]] || exit 0

cat "$report" >> "$GITHUB_STEP_SUMMARY"
# A comment has a size limit that a long text can pass.
if (( $(wc -c < "$report") > 60000 )); then
  head -c 60000 "$report" | iconv -c -f utf-8 -t utf-8 > "$part"
  printf '\n\n…cut short here. The full list is in the summary of the "Draft new text" job.\n' >> "$part"
  mv "$part" "$report"
fi
gh pr comment "$PR" --body-file "$report" --edit-last --create-if-none

if ! git diff --cached --quiet; then
  git -c user.name='github-actions[bot]' -c user.email="$bot" commit -m 'Draft the content files for a new text'
  git push origin "HEAD:refs/heads/$BRANCH"
  # A push made with the workflow's own token starts no other workflow, so the check has to be started here.
  gh workflow run check.yml --ref "$BRANCH"
fi
exit "$failed"
