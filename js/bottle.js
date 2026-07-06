// =============================================================================
// bottle.js — Procedural wine bottle (geometry + material) + wax capsule
// =============================================================================
// The bottle is built with THREE.LatheGeometry: a 2D profile (an array of
// Vector2 points, bottom -> top) is revolved 360° around the Y axis.
//
// This is the slimmer, taller design (a long straight body, a smoothly curved
// shoulder, and a long thin neck), total height ≈ 3.58, body radius 0.42.
//
// createBottle() returns a GROUP containing the glass bottle plus a dark-red
// wax capsule over the neck/top (as if unopened).
// =============================================================================

import * as THREE from 'three';

// --- Key dimensions of the straight body section (used by the label wrap) ----
export const BODY_RADIUS    = 0.42; // radius of the straight cylindrical body
export const LABEL_CENTER_Y = 0.95; // vertical centre of the label band (body-local)
export const LABEL_HEIGHT   = 0.85; // vertical span the label occupies

// The bottle is modelled from y=0 (base) upward to ~3.58, then shifted down by
// this amount so it sits centred around the world origin (half of total height).
const VERTICAL_OFFSET = -1.79;

// -----------------------------------------------------------------------------
// Bottle profile — array of Vector2(radius, height), read bottom to top.
// Taller and slimmer: long straight body, a smoothly curved shoulder, and a
// long THIN neck. Total height ≈ 3.58, body radius 0.42.
// -----------------------------------------------------------------------------
function bottleProfile() {
  const p = [];
  const R = BODY_RADIUS;

  // --- Base + concave PUNT ----------------------------------------------------
  p.push(new THREE.Vector2(0.00, 0.10));  // centre of the punt, raised inside
  p.push(new THREE.Vector2(0.13, 0.06));
  p.push(new THREE.Vector2(0.28, 0.02));
  p.push(new THREE.Vector2(0.39, 0.00));  // outer heel on the ground
  p.push(new THREE.Vector2(R,    0.05));  // rise to full body radius

  // --- Straight cylindrical BODY (label lives here) --------------------------
  p.push(new THREE.Vector2(R, 0.20));
  p.push(new THREE.Vector2(R, 1.75));     // long straight run

  // --- SHOULDER: smooth curved transition up into the neck -------------------
  p.push(new THREE.Vector2(R,    1.85));
  p.push(new THREE.Vector2(0.415, 1.98));
  p.push(new THREE.Vector2(0.39, 2.10));
  p.push(new THREE.Vector2(0.34, 2.24));
  p.push(new THREE.Vector2(0.26, 2.38));
  p.push(new THREE.Vector2(0.17, 2.52));  // tuck into the thin neck

  // --- Long, THIN NECK --------------------------------------------------------
  p.push(new THREE.Vector2(0.115, 2.66));
  p.push(new THREE.Vector2(0.102, 2.95));
  p.push(new THREE.Vector2(0.100, 3.30));

  // --- Flared LIP / ring at the mouth ----------------------------------------
  p.push(new THREE.Vector2(0.102, 3.38));
  p.push(new THREE.Vector2(0.122, 3.42));  // flare out
  p.push(new THREE.Vector2(0.122, 3.47));  // ring wall
  p.push(new THREE.Vector2(0.104, 3.50));  // roll back in
  p.push(new THREE.Vector2(0.085, 3.52));
  p.push(new THREE.Vector2(0.000, 3.52));  // close the mouth

  return p;
}

// -----------------------------------------------------------------------------
// Wax capsule profile — a "thimble" sleeving over the top of the neck and
// capping the mouth, sized a touch wider than the neck/lip to fully cover them.
// -----------------------------------------------------------------------------
function waxProfile() {
  const p = [];
  p.push(new THREE.Vector2(0.104, 2.60));  // bottom rim, tucked to the neck
  p.push(new THREE.Vector2(0.134, 2.63));  // step out — a slight drip lip
  p.push(new THREE.Vector2(0.132, 2.68));
  p.push(new THREE.Vector2(0.130, 3.34));  // sleeve up the neck
  p.push(new THREE.Vector2(0.138, 3.42));  // bulge out over the flared lip
  p.push(new THREE.Vector2(0.136, 3.49));
  p.push(new THREE.Vector2(0.120, 3.54));  // round over the top
  p.push(new THREE.Vector2(0.070, 3.57));
  p.push(new THREE.Vector2(0.000, 3.58));  // close the top
  return p;
}

// -----------------------------------------------------------------------------
// createBottle() — returns the bottle group plus the body metrics the label
// system needs.
// -----------------------------------------------------------------------------
export function createBottle() {
  const group = new THREE.Group();

  // --- Glass ------------------------------------------------------------------
  const glassGeo = new THREE.LatheGeometry(bottleProfile(), 64);
  glassGeo.computeVertexNormals();

  // Deep, near-opaque green glass — reads as a full, unopened bottle of red
  // wine. Strong clearcoat + low roughness gives the wet glossy highlights.
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x08170e,          // very dark green, nearly black
    roughness: 0.14,
    metalness: 0.0,
    transmission: 0.06,       // barely any — the bottle looks FULL, not empty
    thickness: 0.4,
    ior: 1.5,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    reflectivity: 0.4,
    side: THREE.DoubleSide,
  });

  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.castShadow = true;
  glass.name = 'bottle-glass';
  group.add(glass);

  // --- Wax capsule ------------------------------------------------------------
  const waxGeo = new THREE.LatheGeometry(waxProfile(), 64);
  waxGeo.computeVertexNormals();

  const waxMat = new THREE.MeshStandardMaterial({
    color: 0x7a0f16,          // dark wine-red
    roughness: 0.5,
    metalness: 0.0,
  });

  const wax = new THREE.Mesh(waxGeo, waxMat);
  wax.castShadow = true;
  wax.name = 'bottle-wax';
  group.add(wax);

  // Centre the whole bottle vertically around the origin.
  group.position.y = VERTICAL_OFFSET;

  return {
    group,
    bodyRadius: BODY_RADIUS,
    centerY: 0,                                   // world Y of the bottle's centre
    labelCenterY: LABEL_CENTER_Y + VERTICAL_OFFSET, // world Y of the label band
    labelHeight: LABEL_HEIGHT,
    baseY: VERTICAL_OFFSET,
  };
}
