"""Original category illustrations. Run with Blender 4.3 in background from the repository root."""
import bpy as b, math as m, os
from mathutils import Vector
from math import pi, sin, cos
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=12
s.cycles.use_denoising=False
s.render.film_transparent=True
s.render.image_settings.file_format='WEBP'
s.render.image_settings.quality=90
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.world.color=(.28,.32,.4)
def material(name,c,metal=.5,rough=.3,emit=0):
 mat=b.data.materials.new(name);mat.use_nodes=True
 node=mat.node_tree.nodes.get('Principled BSDF')
 node.inputs['Base Color'].default_value=(*c,1)
 node.inputs['Roughness'].default_value=rough
 node.inputs['Metallic'].default_value=metal
 if emit:
  node.inputs['Emission Color'].default_value=(*c,1);node.inputs['Emission Strength'].default_value=emit
 return mat
carbon=material('graphite',(.028,.035,.048),.74)
metal=material('satin',(.32,.38,.46),.92,.26)
light=material('palladium',(.63,.67,.7),.9,.25)
black=material('abs',(.006,.009,.014),.25)
fanmat=material('fan',(.035,.045,.061),.38,.36)
chip=material('ceramic',(.044,.05,.054),.28)
gold=material('contact',(.77,.44,.095),.84)
pcb=material('pcb',(.008,.075,.06),.26)
jade=material('jade',(.018,.87,.57),.24,.24,.55)
mint=material('light',(.18,1,.71),.2,.22,1.5)
def reset():
 b.ops.object.select_all(action='SELECT');b.ops.object.delete(use_global=False)
def finish(mat,r):
 o=b.context.object;o.data.materials.append(mat)
 if r:
  mod=o.modifiers.new('edge','BEVEL');mod.width=r;mod.segments=3
  o.modifiers.new('normal','WEIGHTED_NORMAL')
 return o
def box(x,y,z,w,d,h,mat=carbon,r=.035,a=0):
 b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=b.context.object;o.scale=(w,d,h)
 b.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.rotation_euler.z=a
 return finish(mat,r)
def cyl(x,y,z,rad,h,mat=carbon,r=.02):
 b.ops.mesh.primitive_cylinder_add(vertices=72,radius=rad,depth=h,location=(x,y,z));return finish(mat,r)
def poly(points,z,d,mat,r=.008):
 n=len(points)
 mesh=b.data.meshes.new('machined')
 mesh.from_pydata([(x,y,z+level) for level in (0,d) for x,y in points],[],[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)])
 obj=b.data.objects.new('machined',mesh);s.collection.objects.link(obj);b.context.view_layer.objects.active=obj
 return finish(mat,r)
def render(name,scale=10,cam=(-7,-11,11),focus=(0,0,0),res=680,ratio=1.48):
 b.ops.object.camera_add(location=cam);s.camera=b.context.object;s.camera.data.type='ORTHO';s.camera.data.ortho_scale=scale
 s.camera.rotation_euler=(Vector(focus)-s.camera.location).to_track_quat('-Z','Y').to_euler()
 for pos,wat,col,size in [((-3,-6,9),1450,(.95,.98,1),7),((2,6,3),1800,(.18,1,.76),4),((6,-1,4),520,(.6,.75,1),3),((-6,4,3),860,(.86,.94,1),4)]:
  b.ops.object.light_add(type='AREA',location=pos)
  l=b.context.object;l.data.energy=wat;l.data.size=size;l.data.color=col
  l.rotation_euler=(Vector((0,0,0))-l.location).to_track_quat('-Z','Y').to_euler()
 s.render.resolution_x=res;s.render.resolution_y=round(res/ratio)
 s.render.filepath=os.path.abspath('public/'+name+'.webp');b.ops.render.render(write_still=True)
def logo(x,y,z,k=1):
 for i in range(3):box(x+(i-1)*.081*k,y,z,.053*k,(.14+i*.049)*k,.012,jade,.006,-.35)
def fan(x,y,z,k=1):
 for rad,d,mat in [(1.11,0,metal),(1.07,.024,black),(1.02,.038,carbon),(.995,.048,black)]:
  cyl(x,y,z+d,k*rad,.09,mat)
 for i in range(11):
  a=2*pi*i/11
  points=[(x+u*k*cos(a+t),y+u*k*sin(a+t)) for u,t in [(.22,-.18),(.55,-.02),(.81,.17),(.99,.41),(.95,.61),(.78,.58),(.54,.48),(.23,.26)]]
  poly(points,z+.1,.068,fanmat,.016)
  poly(points[1:4],z+.166,.009,carbon,.002)
 cyl(x,y,z+.17,.31*k,.13,carbon)
 cyl(x,y,z+.243,.266*k,.02,metal,.007)
 cyl(x,y,z+.259,.25*k,.018,black,.007);logo(x,y,z+.274,k)
