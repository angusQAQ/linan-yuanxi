"""C05: an original, locally constructed character mesh based on its four views."""
import bpy
import math
import json
import random
from pathlib import Path
from mathutils import Vector
from math import sin, cos, pi, exp, sqrt

OUT = Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger/outputs/model-assets/c05-local-model')
OUT.mkdir(parents=True, exist_ok=True)
random.seed(505)
previous_scene = bpy.context.window.scene
scene = bpy.data.scenes.new('C05_Local_Character')
scene['asset_id'] = 'C05-boy'
scene['construction'] = 'Local parametric mesh modeling; no generation API'
bpy.context.window.scene = scene
root = bpy.data.objects.new('C05-boy', None)
scene.collection.objects.link(root)
root['asset_id'] = 'C05-boy'
root['character'] = 'Lantern festival boy, Southern Song Linan'
root['reference'] = 'C05-boy four-view reference'
objects = []

def linear(c):
    return c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4

def rgb(value):
    return tuple(linear(int(value[i:i+2], 16) / 255) for i in (1, 3, 5))

def material(name, color, roughness=.72, vertex=False):
    m = bpy.data.materials.new('C05_' + name)
    m.diffuse_color = (*rgb(color), 1)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value = (*rgb(color), 1)
    p.inputs['Roughness'].default_value = roughness
    if vertex:
        node = m.node_tree.nodes.new('ShaderNodeVertexColor')
        node.layer_name = 'Color'
        m.node_tree.links.new(node.outputs['Color'], p.inputs['Base Color'])
    return m

SKIN = material('skin', '#E9AB7B', .62)
FACE = material('face_vertex_paint', '#E9AB7B', .66, True)
EAR = material('ear_inner', '#D78E6B', .72)
LIP = material('lip', '#B56651', .75)
NOSTRIL = material('nose_shadow', '#AC674D', .8)
RED = material('vermilion_cloth', '#B84930', .84)
RED_LIGHT = material('ribbon_highlight', '#C95337', .8)
RED_DARK = material('cloth_seams', '#963723', .86)
CREAM = material('unbleached_linen', '#E4C89B', .86)
CREAM_LIGHT = material('collar_linen', '#F1DFBB', .84)
CREAM_DARK = material('linen_seams', '#BEA781', .9)
BELT = material('brown_sash', '#80603D', .85)
BELT_LIGHT = material('sash_folds', '#95714A', .87)
SHOE = material('cloth_shoes', '#41382B', .88)
SOLE = material('shoe_soles', '#B59A71', .9)
HAIR = material('dark_brown_hair', '#35251D', .66)
HAIR_LIGHT = material('hair_ridges', '#443025', .68)
HAIR_DARK = material('hair_grooves', '#281C17', .78)
WHITE = material('eye_white', '#FFF3D9', .28)
IRIS = material('brown_iris', '#754326', .26)
PUPIL = material('eye_pupil', '#1D130D', .2)
GLINT = material('eye_highlight', '#FFFCF0', .12)
NAIL = material('fingernails', '#ECC2A1', .65)

def mesh(name, vertices, faces, mat, smooth=True, color_fn=None):
    data = bpy.data.meshes.new('C05_' + name)
    data.from_pydata(vertices, [], faces)
    data.update()
    obj = bpy.data.objects.new('C05_' + name, data)
    scene.collection.objects.link(obj)
    obj.parent = root
    data.materials.append(mat)
    for poly in data.polygons:
        poly.use_smooth = smooth
    if color_fn:
        attr = data.color_attributes.new(name='Color', type='BYTE_COLOR', domain='CORNER')
        for poly in data.polygons:
            for li in poly.loop_indices:
                color = color_fn(Vector(vertices[data.loops[li].vertex_index]))
                attr.data[li].color = (*color, 1)
    objects.append(obj)
    return obj

