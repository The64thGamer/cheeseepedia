#!/usr/bin/env python3
import argparse
import calendar
import datetime
import json
import os
import re
import urllib.parse
import urllib.request
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass
from datetime import timezone
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
DEFAULT_CONTENT_DIR = Path("content")
DEFAULT_OUT_DIR = (SCRIPT_DIR / ".." / "compiled-json").resolve()

FORUM = "https://forum.cheeseepedia.org"
NEWS_CATEGORY_ID = 5
NEWS_URL = f"{FORUM}/c/news/{NEWS_CATEGORY_ID}/l/latest.json?order=created"
LATEST_URL = f"{FORUM}/latest.json?order=created"

BODY_FILES = ("content.md", "old.md")
EXCERPT_LEN = 150
MIN_TRI_FREQ = 2
BODY_WEIGHT_FLOOR = 0.25

WIKI_LINK_RE = re.compile(
    r"""\{\{<?\s*wiki-link\s+(?:"([^"]+)"|'([^']+)'|([^\s}]+))[^>]*>?\s*\}\}""",
    re.IGNORECASE,
)
CITE_RE = re.compile(r"\{\{<?\s*cite\s+[^>]*>?\s*\}\}", re.IGNORECASE)
MD_RE = re.compile(r"[*_`#>\[\]!]")
NONWORD_RE = re.compile(r"[^\w\s]", re.UNICODE)
MULTISPACE_RE = re.compile(r"\s+")
URL_RE = re.compile(r"^https?://", re.IGNORECASE)

DICT_TAG_FIELDS = (
    "remodels",
    "stages",
    "animatronics",
    "franchisees",
    "attractions",
    "credits",
)
STRING_TAG_FIELDS = ("tags", "pages", "page")
NO_TITLE_TAG_TYPES = {"videos", "photos", "reviews", "theories", "steam comment"}
RELATED_TYPES = {"photos", "videos", "reviews", "transcriptions", "steam comment"}
EXTRA_STATS_EXCLUDE = {"reviews", "photos", "videos", "transcriptions", "steam comment"}

SUGGEST_OBJECT_KEYS = [
    "remodels",
    "stages",
    "franchisees",
    "animatronics",
    "attractions",
    "credits",
    "fixtures",
    "walkarounds",
]
SUGGEST_STRING_KEYS = ["showtapeFormats"]
SUGGEST_TYPE_MAP = {
    "remodels": "Remodels and Initiatives",
    "animatronics": "Animatronics",
    "attractions": "Arcades and Attractions",
    "stages": "Stage Variations",
    "fixtures": "Store Fixtures",
    "walkarounds": "Walkarounds",
}
INVENTORY_FIELDS = (
    "stages",
    "remodels",
    "animatronics",
    "attractions",
    "fixtures",
    "walkarounds",
)

REMODEL_PIN_MAP = {
    "PTT Standard Layout": "ptt",
    "SPP Standard Layout": "spp",
    "CEC 2.0 Remodel Program": "cec2",
    "CEC 2000's Remodel Program": "cec2000s",
    "SPT 1990's Remodel Program": "spt90s",
    "Discovery Zone Standard Layout": "dz",
    "Peter Piper Pizza 2.0 Remodel Program": "ppp2",
    "Fun Spot Arcade Standard Layout": "funspotarcade",
    "Charlie Cheese's Standard Layout": "charliecheese",
    "CEC Adventure World 2.0 Remodel": "cecadventureworld",
    "Chuck E. Mouse's Pizza Paradise (出奇老鼠薄餅樂園) Standard Layout": "chuckemouse",
    "2025 Chuck's Arcade Remodel": "chucksarcade2025",
}
TRACKED_REMODELS = set(REMODEL_PIN_MAP.keys()) | {
    "SPT 1980's Remodel Program",
    "Concept Unification",
}


@dataclass
class FolderRecord:
    name: str
    path: Path
    meta: dict | None
    meta_mtime: float = 0.0
    photo_mtime: float = 0.0
    has_photo: bool = False


def _load_one_meta(
    name: str,
    folder_path: Path,
    meta_mtime: float,
    photo_mtime: float,
    has_photo: bool,
) -> FolderRecord:
    meta = None
    if meta_mtime > 0:
        try:
            with open(folder_path / "meta.json", "r", encoding="utf-8") as f:
                meta = json.load(f)
        except Exception:
            meta = None
    return FolderRecord(
        name=name,
        path=folder_path,
        meta=meta,
        meta_mtime=meta_mtime,
        photo_mtime=photo_mtime,
        has_photo=has_photo,
    )


