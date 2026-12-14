"""Author Blender warrior actions and export the WebGL pose tracks.

Run in the existing warrior-test.blend with Blender -P and pass the directory
containing parts/, export/layers.json and guard.png after --.
"""
from pathlib import Path
import math,cmath,json,bpy,sys
from mathutils import Vector
D=Path(sys.argv[sys.argv.index('--')+1]).resolve();E=D/'export';s=bpy.context.scene
rig=bpy.data.objects['Warrior'];pb=rig.pose.bones
rig.animation_data_clear();s.timeline_markers.clear()
bpy.context.preferences.filepaths.save_version=0
s.render.fps=50;s.camera.data.ortho_scale=5.55;s.camera.location.x=.32
records=json.loads((E/'layers.json').read_text('utf8'))['draw_order']
for r in records:
    k=r['id'];im=bpy.data.objects[k].data.materials[0].node_tree.nodes.get('Image Texture').image
    im.unpack(method='REMOVE');im.filepath=str(D/'parts'/(k+'.png'));im.reload();im.pack()
# Expression selection lives on the armature so each Action is self-contained.
head=bpy.data.objects['head'];nt=head.data.materials[0].node_tree
source=nt.nodes.get('Image Texture').outputs['Color'];rig['expression']=0
for idx,k in enumerate(['blink1','blink2','blink3','smile'],1):
    img=bpy.data.images.load(str(D/'parts'/(k+'.png')));img.pack()
    tex=nt.nodes.new('ShaderNodeTexImage');tex.image=img
    mix=nt.nodes.new('ShaderNodeMixRGB');nt.links.new(source,mix.inputs[1]);nt.links.new(tex.outputs['Color'],mix.inputs[2])
    driver=mix.inputs[0].driver_add('default_value').driver
    var=driver.variables.new();var.name='face';var.targets[0].id=rig;var.targets[0].data_path='["expression"]'
    driver.expression=f'abs(face-{idx})<0.49';source=mix.outputs[0]
nt.links.new(source,nt.nodes.get('Emission').inputs[0])
# Less motion near the cape clasp and hair roots, increasing towards the free edges.
for k,base,tip in [('cape','cape','cape.hem'),('hair','head','hair')]:
    ob=bpy.data.objects[k]
    for v in ob.data.vertices:
        x,y=v.co.x*256+512,512-v.co.y*256
        u=max(0,min(1,(y-498)/322)) if k=='cape' else max(0,min(1,(abs(x-474)/218)**1.8*.74+max(0,y-270)/125))
        weight=u*u*(3-2*u)
        ob.vertex_groups[base].add([v.index],1-weight,'REPLACE');ob.vertex_groups[tip].add([v.index],weight,'REPLACE')
def uv(v):return complex(512+256*v.x,512-256*v.y)
def rest(k):return uv(pb[k].bone.head_local)
def xy(z):return [round(z.real,4),round(z.imag,4)]
def rot(deg):return cmath.exp(1j*math.radians(deg))
def arg(z):return math.degrees(cmath.phase(z))
def wrap(v):return (v+180)%360-180
def turn(k,d):pb[k].rotation_euler.z=-math.radians(wrap(d))
def solve(a,b,c,start,end):
    u,v=b-a,c-b;z=end-start
    cos=max(-1,min(1,(abs(z)**2-abs(u)**2-abs(v)**2)/(2*abs(u)*abs(v))))
    elbow=math.acos(cos)*(1 if (v/u).imag>=0 else -1)
    shoulder=arg(z)-arg(abs(u)+abs(v)*cmath.exp(1j*elbow))
    return wrap(shoulder-arg(u)),wrap(math.degrees(elbow)-arg(v/u))
def fit(z,center,lo,hi):
    delta=z-center;return center+(delta or 1)/max(abs(delta),1e-8)*min(hi,max(lo,abs(delta)))
def ease(t):return t*t*(3-2*t)
def curve(t,pts):
    if t<=pts[0][0]:return pts[0][1]
    for (a,v),(b,w) in zip(pts,pts[1:]):
        if t<=b:return v+(w-v)*ease((t-a)/(b-a))
    return pts[-1][1]