def ellipsoid(name, center, scale, mat, segments=32, rings=20, deform=None, color_fn=None):
    center = Vector(center)
    def point(phi, theta):
        n = Vector((sin(phi)*sin(theta), -sin(phi)*cos(theta), cos(phi)))
        v = Vector((n.x*scale[0], n.y*scale[1], n.z*scale[2])) + center
        return tuple(deform(v, n, phi, theta) if deform else v)
    vertices = [point(0,0)]
    for ring in range(1, rings):
        for j in range(segments):
            vertices.append(point(pi*ring/rings, 2*pi*j/segments))
    bottom = len(vertices)
    vertices.append(point(pi,0))
    faces = [(0, 1+j, 1+(j+1)%segments) for j in range(segments)]
    for ring in range(rings-2):
        a = 1+ring*segments
        b = a+segments
        for j in range(segments):
            k = (j+1)%segments
            faces.append((a+j,b+j,b+k,a+k))
    a = 1+(rings-2)*segments
    faces += [(a+j,bottom,a+(j+1)%segments) for j in range(segments)]
    return mesh(name,vertices,faces,mat,color_fn=color_fn)

def tube(name, points, radii, mat, sides=10, depth=1, front=(0,-1,0), caps=True, ripples=0):
    points = [Vector(p) for p in points]
    vertices = []
    for i,p in enumerate(points):
        tangent = (points[min(i+1,len(points)-1)] - points[max(i-1,0)]).normalized()
        v = Vector(front)
        v = (v - tangent * v.dot(tangent)).normalized()
        u = tangent.cross(v).normalized()
        for j in range(sides):
            a = 2*pi*j/sides
            radius=radii[i]*(1+ripples*sin(5*a+i*.4))
            vertices.append(tuple(p + u*cos(a)*radius + v*sin(a)*radius*depth))
    faces = []
    for i in range(len(points)-1):
        for j in range(sides):
            k = (j+1)%sides
            faces.append((i*sides+j,(i+1)*sides+j,(i+1)*sides+k,i*sides+k))
    if caps:
        faces += [tuple(reversed(range(sides))),tuple((len(points)-1)*sides+j for j in range(sides))]
    return mesh(name,vertices,faces,mat)

def curve(name, points, radius, mat, resolution=3):
    data = bpy.data.curves.new('C05_'+name,'CURVE')
    data.dimensions = '3D'
    data.resolution_u = resolution
    data.bevel_depth = radius
    data.bevel_resolution = 1
    spline = data.splines.new('BEZIER')
    spline.bezier_points.add(len(points)-1)
    for bp,co in zip(spline.bezier_points,points):
        bp.co = co
        bp.handle_left_type = 'AUTO'
        bp.handle_right_type = 'AUTO'
    obj = bpy.data.objects.new('C05_'+name,data)
    scene.collection.objects.link(obj)
    obj.parent = root
    data.materials.append(mat)
    objects.append(obj)
    return obj

def loft(name, sections, mat, segments=48, folds=0, smooth=True, split=False):
    # sections: z, center_x, center_y, radius_x, radius_y
    vertices=[]
    for z,x,y,rx,ry in sections:
        for j in range(segments):
            a=2*pi*j/segments
            f=1+folds*(.65*sin(7*a+z*11)+.35*sin(11*a-z*7))
            vertices.append((x+sin(a)*rx*f,y-cos(a)*ry*f,z))
    faces=[]
    for i in range(len(sections)-1):
        z=sections[i][0]
        for j in range(segments):
            k=(j+1)%segments
            a=2*pi*(j+.5)/segments
            if split and z<.49 and abs(cos(a))<.09:
                continue
            faces.append((i*segments+j,i*segments+k,(i+1)*segments+k,(i+1)*segments+j))
    faces.append(tuple(reversed(range(segments))))
    faces.append(tuple((len(sections)-1)*segments+j for j in range(segments)))
    return mesh(name,vertices,faces,mat,smooth)

