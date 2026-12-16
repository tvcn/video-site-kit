# -*- coding: utf-8 -*-
"""Shared path resolution for Python generators/audits (W1-4).

Precedence: TVCN_ROOT env override -> repository root resolved from this file
(``generator/lib/paths.py`` -> parents[2]).
"""
from __future__ import annotations

import os
from pathlib import Path

ROOT = (
    Path(os.environ["TVCN_ROOT"]).resolve()
    if os.environ.get("TVCN_ROOT")
    else Path(__file__).resolve().parents[2]
)