// =============================================================================
// main.js — Scene, camera, lighting, controls, labels, interaction, modal
// =============================================================================

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { createBottle } from './bottle.js';
import { frontHotspots, backHotspots, hitTest } from './hotspots.js';

// -----------------------------------------------------------------------------
// Tunable label constants — edit these, not pixel values.
// The label wraps as an arc of a cylinder that hugs the bottle body.
// -----------------------------------------------------------------------------
// Each label wraps this many degrees around the bottle. The label's HEIGHT is
// then derived from the PNG's own width:height ratio (see makeLabel) so the
// artwork is never stretched — the front label is landscape, the back portrait.
const FRONT_ARC_DEG = 140;   // front label (landscape PNG) wrap angle
const BACK_ARC_DEG  = 110;   // back label (portrait PNG) wrap angle
const LABEL_SURF_OFFSET = 0.006; // gap outside the glass so labels don't z-fight
const CLICK_DRAG_THRESHOLD = 5;  // px of pointer travel that still counts as a click

// Hover tint colour — the blue used in the *-blue.png artwork. Only referenced
// in comments; the actual colour swap is done by compositing the blue PNG.

// -----------------------------------------------------------------------------
// Renderer
// -----------------------------------------------------------------------------
const container = document.getElementById('scene-container');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
container.appendChild(renderer.domElement);

// -----------------------------------------------------------------------------
// Scene + camera
// -----------------------------------------------------------------------------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe2e2e2);

const camera = new THREE.PerspectiveCamera(
  35,                                     // fov — long-ish lens keeps the bottle undistorted
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
// Start pulled back and level so the WHOLE bottle is framed and centred (see
// R_FAR / the zoom rig below).
camera.position.set(0, 0, 6.85);

// -----------------------------------------------------------------------------
// Lighting
// -----------------------------------------------------------------------------
// Soft overall fill so nothing is pure black.
scene.add(new THREE.AmbientLight(0xffffff, 0.55));

// Key light — this FOLLOWS THE CAMERA each frame (see the render loop) so the
// bottle is always lit from the viewer's side ("from the front"). The light is
// only slightly above eye level, so the bottle's shadow is thrown roughly
// horizontally BACKWARD onto the back wall (below), not down onto a floor.
const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
keyLight.position.set(0, 2, 6);          // initial; overwritten each frame
keyLight.target.position.set(0, 0, 0);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 30;
// Generous frustum because the light orbits with the camera.
keyLight.shadow.camera.left = -5;
keyLight.shadow.camera.right = 5;
keyLight.shadow.camera.top = 5;
keyLight.shadow.camera.bottom = -5;
keyLight.shadow.bias = -0.0005;
keyLight.shadow.radius = 6; // softens the PCF shadow edge
scene.add(keyLight);
scene.add(keyLight.target);

// Gentle top-down ambient-ish fill so the glass keeps some form from all angles.
const fillLight = new THREE.DirectionalLight(0xdfe6ff, 0.5);
fillLight.position.set(0, 6, 0);
scene.add(fillLight);

// -----------------------------------------------------------------------------
// Back wall — an invisible ShadowMaterial plane that always sits BEHIND the
// bottle (on the far side from the camera) and faces the viewer. The front
// light casts the bottle's silhouette onto it, so you see a soft shadow on the
// "background" from every orbit angle. Because it's a ShadowMaterial it's
// otherwise invisible and blends into the gray backdrop.
// -----------------------------------------------------------------------------
const backWall = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 40),
  new THREE.ShadowMaterial({ opacity: 0.16 }) // lighter, subtle background shadow
);
backWall.receiveShadow = true;
scene.add(backWall);
const WALL_DISTANCE = 2.4; // how far behind the bottle the wall sits

// -----------------------------------------------------------------------------
// Bottle
// -----------------------------------------------------------------------------
const bottle = createBottle();
scene.add(bottle.group);

// -----------------------------------------------------------------------------
// Labels — a curved cylinder slice hugging the body at the label height.
//
// Each label is drawn onto its own <canvas>, which becomes a CanvasTexture. The
// canvas normally shows the ALL-BLACK artwork. When the cursor is over one of
// the label's hotspots, we re-composite: draw the black base, then clip to that
// hotspot's pixel box and stamp the BLUE artwork on top — so only that single
// piece of text turns blue. Leaving the hotspot restores the all-black canvas.
//
// The geometry's HEIGHT is derived from the PNG's real aspect ratio so the
// artwork keeps its proportions (front = landscape, back = portrait) instead of
// being stretched to fit the band.
// -----------------------------------------------------------------------------
const labelMeshes = [];       // meshes we raycast against (each carries hotspots)
const labelControllers = [];  // one per label; owns the canvas + hover redraw

