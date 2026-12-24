"""Neutral category art. blender --background --factory-startup --python scripts/peripherals.py"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.realpath(__file__)))
from hardware import *

def ellipse(x,y,z,dx,dy,dz,mat):
 b.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=40,location=(x,y,z))
 obj=finish(mat,0);obj.scale=(dx,dy,dz)
 for p in obj.data.polygons:p.use_smooth=True
 return obj

def tube(nodes,r,mat):
 cu=b.data.curves.new("profile","CURVE");cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=5
 sp=cu.splines.new('POLY');sp.points.add(len(nodes)-1)
 for p,xyz in zip(sp.points,nodes):p.co=(*xyz,1)
 o=b.data.objects.new("detail",cu);s.collection.objects.link(o);o.data.materials.append(mat)
 return o

reset()
box(0,0,-.2,7.96,3.04,.31,metal,.11)
box(0,0,.005,7.89,3,.18,black,.06)
box(0,0,.102,7.62,2.77,.028,pcb)
for row in range(6):
 x=-3.765
 widths=([1,1,1,6.25,1,1,1,1,1,1,1] if row==0 else [1+.25*(5-row)]+[1]*12+[2-.25*(5-row)]) if row<5 else [1]*15
 for col,k in enumerate(widths):
  width=k*.45
  center=x+width/2
  x+=width
  dark=col%5 or row<4
  tone=jade if (row,col) in [(5,0),(2,2),(2,3),(2,4),(3,3)] else (fanmat if dark else metal)
  box(center,(row-2.5)*.45,.24,width-.038,.408,.24,tone,.042)
  if k<2:box(center-.055,(row-2.5)*.45+.035,.363,.055,.091,.009,light,.004)
 for i in range(2):
  box(3.04+i*.425,(row-2.5)*.45,.233,.39,.404,.23,metal if i else fanmat,.044)
cyl(3.53,1.11,.34,.19,.25,black);cyl(3.53,1.11,.47,.168,.026,jade)
render('keyboard',8.83,(-5,-13,14))
reset()
# A two-piece contoured shell with a split at the scroll wheel
for side in [-1,1]:
 rings=50; length=58;vs=[];faces=[]
 for i in range(length+1):
  t=i/length
  y=(t-.5)*4.65
  rx=(.08+sin(pi*t)**.34)*1.21*(1-.098*sin(pi*(t-.25)*2))
  for j in range(rings+1):
   a=j/rings*pi*.99
   x=side*(.018+rx*sin(a))
   h=(.32+1.19*(sin(pi*t)**.56))*(1.18-.48*t)
   z=(.5+.5*cos(a))*h
   vs.append((x,y,z))
   q=i*(rings+1)+j
   if i*j:
    f=(q-rings-2,q-rings-1,q,q-1)
    faces.append(f if side==1 else tuple(reversed(f)))
 mesh=b.data.meshes.new('shell');mesh.from_pydata(vs,[],faces)
 ob=b.data.objects.new('mouse',mesh);s.collection.objects.link(ob)
 for mat in [fanmat,carbon,black,jade]:mesh.materials.append(mat)
 for p in mesh.polygons:
  j=p.index%rings;i=p.index//rings
  p.use_smooth=True;p.material_index=3 if j==38 else 2 if j in [25,37,39] or i==30 and j<25 else (1 if j>25 or i<30 else 0)
box(0,1,1.22,.43,.89,.22,black,.09).rotation_euler.x=-.4
for x in [-.14,0,.14]:cyl(x,1,1.23,.36,.09 if x else .24,jade if x else black).rotation_euler.y=pi/2
for i in range(2):box(-1.2,.48+i*.5,.77,.1,.42,.22,metal,.05)
logo(0,-.85,1.565,1.8)
render('mouse',7.12,(-9,12,10),(0,0,.7))
reset()
box(0,.18,0,4.8,1.62,1.5,metal,.43)
box(0,.18,.42,4.78,1.61,.81,black,.35)
for side in [-1,1]:
 for x in range(8):
  for y in range(7):
   cyl(side*(1.27+x*.091),y*.108-.16,.836,.029,.022,carbon,.002)
for i,(r,mat) in enumerate([(.85,carbon),(.77,metal),(.74,black),(.62,fanmat),(.59,jade),(.56,black),(.46,metal),(.435,black)]):
 cyl(0,.18,.85+.045*i,r,.19,mat,.018)
ellipse(0,.18,1.29,.36,.36,.1,material('optics',(.011,.034,.068),.87,.095))
box(0,-1.07,-.32,2.16,.87,1.13,carbon,.11)
box(0,-1.53,.14,3.5,.21,2.03,fanmat,.09)
render('cam',7.8,(-3,-8,16),(0,-.35,.05))
reset()
box(0,0,0,5.4,4.72,2.79,carbon,.14)
box(0,0,1.39,5.29,4.62,.09,fanmat,.05)
fan(0,0,1.5,1.97)
for i in range(9):
 box(0,(i-4)*.42,1.86,4.45,.053,.04,metal,.014)
for i in range(18):
 for j in range(8):
  cyl(-2.32+.265*i,-2.37,-.9+.25*j,.09,.038,black,.004).rotation_euler.x=pi/2
box(-1.78,-2.411,0,1.25,.08,1.06,black,.056)
box(-1.78,-2.455,0,.78,.08,.6,jade,.023)
render('psu',10.4,(-6,-13,9))
reset()
box(0,0,0,5.59,5.59,.17,pcb)
for x,y in [(-2.52,-2.51),(2.52,-2.51),(2.52,2.51),(-2.52,2.51)]:
 cyl(x,y,.1,.14,.04,gold);cyl(x,y,.134,.091,.075,black)
for i in range(12):
 box(-1.8+.325*i,-.26,.1,.06,4.32,.008,carbon,.003)
for i in range(10):
 box(-2.1+i*.25,2.16,.38,.19,.89,.61,fanmat)
 box(-2.1+i*.25,2.16,.7,.17,.64,.038,metal,.006)
box(-2.36,1.01,.6,.6,2.12,1.08,carbon)
for n in range(8):box(-2.35,.18+n*.225,1.15,.53,.08,.03,metal)
for i in range(4):
 box(1.1+i*.33,.87,.25,.19,3.12,.32,carbon if i%2 else metal)
 box(1.1+i*.33,.87,.416,.09,3.02,.02,black)
 for j in [-1,1]:box(1.1+i*.33,.87+1.52*j,.385,.2,.13,.23,light)
for i in range(4):box(-.72,.57,.14+i*.085,1.82-i*.19,1.8-i*.19,.1,[black,metal,carbon,light][i])
for i in range(3):
 box(-.87,-.83-.66*i,.24,3.37,.29,.27,black)
 box(-.87,-.83-.66*i,.39,3.29,.096,.023,gold)
for i in range(8):
 cyl(-1.81,-.36+i*.26,.31,.108,.35,metal)
box(1.94,-1.64,.32,1.27,1.24,.52,carbon);logo(1.94,-1.64,.6,3.1)
render('board',10.4,(-6,-11,13))
reset()
box(0,0,0,4.5,5.5,2.35,carbon,.11)
box(0,0,1.19,4.35,5.33,.06,metal,.04)
box(0,0,1.24,4.21,5.18,.05,black,.02)
for x in [-1.09,1.09]:
 for y in [-.6,1.47]:fan(x,y,1.31,.88)
box(0,-1.99,1.43,4.17,1.09,.4,fanmat,.08);logo(1.41,-2,1.65,2.35)
for i in range(16):box(-2.27,-2.49+i*.329,0,.12,.17,2.32,metal if i==4 else fanmat)
render('box',10.47,(-10,5,15))
reset()
for r,z,w,mat in [(2.23,.0,.139,metal),(2.1,.02,.21,fanmat),(2.02,.0,.13,black)]:
 tube([(r*cos(i*pi/100),r*sin(i*pi/100),z) for i in range(-4,105)],w,mat)
for side in [-1,1]:
 for offset in [-.45,.45]:
  tube([(side*2.16,-.11,offset*.48),(side*2.21,-.5,offset),(side*2.25,-1.19,offset)],.086,metal)
 for delta,r,mat in [(0,.88,black),(.22,.97,carbon),(.4,.95,jade),(.45,.91,metal),(.53,.89,fanmat)]:
  cyl(side*(1.97+delta),-1.21,0,r,.2,mat,.04).rotation_euler.y=pi/2
 b.ops.mesh.primitive_torus_add(major_radius=.76,minor_radius=.255,location=(side*1.59,-1.21,0),rotation=(0,pi/2,0))
 finish(black,0)
tube([(-2.42,-1.5,.51),(-2.37,-1.94,1.36),(-1.74,-2.01,2.31),(-1.11,-2.08,2.76)],.069,black)
ellipse(-1.04,-2.08,2.81,.32,.17,.22,fanmat)
render('headset',8.8,(-9,-4,15))