def load_content_ram(content_dir: Path, workers: int) -> dict[str, FolderRecord]:
    entries = []
    with os.scandir(content_dir) as it:
        for entry in it:
            if not entry.is_dir(follow_symlinks=False):
                continue
            folder_path = Path(entry.path)
            meta_mtime = 0.0
            photo_mtime = 0.0
            has_photo = False
            with os.scandir(entry.path) as sub:
                for item in sub:
                    if item.name == "meta.json" and item.is_file():
                        meta_mtime = item.stat().st_mtime
                    elif item.name == "photo.avif" and item.is_file():
                        has_photo = True
                        photo_mtime = item.stat().st_mtime
            entries.append((entry.name, folder_path, meta_mtime, photo_mtime, has_photo))

    records: dict[str, FolderRecord] = {}
    with ThreadPoolExecutor(max_workers=workers) as ex:
        futures = [ex.submit(_load_one_meta, *args) for args in entries]
        for fut in as_completed(futures):
            rec = fut.result()
            records[rec.name] = rec
    return records


def read_body_disk(folder: Path) -> str:
    for name in BODY_FILES:
        p = folder / name
        if p.exists():
            try:
                text = p.read_text(encoding="utf-8")
                if text.strip():
                    return text
            except Exception:
                pass
    return ""


def read_bodies_parallel(records: list[FolderRecord], workers: int) -> dict[str, str]:
    bodies: dict[str, str] = {}
    with ThreadPoolExecutor(max_workers=workers) as ex:
        futs = {ex.submit(read_body_disk, r.path): r.name for r in records}
        for fut in as_completed(futs):
            bodies[futs[fut]] = fut.result()
    return bodies


def write_json_compact(path: Path, obj) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(json.dumps(obj, ensure_ascii=False, separators=(",", ":")))


def write_json_pretty(path: Path, obj) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, indent=2)


# --- 1. Discourse News (read-only JSON; no image downloads) ---
def step_discourse_news(out_dir: Path) -> None:
    def fetch_json(url: str):
        with urllib.request.urlopen(url, timeout=15) as r:
            return json.loads(r.read())

    def build_topic(t: dict) -> dict:
        thumbs = t.get("thumbnails") or []
        thumb = next((x for x in thumbs if x.get("max_width") == 400), None)
        src = (thumb or {}).get("url") or t.get("image_url")
        return {
            "title": t["title"],
            "image_url": src,
            "views": t.get("views"),
            "created_at": t.get("created_at"),
            "url": f"{FORUM}/t/{t['slug']}/{t['id']}",
        }

    data = fetch_json(NEWS_URL)
    topics = [build_topic(t) for t in data.get("topic_list", {}).get("topics", [])]
    write_json_pretty(out_dir / "DiscourseNews.json", topics)
    print(f"[news] {len(topics)} news topics")

    data = fetch_json(LATEST_URL)
    recent = []
    for t in data.get("topic_list", {}).get("topics", []):
        if t.get("category_id") == NEWS_CATEGORY_ID:
            continue
        entry = build_topic(t)
        entry["category_id"] = t.get("category_id")
        recent.append(entry)
    write_json_pretty(out_dir / "DiscourseRecent.json", recent)
    print(f"[news] {len(recent)} recent non-news topics")


# --- 2. ArticleLinker ---
def step_article_linker(records: dict[str, FolderRecord], out_dir: Path) -> dict[str, str]:
    index = {}
    for name, rec in records.items():
        if not rec.meta:
            continue
        t = (rec.meta.get("title") or "").strip()
        if t:
            index[t] = name
    write_json_compact(out_dir / "ArticleLinker.json", index)
    print(f"[linker] {len(index)} titles")
    return index


# --- 3. Search ---
def _normalize(s: str) -> str:
    return MULTISPACE_RE.sub(" ", NONWORD_RE.sub(" ", s.lower())).strip()


def _clean_body(s: str) -> str:
    s = CITE_RE.sub("", s)
    s = WIKI_LINK_RE.sub(lambda m: m.group(1) or m.group(2) or m.group(3) or "", s)
    s = MD_RE.sub(" ", s)
    return MULTISPACE_RE.sub(" ", s).strip()


