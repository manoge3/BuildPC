"""Original, separable cooler assembly. Run blender -b -t 4 --python scripts/showcase.py."""
import os,sys
sys.path.insert(0, os.path.dirname(__file__))
from hardware import *

steel=material('milled edges',(.69,.7,.71),.78,.26)
al=material('brushed aluminium',(.33,.34,.35),.84,.32)
smoke=material('anodised',(.04,.044,.046),.63,.34)
rubber=material('polymer',(.012,.013,.014),.15,.36)
board=material('substrate',(.025,.03,.024),.33,.38)
lime=material('cobalt',(.012,.18,.96),.08,.28,.21)
copper=material('pipe',(.77,.37,.15),.86,.26)
s.cycles.samples=18
s.render.image_settings.quality=88
s.world.color=(.39,.39,.38)

def plate(name):
 b.ops.object.camera_add(location=(-9,-14,11))
 cam=b.context.object
 s.camera=cam
 cam.data.type='ORTHO'
 cam.data.ortho_scale=8.95
 cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
 for pos,power,color,size in [((-4,-5,10),900,(1,.98,.96),6),((1,5,6),1600,(1,1,1),5),((8,1,3),1200,(.86,.91,1),4),((-7,4,2),720,(1,.97,.93),3),((0,-6,-2),130,(.34,.61,1),2)]:
  b.ops.object.light_add(type='AREA',location=pos)
  l=b.context.object;l.data.energy=power;l.data.size=size;l.data.color=color
  l.rotation_euler=(-l.location).to_track_quat('-Z','Y').to_euler()
 s.render.resolution_x=1344;s.render.resolution_y=864
 s.render.filepath=os.path.abspath('public/assembly-'+name+'.webp')
 b.ops.render.render(write_still=True)

def screw(x,y,z):
 cyl(x,y,z,.064,.03,black,.003)
 cyl(x,y,z+.018,.046,.02,al,.004)
 for a in [.56,2.13]:box(x,y,z+.029,.058,.011,.003,black,.001,a)

reset()
box(0,0,-.092,7.41,2.8,.16,smoke,.064)
box(0,0,.04,7.34,2.75,.075,board,.02)
for i in range(76):
 x=-3.49+i*.091
 for side in [1,-1]:
  box(x,side*1.18,.08,.014,.33,.004,al if i%7==0 else smoke,.001)
  if i%2:cyl(x,side*1.29,.082,.019,.005,gold,.001)
for offset,n in [(-3.08,10),(-2.34,49)]:
 box(offset+(n-1)*.032,-1.49,.024,n*.064,.34,.075,board,.01)
 for i in range(n):box(offset+i*.064,-1.544,.066,.045,.211,.01,gold,.001)
box(-.53,0,.14,1.43,1.37,.104,carbon)
box(-.53,0,.22,.92,.92,.074,steel)
for x in [-3.45,-3.04,-2.59,-2.07,-1.61,.59,1.08,1.81,2.39,2.87,3.3]:
 for i in range(5):
  y=-.94+.46*i
  if x in [-3.45,1.81]:
   cyl(x,y,.139,.115,.148,smoke)
   cyl(x,y,.218,.104,.02,al)
  else:
   box(x,y,.139,.32,.31,.116,rubber if i%2 else smoke,.016)
   for j in range(4):box(x-.101+j*.065,y-.163,.119,.031,.062,.03,metal,.001)
box(2.67,-1.31,.19,1.19,.29,.26,black)
for i in range(8):
 for j in range(2):box(2.2+i*.138,-1.46,.13+j*.12,.099,.025,.097,carbon,.001)
box(-3.74,0,.23,.084,3.23,.78,al)
box(-3.91,1.57,.23,.4,.09,.78,steel)
for j in range(4):box(-3.79,-1.12+.66*j,.088,.13,.5,.221,black)
for j in range(14):box(-3.786,-1.32+.205*j,.41,.047,.113,.19,smoke,.009)
plate('pcb')

