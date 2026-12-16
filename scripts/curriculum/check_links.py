#!/usr/bin/env python3
"""Check every source link in curriculum.json and write a dated report.

Usage: python3 -I check_links.py <curriculum.json> <report.json>

YouTube links go through the official oEmbed endpoint, which also returns the
title and channel. For playlists, the channel is the playlist owner, who is not
necessarily the lecturer.
"""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; curriculum-link-checker/1.0)"}


def fetch(url):
    """Return (status, final_url, body, error)."""
    try:
        with urlopen(Request(url, headers=HEADERS), timeout=30) as response:
            return response.status, response.geturl(), response.read(2_000_000), None
    except HTTPError as error:
        return error.code, error.geturl(), b"", str(error)
    except Exception as error:  # DNS, TLS and timeout failures are all findings
        return None, None, b"", f"{type(error).__name__}: {error}"


def check(job):
    kind, key = job
    if kind == "web":
        status, final, _, error = fetch(key)
        return job, {"url": key, "status": status, "error": error,
                     "redirectedTo": final if final and final != key else None}
    page = {"playlist": "playlist?list=", "video": "watch?v="}[kind]
    url = f"https://www.youtube.com/{page}{key}"
    query = urlencode({"url": url, "format": "json"})
    status, _, body, error = fetch(f"https://www.youtube.com/oembed?{query}")
    info = json.loads(body) if status == 200 else {}
    return job, {"url": url, "status": status, "error": error,
                 "title": info.get("title"), "channel": info.get("author_name"),
                 "channelUrl": info.get("author_url")}


def main(source_path, report_path):
    data = json.load(open(source_path, encoding="utf-8"))
    used_by = {}

    def add(owner, source):
        youtube = source["youtube"]
        keys = ([(k, youtube[f"{k}Id"]) for k in ("playlist", "video") if youtube[f"{k}Id"]]
                if youtube else [("web", source["originalUrl"])])
        for key in keys:
            used_by.setdefault(key, []).append(owner)

    for d in data["disciplines"]:
        add(f"discipline:{d['slug']}", d["source"])
    for group in ("preStudy", "specializations"):
        for parent in data[group]:
            for c in parent["courses"]:
                add(f"{group}:{parent['slug']}/{c['slug']}", c["source"])
    for r in data["practiceResources"]:
        used_by.setdefault(("web", r["url"]), []).append(f"practice:{r['name']}")
    for m in data["prerequisiteLinkMismatches"]:
        used_by.setdefault(("web", m["linkInPrerequisiteCell"]), []).append(
            f"prerequisite:{m['discipline']}")

    with ThreadPoolExecutor(max_workers=4) as pool:
        results = [{"kind": job[0], **result, "usedBy": used_by[job]}
                   for job, result in pool.map(check, used_by)]
    report = {"checkedAt": datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
              "results": results}
    with open(report_path, "w", encoding="utf-8") as out:
        json.dump(report, out, ensure_ascii=False, indent=2)
        out.write("\n")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