def _excerpt(s: str) -> str:
    s = _clean_body(s)[: EXCERPT_LEN * 2].strip()
    return (s[:EXCERPT_LEN].rsplit(" ", 1)[0] + "…") if len(s) > EXCERPT_LEN else s


def _weighted_trigrams(s: str, decay: bool = False) -> dict[str, float]:
    s = _normalize(s)
    if not s:
        return {}
    padded = f"  {s}  "
    n = len(padded)
    span = max(n - 2, 1)
    out = {}
    for i in range(n - 2):
        tri = padded[i : i + 3]
        if not tri.strip():
            continue
        w = 1.0 - (1.0 - BODY_WEIGHT_FLOOR) * (i / span) if decay else 1.0
        if tri not in out or w > out[tri]:
            out[tri] = w
    return out


def _extract_name(val) -> str:
    if isinstance(val, dict):
        return str(val.get("n", "")).strip()
    return str(val).split("|", 1)[0].strip()


def _extract_tags(fm: dict) -> list[str]:
    tags, seen = [], set()

    def push(v):
        v = str(v).strip()
        if v and v.lower() not in seen:
            seen.add(v.lower())
            tags.append(v)

    for field in DICT_TAG_FIELDS:
        for item in fm.get(field) or []:
            push(_extract_name(item))
    for field in STRING_TAG_FIELDS:
        val = fm.get(field)
        if not val:
            continue
        for item in val if isinstance(val, list) else [val]:
            push(str(item).split("|", 1)[0].strip())
    push(fm.get("type", ""))
    for c in fm.get("credits") or []:
        push(str(c).split("|", 1)[0].strip())
    if (fm.get("type") or "").strip().lower() not in NO_TITLE_TAG_TYPES:
        push(fm.get("title", ""))
    date = fm.get("startDate", "")
    year = date.split("-")[0] if date and date != "0000-00-00" else ""
    push(year if (year and year != "0000") else "Unknown Year")
    return tags


def step_search(records: dict[str, FolderRecord], out_dir: Path, workers: int) -> None:
    search_dir = out_dir / "search"
    search_dir.mkdir(parents=True, exist_ok=True)
    id_map_path = search_dir / "_id_map.json"

    id_map: dict[str, int] = {}
    if id_map_path.exists():
        try:
            id_map = json.loads(id_map_path.read_text(encoding="utf-8"))
        except Exception:
            id_map = {}

    valid_records = sorted((r for r in records.values() if r.meta is not None), key=lambda r: r.name)
    bodies = read_bodies_parallel(valid_records, workers)

    photo_map = {}
    for rec in valid_records:
        if (rec.meta.get("type") or "").lower() == "photos":
            t = rec.meta.get("title", "")
            if t:
                photo_map[t] = rec.name

    next_id = (max(id_map.values()) + 1) if id_map else 0
    docs_by_id = {}
    tag_idx = defaultdict(list)
    tri_idx = defaultdict(list)
    tag_canon = {}

    for rec in valid_records:
        fm = rec.meta
        name = rec.name
        body = bodies.get(name, "")
        doc_id = id_map.get(name)
        if doc_id is None:
            doc_id = next_id
            id_map[name] = doc_id
            next_id += 1

        title = fm.get("title", name)
        tp = fm.get("type", "")
        contribs = fm.get("contributors", [])
        doc = {
            "t": title,
            "p": name,
            "e": _excerpt(body),
            "tp": tp,
            "d": fm.get("startDate", ""),
            "de": fm.get("endDate", ""),
            "c": contribs if isinstance(contribs, list) else [contribs],
            "mt": int(rec.meta_mtime),
        }
        if (tp or "").lower() != "photos":
            thumb = fm.get("pageThumbnailFile", "")
            if thumb and thumb in photo_map:
                doc["img"] = photo_map[thumb]
        docs_by_id[doc_id] = doc

        seen_doc = set()
        wiki_tags = [
            m.group(1).strip()
            for m in re.finditer(r"\[([^\]]+)\]", body)
            if m.group(1).strip() and not m.group(1).strip().isdigit()
        ]
        for tag in _extract_tags(fm) + wiki_tags:
            key = tag.lower()
            if key in seen_doc:
                continue
            seen_doc.add(key)
            canon = tag_canon.setdefault(key, tag)
            tag_idx[canon].append(doc_id)

        header = " ".join([
            title,
            tp,
            fm.get("startDate", ""),
            " ".join(str(v) for v in (fm.get("tags") or [])),
            " ".join(str(v) for v in (fm.get("contributors") or [])),
        ])
        doc_tris = _weighted_trigrams(header, decay=False)
        for tri, w in _weighted_trigrams(_clean_body(body), decay=True).items():
            if tri not in doc_tris or w > doc_tris[tri]:
                doc_tris[tri] = w
        for tri, w in doc_tris.items():
            tri_idx[tri].append((doc_id, w))

    current_names = set(records.keys())
    id_map = {k: v for k, v in id_map.items() if k in current_names}
    write_json_compact(id_map_path, id_map)

    max_id = max(docs_by_id.keys(), default=-1)
    docs = [docs_by_id.get(i) for i in range(max_id + 1)]
    for lst in tag_idx.values():
        lst.sort()

    filtered_tris = {
        tri: {str(i): round(wgt, 2) for i, wgt in sorted(entries)}
        for tri, entries in tri_idx.items()
        if len(entries) >= MIN_TRI_FREQ
    }
    shards = defaultdict(dict)
    for tri, weights in filtered_tris.items():
        shards[tri[0] if tri[0].isalpha() else "_"][tri] = weights

    write_json_compact(search_dir / "docs.json", docs)
    write_json_compact(search_dir / "tags.json", dict(tag_idx))
    for ch, data in shards.items():
        write_json_compact(search_dir / f"tri_{ch}.json", data)
    print(f"[search] docs={len(docs)} tags={len(tag_idx)} shards={len(shards)}")