def ribbon(name, controls, widths, mat, cross=5, thickness=.0015):
    points=[Vector(p) for p in controls]
    vertices=[]
    for i,p in enumerate(points):
        d=points[min(i+1,len(points)-1)]-points[max(i-1,0)]
        across=Vector((-d.z,0,d.x)).normalized()
        for j in range(cross):
            t=2*j/(cross-1)-1
            v=p+across*(widths[i]*.5*t)
            v.y-=.0015*(1-t*t)
            vertices.append(tuple(v))
    faces=[]
    for i in range(len(points)-1):
        for j in range(cross-1):
            a=i*cross+j
            faces.append((a,a+1,a+cross+1,a+cross))
    obj=mesh(name,vertices,faces,mat)
    modifier=obj.modifiers.new('Fabric thickness','SOLIDIFY')
    modifier.thickness=thickness
    modifier=obj.modifiers.new('Soft cloth edges','BEVEL')
    modifier.width=.0008
    modifier.segments=2
    return obj

TORSO=[(.343,0,0,.165,.09),(.36,0,0,.163,.089),(.43,0,0,.154,.085),
       (.51,0,0,.14,.079),(.62,0,0,.122,.069),(.65,0,0,.125,.071),
       (.72,0,0,.137,.073),(.8,0,0,.153,.074),(.853,0,0,.158,.068),
       (.881,0,0,.145,.061),(.91,0,0,.06,.045),(.927,0,0,.043,.036)]

def front_surface(x,z,extra=.003):
    a,b=TORSO[0],TORSO[-1]
    for low,high in zip(TORSO,TORSO[1:]):
        if low[0]<=z<=high[0]: a,b=low,high;break
    t=max(0,min(1,(z-a[0])/(b[0]-a[0])))
    rx=a[3]*(1-t)+b[3]*t
    ry=a[4]*(1-t)+b[4]*t
    return -ry*sqrt(max(.03,1-(x/rx)**2))-extra

# Soft, faceted trouser volumes and cloth shoes.
for side in [-1,1]:
    label='L' if side<0 else 'R'
    center=side*.078
    loft('pants_'+label,[
        (.118,center,0,.027,.032),(.14,center,0,.036,.04),
        (.16,center,0,.05,.05),(.185,side*.082,0,.059,.057),(.23,side*.082,0,.063,.059),
        (.28,side*.082,.005,.065,.061),(.36,side*.07,.002,.062,.06),
        (.43,side*.066,0,.065,.057),(.48,side*.064,0,.063,.056)],CREAM,32,.055,False)
    loft('ankle_wrap_'+label,[(.091,center,0,.026,.032),(.101,center,0,.03,.034),
         (.12,center,0,.029,.035),(.134,center,0,.029,.034)],BELT,32,.015)
    for z in [.098,.111,.125]:
        curve('ankle_fold_'+label+str(z),[(center+.03*sin(a),-.035*cos(a),z+.001*cos(3*a)) for a in [2*pi*j/24 for j in range(25)]],.0012,BELT_LIGHT)
    loft('sole_'+label,[(.006,center,-.026,.04,.085),(.012,center,-.027,.046,.092),
         (.026,center,-.027,.046,.091),(.032,center,-.026,.044,.088)],SOLE,40)
    loft('shoe_'+label,[(.027,center,-.027,.043,.087),(.04,center,-.03,.044,.086),
         (.061,center,-.024,.04,.072),(.081,center,-.009,.033,.047),
         (.104,center,0,.026,.032)],SHOE,40)
    curve('shoe_sole_stitch_'+label,[(center+.044*sin(a),-.027-.089*cos(a),.029) for a in [2*pi*j/40 for j in range(41)]],.0011,CREAM_DARK)
    curve('shoe_center_seam_'+label,[(center,-.115,.035),(center,-.095,.054),(center,-.062,.072),(center,-.03,.081)],.0011,SOLE)

