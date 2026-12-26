"""New original, illustrative hardware. blender -b -t 6 -P scripts/studio.py"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from hardware import *
s.cycles.samples=10
s.render.image_settings.quality=88
blue=material('Enamel',(.016,.15,.75),.48,.23)
purple=material('Violet',(.36,.16,.74),.28,.35)
ivory=material('Porcelain',(.86,.88,.94),.15,.31)
soft=material('leather',(.65,.65,.74),.06,.68)
ice=material('Ice',(.12,.41,.98),.26,.25,.5)
for mat,color in [(jade,(.025,.22,.82,1)),(mint,(.14,.5,1,1))]:
 n=mat.node_tree.nodes.get('Principled BSDF')
 for k in ('Base Color','Emission Color'):n.inputs[k].default_value=color
def tube(coords,r,mat):
 cu=b.data.curves.new("tube","CURVE");cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=4
 sp=cu.splines.new('POLY');sp.points.add(len(coords)-1)
 for p,xyz in zip(sp.points,coords):p.co=(*xyz,1)
 o=b.data.objects.new('detail',cu);s.collection.objects.link(o);o.data.materials.append(mat)
def orb(x,y,z,w,d,h,mat):
 b.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,location=(x,y,z))
 ob=finish(mat,0);ob.scale=(w,d,h)
 for face in ob.data.polygons:face.use_smooth=True
 return ob
def screw(x,y,z):
 cyl(x,y,z,.085,.035,metal,.006)
 for a in [0,pi/2]:box(x,y,z+.021,.113,.019,.007,black,.001,a)
def rim(x,y,z,r,mat,w=.018):
 b.ops.mesh.primitive_torus_add(major_segments=64,minor_segments=12,major_radius=r,minor_radius=w,location=(x,y,z))
 finish(mat,0)
def save(name,k,cam=(-7,-12,13),focus=(0,0,0),w=700,ratio=1.48):
 render('studio/'+name,k,cam,focus,w,ratio)
 reset()
def show(name):
 save(name,11,(-6,-13,8.5),(0,0,.73),1050,1.555)
def selected(name):
 return os.environ.get('ART',name)==name
os.makedirs('public/studio',exist_ok=True)
reset()
if selected('chip'):
 box(0,0,0,5.2,4.4,.17,pcb)
 for j in range(10):
  box(-1.88+j*.4,0,.085,.027,4.15,.012,metal,.002)
 for x in [-2.33,2.33]:
  for y in [-1.96,1.96]:
   cyl(x,y,.087,.165,.027,gold);cyl(x,y,.12,.105,.038,black)
 for j in range(3):
  for i in [-1,1]:
   box(i*(1.65+j*.26),0,.21,.19,3.11,.28,black)
   box(i*(1.65+j*.26),0,.36,.084,3,.03,metal,.006)
 for i in range(12):
  box(-1.8+i*.32,1.82,.18,.24,.39,.23,fanmat)
  cyl(-1.74+i*.31,-1.89,.215,.116,.27,metal)
  cyl(-1.74+i*.31,-1.89,.359,.091,.019,carbon)
 box(0,0,.18,2.84,2.81,.21,black,.08)
 box(0,0,.32,2.64,2.64,.12,light,.08)
 box(0,0,.385,2.36,2.36,.06,carbon)
 for i in range(23):
  box(0,-1.055+i*.096,.428,2.16,.042,.018,gold,.006)
  box(-1.055+i*.096,0,.441,.027,2.16,.018,gold,.004)
 box(0,0,.462,.81,.75,.041,black)
 tube([(1.4,-1.6,.57),(1.42,1.38,.58),(-1.4,1.4,.58)],.044,light)
 show('socket')
 box(0,0,.59,2.41,2.41,.19,pcb,.07)
 for j in [-1,1]:
  for i in range(15):
   box(j*1.135,-1.04+i*.147,.693,.07,.087,.04,gold,.007)
 box(0,0,.777,2.18,2.18,.2,light,.097)
 box(0,0,.919,2.01,1.99,.11,metal,.094)
 logo(0,0,.977,3.6)
 show('processor')
 box(0,0,1.05,1.81,1.81,.18,material('Copper',(.72,.28,.11),.94,.26))
 for j in range(7):box(0,0,1.17+.067*j,2.92,2.78,.041,metal,.01)
 box(0,0,1.645,2.93,2.82,.18,black,.08)
 fan(0,0,1.765,1.185)
 for x in [-1.2,1.2]:
  for y in [-1.19,1.19]:screw(x,y,1.75)
 show('heatsink')
if selected('headphones'):
 for idx,(shell,band,pad) in enumerate([(ivory,purple,soft),(carbon,ice,black)]):
  for r,w,mat in [(2.16,.187,shell),(2.02,.182,pad),(2.32,.042,band)]:
   tube([(r*cos(i*pi/100),r*sin(i*pi/100),0) for i in range(-3,104)],w,mat)
  for side in [-1,1]:
   box(side*2.17,.07,0,.45,.64,.57,shell,.149)
   box(side*2.17,-.16,0,.46,.11,.58,band,.044)
   for z in [-.8,.8]:
    tube([(side*2.19,0,z*.18),(side*2.27,-.41,z),(side*2.23,-1.25,z*1.21)],.084,metal)
   for delta,r,mat in [(0,.97,shell),(.17,1.02,band),(.25,.96,shell),(.36,.89,shell),(.42,.76,band),(.49,.68,shell)]:
    cyl(side*(2.08+delta),-1.24,0,r,.18,mat,.048).rotation_euler.y=pi/2
   for i in range(3):
    box(side*2.673,-1.29,(i-1)*.126,.03,.26+i*.087,.083,band,.02).rotation_euler.x=-.29
   b.ops.mesh.primitive_torus_add(major_radius=.733,minor_radius=.318,location=(side*1.78,-1.24,0),rotation=(0,pi/2,0))
   o=finish(pad,0)
   for face in o.data.polygons:face.use_smooth=True
   cyl(side*1.81,-1.24,0,.538,.054,band,.014).rotation_euler.y=pi/2
  tube([(-2.47,-1.81,.53),(-2.41,-2.08,1.29),(-1.99,-2.19,1.92),(-.96,-2.21,2.47)],.071,band)
  orb(-.91,-2.22,2.5,.341,.17,.23,shell)
  if not idx:
   render('studio/earcup',8.38,(-13,-6,5),(0,-.14,.19),760,1.48)
   for obj in list(s.objects):
    if obj.type in ['LIGHT','CAMERA']:b.data.objects.remove(obj,do_unlink=True)
  save(['lilac','carbon'][idx],8.88,(-11,-5,14),(0,-.08,.23),840)
if selected('parts'):
 for i in range(3):
  x=(i-1)*2.94;box(x,0,0,2.85,2.85,.6,carbon,.096)
  fan(x,0,.33,1.23)
  for a in [-1,1]:
   for j in [-1,1]:screw(x+a*1.24,j*1.24,.321)
  rim(x,0,.433,1.29,ice,.025)
 save('fan',10.25,(-6,-14,12))
 box(0,0,0,5.15,3.6,.88,black,.18)
 box(0,0,.432,5.08,3.59,.145,light,.18)
 box(0,0,.518,4.82,3.25,.06,metal,.17)
 box(.25,0,.58,3.37,2.63,.065,ivory,.09)
 box(.25,.68,.632,3.37,.73,.04,blue)
 for i in range(24):box(-1+i*.102,-.88,.626,.035+(i%4)*.016,.31,.015,carbon,.001)
 for x in [-2.27,2.27]:
  for y in [-1.54,1.54]:screw(x,y,.56)
 for i in range(4):box(-1+i*.59,-1.82,-.12,.4,.09,.13,gold,.008)
 save('hd',8.42)
 cyl(0,0,-2.28,1.3,.23,carbon);cyl(0,0,-2.13,1.12,.12,metal)
 cyl(0,0,-1.69,.216,.93,carbon)
 tube([(-1.15,0,.37),(-1.15,0,-1.21),(-.9,0,-1.44),(.9,0,-1.44),(1.15,0,-1.21),(1.15,0,.37)],.12,black)
 cyl(0,0,.56,.907,3.4,black,.27)
 for i in range(28):rim(0,0,.53+i*.051,.902,fanmat,.023)
 rim(0,0,.37,.91,blue,.049)
 for x in [-1,1]:cyl(x*1.11,0,.32,.276,.39,metal).rotation_euler.y=pi/2
 cyl(0,-.92,-.44,.25,.12,metal).rotation_euler.x=pi/2
 save('mic',8.15,(8,-14,6))
 for x in [-1.54,1.54]:
  box(x,0,0,2.55,2.24,4.06,carbon,.18)
  for z,r in [(-.61,1.03),(1.02,.45)]:
   for j,mat in enumerate([metal,black,chip,black,fanmat]):
    cyl(x,-1.15-j*.025,z,r*(1-j*.126),.129,mat,.044).rotation_euler.x=pi/2
   orb(x,-1.28,z,r*.32,.16,r*.32,metal)
  box(x,-1.17,-1.844,.47,.065,.048,ice,.01)
 save('audio',8.23,(5,-14,5))
 box(0,0,0,7.5,3.32,.11,black,.051);box(0,0,.059,7.46,3.28,.04,blue,.019);box(0,0,.091,7.39,3.21,.039,fanmat,.019)
 logo(3.12,-1.12,.116,1.9)
 save('mousepad',9.12,(-6,-12,11))
 box(0,.36,0,5.52,2.69,1.09,ivory,.51)
 for sign in [-1,1]:
  ob=orb(sign*2.29,-.38,-.03,.91,2.02,.63,ivory);ob.rotation_euler.z=.25*sign
  box(sign*1.822,1.61,.14,1.29,.4,.54,black,.21)
  x=sign*.99
  cyl(x,-.51,.53,.53,.18,carbon)
  cyl(x,-.51,.71,.24,.45,black)
  cyl(x,-.51,.961,.41,.21,fanmat,.084);rim(x,-.51,1.05,.31,black)
 box(0,.83,.57,1.45,.9,.092,carbon,.042)
 for i in range(4):
  a=pi/2*i
  cyl(1.97+.43*cos(a),.57+.43*sin(a),.612,.187,.16,[blue,ice,fanmat,metal][i])
 for a in [0,pi/2]:box(-1.97,.57,.61,1.09,.34,.21,black,.05,a)
 save('pad',8.7,(3,-9,16))
def spin(objects,rotation,loc):
 from mathutils import Euler, Matrix
 m=Matrix.Translation(loc)@Euler(rotation).to_matrix().to_4x4()
 b.context.view_layer.update()
 for ob in objects:ob.matrix_world=m@ob.matrix_world
def rotor(x,y,z,r,angle=(pi/2,0,0)):
 prev=set(s.objects)
 fan(0,0,0,r)
 rim(0,0,.11,1.03*r,ice,.019)
 spin(set(s.objects)-prev,angle,(x,y,z))
def view(name,scale,cam,focus=(0,0,0),res=760):
 render('studio/'+name,scale,cam,focus,res,1.48)
 for ob in list(s.objects):
  if ob.type in ['LIGHT','CAMERA']:b.data.objects.remove(ob,do_unlink=True)
if selected('tower'):
 for n in range(3):
  color=[carbon,ivory,fanmat][n]
  box(0,1.02,0,4.46,.12,4.91,color)
  for j in [-1,1]:
   box(0,0,j*2.47,4.62,2.28,.13,color)
   for y in [-1.06,1.06]:
    box(j*2.23,y,0,.12,.14,4.83,color)
    box(j*1.78,y*.83,-2.64,.66,.38,.21,black,.048)
  box(0,0,-1.88,4.52,2.25,1.02,color)
  box(-1.35,-1.132,-1.88,1.49,.021,.65,black)
  for j in range(19):box(-2.024+j*.076,-1.15,-1.88,.027,.043,.6,fanmat,.005)
  for j in range(14):box(-1.8+j*.191,0,2.544,.112,1.58,.021,black,.006)
  box(-.47,.92,.46,3.24,.11,3.32,pcb)
  box(-1.82,.64,.99,.44,.53,2.15,metal)
  for i in range(3):box(-.71,.781,1.91,1.46,.25,.09,fanmat)
  for i in range(2):
   box(.09+i*.33,.52,1.08,.13,.79,1.46,black)
   box(.09+i*.33,.11,1.08,.136,.04,1.4,ice)
  box(-.86,.51,1.06,1.27,.71,1.31,black)
  rotor(-.86,.127,1.06,.539)
  box(-.45,-.12,-.36,3.19,1.71,.58,black)
  box(-.45,-.12,-.058,3.21,1.7,.066,metal)
  box(-.12,-.994,-.31,1.66,.042,.071,ice)
  for j in range(11):box(-1.94+.08*j,-.999,-.36,.036,.032,.36,metal,.004)
  for j in range(3):rotor(2.121,0,-1.55+1.55*j,.67,(0,pi/2,0))
  for j in range(3):tube([(.82+j*.072,.94,.56),(1.21+j*.072,.74,.16),(1.38+j*.072,-.56,-.76),(1.18+j*.072,-.33,-1.42)],.031,carbon)
  if n==2:
   box(2.53,0,0,.099,2.14,4.84,carbon)
   for j in range(11):box(2.598,-.98+j*.19,0,.143,.092,4.78,metal,.019)
   box(2.655,-.75,.61,.043,.051,2.62,ice)
  if n==0:view('inside',8.67,(1,-14,2))
  save('tower'+str(n),9.57,(10,-15,6))
if selected('cool'):
 box(0,1.15,0,8.28,2.61,.56,carbon,.098)
 for x in [-2.63,0,2.63]:fan(x,1.15,.32,1.13)
 for i in [-1,1]:
  tube([(3.79,1.05+i*.18,.345),(4.2,.17+i*.18,.43),(3.86,-1+i*.21,.49),(2.71,-1.53+i*.2,.47),(1.04,-1.8+i*.21,.39),(-.15,-1.85+i*.21,.33)],.105,black)
 cyl(-1.12,-1.87,.13,1.039,.7,black);cyl(-1.12,-1.87,.53,1.018,.12,metal);cyl(-1.12,-1.87,.64,.99,.11,carbon)
 rim(-1.12,-1.87,.73,.91,blue,.034)
 logo(-1.12,-1.87,.73,3.47)
 save('liquid',11.43,(-5,-11,14))
 for col,name in [(ivory,'snow'),(carbon,'twin')]:
  box(0,0,0,6.24,3.19,.18,pcb);box(0,0,.42,6.45,3.2,.83,col,.13)
  box(-3.31,0,.33,.142,3.49,1.21,metal)
  for i in range(32):box(-2.76+.149*i,-1.61,.325,.084,.054,.41,metal,.003)
  for i in [-1,1]:
   fan(i*1.56,0,.881,1.317)
   box(0,i*1.45,.88,1.6,.12,.061,blue)
  box(-1.24,-1.79,.15,3.66,.51,.081,pcb)
  for i in range(32):box(-2.92+.104*i,-1.94,.21,.077,.18,.044,gold,.002)
  save(name,8.66,(-6,-14,10),(0,0,.5))
