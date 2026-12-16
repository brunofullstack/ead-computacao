#!/usr/bin/env python3
"""Extract the UBL curriculum from a local clone into structured JSON.

Usage: python3 -I extract.py <path-to-upstream-clone> <output.json>

Only what the upstream Markdown states is recorded. Unknown values are null.
"""
import json
import re
import subprocess
import sys
import unicodedata
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import parse_qs, urlparse

REPO_URL = "https://github.com/Universidade-Livre/ciencia-da-computacao"
LINK = re.compile(r"\[([^\]]+)\]\(([^)\s]*)\)")
FOOTNOTE = re.compile(r"[¹²³*]+")


def slugify(text):
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    text = text.lower().replace("++", "pp")
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-")


def youtube_ids(url):
    parsed = urlparse(url)
    if not re.search(r"(^|\.)youtube\.com$", parsed.netloc):
        return None
    query = parse_qs(parsed.query)
    playlist, video = query.get("list", [None])[0], query.get("v", [None])[0]
    if not playlist and not video:
        return None
    return {"playlistId": playlist, "videoId": video}


def source(url):
    youtube = youtube_ids(url)
    return {
        "originalUrl": url,
        "provider": "youtube" if youtube else urlparse(url).netloc.replace("www.", ""),
        "youtube": youtube,
        "author": None,
        "institution": None,
        "license": None,
    }


def rows(text):
    """Yield the cells of each Markdown table body row."""
    in_body = False
    for line in text.splitlines():
        if "|" not in line:
            in_body = False
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if all(re.fullmatch(r":?-+:?", c) for c in cells):
            in_body = True
        elif in_body:
            yield cells


def section(text, start, end):
    begin = text.index(start) + len(start)
    return text[begin:text.index(end, begin)]


def split_list(cell):
    return [i.strip().rstrip(".") for i in cell.split(";") if i.strip()]


def known(value):
    """Upstream uses '-', '--' and '?' as placeholders for unknown."""
    return None if "?" in value or re.fullmatch(r"-+", value) else value


def external_courses(text):
    footnotes = dict(re.findall(r"^([¹²³*]) ?([^*\n|]+)$", text, re.M))
    result = []
    for cells in rows(text):
        match = LINK.search(cells[0])
        name = match.group(1)
        marks = "".join(FOOTNOTE.findall(cells[0].replace(match.group(2), "")))
        item = {"slug": slugify(name), "name": FOOTNOTE.sub("", name).strip(),
                "topics": split_list(cells[-1]), "note": footnotes[marks].strip() if marks else None,
                "source": source(match.group(2))}
        if len(cells) == 4:
            item["duration"], item["workload"] = known(cells[1]), known(cells[2])
        result.append(item)
    return result


def main(repo, output):
    def git(*args):
        return subprocess.check_output(["git", "-C", str(repo), *args], text=True).strip()

    readme = (repo / "README.md").read_text(encoding="utf-8")
    readme = re.sub(r"<!--.*?-->", "", readme, flags=re.S)
    mandatory = section(readme, "## Obrigatórias", "## Especializações")

    stages, disciplines, raw_prerequisites = [], [], {}
    for number, block in re.findall(r"### (\d)ª Etapa(.*?)(?=### \dª Etapa|\Z)", mandatory, re.S):
        stages.append({"number": int(number), "name": f"{number}ª Etapa"})
        for order, cells in enumerate(rows(block), 1):
            stage, course, prerequisites, reading = cells
            assert stage == number, f"stage mismatch: {cells}"
            name, url = LINK.search(course).groups()
            slug = slugify(name)
            raw_prerequisites[slug] = LINK.findall(prerequisites)
            disciplines.append({
                "slug": slug, "name": name, "stage": int(number), "order": order,
                "prerequisites": [], "source": source(url),
                "readingListUrl": f"{REPO_URL}/blob/main/{LINK.search(reading).group(2)}",
            })

    by_name = {d["name"]: d for d in disciplines}
    notes = []
    for d in disciplines:
        for name, url in raw_prerequisites[d["slug"]]:
            target = by_name[name]  # KeyError here means upstream has a dangling name
            d["prerequisites"].append(target["slug"])
            if url != target["source"]["originalUrl"]:
                notes.append({"discipline": d["slug"], "prerequisite": target["slug"],
                              "linkInPrerequisiteCell": url,
                              "linkInOwnRow": target["source"]["originalUrl"]})

    specializations = []
    table = section(readme, "## Especializações", "## Ferramentas")
    for cells in rows(table):
        name, url = LINK.search(cells[0]).groups()
        entry = {"slug": slugify(name), "name": name,
                 "areas": re.findall(r"`([^`]+)`", cells[1]),
                 "status": "planned", "upstreamUrl": None, "courses": []}
        if url != "#":
            text = (repo / url.split("/blob/main/")[1]).read_text(encoding="utf-8")
            entry.update(
                status="under_construction" if "em construção" in text.lower() else "available",
                upstreamUrl=url, courses=external_courses(text))
        specializations.append(entry)

    data = {
        "meta": {
            "extractedAt": datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
            "upstream": {"repository": REPO_URL, "commit": git("rev-parse", "HEAD"),
                         "commitDate": git("log", "-1", "--format=%cI")},
            "attribution": {"license": "MIT",
                            "copyright": "Copyright (c) 2021 Universidade Brasileira Livre",
                            "scope": "Curriculum structure and text only; linked third-party "
                                     "content keeps its own license."},
        },
        "stages": stages,
        "disciplines": disciplines,
        "preStudy": [
            {"slug": slugify(title), "name": title,
             "courses": external_courses(section(readme, f"## {title}\n", "\n#"))}
            for title in ("Técnicas de estudo, organização e aprendizagem", "Git e GitHub")],
        "specializations": specializations,
        "practiceResources": [
            {"name": LINK.search(c[0]).group(1), "url": LINK.search(c[0]).group(2),
             "description": c[1]}
            for c in rows(section(readme, "## Ferramentas para auxiliar", "## Como demonstrar"))],
        "prerequisiteLinkMismatches": notes,
    }
    output.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
