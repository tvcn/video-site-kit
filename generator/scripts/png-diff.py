#!/usr/bin/env python3
import json, sys
from PIL import Image, ImageChops, ImageStat
a = Image.open(sys.argv[1]).convert('RGB')
b = Image.open(sys.argv[2]).convert('RGB')
if a.size != b.size:
    print(json.dumps({"ok": False, "reason": "size-mismatch", "sizes": [a.size, b.size]}))
    sys.exit(0)
d = ImageChops.difference(a, b)
st = ImageStat.Stat(d)
mean = sum(st.mean) / 3.0
print(json.dumps({"ok": mean <= 0.05, "mean_abs_diff": round(mean, 6), "max": max(v[1] for v in st.extrema), "bbox": d.getbbox()}))