# Layered, side-slit cross-collar tunic.
loft('inner_tunic',[(z,x,y,rx*.90,ry*.90) for z,x,y,rx,ry in TORSO],CREAM,48)
tunic=loft('red_wrap_tunic',TORSO,RED,64,.021,True,True)
for z,rx,ry in [(.352,.164,.09)]:
    curve('tunic_hem',[(rx*sin(a),-ry*cos(a)-.001,.352+.001*cos(a*4)) for a in [2*pi*j/64 for j in range(65)]],.0013,RED_DARK)
for side in [-1,1]:
    x=side*.15
    curve('side_slit_'+str(side),[(side*.165,-.004,.35),(side*.153,-.004,.43),(side*.145,-.004,.49)],.0011,RED_DARK)
ellipsoid('neck',(0,0,.936),(.043,.036,.062),SKIN)

for side in [-1,1]:
    label='L' if side<0 else 'R'
    shoulder=Vector((side*.095,0,.835))
    cuff=Vector((side*.348,0,.721))
    direction=(cuff-shoulder).normalized()
    points=[shoulder,Vector((side*.152,0,.831)),Vector((side*.205,0,.802)),Vector((side*.26,0,.771)),cuff]
    tube('sleeve_'+label,points,[.047,.069,.077,.074,.0665],RED,40,.78,ripples=.021)
    direction=(cuff-points[-2]).normalized()
    # A hollow linen cuff, with a narrow inner wall visible around the arm.
    p0=cuff-direction*.015
    p1=cuff+direction*.021
    u=direction.cross(Vector((0,-1,0))).normalized()
    v=Vector((0,-1,0))
    verts=[]
    for center,r in [(p0,.072),(p1,.072),(p1,.065),(p0,.065)]:
        for j in range(40):
            a=2*pi*j/40
            verts.append(tuple(center+u*cos(a)*r+v*sin(a)*r*.78))
    faces=[]
    for i in range(4):
        nxt=(i+1)%4
        for j in range(40):
            k=(j+1)%40
            faces.append((i*40+j,nxt*40+j,nxt*40+k,i*40+k))
    mesh('linen_cuff_'+label,verts,faces,CREAM_LIGHT)
    wrist=cuff+direction*.061
    tube('wrist_'+label,[cuff-direction*.012,cuff+direction*.021,wrist],[.022,.023,.019],SKIN,20,.8)
    d=Vector((side*.42,0,-.907)).normalized()
    across=Vector((.907,0,side*.42))
    palm=wrist+d*.029+Vector((0,-.002,0))
    hand=ellipsoid('palm_'+label,palm,(.025,.013,.035),SKIN,24,16)
    hand.rotation_mode='QUATERNION'
    # The ellipsoid is authored in world space; rotate its local vertices about its center.
    rotation=Vector((0,0,1)).rotation_difference(d)
    for vertex in hand.data.vertices:
        vertex.co=palm+rotation@(vertex.co-palm)
    for finger,(offset,length) in enumerate([(-.017,.031),(-.0055,.039),(.006,.036),(.017,.028)]):
        start=palm+across*offset+d*.018
        end=start+d*length+across*offset*.12+Vector((0,-.003,0))
        mid=start.lerp(end,.55)+Vector((0,-.003,0))
        tube('finger_'+label+str(finger),[start,mid,end,end+d*.0015],[.0063,.0055,.0042,.001],SKIN,10,.82)
        nailcenter=end-d*.006+Vector((0,-.0043,0))
        nail=ellipsoid('nail_'+label+str(finger),nailcenter,(.0032,.0006,.005),NAIL,12,8)
    thumbbase=palm-across*.020-d*.005
    thumbend=thumbbase-across*.021+d*.019+Vector((0,-.004,0))
    tube('thumb_'+label,[thumbbase,thumbbase.lerp(thumbend,.52),thumbend],[.009,.007,.003],SKIN,12,.85)

