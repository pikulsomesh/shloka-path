#!/bin/bash
# Temporary: fetches the book texts from Wikisource and SARIT, one after another, into the folder it is started in.
# Each book gets its own folder with a log. A book that is already there is skipped, so it can be started again.
here="$(cd "$(dirname "$0")" && pwd)"
[ -f /etc/ssl/cert.pem ] && export SSL_CERT_FILE=/etc/ssl/cert.pem
export PYTHONUNBUFFERED=1
for script in "$here"/*.py; do
  name="$(basename "$script" .py)"
  [ -f "$name/done" ] && continue
  mkdir -p "$name"
  if (cd "$name" && python3 -I "$script" > log.txt 2>&1); then touch "$name/done"; echo "ok      $name"; else echo "FAILED  $name: $(tail -1 "$name/log.txt")"; fi
done
name=mahabharata
if [ ! -f "$name/done" ]; then
  mkdir -p "$name"
  for path in rest/db/apps/sarit-pm/sarit-data rest/db/apps/sarit-data apps/sarit-data; do
    url="https://sarit.indology.info/exist/$path/mahabharata-devanagari.xml"
    curl -sSL --retry 2 -m 600 -o text.xml -w "%{http_code} %{size_download} $url\n" "$url" | tee -a "$name/log.txt"
    if [ "$(wc -c < text.xml)" -gt 10000000 ] && grep -q '</TEI>' text.xml; then gzip -9 -c text.xml > "$name/sarit.xml.gz"; touch "$name/done"; break; fi
  done
  rm -f text.xml
  [ -f "$name/done" ] && echo "ok      $name" || echo "FAILED  $name"
fi
du -sh */