# --- 4. Related ---
def step_related(records: dict[str, FolderRecord], linker: dict[str, str], out_dir: Path, workers: int) -> None:
    linker_lower = {k.lower(): v for k, v in linker.items()}
    related = defaultdict(
        lambda: {"photos": [], "videos": [], "reviews": [], "transcriptions": [], "steam comment": []}
    )
    photo_recs = [
        r for r in records.values()
        if r.meta and (r.meta.get("type") or "").lower() == "photos"
    ]
    photo_bodies = read_bodies_parallel(photo_recs, workers)

    matched = 0
    for rec in records.values():
        meta = rec.meta
        if not meta:
            continue
        tp = (meta.get("type") or "").lower()
        if tp not in RELATED_TYPES:
            continue
        for tag in meta.get("tags") or []:
            if not isinstance(tag, str):
                continue
            article_id = linker.get(tag) or linker_lower.get(tag.lower())
            if not article_id:
                continue
            entry = {"p": rec.name, "t": meta.get("title", rec.name)}
            if meta.get("startDate"):
                entry["d"] = meta["startDate"]
            if tp == "photos":
                entry["e"] = photo_bodies.get(rec.name, "").strip()
            elif tp == "steam comment":
                entry["de"] = ""
            related[article_id][tp].append(entry)
            matched += 1

    out = {
        aid: {k: v for k, v in buckets.items() if v}
        for aid, buckets in related.items()
    }
    out = {aid: buckets for aid, buckets in out.items() if buckets}
    write_json_compact(out_dir / "related.json", out)
    print(f"[related] articles={len(out)} links={matched}")


# --- 5. Suggestions ---
def step_suggestions(records: dict[str, FolderRecord], out_dir: Path) -> None:
    result = {k: set() for k in SUGGEST_OBJECT_KEYS + SUGGEST_STRING_KEYS}
    for rec in records.values():
        meta = rec.meta
        if not meta:
            continue
        for key in SUGGEST_OBJECT_KEYS:
            for item in meta.get(key) or []:
                if isinstance(item, dict) and item.get("n"):
                    result[key].add(item["n"].strip())
        for key in SUGGEST_STRING_KEYS:
            for item in meta.get(key) or []:
                if isinstance(item, str) and item.strip():
                    result[key].add(item.strip())
        meta_type = meta.get("type")
        title = meta.get("title")
        if isinstance(title, str) and title.strip():
            for key, type_value in SUGGEST_TYPE_MAP.items():
                if meta_type == type_value:
                    result[key].add(title.strip())
    out = {k: sorted(v) for k, v in result.items()}
    write_json_compact(out_dir / "Suggestions.json", out)
    print("[suggestions]", {k: len(v) for k, v in out.items()})


