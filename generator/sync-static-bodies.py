#!/usr/bin/env python3
"""Sync every Markdown body into generator/data/static-articles-data.json.

The static builder reads `html` fragments from this JSON, not from
content/.  Earlier V1.1 work edited the Markdown bodies but only patched the
source asides in the JSON, so a rebuild would have shipped old bodies.  This
pass replaces each fragment's <article class="article-body"> with the current
Markdown, keeps the existing hero/diagram/credit, and replaces the old source
aside with the current visible source block.
"""
from __future__ import annotations

import html as html_mod
import json
import re
from pathlib import Path
import os

import markdown
import yaml

ROOT = Path(os.environ.get("TVCN_ROOT") or Path(__file__).resolve().parents[1]).resolve()
DATA_PATH = ROOT / "generator" / "data" / "static-articles-data.json"
INDEX_PATH = ROOT / "content" / "index.json"
LOG_PATH = ROOT / "generator" / "data" / "sync-static-bodies.json"

FM = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.S)
ARTICLE = re.compile(r'(<article class="article-body">)(.*?)(</article>)', re.S)
SECTION_BODY = re.compile(r'(<section class="article-body">)(.*?)(</section>)', re.S)
ASIDE = re.compile(r'<aside class="article-sources[^"]*"[^>]*>.*?</aside>', re.S)
CHECK = re.compile(r'<div class="check-box[^"]*">.*?</div>', re.S)
BODY_OPEN = re.compile(r'<(article|section) class="article-body">')
BOUNDARY = re.compile(r'<section>\s*<h2[^>]*>\s*(?:边界|Boundary)\s*</h2>.*?</section>\s*', re.S)
DIAGRAM = re.compile(r"<!-- DIAGRAM_START -->.*?<!-- DIAGRAM_END -->", re.S)
OUTER_SECTION = re.compile(r'<section[^>]*>\s*<h2[^>]*>(?P<h>.*?)</h2>.*?</section>\s*', re.S)
H2 = re.compile(r'<h2[^>]*>(.*?)</h2>', re.S)
SOURCES_START = "<!-- SOURCES_START -->"
SOURCES_END = "<!-- SOURCES_END -->"


def render(md_text: str) -> str:
    html = markdown.markdown(md_text, extensions=["extra", "sane_lists"])
    # Markdown tables are emitted as bare <table>. Wrap them so wide tables
    # scroll horizontally on narrow screens instead of overflowing the page.
    html = re.sub(r"<table>", '<div class="table-scroll"><table class="data-table">', html)
    html = html.replace("</table>", "</table></div>")
    # Column headers must expose their scope to assistive technology.
    html = re.sub(r"<th>", '<th scope="col">', html)
    # Turn editorial checklist items ("- [ ] ...") into real, persistent checkboxes.
    def _check_item(m):
        body = m.group(1)
        return (f'<li class="check-item"><label><input type="checkbox" class="check-input" data-check> '
                f'<span>{body}</span></label></li>')
    html = re.sub(r"<li>\[ \]\s*(.*?)</li>", _check_item, html, flags=re.S)
    return html


def split_body(text: str) -> tuple[str, str]:
    body = text
    if SOURCES_START in body:
        body, tail = body.split(SOURCES_START, 1)
        source = tail.split(SOURCES_END, 1)[0] if SOURCES_END in tail else tail
        return body.strip(), source.strip()
    return body.strip(), ""


def source_aside(raw_md: str, kind: str, lang: str) -> str:
    if not raw_md:
        return ""
    zh = lang == "zh"
    heading = "经验说明 / Experience note" if kind == "experience" else ("来源 / Sources" if zh else "Sources / 来源")
    intro = ("本页把现场判断和公开资料分开；没有外部来源时只写经验边界。"
             if zh else "This page separates field judgement from public references; where there is no external source, it states the field limits.")
    body = render(raw_md)
    return (f'<aside class="article-sources" data-source-kind="{kind}">\n'
            f'<div class="article-credit-head"><p class="eyebrow">{heading}</p><span class="mono">{"无外部引用" if kind == "experience" and zh else "No external citation" if kind == "experience" else "公开来源与现场复核" if zh else "Public references and field review"}</span></div>\n'
            f'<p class="source-types">{intro}</p>\n{body}</aside>')


