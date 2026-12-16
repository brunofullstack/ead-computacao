#!/usr/bin/env python3
"""Sample embed availability for each discipline playlist.

Usage: python3 -I sample_embeds.py <curriculum.json> <report.json>

The public playlist feed returns at most 15 entries, so this is a sample and
not the full lesson list. oEmbed answers 401 when embedding is disabled.
"""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import urlopen
from xml.etree import ElementTree

NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
FEED_LIMIT = 15


def sample(playlist_id):
    url = f"https://www.youtube.com/feeds/videos.xml?playlist_id={playlist_id}"
    try:
        root = ElementTree.fromstring(urlopen(url, timeout=30).read())
    except Exception as error:
        return {"error": f"{type(error).__name__}: {error}", "videos": []}
    videos = []
    for entry in root.findall("a:entry", NS):
        video_id = entry.findtext("yt:videoId", namespaces=NS)
        query = urlencode({"url": f"https://www.youtube.com/watch?v={video_id}", "format": "json"})
        try:
            status = urlopen(f"https://www.youtube.com/oembed?{query}", timeout=30).status
        except HTTPError as error:
            status = error.code
        except Exception:
            status = None
        videos.append({"videoId": video_id, "title": entry.findtext("a:title", namespaces=NS),
                       "channel": entry.findtext("a:author/a:name", namespaces=NS),
                       "oembedStatus": status})
    return {"error": None, "videos": videos}


def main(source_path, report_path):
    disciplines = json.load(open(source_path, encoding="utf-8"))["disciplines"]
    ids = sorted({d["source"]["youtube"]["playlistId"] for d in disciplines})
    with ThreadPoolExecutor(max_workers=6) as pool:
        samples = dict(zip(ids, pool.map(sample, ids)))
    playlists = []
    for playlist_id, result in samples.items():
        count = len(result["videos"])
        playlists.append({
            "playlistId": playlist_id,
            "disciplines": [d["slug"] for d in disciplines
                            if d["source"]["youtube"]["playlistId"] == playlist_id],
            "sampleSize": count, "mayHaveMore": count >= FEED_LIMIT, **result})
    report = {"checkedAt": datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
              "playlists": playlists}
    with open(report_path, "w", encoding="utf-8") as out:
        json.dump(report, out, ensure_ascii=False, indent=2)
        out.write("\n")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
