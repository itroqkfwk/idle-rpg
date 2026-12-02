"""Pack a warrior-clips export into the local game's atlas and vertex tracks."""
import argparse
import json
from pathlib import Path
import numpy as np
from PIL import Image

parser = argparse.ArgumentParser()
parser.add_argument("source", type=Path)
parser.add_argument("--class-id", choices=["warrior", "mage"], default="warrior")
args = parser.parse_args()
root = args.source
out = Path(__file__).resolve().parents[1] / "public" / f"{args.class_id}-lab"
out.mkdir(exist_ok=True)
read = lambda path: json.loads(path.read_text(encoding="utf8"))
bind = read(root / "export/bind.json")
layers = bind["layers"]
images = {p.stem: Image.open(p).convert("RGBA") for p in (root/"parts").glob("*.png")}
rects = {}
x = y = row = 0
width = 1024
for k, im in sorted(images.items(), key=lambda item: -item[1].height):
    w, h = (round(n * .65) for n in im.size)
    if x+w+4 > width:
        x, y, row = 0, y+row, 0
    rects[k] = [x+2, y+2, w, h]
    x += w+4
    row = max(row, h+4)
atlas = Image.new("RGBA", (width, 1 << (y+row-1).bit_length()))
for k,(x,y,w,h) in rects.items():
    im = np.asarray(images[k].resize((w,h), Image.Resampling.LANCZOS))
    atlas.paste(Image.fromarray(np.pad(im, ((2,2),(2,2),(0,0)), mode="edge")),(x-2,y-2))
atlas.save(out/"atlas.png")
with Image.open(root/"guard.png") as guard:
    guard.resize((512,512), Image.Resampling.LANCZOS).save(out/"battle-guard.png")
uv=[]; indices=[];head=[]; clips={}
for layer in layers:
    start=len(uv); pts=np.array(layer["vertices"])
    u=(pts-layer["xy"])/layer["size"];key=layer["id"]
    x,y,w,h=rects[key]
    uv.extend(((u*[w,h]+[x,y])/atlas.size).tolist())
    if key=="head":head=list(range(start,start+len(pts)))
    for a,b,c,d in layer["faces"]: indices.extend([start+i for i in (a,b,c,a,c,d)])
faceUV=[]
face=next(l for l in layers if l["id"]=="head")
local=(np.array(face["vertices"])-face["xy"])/face["size"]
for key in ["head","blink1","blink2","blink3","smile"]:
    x,y,w,h=rects[key];faceUV.append(((local*[w,h]+[x,y])/atlas.size).tolist())
tracks=[]
clip_names = ["Idle", "Run", "Attack1", "Attack2", "Attack3", "Hit", "Victory"]
clip_names.extend(p.stem for p in sorted((root/"export").glob(f"skill_{args.class_id}_*.json")))
for name in clip_names:
    data=read(root/f"export/{name}.json")
    info={k:v for k,v in data.items() if k!="samples"}
    info["offset"]=len(tracks);info["frames"]=[]
    for f in data["samples"]:
        mats={k:np.array(v).reshape(2,3) for k,v in f["bones"].items()}
        vertices=[]
        for l in layers:
            pts=np.c_[l["vertices"],np.ones(len(l["vertices"]))];pos=np.zeros((len(pts),2))
            for k in {k for g in l["weights"] for k in g}:
                pos+=(pts@mats[k].T)*np.array([g.get(k,0) for g in l["weights"]])[:,None]
            vertices.extend(pos)
        for k,(a,b,_) in bind["bones"].items(): vertices.extend([mats[k]@[*a,1], mats[k]@[*b,1]])
        # VFX, skeleton overlays and the drawn mesh share one interpolation path.
        anchors=list(f["anchors"])
        vertices.extend(f["anchors"].values())
        values=np.rint(np.array(vertices)*16)
        assert np.abs(values).max()<32767
        tracks.append(values.astype("<i2"))
        info["frames"].append([f["tMs"],f["expression"]])
    clips[data["id"] if data["animState"] == "SkillCast" else data["animState"]] = info
np.stack(tracks).tofile(out/"poses.bin")
(out/"rig.json").write_text(json.dumps(dict(uv=uv,indices=indices,head=head,faceUV=faceUV,bones=list(bind["bones"]),anchors=anchors,clips=clips,atlas=atlas.size),separators=(",",":")),encoding="utf8")
print(atlas.size,len(tracks),len(uv))
