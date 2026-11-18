#!/usr/bin/env python3
"""Turn a .po file into the JSON (Jed format) that WordPress loads for a script.

Usage: bin/po2json.py languages/push-contempt-it_IT.po push-contempt-admin

Writes languages/push-contempt-<locale>-<handle>.json with the translated entries whose
references include a .js file: wp_set_script_translations() looks for exactly that name
(see load_script_textdomain()), so the file does not depend on the build's path or hash.
Fuzzy and untranslated entries are skipped, as gettext does.
"""

import json
import re
import sys
from pathlib import Path

DOMAIN = "push-contempt"
_ESCAPE = {"n": "\n", "t": "\t", '"': '"', "\\": "\\", "r": "\r"}


def _unquote(text: str) -> str:
    text = text.strip()
    assert text.startswith('"') and text.endswith('"'), text
    return re.sub(r"\\(.)", lambda m: _ESCAPE.get(m.group(1), m.group(1)), text[1:-1])


def read_po(path: Path) -> list[dict]:
    """Entries of a .po file: msgctxt, msgid, msgid_plural, msgstr (list), refs, flags."""
    entries: list[dict] = []
    entry: dict = {}
    field = None

    def close():
        nonlocal entry
        if "msgid" in entry:
            entries.append(entry)
        entry = {}

    for raw in path.read_text(encoding="utf-8").splitlines() + [""]:
        line = raw.strip()
        if not line:
            close()
            field = None
            continue
        if line.startswith("#:"):
            if "msgid" in entry:
                close()
            entry.setdefault("refs", []).extend(line[2:].split())
            continue
        if line.startswith("#,"):
            if "msgid" in entry:
                close()
            entry.setdefault("flags", []).extend(f.strip() for f in line[2:].split(","))
            continue
        if line.startswith("#"):
            continue
        match = re.match(r"^(msgctxt|msgid_plural|msgid|msgstr(?:\[(\d+)\])?)\s+(\".*\")$", line)
        if match:
            keyword, index, value = match.group(1), match.group(2), _unquote(match.group(3))
            if keyword == "msgid" and "msgid" in entry:
                close()
            if keyword.startswith("msgstr"):
                field = ("msgstr", int(index or 0))
                strings = entry.setdefault("msgstr", [])
                while len(strings) <= field[1]:
                    strings.append("")
                strings[field[1]] = value
            else:
                field = keyword
                entry[keyword] = value
        elif line.startswith('"') and field:
            value = _unquote(line)
            if isinstance(field, tuple):
                entry["msgstr"][field[1]] += value
            else:
                entry[field] += value
    return entries


def main() -> None:
    po_path, handle = Path(sys.argv[1]), sys.argv[2]
    entries = read_po(po_path)
    header = next(e for e in entries if e["msgid"] == "")
    meta = dict(
        line.split(": ", 1) for line in header["msgstr"][0].splitlines() if ": " in line
    )
    locale = meta.get("Language") or re.search(r"-([a-z]{2}_[A-Z]{2})\.po$", po_path.name)[1]
    messages: dict = {
        "": {
            "domain": "messages",
            "lang": locale,
            "plural-forms": meta.get("Plural-Forms", "nplurals=2; plural=(n != 1);"),
        }
    }
    for entry in entries:
        if entry["msgid"] == "" or "fuzzy" in entry.get("flags", []):
            continue
        if not any(ref.split(":")[0].endswith(".js") for ref in entry.get("refs", [])):
            continue
        translations = entry.get("msgstr", [])
        if not translations or not all(translations):
            continue
        key = entry["msgid"]
        if "msgctxt" in entry:
            key = entry["msgctxt"] + "\u0004" + key
        messages[key] = translations
    out = po_path.parent / f"{DOMAIN}-{locale}-{handle}.json"
    data = {
        "translation-revision-date": meta.get("PO-Revision-Date", ""),
        "generator": "push_contempt bin/po2json.py",
        "domain": "messages",
        "locale_data": {"messages": messages},
    }
    out.write_text(json.dumps(data, ensure_ascii=False, sort_keys=True) + "\n", encoding="utf-8")
    print(f"{out}: {len(messages) - 1} strings")


if __name__ == "__main__":
    main()
