"""Build the right-facing mage poses from the game's illustration and a head cutout."""
import argparse
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

parser = argparse.ArgumentParser()
parser.add_argument("original", type=Path)
parser.add_argument("head", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
out = args.output
(out / "parts").mkdir(parents=True, exist_ok=True)
(out / "export").mkdir(exist_ok=True)
source = Image.open(args.original).convert("RGBA")
pixels = np.array(source)
xx, yy = np.meshgrid(np.arange(1024), np.arange(1024))

def mask(points):
    im = Image.new("1", source.size)
    ImageDraw.Draw(im).polygon(points, fill=1)
    return np.asarray(im)

# Recover light fabric inside the apron and boots from surviving neighboring
# shades. The borders and the rest of the clothing keep the source pixels.
for points, rgb in [
    ([(525,499),(592,500),(605,526),(604,572),(536,575)], (196,181,168)),
    ([(525,629),(571,620),(611,599),(647,731),(620,744),(555,746),(501,729)], (204,189,173)),
    ([(425,857),(470,872),(460,908),(468,929),(415,934),(412,915)], (170,153,139)),
    ([(596,866),(642,868),(646,893),(670,922),(665,928),(600,924)], (170,153,139)),
]:
    region = mask(points) & (pixels[:,:,3]<240)
    # Retain the intact line-art and avoid amplifying transparent noise.
    strength = pixels[:,:,3][region].astype(float)[:,None]/255
    pixels[region,:3] = (pixels[region,:3]*strength*.67 + np.array(rgb)*(1-strength*.67)).round()
    pixels[region,3] = 255

staff = mask([(707,197),(964,197),(963,458),(811,454),(793,502),(796,535),(776,558),(756,569),(707,738),(694,748),(685,787),(681,831),(655,853),(651,831),(660,804),(688,741),(723,590),(735,565),(719,557),(722,519),(744,499),(766,425),(706,409)])
sleeve = mask([(593,474),(616,476),(651,491),(681,498),(708,499),(747,488),(758,508),(740,560),(730,582),(702,580),(652,565),(618,551),(599,546)])
body = mask([(472,469),(506,448),(515,436),(539,438),(555,454),(573,443),(592,455),(614,468),(625,506),(619,549),(625,596),(657,645),(727,738),(753,949),(361,955),(365,738),(397,648),(437,610),(449,603),(409,588),(401,548),(426,505)])
# Keep the back shaft behind the skirt even in the neutral pose.
skirt = mask([(420,675),(474,604),(587,577),(613,593),(646,650),(662,691),(677,729),(700,762),(680,788),(625,806),(561,819),(493,816),(428,791),(379,754)])
staff = staff & ~skirt
free_arm = mask([(472,472),(489,475),(494,489),(483,505),(474,516),
                 (489,515),(510,518),(524,531),(527,550),(518,568),
                 (491,583),(483,597),(463,606),(436,604),(415,589),
                 (405,568),(409,539),(424,514),(443,491)])
# The neck and right hand retain the master texture. The other sleeve bends
# independently between the shoulder and the glove instead of pulling the dress.

layers = []
bones = {
    "root": [[553,540],[553,670],None],
    "body": [[553,670],[553,475],"root"],
    "head": [[553,450],[548,218],"body"],
    "hair": [[552,240],[560,438],"head"],
    "staff": [[759,538],[825,329],"body"],
    "free_upper": [[472,485],[438,559],"body"],
    "free_fore": [[438,559],[493,547],"free_upper"],
}
images = {}
def add(name, image, weights, nx=1, ny=1):
    box = image.getbbox()
    image.crop(box).save(out/"parts"/(name+".png"))
    images[name] = image
    x,y,r,b = box
    vertices = [[u,v] for v in np.linspace(y,b,ny+1) for u in np.linspace(x,r,nx+1)]
    faces=[]
    for row in range(ny):
        for col in range(nx):
            i=row*(nx+1)+col
            faces.append([i,i+1,i+nx+2,i+nx+1])
    layers.append(dict(id=name,xy=[x,y],size=[r-x,b-y],vertices=vertices,faces=faces,weights=[weights(u,v) for u,v in vertices]))

def cut(selection):
    im=pixels.copy()
    im[~selection]=0
    return Image.fromarray(im)

def restore_staff():
    # The skirt hides part of the wooden shaft in the source. Follow its
    # surviving right edge and reuse intact cross-sections of the wood.
    def right_edge(y):
        return 645 + np.flatnonzero(pixels[y,645:750,3] > 30)[-1]

    def profile(y):
        edge = right_edge(y)
        return pixels[y,edge-23:edge+3].astype(float)

    upper, lower = profile(721), profile(823)
    underlay = np.zeros_like(pixels)
    for y in range(735,824):
        edge = right_edge(y)
        u = (y-721)/(823-721)
        row = upper*(1-u) + lower*u
        row[:,3] *= min(1, (y-734)/7, (824-y)/6)
        underlay[y,edge-23:edge+3] = np.rint(row).astype(np.uint8)
    return Image.alpha_composite(Image.fromarray(underlay), cut(staff))

add("staff",restore_staff(),lambda x,y:{"staff":1})
add("body",cut(body & ~staff & ~free_arm),lambda x,y:{"body": max(0,min(1,(795-y)/190)), "root":1-max(0,min(1,(795-y)/190))},6,8)
def sleeve_weights(x,y):
    u=max(0,min(1,(x-607)/143))
    return {"staff":u,"body":1-u}
add("sleeve",cut(sleeve & ~staff),sleeve_weights,8,4)
def free_weights(x,y):
    u = min(1, max(0, (y-492)/48))
    v = min(1, max(0, (x-443)/38)) * min(1, max(0, (y-507)/18))
    return {"body": (1-u)*(1-v), "free_upper": u*(1-v), "free_fore":v}
add("free_arm",cut(body & free_arm),free_weights,9,9)
# Staff hand must stay in front of the cuff.
add("grip",cut(staff & (yy>=485) & (yy<=567)),lambda x,y:{"staff":1})
head = Image.open(args.head).convert("RGBA")
head = head.crop(head.getbbox()).resize((400,365),Image.Resampling.LANCZOS)
head_frame=Image.new("RGBA",source.size)
head_frame.paste(head,(311,125))
def hair_weights(x,y):
    u=max(0,min(1,(y-275)/190))*max(0,min(1,(abs(x-532)-38)/88))
    return {"head":1-u,"hair":u}
add("head",head_frame,hair_weights,10,9)
# Four UV aliases match the common hero atlas format. Mage poses use base head.
for name in ["blink1","blink2","blink3","smile"]:
    (out/"parts"/(name+".png")).write_bytes((out/"parts/head.png").read_bytes())
guard=Image.new("RGBA",source.size)
for image in images.values():guard.alpha_composite(image)
guard.save(out/"guard.png")

def dump(name,data):
    (out/"export"/(name+".json")).write_text(json.dumps(data,separators=(",",":")),encoding="utf8")
dump("bind",dict(bones=bones,layers=layers))

styles={
 "Attack1": ("attack_01",300,170,[(0,0),(.54,-16),(1,31),(1.25,28),(2,0)],31,-7,-1),
 "Attack2": ("attack_02",340,190,[(0,0),(.38,-13),(.65,26),(.8,8),(1,36),(1.23,33),(2,0)],44,-12,2),
 "Attack3": ("attack_03",440,230,[(0,0),(.48,-30),(1,41),(1.27,31),(2,0)],55,-32,4),
 "skill_mage_projectile": ("skill_mage_projectile",480,260,[(0,0),(.48,-14),(1,36),(1.24,30),(2,0)],49,-10,3),
 "skill_mage_focus_orb": ("skill_mage_focus_orb",480,260,[(0,0),(.36,-22),(.62,-12),(1,21),(1.34,23),(2,0)],31,-32,1),
 "skill_mage_sky_call": ("skill_mage_sky_call",480,260,[(0,0),(.45,-17),(1,-32),(1.35,-30),(2,0)],8,-99,-3),
 "skill_mage_ground_ritual": ("skill_mage_ground_ritual",480,260,[(0,0),(.40,-18),(1,101),(1.26,83),(2,0)],39,25,6),
 "skill_mage_nova_barrier": ("skill_mage_nova_barrier",480,260,[(0,0),(.47,-26),(1,-11),(1.33,-11),(2,0)],-22,-39,-4),
 "skill_mage_awakening": ("skill_mage_awakening",820,480,[(0,0),(.35,-27),(.62,-35),(.75,-30),(1,39),(1.3,43),(2,0)],60,-63,4),
}

# Each size-two key is a shoulder and forearm angle relative to rest.
# Phase 1 is HP impact. Release is earlier (160ms / 240ms), so the
# pointing hand or staff is already in position when the effect appears.
gestures = {
 "skill_mage_projectile": [(0,(0,0)),(.35,(-8,-15)),(.62,(-23,20)),(1,(-27,23)),(1.32,(-15,12)),(2,(0,0))],
 "skill_mage_focus_orb": [(0,(0,0)),(.35,(-12,-24)),(.63,(-22,-27)),(1,(-28,-9)),(1.42,(-18,-4)),(2,(0,0))],
 "skill_mage_sky_call": [(0,(0,0)),(.30,(-13,-14)),(.62,(-31,-15)),(1,(-40,-11)),(1.42,(-28,-14)),(2,(0,0))],
 "skill_mage_ground_ritual": [(0,(0,0)),(.36,(-13,-14)),(.62,(-23,28)),(1,(-16,44)),(1.32,(-12,29)),(2,(0,0))],
 "skill_mage_nova_barrier": [(0,(0,0)),(.36,(10,-28)),(.62,(-17,-7)),(1,(-33,10)),(1.45,(-32,7)),(2,(0,0))],
 "skill_mage_awakening": [(0,(0,0)),(.25,(-9,-28)),(.50,(-26,-33)),(.76,(-39,-24)),(1,(-35,29)),(1.36,(-21,17)),(2,(0,0))],
}
staff_release = {
 "skill_mage_projectile": (.62,25), "skill_mage_focus_orb": (.62,-12),
 "skill_mage_sky_call": (.62,-30), "skill_mage_ground_ritual": (.62,63),
 "skill_mage_nova_barrier": (.62,-19), "skill_mage_awakening": (.50,-34),
}

skill_families = {}
config = json.loads(Path(__file__).with_name("skill_choreography.json").read_text("utf-8-sig"))
mage_beats = json.loads(Path(__file__).with_name("skill_pose_beats.json").read_text("utf8"))["mage"]
for skill,(group,prepare,strike,reach,height,lean,shoulder,forearm) in config["mage"].items():
    name = "skill_mage_cast_" + skill
    family = "skill_mage_" + group
    skill_families[name] = family
    _, duration, contact, keys, *_ = styles[family]
    first = max(i for i,(phase,_) in enumerate(keys) if phase < .5)
    contact_angle = next(a for phase,a in keys if phase == 1)
    poses = [(phase,prepare if i==first else strike if phase==1 else
              value+(strike-contact_angle)*.55 if 1<phase<2 else value)
             for i,(phase,value) in enumerate(keys)]
    styles[name] = (name,duration,contact,poses,reach,height,lean)
    gestures[name] = [(phase,(a+shoulder*min(phase,2-phase), b+forearm*min(phase,2-phase)))
                      for phase,(a,b) in gestures[family]]
    release_phase, angle = staff_release[family]
    staff_release[name] = (release_phase,angle+(strike-contact_angle)*.7)

def curve(t,keys):
    for (a,x),(b,y) in zip(keys,keys[1:]):
        if t<=b:
            u=max(0,(t-a)/(b-a));return x+(y-x)*u*u*(3-2*u)
    return keys[-1][1]

def transform(x,y,deg,dx=0,dy=0):
    c,s=math.cos(math.radians(deg)),math.sin(math.radians(deg))
    return np.array([[c,-s,x-c*x+s*y+dx],[s,c,y-s*x-c*y+dy],[0,0,1]])

def pose(name,t):
    sway=math.sin(2*math.pi*t)
    angle=reach=height=lean=0
    lift=nod=lag=shoulder=forearm=0
    if name in styles:
        _,duration,contact,keys,x,y,z=styles[name]
        impact=contact/duration
        phase=t/impact if t<=impact else 1+(t-impact)/(1-impact)
        if name in gestures:
            phase_at_release, release_angle = staff_release[name]
            keys=sorted([(k,v) for k,v in keys if k!=phase_at_release]+[(phase_at_release,release_angle)])
            gesture=gestures[name]
            shoulder,forearm=(curve(phase,[(k,v[i]) for k,v in gesture]) for i in (0,1))
        angle=curve(phase,keys)
        stroke=curve(phase,[(0,0),(.44,-.18),(1,1),(1.3,.78),(2,0)])
        reach,height,lean=x*stroke,y*stroke,z*stroke
        lift=2*stroke
        nod=-1.6*stroke
        if name=="Attack2":
            shoulder=curve(phase,[(0,0),(.46,-17),(.72,-11),(1,-24),(2,0)])
            forearm=curve(phase,[(0,0),(.46,-20),(.72,19),(1,30),(2,0)])
        if name=="Attack3":
            shoulder=curve(phase,[(0,0),(.45,-22),(.65,-26),(1,-37),(2,0)])
            forearm=curve(phase,[(0,0),(.45,-26),(.65,-18),(1,24),(2,0)])
            nod=curve(phase,[(0,0),(.45,-5),(1,3),(2,0)])
        if name in ("skill_mage_cast_fireball","skill_mage_cast_ice_spear"):
            recoil=curve(phase,[(0,0),(.61,0),(.71,1),(.94,.24),(1.2,.09),(2,0)])
            height-=7*recoil
            lean-=2.4*recoil
            angle-=7*recoil
        family=skill_families.get(name,name)
        if family=="skill_mage_sky_call":
            nod=-8*stroke
        elif family=="skill_mage_ground_ritual":
            lift=-10*stroke
            nod=8*stroke
        elif family=="skill_mage_nova_barrier":
            lean=-5*stroke
        elif family=="skill_mage_awakening":
            nod=-7*curve(phase,[(0,0),(.55,1),(1,-.35),(2,0)])
        if name=="skill_mage_cast_thunder_strike":
            conduct=curve(phase,[(0,0),(.35,.62),(.64,1),(1,.9),(1.42,.65),(2,0)])
            angle+=13*conduct
            reach+=22*conduct
            shoulder-=11*conduct
            forearm+=27*conduct
        lag=curve(phase,[(0,0),(.68,1.5),(1.23,-4),(2,0)])
        if name.startswith("skill_mage_cast_"):
            # Wand-hand XY, torso tilt and elevation, head tilt, and the free arm.
            beats=mage_beats[name.removeprefix("skill_mage_cast_")]
            def track(column, delay=0):
                keys=[(0,0),*((row[0],row[column]) for row in beats),(2,0)]
                return curve(max(0,phase-delay),keys)
            reach+=track(1)
            height+=track(2)
            lean+=track(3)
            lift+=track(4)
            nod+=track(5)
            shoulder+=track(6)
            forearm+=track(7)
            lag-=track(3,.12)*.65
    elif name in ["Idle","Run"]:
        move=name=="Run"
        lift=(2 if move else 1)*sway;lean=(1.2 if move else .7)*sway
        angle=(2 if move else 1)*sway;nod=-.8*sway
        lag=(4 if move else 1.6)*math.sin(2*math.pi*t-.55)
    elif name=="Hit":
        hit=curve(t,[(0,0),(.2,1),(.6,.42),(1,0)])
        lean=-6*hit;nod=-5*hit;angle=-9*hit;lag=5*hit
    elif name=="Victory":
        raise_staff=curve(t,[(0,0),(.56,1),(1,.83)])
        angle=-20*raise_staff;height=-56*raise_staff;nod=-4*raise_staff;lag=3*raise_staff
    body_pose=transform(553,670,lean,dy=-lift)
    head_pose=body_pose@transform(553,450,nod)
    upper=body_pose@transform(472,485,shoulder)
    fore=upper@transform(438,559,forearm)
    return dict(root=np.eye(3),body=body_pose,head=head_pose,hair=head_pose@transform(552,240,lag),
                free_upper=upper,free_fore=fore,
                staff=body_pose@transform(759,538,angle,reach,height))

clips={"Idle":("idle",2200,0),"Run":("run",560,140),"Hit":("hit",220,44),"Victory":("victory",520,182)}
clips.update({name:v[:3] for name,v in styles.items()})
anchor_bones={
 "weaponTip":("staff",825,329), "staffTip":("staff",825,329),
 "weaponGrip":("staff",759,538), "rightHand":("staff",759,538),
 "leftHand":("free_fore",492,548), "leftFoot":("root",435,927), "rightFoot":("root",626,926),
 "bodyCenter":("body",553,540), "groundContact":("root",530,940),
}
for name,(clip_id,duration,contact) in clips.items():
    samples=[]
    release=(240 if duration==820 else 160) if name in gestures else contact
    for ms in sorted({*range(0,duration,40 if "_cast_" in name else 20),release,contact,duration}):
        matrices=pose(name,ms/duration)
        anchors={k:(matrices[b]@[x,y,1])[:2].round(5).tolist() for k,(b,x,y) in anchor_bones.items()}
        samples.append(dict(tMs=ms,expression=0,bones={k:v[:2].round(6).flatten().tolist() for k,v in matrices.items()},anchors=anchors))
    dump(name,dict(id=clip_id,animState="SkillCast" if name.startswith("skill_") else "Move" if name=="Run" else name,
                   durationMs=duration,loop=name in ["Idle","Run"],events={"contactMs":contact,"releaseMs":release},samples=samples))