def body_span(fragment: str):
    """返回正文容器的 (start, end)；section 容器按嵌套深度配对。"""
    m = BODY_OPEN.search(fragment)
    if not m:
        return None
    if m.group(1) == "article":
        end = fragment.find("</article>", m.end())
        return (m.start(), end + len("</article>")) if end >= 0 else None
    depth = 1
    pos = m.end()
    for tag in re.finditer(r"<section\b[^>]*>|</section>", fragment[m.end():]):
        depth += 1 if tag.group(0).startswith("<section") else -1
        if depth == 0:
            end = m.end() + tag.end()
            return (m.start(), end)
    return None


def dedupe_boundary(fragment: str) -> tuple[str, bool]:
    """正文已有同名小节时，删掉正文外的旧壳副本（边界与 v11 追加段）。"""
    span = body_span(fragment)
    if not span:
        return fragment, False
    start, stop = span
    body = fragment[fragment.index(">", start) + 1: stop]
    body = re.sub(r"</(?:article|section)>\s*$", "", body)
    heads = {strip_tags(x).strip() for x in H2.findall(body)}
    if not heads:
        return fragment, False
    removed = 0

    def clean(part: str) -> str:
        nonlocal removed

        def repl(mm):
            nonlocal removed
            if strip_tags(mm.group("h")).strip() in heads:
                removed += 1
                return ""
            return mm.group(0)

        part = OUTER_SECTION.sub(repl, part)
        # aside / related 里的标题是壳自己的，不能动；只清理正文外的裸 <h2> 段。
        guards = list(re.finditer(r'<aside[\s\S]*?</aside>|<div class="related">[\s\S]*?</div>', part))
        segments, cursor = [], 0
        for g in guards:
            segments.append((cursor, g.start()))
            cursor = g.end()
        segments.append((cursor, len(part)))
        pieces = []
        for s, e in segments:
            chunk = part[s:e]
            hits = [m for m in H2.finditer(chunk) if strip_tags(m.group(1)).strip() in heads]
            for m in reversed(hits):
                end = len(chunk)
                for nxt in re.finditer(r"<h2[\s>]", chunk[m.end():]):
                    end = m.end() + nxt.start()
                    break
                chunk = chunk[: m.start()] + chunk[end:]
                removed += 1
            pieces.append(chunk)
        out, cursor = "", 0
        for (s, e), piece in zip(segments, pieces):
            out += part[cursor:s] + piece
            cursor = e
        return out + part[cursor:]

    head = clean(fragment[:start])
    tail = clean(fragment[stop:])
    return head + fragment[start:stop] + tail, removed > 0


def drop_extra_bodies(fragment: str) -> tuple[str, int]:
    """旧壳里可能有两个 article-body：保留刚写入的第一个，删掉后面遗留的整块。"""
    opens = [m for m in re.finditer(r'<article class="article-body">', fragment)]
    if len(opens) < 2:
        return fragment, 0
    removed = 0
    out = fragment
    while True:
        opens = [m for m in re.finditer(r'<article class="article-body">', out)]
        if len(opens) < 2:
            break
        start = opens[1].start()
        close = out.find("</article>", start)
        if close < 0:
            break
        out = out[:start] + out[close + len("</article>"):]
        removed += 1
    return out, removed


def drop_legacy_shell_diagram(fragment: str) -> tuple[str, bool]:
    """新版正文已有媒体 ID 图解时，不再展示正文外可能过时的旧结构图。"""
    span = body_span(fragment)
    if not span:
        return fragment, False
    start, stop = span
    if "data-media-id=" not in fragment[start:stop]:
        return fragment, False
    pattern = re.compile(r'<figure class="diagram"[^>]*>.*?</figure>\s*', re.S)
    head, head_count = pattern.subn("", fragment[:start])
    tail, tail_count = pattern.subn("", fragment[stop:])
    return head + fragment[start:stop] + tail, bool(head_count + tail_count)


def sync_article_credit(fragment: str, meta: dict) -> str:
    match = re.search(r'<aside class="article-credit">.*?</aside>', fragment, re.S)
    if not match:
        return fragment
    aside = match.group(0)
    verified = str(meta.get("last_verified") or "").strip()
    if verified:
        aside = re.sub(r'(<div class="article-credit-head">.*?<span class="mono">).*?(</span>)', rf'\g<1>{verified}\2', aside, count=1, flags=re.S)
    failures = str(meta.get("known_failures") or "").strip()
    if failures:
        aside = re.sub(r'(<div><b>(?:已知失败|Known failures|Known failure|KNOWN FAILURE)</b><p>).*?(</p></div>)', lambda m: m.group(1) + html_mod.escape(failures) + m.group(2), aside, count=1, flags=re.S)
    return fragment[:match.start()] + aside + fragment[match.end():]


