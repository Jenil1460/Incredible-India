import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

// ------- Landmark data (replace images with your real photos) -------
const LANDMARKS = [
  { state: 'Uttar Pradesh', name: 'Taj Mahal', file: 'assets/images/taj_mahal_up.png' },
  { state: 'Maharashtra', name: 'Gateway of India', file: 'assets/images/gateway_of_india_mh.png' },
  { state: 'Rajasthan', name: 'Hawa Mahal', file: 'assets/images/hawa_mahal_rj.png' },
  { state: 'Telangana', name: 'Charminar', file: 'assets/images/charminar_tg.png' },
  { state: 'Delhi', name: 'Lotus Temple', file: 'assets/images/lotus_temple_delhi.png' },
  { state: 'Delhi', name: 'India Gate', file: 'assets/images/india_gate_delhi.png' },
  { state: 'Karnataka', name: 'Mysore Palace', file: 'assets/images/mysore_palace_ka.png' },
  { state: 'Punjab', name: 'Golden Temple', file: 'assets/images/golden_temple_pb.png' },
  { state: 'West Bengal', name: 'Victoria Memorial', file: 'assets/images/victoria_memorial_wb.png' },
  { state: 'Tamil Nadu', name: 'Meenakshi Temple', file: 'assets/images/meenakshi_temple_tn.png' },
  { state: 'Madhya Pradesh', name: 'Sanchi Stupa', file: 'assets/images/sanchi_stupa_mp.png' },
  { state: 'Kerala', name: 'Kerala Backwaters', file: 'assets/images/kerala_backwaters_kl.png' },
];

// ------- Setup Three.js -------
const app = document.getElementById('webgl');
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x05080f, 0.05);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0.8, 13);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
app.appendChild(renderer.domElement);

// Lighting
const hemi = new THREE.HemisphereLight(0x88aaff, 0x060914, 0.6);
scene.add(hemi);
const dir = new THREE.DirectionalLight(0x88aaff, 0.8);
dir.position.set(5, 8, 5);
scene.add(dir);

// ------- Starfield background -------
function makeStarTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.6)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0,0,size,size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
const starTex = makeStarTexture();

function addStars(count = 1000, radius = 60) {
  const geom = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = radius * Math.cbrt(Math.random());
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(THREE.MathUtils.randFloatSpread(2));
    const x = r * Math.sin(phi) * Math.cos(theta);
    const y = r * Math.sin(phi) * Math.sin(theta);
    const z = r * Math.cos(phi);
    positions.set([x, y, z], i*3);
  }
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.5,
    map: starTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const stars = new THREE.Points(geom, mat);
  stars.name = 'stars';
  scene.add(stars);
  return stars;
}
const stars = addStars();

// ------- Carousel of landmark cards -------
const carousel = new THREE.Group();
scene.add(carousel);

const loader = new THREE.TextureLoader();
loader.colorSpace = THREE.SRGBColorSpace;

const CARD_W = 2.8, CARD_H = 1.8, RADIUS = 7.5;
const cardGeo = new THREE.PlaneGeometry(CARD_W, CARD_H, 1, 1);

function makeCard({name, state, file}) {
  const tex = loader.load(file);
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
  const mesh = new THREE.Mesh(cardGeo, mat);
  mesh.userData = { name, state };
  const frame = new THREE.Mesh(cardGeo.clone(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending }));
  mesh.add(frame);
  return mesh;
}

const cards = LANDMARKS.map(makeCard);
cards.forEach((m, i) => {
  const angle = (i / cards.length) * Math.PI * 2;
  m.position.set(Math.cos(angle) * RADIUS, THREE.MathUtils.randFloatSpread(0.6), Math.sin(angle) * RADIUS);
  m.lookAt(0, 0, 0);
  const scale = 0.7 + Math.random() * 0.5;
  m.scale.set(scale, scale, 1);
  carousel.add(m);
});

// Title subtle float
let titlePhase = 0;

// Interaction state
let isDown = false;
let lastX = 0;
let velocity = 0;
let targetRotation = 0;
let autoRotate = true;
const damping = 0.94;