function makeLabel({ blackImg, blueImg, thetaCenter, arcDeg, hotspots }) {
  const W = blackImg.naturalWidth;
  const H = blackImg.naturalHeight;
  const ratio = W / H; // width : height of the PNG

  // --- Canvas + texture -------------------------------------------------------
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(blackImg, 0, 0); // start on the all-black artwork

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  // --- Geometry: arc sets the width; ratio sets the height --------------------
  const arc = THREE.MathUtils.degToRad(arcDeg);
  const radius = bottle.bodyRadius + LABEL_SURF_OFFSET;
  const surfaceWidth = radius * arc;        // arc length along the glass
  const height = surfaceWidth / ratio;      // keep the PNG's proportions

  const geo = new THREE.CylinderGeometry(
    radius, radius,
    height,
    64, 1, true,
    thetaCenter - arc / 2, arc
  );

  // MeshBasicMaterial => texture colours render true regardless of scene light.
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    side: THREE.FrontSide, // outer face
    toneMapped: false,     // keep the PNG's colours exact
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = bottle.labelCenterY;
  mesh.userData.hotspots = hotspots;
  scene.add(mesh);
  labelMeshes.push(mesh);

  // --- Hover controller -------------------------------------------------------
  const ctrl = {
    mesh,
    active: null, // id of the currently-highlighted hotspot, or null
    setActive(id) {
      if (this.active === id) return; // no change → skip the redraw
      this.active = id;
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(blackImg, 0, 0);
      if (id) {
        const h = hotspots.find((x) => x.id === id);
        if (h && h.px) {
          const { x0, y0, x1, y1 } = h.px;
          ctx.save();
          ctx.beginPath();
          ctx.rect(x0, y0, x1 - x0, y1 - y0);
          ctx.clip();
          ctx.drawImage(blueImg, 0, 0); // blue text shows only inside the box
          ctx.restore();
        }
      }
      tex.needsUpdate = true;
    },
  };
  mesh.userData.controller = ctrl;
  labelControllers.push(ctrl);
  return ctrl;
}

