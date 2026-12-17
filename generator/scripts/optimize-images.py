#!/usr/bin/env python3
"""V4-33: keep served images <=200 KiB and fill missing img dimensions.
Runs on out/ after assemble/postprocess-ai, before audits and manifest.
"""
import hashlib
import io
import json
import os
import re
import shutil
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "out")
LIMIT = 200 * 1024
CACHE_DIR = os.path.join(ROOT, "generator", "cache", "opt-images")
IMG_EXT = (".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif")


def file_sha(path):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def cache_path(sha, ext):
    return os.path.join(CACHE_DIR, f"{sha}{ext.lower()}")


def optimize_image(path):
    before = os.path.getsize(path)
    if before <= LIMIT:
        return None
    ext = os.path.splitext(path)[1].lower()
    sha = file_sha(path)
    cached = cache_path(sha, ext)
    if os.path.isfile(cached) and os.path.getsize(cached) < before:
        os.makedirs(CACHE_DIR, exist_ok=True)
        with open(cached, "rb") as src, open(path, "wb") as dst:
            shutil.copyfileobj(src, dst)
        return {"path": os.path.relpath(path, ROOT).replace(os.sep, "/"), "before": before, "after": os.path.getsize(cached), "cached": True}
    try:
        im = Image.open(path)
        im.load()
    except Exception as exc:  # pragma: no cover - corrupted asset
        return {"path": path, "error": str(exc)}
    orig_size = im.size
    if im.mode in ("RGBA", "LA") and ext in (".jpg", ".jpeg"):
        im = im.convert("RGB")
    changed = False
    # Resize oversized dimensions if needed (long edge cap 1600 for photos).
    if ext in (".webp", ".jpg", ".jpeg") and max(im.size) > 1600:
        im.thumbnail((1600, 1600), Image.LANCZOS)
        changed = True
    buf = io.BytesIO()
    if ext == ".webp":
        for q in (82, 78, 74, 70, 66, 62, 58):
            buf.seek(0)
            buf.truncate()
            im.save(buf, "WEBP", quality=q, method=6)
            if buf.tell() <= LIMIT:
                break
        while buf.tell() > LIMIT and min(im.size) > 420:
            # Last resort: step down dimensions until the file fits the budget.
            w, h = im.size
            im = im.resize((int(w * 0.85), int(h * 0.85)), Image.LANCZOS)
            changed = True
            buf.seek(0)
            buf.truncate()
            im.save(buf, "WEBP", quality=64, method=6)
        data = buf.getvalue()
    elif ext in (".jpg", ".jpeg"):
        for q in (82, 78, 74, 70, 65):
            buf.seek(0)
            buf.truncate()
            im.save(buf, "JPEG", quality=q, optimize=True, progressive=True)
            if buf.tell() <= LIMIT:
                break
        data = buf.getvalue()
    elif ext == ".png":
        # OG covers are flat graphics: quantize to an adaptive palette first.
        best = None
        for colors in (128, 96, 64):
            q = im.convert("RGB").quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
            b = io.BytesIO()
            q.save(b, "PNG", optimize=True)
            if b.tell() <= LIMIT:
                best = b.getvalue()
                break
            if best is None or b.tell() < len(best):
                best = b.getvalue()
        data = best
    else:
        return None
    if len(data) < before:
        with open(path, "wb") as fh:
            fh.write(data)
        os.makedirs(CACHE_DIR, exist_ok=True)
        with open(cached, "wb") as fh:
            fh.write(data)
        return {"path": os.path.relpath(path, ROOT).replace(os.sep, "/"), "before": before, "after": len(data), "size": list(orig_size), "changed": changed}
    return None


def walk_images():
    targets = []
    for base, _, files in os.walk(OUT):
        for name in files:
            if name.lower().endswith(IMG_EXT):
                full = os.path.join(base, name)
                if os.path.getsize(full) > LIMIT:
                    targets.append(full)
    if not targets:
        return []
    try:
        from concurrent.futures import ProcessPoolExecutor
        workers = min(8, os.cpu_count() or 2)
        with ProcessPoolExecutor(max_workers=workers) as ex:
            results = [r for r in ex.map(optimize_image, targets) if r]
    except Exception as exc:
        results = [r for r in (optimize_image(p) for p in targets) if r]
    return results


IMG_RE = re.compile(r"<img\b[^>]*>", re.I)


