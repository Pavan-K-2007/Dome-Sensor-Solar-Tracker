/**
 * PRECISION MANIFOLD STL GENERATOR FOR 5-SENSOR BPW34 SOLAR DOME
 * Generates TWO separate, 3D-printable watertight binary STL files:
 *   1. dome_sensor_5_dome.stl  (Main Hemispherical Dome + 5 BPW34 Holders + 4 Cross Baffles)
 *   2. dome_sensor_5_base.stl  (Removable Mounting Base + Spigot + Cable Channels + M3 Holes)
 * Matches exact parametric dimensions in dome_sensor_5_bpw34.scad
 */

const fs = require('fs');
const path = require('path');

const D = Math.PI / 180;
const hypot2 = (x, y) => Math.sqrt(x * x + y * y);
const hypot3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);

// =============================================================================
// Master Dimensions (mm) — Identical to dome_sensor_5_bpw34.scad
// =============================================================================
const R_OUTER       = 34.0;   // 68.0 mm OD
const WALL          = 2.8;    // 2.8 mm shell
const R_INNER       = 31.2;   // 62.4 mm ID
const SKIRT_H       = 6.0;    // Lower cylindrical skirt (Z = 0..6, sphere center Z = 6)

const DIR_EL        = 50.0;   // 50 deg elevation (40 deg from Zenith)
const DIR_R         = 25.5;   // Sensing plane radius (8.5 mm recessed below R_OUTER!)
const BAY_HALF_W    = 8.5;

// BPW34 Holder Dimensions
const POCKET_L      = 5.70;
const POCKET_W      = 4.70;
const POCKET_D      = 2.20;
const WIN_SZ        = 3.80;
const LIP_T         = 0.80;
const LEAD_BORE_R   = 3.20;   // Ø6.4 mm solder/lead clearance
const BOSS_R        = 6.30;   // Ø12.6 mm internal boss

// Optical Cross Partitions (45, 135, 225, 315 deg)
const BAFFLE_T      = 3.0;
const BAFFLE_IN_R   = 21.5;
const TURRET_R      = 7.5;    // Ø15.0 mm central zenith turret
const ZENITH_CLR_Z  = SKIRT_H + R_OUTER - 1.2; // 38.8 mm (1.2 mm below Z=40.0 S1 top face!)

// Removable Base Dimensions
const BASE_R        = 42.0;   // Ø84.0 mm flange
const BASE_H        = 4.0;
const SPIGOT_R      = 30.9;   // Ø61.8 mm (0.3 mm radial clearance in R_INNER=31.2)
const SPIGOT_H      = 3.0;
const KEY_W         = 4.4;
const KEY_D         = 1.8;

const PANEL_PCD_R   = 37.0;   // Ø74.0 mm PCD
const ASM_PCD_R     = 27.5;   // Ø55.0 mm PCD
const M3_CLR_R      = 1.70;   // Ø3.4 mm
const M3_HEAD_R     = 3.25;   // Ø6.5 mm
const M3_PILOT_R    = 1.33;   // Ø2.65 mm
const ASM_BOSS_H    = 11.0;

const WIRE_PORT_R   = 9.0;    // Ø18.0 mm center wire exit
const WIRE_CH_W     = 3.8;
const WIRE_CH_D     = 2.0;
const SIDE_EXIT_W   = 6.2;
const SIDE_EXIT_H   = 2.6;

// Precompute local orthonormal frames for the 4 directional sensors (N=+Y, E=+X, S=-Y, W=-X)
const DIR_AZ = [0, 90, 180, 270];
const DIR_FRAMES = DIR_AZ.map(az => {
  const azR = az * D, elR = DIR_EL * D;
  // Outward sensor normal n
  const nx = Math.cos(elR) * Math.sin(azR);
  const ny = Math.cos(elR) * Math.cos(azR);
  const nz = Math.sin(elR);
  // Horizontal tangent u (along azimuth circumference)
  const ux = Math.cos(azR);
  const uy = -Math.sin(azR);
  const uz = 0;
  // Meridional tangent v = n x u
  const vx = ny * uz - nz * uy;
  const vy = nz * ux - nx * uz;
  const vz = nx * uy - ny * ux;
  return { nx, ny, nz, ux, uy, uz, vx, vy, vz };
});