profiles={'Attack1':[(0,0),(.23,-.56),(.44,1),(.52,1.02),(.72,.43),(1,0)],
'Hit':[(0,0),(.2,1),(.48,.6),(.8,-.12),(1,0)],
'Victory':[(0,0),(.15,-.14),(.43,.92),(.62,1),(.85,.78),(1,.70)]}
meta=[('Idle','idle',2200,0,0,1),('Run','run',560,.25,.5,1),('Attack1','attack_01',300,.44,.4,.72),('Attack2','attack_02',340,.46,.42,.74),('Attack3','attack_03',440,.54,.46,.78),('Hit','hit',220,.2,.2,.8),('Victory','victory',520,.35,.35,.85)]
# Angle phases <=1 lead to contact. Phases >1 span the recovery window.
skill_styles={
    'skill_warrior_heavy_slash': ([(0,0),(.52,-37),(1,46),(1.23,58),(2,0)], 96,-27,8,2),
    'skill_warrior_multi_slash': ([(0,0),(.40,-28),(.68,52),(.82,30),(1,-25),(1.25,-37),(2,0)], 72,-30,6,1),
    'skill_warrior_spin': ([(0,0),(.48,58),(1,-16),(1.14,-32),(2,0)], 55,-30,10,-2),
    'skill_warrior_shield_bash': ([(0,0),(.65,-24),(1,-14),(1.24,-14),(2,0)], 45,-44,16,4),
    'skill_warrior_ground_slam': ([(0,0),(.52,-45),(1,89),(1.27,83),(2,0)], 75,4,26,4),
    'skill_warrior_sky_sword': ([(0,0),(.49,53),(1,12),(1.18,4),(2,0)], 111,-48,7,1),
    'skill_warrior_roar_buff': ([(0,0),(.45,-22),(1,-17),(1.41,-17),(2,0)], -12,-17,5,-3),
    'skill_warrior_awakening': ([(0,0),(.34,-38),(.70,-59),(1,72),(1.24,85),(2,0)], 95,-50,17,3),
}
awakenings={'skill_warrior_awakening'}
config=Path(__file__).with_name('skill_choreography.json')
warrior_beats=json.loads(config.with_name('skill_pose_beats.json').read_text('utf8'))['warrior']
for skill, (family, prepare, strike, reach, height, crouch, lean) in json.loads(config.read_text('utf-8-sig'))['warrior'].items():
    old_keys=skill_styles['skill_warrior_'+family][0]
    first=max(i for i,(phase,_) in enumerate(old_keys) if phase<.65)
    keys=[(phase, prepare if i==first else strike if phase==1 else
           old_angle+(strike-next(a for t,a in old_keys if t==1))*.55 if 1<phase<2 else old_angle)
          for i,(phase,old_angle) in enumerate(old_keys)]
    name='skill_warrior_cast_'+skill
    if skill=='blood_thirst':
        keys=[(0,0),(.29,31),(.62,47),(1,9),(1.37,16),(2,0)]
    elif skill=='iron_fortress':
        keys=[(0,0),(.34,8),(.67,14),(1,22),(1.55,19),(2,0)]
    skill_styles[name]=(keys,reach,height,crouch,lean)
    if family=='awakening':awakenings.add(name)
for skill in skill_styles:
    awakening=skill in awakenings
    duration,contact,release=(820,480,240) if awakening else (480,260,160)
    meta.append((skill,skill,duration,contact/duration,release/duration,.86))

