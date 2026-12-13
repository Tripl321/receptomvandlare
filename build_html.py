#!/usr/bin/env python3
"""Bygger en fristående index.html fran index.template.html + ingredients.json."""

import json
from pathlib import Path

here = Path(__file__).parent
data = (here / "ingredients.json").read_text(encoding="utf-8")
json.loads(data)
template = (here / "index.template.html").read_text(encoding="utf-8")
if "/*__DATA__*/" not in template:
    raise SystemExit("Saknar platshållaren /*__DATA__*/ i mallen")
(here / "index.html").write_text(template.replace("/*__DATA__*/", data), encoding="utf-8")
print("index.html genererad.")