const BAFFLE_DIRS = [45, 135, 225, 315].map(ba => ({
  dx: Math.sin(ba * D),
  dy: Math.cos(ba * D)
}));

const ASM_POS = [60, 180, 300].map(sa => ({
  bx: ASM_PCD_R * Math.sin(sa * D),
  by: ASM_PCD_R * Math.cos(sa * D)
}));

const MOUNT_POS = [45, 135, 225, 315].map(ma => ({
  mx: PANEL_PCD_R * Math.sin(ma * D),
  my: PANEL_PCD_R * Math.cos(ma * D)
}));

// Axis-aligned box SDF centered at origin with half-extents (hx, hy, hz)
function sdBox(x, y, z, hx, hy, hz) {
  const qx = Math.abs(x) - hx;
  const qy = Math.abs(y) - hy;
  const qz = Math.abs(z) - hz;
  const out = hypot3(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0));
  const inn = Math.min(Math.max(qx, qy, qz), 0);
  return out + inn;
}

// Negative cutout SDF for one BPW34 holder at local coordinates (lx, ly, lz)
// where lz = 0 is the outer optical lip face and +lz is outward
function sdBpw34Cutout(lx, ly, lz, rearLen) {
  // 1. Optical window [WIN_SZ x WIN_SZ] from lz = -LIP_T - 0.1 to +1.0
  const dWin = sdBox(lx, ly, lz - (0.5 - LIP_T * 0.5), WIN_SZ * 0.5, WIN_SZ * 0.5, LIP_T * 0.5 + 0.6);
  // 2. Rectangular BPW34 pocket [POCKET_L x POCKET_W] from lz = -LIP_T - POCKET_D to -LIP_T
  const pMid = -LIP_T - POCKET_D * 0.5;
  const dPocket = sdBox(lx, ly, lz - pMid, POCKET_L * 0.5, POCKET_W * 0.5, POCKET_D * 0.5 + 0.05);
  // 3. Rear lead & soldering clearance cylinder
  const bMid = -LIP_T - POCKET_D - rearLen * 0.5;
  const dBore = Math.max(hypot2(lx, ly) - LEAD_BORE_R, Math.abs(lz - bMid) - rearLen * 0.5);
  return Math.min(dWin, dPocket, dBore);
}