def pose(name,t):
    wave=lambda phase:math.sin(2*math.pi*(t-phase))
    curve_at=lambda delay:curve(t-delay,profiles[name])
    root=0j;tor=nod=blade=hair=cloth=hem=0.;grip=0j;face=0
    lift={side:0j for side in 'rl'}
    if name=='Idle':
        root=complex(1.7*wave(0),2.1+1.9*wave(.18));tor=.75*wave(.08);nod=-1.2*wave(.14)
        grip=complex(1.3*wave(.1),-2.8*wave(.19));blade=1.15*wave(.11);hair=1.6*wave(.23);cloth=1.2*wave(.1);hem=2.2*wave(.24)
        eye=curve(t,[(0,0),(.61,0),(.634,3),(.65,3),(.69,0),(1,0)]);face=round(eye)
    elif name=='Run':
        # World movement is supplied by the battle scene. Keep both boots on
        # the ground and carry the motion through the cape and ready stance.
        root=complex(2*wave(0),4+2*wave(.14));tor=2+.7*wave(.04);nod=-1-.6*wave(.11)
        grip=complex(2*wave(.05),-4+2*wave(.3));blade=2+wave(.06)
        hair=-1+1.5*wave(.2);cloth=1+1.3*wave(.15);hem=3+3*wave(.23)
    elif name in skill_styles:
        # Keys are eased independently. Plausible two-handed poses take
        # priority over an out-of-plane 360-degree turn with a flat sprite.
        angle, reach, height, crouch, lean = skill_styles[name]
        impact=480/820 if name in awakenings else 260/480
        blade=curve(t,[(u*impact if u<=1 else impact+(u-1)*(1-impact),v) for u,v in angle])
        drive=curve(t,[(0,0),(impact*.48,-.26),(impact,1),(impact+.06,.96),(1,0)])
        sway=curve(t,[(0,0),(impact*.48,.6),(impact,1),(impact+.12,.55),(1,0)])
        grip=complex(reach*drive,height*drive);root=complex(2*drive,crouch*sway)
        if name=='skill_warrior_cast_power_slash':
            root+=complex(4*drive,18*curve(t,[(0,0),(.22,1),(impact,.45),(1,0)]))
        elif name=='skill_warrior_cast_sword_wave':
            grip+=complex(-16*curve(t,[(0,0),(.26,1),(impact,0),(1,0)]),-8*drive)
        elif name=='skill_warrior_cast_ground_breaker':
            root+=complex(12*drive,8*curve(t,[(0,0),(.33,0),(impact,1),(1,0)]))
        elif name=='skill_warrior_cast_blood_thirst':
            gather=curve(t,[(0,0),(impact*.62,1),(impact,.34),(1,0)])
            grip+=complex(29*gather+27*drive,51*gather)
            root+=complex(-8*gather,17*gather)
        elif name=='skill_warrior_cast_iron_fortress':
            brace=curve(t,[(0,0),(impact*.66,.73),(impact,1),(.8,.85),(1,0)])
            grip+=complex(78*brace,11*brace)
            root+=complex(-6*brace,9*brace)
        tor=lean*drive;nod=-tor*.45
        hair=-2.5*curve(max(0,t-.05),[(0,0),(impact,1),(1,0)])
        cloth=-3*drive;hem=-7*curve(max(0,t-.08),[(0,0),(impact,1),(.88,-.36),(1,0)])
        if name.startswith('skill_warrior_cast_'):
            # Pelvis XY, torso tilt, hilt XY and blade pitch are keyed together.
            # Both arm chains solve against the moving hilt and both legs keep contact.
            beats=warrior_beats[name.removeprefix('skill_warrior_cast_')]
            phase=t/impact if t<=impact else 1+(t-impact)/(1-impact)
            def track(column, delay=0):
                keys=[(0,0),*((row[0],row[column]) for row in beats),(2,0)]
                return curve(max(0,phase-delay),keys)
            root+=complex(track(1),track(2))
            tor+=track(3)
            nod-=track(3,.07)*.57
            grip+=complex(track(4),track(5))
            blade+=track(6)
            hair-=track(3,.13)*.4
            cloth+=track(3,.12)*.72
            hem+=track(3,.18)*1.35
    else:
        if name.startswith('Attack'):
            # Each stroke has its own wind-up and blade follow-through. Translation
            # stays at the hilt; the hips and neck remain over the planted feet.
            contact,wind,start_angle,hit_angle,finish_angle={
                'Attack1':(.44,.22,-29,48,59),
                'Attack2':(.46,.24,58,11,-8),
                'Attack3':(.54,.32,-44,55,70),
            }[name]
            attack=name[-1]
            stroke=lambda delay:curve(t-delay,[(0,0),(wind,-.42),(contact,1),(contact+.11,1.05),(.86,.25),(1,0)])
            arm=stroke(0);hips=stroke(-.045);lag=stroke(.055);tail=stroke(.095)
            # Transition impact through planted rear leg and stagger the torso
            # ahead of the blade. Only the finisher repositions the lead boot.
            blade=curve(t,[(0,0),(wind,start_angle),(contact,hit_angle),(contact+.11,finish_angle),(.86,10),(1,0)])
            load=curve(t,[(0,0),(wind,1),(contact,.24),(contact+.09,.50),(1,0)])
            root=complex((5 if attack!='3' else 21)*hips, (12 if attack=='1' else 23)*load+3*abs(hips))
            if attack=='3':
                step=curve(t,[(0,0),(wind,.1),(contact,1),(.68,1),(1,0)])
                lift['l']=complex(19*step,-6*math.sin(math.pi*step))
                tor=4*hips
            else:tor=3.6*hips
            nod=-2*arm
            grip=complex((100 if attack!='3' else 108)*arm,-32*arm if attack!='2' else -60*arm)
            hair=-2.5*lag;cloth=-2*lag;hem=-6*tail
        else:
            v=curve_at(0);lag=curve_at(.055);tail=curve_at(.095)
        if name=='Hit':
            root=complex(-22*v,10*abs(v));tor=-7*v;nod=-5*lag;grip=complex(-11*v,-8*v);blade=-8*lag;hair=4*lag;cloth=3*lag;hem=6*tail;face=2 if v>.7 else 0
        elif name=='Victory':
            root=complex(-5*v,2*v);tor=-2*v;nod=-4*lag;grip=complex(-6*v,-33*v);blade=-18*v;hair=2*lag;cloth=2*lag;hem=4*tail;face=4 if v>.3 else 0
    # Project hips into the intersection of the leg reach disks, then solve both
    # leg chains at constant length. A planted boot has stationary angle and XY.
    for _ in range(8):
        for side in 'rl':
            hip,knee,ank=[rest(k+'_'+side) for k in ['thigh','shin','foot']]
            root=fit(root,ank+lift[side]-hip,.01,abs(hip-knee)+abs(knee-ank)-.02)
    pb['pelvis'].location=(root.real/256,-root.imag/256,0)
    turn('torso',tor);turn('head',nod);turn('cape',cloth);turn('cape.hem',hem);turn('hair',hair)
    for side in 'rl':
        hip,knee,ank=[rest(k+'_'+side) for k in ['thigh','shin','foot']]
        a,b=solve(hip,knee,ank,hip+root,ank+lift[side]);turn('thigh_'+side,a);turn('shin_'+side,b);turn('foot_'+side,-a-b)
    # Both wrist targets are rigid offsets from the sword. Preserve the support
    # wrist IK and its existing copy-rotation constraint from the test armature.
    body=rest('torso');center=rest('weapon')
    def parent(z):return body+root+(z-body)*rot(tor)
    target=parent(center)+grip
    for _ in range(16):
        for side in 'rl':
            sh,el,wr=[rest(k+'_'+side) for k in ['upper_arm','forearm','hand']]
            offset=(wr-center)*rot(blade)
            target=fit(target,parent(sh)-offset,abs(abs(el-sh)-abs(wr-el))+2,abs(el-sh)+abs(wr-el)-2)
    sh,el,wr=[rest(k+'_r') for k in ['upper_arm','forearm','hand']]
    a,b=solve(sh,el,wr,parent(sh),target+(wr-center)*rot(blade));turn('upper_arm_r',a-tor);turn('forearm_r',b);turn('hand_r',blade-a-b)
    for c in [pb['forearm_l'].constraints[0],pb['hand_l'].constraints[0]]:c.influence=1.
    rig['expression']=face
    return lift