# --- 6. Map Pins ---
def _normalize_date(s: str, kind: str = "start") -> str | None:
    if not s or not isinstance(s, str):
        return None
    parts = s.strip().split("-")
    if len(parts) != 3:
        return None
    try:
        y, m, d = int(parts[0]), int(parts[1]), int(parts[2])
    except ValueError:
        return None
    if y <= 0:
        return None
    if kind in ("start", "cu"):
        if m == 0:
            m = 1
        if d == 0:
            d = 1
    elif kind == "end":
        if m == 0:
            m = 12
        if d == 0:
            d = calendar.monthrange(y, m)[1]
    m = max(1, min(12, m))
    d = max(1, min(calendar.monthrange(y, m)[1], d))
    try:
        return datetime.date(y, m, d).isoformat()
    except Exception:
        return None


def _build_eras(remodels) -> list[dict]:
    raw = []
    if remodels and isinstance(remodels, list):
        for item in remodels:
            if not isinstance(item, dict):
                continue
            name = (item.get("n") or "").strip()
            if name not in TRACKED_REMODELS:
                continue
            raw_s = (item.get("s") or "").strip()
            date = "1992-01-01" if (name == "Concept Unification" and raw_s == "0000-00-00") else _normalize_date(raw_s, "cu")
            if date:
                raw.append({"n": name, "s": date})
    raw.sort(key=lambda e: e["s"])

    eras = []
    last_ptt_spp = None
    for idx, item in enumerate(raw):
        name = item["n"]
        if name == "SPT 1980's Remodel Program":
            pin = "spt80s_ptt" if last_ptt_spp == "ptt" else ("spt80s_spp" if last_ptt_spp == "spp" else "other")
        elif name == "Concept Unification":
            if last_ptt_spp == "spp":
                last_ptt_spp = "ptt"
                if not any(r["n"] == "SPT 1980's Remodel Program" for r in raw[idx + 1 :]):
                    eras.append({"s": item["s"], "pin": "spt80s_ptt"})
            continue
        else:
            pin = REMODEL_PIN_MAP.get(name, "other")
            if pin in ("ptt", "spp"):
                last_ptt_spp = pin
        eras.append({"s": item["s"], "pin": pin})
    return eras


def step_map_pins(records: dict[str, FolderRecord], out_dir: Path) -> None:
    locations = []
    with_eras = 0
    for rec in records.values():
        meta = rec.meta
        if not meta or (meta.get("type") or "").lower() != "locations":
            continue
        ll = meta.get("latitudeLongitude")
        if not ll or not isinstance(ll, list) or len(ll) < 2:
            continue
        try:
            lat, lon = float(ll[0]), float(ll[1])
        except (ValueError, TypeError):
            continue
        if abs(lat) < 1e-9 and abs(lon) < 1e-9:
            continue
        eras = _build_eras(meta.get("remodels"))
        if eras:
            with_eras += 1
        locations.append({
            "title": meta.get("title", rec.name),
            "p": rec.name,
            "coords": [lat, lon],
            "startDate": _normalize_date(meta.get("startDate", ""), "start") or "1970-01-01",
            "endDate": _normalize_date(meta.get("endDate", ""), "end") or "9999-12-31",
            "eras": eras,
        })
    write_json_compact(out_dir / "map_pins.json", {"locations": locations})
    print(f"[map_pins] locations={len(locations)} with_eras={with_eras}")


# --- 7. Inventory Index ---
def step_inventory_index(records: dict[str, FolderRecord], out_dir: Path) -> None:
    index = defaultdict(list)
    matched = 0
    for rec in records.values():
        meta = rec.meta
        if not meta or (meta.get("type") or "").lower() != "locations":
            continue
        title = meta.get("title", rec.name)
        for field in INVENTORY_FIELDS:
            for item in meta.get(field) or []:
                if not isinstance(item, dict):
                    continue
                n = (item.get("n") or "").strip()
                if not n:
                    continue
                entry = {"title": title, "p": rec.name, "field": field}
                for key in ("s", "e", "l", "desc", "st"):
                    val = item.get(key)
                    if val is not None and val != "":
                        entry[key] = val
                index[n].append(entry)
                matched += 1
    for n in index:
        index[n].sort(key=lambda e: (
            not e.get("s") or e["s"] == "0000-00-00" or e["s"].startswith("0000"),
            e.get("s", ""),
        ))
    write_json_compact(out_dir / "inventoryIndex.json", dict(index))
    print(f"[inventory] keys={len(index)} entries={matched}")