# Cream inner V and the overlapping collar strips.
inner_points=[(-.044,.925),(0,.851),(.044,.925)]
mesh('inner_neckline',[(x,front_surface(x,z,.005),z) for x,z in inner_points],[(0,1,2)],CREAM_LIGHT)
for name,path,width in [
    ('under_collar',[(.043,.93),(.029,.91),(.007,.882),(-.007,.865)],.024),
    ('cross_collar',[(-.043,.932),(-.027,.909),(-.007,.884),(.018,.853),(.042,.818),(.064,.782),(.087,.74),(.109,.688),(.11,.66)],.027),
]:
    ribbon(name,[(x,front_surface(x,z,.008 if name=='cross_collar' else .005),z) for x,z in path],[width]*len(path),CREAM_LIGHT)
curve('rear_collar',[(.046*sin(a),-.037*cos(a),.927+.003*cos(a)) for a in [pi/2+pi*j/24 for j in range(25)]],.009,CREAM_LIGHT)

# Gathered, folded brown fabric sash and separate hanging ends.
loft('sash',[(.626,0,0,.126,.074),(.634,0,0,.129,.076),(.658,0,0,.13,.078),(.675,0,0,.127,.074)],BELT,64,.012)
for i,z in enumerate([.635,.65,.668]):
    curve('sash_fold_'+str(i),[(.13*sin(a),-.079*cos(a),z+.002*sin(2*a+i)) for a in [2*pi*j/64 for j in range(65)]],.0018,BELT_LIGHT)
ellipsoid('sash_knot',(-.033,-.091,.654),(.023,.016,.026),BELT,28,18)
curve('sash_knot_twist',[(-.045,-.095,.674),(-.026,-.109,.661),(-.025,-.109,.649),(-.041,-.095,.631)],.007,BELT_LIGHT)
ribbon('long_sash_tail',[(-.039,-.097,.641),(-.049,-.100,.60),(-.054,-.105,.54),(-.058,-.107,.47),(-.066,-.111,.405)],[.032,.033,.031,.032,.035],BELT)
ribbon('short_sash_tail',[(-.02,-.095,.639),(-.014,-.104,.60),(-.012,-.105,.54),(-.005,-.107,.464)],[.027,.027,.025,.027],BELT_LIGHT)

# A continuous facial surface with a modeled nose, cheeks, jaw, and chin.
def face_shape(v,n,phi,theta):
    if n.z<-.25:
        v.x*=1-.04*((-n.z-.25)/.75)
    if n.y<0:
        front=max(0,cos(theta))**10
        v.y-=front*(.020*exp(-(v.x/.013)**2-((v.z-1.066)/.016)**2)
                    +.006*exp(-(v.x/.009)**2-((v.z-1.09)/.025)**2))
        v.y-=front*.0035*(exp(-((v.x-.067)/.034)**2-((v.z-1.055)/.032)**2)
                          +exp(-((v.x+.067)/.034)**2-((v.z-1.055)/.032)**2))
        v.y-=max(0,cos(theta))**4*.028*exp(-((v.z-.987)/.033)**2)
    return v

def face_color(v):
    base=Vector(rgb('#EAB182'))
    cheek=exp(-((abs(v.x)-.075)/.032)**2-((v.z-1.054)/.026)**2)*max(0,-v.y/.12)
    pink=Vector(rgb('#DE8E73'))
    return tuple(base.lerp(pink,min(.55,cheek*.5)))

head=ellipsoid('head',(0,.001,1.102),(.139,.112,.153),FACE,96,64,face_shape,face_color)
def head_front(x,z):
    latitude=sqrt(max(.01,1-((z-1.102)/.153)**2))
    front_cos=sqrt(max(0,1-(x/(.139*latitude))**2))
    return .001-.112*sqrt(max(.02,1-(x/.139)**2-((z-1.102)/.153)**2))-front_cos**4*.028*exp(-((z-.987)/.033)**2)

