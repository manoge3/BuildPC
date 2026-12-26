import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
export type View = { items: string[]; selected: string; open: boolean; spread: boolean };
export function mount(canvas: HTMLCanvasElement, onSelect: (s: string) => void) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(31, 1, 0.05, 100);
  camera.position.set(5.6, 3.3, 9);
  const orbit = new OrbitControls(camera, canvas);
  orbit.minDistance = 5;
  orbit.maxDistance = 25;
  orbit.enablePan = false;
  orbit.minPolarAngle = 0.22;
  orbit.maxPolarAngle = Math.PI - 0.22;
  const geometries = new Map<string, T.BufferGeometry>(),
    materials = new Map<string, T.MeshStandardMaterial>();
  const parts = new Map<string, T.Group>();
  const light = new T.DirectionalLight(0xfff9ec, 3.8);
  light.position.set(4, 7, 6);
  const rim = new T.DirectionalLight(0x99cfff, 3.3);
  rim.position.set(-4, 2, -4);
  scene.add(light, rim, new T.HemisphereLight(0xe7f3ff, 0x8f9cb2, 2.1));
  const group = (id: string) => {
    const o = new T.Group();
    o.name = id;
    parts.set(id, o);
    scene.add(o);
    return o;
  };
  const black = 0x172638,
    steel = 0x58677b,
    ice = 0xc7d6e6,
    blue = 0x2075ef,
    pcb = 0x143944,
    gold = 0xc1934b;
  function mesh(
    g: T.Group,
    key: string,
    create: () => T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
  ) {
    if (!geometries.has(key)) geometries.set(key, create());
    const mk = g.name + color;
    if (!materials.has(mk))
      materials.set(
        mk,
        new T.MeshStandardMaterial({ color, metalness: color === pcb ? 0.22 : 0.49, roughness: 0.44 }),
      );
    const obj = new T.Mesh(geometries.get(key), materials.get(mk));
    obj.position.set(x, y, z);
    obj.userData.cat = g.name;
    g.add(obj);
    return obj;
  }
  function block(
    g: T.Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    r = 0.018,
  ) {
    return mesh(
      g,
      [w, h, d, r].join('/'),
      () => (r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d)),
      color,
      x,
      y,
      z,
    );
  }
  function fan(g: T.Group, x: number, y: number, z: number, r: number, side = false) {
    const holder = new T.Group();
    holder.name = g.name;
    holder.position.set(x, y, z);
    g.add(holder);
    if (side) holder.rotation.y = Math.PI / 2;
    mesh(holder, 'ring' + r, () => new T.TorusGeometry(r, 0.026, 8, 48), steel, 0, 0, 0);
    mesh(holder, 'rim' + r, () => new T.TorusGeometry(r * 0.93, 0.012, 6, 48), ice, 0, 0, 0.022);
    for (let i = 0; i < 9; i++) {
      const a = (i * Math.PI * 2) / 9;
      const blade = block(
        holder,
        Math.cos(a) * r * 0.52,
        Math.sin(a) * r * 0.52,
        0,
        r * 0.68,
        r * 0.25,
        0.03,
        steel,
        0.012,
      );
      blade.rotation.set(0.35, 0, a + 0.29, 'ZXY');
    }
    const hub = mesh(
      holder,
      'hub' + r,
      () => new T.CylinderGeometry(r * 0.24, r * 0.24, 0.08, 32),
      black,
      0,
      0,
      0.03,
    );
    hub.rotation.x = Math.PI / 2;
  }
  const c = group('box');
  for (const sign of [-1, 1]) {
    block(c, 0, sign * 1.87, 0, 3.68, 0.095, 1.8, black);
    for (const z of [-0.84, 0.84]) {
      block(c, sign * 1.78, 0, z, 0.1, 3.72, 0.1, black);
      block(c, sign * 1.41, -1.98, z * 0.78, 0.48, 0.16, 0.24, steel);
    }
  }
  block(c, 0, 0, -0.87, 3.62, 3.7, 0.075, steel);
  block(c, 0, -1.06, 0, 3.6, 0.05, 1.73, black);
  for (let i = 0; i < 13; i++) block(c, -1.22 + i * 0.19, 1.925, 0, 0.065, 0.012, 1.16, steel, 0);
  for (let i = 0; i < 3; i++) fan(c, 1.715, 1.18 - i * 1.17, 0, 0.52, true);
  const glass = group('glass');
  block(glass, 0, 0, 0.91, 3.62, 3.76, 0.029, 0x6d8caf).material.transparent = true;
  const board = group('board');
  block(board, -0.35, 0.36, -0.71, 2.55, 2.61, 0.07, pcb);
  for (let i = 0; i < 9; i++) {
    block(board, -1.3 + i * 0.15, 1.39, -0.615, 0.11, 0.21, 0.1, steel);
    block(board, -1.31 + i * 0.14, -0.82, -0.65, 0.11, 0.08, 0.09, gold, 0);
  }
  for (let i = 0; i < 4; i++) block(board, 0.04 + i * 0.12, 0.86, -0.626, 0.07, 1.33, 0.08, black);
  block(board, -0.68, 0.91, -0.625, 0.75, 0.73, 0.12, steel);
  block(board, -1.43, 0.81, -0.55, 0.32, 1.33, 0.24, black);
  block(board, 0.78, 0.77, -0.59, 0.18, 0.68, 0.13, black);
  for (const y of [-0.28, -0.62]) block(board, -0.7, y, -0.61, 1.49, 0.08, 0.135, black);
  const cpu = group('cpu');
  block(cpu, -0.68, 0.91, -0.51, 0.66, 0.66, 0.08, pcb);
  block(cpu, -0.68, 0.91, -0.45, 0.58, 0.58, 0.06, ice);
  const mem = group('ram');
  for (const x of [0.16, 0.4]) {
    block(mem, x, 0.86, -0.39, 0.09, 1.33, 0.47, black);
    block(mem, x, 0.86, -0.14, 0.09, 1.3, 0.035, blue);
  }
  const cool = group('cooler');
  for (let j = 0; j < 11; j++) block(cool, -0.68, 0.91, -0.33 + j * 0.055, 0.99, 0.96, 0.028, ice, 0);
  block(cool, -0.68, 0.91, 0.29, 1, 1, 0.14, black);
  fan(cool, -0.68, 0.91, 0.39, 0.46);
  const disk = group('ssd');
  block(disk, -0.83, 0.1, -0.59, 1.11, 0.27, 0.065, blue);
  for (let i = 0; i < 4; i++) block(disk, -1.18 + 0.24 * i, 0.1, -0.54, 0.21, 0.195, 0.05, black, 0);
  const hd = group('hd');
  block(hd, 1, -1.44, -0.07, 0.84, 0.36, 1.16, steel);
  const gpu = group('gpu');
  block(gpu, -0.21, -0.38, 0.065, 2.63, 0.46, 1.41, black, 0.052);
  block(gpu, -0.21, -0.114, 0.07, 2.64, 0.054, 1.4, steel);
  for (let j = 0; j < 24; j++) block(gpu, -1.39 + j * 0.056, -0.355, 0.775, 0.026, 0.285, 0.027, ice, 0);
  block(gpu, 0.48, -0.33, 0.779, 0.8, 0.035, 0.03, blue);
  const psu = group('psu');
  block(psu, -0.86, -1.46, 0.01, 1.66, 0.65, 1.57, black);
  for (let j = 0; j < 16; j++) block(psu, -1.56 + j * 0.047, -1.46, 0.804, 0.02, 0.42, 0.03, steel, 0);
  block(psu, -0.42, -1.46, 0.81, 0.42, 0.3, 0.03, ice);
  const fans = group('fan');
  fan(fans, 1.09, 1, 0.12, 0.48);
  const vec: Record<string, number[]> = {
    board: [-0.45, 0.32, 0.15],
    cpu: [-0.85, 0.88, 0.91],
    ram: [0.94, 0.61, 0.8],
    ssd: [-0.65, 0.09, 0.89],
    cooler: [-1.4, 0.42, 2.19],
    psu: [-0.45, -0.58, 0.6],
    gpu: [0.23, -0.35, 1.65],
    hd: [0.78, -0.42, 0.72],
    fan: [0.85, 0.41, 0.38],
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0,
    active = true,
    alive = true,
    view: View = { items: [], selected: '', open: true, spread: false };
  function schedule() {
    if (alive && active && !document.hidden && !raf) raf = requestAnimationFrame(draw);
  }
  const target = new T.Vector3();
  function draw() {
    raf = 0;
    if (document.hidden || !active || !alive) return;
    let moving = false;
    parts.forEach((g, id) => {
      const [x, y, z] = (view.spread && vec[id]) || [0, 0, 0];
      target.set(x, y, z);
      if (!g.visible || reduced.matches || g.position.distanceToSquared(target) < 0.00002)
        g.position.copy(target);
      else {
        g.position.lerp(target, 0.18);
        moving = true;
      }
    });
    renderer.render(scene, camera);
    if (moving) schedule();
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.zoom = Math.min(1, camera.aspect) * (view.spread ? 0.71 : 1);
    camera.updateProjectionMatrix();
    schedule();
  }
  function update(next: View) {
    view = next;
    parts.forEach((g, id) => {
      const shown = next.items.includes(id) || ['box', 'glass'].includes(id);
      if (!g.visible && shown) g.position.z = 2.8;
      g.visible = shown;
      g.traverse((o) => {
        if (o instanceof T.Mesh) {
          const m = o.material as T.MeshStandardMaterial;
          m.emissive.setHex(next.selected === id ? 0x093778 : 0);
          if (id === 'glass') {
            m.opacity = next.open ? 0.065 : 0.83;
            m.depthWrite = false;
          }
        }
      });
    });
    resize();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const io = new IntersectionObserver((e) => {
    active = e[0].isIntersecting;
    schedule();
  });
  io.observe(canvas);
  const ray = new T.Raycaster();
  let px = 0,
    py = 0;
  const down = (e: PointerEvent) => {
    px = e.clientX;
    py = e.clientY;
  };
  const pick = (e: PointerEvent) => {
    if (Math.hypot(px - e.clientX, py - e.clientY) > 5) return;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(((px - r.left) / r.width) * 2 - 1, 1 - ((py - r.top) / r.height) * 2),
      camera,
    );
    const item = ray.intersectObjects(
      [...parts.values()].filter((g) => g.visible && g !== glass),
      true,
    )[0];
    if (item) onSelect(item.object.userData.cat);
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointerup', pick);
  document.addEventListener('visibilitychange', schedule);
  orbit.addEventListener('change', schedule);
  return {
    update,
    move: (a: number, zoom: number) => {
      camera.position.applyAxisAngle(new T.Vector3(0, 1, 0), a).multiplyScalar(zoom);
      orbit.update();
      schedule();
    },
    reset: () => {
      orbit.reset();
      schedule();
    },
    dispose: () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      orbit.dispose();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointerup', pick);
      document.removeEventListener('visibilitychange', schedule);
      materials.forEach((m) => m.dispose());
      geometries.forEach((g) => g.dispose());
      renderer.dispose();
    },
  };
}