// =============================================================================
// SDF PART 1: MAIN HEMISPHERICAL DOME (Z = 0 .. 40.0 mm)
// =============================================================================
function sdfMainDome(x, y, z) {
  const rxy = hypot2(x, y);
  const sz = z - SKIRT_H;
  const r3 = hypot3(x, y, sz);

  // Outer dome + skirt envelope
  const dHemisphere = Math.max(r3 - R_OUTER, -sz);
  const dSkirt = Math.max(rxy - R_OUTER, -z, z - SKIRT_H);
  const dOuter = Math.min(dHemisphere, dSkirt);

  // Quick bounding reject
  if (dOuter > 2.0) return dOuter;

  // Inner hollow cavity
  let dCavity = Math.min(
    Math.max(r3 - R_INNER, -sz),
    Math.max(rxy - R_INNER, z - SKIRT_H, -z - 1.0)
  );

  // Subtract internal features WE KEEP inside the cavity from dCavity:
  // (a) Central S1 internal boss near apex
  const dKeepTop = Math.max(rxy - TURRET_R, (SKIRT_H + R_OUTER - 7.5) - z);
  dCavity = Math.max(dCavity, -dKeepTop);

  // (b) 4x Directional S2..S5 internal holder bosses
  for (let i = 0; i < 4; i++) {
    const f = DIR_FRAMES[i];
    const t = x * f.nx + y * f.ny + sz * f.nz;
    if (t > DIR_R - 8.0 && t < DIR_R + 3.0) {
      const u = x * f.ux + y * f.uy + sz * f.uz;
      const v = x * f.vx + y * f.vy + sz * f.vz;
      const dBoss = Math.max(hypot2(u, v) - BOSS_R, Math.abs(t - (DIR_R - 3.5)) - 4.2);
      dCavity = Math.max(dCavity, -dBoss);
    }
  }

  // (c) 4x Internal cross-shaped optical isolation ribs (outside central R=21.5 wire core)
  if (rxy > BAFFLE_IN_R && z > SKIRT_H + 3.0 && z < ZENITH_CLR_Z) {
    for (let b = 0; b < 4; b++) {
      const bd = BAFFLE_DIRS[b];
      const along = x * bd.dx + y * bd.dy;
      if (along > 0) {
        const perp = Math.abs(-x * bd.dy + y * bd.dx) - BAFFLE_T * 0.5;
        const dRib = Math.max(perp, BAFFLE_IN_R - rxy, (SKIRT_H + 3.0) - z, z - ZENITH_CLR_Z);
        dCavity = Math.max(dCavity, -dRib);
      }
    }
  }

  // (d) 3x Internal M3 assembly screw bosses with 45-deg self-supporting upper slope
  for (let k = 0; k < 3; k++) {
    const ap = ASM_POS[k];
    const dxy = hypot2(x - ap.bx, y - ap.by);
    // Taper outward toward wall above ASM_BOSS_H so zero overhang
    const slopeExtra = Math.max(0, z - ASM_BOSS_H);
    const bossR = 4.2 - 0.85 * slopeExtra;
    if (bossR > 0.2) {
      const dAsmBoss = Math.max(dxy - bossR, -z, z - (ASM_BOSS_H + 4.5));
      dCavity = Math.max(dCavity, -dAsmBoss);
    }
  }

  let dSolid = Math.max(dOuter, -dCavity);

  // --- Sculpt 4 Exterior Recessed Optical Quadrant Bays (preserving Cross Baffles & S1 Turret!) ---
  if (z > SKIRT_H + 2.5) {
    // Check protection zones for the 4 Cross Partitions & S1 Zenith Turret
    let inProtectedBaffle = (rxy < TURRET_R && z > SKIRT_H + 14.0);
    if (!inProtectedBaffle && z < ZENITH_CLR_Z) {
      for (let b = 0; b < 4; b++) {
        const bd = BAFFLE_DIRS[b];
        if (x * bd.dx + y * bd.dy > 0 && Math.abs(-x * bd.dy + y * bd.dx) < BAFFLE_T * 0.5) {
          inProtectedBaffle = true;
          break;
        }
      }
    }

    if (!inProtectedBaffle) {
      for (let i = 0; i < 4; i++) {
        const f = DIR_FRAMES[i];
        const t = x * f.nx + y * f.ny + sz * f.nz;
        if (t > DIR_R) {
          const u = x * f.ux + y * f.uy + sz * f.uz;
          const v = x * f.vx + y * f.vy + sz * f.vz;
          const flare = (t - DIR_R) * 0.85;
          const dBay = Math.max(
            Math.abs(u) - (BAY_HALF_W + flare),
            Math.abs(v) - (BAY_HALF_W + flare * 0.8),
            DIR_R - t
          );
          // Smoothly guard bottom skirt
          const dBayClamped = Math.max(dBay, (SKIRT_H + 2.5) - z);
          dSolid = Math.max(dSolid, -dBayClamped);
        }
      }
    }
  }

  // --- Cut 5x BPW34 Photodiode Holders ---
  // 1. S1 Top Zenith Holder (at x=0, y=0, z = SKIRT_H + R_OUTER = 40.0, facing +Z)
  const dCutTop = sdBpw34Cutout(x, y, z - (SKIRT_H + R_OUTER), 10.0);
  dSolid = Math.max(dSolid, -dCutTop);

  // 2..5. Symmetrical N, E, S, W Directional Holders
  for (let i = 0; i < 4; i++) {
    const f = DIR_FRAMES[i];
    const t = x * f.nx + y * f.ny + sz * f.nz;
    if (t > DIR_R - 13.0 && t < DIR_R + 2.0) {
      const u = x * f.ux + y * f.uy + sz * f.uz;
      const v = x * f.vx + y * f.vy + sz * f.vz;
      const dCutDir = sdBpw34Cutout(u, v, t - DIR_R, 10.0);
      dSolid = Math.max(dSolid, -dCutDir);
    }
  }

  // --- Cut 3x M3 Self-Threading Pilot Holes ---
  if (z < ASM_BOSS_H) {
    for (let k = 0; k < 3; k++) {
      const ap = ASM_POS[k];
      const dPilot = Math.max(hypot2(x - ap.bx, y - ap.by) - M3_PILOT_R, z - (ASM_BOSS_H - 1.0));
      dSolid = Math.max(dSolid, -dPilot);
    }
  }

  // --- Cut North Keyway Slot (+Y inner skirt) & North Outer Tick ---
  if (y > 0 && z < SPIGOT_H + 0.7) {
    const dKeySlot = sdBox(x, y - R_INNER, z - (SPIGOT_H + 0.6) * 0.5,
                           (KEY_W + 0.5) * 0.5, KEY_D + 0.3, (SPIGOT_H + 0.7) * 0.5);
    dSolid = Math.max(dSolid, -dKeySlot);
  }
  if (y > R_OUTER - 1.5 && z > 1.2 && z < 4.8) {
    const dTick = sdBox(x, y - R_OUTER, z - 3.0, 0.8, 0.8, 1.8);
    dSolid = Math.max(dSolid, -dTick);
  }

  return dSolid;
}

