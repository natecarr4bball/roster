#!/usr/bin/env python3
"""Create optimized copies of Roster artwork, retaining all original PNGs."""
from pathlib import Path
from PIL import Image
from io import BytesIO

ROOT=Path(__file__).resolve().parents[1]
ASSETS={
    "roster-logo": (256, 93, True),
    "athlete": (1200, 86, False),
    "highlight": (1600, 86, False),
    "campus-city": (960, 85, False),
    "campus-lakeside": (960, 85, False),
}
SOURCES=("app.js","experience.js","showcase.js","workspace.js","index.html","styles.css","experience.css","showcase.css","workspace.css","sw.js")
total_before=total_after=0
for name,(max_side,quality,lossless) in ASSETS.items():
    source=ROOT/(name+".png")
    target=ROOT/(name+".webp")
    with Image.open(source) as image:
        image.load()
        original_size=image.size
        image.thumbnail((max_side,max_side),Image.Resampling.LANCZOS)
        if image.mode not in ("RGB","RGBA"):
            image=image.convert("RGBA" if "transparency" in image.info else "RGB")
        buf=BytesIO()
        image.save(buf,format="WEBP",quality=quality,method=6,lossless=lossless)
        payload=buf.getvalue()
        with Image.open(BytesIO(payload)) as check:
            check.load()
            if check.size!=image.size: raise RuntimeError("Image dimensions changed unexpectedly")
    if len(payload)>=source.stat().st_size: raise RuntimeError("Optimized copy is not smaller: "+name)
    target.write_bytes(payload)
    total_before+=source.stat().st_size
    total_after+=len(payload)
    print(f"{source.name}: {original_size} / {source.stat().st_size:,} bytes -> {target.name}: {image.size} / {len(payload):,} bytes")
for filename in SOURCES:
    path=ROOT/filename
    original=path.read_bytes()
    changed=original
    for name in ASSETS:
        changed=changed.replace((name+".png").encode(),(name+".webp").encode())
    if filename=="sw.js":
        changed=changed.replace(b"v9-workspace",b"v10-optimized-art")
    if changed!=original: path.write_bytes(changed)
print(f"Total original: {total_before:,} bytes; optimized: {total_after:,} bytes; reduction: {100*(1-total_after/total_before):.1f}%")