def eye_patch(name,x,z,rx,rz,offset,bulge,mat):
    segments=40
    rings=10
    vertices=[(x,head_front(x,z)-offset-bulge,z)]
    for i in range(1,rings+1):
        radius=i/rings
        for j in range(segments):
            a=2*pi*j/segments
            vx=x+rx*cos(a)*radius
            vz=z+rz*sin(a)*radius
            vy=head_front(vx,vz)-offset-bulge*sqrt(max(0,1-radius*radius))
            vertices.append((vx,vy,vz))
    faces=[(0,1+j,1+(j+1)%segments) for j in range(segments)]
    for i in range(rings-1):
        a=1+i*segments
        b=a+segments
        for j in range(segments):
            k=(j+1)%segments
            faces.append((a+j,b+j,b+k,a+k))
    return mesh(name,vertices,faces,mat)

for side in [-1,1]:
    label='L' if side<0 else 'R'
    ellipsoid('ear_'+label,(side*.136,.001,1.08),(.025,.018,.036),SKIN,32,20)
    ellipsoid('inner_ear_'+label,(side*.145,-.015,1.081),(.013,.003,.024),EAR,24,16)
    curve('ear_fold_'+label,[(side*.144,-.019,1.097),(side*.151,-.020,1.091),(side*.149,-.020,1.074),(side*.142,-.018,1.069)],.0022,SKIN)
    x=side*.051
    eye_patch('eye_white_'+label,x,1.106,.027,.028,.001,.0045,WHITE)
    eye_patch('iris_'+label,x,1.106,.0185,.022,.006,.0006,IRIS)
    eye_patch('pupil_'+label,x,1.107,.0115,.0165,.0073,.0006,PUPIL)
    eye_patch('eye_glint_'+label,x-.005,1.114,.0032,.0038,.009,.0004,GLINT)
    eye_patch('eye_glint_small_'+label,x+.006,1.10,.0013,.0015,.009,.0003,GLINT)
    # Delicate lid rims follow the visible eye rather than using a full dark outline.
    upper=[(x+.027*cos(a),head_front(x+.027*cos(a),1.106+.028*sin(a))-.0018,1.106+.028*sin(a)) for a in [pi*j/16 for j in range(17)]]
    curve('upper_lid_'+label,upper,.0017,HAIR_DARK)
    lower=[(x+.027*cos(a),head_front(x+.027*cos(a),1.106+.028*sin(a))-.0015,1.106+.028*sin(a)) for a in [pi+pi*j/16 for j in range(17)]]
    curve('lower_lid_'+label,lower,.0015,SKIN)
    brow_xz=[(x+side*.027,1.148),(x+side*.013,1.156),(x-side*.006,1.157),(x-side*.022,1.151)]
    brow=[(bx,head_front(bx,bz)-.003,bz) for bx,bz in brow_xz]
    tube('eyebrow_'+label,brow,[.0008,.0041,.004,.001],HAIR,10,.38)
    ellipsoid('nostril_'+label,(side*.0068,-.132,1.055),(.0023,.0013,.0014),NOSTRIL,16,10)
curve('smile',[(x,head_front(x,z)-.0015,z) for x,z in [(-.026,1.023),(-.015,1.018),(0,1.017),(.015,1.018),(.026,1.023)]],.0015,LIP)
curve('lower_lip',[(x,head_front(x,z)-.002,z) for x,z in [(-.013,1.013),(0,1.011),(.013,1.013)]],.0018,SKIN)

# Sculpted hair cap, swept fringe, tied double buns, and cloth ribbon tails.
hair_center=Vector((0,.006,1.105))
def hair_point(phi,theta,offset=0):
    ripple=1+.012*sin(17*theta+2*phi)+.007*sin(27*theta-phi)
    return hair_center+Vector((.146*sin(phi)*sin(theta)*ripple,
                               -.119*sin(phi)*cos(theta)*ripple,
                               .160*cos(phi)))+Vector((0,0,offset))