// =============================================================================
// SDF PART 2: REMOVABLE MOUNTING BASE (Z = 0 .. 7.0 mm)
// =============================================================================
function sdfMountingBase(x, y, z) {
  const rxy = hypot2(x, y);

  // Positive body: Flange + Concentric Spigot + North Alignment Key
  const dFlange = Math.max(rxy - BASE_R, -z, z - BASE_H);
  const dSpigot = Math.max(rxy - SPIGOT_R, BASE_H - z, z - (BASE_H + SPIGOT_H));
  const dKey    = sdBox(x, y - (SPIGOT_R + KEY_D * 0.5 - 0.2), z - (BASE_H + SPIGOT_H * 0.5),
                        KEY_W * 0.5, KEY_D * 0.5 + 0.2, SPIGOT_H * 0.5);

  let dSolid = Math.min(dFlange, dSpigot, dKey);
  if (dSolid > 2.0) return dSolid;

  // 1. Central Wire Exit Port
  const dCenterPort = rxy - WIRE_PORT_R;
  dSolid = Math.max(dSolid, -dCenterPort);

  // 2. 4x Top Radial Wire Guide Channels (N, E, S, W)
  if (z > BASE_H + SPIGOT_H - WIRE_CH_D - 0.1) {
    const dChNS = Math.max(Math.abs(x) - WIRE_CH_W * 0.5, rxy - (SPIGOT_R - 2.0));
    const dChEW = Math.max(Math.abs(y) - WIRE_CH_W * 0.5, rxy - (SPIGOT_R - 2.0));
    dSolid = Math.max(dSolid, -Math.min(dChNS, dChEW));
  }

  // 3. Underside South (-Y) Radial Cable Exit Tunnel
  if (y < 0 && z < SIDE_EXIT_H) {
    const dTunnel = Math.abs(x) - SIDE_EXIT_W * 0.5;
    dSolid = Math.max(dSolid, -dTunnel);
  }

  // 4. 4x M3 Panel Mounting Holes on Outer Flange (45, 135, 225, 315)
  for (let i = 0; i < 4; i++) {
    const mp = MOUNT_POS[i];
    const dm = hypot2(x - mp.mx, y - mp.my);
    dSolid = Math.max(dSolid, -(dm - M3_CLR_R));
    if (z > BASE_H - 0.7) {
      dSolid = Math.max(dSolid, -(dm - M3_HEAD_R));
    }
  }

  // 5. 3x Countersunk M3 Dome-Retention Holes (60, 180, 300)
  for (let k = 0; k < 3; k++) {
    const ap = ASM_POS[k];
    const da = hypot2(x - ap.bx, y - ap.by);
    dSolid = Math.max(dSolid, -(da - M3_CLR_R));
    if (z < 2.2) {
      dSolid = Math.max(dSolid, -(da - M3_HEAD_R));
    }
  }

  return dSolid;
}