def localize_cover_asset(fragment: str, image: str, lang: str) -> tuple[str, str]:
    if lang != "en" or not image:
        return fragment, image
    source = Path(image)
    localized = source.with_name(f"{source.stem}-en{source.suffix}")
    if not (ROOT / "assets" / "notes" / localized.name).exists():
        return fragment, image
    fragment = fragment.replace(f'src="{image}"', f'src="{localized.as_posix()}"')
    return fragment, localized.as_posix()


def strip_tags(text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", text or "")).strip()


def new_cache_entry(item: dict, meta: dict, index_by_key: dict, domain_by_site: dict) -> dict:
    """Build a minimal renderable shell for a new Markdown page (no JSON edit needed)."""
    lang = item["lang"]
    zh = lang == "zh"
    title = str(meta.get("title") or item.get("title") or "").strip()
    summary = str(meta.get("summary") or item.get("summary") or "").strip()
    site_names_zh = {"main": "主站", "story": "故事", "shoot": "拍摄", "post": "后期", "animation": "动画", "formats": "片型", "tools": "工具", "context": "语境"}
    site_names_en = {"main": "Main", "story": "Story", "shoot": "Shooting", "post": "Post", "animation": "Animation", "formats": "Formats", "tools": "Tools", "context": "Context"}
    type_names_zh = {"article": "指南", "tool": "工具", "template": "模板", "case": "案例", "path": "学习路径", "playbook": "演练", "history": "历史", "literacy": "素养"}
    type_names_en = {"article": "Guide", "tool": "Tool", "template": "Template", "case": "Case", "path": "Learning path", "playbook": "Playbook", "history": "History", "literacy": "Literacy"}
    site_id = item["site"]
    typ = str(meta.get("type") or item.get("type") or "article")
    site_label = site_names_zh.get(site_id, site_id) if zh else site_names_en.get(site_id, site_id)
    type_label = type_names_zh.get(typ, typ) if zh else type_names_en.get(typ, typ)
    kicker = f"{site_label} / {type_label}"
    difficulty_zh = {"beginner": "入门", "intermediate": "进阶", "advanced": "高级"}
    difficulty_en = {"beginner": "beginner", "intermediate": "intermediate", "advanced": "advanced"}
    diff = str(meta.get("difficulty") or "beginner")
    stage = str(meta.get("stage") or typ)
    meta_line = f"{site_label} · {stage} · {difficulty_zh.get(diff, diff)}" if zh else f"{site_label} · {stage} · {difficulty_en.get(diff, diff)}"
    author = (meta.get("authors") or ["TVCN 编辑部" if zh else "TVCN editors"])[0]
    diagram = str(meta.get("diagram") or "").strip()
    image = ""
    if diagram:
        stem = Path(diagram).stem
        candidates = [f"assets/notes/{stem}.svg", f"assets/notes/{stem}-en.svg", f"assets/notes/{stem}-en-en.svg"]
        for c in candidates:
            if (ROOT / c).exists():
                image = c
                break
    if not image:
        image = "assets/og-cover.jpg"
    rel_links = []
    for rid in (meta.get("related") or [])[:6]:
        target = index_by_key.get((str(rid), lang))
        if not target:
            continue
        slug = target["slug"]
        site = target["site"]
        domain = domain_by_site.get(site, f"{site}.tvcn.org")
        if zh:
            href = f"/article/{slug}/" if site == "main" else f"https://{domain}/article/{slug}/"
        else:
            href = f"/en/article/{slug}/" if site == "main" else f"https://{domain}/en/article/{slug}/"
        rel_links.append(f'<a href="{html_mod.escape(href, quote=True)}">{html_mod.escape(target.get("title") or slug)}</a>')
    arrow = ' <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"></path></svg>'
    related = ('<div class="related">' + ''.join(a + arrow for a in rel_links) + '</div>') if rel_links else ''
    verified = str(meta.get("last_verified") or "2026-12-16")
    if zh:
        crumb, crumb_site = "首页", site_label
        nature = "TVCN 编辑内容；经验说明只覆盖页内注明条件，不替代实测。"
        limits = "方法与参数以页内来源块和原页为准。"
        alt = f"{title} 编辑封面"
        cap1, cap2 = "这是为这一页画的编辑封面，不是实拍。", "TVCN 图解"
        edited = "编辑 2026-12"
    else:
        crumb, crumb_site = "Home", site_label
        nature = "TVCN editorial content; experience notes cover only the stated conditions and do not replace field testing."
        limits = "Methods and values follow the page source block and original references."
        alt = f"{title} editorial cover"
        cap1, cap2 = "This editorial cover was drawn for this page; it is not a photograph.", "TVCN diagram"
        edited = "Edited 2026-12"
    html = (f'<div class="wrap" data-content-v2="1">\n'
            f'<div class="breadcrumbs"><a href="#/">{crumb}</a><span>/</span><a href="#/site/{site_id}">{crumb_site}</a><span>/</span><span>{html_mod.escape(title)}</span></div>\n'
            f'<header class="article-hero"><p class="eyebrow">{kicker}</p><h1>{html_mod.escape(title)}</h1><p>{html_mod.escape(summary)}</p>'
            f'<div class="article-meta"><span>{meta_line}</span><span>{html_mod.escape(str(author))}</span><span>{edited}</span></div></header>\n'
            f'<figure class="article-media"><img src="{image}" alt="{html_mod.escape(alt, quote=True)}" loading="lazy" decoding="async">'
            f'<figcaption><span>{cap1}</span><span class="mono">{cap2}</span></figcaption></figure>\n'
            f'<article class="article-body"></article>\n'
            f'<aside class="article-credit"><div class="article-credit-head"><p class="eyebrow">{"作者与演练说明" if zh else "Author and exercise note"}</p><span class="mono">{verified}</span></div>'
            f'<div class="article-credit-grid"><div><b>{"作者" if zh else "Author"}</b><p>{html_mod.escape(str(author))}</p></div>'
            f'<div><b>{"性质" if zh else "Nature"}</b><p>{nature}</p></div>'
            f'<div><b>{"限制" if zh else "Limits"}</b><p>{limits}</p></div></div></aside>\n'
            f'{related}\n</div>')
    return {"id": item["slug"], "site": item["site"], "title": title, "kicker": kicker,
            "summary": summary, "meta": meta_line, "image": image, "html": html}


def main() -> int:
    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    index = json.loads(INDEX_PATH.read_text(encoding="utf-8"))
    maps = {
        "zh": {(x["site"], x["id"]): x for x in data["zh"]},
        "en": {(x["site"], x["id"]): x for x in data["en"]},
    }
    index_by_key = {(x["translation_key"], x["lang"]): x for x in index["items"]}
    domain_by_site = {s["id"]: s.get("domain", f"{s['id']}.tvcn.org") for s in data.get("sites", [])}
    log = {"pages": 0, "missing": [], "with_source": 0, "without_source": 0, "diagram_removed": 0}
    for item in index["items"]:
        if item.get("status") != "published":
            continue
        path = ROOT / "content" / item["file"]
        text = path.read_text(encoding="utf-8")
        m = FM.match(text)
        if not m:
            continue
        meta = yaml.safe_load(m.group(1)) or {}
        body_md, source_md = split_body(text[m.end():])
        lang = item["lang"]
        entry = maps[lang].get((item["site"], item["slug"]))
        if not entry or not entry.get("html"):
            entry = new_cache_entry(item, meta, index_by_key, domain_by_site)
            data[lang].append(entry)
            maps[lang][(item["site"], item["slug"])] = entry
            log["created"] = log.get("created", 0) + 1
        source_html = source_aside(source_md, str(meta.get("source_kind") or "experience"), lang)
        old = entry["html"]
        old_article = ARTICLE.search(old)
        body_html = render(body_md)

        def rewrite_diagram(match):
            diagram_lang, filename = match.group(1), match.group(2)
            source = Path(filename)
            suffix = "-en" if diagram_lang == "en" else ""
            extension = source.suffix
            svg_target = ROOT / "assets" / "notes" / f"{source.stem}{suffix}.svg"
            if extension.lower() != ".svg" and svg_target.exists():
                extension = ".svg"
            asset_name = f"{source.stem}{suffix}{extension}"
            asset_prefix = "../../../assets/notes/" if diagram_lang == "en" else "../../assets/notes/"
            return f'src="{asset_prefix}{asset_name}"'

        body_html = re.sub(r'src="/images/diagrams/(zh|en)/([^"]+)"', rewrite_diagram, body_html)
        if 'data-media-id=' not in body_html:
            old_body = old_article.group(2) if old_article else ""
            old_figures = re.findall(r'<figure class="[^"]*diagram[^"]*">.*?</figure>', old_body, re.S)
            if '<figure class="diagram">' in old:
                body_html2 = DIAGRAM.sub("", body_html).strip()
                if body_html2 != body_html:
                    log["diagram_removed"] += 1
                body_html = body_html2
            if old_figures:
                body_html = re.sub(r'<figure class="[^"]*diagram[^"]*">.*?</figure>', '', body_html, flags=re.S).rstrip()
                body_html += "\n" + "\n".join(old_figures)
                log["figures_preserved"] = log.get("figures_preserved", 0) + len(old_figures)
        if ARTICLE.search(old):
            old = ARTICLE.sub(lambda mm: mm.group(1) + body_html + mm.group(3), old, count=1)
        elif SECTION_BODY.search(old):
            old = SECTION_BODY.sub(lambda mm: mm.group(1) + body_html + mm.group(3), old, count=1)
        elif '<article class="article-body">' in old:
            # A few legacy fragments (the ten composite cases, first-film and
            # fov) never closed the <article> tag. Replace up to the related
            # block and close it here.
            start = old.find('<article class="article-body">') + len('<article class="article-body">')
            end = old.find('<div class="related">', start)
            if end < 0:
                continue
            old = old[:start] + body_html + "</article>\n" + old[end:]
        else:
            continue
        old = CHECK.sub("", old)
        old = ASIDE.sub("", old)
        if source_html:
            log["with_source"] += 1
            if '<div class="related">' in old:
                # 固定插入点前的空白，避免每次构建多出一行空行。
                old = re.sub(r"\s*<div class=\"related\">", lambda mm: f'\n{source_html}\n<div class="related">', old, count=1)
            else:
                # insert before the final closing wrapper div
                old = old.rstrip()
                if old.endswith("</div>"):
                    old = old[: -len("</div>")].rstrip() + "\n" + source_html + "\n</div>"
                else:
                    old += "\n" + source_html
        else:
            log["without_source"] += 1
        old, deduped = dedupe_boundary(old)
        if deduped:
            log["boundary_deduped"] = log.get("boundary_deduped", 0) + 1
        old, extra = drop_extra_bodies(old)
        if extra:
            log["extra_bodies_removed"] = log.get("extra_bodies_removed", 0) + extra
        old, legacy_diagram = drop_legacy_shell_diagram(old)
        if legacy_diagram:
            log["legacy_shell_diagrams_removed"] = log.get("legacy_shell_diagrams_removed", 0) + 1
        old = sync_article_credit(old, meta)
        old, entry["image"] = localize_cover_asset(old, str(entry.get("image") or ""), lang)
        if lang == "en" and ("\u201c" in old or "\u201d" in old):
            # Historical English title quotes baked into related-nav / intent notes.
            # Protect HTML tags (ASCII " would break attributes), replace in text only.
            def _fix_tag(mm):
                return mm.group(0).replace("\u201c", "&quot;").replace("\u201d", "&quot;")
            old = re.sub(r"<[^>]*>", _fix_tag, old, flags=re.S)
            old = old.replace("\u201c", '"').replace("\u201d", '"')
        entry["html"] = old
        title = str(meta.get("title") or "").strip()
        if title:
            entry["title"] = title
        summary = str(meta.get("summary") or "").strip()
        if summary:
            entry["summary"] = summary
        log["pages"] += 1
    data["meta"]["articles"] = sum(1 for item in index["items"] if item.get("lang") == "zh")
    data["meta"]["deep_pairs"] = sum(1 for item in index["items"] if item.get("lang") == "zh" and item.get("depth") == "deep")
    data["meta"]["documents"] = len(index["items"])
    data["meta"]["deep"] = data["meta"]["deep_pairs"]
    data["meta"]["generated"] = "2026-11-28"
    DATA_PATH.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    LOG_PATH.write_text(json.dumps(log, ensure_ascii=False, indent=2), encoding="utf-8")
    print("synced", log["pages"], "pages; source", log["with_source"], "diagram removed", log["diagram_removed"],
          "boundary deduped", log.get("boundary_deduped", 0), "missing", len(log["missing"]))
    return 0 if not log["missing"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
