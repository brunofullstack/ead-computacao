#!/usr/bin/env python3
"""Extract the UBL reading lists from a local clone into structured JSON.

Usage: python3 -I extract_books.py <path-to-upstream-clone> <curriculum.json> <output.json>

Only what the upstream Markdown states is recorded. Unknown values are null. Cover images are
left out on purpose: their rights belong to the publishers.
"""
import html
import json
import re
import sys
from pathlib import Path

# Upstream lists the ISBN of another book for these.
WRONG_ISBN = {"Programming Language Pragmatics", "Types and Programming Languages"}
LINK = re.compile(r'<a\s+href="([^"]+)"')


def text(markup):
    plain = html.unescape(re.sub(r"<[^>]+>", " ", markup)).replace("\u200e", "")
    return re.sub(r"\s+", " ", plain).strip()


def parse_book(title, block):
    cells = {text(k): v for k, v in re.findall(r"<th>(.*?)</th>\s*<td>(.*?)</td>", block, re.S)}

    def cell(*names):
        value = next((text(cells[n]) for n in names if n in cells), "")
        return None if re.fullmatch(r"[-?]*", value) else value

    paragraphs = [text(p) for p in re.findall(r"<p align=\"justify\">(.*?)</p>", block, re.S)]
    link = LINK.search(block)
    edition = cell("Edição")
    return {
        "title": text(title),
        "authors": cell("Autores", "Autor"),
        "year": cell("Ano de Publicação"),
        "edition": re.sub(r"^(\d+)\.?a", r"\1ª", edition).rstrip(".") if edition else None,
        "isbn": None if text(title) in WRONG_ISBN else cell("ISBN"),
        "description": "\n\n".join(p for p in paragraphs if p) or None,
        "onlineUrl": html.unescape(link.group(1)) if link else None,
    }


def parse_list(markdown):
    heading, *sections = re.split(r"^## ", markdown, flags=re.M)
    if sections:
        return [parse_book(*s.split("\n", 1)) for s in sections]
    # A few lists are only references, one per paragraph.
    references = [text(p) for p in heading.split("\n\n")[1:]]
    return [parse_book(r, "") for r in references if r]


def main(repo, curriculum, output):
    disciplines = json.loads(curriculum.read_text(encoding="utf-8"))["disciplines"]
    books = {}
    for d in disciplines:
        path = repo / d["readingListUrl"].split("/blob/main/")[1]
        books[d["slug"]] = parse_list(path.read_text(encoding="utf-8"))
    output.write_text(json.dumps(books, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main(*map(Path, sys.argv[1:4]))
