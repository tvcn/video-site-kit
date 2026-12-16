#!/usr/bin/env python3
"""Validate every content Markdown frontmatter against site-kit/content-schema.json.

W1-1 gate. Runs at the start of build-all. Besides JSON Schema keywords it
checks cross-file invariants that a pure schema cannot express:

  * bilingual pairs: every translation_key has exactly one zh and one en file
  * ids are unique within a language
  * canonical_path language prefix matches lang
  * diagram file exists under content/
  * related ids resolve to an existing page id
  * review_due is not earlier than last_verified

Usage:
  python generator/audits/validate-content-schema.py              # validate repo
  python generator/audits/validate-content-schema.py --self-test  # also run 5 bad fixtures
  python generator/audits/validate-content-schema.py --root DIR   # validate another copy
"""
from __future__ import annotations

import argparse
import copy
import datetime
import json
import re
import sys
import tempfile
from collections import defaultdict
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
SCHEMA_PATH = ROOT / "site-kit" / "content-schema.json"
OUT = ROOT / "generator" / "audits" / "content-schema-audit.json"
FM = re.compile(r"^---\s*\n(.*?)\n---\s*\n", re.S)
SKIP_NAMES = {"README.md", "INDEX.md", "SOURCES.md"}
TYPES = {
    "object": dict, "array": list, "string": str, "boolean": bool,
    "integer": int, "number": (int, float), "null": type(None),
}


def _norm(value):
    """YAML dates become ISO strings so the schema can stay pure JSON."""
    if isinstance(value, (datetime.date, datetime.datetime)):
        return value.isoformat()[:10]
    if isinstance(value, list):
        return [_norm(v) for v in value]
    if isinstance(value, dict):
        return {k: _norm(v) for k, v in value.items()}
    return value


def validate(instance, schema, root_schema, pointer="$"):
    """Minimal draft 2020-12 subset validator (type/enum/pattern/format-free)."""
    errors: list[str] = []
    if "$ref" in schema:
        ref = schema["$ref"]
        if not ref.startswith("#/"):
            return [f"{pointer}: unsupported $ref {ref}"]
        target = root_schema
        for part in ref[2:].split("/"):
            target = target[part]
        return validate(instance, target, root_schema, pointer)
    expected = schema.get("type")
    if expected:
        py_type = TYPES[expected]
        if expected == "integer" and isinstance(instance, bool):
            errors.append(f"{pointer}: expected integer, got boolean")
        elif not isinstance(instance, py_type):
            errors.append(f"{pointer}: expected {expected}, got {type(instance).__name__}")
            return errors
    if "enum" in schema and instance not in schema["enum"]:
        errors.append(f"{pointer}: {instance!r} not in enum {schema['enum']}")
    if isinstance(instance, str):
        if "pattern" in schema and not re.search(schema["pattern"], instance):
            errors.append(f"{pointer}: {instance!r} does not match {schema['pattern']}")
        if "minLength" in schema and len(instance) < schema["minLength"]:
            errors.append(f"{pointer}: shorter than {schema['minLength']}")
        if "maxLength" in schema and len(instance) > schema["maxLength"]:
            errors.append(f"{pointer}: longer than {schema['maxLength']}")
    if isinstance(instance, int) and not isinstance(instance, bool):
        if "minimum" in schema and instance < schema["minimum"]:
            errors.append(f"{pointer}: below minimum {schema['minimum']}")
        if "maximum" in schema and instance > schema["maximum"]:
            errors.append(f"{pointer}: above maximum {schema['maximum']}")
    if isinstance(instance, list):
        if "minItems" in schema and len(instance) < schema["minItems"]:
            errors.append(f"{pointer}: fewer than {schema['minItems']} items")
        if schema.get("uniqueItems") and len({json.dumps(x, sort_keys=True) for x in instance}) != len(instance):
            errors.append(f"{pointer}: items are not unique")
        item_schema = schema.get("items")
        if item_schema:
            for i, item in enumerate(instance):
                errors += validate(item, item_schema, root_schema, f"{pointer}[{i}]")
    if isinstance(instance, dict):
        props = schema.get("properties", {})
        for key in schema.get("required", []):
            if key not in instance:
                errors.append(f"{pointer}: missing required property {key}")
        for key, value in instance.items():
            if key in props:
                errors += validate(value, props[key], root_schema, f"{pointer}.{key}")
            elif schema.get("additionalProperties") is False:
                errors.append(f"{pointer}: unknown property {key}")
    return errors