// Load an <img> and resolve with the element once decoded.
function loadImg(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

// Front label centred on +Z (theta 0); back label centred on -Z (theta π).
Promise.all([
  loadImg('assets/label-front-black.png'),
  loadImg('assets/label-front-blue.png'),
  loadImg('assets/label-back-black.png'),
  loadImg('assets/label-back-blue.png'),
])
  .then(([frontBlack, frontBlue, backBlack, backBlue]) => {
    makeLabel({
      blackImg: frontBlack, blueImg: frontBlue,
      thetaCenter: 0, arcDeg: FRONT_ARC_DEG, hotspots: frontHotspots,
    });
    makeLabel({
      blackImg: backBlack, blueImg: backBlue,
      thetaCenter: Math.PI, arcDeg: BACK_ARC_DEG, hotspots: backHotspots,
    });
    document.getElementById('loading').classList.add('hidden');
  })
  .catch(() => {
    // On any load error, still reveal the scene (bottle without labels).
    document.getElementById('loading').classList.add('hidden');
  });

// -----------------------------------------------------------------------------
// OrbitControls
// -----------------------------------------------------------------------------
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = false;
controls.enableZoom = true;
controls.minDistance = 2.4;   // how close you can zoom in
controls.maxDistance = 9;     // how far you can zoom out
controls.zoomSpeed = 2.4;     // much snappier wheel / trackpad / pinch zoom
// Start aimed at the bottle centre so the whole bottle is framed on load. The
// zoom rig (below) lowers this pivot toward the label as you zoom in.
controls.target.set(0, bottle.centerY, 0);
controls.update();

// --- "Diagonal zoom onto the label" rig --------------------------------------
// On load the pivot is at the bottle centre (whole bottle framed). As the user
// zooms in, we glide the look-at pivot down from the centre to the label band.
// Because the camera dollies toward that descending pivot, it approaches the
// label on a diagonal — rather than the bottle simply shifting up the screen.
const CENTER_V = new THREE.Vector3(0, bottle.centerY, 0);
const R_FAR  = 6.85; // distance from centre at which the whole bottle is framed
const R_NEAR = 2.9;  // distance at which we're fully focused on the label
function zoomFocus() {
  // How "zoomed in" we are, 0 (far/whole bottle) → 1 (near/label), eased.
  const d = camera.position.distanceTo(CENTER_V);
  let t = (R_FAR - d) / (R_FAR - R_NEAR);
  t = Math.min(1, Math.max(0, t));
  t = t * t * (3 - 2 * t); // smoothstep
  // Glide the pivot from bottle centre down to the label band.
  controls.target.y = bottle.centerY + (bottle.labelCenterY - bottle.centerY) * t;
}
// Full 360° horizontal orbit is the default (no azimuth limits).
// Keep a little polar headroom so users can't flip fully over the top/bottom.
controls.minPolarAngle = 0.15;
controls.maxPolarAngle = Math.PI - 0.15;

// Idle auto-rotation until the first interaction, then off permanently.
controls.autoRotate = true;
controls.autoRotateSpeed = 0.8;
controls.addEventListener('start', () => { controls.autoRotate = false; });

// --- On-screen zoom buttons (a reliable zoom regardless of trackpad/mouse) ---
// Move the camera toward / away from the target, clamped to the zoom limits.
function dolly(factor) {
  controls.autoRotate = false;
  const offset = camera.position.clone().sub(controls.target);
  let dist = offset.length() * factor;
  dist = Math.min(controls.maxDistance, Math.max(controls.minDistance, dist));
  camera.position.copy(controls.target).add(offset.setLength(dist));
  controls.update();
}
document.getElementById('zoom-in').addEventListener('click', () => dolly(0.8));
document.getElementById('zoom-out').addEventListener('click', () => dolly(1.25));

// -----------------------------------------------------------------------------
// Interaction — raycasting for hover + click, with click-vs-drag detection.
// -----------------------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const downPos = new THREE.Vector2();
let pointerMoved = false;

function updatePointer(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

// Raycast against label meshes; return { hotspot, mesh } for a front-facing hit.
function pick() {
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(labelMeshes, false);
  for (const hit of hits) {
    // Ignore hits on a surface that faces away from the camera (e.g. clicking
    // the far label "through" the bottle).
    const worldNormal = hit.face.normal.clone()
      .transformDirection(hit.object.matrixWorld);
    const toCamera = camera.position.clone().sub(hit.point).normalize();
    if (worldNormal.dot(toCamera) <= 0) continue;

    if (!hit.uv) continue;
    const hs = hitTest(hit.uv, hit.object.userData.hotspots);
    if (hs) return { hotspot: hs, mesh: hit.object };
  }
  return null;
}

// Hover: highlight the hovered hotspot in blue and show the pointer cursor.
// Only one hotspot (across both labels) is active at a time.
function updateHover() {
  const result = pick();
  const activeMesh = result ? result.mesh : null;
  const activeId = result ? result.hotspot.id : null;
  for (const ctrl of labelControllers) {
    ctrl.setActive(ctrl.mesh === activeMesh ? activeId : null);
  }
  renderer.domElement.style.cursor = result ? 'pointer' : 'default';
}

renderer.domElement.addEventListener('pointermove', (e) => {
  updatePointer(e);
  if (e.buttons === 0) { // only when not dragging to rotate
    updateHover();
  }
});

// Clear any highlight when the cursor leaves the canvas entirely.
renderer.domElement.addEventListener('pointerleave', () => {
  for (const ctrl of labelControllers) ctrl.setActive(null);
  renderer.domElement.style.cursor = 'default';
});

// Track drag distance so we can tell a click from a rotate gesture.
renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos.set(e.clientX, e.clientY);
  pointerMoved = false;
});
renderer.domElement.addEventListener('pointermove', (e) => {
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > CLICK_DRAG_THRESHOLD) {
    pointerMoved = true;
  }
});
renderer.domElement.addEventListener('pointerup', (e) => {
  if (pointerMoved) return; // it was a drag-to-rotate — ignore
  updatePointer(e);
  const result = pick();
  if (result) triggerHotspot(result.hotspot);
});

// -----------------------------------------------------------------------------
// Hotspot actions
// -----------------------------------------------------------------------------
function triggerHotspot(h) {
  if (h.action === 'link' && h.url) {
    window.open(h.url, h.target || '_blank', 'noopener');
  } else if (h.action === 'popup') {
    openModal(h);
  }
}