segments=80
rings=28
vertices=[]
for i in range(rings+1):
    for j in range(segments):
        theta=2*pi*j/segments
        boundary=1.73-.55*cos(theta)+.035*sin(13*theta)
        phi=.012+(boundary-.012)*i/rings
        vertices.append(tuple(hair_point(phi,theta)))
faces=[]
for i in range(rings):
    for j in range(segments):
        k=(j+1)%segments
        faces.append((i*segments+j,(i+1)*segments+j,(i+1)*segments+k,i*segments+k))
faces.append(tuple(reversed(range(segments))))
mesh('hair_cap',vertices,faces,HAIR)

def bezier3(a,b,c,t):
    return Vector(a)*(1-t)**2+Vector(b)*2*t*(1-t)+Vector(c)*t*t

locks=[
    ((-.04,-.04,1.254),(-.105,-.112,1.222),(-.12,-.082,1.119),.024),
    ((.016,-.046,1.258),(-.063,-.132,1.226),(-.091,-.113,1.158),.032),
    ((.05,-.025,1.253),(-.013,-.137,1.223),(-.04,-.127,1.155),.032),
    ((.065,-.015,1.248),(.043,-.13,1.223),(.068,-.116,1.171),.029),
    ((.098,.008,1.224),(.125,-.087,1.183),(.12,-.063,1.121),.023),
]
for i,(a,b,c,width) in enumerate(locks):
    pts=[bezier3(a,b,c,t) for t in [j/16 for j in range(17)]]
    radii=[max(.0008,width*(sin(pi*(j/16*.87+.1)))**.65*(1-j/16*.85)) for j in range(17)]
    radii[-1]=.0006
    tube('swept_fringe_'+str(i),pts,radii,HAIR if i%2 else HAIR_LIGHT,14,.45)
    curve('fringe_ridge_'+str(i),[tuple(p+Vector((0,-.004,0))) for p in pts[3:15:2]],.0008,HAIR_LIGHT)
for j in range(18):
    theta=2*pi*(j+.25)/18
    boundary=1.73-.55*cos(theta)+.035*sin(13*theta)
    pts=[hair_point(.18+(boundary-.25)*k/18,theta+.045*sin(pi*k/18)) for k in range(19)]
    pts=[tuple(p+(p-hair_center).normalized()*.0012) for p in pts]
    curve('hair_flow_'+str(j),pts,.0005,HAIR_LIGHT if j%3 else HAIR_DARK,2)

for side in [-1,1]:
    label='L' if side<0 else 'R'
    c=Vector((side*.127,.017,1.267))
    def bun_deform(v,n,phi,theta):
        return c+(v-c)*(1+.055*sin(theta*5+phi*3))
    ellipsoid('hair_bun_'+label,c,(.045,.042,.044),HAIR,40,24,bun_deform)
    # Several irregular curved ridges suggest coiled hair, rather than a smooth ball.
    for band in range(6):
        a=2*pi*band/6
        pts=[]
        for k in range(13):
            p=.3+(pi-.6)*k/12
            theta=a+.55*sin(p)
            pts.append(tuple(c+Vector((.0458*sin(p)*sin(theta),-.0428*sin(p)*cos(theta),.0448*cos(p)))))
        curve('bun_twist_'+label+str(band),pts,.0013,HAIR_LIGHT if band%2 else HAIR_DARK,2)
    ribbon_center=Vector((side*.119,.006,1.24))
    curve('bun_red_tie_'+label,[tuple(ribbon_center+Vector((.036*cos(a),.032*sin(a),.003*sin(a*2)))) for a in [2*pi*j/32 for j in range(33)]],.006,RED_LIGHT)
    ribbon('hair_ribbon_long_'+label,[(side*.127,.02,1.239),(side*.144,.029,1.212),(side*.151,.038,1.175),(side*.165,.032,1.145)],[.017,.019,.02,.016],RED)
    ribbon('hair_ribbon_short_'+label,[(side*.13,.019,1.237),(side*.16,.013,1.217),(side*.174,.016,1.19)],[.016,.019,.014],RED_LIGHT)