def load_schema(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def parse_records(content_dir: Path):
    records = []
    for path in sorted(content_dir.rglob("*.md")):
        if path.name in SKIP_NAMES:
            continue
        raw = path.read_text(encoding="utf-8").replace("\r\n", "\n")
        match = FM.match(raw)
        if not match:
            records.append({"__file__": path, "__error__": "missing frontmatter", "__meta__": {}})
            continue
        try:
            meta = yaml.safe_load(match.group(1)) or {}
        except yaml.YAMLError as exc:  # pragma: no cover - reported as data error
            records.append({"__file__": path, "__error__": f"invalid YAML: {exc}", "__meta__": {}})
            continue
        records.append({"__file__": path, "__meta__": _norm(meta)})
    return records


def validate_records(records, schema, root: Path):
    errors: list[str] = []
    warnings: list[str] = []
    content_dir = root / "content"
    ids_by_lang: dict[str, dict[str, str]] = {"zh": {}, "en": {}}
    pairs: dict[str, dict[str, str]] = defaultdict(dict)
    metas = []
    for rec in records:
        if "__error__" in rec:
            errors.append(f"{rec['__file__'].relative_to(root)}: {rec['__error__']}")
            continue
        meta = rec["__meta__"]
        rel = rec["__file__"].relative_to(root).as_posix()
        for err in validate(meta, schema, schema):
            errors.append(f"{rel}: {err}")
        metas.append((rel, meta))
        lang = meta.get("lang")
        if lang in ids_by_lang and isinstance(meta.get("id"), str):
            cid = meta["id"]
            if cid in ids_by_lang[lang]:
                errors.append(f"{rel}: duplicate id {cid} in {lang} (also {ids_by_lang[lang][cid]})")
            else:
                ids_by_lang[lang][cid] = rel
        key = meta.get("translation_key")
        if isinstance(key, str):
            if lang in pairs[key]:
                errors.append(f"{rel}: translation_key {key} repeated for {lang}")
            pairs[key][lang] = rel
    all_ids = set(ids_by_lang["zh"]) | set(ids_by_lang["en"])
    for key, langs in pairs.items():
        if set(langs) != {"zh", "en"}:
            errors.append(f"translation_key {key}: expected zh+en pair, got {sorted(langs)}")
    for rel, meta in metas:
        lang = meta.get("lang")
        cp = meta.get("canonical_path", "")
        if lang == "en" and isinstance(cp, str) and not cp.startswith("/en/"):
            errors.append(f"{rel}: en canonical_path must start with /en/ ({cp})")
        if lang == "zh" and isinstance(cp, str) and cp.startswith("/en/"):
            errors.append(f"{rel}: zh canonical_path must not start with /en/ ({cp})")
        diagram = meta.get("diagram")
        if isinstance(diagram, str) and not (content_dir / diagram.lstrip("/")).exists():
            errors.append(f"{rel}: diagram not found {diagram}")
        for rid in meta.get("related", []) or []:
            if rid not in all_ids:
                errors.append(f"{rel}: related id not found {rid}")
        lv, rd = meta.get("last_verified"), meta.get("review_due")
        if isinstance(lv, str) and isinstance(rd, str) and re.match(r"^\d{4}-\d{2}-\d{2}$", lv) and re.match(r"^\d{4}-\d{2}-\d{2}$", rd) and rd < lv:
            errors.append(f"{rel}: review_due {rd} earlier than last_verified {lv}")
        if "cover" in meta:
            errors.append(f"{rel}: deprecated cover field present (use diagram)")
    return errors, warnings


def negative_fixtures(schema: dict) -> list[tuple[str, dict, str]]:
    """Five bad frontmatter samples that the schema must reject (W1-1 acceptance)."""
    base = {
        "id": "story.example.sample", "site": "story", "type": "article", "lang": "zh",
        "route_role": "core", "translation_key": "story.example.sample",
        "translation_status": "source", "title": "示例标题够长", "summary": "这是一段足够长的示例摘要，用来通过最小长度校验。",
        "slug": "sample", "canonical_site": "story", "canonical_path": "/article/sample/",
        "status": "published", "diagram": "/images/diagrams/zh/sample.svg",
        "diagram_alt": "示例图说明文字", "diagram_caption": "示例图注说明看哪里以及据此做什么。",
        "difficulty": "beginner", "stage": "field-note", "format": "handbook",
        "authors": ["TVCN"], "last_verified": "2026-12-01", "review_due": "2027-06-01",
        "related": [], "source_kind": "sourced",
    }
    fixtures = []
    f = copy.deepcopy(base); f.pop("title"); fixtures.append(("missing required title", f, "missing required property title"))
    f = copy.deepcopy(base); f["type"] = "video"; fixtures.append(("invalid enum type", f, "not in enum"))
    f = copy.deepcopy(base); f["last_verified"] = "2026/12/01"; fixtures.append(("non-ISO date", f, "does not match"))
    f = copy.deepcopy(base); f["cover"] = "/images/nope.webp"; fixtures.append(("deprecated cover field", f, "unknown property cover"))
    f = copy.deepcopy(base); f["sources"] = ["bad-source"]; fixtures.append(("bad source id", f, "does not match"))
    return fixtures


def run_self_test(schema: dict) -> list[str]:
    failures = []
    for name, meta, expected in negative_fixtures(schema):
        errs = validate(meta, schema, schema)
        if not any(expected in e for e in errs):
            failures.append(f"self-test '{name}': expected error containing {expected!r}, got {errs}")
    return failures


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", default=str(ROOT))
    parser.add_argument("--self-test", action="store_true")
    parser.add_argument("--out", default="")
    args = parser.parse_args()
    root = Path(args.root).resolve()
    schema = load_schema(root / "site-kit" / "content-schema.json")
    records = parse_records(root / "content")
    errors, warnings = validate_records(records, schema, root)
    self_test_failures = run_self_test(schema) if args.self_test else []
    errors += self_test_failures
    report = {
        "audited_at": datetime.date.today().isoformat(),
        "schema": "site-kit/content-schema.json",
        "files": len(records),
        "errors": errors,
        "warnings": warnings,
        "self_test": {"ran": args.self_test, "failures": self_test_failures},
    }
    out_path = Path(args.out) if args.out else (root / "generator" / "audits" / "content-schema-audit.json")
    out_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"files": len(records), "errors": len(errors), "self_test": len(self_test_failures)}, ensure_ascii=False))
    for err in errors[:40]:
        print("ERROR:", err)
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())