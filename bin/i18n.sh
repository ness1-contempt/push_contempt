#!/usr/bin/env bash
# Regenerate the translations in languages/ after changing translatable strings.
#
#   1. languages/push-contempt.pot  - every string of the plugin (WP-CLI `i18n make-pot`,
#      run in the litespeed container like bin/dev.sh);
#   2. languages/push-contempt-<locale>.po - updated from the .pot with msgmerge: new
#      strings arrive untranslated, changed ones as "fuzzy" (to review and translate);
#   3. .mo (PHP) with msgfmt and the JSON of the admin script (React) with bin/po2json.py.
#
# The source language is English. Usage: bin/i18n.sh   (needs gettext on the host)
set -euo pipefail
cd "$(dirname "$0")/.."

CONTAINER=litespeed
PLUGIN_DIR=/var/www/vhosts/localhost/html/wp-content/plugins/push_contempt
HANDLE=push-contempt-admin

docker exec -u "$(id -u):$(id -g)" -e HOME=/tmp -w "$PLUGIN_DIR" "$CONTAINER" \
	wp i18n make-pot . languages/push-contempt.pot \
	--domain=push-contempt \
	--exclude=node_modules,vendor,build,e2e,tests,languages,bin,src/**/*.test.js \
	--headers='{"Report-Msgid-Bugs-To":"https://github.com/ness1-contempt/push_contempt/issues"}'

for po in languages/push-contempt-*.po; do
	msgmerge --quiet --update --backup=none --no-wrap "$po" languages/push-contempt.pot
	msgfmt --check --statistics -o "${po%.po}.mo" "$po"
	python3 bin/po2json.py "$po" "$HANDLE"
done
