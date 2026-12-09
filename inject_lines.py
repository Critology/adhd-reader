# -*- coding: utf-8 -*-
"""Inject the extracted Dostoevsky lines into demo-concepts.html, replacing the old LINES array."""
import io
import json
import re

data = json.load(io.open("lines.json", encoding="utf-8"))
lines = data["lines"]

def js_str(s):
    return "  '" + s.replace("\\", "\\\\").replace("'", "\\'") + "'"

block = "const LINES=[\n" + ",\n".join(js_str(s) for s in lines) + "\n];"

html = io.open("demo-concepts.html", encoding="utf-8").read()
html2, n = re.subn(r"const LINES=\[.*?\];", block, html, count=1, flags=re.S)
assert n == 1, "LINES array not found"
io.open("demo-concepts.html", "w", encoding="utf-8").write(html2)
print("injected", len(lines), "lines")