# Convert all curve geometry and apply only our own cloth modifiers for a portable GLB.
bpy.context.view_layer.update()
for obj in list(objects):
    if obj.type=='CURVE':
        depsgraph=bpy.context.evaluated_depsgraph_get()
        data=bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph))
        replacement=bpy.data.objects.new(obj.name+'_mesh',data)
        scene.collection.objects.link(replacement)
        replacement.parent=root
        objects[objects.index(obj)]=replacement
        bpy.data.objects.remove(obj,do_unlink=True)
    elif obj.modifiers:
        bpy.context.view_layer.objects.active=obj
        obj.select_set(True)
        for modifier in list(obj.modifiers):
            bpy.ops.object.modifier_apply(modifier=modifier.name)
        obj.select_set(False)

for obj in scene.objects:
    obj.select_set(False)
root.select_set(True)
for obj in objects:
    obj.select_set(True)
bpy.context.view_layer.objects.active=root
bpy.ops.export_scene.gltf(filepath=str(OUT/'C05-boy.glb'),export_format='GLB',use_selection=True,use_active_scene=True,
                          export_materials='EXPORT',export_extras=True,export_animations=False,
                          export_apply=True,export_vertex_color='MATERIAL')

# A separate studio setup is retained only in the editable source and previews.
scene.render.engine='BLENDER_EEVEE'
scene.render.resolution_x=1200
scene.render.resolution_y=1400
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX'
looks={item.identifier for item in scene.view_settings.bl_rna.properties['look'].enum_items}
if 'AgX - Medium High Contrast' in looks:
    scene.view_settings.look='AgX - Medium High Contrast'
world=bpy.data.worlds.new('C05_Studio_World')
world.use_nodes=True
nodes=world.node_tree.nodes
background=next((n for n in nodes if n.type=='BACKGROUND'),None) or nodes.new('ShaderNodeBackground')
output=next((n for n in nodes if n.type=='OUTPUT_WORLD'),None) or nodes.new('ShaderNodeOutputWorld')
world.node_tree.links.new(background.outputs[0],output.inputs[0])
background.inputs[0].default_value=(.42,.42,.42,1)
background.inputs[1].default_value=.65
scene.world=world
camera_data=bpy.data.cameras.new('C05_Studio_Camera')
camera_data.type='ORTHO'
camera_data.ortho_scale=1.6
camera=bpy.data.objects.new('C05_Studio_Camera',camera_data)
scene.collection.objects.link(camera)
camera.location=(0,-4,.68)
camera.rotation_euler=(Vector((0,0,.66))-camera.location).to_track_quat('-Z','Y').to_euler()
scene.camera=camera
for name,location,power,size in [('Key',(-2,-3,4),250,3),('Fill',(2,-2,2),120,3),('Rim',(0,2,3),250,2.5)]:
    data=bpy.data.lights.new('C05_Studio_'+name,'AREA')
    data.energy=power
    data.shape='DISK'
    data.size=size
    light=bpy.data.objects.new('C05_Studio_'+name,data)
    scene.collection.objects.link(light)
    light.location=location
    light.rotation_euler=(Vector((0,0,.7))-light.location).to_track_quat('-Z','Y').to_euler()

report={'asset':'C05-boy','method':'local procedural mesh modeling','scene':scene.name,
        'mesh_objects':len(objects),'vertices':sum(len(o.data.vertices) for o in objects),
        'triangles':sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in objects),
        'materials':sorted({m.name for o in objects for m in o.data.materials if m}),
        'rigged':False,'source_reference':'C05-boy/sheet.png','glb':str(OUT/'C05-boy.glb')}
(OUT/'build-report.json').write_text(json.dumps(report,indent=2))
bpy.data.libraries.write(str(OUT/'C05-boy.blend'),{scene},fake_user=True,compress=True)
bpy.context.window.scene=previous_scene
print(json.dumps(report))
