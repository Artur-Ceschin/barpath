"""Builds body.glb and marks.png from Quaternius' Universal Base Characters (CC0, quaternius.com).

    python3 src/app/web/figure/make_assets.py "<kit>/Base Characters"

The kit is not in git (14 MB). We keep only what the drawn look needs:
- body.glb: the Superhero_Male body with its skeleton (positions, normals, uv, skin), no eyes,
  brows or textures (~460 KB).
- marks.png: R = ink lines where the sculpt's normal map bends hard (the grooves between muscles),
  G = the shorts (the kit leaves them a flat light grey for engines to color). 1024 px.
"""
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

KIT = Path(sys.argv[1])
OUT = Path(__file__).parent
SRC = KIT / "Godot - UE" / "Superhero_Male_FullBody.gltf"
KEEP = ["POSITION", "NORMAL", "TEXCOORD_0", "JOINTS_0", "WEIGHTS_0"]


def body_glb():
    g = json.loads(SRC.read_text())
    data = (SRC.parent / g["buffers"][0]["uri"]).read_bytes()
    body = next(i for i, m in enumerate(g["meshes"]) if m["name"].startswith("Sphere"))
    prim = g["meshes"][body]["primitives"][0]
    used = [prim["attributes"][k] for k in KEEP] + [prim["indices"], g["skins"][0]["inverseBindMatrices"]]

    blob, views, accessors, remap = bytearray(), [], [], {}
    for old in used:
        a = dict(g["accessors"][old])
        v = g["bufferViews"][a["bufferView"]]
        chunk = data[v.get("byteOffset", 0): v.get("byteOffset", 0) + v["byteLength"]]
        blob += b"\0" * (-len(blob) % 4)
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(chunk)})
        blob += chunk
        a["bufferView"] = len(views) - 1
        remap[old] = len(accessors)
        accessors.append(a)

    nodes = []
    for n in g["nodes"]:
        n = {k: v for k, v in n.items() if k not in ("mesh", "skin")}
        nodes.append(n)
    for n, src in zip(nodes, g["nodes"]):
        if src.get("mesh") == body:
            n["mesh"], n["skin"] = 0, 0
    out = {
        "asset": {"version": "2.0", "generator": "BarPath make_assets.py (Quaternius CC0)"},
        "scene": 0, "scenes": g["scenes"], "nodes": nodes,
        "meshes": [{"name": "Body", "primitives": [{
            "attributes": {k: remap[prim["attributes"][k]] for k in KEEP}, "indices": remap[prim["indices"]]}]}],
        "skins": [{**g["skins"][0], "inverseBindMatrices": remap[g["skins"][0]["inverseBindMatrices"]]}],
        "accessors": accessors, "bufferViews": views, "buffers": [{"byteLength": len(blob)}],
    }
    js = json.dumps(out, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    blob += b"\0" * (-len(blob) % 4)
    glb = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob))
    glb += struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(blob), 0x004E4942) + bytes(blob)
    (OUT / "body.glb").write_bytes(glb)


def marks_png():
    tex = KIT / "Textures"
    n = np.asarray(Image.open(tex / "Normals Unity - Godot" / "T_Superhero_Male_Normal.png").convert("RGB"), np.float32)[..., :2] / 255
    # Same test the prototype ran per pixel: normal xy difference 2.5 px apart, summed over both axes.
    def diff(axis):
        return sum(np.roll(n, -s, axis) - np.roll(n, s, axis) for s in (2, 3)) / 2
    bend = np.linalg.norm(diff(1), axis=-1) + np.linalg.norm(diff(0), axis=-1)
    ink = np.clip((bend - 0.22) / 0.2, 0, 1)
    ink = ink * ink * (3 - 2 * ink)

    c = np.asarray(Image.open(tex / "T_Superhero_Male_Ligh.png").convert("RGB"), np.float32) / 255
    lin = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    sat = lin.max(-1) - lin.min(-1)
    grey = 1 - np.clip((sat - 0.07) / 0.07, 0, 1)
    shorts = grey * (lin[..., 1] > 0.22)

    rgb = np.stack([ink, shorts, np.zeros_like(ink)], -1)
    img = Image.fromarray((rgb * 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS)
    img.save(OUT / "marks.png", optimize=True)


body_glb()
marks_png()
for f in ("body.glb", "marks.png"):
    print(f, (OUT / f).stat().st_size // 1024, "KB")