// =============================================================================
// Marching Cubes Polygonizer (reuse lookup tables cleanly)
// =============================================================================
const gen9Src = fs.readFileSync(path.join(__dirname, 'generate_stl.js'), 'utf8');
const tableStart = gen9Src.indexOf('const EDGE_TABLE');
const tableEnd   = gen9Src.indexOf('// -------------------------------------------------------------\n// Marching Cubes Grid Evaluation') !== -1
  ? gen9Src.indexOf('// Marching Cubes Grid Evaluation')
  : gen9Src.indexOf('const STEP =');
const tablesCode = gen9Src.slice(tableStart, tableEnd) + '\nreturn { EDGE_TABLE, TRI_TABLE };';
const { EDGE_TABLE, TRI_TABLE } = new Function(tablesCode)();

const CORNERS = [
  [0,0,0],[1,0,0],[1,1,0],[0,1,0],
  [0,0,1],[1,0,1],[1,1,1],[0,1,1]
];

function interp(x1, y1, z1, v1, x2, y2, z2, v2) {
  const mu = Math.abs(v1 - v2) < 1e-5 ? 0.5 : (0 - v1) / (v2 - v1);
  return [x1 + mu * (x2 - x1), y1 + mu * (y2 - y1), z1 + mu * (z2 - z1)];
}

