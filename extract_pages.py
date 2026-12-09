# -*- coding: utf-8 -*-
"""Pick two consecutive pages from a PDF and emit cleaned sentence lines as JSON."""
import json
import random
import re
import sys

sys.path.insert(0, ".pylibs")
from pypdf import PdfReader

PDF = sys.argv[1] if len(sys.argv) > 1 else "NamDU-ARM-6157-реступление_и_наказание.pdf"
OUT = sys.argv[2] if len(sys.argv) > 2 else "lines.json"
FIXED_START = int(sys.argv[3]) if len(sys.argv) > 3 else None

reader = PdfReader(PDF)
total = len(reader.pages)
print(f"pages_total={total}")

# known artifacts of this PDF's text layer (glued words)
FIXES = {
    "совер шенства": "совершенства",
    "сло вом": "словом",
    "меняцеловало": "меня целовало",
    "действи тельно": "действительно",
    "наперебив рас": "наперебрас",
    "сегодняизвестие": "сегодня известие",
    "объ ятиях": "объятиях",
    "схва тил": "схватил",
    "посмот реть": "посмотреть",
    "кнему": "к нему",
    "брат,добрые": "брат, добрые",
    "наперебрасспрашивали": "наперебрас расспрашивали",
}

HEADER = re.compile(r"^(Ф\.\s*М\.\s*)?Достоевский\.?\s*(«Преступление и наказание»)?\s*$")

def clean_page(page_no):
    """page_no is 1-based; returns cleaned text chunks."""
    raw = reader.pages[page_no - 1].extract_text() or ""
    lines = []
    for ln in raw.split("\n"):
        s = ln.strip()
        if not s:
            continue
        digits = sum(c.isdigit() for c in s)
        if digits > len(s) / 2 or len(s) < 3:
            continue
        if HEADER.match(s) or s == "«Преступление и наказание»":
            continue
        lines.append(s)
    # join lines into paragraph flow; hyphen at line end joins the next word
    buf = ""
    chunks = []
    pending_hyphen = False
    for s in lines:
        if pending_hyphen:
            buf += s
            pending_hyphen = False
        elif s.endswith("-"):
            buf += s[:-1]
            pending_hyphen = True
        elif buf:
            buf += " " + s
        else:
            buf = s
        if len(buf) > 900:
            chunks.append(buf)
            buf = ""
    if buf:
        chunks.append(buf)
    text = " ".join(chunks)
    for a, b in FIXES.items():
        text = text.replace(a, b)
    # safety: hyphen line-break with stray space
    text = re.sub(r"(?<=[а-яёa-z])-\s+(?=[а-яёa-z])", "", text)
    # glued punctuation: proper Russian always has a space after , . ; : ! ? …
    text = re.sub(r"(?<=[.!?…,;:])(?=[А-ЯA-ZА-ЯЁа-яёa-z])", " ", text)
    # ensure a space between sentence punctuation and a dialogue dash
    text = re.sub(r"(?<=[.!?…])\s*(?=[–—])", " ", text)
    # "…." artifact -> "…"
    text = re.sub(r"…\.(?=\s)", "…", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text

def sentences(text):
    parts = re.split(r'(?<=[.!?…])\s+(?=[А-ЯA-ZЁ«„"—–])', text)
    out = []
    for p in parts:
        p = p.strip()
        if len(p) < 3:
            continue
        if out and p[0].islower():
            out[-1] += " " + p
        else:
            out.append(p)
    return out

lo, hi = 5, total - 2
if FIXED_START:
    p1, p2 = FIXED_START, FIXED_START + 1
else:
    p1 = p2 = None
    for _ in range(30):
        cand = random.randint(lo, hi - 1)
        a = clean_page(cand)
        b = clean_page(cand + 1)
        if len(a) > 250 and len(b) > 250:
            p1, p2 = cand, cand + 1
            break
if p1 is None:
    print("ERROR: no suitable pages found")
    sys.exit(1)

lines_a = sentences(clean_page(p1))
lines = lines_a[:]
split = len(lines_a)  # a sentence merged across the boundary stays on the first page
for s in sentences(clean_page(p2)):
    # a sentence continuing across the page boundary (lowercase start) merges back
    if s and s[0].islower() and lines:
        lines[-1] += " " + s
    else:
        lines.append(s)
print(f"chosen_pages={p1}-{p2}")
print(f"sentences={len(lines)}")
print(f"words={sum(len(s.split()) for s in lines)}")

with open(OUT, "w", encoding="utf-8") as f:
    json.dump({"pages": [p1, p2], "lines": lines}, f, ensure_ascii=False, indent=1)
print("written", OUT)

with open("pages.json", "w", encoding="utf-8") as f:
    json.dump({"pages": [{"page": p1, "lines": lines[:split]},
                          {"page": p2, "lines": lines[split:]}]}, f, ensure_ascii=False, indent=1)
print("written pages.json")