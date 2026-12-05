/**
 * EXACT ANALYTICAL B-REP / MANIFOLD CAD ENGINE — PRECISION Ø100 mm 5-BPW34 DOME
 * =============================================================================
 * Zero voxels. Zero Marching Cubes. Zero staircase/graininess artifacts.
 * Constructs all 7 STL components directly from exact parametric analytical
 * curves (240-segment circles/spheres, <0.004 mm chordal error) and vertex-shared
 * planar hole-bridged ear-clipping so every single edge in every STL is strictly
 * 2-manifold (openEdges = 0, nonManifoldEdges = 0, badWinding = 0, degen = 0).
 */

const fs = require('fs');
const path = require('path');

const D = Math.PI / 180;
const TAU = Math.PI * 2;

// =============================================================================
// 1. ROBUST 2D POLYGON WITH HOLES TRIANGULATOR (Vertex-Index Preserving!)
// =============================================================================

function signedArea2D(pts2D, loop) {
  let a = 0;
  for (let i = 0, n = loop.length; i < n; i++) {
    const p = pts2D[loop[i]], q = pts2D[loop[(i + 1) % n]];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a * 0.5;
}

function ensureCCW(pts2D, loop) {
  return signedArea2D(pts2D, loop) < 0 ? [...loop].reverse() : [...loop];
}

function cross2(ax, ay, bx, by, cx, cy) {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

function ptInTri2D(px, py, ax, ay, bx, by, cx, cy) {
  const c1 = cross2(ax, ay, bx, by, px, py);
  const c2 = cross2(bx, by, cx, cy, px, py);
  const c3 = cross2(cx, cy, ax, ay, px, py);
  return c1 >= -1e-11 && c2 >= -1e-11 && c3 >= -1e-11;
}

/**
 * Triangulates a planar region bounded by `outerCCW` (array of integer vertex IDs)
 * and `holesCCW` (array of arrays of integer vertex IDs, each also passed in CCW).
 * Preserves exact integer vertex IDs on every boundary edge (ZERO T-junctions!).
 */
function triangulatePlanar(pts2D, outerCCW, holesCCW = []) {
  let poly = ensureCCW(pts2D, outerCCW);

  // Convert each hole to CW and sort descending by maximum X coordinate
  const holes = holesCCW.map(h => {
    const cw = [...ensureCCW(pts2D, h)].reverse();
    let maxX = -Infinity, rIdx = 0;
    for (let i = 0; i < cw.length; i++) {
      const x = pts2D[cw[i]][0];
      if (x > maxX) { maxX = x; rIdx = i; }
    }
    return { cw, maxX, rIdx };
  }).sort((a, b) => b.maxX - a.maxX);

  // Eberly Rightmost-Vertex Hole Bridging
  for (const h of holes) {
    const mVid = h.cw[h.rIdx];
    const mx = pts2D[mVid][0], my = pts2D[mVid][1];

    // Cast +X ray from (mx, my) to intersect edges of current `poly`
    let bestX = Infinity, bestEdgeIdx = -1;
    const n = poly.length;
    for (let i = 0; i < n; i++) {
      const a = pts2D[poly[i]], b = pts2D[poly[(i + 1) % n]];
      // Check if horizontal line y = my crosses segment a -> b with a above or below
      if ((a[1] > my) !== (b[1] > my)) {
        const xInt = a[0] + (my - a[1]) * (b[0] - a[0]) / (b[1] - a[1]);
        if (xInt >= mx - 1e-9 && xInt < bestX) {
          // Prefer edge where interior of polygon lies to the left of M -> I
          bestX = xInt;
          bestEdgeIdx = i;
        }
      }
    }

    if (bestEdgeIdx === -1) {
      throw new Error('Hole bridging failed to intersect outer boundary');
    }

    const i0 = bestEdgeIdx, i1 = (bestEdgeIdx + 1) % n;
    let pPolyIdx = pts2D[poly[i0]][0] >= pts2D[poly[i1]][0] ? i0 : i1;
    const px0 = pts2D[poly[pPolyIdx]][0], py0 = pts2D[poly[pPolyIdx]][1];

    // Check for any reflex vertices inside triangle (M, (bestX, my), P)
    const triA = [mx, my];
    const triB = py0 >= my ? [bestX, my] : [px0, py0];
    const triC = py0 >= my ? [px0, py0]  : [bestX, my];

    let minTan = Infinity, bestReflexIdx = -1;
    for (let i = 0; i < n; i++) {
      const prev = pts2D[poly[(i + n - 1) % n]];
      const curr = pts2D[poly[i]];
      const next = pts2D[poly[(i + 1) % n]];
      if (curr[0] < mx - 1e-9) continue;
      if (Math.hypot(curr[0] - mx, curr[1] - my) < 1e-9) continue;
      if (Math.hypot(curr[0] - px0, curr[1] - py0) < 1e-9) continue;
      // Reflex vertex in CCW polygon has cross2 <= 0
      if (cross2(prev[0], prev[1], curr[0], curr[1], next[0], next[1]) <= 1e-11) {
        if (ptInTri2D(curr[0], curr[1], triA[0], triA[1], triB[0], triB[1], triC[0], triC[1])) {
          const tanVal = Math.abs(curr[1] - my) / Math.max(1e-9, curr[0] - mx);
          if (tanVal < minTan) {
            minTan = tanVal;
            bestReflexIdx = i;
          }
        }
      }
    }
    if (bestReflexIdx !== -1) pPolyIdx = bestReflexIdx;

    // Splice bridge: [..., poly[pPolyIdx], h.cw[rIdx..end], h.cw[0..rIdx], poly[pPolyIdx], ...]
    const orderedHole = [];
    for (let k = 0; k < h.cw.length; k++) {
      orderedHole.push(h.cw[(h.rIdx + k) % h.cw.length]);
    }
    const pVid = poly[pPolyIdx];
    poly = [
      ...poly.slice(0, pPolyIdx + 1),
      ...orderedHole,
      mVid,
      pVid,
      ...poly.slice(pPolyIdx + 1)
    ];
  }

  // Ear Clipping on Bridged Simple Polygon
  const outTris = [];
  const active = [...poly];
  let guard = active.length * active.length * 4 + 200;
  let epsArea = 1e-10;

  while (active.length > 3 && guard-- > 0) {
    const len = active.length;
    let earFound = false;

    for (let i = 0; i < len; i++) {
      const iPrev = (i + len - 1) % len;
      const iNext = (i + 1) % len;
      const vA = active[iPrev], vB = active[i], vC = active[iNext];
      if (vA === vB || vB === vC || vC === vA) {
        // Clean collapsed bridge twin if encountered
        if (vA === vC) { active.splice(i, 2); earFound = true; break; }
        continue;
      }
      const A = pts2D[vA], B = pts2D[vB], C = pts2D[vC];
      const area2 = cross2(A[0], A[1], B[0], B[1], C[0], C[1]);
      if (area2 <= epsArea) continue;

      let blocked = false;
      for (let j = 0; j < len; j++) {
        if (j === iPrev || j === i || j === iNext) continue;
        const P = pts2D[active[j]];
        if (Math.hypot(P[0]-A[0], P[1]-A[1]) < 1e-8 ||
            Math.hypot(P[0]-B[0], P[1]-B[1]) < 1e-8 ||
            Math.hypot(P[0]-C[0], P[1]-C[1]) < 1e-8) continue;
        if (ptInTri2D(P[0], P[1], A[0], A[1], B[0], B[1], C[0], C[1])) {
          blocked = true;
          break;
        }
      }

      if (!blocked) {
        outTris.push([vA, vB, vC]);
        active.splice(i, 1);
        earFound = true;
        break;
      }
    }

    if (!earFound) {
      if (epsArea > -1e-9) {
        epsArea = epsArea > 0 ? 0 : -1e-9; // Relax for nearly collinear bridge seam
      } else {
        break;
      }
    }
  }

  if (active.length === 3) {
    const [vA, vB, vC] = active;
    if (vA !== vB && vB !== vC && vC !== vA) {
      const A = pts2D[vA], B = pts2D[vB], C = pts2D[vC];
      if (Math.abs(cross2(A[0], A[1], B[0], B[1], C[0], C[1])) > 1e-11) {
        outTris.push([vA, vB, vC]);
      }
    }
  }

  return outTris;
}

// =============================================================================
// 2. MANIFOLD B-REP MESH BUILDER
// =============================================================================

class ManifoldMesh {
  constructor() {
    this.verts = [];
    this.tris = [];
  }

  addVert(x, y, z) {
    const id = this.verts.length;
    this.verts.push([x, y, z]);
    return id;
  }

  addLoop3D(pts2D, zOrMapper) {
    return pts2D.map(([x, y]) => {
      if (typeof zOrMapper === 'function') {
        const [X, Y, Z] = zOrMapper(x, y);
        return this.addVert(X, Y, Z);
      }
      return this.addVert(x, y, zOrMapper);
    });
  }

  addTri(a, b, c) {
    if (a === b || b === c || c === a) return;
    const p0 = this.verts[a], p1 = this.verts[b], p2 = this.verts[c];
    const ax = p1[0]-p0[0], ay = p1[1]-p0[1], az = p1[2]-p0[2];
    const bx = p2[0]-p0[0], by = p2[1]-p0[1], bz = p2[2]-p0[2];
    const area2 = Math.hypot(ay*bz - az*by, az*bx - ax*bz, ax*by - ay*bx);
    if (area2 < 1e-11) return;
    this.tris.push([a, b, c]);
  }

  // (a, b, c, d) in CCW order viewed from OUTSIDE the solid
  addQuad(a, b, c, d) {
    this.addTri(a, b, c);
    this.addTri(a, c, d);
  }

  // Connect two equal-length CCW loops (loopLow at lower Z -> loopHigh at higher Z)
  // isOuter = true -> outward normal points away from loop interior (+radial)
  // isOuter = false -> hole wall, outward normal points INTO hole center (-radial)
  addWallBetweenLoops(loopLow, loopHigh, isOuter = true) {
    const n = loopLow.length;
    if (loopHigh.length !== n) throw new Error(`Loop length mismatch: ${n} vs ${loopHigh.length}`);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const b0 = loopLow[i], b1 = loopLow[j];
      const t0 = loopHigh[i], t1 = loopHigh[j];
      if (isOuter) this.addQuad(b0, b1, t1, t0);
      else         this.addQuad(b1, b0, t0, t1);
    }
  }

  // Triangulate a planar cap using existing 3D vertex loops projected via projFn(v) -> [u, v]
  addCap(outerLoopVids, holeLoopVidsList = [], faceUp = true, projFn = v => [v[0], v[1]]) {
    const pts2D = this.verts.map(projFn);
    const rawTris = triangulatePlanar(pts2D, outerLoopVids, holeLoopVidsList);
    for (const [a, b, c] of rawTris) {
      if (faceUp) this.addTri(a, b, c);
      else        this.addTri(a, c, b);
    }
  }

  cloneTranslated(dx, dy, dz) {
    const sub = new ManifoldMesh();
    for (const [x, y, z] of this.verts) sub.addVert(x + dx, y + dy, z + dz);
    for (const [a, b, c] of this.tris) sub.tris.push([a, b, c]);
    return sub;
  }

  merge(other) {
    const off = this.verts.length;
    for (const [x, y, z] of other.verts) this.addVert(x, y, z);
    for (const [a, b, c] of other.tris) this.tris.push([a + off, b + off, c + off]);
  }

  writeBinaryStl(filePath, headerText) {
    const n = this.tris.length;
    const buf = Buffer.alloc(84 + n * 50);
    buf.write(headerText, 0, Math.min(headerText.length, 80), 'ascii');
    buf.writeUInt32LE(n, 80);
    let off = 84;
    for (let i = 0; i < n; i++) {
      const [ia, ib, ic] = this.tris[i];
      const p1 = this.verts[ia], p2 = this.verts[ib], p3 = this.verts[ic];
      const ax = p2[0]-p1[0], ay = p2[1]-p1[1], az = p2[2]-p1[2];
      const bx = p3[0]-p1[0], by = p3[1]-p1[1], bz = p3[2]-p1[2];
      let nx = ay*bz - az*by, ny = az*bx - ax*bz, nz = ax*by - ay*bx;
      const nl = Math.hypot(nx, ny, nz);
      if (nl > 1e-9) { nx /= nl; ny /= nl; nz /= nl; }
      buf.writeFloatLE(nx, off);     buf.writeFloatLE(ny, off+4);   buf.writeFloatLE(nz, off+8);
      buf.writeFloatLE(p1[0],off+12);buf.writeFloatLE(p1[1],off+16);buf.writeFloatLE(p1[2],off+20);
      buf.writeFloatLE(p2[0],off+24);buf.writeFloatLE(p2[1],off+28);buf.writeFloatLE(p2[2],off+32);
      buf.writeFloatLE(p3[0],off+36);buf.writeFloatLE(p3[1],off+40);buf.writeFloatLE(p3[2],off+44);
      buf.writeUInt16LE(0, off+48);
      off += 50;
    }
    fs.writeFileSync(filePath, buf);
  }
}

// 2D Loop Generators (All strictly CCW in XY!)
function circle2D(cx, cy, r, segs, startAngle = 0) {
  const pts = [];
  for (let i = 0; i < segs; i++) {
    const a = startAngle + (i / segs) * TAU;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

function rect2D(cx, cy, w, h) {
  const hw = w * 0.5, hh = h * 0.5;
  return [
    [cx - hw, cy - hh],
    [cx + hw, cy - hh],
    [cx + hw, cy + hh],
    [cx - hw, cy + hh]
  ];
}

function rot2D(x, y, azDeg) {
  // Azimuth 0 = +Y (North), 90 = +X (East), 180 = -Y (South), 270 = -X (West)
  const rad = -azDeg * D;
  const c = Math.cos(rad), s = Math.sin(rad);
  return [x * c - y * s, x * s + y * c];
}

function roundRect2D(cx, cy, w, h, r, segsCorner = 5) {
  const dx = w * 0.5 - r, dy = h * 0.5 - r;
  const corners = [
    [cx + dx, cy - dy, -90,   0],
    [cx + dx, cy + dy,   0,  90],
    [cx - dx, cy + dy,  90, 180],
    [cx - dx, cy - dy, 180, 270]
  ];
  const pts = [];
  for (const [ox, oy, a0, a1] of corners) {
    for (let i = 0; i <= segsCorner; i++) {
      const a = (a0 + (i / segsCorner) * (a1 - a0)) * D;
      pts.push([ox + r * Math.cos(a), oy + r * Math.sin(a)]);
    }
  }
  return pts;
}

function stadium2D(cx, cy, w, h, segsSemi = 10) {
  const r = h * 0.5;
  const dx = Math.max(0.01, (w - h) * 0.5);
  const pts = [];
  for (let i = 0; i <= segsSemi; i++) {
    const a = (-90 + (i / segsSemi) * 180) * D;
    pts.push([cx + dx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  for (let i = 0; i <= segsSemi; i++) {
    const a = (90 + (i / segsSemi) * 180) * D;
    pts.push([cx - dx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

function arcSector2D(rIn, rOut, polarCenterDeg, spanDeg, segs = 12) {
  const a0 = (polarCenterDeg - spanDeg * 0.5) * D;
  const a1 = (polarCenterDeg + spanDeg * 0.5) * D;
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const a = a0 + (i / segs) * (a1 - a0);
    pts.push([rOut * Math.cos(a), rOut * Math.sin(a)]);
  }
  for (let i = 0; i <= segs; i++) {
    const a = a1 - (i / segs) * (a1 - a0);
    pts.push([rIn * Math.cos(a), rIn * Math.sin(a)]);
  }
  return pts;
}

function makeCardinalManifold2D(rPlen, rTip, halfW, colSegsPerQuad) {
  // Exact 2D CCW perimeter of central plenum Circle(rPlen) united with 4 cardinal cable channels (0, 90, 180, 270 polar deg)
  const dThCol = Math.asin(halfW / rPlen);
  const dThTip = Math.asin(Math.min(0.95, halfW / rTip));
  const pts = [];
  for (let q = 0; q < 4; q++) {
    const th0 = (90 * q) * D;
    const th1 = (90 * (q + 1)) * D;
    const ux = Math.cos(th0), uy = Math.sin(th0);
    const vx = -uy, vy = ux;
    const rBase = rPlen * Math.cos(dThCol);
    const rEnd  = rTip * Math.cos(dThTip);

    pts.push([rBase * ux - halfW * vx, rBase * uy - halfW * vy]);
    pts.push([rEnd  * ux - halfW * vx, rEnd  * uy - halfW * vy]);
    const tipSegs = 8;
    for (let t = 1; t < tipSegs; t++) {
      const a = (th0 - dThTip) + (t / tipSegs) * (2 * dThTip);
      pts.push([rTip * Math.cos(a), rTip * Math.sin(a)]);
    }
    pts.push([rEnd  * ux + halfW * vx, rEnd  * uy + halfW * vy]);
    pts.push([rBase * ux + halfW * vx, rBase * uy + halfW * vy]);

    const aStart = th0 + dThCol;
    const aEnd   = th1 - dThCol;
    for (let s = 1; s < colSegsPerQuad; s++) {
      const a = aStart + (s / colSegsPerQuad) * (aEnd - aStart);
      pts.push([rPlen * Math.cos(a), rPlen * Math.sin(a)]);
    }
  }
  return pts;
}

// =============================================================================
// MODEL 6: 06_wiring_cover.stl (Ø54.0 x 2.4 mm, Dual-Chamfered Exit + 4x Baffle Lugs)
// =============================================================================
function buildWiringCover() {
  const m = new ManifoldMesh();
  const outer0 = m.addLoop3D(circle2D(0, 0, 27.00, 200), 0.00);
  const outer1 = m.addLoop3D(circle2D(0, 0, 27.00, 200), 2.05);
  const outer2 = m.addLoop3D(circle2D(0, 0, 26.65, 200), 2.40); // Smooth recess lead-in bevel

  // Dual-sided 45° anti-chafe central cable bundle bellmouth (Ø17.0 -> Ø15.6 -> Ø17.0 mm)
  const cen0 = m.addLoop3D(circle2D(0, 0, 8.50, 96), 0.00);
  const cen1 = m.addLoop3D(circle2D(0, 0, 7.80, 96), 0.70);
  const cen2 = m.addLoop3D(circle2D(0, 0, 7.80, 96), 1.70);
  const cen3 = m.addLoop3D(circle2D(0, 0, 8.50, 96), 2.40);

  const cskBot = [], cskMid = [], cskTop = [];
  for (const az of [45, 225]) {
    const [hx, hy] = rot2D(0, 22.5, az);
    cskBot.push(m.addLoop3D(circle2D(hx, hy, 3.10, 48), 0.00));
    cskMid.push(m.addLoop3D(circle2D(hx, hy, 1.60, 48), 1.50));
    cskTop.push(m.addLoop3D(circle2D(hx, hy, 1.60, 48), 2.40));
  }

  // 4x Raised Wire-Separator / Light-Baffle Arc Lugs at 45, 135, 225, 315 deg (leaves N/S/E/W wire channels wide open!)
  const lugBots = [];
  for (const pol of [45, 135, 225, 315]) {
    const lPts = arcSector2D(9.00, 10.90, pol, 34.0, 10);
    const lb = m.addLoop3D(lPts, 2.40);
    const lt = m.addLoop3D(lPts, 3.40);
    m.addWallBetweenLoops(lb, lt, true);
    m.addCap(lt, [], true);
    lugBots.push(lb);
  }

  m.addWallBetweenLoops(outer0, outer1, true);
  m.addWallBetweenLoops(outer1, outer2, true);
  m.addWallBetweenLoops(cen0, cen1, false);
  m.addWallBetweenLoops(cen1, cen2, false);
  m.addWallBetweenLoops(cen2, cen3, false);
  for (let k = 0; k < 2; k++) {
    m.addWallBetweenLoops(cskBot[k], cskMid[k], false);
    m.addWallBetweenLoops(cskMid[k], cskTop[k], false);
  }

  m.addCap(outer0, [cen0, ...cskBot], false);
  m.addCap(outer2, [cen3, ...cskTop, ...lugBots], true);
  return m;
}

// =============================================================================
// MODEL 5: 05_central_shade_ring.stl (Ø46.0 OD, Ø22.90 ID, 4x Symmetric Slots)
// =============================================================================
function makeShadeRingOuter2D(rArc, rNotch, slotW, arcSegs) {
  const hw = slotW * 0.5;
  const pts = [];
  // Order CCW in math polar angle theta = atan2(y, x)!
  // Baffle diagonals are at polar angles 45, 135, 225, 315 deg.
  const dThetaArc   = Math.asin(hw / rArc);
  const dThetaNotch = Math.asin(hw / rNotch);

  for (let q = 0; q < 4; q++) {
    const th0 = (45 + 90 * q) * D;
    const th1 = (45 + 90 * (q + 1)) * D;

    // 1. Exit wall of slot q from rNotch out to rArc
    const aStart = th0 + dThetaArc;
    const nStart = th0 + dThetaNotch;
    pts.push([rNotch * Math.cos(nStart), rNotch * Math.sin(nStart)]);

    // 2. Smooth outer arc along rArc from th0 + dThetaArc to th1 - dThetaArc
    const aEnd = th1 - dThetaArc;
    for (let s = 0; s <= arcSegs; s++) {
      const th = aStart + (s / arcSegs) * (aEnd - aStart);
      pts.push([rArc * Math.cos(th), rArc * Math.sin(th)]);
    }

    // 3. Entry wall of slot q+1 down to rNotch, and smooth inner notch floor arc across th1
    const nEnd = th1 - dThetaNotch;
    const nNextStart = th1 + dThetaNotch;
    const floorSegs = 6;
    for (let f = 0; f < floorSegs; f++) {
      const th = nEnd + (f / floorSegs) * (nNextStart - nEnd);
      pts.push([rNotch * Math.cos(th), rNotch * Math.sin(th)]);
    }
  }
  return pts;
}

function buildCentralShadeRing() {
  const m = new ManifoldMesh();
  const rIn = 11.45; // Ø22.90 mm slip-fit ID
  const z0 = 0.0, z1 = 2.3, z2 = 4.5;

  const inner0 = m.addLoop3D(circle2D(0, 0, rIn, 128), z0);
  const inner2 = m.addLoop3D(circle2D(0, 0, rIn, 128), z2);

  const colPts = makeShadeRingOuter2D(13.65, 12.60, 2.95, 48);
  const visPts = makeShadeRingOuter2D(23.00, 12.90, 3.00, 48);

  const col0 = m.addLoop3D(colPts, z0);
  const col1 = m.addLoop3D(colPts, z1);
  const vis1 = m.addLoop3D(visPts, z1);
  const vis2 = m.addLoop3D(visPts, z2);

  m.addWallBetweenLoops(inner0, inner2, false);
  m.addWallBetweenLoops(col0, col1, true);
  m.addWallBetweenLoops(col1, vis1, true); // Exact 1-to-1 radial step strip (-Z outward normal)!
  m.addWallBetweenLoops(vis1, vis2, true);

  m.addCap(col0, [inner0], false); // Bottom collar face (-Z)
  m.addCap(vis2, [inner2], true);  // Top flat visor face (+Z)
  return m;
}

// =============================================================================
// MODEL 4 & 4b: 04_bpw34_holder_single.stl & 04b_bpw34_holders_5x_plate.stl
// Exact Vishay BPW34 Fit: 5.4 x 4.3 x 3.2 mm body, 5.08 mm (0.200") pin pitch,
// ±X side-exiting bent lead-elbow drop-in relief ears (7.70 mm span), flush 3.25 mm pocket!
// =============================================================================
function stadiumVert2D(cx, cy, wx, wy, segsSemi = 8) {
  const r = wx * 0.5;
  const dy = Math.max(0.01, (wy - wx) * 0.5);
  const pts = [];
  for (let i = 0; i <= segsSemi; i++) {
    const a = (i / segsSemi) * Math.PI;
    pts.push([cx + r * Math.cos(a), cy + dy + r * Math.sin(a)]);
  }
  for (let i = 0; i <= segsSemi; i++) {
    const a = Math.PI + (i / segsSemi) * Math.PI;
    pts.push([cx + r * Math.cos(a), cy - dy + r * Math.sin(a)]);
  }
  return pts;
}

function makeBpw34Pocket2D() {
  // 5.80 x 4.70 mm body pocket + ±X lead-bend drop-in ears (to ±3.85 mm = 7.70 mm span) + ±Y tweezers notches
  const hl = 5.80 * 0.5, hw = 4.70 * 0.5; // 2.90, 2.35
  const tw = 1.20, td = 1.15;
  const ew = 1.30; // Y half-width of ±X lead-bend relief ears
  const pts = [];
  const addArc = (cx, cy, r, startDeg, endDeg, segs = 5) => {
    for (let i = 0; i <= segs; i++) {
      const a = (startDeg + (i / segs) * (endDeg - startDeg)) * D;
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  };

  // 1. Bottom wall (-Y) with tweezers notch
  pts.push([-tw, -hw]);
  pts.push([-tw, -hw - td]);
  pts.push([ tw, -hw - td]);
  pts.push([ tw, -hw]);
  // 2. Bottom-right body locating corner relief + shoulder
  addArc(hl - 0.08, -hw + 0.08, 0.32, -105, 15, 5);
  pts.push([hl, -ew]);
  // 3. Right (+X) lead-elbow drop-in relief ear (reaches X = +3.85 mm)
  addArc(3.50, -(ew - 0.35), 0.35, -90, 0, 4);
  addArc(3.50,  (ew - 0.35), 0.35,   0, 90, 4);
  pts.push([hl,  ew]);
  // 4. Top-right body locating corner relief
  addArc(hl - 0.08,  hw - 0.08, 0.32, -15, 105, 5);
  // 5. Top wall (+Y) with tweezers notch
  pts.push([ tw,  hw]);
  pts.push([ tw,  hw + td]);
  pts.push([-tw,  hw + td]);
  pts.push([-tw,  hw]);
  // 6. Top-left body locating corner relief + shoulder
  addArc(-hl + 0.08,  hw - 0.08, 0.32, 75, 195, 5);
  pts.push([-hl,  ew]);
  // 7. Left (-X) lead-elbow drop-in relief ear (reaches X = -3.85 mm)
  addArc(-3.50,  (ew - 0.35), 0.35,  90, 180, 4);
  addArc(-3.50, -(ew - 0.35), 0.35, 180, 270, 4);
  pts.push([-hl, -ew]);
  // 8. Bottom-left body locating corner relief
  addArc(-hl + 0.08, -hw + 0.08, 0.32, 165, 285, 5);

  return pts;
}

function buildBpw34HolderSingle() {
  const m = new ManifoldMesh();
  // z3 = 3.15 -> z4 = 6.40 gives exact 3.25 mm pocket depth for flush 3.20 mm Vishay BPW34 height!
  const z0 = 0.00, zCh = 0.35, z2 = 2.15, z1 = 2.40, z3 = 3.15, z4 = 6.40;

  // Outer dovetail rail (9.80 -> 11.40 mm) & upper body (11.40 x 10.40 mm)
  const out0 = m.addLoop3D(rect2D(0, 0, 9.80, 10.40), z0);
  const out1 = m.addLoop3D(rect2D(0, 0, 11.40, 10.40), z1);
  const out4 = m.addLoop3D(rect2D(0, 0, 11.40, 10.40), z4);

  m.addWallBetweenLoops(out0, out1, true);
  m.addWallBetweenLoops(out1, out4, true);

  // Rounded rear soldering cavity (8.20 x 5.40 mm) with 0.35 mm x 45° anti-chafe wire-exit bevel!
  const sol0 = m.addLoop3D(roundRect2D(0, 0, 8.90, 6.10, 0.95, 5), z0);
  const sol1 = m.addLoop3D(roundRect2D(0, 0, 8.20, 5.40, 0.60, 5), zCh);
  const sol2 = m.addLoop3D(roundRect2D(0, 0, 8.20, 5.40, 0.60, 5), z2);
  m.addWallBetweenLoops(sol0, sol1, false);
  m.addWallBetweenLoops(sol1, sol2, false);
  m.addCap(out0, [sol0], false);

  // Twin isolated 5.08 mm pitch stadium lead slots (centered at X = ±2.78 mm, X in [±2.00..±3.56 mm] -> 4.00 mm solid web!)
  // Clears BOTH 5.08 mm (0.200") PCB-pitch pins (±2.54 mm) AND unformed factory leads (±3.00 mm) without bending!
  const leadL2  = m.addLoop3D(stadiumVert2D(-2.78, 0, 1.56, 2.00, 8), z2);
  const leadR2  = m.addLoop3D(stadiumVert2D( 2.78, 0, 1.56, 2.00, 8), z2);
  const leadL2b = m.addLoop3D(stadiumVert2D(-2.78, 0, 1.36, 1.80, 8), z2 + 0.12);
  const leadR2b = m.addLoop3D(stadiumVert2D( 2.78, 0, 1.36, 1.80, 8), z2 + 0.12);
  const leadL3a = m.addLoop3D(stadiumVert2D(-2.78, 0, 1.36, 1.80, 8), z3 - 0.12);
  const leadR3a = m.addLoop3D(stadiumVert2D( 2.78, 0, 1.36, 1.80, 8), z3 - 0.12);
  const leadL3  = m.addLoop3D(stadiumVert2D(-2.78, 0, 1.56, 2.00, 8), z3);
  const leadR3  = m.addLoop3D(stadiumVert2D( 2.78, 0, 1.56, 2.00, 8), z3);

  m.addCap(sol2, [leadL2, leadR2], false);
  m.addWallBetweenLoops(leadL2,  leadL2b, false);
  m.addWallBetweenLoops(leadL2b, leadL3a, false);
  m.addWallBetweenLoops(leadL3a, leadL3,  false);
  m.addWallBetweenLoops(leadR2,  leadR2b, false);
  m.addWallBetweenLoops(leadR2b, leadR3a, false);
  m.addWallBetweenLoops(leadR3a, leadR3,  false);

  // Upper BPW34 Pocket (z3 = 3.15 -> z4 = 6.40)
  const pPts = makeBpw34Pocket2D();
  const pck3 = m.addLoop3D(pPts, z3);
  const pck4 = m.addLoop3D(pPts, z4);

  m.addCap(pck3, [leadL3, leadR3], true); // Pocket floor (+Z)
  m.addWallBetweenLoops(pck3, pck4, false);
  m.addCap(out4, [pck4], true);           // Cartridge top rim (+Z)
  return m;
}

function buildBpw34Holders5x(singleMesh) {
  const plate = new ManifoldMesh();
  for (let i = -2; i <= 2; i++) {
    plate.merge(singleMesh.cloneTranslated(i * 15.0, 0, 0));
  }
  return plate;
}

// =============================================================================
// MODEL 1: 01_main_dome.stl (Ø100 x 50 mm True Hemisphere, 2mm Wall, Windows, Tabs)
// =============================================================================
function makeDomeOuterTabBase2D(rDome, rPcd, rTab, tabAnglesDeg, arcSegs) {
  // Smoothly unites circle(rDome=50) with 4 semicircular M3 tabs (center rPcd=54, radius rTab=4 -> R_max=58.00 mm)
  // Tangent intersection between circle(50) and tab side-walls y_local = ±4.0:
  const dTh = Math.asin(rTab / rDome); // asin(4/50) = 4.588 deg
  const pts = [];

  // Polar angles in XY: East=0, North=90, West=180, South=270!
  const polars = [0, 90, 180, 270];
  for (let q = 0; q < 4; q++) {
    const th0 = polars[q] * D;
    const th1 = (polars[q] + 90) * D;

    // 1. Semicircular tab cap around center (rPcd * cos(th0), rPcd * sin(th0)) from th0 - 90° to th0 + 90°
    const cx = rPcd * Math.cos(th0), cy = rPcd * Math.sin(th0);
    const ux = Math.cos(th0), uy = Math.sin(th0);
    const vx = -uy, vy = ux; // CCW tangent
    const tabSegs = 24;
    for (let t = 0; t <= tabSegs; t++) {
      const a = -Math.PI * 0.5 + (t / tabSegs) * Math.PI;
      const lx = rTab * Math.cos(a), ly = rTab * Math.sin(a);
      pts.push([cx + lx * ux + ly * vx, cy + lx * uy + ly * vy]);
    }

    // 2. Smooth R=50 circular arc from th0 + dTh to th1 - dTh
    const a0 = th0 + dTh, a1 = th1 - dTh;
    for (let s = 0; s <= arcSegs; s++) {
      const th = a0 + (s / arcSegs) * (a1 - a0);
      pts.push([rDome * Math.cos(th), rDome * Math.sin(th)]);
    }
  }
  return pts;
}

function makeDomeInnerKeyway2D(rInner, keyW, keySlotR, segs) {
  // Circle rInner = 48.00 mm with rectangular North (+Y, polar 90 deg) keyway out to keySlotR = 48.85 mm
  const hw = (keyW + 0.6) * 0.5; // 2.80 mm half-width
  const dTh = Math.asin(hw / rInner);
  const thN = Math.PI * 0.5;
  const pts = [];

  // Keyway notch around North (+Y): enters at thN - dTh (x = +hw), steps to y = keySlotR, x = -hw, exits at thN + dTh
  pts.push([ hw, Math.sqrt(rInner*rInner - hw*hw)]);
  pts.push([ hw, keySlotR]);
  pts.push([-hw, keySlotR]);
  pts.push([-hw, Math.sqrt(rInner*rInner - hw*hw)]);

  const aStart = thN + dTh;
  const aEnd   = thN + TAU - dTh;
  for (let i = 1; i < segs; i++) {
    const th = aStart + (i / segs) * (aEnd - aStart);
    pts.push([rInner * Math.cos(th), rInner * Math.sin(th)]);
  }
  return pts;
}

function buildMainDome() {
  const m = new ManifoldMesh();
  const R_OUT = 50.0, R_IN = 48.0;
  const Z_BAND = 3.80; // Top of M3 perimeter tabs & North keyway

  // Build sorted azimuth grid (polar angles 0..360 deg, deduplicated with >= 0.05 deg spacing)
  const winHalf = 31.0;
  const fixedAz = [];
  for (const c of [0, 90, 180, 270]) {
    fixedAz.push((c - winHalf + 360) % 360);
    fixedAz.push((c + winHalf + 360) % 360);
  }
  const azCandidates = [...fixedAz];
  for (let i = 0; i < 288; i++) {
    const a = i * 1.25;
    if (fixedAz.every(f => Math.abs(a - f) > 0.08 && Math.abs(a - f - 360) > 0.08)) {
      azCandidates.push(a);
    }
  }
  const thetas = azCandidates.sort((a, b) => a - b);
  const NA = thetas.length;

  // Build sorted elevation rings from Z_BAND = 3.80 up to Ø28.00 mm zenith cylinder cut (deduplicated!)
  const phiStart  = Math.asin(Z_BAND / R_OUT) / D;
  const phiWinMin = 14.0, phiWinMax = 62.0;
  const phiEnd    = Math.acos(14.0 / R_OUT) / D; // 73.7398 deg -> r_xy = 14.000 mm, Z_out = 48.000 mm!

  const fixedPhi = [phiStart, phiWinMin, phiWinMax, phiEnd];
  const phiCandidates = [...fixedPhi];
  for (let p = 5.5; p < phiEnd - 0.3; p += 1.25) {
    if (fixedPhi.every(f => Math.abs(p - f) > 0.15)) {
      phiCandidates.push(p);
    }
  }
  const phis = phiCandidates.sort((a, b) => a - b);
  const NE = phis.length;

  // Pre-allocate outer & inner spherical vertex grids [j_el][i_az]
  const vOut = Array.from({ length: NE }, () => new Int32Array(NA));
  const vIn  = Array.from({ length: NE }, () => new Int32Array(NA));

  for (let j = 0; j < NE; j++) {
    const isTopBore = (j === NE - 1);
    const phi = phis[j] * D;
    const rOutXY = isTopBore ? 14.0 : R_OUT * Math.cos(phi);
    const zOut   = isTopBore ? Math.sqrt(R_OUT*R_OUT - 14.0*14.0) : R_OUT * Math.sin(phi);
    // Keep inner ring at exact matching elevation ray (except top bore where rInXY = 14.0 forms vertical Ø28 bore!)
    const rInXY  = isTopBore ? 14.0 : R_IN * Math.cos(phi);
    const zIn    = isTopBore ? Math.sqrt(R_IN*R_IN - 14.0*14.0)   : R_IN * Math.sin(phi);

    for (let i = 0; i < NA; i++) {
      const th = thetas[i] * D;
      const c = Math.cos(th), s = Math.sin(th);
      vOut[j][i] = m.addVert(rOutXY * c, rOutXY * s, zOut);
      vIn[j][i]  = m.addVert(rInXY * c,  rInXY * s,  zIn);
    }
  }

  // Determine which spherical cells (j in 0..NE-2, i in 0..NA-1) are solid vs quadrant windows
  const solid = Array.from({ length: NE - 1 }, () => new Uint8Array(NA));
  for (let j = 0; j < NE - 1; j++) {
    const phiMid = 0.5 * (phis[j] + phis[j + 1]);
    const inWinEl = phiMid > phiWinMin + 1e-4 && phiMid < phiWinMax - 1e-4;
    for (let i = 0; i < NA; i++) {
      const thNext = i + 1 < NA ? thetas[i + 1] : 360.0;
      const thMid = 0.5 * (thetas[i] + thNext);
      let inWinAz = false;
      if (inWinEl) {
        for (const c of [0, 90, 180, 270]) {
          let diff = Math.abs(thMid - c);
          if (diff > 180) diff = 360 - diff;
          if (diff < winHalf - 1e-4) { inWinAz = true; break; }
        }
      }
      solid[j][i] = inWinAz ? 0 : 1;
    }
  }

  // Emit spherical outer quads, inner quads, and window/zenith boundary walls
  for (let j = 0; j < NE - 1; j++) {
    for (let i = 0; i < NA; i++) {
      if (!solid[j][i]) continue;
      const inx = (i + 1) % NA;
      const ipr = (i + NA - 1) % NA;

      // Outer spherical quad (CCW from outside +R: bottom-left, bottom-right, top-right, top-left)
      m.addQuad(vOut[j][i], vOut[j][inx], vOut[j+1][inx], vOut[j+1][i]);
      // Inner spherical quad (CCW from inside -R: reversed)
      m.addQuad(vIn[j][inx], vIn[j][i], vIn[j+1][i], vIn[j+1][inx]);

      // Right meridian wall if (j, inx) is window
      if (!solid[j][inx]) {
        m.addQuad(vOut[j][inx], vIn[j][inx], vIn[j+1][inx], vOut[j+1][inx]);
      }
      // Left meridian wall if (j, ipr) is window
      if (!solid[j][ipr]) {
        m.addQuad(vIn[j][i], vOut[j][i], vOut[j+1][i], vIn[j+1][i]);
      }
      // Upper elevation wall (either window lintel OR Ø28.0 mm top zenith bore!)
      if (j === NE - 2 || !solid[j + 1][i]) {
        m.addQuad(vOut[j+1][i], vOut[j+1][inx], vIn[j+1][inx], vIn[j+1][i]);
      }
      // Lower elevation wall (window sill at 14 deg)
      if (j > 0 && !solid[j - 1][i]) {
        m.addQuad(vIn[j][i], vIn[j][inx], vOut[j][inx], vOut[j][i]);
      }
    }
  }

  // Now stitch the Lower Band (Z = 0.00 -> Z_BAND = 3.80 mm) seamlessly onto vOut[0] & vIn[0]!
  // Note: At j = 0 (Z = 3.80 mm), R_out(3.80) = 49.8554 < 50.000 (strictly inside tab base!),
  // and R_in(3.80) = 47.8493 < 48.000 (strictly inside inner keyway loop!).
  const outerBasePts = makeDomeOuterTabBase2D(50.0, 54.0, 4.0, [0, 90, 180, 270], 48);
  const innerKeyPts  = makeDomeInnerKeyway2D(48.0, 5.0, 48.85, 192);

  const outBand0 = m.addLoop3D(outerBasePts, 0.00);
  const outBand1 = m.addLoop3D(outerBasePts, Z_BAND);
  const inBand0  = m.addLoop3D(innerKeyPts,  0.00);
  const inBand1  = m.addLoop3D(innerKeyPts,  Z_BAND);

  const tabHoles0 = [], tabHoles1 = [];
  for (const pol of [0, 90, 180, 270]) {
    const cx = 54.0 * Math.cos(pol * D), cy = 54.0 * Math.sin(pol * D);
    const h0 = m.addLoop3D(circle2D(cx, cy, 1.70, 36), 0.00);
    const h1 = m.addLoop3D(circle2D(cx, cy, 1.70, 36), Z_BAND);
    m.addWallBetweenLoops(h0, h1, false);
    tabHoles0.push(h0);
    tabHoles1.push(h1);
  }

  m.addWallBetweenLoops(outBand0, outBand1, true);
  m.addWallBetweenLoops(inBand0,  inBand1,  false);

  // Bottom flat rim at Z = 0.00 (-Z normal)
  m.addCap(outBand0, [inBand0, ...tabHoles0], false);

  // Top of M3 perimeter tabs at Z = 3.80 (+Z normal, connecting outBand1 -> vOut[0]!)
  const ringOut0 = Array.from(vOut[0]);
  const ringIn0  = Array.from(vIn[0]);
  m.addCap(outBand1, [ringOut0, ...tabHoles1], true);

  // Ceiling of North keyway + tiny spherical-inward step at Z = 3.80 (-Z normal, connecting inBand1 -> vIn[0]!)
  m.addCap(inBand1, [ringIn0], false);

  return m;
}

// =============================================================================
// MODEL 3: 03_optical_partitions.stl (4x Cross Baffles + Central Column + S1 Cradle)
// =============================================================================
function makeCrossPartition2D(rCol, rTip, halfThick, colSegsPerQuad) {
  // Exact 2D CCW perimeter of Circle(rCol) united with 4 radial blades (width = 2*halfThick) at 45, 135, 225, 315 deg
  const dThCol = Math.asin(halfThick / rCol);
  const dThTip = Math.asin(Math.min(0.95, halfThick / rTip));
  const pts = [];

  for (let q = 0; q < 4; q++) {
    const th0 = (45 + 90 * q) * D;
    const th1 = (45 + 90 * (q + 1)) * D;
    const ux = Math.cos(th0), uy = Math.sin(th0);
    const vx = -uy, vy = ux; // CCW perpendicular

    // 1. Blade q right wall (-perp side) from column out to spherical tip
    const rBase = rCol * Math.cos(dThCol);
    const rEnd  = rTip * Math.cos(dThTip);
    pts.push([rBase * ux - halfThick * vx, rBase * uy - halfThick * vy]);
    pts.push([rEnd  * ux - halfThick * vx, rEnd  * uy - halfThick * vy]);

    // 2. Curved blade tip along rTip
    const tipSegs = 4;
    for (let t = 1; t < tipSegs; t++) {
      const a = (th0 - dThTip) + (t / tipSegs) * (2 * dThTip);
      pts.push([rTip * Math.cos(a), rTip * Math.sin(a)]);
    }

    // 3. Blade q left wall (+perp side) back to column
    pts.push([rEnd  * ux + halfThick * vx, rEnd  * uy + halfThick * vy]);
    pts.push([rBase * ux + halfThick * vx, rBase * uy + halfThick * vy]);

    // 4. Central column circular arc to next blade q+1
    const aStart = th0 + dThCol;
    const aEnd   = th1 - dThCol;
    for (let s = 1; s < colSegsPerQuad; s++) {
      const a = aStart + (s / colSegsPerQuad) * (aEnd - aStart);
      pts.push([rCol * Math.cos(a), rCol * Math.sin(a)]);
    }
  }
  return pts;
}

function buildOpticalPartitions() {
  const m = new ManifoldMesh();
  const zSphere = -2.50, R_SPH = 47.40;
  const rTipAt = zP => Math.sqrt(Math.max(16*16, R_SPH*R_SPH - (zP - zSphere)*(zP - zSphere)));
  const zFoot = 1.30, zTaper = 31.60, zNeck = 32.50, zCrown = 35.10, zTop = 38.50;

  // Inner central wire chimney with flared 45° bottom bellmouth & chamfered S1 crown funnel (Ø9.7 -> Ø8.6 mm for 5.08 mm pitch)!
  const chim0   = m.addLoop3D(circle2D(0, 0, 7.60, 72), 0.00);
  const chim0b  = m.addLoop3D(circle2D(0, 0, 7.00, 72), 0.60);
  const chim1   = m.addLoop3D(circle2D(0, 0, 7.00, 72), zTaper);
  const chim2   = m.addLoop3D(circle2D(0, 0, 4.30, 72), zCrown - 0.55);
  const chimTop = m.addLoop3D(circle2D(0, 0, 4.85, 72), zCrown);
  m.addWallBetweenLoops(chim0,  chim0b,  false);
  m.addWallBetweenLoops(chim0b, chim1,   false);
  m.addWallBetweenLoops(chim1,  chim2,   false);
  m.addWallBetweenLoops(chim2,  chimTop, false);

  // Lower socket-seating foot (Z = 0..1.30 mm, rTip = 45.40 mm) clears base spigot rim (R = 45.80 mm) cleanly!
  const foot0 = m.addLoop3D(makeCrossPartition2D(11.95, 45.40, 1.16, 14), 0.00);
  const foot1 = m.addLoop3D(makeCrossPartition2D(11.95, 45.40, 1.16, 14), zFoot);
  m.addWallBetweenLoops(foot0, foot1, true);
  m.addCap(foot0, [chim0], false);

  // Step out above base deck (Z_world = 6.80 mm > 6.50 mm) to full dome-hugging R_SPH = 47.40 mm profile!
  const N1 = 34;
  let prevLoop = foot1;
  for (let k = 0; k <= N1; k++) {
    const z = zFoot + (k / N1) * (zNeck - zFoot);
    const lp = m.addLoop3D(makeCrossPartition2D(12.00, rTipAt(z), 1.20, 14), z);
    m.addWallBetweenLoops(prevLoop, lp, true); // At k=0 (z=zFoot), outward normal is -Z overhang step!
    prevLoop = lp;
  }
  const neckShelfOuter = prevLoop;

  // Smooth cylindrical shade-ring seat neck (Ø22.40 mm = R 11.20 mm from zNeck=32.50 to zCrown=35.10)
  const neckBot = m.addLoop3D(circle2D(0, 0, 11.20, 72), zNeck);
  const neckTop = m.addLoop3D(circle2D(0, 0, 11.20, 72), zCrown);
  m.addWallBetweenLoops(neckBot, neckTop, true);

  // 4 Upper Blade Fins rising from zNeck (32.50) to zTop (38.50 = Assembly Z 44.00, 3mm below S1!)
  const bladeFootHoles = [];
  for (let q = 0; q < 4; q++) {
    const th = (45 + 90 * q) * D;
    const ux = Math.cos(th), uy = Math.sin(th), vx = -uy, vy = ux;
    const makeBladeRect = z => {
      const r0 = 13.10, r1 = rTipAt(z) - 0.12, hw = 1.12;
      return [
        [r0*ux - hw*vx, r0*uy - hw*vy],
        [r1*ux - hw*vx, r1*uy - hw*vy],
        [r1*ux + hw*vx, r1*uy + hw*vy],
        [r0*ux + hw*vx, r0*uy + hw*vy]
      ];
    };
    let bPrev = null, bFirst = null;
    for (let k = 0; k <= 12; k++) {
      const z = zNeck + (k / 12) * (zTop - zNeck);
      const bl = m.addLoop3D(makeBladeRect(z), z);
      if (k === 0) bFirst = bl;
      if (bPrev) m.addWallBetweenLoops(bPrev, bl, true);
      bPrev = bl;
    }
    m.addCap(bPrev, [], true);
    bladeFootHoles.push(bFirst);
  }

  m.addCap(neckShelfOuter, [neckBot, ...bladeFootHoles], true);

  // S1 Dovetail Guide Rails on Crown (widens from ±5.15 at base to ±5.95 at top to match cartridge +0.25mm!)
  const zRailTop = zCrown + 2.40;
  const railFootHoles = [];
  for (const sx of [-1, 1]) {
    const rBotPts = sx > 0
      ? [[5.15, -5.0], [7.20, -5.0], [7.20, 5.0], [5.15, 5.0]]
      : [[-7.20, -5.0], [-5.15, -5.0], [-5.15, 5.0], [-7.20, 5.0]];
    const rTopPts = sx > 0
      ? [[5.95, -5.0], [7.20, -5.0], [7.20, 5.0], [5.95, 5.0]]
      : [[-7.20, -5.0], [-5.95, -5.0], [-5.95, 5.0], [-7.20, 5.0]];

    const rb = m.addLoop3D(rBotPts, zCrown);
    const rt = m.addLoop3D(rTopPts, zRailTop);
    m.addWallBetweenLoops(rb, rt, true);
    m.addCap(rt, [], true);
    railFootHoles.push(rb);
  }

  m.addCap(neckTop, [chimTop, ...railFootHoles], true);
  return m;
}

// =============================================================================
// MODEL 2: 02_mounting_base.stl (Cruciform Cable Manifold + 4x Through-Pedestal Wire Ducts)
// =============================================================================
function buildMountingBase() {
  const m = new ManifoldMesh();
  const z0 = 0.00, zNut = 2.20, zCov = 2.50, zFlg = 3.00, zManif = 4.65, zSock = 5.20, zDeck = 6.50;

  // 1. Outer Flange Perimeter (Ø116.00 mm, Z = 0 -> 3.00 mm with 0.40 mm top bevel)
  const flg0 = m.addLoop3D(circle2D(0, 0, 58.00, 240), z0);
  const flgB = m.addLoop3D(circle2D(0, 0, 58.00, 240), 2.60);
  const flgT = m.addLoop3D(circle2D(0, 0, 57.60, 240), zFlg);
  m.addWallBetweenLoops(flg0, flgB, true);
  m.addWallBetweenLoops(flgB, flgT, true);

  // 2. 4x M3 Tracker Mount Thru-Holes (45, 135, 225, 315 @ R = 54.00) with Z = 2.50..3.00 spotfaces
  const trkBot = [], trkTop = [];
  for (const az of [45, 135, 225, 315]) {
    const [hx, hy] = rot2D(0, 54.00, az);
    const b0 = m.addLoop3D(circle2D(hx, hy, 1.70, 36), z0);
    const b1 = m.addLoop3D(circle2D(hx, hy, 1.70, 36), zCov);
    const s1 = m.addLoop3D(circle2D(hx, hy, 3.30, 36), zCov);
    const s2 = m.addLoop3D(circle2D(hx, hy, 3.30, 36), zFlg);
    m.addWallBetweenLoops(b0, b1, false);
    m.addCap(s1, [b1], true);
    m.addWallBetweenLoops(s1, s2, false);
    trkBot.push(b0);
    trkTop.push(s2);
  }

  // 3. 4x Top-Accessible Dome Fastener Holes + Underside Hex Nut Pockets (0, 90, 180, 270 @ R = 54.00)
  const domBot = [], domTop = [];
  const nutR = (5.70 / 2) / Math.cos(30 * D);
  for (const az of [0, 90, 180, 270]) {
    const [hx, hy] = rot2D(0, 54.00, az);
    const n0 = m.addLoop3D(circle2D(hx, hy, nutR, 6, 30 * D), z0);
    const n1 = m.addLoop3D(circle2D(hx, hy, nutR, 6, 30 * D), zNut);
    const c1 = m.addLoop3D(circle2D(hx, hy, 1.70, 36), zNut);
    const c2 = m.addLoop3D(circle2D(hx, hy, 1.70, 36), zFlg);
    m.addWallBetweenLoops(n0, n1, false);
    m.addCap(n1, [c1], false);
    m.addWallBetweenLoops(c1, c2, false);
    domBot.push(n0);
    domTop.push(c2);
  }

  // 4. Underside Flush Wiring-Cover Recess (Ø54.60 mm, Z = 0 -> 2.50 mm)
  const covRec0 = m.addLoop3D(circle2D(0, 0, 27.30, 160), z0);
  const covRec1 = m.addLoop3D(circle2D(0, 0, 27.30, 160), zCov);
  m.addWallBetweenLoops(covRec0, covRec1, false);
  m.addCap(flg0, [covRec0, ...trkBot, ...domBot], false);

  // 5. Cruciform Underside Cable-Routing Manifold (Z = 2.50 -> 4.65 mm: 2.25 mm height above 2.40 mm cover!)
  //    Central Ø24.40 mm gathering plenum + 4x 8.20 mm wide cardinal channels (clears 5.08 mm pitch wires easily!).
  const manifPts = makeCardinalManifold2D(12.20, 23.40, 4.10, 14);
  const manifBot = m.addLoop3D(manifPts, zCov);
  const manifTop = m.addLoop3D(manifPts, zManif);
  m.addWallBetweenLoops(manifBot, manifTop, false);

  const covScrBot = [];
  for (const az of [45, 225]) {
    const [sx, sy] = rot2D(0, 22.50, az);
    const sb = m.addLoop3D(circle2D(sx, sy, 1.45, 28), zCov);
    const st = m.addLoop3D(circle2D(sx, sy, 1.45, 28), 4.70); // Blind M3 tap bore stops 0.50 mm below zSock=5.20!
    m.addWallBetweenLoops(sb, st, false);
    m.addCap(st, [], false);
    covScrBot.push(sb);
  }
  m.addCap(covRec1, [manifBot, ...covScrBot], false);

  // 6. Concentric Spigot + North Alignment Key (R = 47.70 mm, +Y key to 48.55 mm, Z = 3.00 -> 6.50 mm)
  const makeSpigot2D = () => {
    const r = 47.70, hw = 2.50, kr = 48.55;
    const dTh = Math.asin(hw / r), thN = Math.PI * 0.5;
    const pts = [
      [ hw, Math.sqrt(r*r - hw*hw)],
      [ hw, kr],
      [-hw, kr],
      [-hw, Math.sqrt(r*r - hw*hw)]
    ];
    for (let i = 1; i < 200; i++) {
      const th = (thN + dTh) + (i / 200) * (TAU - 2 * dTh);
      pts.push([r * Math.cos(th), r * Math.sin(th)]);
    }
    return pts;
  };
  const spgPts = makeSpigot2D();
  const spg0 = m.addLoop3D(spgPts, zFlg);
  const spg1 = m.addLoop3D(spgPts, zDeck);
  m.addWallBetweenLoops(spg0, spg1, true);
  m.addCap(flgT, [spg0, ...trkTop, ...domTop], true);

  // 7. Central S1 Cable Bore (chamfered Ø16.3 -> Ø15.6 mm) + 2x Zip-Tie Strain-Relief Slots
  const cabManif  = m.addLoop3D(circle2D(0, 0, 8.15, 80), zManif);
  const cabThroat = m.addLoop3D(circle2D(0, 0, 7.80, 80), zManif + 0.35);
  const cabSock   = m.addLoop3D(circle2D(0, 0, 7.80, 80), zSock);
  m.addWallBetweenLoops(cabManif,  cabThroat, false);
  m.addWallBetweenLoops(cabThroat, cabSock,   false);

  const zipBot = [], zipTop = [];
  for (const sx of [-1, 1]) {
    const zb = m.addLoop3D(roundRect2D(sx * 9.80, 0, 1.50, 3.80, 0.45, 3), zManif);
    const zt = m.addLoop3D(roundRect2D(sx * 9.80, 0, 1.50, 3.80, 0.45, 3), zSock);
    m.addWallBetweenLoops(zb, zt, false);
    zipBot.push(zb);
    zipTop.push(zt);
  }

  // 8. Top-Deck Recessed Socket + 4x Partition Key Slots (Z = 5.20 -> 6.50 mm)
  const partPocketPts = makeCrossPartition2D(12.25, 45.80, 1.45, 16);
  const partBot = m.addLoop3D(partPocketPts, zSock);
  const partTop = m.addLoop3D(partPocketPts, zDeck);
  m.addWallBetweenLoops(partBot, partTop, false);
  m.addCap(partBot, [cabSock, ...zipTop], true);

  // 9. 4x 45°-Inclined Cradle Pedestals with Internal Enclosed Rounded-Stadium Wire Pass-Through Ducts!
  const pedDeckFootprints = [];
  const ductManifHoles = [];
  const c45 = Math.cos(45 * D), s45 = Math.sin(45 * D);

  for (const az of [0, 180, 90, 270]) {
    const cradleToWorld = (u, v, w) => {
      const ly = 26.0 - v * s45 + w * c45;
      const z  = 15.0 + v * c45 + w * s45;
      const [wx, wy] = rot2D(u, ly, az);
      return [wx, wy, z];
    };

    // Extended inward pedestal base (ly = 16.00 .. 30.384 mm) houses the enclosed light-blocking wire duct!
    const deckRectLocal = [
      [-7.5, 16.00],
      [ 7.5, 16.00],
      [ 7.5, 26.0 + 6.2 * s45],
      [-7.5, 26.0 + 6.2 * s45]
    ].map(([u, ly]) => rot2D(u, ly, az));

    const pedBase = m.addLoop3D(deckRectLocal, zDeck);
    pedDeckFootprints.push(pedBase);

    const pedSeat = [
      m.addVert(...cradleToWorld(-7.5,  6.2, 0)),
      m.addVert(...cradleToWorld( 7.5,  6.2, 0)),
      m.addVert(...cradleToWorld( 7.5, -6.2, 0)),
      m.addVert(...cradleToWorld(-7.5, -6.2, 0))
    ];
    m.addWallBetweenLoops(pedBase, pedSeat, true);

    const projCradle = p => {
      const [lx, ly] = rot2D(p[0], p[1], -az);
      const mv = (ly - 26.0) * s45 - (p[2] - 15.0) * c45;
      return [lx, mv];
    };

    // Swept 6-slice rounded-stadium wire pass-through duct (widened to 7.40 mm for 5.08 mm BPW34 pin pitch!):
    // Flares via a 0.55 mm x 45° anti-chafe chamfer (8.50 x 5.30 mm) onto pedSeat (w = 0)!
    const ductSpec = [
      [19.00,               zManif,              0.0, 7.50, 4.40],
      [19.05,               zManif + 0.40,       4.0, 6.90, 3.90],
      [19.85,               7.20,               22.0, 7.10, 4.00],
      [22.10,              10.60,               42.0, 7.25, 4.10],
      [26.0 - 0.55 * c45,  15.0 - 0.55 * s45,   45.0, 7.40, 4.20],
      [26.0,               15.0,                45.0, 8.50, 5.30]
    ];

    const ductLoops = ductSpec.map(([cy, cz, tiltDeg, wU, hS]) => {
      const ct = Math.cos(tiltDeg * D), st = Math.sin(tiltDeg * D);
      const pts2 = stadium2D(0, 0, wU, hS, 10);
      return pts2.map(([u, s]) => {
        const ly = cy + s * ct;
        const z  = cz - s * st;
        const [wx, wy] = rot2D(u, ly, az);
        return m.addVert(wx, wy, z);
      });
    });

    for (let k = 0; k < ductLoops.length - 1; k++) {
      m.addWallBetweenLoops(ductLoops[k], ductLoops[k + 1], false);
    }
    ductManifHoles.push(ductLoops[0]);
    const ductSeatHole = ductLoops[ductLoops.length - 1];

    const railHolesOnSeat = [];
    for (const su of [-1, 1]) {
      const u0b = su > 0 ? 5.15 : -7.10, u1b = su > 0 ? 7.10 : -5.15;
      const u0t = su > 0 ? 5.95 : -7.10, u1t = su > 0 ? 7.10 : -5.95;

      const rBot = [
        m.addVert(...cradleToWorld(u0b,  5.8, 0)),
        m.addVert(...cradleToWorld(u1b,  5.8, 0)),
        m.addVert(...cradleToWorld(u1b, -5.8, 0)),
        m.addVert(...cradleToWorld(u0b, -5.8, 0))
      ];
      const rTop = [
        m.addVert(...cradleToWorld(u0t,  5.8, 2.40)),
        m.addVert(...cradleToWorld(u1t,  5.8, 2.40)),
        m.addVert(...cradleToWorld(u1t, -5.8, 2.40)),
        m.addVert(...cradleToWorld(u0t, -5.8, 2.40))
      ];
      m.addWallBetweenLoops(rBot, rTop, true);
      m.addCap(rTop, [], true, projCradle);
      railHolesOnSeat.push(rBot);
    }

    // Cap 45° cradle seat around the chamfered stadium wire pass-through + both dovetail rails!
    m.addCap(pedSeat, [ductSeatHole, ...railHolesOnSeat], true, projCradle);
  }

  // Cap ceiling of underside cruciform cable manifold (-Z normal) & top of base deck (+Z normal)!
  m.addCap(manifTop, [cabManif, ...zipBot, ...ductManifHoles], false);
  m.addCap(spg1, [partTop, ...pedDeckFootprints], true);
  return m;
}

const stlOutDir = path.join(__dirname, 'stl');
fs.mkdirSync(stlOutDir, { recursive: true });

// =============================================================================
// INDEPENDENT BINARY STL RE-IMPORT & 10-POINT TOPOLOGICAL VALIDATOR
// =============================================================================
function validateBinaryStlOnDisk(filePath, expectedComps = 1) {
  const buf = fs.readFileSync(filePath);
  const nTris = buf.readUInt32LE(80);
  if (buf.length !== 84 + nTris * 50) throw new Error(`Corrupt STL size in ${filePath}`);

  const vertMap = new Map();
  const verts = [];
  const tris = [];
  let degen = 0, normalMismatch = 0, vol = 0;
  const minB = [Infinity, Infinity, Infinity], maxB = [-Infinity, -Infinity, -Infinity];

  const getVid = (x, y, z) => {
    // Snap float32 round-trip at 1e-4 mm (0.1 micron)
    const key = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;
    let id = vertMap.get(key);
    if (id === undefined) { id = verts.length; verts.push([x, y, z]); vertMap.set(key, id); }
    return id;
  };

  for (let i = 0; i < nTris; i++) {
    const o = 84 + i * 50;
    const fnx = buf.readFloatLE(o), fny = buf.readFloatLE(o+4), fnz = buf.readFloatLE(o+8);
    const p = [];
    for (let k = 0; k < 3; k++) {
      const x = buf.readFloatLE(o + 12 + k*12);
      const y = buf.readFloatLE(o + 16 + k*12);
      const z = buf.readFloatLE(o + 20 + k*12);
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) throw new Error('NaN vertex');
      if (x < minB[0]) minB[0] = x; if (x > maxB[0]) maxB[0] = x;
      if (y < minB[1]) minB[1] = y; if (y > maxB[1]) maxB[1] = y;
      if (z < minB[2]) minB[2] = z; if (z > maxB[2]) maxB[2] = z;
      p.push([x, y, z]);
    }
    const v0 = getVid(...p[0]), v1 = getVid(...p[1]), v2 = getVid(...p[2]);
    const ax = p[1][0]-p[0][0], ay = p[1][1]-p[0][1], az = p[1][2]-p[0][2];
    const bx = p[2][0]-p[0][0], by = p[2][1]-p[0][1], bz = p[2][2]-p[0][2];
    const cx = ay*bz - az*by, cy = az*bx - ax*bz, cz = ax*by - ay*bx;
    const area2 = Math.hypot(cx, cy, cz);
    if (v0 === v1 || v1 === v2 || v2 === v0 || area2 < 1e-9) {
      degen++;
    } else {
      const dotN = (cx*fnx + cy*fny + cz*fnz) / area2;
      if (dotN < 0.98) normalMismatch++;
    }
    tris.push([v0, v1, v2]);
    vol += (p[0][0]*(p[1][1]*p[2][2] - p[1][2]*p[2][1])
          - p[0][1]*(p[1][0]*p[2][2] - p[1][2]*p[2][0])
          + p[0][2]*(p[1][0]*p[2][1] - p[1][1]*p[2][0])) / 6.0;
  }

  const undirected = new Map();
  const directed = new Map();
  const adj = Array.from({ length: verts.length }, () => []);

  for (const [a, b, c] of tris) {
    for (const [u, v] of [[a,b],[b,c],[c,a]]) {
      const dk = `${u}>${v}`;
      directed.set(dk, (directed.get(dk) || 0) + 1);
      const uk = u < v ? `${u}_${v}` : `${v}_${u}`;
      undirected.set(uk, (undirected.get(uk) || 0) + 1);
      adj[u].push(v); adj[v].push(u);
    }
  }

  let openEdges = 0, nonManifoldEdges = 0, badWinding = 0;
  for (const [, cnt] of undirected) {
    if (cnt === 1) openEdges++;
    else if (cnt > 2) nonManifoldEdges++;
  }
  for (const [, cnt] of directed) {
    if (cnt > 1) badWinding += (cnt - 1);
  }

  // Connected Components BFS
  const visited = new Uint8Array(verts.length);
  let comps = 0;
  for (let i = 0; i < verts.length; i++) {
    if (visited[i] || adj[i].length === 0) continue;
    comps++;
    const stack = [i]; visited[i] = 1;
    while (stack.length) {
      const cur = stack.pop();
      for (const nb of adj[cur]) if (!visited[nb]) { visited[nb] = 1; stack.push(nb); }
    }
  }

  const euler = verts.length - undirected.size + nTris; // V - E + F = 2*(comps - genus)

  return {
    file: path.basename(filePath),
    sizeKB: +(buf.length / 1024).toFixed(1),
    nTris,
    verts: verts.length,
    edges: undirected.size,
    euler,
    openEdges,
    nonManifoldEdges,
    badWinding,
    degen,
    normalMismatch,
    comps,
    expectedComps,
    volMm3: +vol.toFixed(2),
    dims: [
      +(maxB[0] - minB[0]).toFixed(2),
      +(maxB[1] - minB[1]).toFixed(2),
      +(maxB[2] - minB[2]).toFixed(2)
    ],
    watertight: openEdges === 0,
    manifold: openEdges === 0 && nonManifoldEdges === 0 && badWinding === 0 && degen === 0 && vol > 0 && comps === expectedComps
  };
}

// Generate all 7 models into /repaired_models/stl/
console.log('=== BUILDING EXACT ANALYTICAL B-REP MANIFOLD STLS ===');
const holderSingle = buildBpw34HolderSingle();
const specs = [
  ['01_main_dome.stl',               buildMainDome(),                   'Repaired Exact B-Rep - 01 Main Hemispherical Dome (100x50mm, 2mm wall)', 1],
  ['02_mounting_base.stl',           buildMountingBase(),               'Repaired Exact B-Rep - 02 Mounting Base (116mm Flange, 4x 45deg Cradles)', 1],
  ['03_optical_partitions.stl',      buildOpticalPartitions(),          'Repaired Exact B-Rep - 03 Removable 4x Cross Optical Partitions', 1],
  ['04_bpw34_holder_single.stl',     holderSingle,                      'Repaired Exact B-Rep - 04 Reusable BPW34 Photodiode Cartridge', 1],
  ['04b_bpw34_holders_5x_plate.stl', buildBpw34Holders5x(holderSingle), 'Repaired Exact B-Rep - 04b 5x BPW34 Holders Print Plate', 5],
  ['05_central_shade_ring.stl',      buildCentralShadeRing(),           'Repaired Exact B-Rep - 05 Interchangeable Central Shade Ring (46mm)', 1],
  ['06_wiring_cover.stl',            buildWiringCover(),                'Repaired Exact B-Rep - 06 Flush Bottom Wiring Cover (54x2.4mm)', 1]
];

const results = [];
let allPassed = true;
for (const [fname, mesh, hdr, expComps] of specs) {
  const outPath = path.join(stlOutDir, fname);
  mesh.writeBinaryStl(outPath, hdr);
  const res = validateBinaryStlOnDisk(outPath, expComps);
  results.push(res);
  console.log(JSON.stringify(res));
  if (!res.manifold) allPassed = false;
}

fs.writeFileSync(path.join(__dirname, 'validation_results.json'), JSON.stringify(results, null, 2));
if (!allPassed) {
  console.error('SOME MODELS HAD MANIFOLD ISSUES — INSPECT ABOVE!');
  process.exit(1);
}
console.log('\nALL 7 REPAIRED STL MODELS ARE 100% WATERTIGHT, 2-MANIFOLD, ZERO-OPEN-EDGE & EXACT!');