function buildStlFromSdf(sdfFn, bounds, step, headerStr, outFilename) {
  const { xMin, xMax, yMin, yMax, zMin, zMax } = bounds;
  const NX = Math.ceil((xMax - xMin) / step);
  const NY = Math.ceil((yMax - yMin) / step);
  const NZ = Math.ceil((zMax - zMin) / step);

  console.log(`Meshing ${outFilename} -> Grid ${NX}x${NY}x${NZ} (step ${step}mm)...`);
  const grid = new Float32Array((NX + 1) * (NY + 1) * (NZ + 1));
  const idx = (ix, iy, iz) => (iz * (NY + 1) + iy) * (NX + 1) + ix;

  for (let iz = 0; iz <= NZ; iz++) {
    const z = zMin + iz * step;
    for (let iy = 0; iy <= NY; iy++) {
      const y = yMin + iy * step;
      for (let ix = 0; ix <= NX; ix++) {
        grid[idx(ix, iy, iz)] = sdfFn(xMin + ix * step, y, z);
      }
    }
  }

  const tris = [];
  const v = new Float32Array(8);
  const vertList = new Array(12);

  for (let iz = 0; iz < NZ; iz++) {
    const z0 = zMin + iz * step;
    for (let iy = 0; iy < NY; iy++) {
      const y0 = yMin + iy * step;
      for (let ix = 0; ix < NX; ix++) {
        const x0 = xMin + ix * step;
        let cubeIndex = 0;
        for (let c = 0; c < 8; c++) {
          const val = grid[idx(ix + CORNERS[c][0], iy + CORNERS[c][1], iz + CORNERS[c][2])];
          v[c] = val;
          if (val < 0) cubeIndex |= (1 << c);
        }
        const edges = EDGE_TABLE[cubeIndex];
        if (edges === 0) continue;

        const p = CORNERS.map(c => [x0 + c[0]*step, y0 + c[1]*step, z0 + c[2]*step]);
        if (edges & 1)    vertList[0]  = interp(p[0][0],p[0][1],p[0][2],v[0], p[1][0],p[1][1],p[1][2],v[1]);
        if (edges & 2)    vertList[1]  = interp(p[1][0],p[1][1],p[1][2],v[1], p[2][0],p[2][1],p[2][2],v[2]);
        if (edges & 4)    vertList[2]  = interp(p[2][0],p[2][1],p[2][2],v[2], p[3][0],p[3][1],p[3][2],v[3]);
        if (edges & 8)    vertList[3]  = interp(p[3][0],p[3][1],p[3][2],v[3], p[0][0],p[0][1],p[0][2],v[0]);
        if (edges & 16)   vertList[4]  = interp(p[4][0],p[4][1],p[4][2],v[4], p[5][0],p[5][1],p[5][2],v[5]);
        if (edges & 32)   vertList[5]  = interp(p[5][0],p[5][1],p[5][2],v[5], p[6][0],p[6][1],p[6][2],v[6]);
        if (edges & 64)   vertList[6]  = interp(p[6][0],p[6][1],p[6][2],v[6], p[7][0],p[7][1],p[7][2],v[7]);
        if (edges & 128)  vertList[7]  = interp(p[7][0],p[7][1],p[7][2],v[7], p[4][0],p[4][1],p[4][2],v[4]);
        if (edges & 256)  vertList[8]  = interp(p[0][0],p[0][1],p[0][2],v[0], p[4][0],p[4][1],p[4][2],v[4]);
        if (edges & 512)  vertList[9]  = interp(p[1][0],p[1][1],p[1][2],v[1], p[5][0],p[5][1],p[5][2],v[5]);
        if (edges & 1024) vertList[10] = interp(p[2][0],p[2][1],p[2][2],v[2], p[6][0],p[6][1],p[6][2],v[6]);
        if (edges & 2048) vertList[11] = interp(p[3][0],p[3][1],p[3][2],v[3], p[7][0],p[7][1],p[7][2],v[7]);

        const triIdx = TRI_TABLE[cubeIndex];
        for (let t = 0; t + 2 < triIdx.length && triIdx[t] !== -1; t += 3) {
          const a = vertList[triIdx[t]], b = vertList[triIdx[t+1]], c = vertList[triIdx[t+2]];
          if (a && b && c) tris.push([a, b, c]);
        }
      }
    }
  }

  const buf = Buffer.alloc(84 + tris.length * 50);
  buf.write(headerStr, 0, Math.min(headerStr.length, 80), 'ascii');
  buf.writeUInt32LE(tris.length, 80);

  let off = 84;
  for (let i = 0; i < tris.length; i++) {
    const [p1, p2, p3] = tris[i];
    const ax = p2[0]-p1[0], ay = p2[1]-p1[1], az = p2[2]-p1[2];
    const bx = p3[0]-p1[0], by = p3[1]-p1[1], bz = p3[2]-p1[2];
    let nx = ay*bz - az*by, ny = az*bx - ax*bz, nz = ax*by - ay*bx;
    const nl = hypot3(nx, ny, nz);
    if (nl > 1e-6) { nx /= nl; ny /= nl; nz /= nl; }

    buf.writeFloatLE(nx, off);     buf.writeFloatLE(ny, off + 4);  buf.writeFloatLE(nz, off + 8);
    buf.writeFloatLE(p1[0],off+12);buf.writeFloatLE(p1[1],off+16); buf.writeFloatLE(p1[2],off+20);
    buf.writeFloatLE(p2[0],off+24);buf.writeFloatLE(p2[1],off+28); buf.writeFloatLE(p2[2],off+32);
    buf.writeFloatLE(p3[0],off+36);buf.writeFloatLE(p3[1],off+40); buf.writeFloatLE(p3[2],off+44);
    buf.writeUInt16LE(0, off + 48);
    off += 50;
  }

  const outPath = path.join(__dirname, outFilename);
  fs.writeFileSync(outPath, buf);
  console.log(` -> Wrote ${outFilename}: ${tris.length} triangles (${(buf.length / (1024*1024)).toFixed(2)} MB)`);
}

// 1. Generate Part 1: Main Hemispherical Dome
buildStlFromSdf(
  sdfMainDome,
  { xMin: -35.5, xMax: 35.5, yMin: -35.5, yMax: 35.5, zMin: -0.6, zMax: 41.2 },
  0.55,
  '5-BPW34 Solar Dome - Part 1: Main Hemispherical Dome + Cross Baffles (68mm OD)',
  'dome_sensor_5_dome.stl'
);

// 2. Generate Part 2: Removable Mounting Base
buildStlFromSdf(
  sdfMountingBase,
  { xMin: -43.2, xMax: 43.2, yMin: -43.2, yMax: 43.2, zMin: -0.6, zMax: 8.0 },
  0.50,
  '5-BPW34 Solar Dome - Part 2: Removable Mounting Base (84mm Flange, 4x M3)',
  'dome_sensor_5_base.stl'
);
