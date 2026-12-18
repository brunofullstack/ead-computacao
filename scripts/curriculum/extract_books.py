#!/usr/bin/env python3
"""Extract the UBL reading lists from a local clone into structured JSON.

Usage: python3 -I extract_books.py <path-to-upstream-clone> <curriculum.json> <output.json> <covers-dir>

Only what the upstream Markdown states is recorded. Unknown values are null. Covers become small
thumbnails, named after their address; the ones already in the folder are not downloaded again.
Needs Pillow.
"""
import hashlib
import html
import io
import json
import re
import sys
import urllib.request
from pathlib import Path

from PIL import Image

# Upstream lists the ISBN of another book for these.
WRONG_ISBN = {"Programming Language Pragmatics", "Types and Programming Languages"}
COVER_SIZE = (240, 360)
COVER = re.compile(r'<img\s[^>]*src="([^"]+)"')
LINK = re.compile(r'<a\s+href="([^"]+)"')


def text(markup):
    plain = html.unescape(re.sub(r"<[^>]+>", " ", markup)).replace("\u200e", "")
    return re.sub(r"\s+", " ", plain).strip()


def save_cover(data, path):
    image = Image.open(io.BytesIO(data)).convert("RGBA")
    image.thumbnail(COVER_SIZE)
    image.save(path, "WEBP", quality=75)


def cover(block, covers):
    """The file name of the thumbnail, or null when there is no image or it is offline."""
    match = COVER.search(block)
    if not match:
        return None
    url = html.unescape(match.group(1))
    path = covers / f"{hashlib.sha1(url.encode()).hexdigest()[:12]}.webp"
    if not path.exists():
        try:
            with urllib.request.urlopen(url, timeout=30) as response:
                save_cover(response.read(), path)
        except OSError as error:
            print(f"No cover from {url}: {error}", file=sys.stderr)
            return None
    return path.name


def parse_book(title, block, covers):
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
        "cover": cover(block, covers),
    }


def parse_list(markdown, covers):
    heading, *sections = re.split(r"^## ", markdown, flags=re.M)
    if sections:
        return [parse_book(*s.split("\n", 1), covers) for s in sections]
    # A few lists are only references, one per paragraph.
    references = [text(p) for p in heading.split("\n\n")[1:]]
    return [parse_book(r, "", covers) for r in references if r]


def main(repo, curriculum, output, covers):
    covers.mkdir(parents=True, exist_ok=True)
    disciplines = json.loads(curriculum.read_text(encoding="utf-8"))["disciplines"]
    books = {}
    for d in disciplines:
        path = repo / d["readingListUrl"].split("/blob/main/")[1]
        books[d["slug"]] = parse_list(path.read_text(encoding="utf-8"), covers)
    output.write_text(json.dumps(books, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main(*map(Path, sys.argv[1:5]))