reset()
for i in range(107):
 x=-3.52+.066*i
 if i not in [30,31,76,77]:
  box(x,0,0,.029,2.57,.49,al,.004)
for side in [1,-1]:
 for j in range(2):
  c=cyl(0,side*(1.234+j*.12),-.11+j*.145,.085,6.65,copper,.015)
  c.rotation_euler.y=pi/2
  for i in [1,-1]:
   cyl(3.284*i,side*(1.234+j*.12),-.09,.089,.355,copper,.024)
 box(0,side*.685,.217,7.05,.133,.11,smoke,.012)
 for x in [-3.19,-1.21,1.21,3.19]:
  cyl(x,side*1.14,.25,.098,.17,metal)
  screw(x,side*1.14,.34)
plate('sink')

def ring(x,r0,r1,z,d,mat):
 n=96
 verts=[(x+r*cos(i*2*pi/n),r*sin(i*2*pi/n),h) for r,h in [(r0,z),(r1,z),(r1,z+d),(r0,z+d)] for i in range(n)]
 faces=[(j*n+i,j*n+(i+1)%n,(j+1)%4*n+(i+1)%n,(j+1)%4*n+i) for i in range(n) for j in range(4)]
 mesh=b.data.meshes.new('rim');mesh.from_pydata(verts,[],faces)
 obj=b.data.objects.new('rim',mesh);s.collection.objects.link(obj);b.context.view_layer.objects.active=obj
 finish(mat,.009)

reset()
box(0,0,-.125,7.5,2.72,.22,rubber,.1)
for side in [-1,1]:
 box(0,side*1.346,-.038,7.32,.115,.392,al,.026)
 box(0,side*1.41,.026,5.9,.021,.06,black,.004)
 box(-1.98,side*1.427,.026,1.96,.022,.06,lime,.004)
 for x in [-3.5,-1.2,1.2,3.5]:
  screw(x,side*1.16,.135)
 for x in [-2.42,0,2.42]:
  for i in range(21):box(x-.85+i*.083,side*1.239,.018,.044,.123,.147,smoke,.003,.59)
 for sign in [-1,1]:
  outline=[(1.21,.26),(1.99,1.135),(2.98,1.135),(3.618,.32),(3.72,.31),(3.71,1.153),(3.48,1.33),(.67,1.33),(1.07,.71)]
  poly([(x*sign,y*side) for x,y in outline][::sign*side],.003,.121,steel)
  for i in range(3):box((1.17+.087*i)*sign,side*.98,.13,.049,.411,.014,black,.003,side*sign*.58)
  box(sign*3.551,side*.96,.146,.064,.492,.023,lime,.003,side*sign*.42)
for k,x in enumerate([-2.415,0,2.415]):
 ring(x,1.108,1.21,-.01,.14,al)
 ring(x,1.098,1.166,.094,.05,steel)
 ring(x,1.072,1.101,.035,.1,smoke)
 for i in range(11):
  a=2*pi*i/11+.27*k
  points=[(x+u*cos(a+t),u*sin(a+t)) for u,t in [(.235,-.19),(.49,-.058),(.76,.084),(.96,.278),(1.065,.43),(1.028,.64),(.84,.572),(.55,.472),(.23,.26)]]
  poly(points,.039,.094,smoke,.016)
  poly(points[1:5],.131,.009,fanmat,.003)
  for j in range(3):
   b0=a+.315+j*.048
   box(x+.909*cos(b0),.909*sin(b0),.143,.17,.011,.009,black,.003,b0+.86)
 cyl(x,0,.135,.323,.155,black)
 cyl(x,0,.215,.286,.022,al,.004)
 cyl(x,0,.23,.264,.017,rubber,.003)
 for j in range(3):box(x+.09*(j-1),0,.242,.058,.198,.011,lime if k==1 else steel,.002,-.37)
plate('fans')