def point(k,z):
    b=pb[k];mat=b.matrix@b.bone.matrix_local.inverted()
    v=mat@Vector(((z.real-512)/256,(512-z.imag)/256,0));return uv(v)
def matrices():
    result={}
    for b in pb:
        o=point(b.name,0j);u=point(b.name,1+0j)-o;v=point(b.name,1j)-o
        result[b.name]=[round(n,6) for n in [u.real,v.real,o.real,u.imag,v.imag,o.imag]]
    return result
def anchor():
    return {k:xy(point(b,z)) for k,b,z in [('weaponTip','weapon',944+77j),('weaponGrip','weapon',507+650j),('staffTip','weapon',944+77j),('leftHand','hand_l',rest('hand_l')),('rightHand','hand_r',rest('hand_r')),('leftFoot','foot_l',697+1000j),('rightFoot','foot_r',276+1000j),('bodyCenter','torso',490+534j),('groundContact','pelvis',500+1000j)]}
rig.animation_data_create();ad=rig.animation_data
for b in pb:b.location=(0,0,0);b.rotation_euler=(0,0,0);b.scale=(1,1,1)
ad.use_nla=False;timeline=[];cursor=1;checks={};bones={b.name:[xy(uv(b.bone.head_local)),xy(uv(b.bone.tail_local)),b.parent.name if b.parent else None] for b in pb}
bind=[]
for r in records:
    ob=bpy.data.objects[r['id']]
    bind.append(dict(id=r['id'],texture='../parts/'+r['id']+'.png',xy=r['xy'],size=r['size'],vertices=[xy(uv(v.co)) for v in ob.data.vertices],faces=[list(p.vertices) for p in ob.data.polygons],weights=[{ob.vertex_groups[g.group].name:round(g.weight,7) for g in v.groups if g.weight>0} for v in ob.data.vertices]))