// -----------------------------------------------------------------------------
// Modal
// -----------------------------------------------------------------------------
const overlay   = document.getElementById('modal-overlay');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
const modalLink = document.getElementById('modal-link');
const modalClose = document.getElementById('modal-close');

// Dismiss the first-visit hint the moment any popup is first opened.
function dismissHint() {
  const hint = document.getElementById('hint');
  if (!hint) return;
  hint.classList.add('hint-hide');
  hint.addEventListener('animationend', () => hint.remove(), { once: true });
}

function openModal(h) {
  dismissHint();
  modalTitle.textContent = h.title || '';
  modalBody.innerHTML = h.body || ''; // body may contain simple HTML

  // Photo collage — floated OFF to the right of the (still-centred) modal card.
  // Rebuilt each open; removed again in closeModal so popups without photos are
  // clean. Layout (single / pair / quad) is chosen per-hotspot in hotspots.js.
  removeGallery();
  if (h.photos && h.photos.length) {
    const gallery = document.createElement('div');
    gallery.className = 'modal-gallery layout-' + (h.photoLayout || 'single');
    gallery.id = 'modal-gallery';
    for (const name of h.photos) {
      const fig = document.createElement('div');
      fig.className = 'gallery-item';
      const img = document.createElement('img');
      img.src = 'assets/photos/' + name;
      img.alt = h.title || '';
      img.loading = 'lazy';
      fig.appendChild(img);
      gallery.appendChild(fig);
    }
    overlay.appendChild(gallery);
  }

  // Multiple link buttons (e.g. the "Bodegas Ezquer" linktree).
  if (h.links && h.links.length) {
    const wrap = document.createElement('div');
    wrap.className = 'modal-links';
    for (const l of h.links) {
      const a = document.createElement('a');
      a.className = 'modal-link';
      a.href = l.url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = l.label;
      wrap.appendChild(a);
    }
    modalBody.appendChild(wrap);
  }

  // Single-link variant (kept for flexibility; unused by the current hotspots).
  if (h.linkUrl) {
    modalLink.href = h.linkUrl;
    modalLink.textContent = h.linkLabel || 'Open link';
    modalLink.hidden = false;
  } else {
    modalLink.hidden = true;
  }
  overlay.hidden = false;
}

function removeGallery() {
  const existing = document.getElementById('modal-gallery');
  if (existing) existing.remove();
}

function closeModal() {
  overlay.hidden = true;
  removeGallery();
}

modalClose.addEventListener('click', closeModal);
overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

// -----------------------------------------------------------------------------
// Resize
// -----------------------------------------------------------------------------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// -----------------------------------------------------------------------------
// Render loop
// -----------------------------------------------------------------------------
// Each frame, keep the front light on the camera's side and the shadow-catching
// wall on the opposite side, so the bottle is always front-lit and its shadow
// lands on the background wall — from any orbit angle.
const _camDir = new THREE.Vector3();
const _lightPos = new THREE.Vector3();
const _UP = new THREE.Vector3(0, 1, 0);
// Offset the light's azimuth from the camera so the shadow casts out to one
// SIDE of the bottle (visible), not straight back behind it (hidden). Raise it
// modestly so the shadow sits a touch low on the wall.
const LIGHT_SIDE_ANGLE = THREE.MathUtils.degToRad(15);
const LIGHT_HEIGHT = 2.8;

function updateFrontLightingRig() {
  // Horizontal direction from the origin toward the camera.
  _camDir.copy(camera.position);
  _camDir.y = 0;
  _camDir.normalize();

  // Light: front (camera) side, rotated by LIGHT_SIDE_ANGLE so its shadow falls
  // slightly to one side, and modestly raised.
  _lightPos.copy(_camDir).applyAxisAngle(_UP, LIGHT_SIDE_ANGLE).multiplyScalar(6);
  _lightPos.y = LIGHT_HEIGHT;
  keyLight.position.copy(_lightPos);

  // Wall: directly opposite the camera (behind the bottle), facing the viewer.
  backWall.position.copy(_camDir).multiplyScalar(-WALL_DISTANCE);
  backWall.lookAt(camera.position.x, backWall.position.y, camera.position.z);
}

function animate() {
  requestAnimationFrame(animate);
  zoomFocus();        // glide the look-at pivot between bottle centre and label
  controls.update();  // required for damping + auto-rotate
  updateFrontLightingRig();
  renderer.render(scene, camera);
}
animate();