def fins():
 box(0,0,-.35,7.38,2.8,.19,black,.08)
 box(.06,0,-.198,7.21,2.74,.1,pcb)
 box(-1.2,-1.47,-.19,3.92,.43,.09,pcb)
 for i in range(58):box(-3.08+i*.065,-1.583,-.14,.046,.17,.01,gold,.002)
 box(0,0,-.08,7.18,2.64,.12,carbon)
 for i in range(92):box(-3.54+.078*i,0,.21,.025,2.64,.55,metal,.006)
 for i in [-1,1]:box(0,i*1.168,.39,7.2,.22,.14,carbon)
 box(-3.79,0,0,.105,3.38,1.13,metal)
 box(-3.94,1.69,.04,.51,.09,1.13,metal)
 for i in range(4):box(-3.86,-1.16+.67*i,-.18,.13,.46,.22,black)
 for i in range(14):box(-3.847,-1.35+.21*i,.28,.02,.135,.31,carbon,.01,.02)
if __name__ == "__main__":
 reset();fins()
 box(0,0,.61,7.53,2.91,.33,carbon,.14)
 for sg in [1,-1]:
  box(0,sg*1.412,.67,7.28,.125,.21,metal)
  box(-.1,sg*1.483,.69,3.16,.035,.06,jade,.009)
  for i in [-1,1]:
   poly([(i*x,sg*y) for x,y in [(1.28,.14),(2.21,1.15),(3.35,1.18),(3.7,.64),(3.7,1.26),(3.5,1.415),(1.77,1.415),(.98,.25)]],.78,.06,metal)
   box(3.5*i,sg*.91,.861,.51,.058,.025,mint,.012,.88*sg*i)
   for j in range(3):box(i*(1.48+.105*j),sg*1.245,.835,.06,.24,.056,black,.006,.6*sg*i)
  for x in [-3.5,-1.12,1.12,3.5]:
   cyl(x,sg*1.255,.867,.055,.018,black,.005)
   cyl(x,sg*1.255,.882,.03,.012,light,.005)
 for x in [-2.405,0,2.405]:fan(x,0,.823,1.047)
 render('gpu',9.45,(-5,-13,11),(0,0,.25),1380,1.52)
 reset()
 box(0,0,0,3.5,3.5,.22,pcb)
 for i in range(19):
  for side in [-1,1]:
   box(-1.55+.174*i,side*1.624,.127,.09,.114,.043,gold,.009)
   box(side*1.614,-1.55+.174*i,.127,.114,.07,.043,gold,.009)
 box(0,0,.18,3.05,3.05,.22,metal,.12);box(0,0,.313,2.96,2.96,.14,light,.09)
 for a in [-1,1]:
  for j in [-1,1]:box(j*1.45,a*.8,.34,.23,.22,.138,carbon)
 logo(0,0,.4,4)
 render('cpu',6.3,(-6,-11,15))
 reset()
 for y in [-.83,.83]:
  box(0,y,0,6.5,1.51,.13,black,.04)
  for i in range(70):box(-3.1+.09*i,y-.695,.07,.065,.175,.024,gold,.003)
  box(0,y+.12,.14,6.62,1.13,.23,metal,.073)
  box(0,y+.13,.256,6.3,.88,.07,carbon)
  for n in range(9):box(-2.35+.57*n,y+.12,.3,.21,.82,.06,chip,.01,.55)
  box(0,y+.674,.24,6.1,.119,.1,mint)
  box(0,y,.33,1.68,.59,.08,black);logo(0,y,.38,1.66)
 render('ram',8.75,(-6,-11,15))
 reset()
 box(0,0,0,6.3,1.85,.13,black)
 for i in range(24):box(-3.15,-.85+i*.074,.06,.23,.051,.016,gold,.002)
 for i in range(4):box(-2.12+1.36*i,0,.14,1.25,1.55,.16,chip)
 box(.36,0,.22,4.1,1.57,.08,carbon)
 for i in range(18):box(-.52+i*.149,0,.273,.06,1.4,.042,metal,.01,-.27)
 box(-1.15,0,.27,.88,1.5,.09,jade);cyl(3.08,0,.08,.22,.03,gold);cyl(3.09,0,.11,.16,.03,black)
 render('ssd',8.64,(-6,-11,17))
 reset()
 box(0,0,0,6.1,3.52,.27,carbon,.1)
 box(0,0,.15,5.89,3.27,.03,black)
 for i in range(32):
  h=.22+1.05*(sin(i*.168-1.2)**2)+i*.034
  box(-2.75+i*.178,-1.45+h/2,.19,.143,h,.01,jade if i%4 else pcb,.005)
 box(0,-1.94,-.18,.55,1.63,.23,metal)
 for i in [-1,1]:box(.85*i,-2.72,-.22,1.89,.2,.22,carbon,.04,-.26*i)
 render('monitor',8.55,(4,-6,19),(0,-.46,0))
 reset();box(0,0,-.17,3.77,3.77,.89,carbon,.16);fan(0,0,.24,1.54)
 for i in [-1,1]:
  for j in [-1,1]:cyl(i*1.65,j*1.65,.35,.086,.05,metal)
 render('cooler',7.1)