function onPointerDown(e) {
  isDown = true;
  autoRotate = false;
  lastX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
  document.body.style.cursor = 'grabbing';
}
function onPointerMove(e) {
  if (!isDown) return;
  const x = e.clientX || (e.touches && e.touches[0].clientX) || 0;
  const dx = x - lastX;
  lastX = x;
  velocity = dx * 0.003;
  targetRotation += velocity;
}
function onPointerUp() {
  isDown = false;
  document.body.style.cursor = 'default';
}
function onWheel(e) {
  camera.position.z = THREE.MathUtils.clamp(camera.position.z + e.deltaY * 0.002, 6, 20);
}

window.addEventListener('mousedown', onPointerDown, { passive: true });
window.addEventListener('mousemove', onPointerMove, { passive: true });
window.addEventListener('mouseup', onPointerUp, { passive: true });
window.addEventListener('touchstart', (e)=>onPointerDown(e.touches[0]), { passive: true });
window.addEventListener('touchmove', (e)=>onPointerMove(e.touches[0]), { passive: true });
window.addEventListener('touchend', onPointerUp, { passive: true });
window.addEventListener('wheel', onWheel, { passive: true });

window.addEventListener('keydown', (e)=>{
  if (e.code === 'Space') autoRotate = !autoRotate;
});

// Raycast to focus a card
const ray = new THREE.Raycaster();
const mouse = new THREE.Vector2();
function onClick(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  ray.setFromCamera(mouse, camera);
  const inter = ray.intersectObjects(cards, true);
  if (inter.length) {
    const mesh = inter[0].object.isMesh ? inter[0].object : inter[0].object.parent;
    const idx = cards.indexOf(mesh);
    if (idx >= 0) {
      const currentAngle = (idx / cards.length) * Math.PI * 2;
      const delta = -currentAngle - targetRotation % (Math.PI * 2);
      targetRotation += delta;
      autoRotate = false;
      pulse(mesh);
      showToast(`${mesh.userData.name} — ${mesh.userData.state}`);
    }
  }
}
window.addEventListener('click', onClick, { passive: true });

function pulse(mesh) {
  let t = 0;
  const base = mesh.scale.clone();
  function pulseStep() {
    t += 0.06;
    mesh.scale.setScalar(1 + Math.sin(t) * 0.07);
    if (t < Math.PI) requestAnimationFrame(pulseStep);
    else mesh.scale.copy(base);
  }
  pulseStep();
}

let toastTimeout = null;
const hud = document.querySelector('.hud');
function showToast(text) {
  clearTimeout(toastTimeout);
  let el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    el.style.position = 'absolute';
    el.style.bottom = '60px';
    el.style.left = '50%';
    el.style.transform = 'translateX(-50%)';
    el.style.padding = '8px 12px';
    el.style.fontSize = '12px';
    el.style.borderRadius = '999px';
    el.style.border = '1px solid rgba(148,163,184,0.35)';
    el.style.background = 'rgba(10,14,22,0.6)';
    el.style.backdropFilter = 'blur(8px)';
    el.style.opacity = '0.95';
    el.style.pointerEvents = 'none';
    hud.appendChild(el);
  }
  el.textContent = text;
  el.style.display = 'block';
  toastTimeout = setTimeout(()=>{ el.style.display = 'none'; }, 1600);
}

// Layout & responsiveness
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
window.addEventListener('resize', resize, { passive: true });
resize();

// Animation loop
let t = 0;
function animate() {
  requestAnimationFrame(animate);
  t += 0.005;
  titlePhase += 0.02;

  stars.rotation.y += 0.0005;
  const cx = ( (mouse.x || 0) ) * 0.05;
  const cy = ( (mouse.y || 0) ) * 0.03;
  carousel.rotation.x = THREE.MathUtils.lerp(carousel.rotation.x, cy, 0.06);

  if (autoRotate) {
    targetRotation += 0.0025;
  } else {
    targetRotation *= 0.98;
    velocity *= damping;
    targetRotation += velocity;
  }
  carousel.rotation.y = THREE.MathUtils.lerp(carousel.rotation.y, targetRotation, 0.08);

  camera.position.y = Math.sin(t * 0.9) * 0.2;
  camera.lookAt(0, 0, 0);

  renderer.render(scene, camera);
}
animate();