# --- 8. Extra Statistics ---
def step_extra_statistics(records: dict[str, FolderRecord], out_dir: Path) -> None:
    now_str = datetime.datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    ts = lambda t: datetime.datetime.fromtimestamp(t, tz=timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    contribs, articles = set(), 0
    ra, rp, rv = [], [], []

    for rec in records.values():
        meta = rec.meta
        if not meta:
            continue
        tp = (meta.get("type") or "").lower()
        for c in meta.get("contributors") or []:
            if c and isinstance(c, str):
                contribs.add(c.strip())
        cp = rec.path / "content.md"
        mt_base = max(rec.meta_mtime, cp.stat().st_mtime if cp.exists() else 0.0)
        if tp == "photos":
            rp.append({"p": rec.name, "t": meta.get("title", ""), "m": max(rec.photo_mtime, rec.meta_mtime)})
        elif tp == "videos":
            rv.append({"p": rec.name, "t": meta.get("title", ""), "m": mt_base})
        elif tp not in EXTRA_STATS_EXCLUDE:
            if cp.exists() and cp.stat().st_size > 0:
                articles += 1
            ra.append({"p": rec.name, "t": meta.get("title", ""), "m": mt_base})

    def top(lst):
        lst.sort(key=lambda x: -x["m"])
        return [{"p": e["p"], "t": e["t"], "m": ts(e["m"])} for e in lst[:30]]

    out = {
        "contributors": len(contribs),
        "articles": articles,
        "generated": now_str,
        "recent_articles": top(ra),
        "recent_photos": top(rp),
        "recent_videos": top(rv),
    }
    write_json_compact(out_dir / "ExtraStatistics.json", out)
    print(f"[stats] contributors={len(contribs)} articles={articles}")


# --- 9. Citation & Download Link Index (no favicon image fetching) ---
def step_citations(records: dict[str, FolderRecord], out_dir: Path) -> None:
    all_links, all_downloads, seen_downloads = set(), [], set()
    for rec in records.values():
        meta = rec.meta
        if not meta:
            continue
        for c in meta.get("citations") or []:
            if isinstance(c, str) and URL_RE.match(c.strip()):
                all_links.add(c.strip())
        page_title = (meta.get("title") or "").strip() or rec.name
        for dl in meta.get("downloadLinks") or []:
            if not isinstance(dl, dict):
                continue
            url = (dl.get("url") or "").strip()
            label = (dl.get("label") or "").strip()
            if not url or not URL_RE.match(url) or url in seen_downloads:
                continue
            seen_downloads.add(url)
            all_downloads.append({"url": url, "label": label or url, "page": rec.name, "pageTitle": page_title})

    write_json_compact(out_dir / "citation_links.json", sorted(all_links))
    write_json_compact(out_dir / "download_links.json", all_downloads)
    print(f"[citations] links={len(all_links)} downloads={len(all_downloads)}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--content-dir", type=Path, default=DEFAULT_CONTENT_DIR)
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_DIR)
    parser.add_argument("--workers", type=int, default=min(32, (os.cpu_count() or 4) * 2))
    parser.add_argument("--skip-network", action="store_true")
    parser.add_argument("--skip-lowphotos", action="store_true")
    args = parser.parse_args()

    out_dir = args.out_dir.resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    if not args.skip_network:
        step_discourse_news(out_dir)

    print(f"[ram] preloading {args.content_dir} with {args.workers} workers...")
    records = load_content_ram(args.content_dir, args.workers)
    print(f"[ram] loaded {len(records)} folder records")

    linker = step_article_linker(records, out_dir)
    step_search(records, out_dir, args.workers)
    step_related(records, linker, out_dir, args.workers)
    step_suggestions(records, out_dir)
    step_map_pins(records, out_dir)
    step_inventory_index(records, out_dir)
    step_extra_statistics(records, out_dir)
    step_citations(records, out_dir)


if __name__ == "__main__":
    main()
