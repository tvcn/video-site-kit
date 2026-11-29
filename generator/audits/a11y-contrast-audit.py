#!/usr/bin/env python3
"""WCAG contrast audit for TVCN theme tokens.

Checks the key foreground/background pairs defined in site-kit/assets/article.css
for both light and dark themes. Text pairs must reach 4.5:1 (normal text) or
3:1 (large text / UI accents). Emits a JSON inventory and exits non-zero when a
required pair falls below its threshold, so it can gate builds.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CSS = ROOT / "site-kit" / "assets" / "article.css"
OUT = ROOT / "generator" / "audits" / "a11y-contrast.json"

# (name, foreground token, background token, required ratio, note)
PAIRS = [
    ("body text / background", "ink", "bg", 4.5, "normal text"),
    ("body text / surface", "ink", "surface", 4.5, "normal text on cards"),
    ("muted text / background", "muted", "bg", 4.5, "metadata, captions"),
    ("muted text / surface", "muted", "surface", 4.5, "metadata on cards"),
    ("accent text / background", "accent", "bg", 4.5, "links in body copy"),
    ("accent text / surface", "accent", "surface", 4.5, "links on cards"),
    ("on-accent / accent", "on-accent", "accent", 4.5, "button label"),
    ("teal text / background", "teal", "bg", 4.5, "secondary links"),
    # --gold is only used for SVG diagram fills (.dg-gold), a non-text graphic
    # element; WCAG 1.4.11 requires 3:1 there, not the 4.5:1 text threshold.
    ("gold diagram fill / background", "gold", "bg", 3.0, "non-text SVG graphic (WCAG 1.4.11)"),
]


def parse_theme(css: str, selector: str) -> dict[str, str]:
    m = re.search(re.escape(selector) + r"\s*\{(.*?)\}", css, re.S)
    if not m:
        raise SystemExit(f"theme block not found: {selector}")
    return dict(re.findall(r"(--[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;", m.group(1)))


def rgb(hex_color: str) -> tuple[int, int, int]:
    h = hex_color.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def luminance(hex_color: str) -> float:
    channels = []
    for c in rgb(hex_color):
        c = c / 255.0
        channels.append(c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]


def ratio(fg: str, bg: str) -> float:
    a, b = luminance(fg), luminance(bg)
    hi, lo = max(a, b), min(a, b)
    return (hi + 0.05) / (lo + 0.05)


def main() -> int:
    css = CSS.read_text(encoding="utf-8")
    themes = {
        "light": parse_theme(css, ":root"),
        "dark": parse_theme(css, '[data-theme="dark"]'),
    }
    checks = []
    for theme, tokens in themes.items():
        for name, fg_tok, bg_tok, required, note in PAIRS:
            fg, bg = tokens.get("--" + fg_tok), tokens.get("--" + bg_tok)
            if not fg or not bg:
                checks.append({"theme": theme, "pair": name, "error": "missing token", "pass": False})
                continue
            value = round(ratio(fg, bg), 2)
            checks.append({
                "theme": theme, "pair": name, "foreground": fg, "background": bg,
                "ratio": value, "required": required, "note": note, "pass": value >= required,
            })
    failed = [c for c in checks if not c.get("pass")]
    summary = {
        "checked": len(checks),
        "passed": len(checks) - len(failed),
        "failed": len(failed),
        "failures": failed,
    }
    OUT.write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"contrast checks: {summary['passed']}/{summary['checked']} passed, {len(failed)} failed")
    for c in failed:
        print(f"  FAIL [{c['theme']}] {c['pair']}: {c.get('ratio')} < {c.get('required')}")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