(E/'bind.json').write_text(json.dumps(dict(canvas=[1024,1024],bones=bones,layers=bind),separators=(',',':')))
for name,id,ms,contact,release,recover in meta:
    n=ms//20;ad.action=bpy.data.actions.new(name);action=ad.action;action.use_fake_user=True
    frames=[];err=slip=0
    sample_times=sorted(set([i*20 for i in range(0,n+1,2 if '_cast_' in name else 1)]+[ms]+[round(ms*q,6) for q in [contact,release,recover]]))
    for tm in sample_times:
        f=1+tm/20;s.frame_set(int(f),subframe=f-int(f))
        feet=pose(name,tm/ms)
        for b in pb:
            for prop in ['location','rotation_euler']:b.keyframe_insert(data_path=prop,frame=f,group=b.name)
        rig.keyframe_insert(data_path='["expression"]',frame=f)
        bpy.context.view_layer.update();an=anchor()
        an['groundContact']=[500,1000]
        err=max(err,abs(uv(pb['hand_l'].head)-uv(pb['support.grip'].head)))
        for side in 'rl':
            residual=abs(uv(pb['foot_'+side].head)-(rest('foot_'+side)+feet[side]));slip=max(slip,residual)
        frames.append(dict(tMs=tm,bones=matrices(),anchors=an,expression=rig['expression']))
    checks[name]=dict(maxWristPx=err,maxFootTargetPx=slip)
    (E/(name+'.json')).write_text(json.dumps(dict(id=id,animState='SkillCast' if name in skill_styles else 'Move' if name=='Run' else name,durationMs=ms,loop=name in ['Idle','Run'],events=dict(contactMs=ms*contact,releaseMs=ms*release,recoveryMs=ms*recover),samples=frames),separators=(',',':')))
    timeline.append((name,cursor,n));cursor+=n+1
    ad.action=None
ad.use_nla=True
for name,start,n in timeline:
    tr=ad.nla_tracks.new();tr.name=name;strip=tr.strips.new(name,start,bpy.data.actions[name]);strip.extrapolation='NOTHING';s.timeline_markers.new(name,frame=start)
s.frame_start=1;s.frame_end=cursor-1;s.frame_set(1)
s.camera.location.y=.04;s.render.resolution_x=s.render.resolution_y=640;s.cycles.samples=8
s.render.use_persistent_data=True
bpy.ops.wm.save_as_mainfile(filepath=str(D/'warrior-actions.blend'),compress=True)
(E/'timeline.json').write_text(json.dumps(timeline))
(E/'checks.json').write_text(json.dumps(checks,indent=2))
print(checks)