def parse_dimensions(path):
    try:
        with Image.open(path) as im:
            return im.size
    except Exception:
        pass
    if path.lower().endswith('.svg'):
        try:
            with open(path, 'r', encoding='utf-8', errors='ignore') as fh:
                head = fh.read(600)
            w = re.search(r'<svg[^>]*\bwidth="([0-9.]+)', head)
            h = re.search(r'<svg[^>]*\bheight="([0-9.]+)', head)
            if w and h:
                return (int(float(w.group(1))), int(float(h.group(1))))
            vb = re.search(r'viewBox="\s*[-0-9.]+[ ,]+[-0-9.]+[ ,]+([0-9.]+)[ ,]+([0-9.]+)', head)
            if vb:
                return (int(float(vb.group(1))), int(float(vb.group(2))))
        except Exception:
            return None
    return None


def fix_html():
    import time
    fixed_files = 0
    fixed_tags = 0
    missing = []
    t_read = t_sub = t_write = 0.0
    for base, _, files in os.walk(OUT):
        for name in files:
            if not name.endswith(".html"):
                continue
            path = os.path.join(base, name)
            site_root = os.path.join(OUT, os.path.relpath(path, OUT).split(os.sep)[0])
            _t = time.time()
            with open(path, "r", encoding="utf-8") as fh:
                html = fh.read()
            t_read += time.time() - _t
            if "<img" not in html:
                continue

            def repl(m):
                nonlocal fixed_tags
                tag = m.group(0)
                src_m = re.search(r'\bsrc="([^"]+)"', tag)
                if not src_m:
                    return tag
                src = src_m.group(1).split("?")[0].split("#")[0]
                if src.startswith(("http://", "https://", "data:", "//")):
                    return tag
                if src.startswith("/"):
                    candidate = os.path.normpath(os.path.join(site_root, src.lstrip("/")))
                else:
                    candidate = os.path.normpath(os.path.join(base, src))
                if not candidate.startswith(OUT) or not os.path.isfile(candidate):
                    if os.path.relpath(path, OUT).replace(os.sep, "/") not in missing:
                        missing.append(os.path.relpath(path, OUT).replace(os.sep, "/"))
                    return tag
                new = tag
                has_w = re.search(r"\bwidth=", new)
                has_h = re.search(r"\bheight=", new)
                if not has_w or not has_h:
                    dims = parse_dimensions(candidate)
                    if dims:
                        w, h = dims
                        if not has_w:
                            new = new[:-1] + f' width="{w}"' + ">"
                        if not has_h:
                            new = new[:-1] + f' height="{h}"' + ">"
                if not re.search(r"\bloading=", new):
                    new = new[:-1] + ' loading="lazy"' + ">"
                if not re.search(r"\bdecoding=", new):
                    new = new[:-1] + ' decoding="async"' + ">"
                if new != tag:
                    fixed_tags += 1
                return new

            _t = time.time()
            new_html = IMG_RE.sub(repl, html)
            t_sub += time.time() - _t
            if new_html != html:
                _t = time.time()
                with open(path, "w", encoding="utf-8", newline="") as fh:
                    fh.write(new_html)
                t_write += time.time() - _t
                fixed_files += 1
    return {"files": fixed_files, "tags": fixed_tags, "unresolved": len(missing), "unresolved_sample": missing[:10], "seconds": {"read": round(t_read, 2), "sub": round(t_sub, 2), "write": round(t_write, 2)}}


def main():
    imgs = walk_images()
    # HTML attribute backfill lives in generator/scripts/fix-html-images.mjs
    # (one fast Node pass); this script only enforces the 200 KiB raster budget.
    html = {"skipped": "handled by fix-html-images.mjs"}
    report = {
        "generated_at": __import__("datetime").datetime.now(__import__("datetime").timezone.utc).isoformat(),
        "limit_bytes": LIMIT,
        "optimized_images": len(imgs),
        "optimized": imgs[:60],
        "html": html,
    }
    os.makedirs(os.path.join(ROOT, "generator", "audits"), exist_ok=True)
    with open(os.path.join(ROOT, "generator", "audits", "image-optimize.json"), "w", encoding="utf-8") as fh:
        json.dump(report, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
    print(json.dumps({"optimized_images": len(imgs), "html": html}, ensure_ascii=False))


if __name__ == "__main__":
    main()