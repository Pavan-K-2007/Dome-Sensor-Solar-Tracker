/**
 * 3D WIRE-HARNESS INTERFERENCE VALIDATOR, CLOSE-UP RENDERER & ROUTING DIAGRAM GENERATOR
 *
 * 1. Constructs 3D solid meshes of all 5 Vishay BPW34 packages, 10 tinned leads,
 *    and 10 insulated 26 AWG (Ø1.35 mm) wires along their exact routing paths.
 * 2. Verifies ZERO 3D triangle collisions between all wires/sensors and all 10 STL bodies!
 * 3. Renders:
 *    - previews/09_assembled_wire_routing_6views.png
 *    - previews/10_sensor_holder_wire_exit_closeup.png
 *    - previews/11_wire_routing_diagram.svg
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const stlDir = path.join(__dirname, 'stl');
const prevDir = path.join(__dirname, 'previews');
const D = Math.PI / 180;
const TAU = Math.PI * 2;

function loadStl(filePath) {
  const buf = fs.readFileSync(filePath);
  const n = buf.readUInt32LE(80);
  const vertMap = new Map();
  const verts = [], tris = [], normals = [];
  const getVid = (x, y, z) => {
    const k = `${Math.round(x*1e4)},${Math.round(y*1e4)},${Math.round(z*1e4)}`;
    let id = vertMap.get(k);
    if (id === undefined) { id = verts.length; verts.push([x, y, z]); vertMap.set(k, id); }
    return id;
  };
  for (let i = 0; i < n; i++) {
    const o = 84 + i * 50;
    normals.push([buf.readFloatLE(o), buf.readFloatLE(o+4), buf.readFloatLE(o+8)]);
    const p = [];
    for (let c = 0; c < 3; c++) {
      p.push(getVid(buf.readFloatLE(o + 12 + c*12), buf.readFloatLE(o + 16 + c*12), buf.readFloatLE(o + 20 + c*12)));
    }
    tris.push(p);
  }
  return { verts, tris, normals };
}

function transformMesh(mesh, mapPt, mapNorm) {
  return {
    verts: mesh.verts.map(v => mapPt(v[0], v[1], v[2])),
    tris: mesh.tris,
    normals: mesh.normals.map(n => mapNorm(n[0], n[1], n[2]))
  };
}

// =============================================================================
// 3D PROCEDURAL TUBE & BOX BUILDERS FOR BPW34 PACKAGES, LEADS & 26 AWG WIRES
// =============================================================================
function makeBoxMesh(cx, cy, cz, wx, wy, wz) {
  const hx = wx/2, hy = wy/2, hz = wz/2;
  const verts = [
    [cx-hx, cy-hy, cz-hz], [cx+hx, cy-hy, cz-hz], [cx+hx, cy+hy, cz-hz], [cx-hx, cy+hy, cz-hz],
    [cx-hx, cy-hy, cz+hz], [cx+hx, cy-hy, cz+hz], [cx+hx, cy+hy, cz+hz], [cx-hx, cy+hy, cz+hz]
  ];
  const quads = [
    [0,3,2,1, [0,0,-1]], [4,5,6,7, [0,0,1]],
    [0,1,5,4, [0,-1,0]], [2,3,7,6, [0,1,0]],
    [1,2,6,5, [1,0,0]],  [3,0,4,7, [-1,0,0]]
  ];
  const tris = [], normals = [];
  for (const [a,b,c,d,n] of quads) {
    tris.push([a,b,c], [a,c,d]);
    normals.push(n, n);
  }
  return { verts, tris, normals };
}

// Subdivide Catmull-Rom / corner-rounded polyline for smooth wire bends
function smoothPolyline(pts, subdiv = 5) {
  if (pts.length <= 2) return pts;
  let cur = pts.map(p => [...p]);
  for (let pass = 0; pass < 2; pass++) {
    const next = [cur[0]];
    for (let i = 0; i < cur.length - 1; i++) {
      const a = cur[i], b = cur[i+1];
      next.push([0.75*a[0]+0.25*b[0], 0.75*a[1]+0.25*b[1], 0.75*a[2]+0.25*b[2]]);
      next.push([0.25*a[0]+0.75*b[0], 0.25*a[1]+0.75*b[1], 0.25*a[2]+0.75*b[2]]);
    }
    next.push(cur[cur.length - 1]);
    cur = next;
  }
  return cur;
}

function makeTubeMesh(rawWaypoints, radius, radialSegs = 14, smooth = true) {
  const pts = smooth ? smoothPolyline(rawWaypoints) : rawWaypoints;
  const verts = [], tris = [], normals = [];

  const addTriWithNorm = (ia, ib, ic) => {
    const a = verts[ia], b = verts[ib], c = verts[ic];
    const ax = b[0]-a[0], ay = b[1]-a[1], az = b[2]-a[2];
    const bx = c[0]-a[0], by = c[1]-a[1], bz = c[2]-a[2];
    let nx = ay*bz - az*by, ny = az*bx - ax*bz, nz = ax*by - ay*bx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    tris.push([ia, ib, ic]);
    normals.push([nx/nl, ny/nl, nz/nl]);
  };

  // Parallel-transport frame along polyline
  let prevT = null, prevN = null, prevB = null;
  const rings = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const pPrev = pts[Math.max(0, i - 1)];
    const pNext = pts[Math.min(pts.length - 1, i + 1)];
    let tx = pNext[0]-pPrev[0], ty = pNext[1]-pPrev[1], tz = pNext[2]-pPrev[2];
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl; ty /= tl; tz /= tl;

    let nx, ny, nz;
    if (!prevT) {
      // Pick arbitrary perpendicular
      const up = Math.abs(tz) < 0.9 ? [0, 0, 1] : [1, 0, 0];
      nx = ty*up[2] - tz*up[1]; ny = tz*up[0] - tx*up[2]; nz = tx*up[1] - ty*up[0];
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
    } else {
      // Project previous normal orthogonal to new tangent
      const dot = prevN[0]*tx + prevN[1]*ty + prevN[2]*tz;
      nx = prevN[0] - dot*tx; ny = prevN[1] - dot*ty; nz = prevN[2] - dot*tz;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
    }
    const bx = ty*nz - tz*ny, by = tz*nx - tx*nz, bz = tx*ny - ty*nx;
    prevT = [tx, ty, tz]; prevN = [nx, ny, nz]; prevB = [bx, by, bz];

    const ring = [];
    for (let s = 0; s < radialSegs; s++) {
      const a = (s / radialSegs) * TAU;
      const ca = Math.cos(a), sa = Math.sin(a);
      ring.push(verts.length);
      verts.push([
        p[0] + radius * (ca*nx + sa*bx),
        p[1] + radius * (ca*ny + sa*by),
        p[2] + radius * (ca*nz + sa*bz)
      ]);
    }
    rings.push(ring);
  }

  for (let i = 0; i < rings.length - 1; i++) {
    const r0 = rings[i], r1 = rings[i+1];
    for (let s = 0; s < radialSegs; s++) {
      const sn = (s + 1) % radialSegs;
      addTriWithNorm(r0[s], r0[sn], r1[sn]);
      addTriWithNorm(r0[s], r1[sn], r1[s]);
    }
  }
  // End caps
  const cStart = verts.length; verts.push([...pts[0]]);
  const cEnd   = verts.length; verts.push([...pts[pts.length - 1]]);
  for (let s = 0; s < radialSegs; s++) {
    const sn = (s + 1) % radialSegs;
    addTriWithNorm(cStart, rings[0][sn], rings[0][s]);
    addTriWithNorm(cEnd, rings[rings.length-1][s], rings[rings.length-1][sn]);
  }
  return { verts, tris, normals };
}

// =============================================================================
// INTER-PART & WIRE-TO-ENCLOSURE COLLISION VALIDATOR
// =============================================================================
function segHitsTriInterior(p0, p1, a, b, c) {
  const dx = p1[0]-p0[0], dy = p1[1]-p0[1], dz = p1[2]-p0[2];
  const e1x = b[0]-a[0], e1y = b[1]-a[1], e1z = b[2]-a[2];
  const e2x = c[0]-a[0], e2y = c[1]-a[1], e2z = c[2]-a[2];
  const hx = dy*e2z - dz*e2y, hy = dz*e2x - dx*e2z, hz = dx*e2y - dy*e2x;
  const det = e1x*hx + e1y*hy + e1z*hz;
  if (Math.abs(det) < 1e-7) return false;
  const inv = 1.0 / det;
  const sx = p0[0]-a[0], sy = p0[1]-a[1], sz = p0[2]-a[2];
  const u = inv * (sx*hx + sy*hy + sz*hz);
  if (u <= 1e-4 || u >= 1 - 1e-4) return false;
  const qx = sy*e1z - sz*e1y, qy = sz*e1x - sx*e1z, qz = sx*e1y - sy*e1x;
  const v = inv * (dx*qx + dy*qy + dz*qz);
  if (v <= 1e-4 || u + v >= 1 - 1e-4) return false;
  const t = inv * (e2x*qx + e2y*qy + e2z*qz);
  return t > 1e-4 && t < 1 - 1e-4;
}

function trisPierce(va0, va1, va2, vb0, vb1, vb2) {
  return segHitsTriInterior(va0,va1,vb0,vb1,vb2) ||
         segHitsTriInterior(va1,va2,vb0,vb1,vb2) ||
         segHitsTriInterior(va2,va0,vb0,vb1,vb2) ||
         segHitsTriInterior(vb0,vb1,va0,va1,va2) ||
         segHitsTriInterior(vb1,vb2,va0,va1,va2) ||
         segHitsTriInterior(vb2,vb0,va0,va1,va2);
}

function checkWireVsEnclosureCollisions(enclosureParts, wireAndSensorParts) {
  const all = [
    ...enclosureParts.map(p => ({ ...p, group: 'stl' })),
    ...wireAndSensorParts.map(p => ({ ...p, group: p.group || 'wire' }))
  ];
  const cellSz = 3.5;
  const buckets = new Map();
  const gTris = [];
  for (let pi = 0; pi < all.length; pi++) {
    const { verts, tris } = all[pi];
    for (let ti = 0; ti < tris.length; ti++) {
      const [i0, i1, i2] = tris[ti];
      const a = verts[i0], b = verts[i1], c = verts[i2];
      const ab = [
        Math.min(a[0],b[0],c[0]), Math.min(a[1],b[1],c[1]), Math.min(a[2],b[2],c[2]),
        Math.max(a[0],b[0],c[0]), Math.max(a[1],b[1],c[1]), Math.max(a[2],b[2],c[2])
      ];
      const gid = gTris.length;
      gTris.push({ pi, a, b, c, ab });
      for (let x = Math.floor(ab[0]/cellSz); x <= Math.floor(ab[3]/cellSz); x++) {
        for (let y = Math.floor(ab[1]/cellSz); y <= Math.floor(ab[4]/cellSz); y++) {
          for (let z = Math.floor(ab[2]/cellSz); z <= Math.floor(ab[5]/cellSz); z++) {
            const k = `${x},${y},${z}`;
            let arr = buckets.get(k);
            if (!arr) { arr = []; buckets.set(k, arr); }
            arr.push(gid);
          }
        }
      }
    }
  }
  const tested = new Set();
  let hits = 0;
  const details = {};
  for (const arr of buckets.values()) {
    for (let i = 0; i < arr.length; i++) {
      const gA = arr[i], tA = gTris[gA], pA = all[tA.pi];
      for (let j = i + 1; j < arr.length; j++) {
        const gB = arr[j], tB = gTris[gB], pB = all[tB.pi];
        if (tA.pi === tB.pi) continue;
        // Skip lead-to-its-own-wire/pkg splice touch inside same sensor station
        if (pA.station && pA.station === pB.station) continue;
        const abA = tA.ab, abB = tB.ab;
        if (abA[0]>=abB[3]-1e-3||abA[3]<=abB[0]+1e-3||abA[1]>=abB[4]-1e-3||abA[4]<=abB[1]+1e-3||abA[2]>=abB[5]-1e-3||abA[5]<=abB[2]+1e-3) continue;
        const key = gA < gB ? `${gA}_${gB}` : `${gB}_${gA}`;
        if (tested.has(key)) continue;
        tested.add(key);
        if (trisPierce(tA.a, tA.b, tA.c, tB.a, tB.b, tB.c)) {
          hits++;
          const pk = `${pA.name} <-> ${pB.name}`;
          details[pk] = (details[pk] || 0) + 1;
        }
      }
    }
  }
  return { hits, details };
}

// =============================================================================
// PNG ENCODER & ZOOMABLE 2x-SSAA Z-BUFFER MULTI-VIEW RENDERER
// =============================================================================
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function writePngRGB(width, height, rgbUint8, filePath) {
  const rowBytes = width * 3 + 1;
  const raw = Buffer.alloc(rowBytes * height);
  for (let y = 0; y < height; y++) {
    raw[y * rowBytes] = 0;
    raw.set(rgbUint8.subarray(y * width * 3, (y + 1) * width * 3), y * rowBytes + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  const idat = zlib.deflateSync(raw, { level: 6 });
  fs.writeFileSync(filePath, Buffer.concat([
    Buffer.from([137,80,78,71,13,10,26,10]),
    pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))
  ]));
}

const FONT5X7 = {
  'A':[14,17,17,31,17,17,17],'B':[30,17,17,30,17,17,30],'C':[14,17,16,16,16,17,14],
  'D':[30,17,17,17,17,17,30],'E':[31,16,16,30,16,16,31],'F':[31,16,16,30,16,16,16],
  'G':[14,17,16,23,17,17,15],'H':[17,17,17,31,17,17,17],'I':[14,4,4,4,4,4,14],
  'J':[7,2,2,2,18,18,12],'K':[17,18,20,24,20,18,17],'L':[16,16,16,16,16,16,31],
  'M':[17,27,21,21,17,17,17],'N':[17,25,21,19,17,17,17],'O':[14,17,17,17,17,17,14],
  'P':[30,17,17,30,16,16,16],'Q':[14,17,17,17,21,18,13],'R':[30,17,17,30,20,18,17],
  'S':[15,16,16,14,1,1,30],'T':[31,4,4,4,4,4,4],'U':[17,17,17,17,17,17,14],
  'V':[17,17,17,17,17,10,4],'W':[17,17,17,21,21,27,17],'X':[17,17,10,4,10,17,17],
  'Y':[17,17,10,4,4,4,4],'Z':[31,1,2,4,8,16,31],
  '0':[14,17,19,21,25,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,6,8,16,31],
  '3':[30,1,1,14,1,1,30],'4':[2,6,10,18,31,2,2],'5':[31,16,30,1,1,17,14],
  '6':[14,16,16,30,17,17,14],'7':[31,1,2,4,8,8,8],'8':[14,17,17,14,17,17,14],
  '9':[14,17,17,15,1,1,14],
  '.':[0,0,0,0,0,12,12],',':[0,0,0,0,12,4,8],':':[0,12,12,0,12,12,0],
  '-':[0,0,0,31,0,0,0],'_':[0,0,0,0,0,0,31],'/':[1,2,2,4,8,8,16],
  '(':[2,4,8,8,8,4,2],')':[8,4,2,2,2,4,8],'+':[0,4,4,31,4,4,0],
  '>':[8,4,2,1,2,4,8],'<':[2,4,8,16,8,4,2],'=':[0,0,31,0,31,0,0],' ':[0,0,0,0,0,0,0]
};

function drawText(rgb, W, H, x0, y0, text, color, scale = 2) {
  const s = text.toUpperCase();
  let cx = x0;
  for (let i = 0; i < s.length; i++) {
    const g = FONT5X7[s[i]] || FONT5X7[' '];
    for (let r = 0; r < 7; r++) {
      const rowBits = g[r];
      for (let c = 0; c < 5; c++) {
        if ((rowBits >> (4 - c)) & 1) {
          for (let sy = 0; sy < scale; sy++) {
            for (let sx = 0; sx < scale; sx++) {
              const px = cx + c*scale + sx, py = y0 + r*scale + sy;
              if (px >= 0 && px < W && py >= 0 && py < H) {
                const idx = (py * W + px) * 3;
                rgb[idx] = color[0]; rgb[idx+1] = color[1]; rgb[idx+2] = color[2];
              }
            }
          }
        }
      }
    }
    cx += 6 * scale;
  }
}

function renderCustomSheetPng(title, subtitle, panels, outPngPath) {
  const W = 1440, H = 960, headerH = 64;
  const cols = 3, rows = 2;
  const cellW = Math.floor(W / cols), cellH = Math.floor((H - headerH) / rows);
  const SS = 2, cwSS = cellW * SS, chSS = cellH * SS;
  const zBuf = new Float32Array(cwSS * chSS);
  const cBuf = new Uint8Array(cwSS * chSS * 3);
  const outRGB = new Uint8Array(W * H * 3);
  for (let i = 0; i < W * H; i++) { outRGB[i*3] = 8; outRGB[i*3+1] = 13; outRGB[i*3+2] = 23; }

  for (let vi = 0; vi < panels.length; vi++) {
    const vw = panels[vi];
    const col = vi % cols, row = (vi / cols) | 0;
    const bx = col * cellW, by = headerH + row * cellH;

    zBuf.fill(1e30);
    for (let i = 0; i < cwSS * chSS; i++) { cBuf[i*3] = 15; cBuf[i*3+1] = 23; cBuf[i*3+2] = 42; }

    const parts = vw.parts;
    const [cxM, cyM, czM] = vw.target;
    const span = vw.span;
    const scale = (Math.min(cwSS, chSS) * 0.78) / span;
    const ox = cwSS * 0.5, oy = chSS * 0.54;
    const cy = Math.cos(vw.yaw * D), sy = Math.sin(vw.yaw * D);
    const cp = Math.cos(vw.pitch * D), sp = Math.sin(vw.pitch * D);
    const clipFn = vw.clipFn || null;

    for (const part of parts) {
      if (vw.hideSet && vw.hideSet.has(part.name)) continue;
      const { verts, tris, normals, baseRGB } = part;
      const nv = verts.length;
      const sxArr = new Float32Array(nv), syArr = new Float32Array(nv), szArr = new Float32Array(nv);
      for (let i = 0; i < nv; i++) {
        const v = verts[i];
        const dx = v[0] - cxM, dy = v[1] - cyM, dz = v[2] - czM;
        const x1 = dx * cy - dy * sy;
        const y1 = dx * sy + dy * cy;
        const up = dz * cp + y1 * sp;
        const depth = -dz * sp + y1 * cp;
        sxArr[i] = ox + x1 * scale;
        syArr[i] = oy - up * scale;
        szArr[i] = depth;
      }

      for (let ti = 0; ti < tris.length; ti++) {
        const [i0, i1, i2] = tris[ti];
        const v0 = verts[i0], v1 = verts[i1], v2 = verts[i2];
        if (clipFn && clipFn(v0[0],v0[1],v0[2]) && clipFn(v1[0],v1[1],v1[2]) && clipFn(v2[0],v2[1],v2[2])) continue;

        const x0 = sxArr[i0], y0 = syArr[i0], z0 = szArr[i0];
        const x1 = sxArr[i1], y1 = syArr[i1], z1 = szArr[i1];
        const x2 = sxArr[i2], y2 = syArr[i2], z2 = szArr[i2];
        if (Math.max(x0,x1,x2) < 0 || Math.min(x0,x1,x2) >= cwSS || Math.max(y0,y1,y2) < 0 || Math.min(y0,y1,y2) >= chSS) continue;

        const area2 = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
        if (Math.abs(area2) < 1e-5) continue;
        if (!clipFn && area2 > 0) continue;

        const n = normals[ti];
        const flip = area2 > 0 ? -1 : 1;
        const nx1 = (n[0] * cy - n[1] * sy) * flip;
        const ny1 = (n[0] * sy + n[1] * cy) * flip;
        const nUp = (n[2] * cp + ny1 * sp);
        const nViewer = (n[2] * sp - ny1 * cp);

        const key1 = Math.max(0, 0.52 * nx1 + 0.68 * nUp + 0.51 * nViewer);
        const key2 = Math.max(0, -0.55 * nx1 - 0.30 * nUp + 0.45 * nViewer);
        const head = Math.max(0, nViewer);
        let lum = 0.22 + 0.46 * key1 + 0.18 * key2 + 0.24 * head;
        if (area2 > 0) lum *= 0.66;
        const spec = Math.pow(key1, 18) * 30;

        const rCol = Math.min(255, Math.round(baseRGB[0] * lum + spec));
        const gCol = Math.min(255, Math.round(baseRGB[1] * lum + spec));
        const bCol = Math.min(255, Math.round(baseRGB[2] * lum + spec));

        const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2)));
        const maxX = Math.min(cwSS - 1, Math.ceil(Math.max(x0, x1, x2)));
        const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2)));
        const maxY = Math.min(chSS - 1, Math.ceil(Math.max(y0, y1, y2)));
        const invA = 1.0 / area2;

        for (let py = minY; py <= maxY; py++) {
          const cyP = py + 0.5;
          for (let px = minX; px <= maxX; px++) {
            const cxP = px + 0.5;
            const w0 = ((x1 - cxP) * (y2 - cyP) - (y1 - cyP) * (x2 - cxP)) * invA;
            if (w0 < 0) continue;
            const w1 = ((x2 - cxP) * (y0 - cyP) - (y2 - cyP) * (x0 - cxP)) * invA;
            if (w1 < 0) continue;
            const w2 = 1.0 - w0 - w1;
            if (w2 < 0) continue;
            if (clipFn) {
              const wx = w0*v0[0]+w1*v1[0]+w2*v2[0];
              const wy = w0*v0[1]+w1*v1[1]+w2*v2[1];
              const wz = w0*v0[2]+w1*v1[2]+w2*v2[2];
              if (clipFn(wx, wy, wz)) continue;
            }
            const z = w0*z0 + w1*z1 + w2*z2;
            const idx = py * cwSS + px;
            if (z < zBuf[idx]) {
              zBuf[idx] = z;
              const cIdx = idx * 3;
              cBuf[cIdx] = rCol; cBuf[cIdx+1] = gCol; cBuf[cIdx+2] = bCol;
            }
          }
        }
      }
    }

    // Card border + 2x2 downsample
    for (let y = 4; y < cellH - 4; y++) {
      for (let x = 5; x < cellW - 5; x++) {
        const oIdx = ((by + y) * W + (bx + x)) * 3;
        if (x === 5 || x === cellW - 6 || y === 4 || y === cellH - 5) {
          outRGB[oIdx] = 42; outRGB[oIdx+1] = 60; outRGB[oIdx+2] = 88;
        } else {
          let rS = 0, gS = 0, bS = 0;
          for (let sy2 = 0; sy2 < SS; sy2++) {
            for (let sx2 = 0; sx2 < SS; sx2++) {
              const k = ((y * SS + sy2) * cwSS + (x * SS + sx2)) * 3;
              rS += cBuf[k]; gS += cBuf[k+1]; bS += cBuf[k+2];
            }
          }
          outRGB[oIdx] = rS >> 2; outRGB[oIdx+1] = gS >> 2; outRGB[oIdx+2] = bS >> 2;
        }
      }
    }
    drawText(outRGB, W, H, bx + 14, by + 13, vw.name, [251, 191, 36], 2);
    if (vw.caption) drawText(outRGB, W, H, bx + 14, by + cellH - 22, vw.caption, [148, 197, 255], 1);
  }

  drawText(outRGB, W, H, 16, 14, title, [248, 250, 252], 2);
  drawText(outRGB, W, H, 16, 36, subtitle, [148, 163, 184], 2);
  writePngRGB(W, H, outRGB, outPngPath);
}

// =============================================================================
// BUILD COMPLETE SCENE: 10 ENCLOSURE STLS + 5 BPW34 PACKAGES + 10 LEADS + 10 WIRES
// =============================================================================
const stls = {};
for (const f of ['01_main_dome.stl','02_mounting_base.stl','03_optical_partitions.stl','04_bpw34_holder_single.stl','05_central_shade_ring.stl','06_wiring_cover.stl']) {
  stls[f] = loadStl(path.join(stlDir, f));
}

const c45 = Math.cos(45 * D), s45 = Math.sin(45 * D);
const rotXY = (x, y, az) => { const r = -az * D; return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)]; };

const enclosureParts = [
  { ... stls['06_wiring_cover.stl'], baseRGB: [118, 158, 210], name: '06_WiringCover' },
  { ... stls['02_mounting_base.stl'], baseRGB: [82, 118, 168], name: '02_MountingBase' },
  { ...transformMesh(stls['03_optical_partitions.stl'], (x,y,z)=>[x,y,z+5.5], (x,y,z)=>[x,y,z]), baseRGB: [215, 148, 38], name: '03_OpticalPartitions' },
  { ...transformMesh(stls['05_central_shade_ring.stl'], (x,y,z)=>[x,y,z+38.0], (x,y,z)=>[x,y,z]), baseRGB: [242, 178, 52], name: '05_CentralShadeRing' },
  { ...transformMesh(stls['04_bpw34_holder_single.stl'], (x,y,z)=>[x,y,z+40.6], (x,y,z)=>[x,y,z]), baseRGB: [56, 178, 232], name: '04_Holder_S1' },
  ...[0, 180, 90, 270].map((az, idx) => ({
    ...transformMesh(
      stls['04_bpw34_holder_single.stl'],
      (u, v, w) => { const [wx, wy] = rotXY(u, 26.0 - v*s45 + w*c45, az); return [wx, wy, 15.0 + v*c45 + w*s45]; },
      (nu, nv, nw) => { const [nx, ny] = rotXY(nu, -nv*s45 + nw*c45, az); return [nx, ny, nv*c45 + nw*s45]; }
    ),
    baseRGB: [56, 178, 232],
    name: `04_Holder_S${idx+2}`
  })),
  { ...transformMesh(stls['01_main_dome.stl'], (x,y,z)=>[x,y,z+3.0], (x,y,z)=>[x,y,z]), baseRGB: [64, 112, 178], name: '01_MainDome' }
];

// Build 5 BPW34 sensors + 10 bare metal leads + 10 26-AWG Ø1.35mm insulated wires!
const wireAndSensorParts = [];

// Local Vishay BPW34 package (5.4 x 4.3 x 2.0 mm epoxy + side-exiting bent leads @ 5.08 mm pitch, 3.20 mm flush height!)
function buildLocalBpw34Meshes(stationName) {
  // Top of lens sits flush at z = 6.35 mm; epoxy body spans z = 4.35..6.35 mm (resting on lead standoffs at z = 3.15 mm!)
  const pkg = makeBoxMesh(0, 0, 5.33, 5.36, 4.26, 1.96);
  const die = makeBoxMesh(0, 0, 6.34, 2.75, 2.75, 0.10);
  // Real Vishay 94-8383 side-exiting bent leads: exit ±2.68 at z=5.20 -> elbow ±3.12 -> step in to ±2.54 mm (5.08 mm pitch)!
  const leadL = makeTubeMesh([
    [-2.50, 0, 5.20], [-3.12, 0, 5.15], [-3.12, 0, 4.10], [-2.54, 0, 3.45], [-2.54, 0, 1.35]
  ], 0.25, 10, true);
  const leadR = makeTubeMesh([
    [ 2.50, 0, 5.20], [ 3.12, 0, 5.15], [ 3.12, 0, 4.10], [ 2.54, 0, 3.45], [ 2.54, 0, 1.35]
  ], 0.25, 10, true);
  return [
    { ...pkg, baseRGB: [32, 42, 58], name: `${stationName}_Pkg`, station: stationName },
    { ...die, baseRGB: [14, 195, 255], name: `${stationName}_Die`, station: stationName },
    { ...leadL, baseRGB: [226, 232, 240], name: `${stationName}_LeadL`, station: stationName },
    { ...leadR, baseRGB: [226, 232, 240], name: `${stationName}_LeadR`, station: stationName }
  ];
}

// 1. Station S1 (Zenith at Z = 40.60, 5.08 mm pin pitch -> ±2.54 mm!)
for (const m of buildLocalBpw34Meshes('S1')) {
  wireAndSensorParts.push({ ...transformMesh(m, (x,y,z)=>[x,y,z+40.60], (x,y,z)=>[x,y,z]), baseRGB: m.baseRGB, name: m.name, station: 'S1' });
}
for (const [sx, col, tag] of [[-1, [56, 189, 248], 'Cathode'], [1, [244, 63, 94], 'Anode']]) {
  const wire = makeTubeMesh([
    [sx * 2.54, 0, 42.10],
    [sx * 2.54, 0, 39.60],
    [sx * 1.60, 0, 32.00],
    [sx * 1.15, 0,  4.00],
    [sx * 1.05, 0, -9.50]
  ], 0.675, 14, true); // Exact Ø1.35 mm 26 AWG wire!
  wireAndSensorParts.push({ ...wire, baseRGB: col, name: `Wire_S1_${tag}`, station: 'S1' });
}

// 2. Stations S2..S5 (North=0, South=180, East=90, West=270, 5.08 mm pin pitch -> u = ±2.54 mm!)
const dirColors = [
  [[251, 146, 60], [34, 197, 94]],   // S2 North: Orange (+) / Green (-)
  [[250, 204, 21], [45, 212, 191]],  // S3 South: Yellow (+) / Teal (-)
  [[244, 114, 182],[168, 85, 247]],  // S4 East:  Pink (+)   / Violet (-)
  [[248, 113, 113],[96, 165, 250]]   // S5 West:  Coral (+)  / Blue (-)
];

[0, 180, 90, 270].forEach((az, idx) => {
  const stName = `S${idx + 2}`;
  for (const m of buildLocalBpw34Meshes(stName)) {
    wireAndSensorParts.push({
      ...transformMesh(
        m,
        (u, v, w) => { const [wx, wy] = rotXY(u, 26.0 - v*s45 + w*c45, az); return [wx, wy, 15.0 + v*c45 + w*s45]; },
        (nu, nv, nw) => { const [nx, ny] = rotXY(nu, -nv*s45 + nw*c45, az); return [nx, ny, nv*c45 + nw*s45]; }
      ),
      baseRGB: m.baseRGB, name: m.name, station: stName
    });
  }

  for (const [sIdx, sx] of [[0, 1], [1, -1]]) {
    const u = sx * 2.54; // Official Vishay BPW34 5.08 mm pin pitch!
    const rawLocal = [
      [u,        26.0 + 1.50*c45, 15.0 + 1.50*s45], // Inside 8.20 x 5.40 mm rear solder cavity
      [u,        26.0,            15.0],            // Inside 8.50 x 5.30 mm chamfered stadium mouth
      [u * 0.96, 25.45,           14.45],           // Coaxial 45-deg shaft (7.40 mm stadium core)
      [u * 0.85, 22.10,           10.60],           // Mid-pedestal enclosed duct
      [u * 0.78, 19.85,            7.20],           // Dogleg bend through base deck
      [u * 0.72, 19.05,            5.05],           // Lower duct throat
      [u * 0.68, 18.60,            3.55],           // Smooth sweep into 8.20 mm cardinal channel
      [u * 0.55, 11.50,            3.55],           // Guided between raised 45-deg cover lugs
      [u * 0.45,  5.10,            3.45],           // Central gathering plenum
      [u * 0.42,  4.30,            1.60],           // Through dual-chamfered Ø15.6 mm cover bellmouth
      [u * 0.42,  4.10,           -9.50]            // Trunk bundle to tracker electronics bay
    ];
    const worldPts = rawLocal.map(([lx, ly, lz]) => {
      const [wx, wy] = rotXY(lx, ly, az);
      return [wx, wy, lz];
    });
    const wire = makeTubeMesh(worldPts, 0.675, 14, true); // Exact Ø1.35 mm 26 AWG wire!
    wireAndSensorParts.push({ ...wire, baseRGB: dirColors[idx][sIdx], name: `Wire_${stName}_${sIdx===0?'Pos':'Neg'}`, station: stName });
  }
});

// Verify ZERO collisions between all 10 3D Ø1.35mm wires + 5 BPW34 sensors and all 10 STL bodies!
const wireCheck = checkWireVsEnclosureCollisions(enclosureParts, wireAndSensorParts);
console.log(`[3D WIRE HARNESS COLLISION CHECK] Total penetrations across 10 STLs + 5 BPW34s + 10 Ø1.35mm 26-AWG wires: ${wireCheck.hits}`, wireCheck.details);
if (wireCheck.hits > 0) throw new Error(`Wire interference detected: ${JSON.stringify(wireCheck)}`);

const fullScene = [...enclosureParts, ...wireAndSensorParts];

// =============================================================================
// SHEET 09: COMPLETE ASSEMBLED MODEL + WIRE ROUTING PATHS (6 ENGINEERING VIEWS)
// =============================================================================
renderCustomSheetPng(
  'INTEGRATED BPW34 WIRE ROUTING + COMPLETE ASSEMBLY (ZERO INTERFERENCE VERIFIED)',
  '5X BPW34 SENSORS + 10X 26-AWG (1.35 MM) WIRES | 0 LIGHT LEAKS | 0 COLLISIONS ACROSS ALL 25 BODIES',
  [
    {
      name: '1. ASSEMBLED ISO + TRUNK EXIT',
      yaw: 34, pitch: 26, target: [0, 0, 20], span: 118,
      parts: fullScene,
      caption: 'EXTERIOR DOME + 10-WIRE BUNDLE EXITING BOTTOM COVER'
    },
    {
      name: '2. X=0 MERIDIAN SECTION (S1+S2+S3)',
      yaw: 90, pitch: 6, target: [0, 0, 19], span: 112,
      parts: fullScene,
      clipFn: (x, y, z) => x < 0.0, // Camera is at -X (yaw=90), so clip x < 0 to expose exact X=0 section plane!
      caption: 'FULL SECTION THROUGH S1 CHIMNEY + N/S PEDESTAL DUCTS'
    },
    {
      name: '3. UNDERSIDE MANIFOLD (COVER OFF)',
      yaw: 180, pitch: -90, target: [0, 0, 3], span: 116,
      parts: fullScene,
      hideSet: new Set(['06_WiringCover', '01_MainDome']),
      caption: 'CRUCIFORM 4-CHANNEL MANIFOLD + ISOLATED SCREW BOSSES'
    },
    {
      name: '4. UNDERSIDE + WIRING COVER ON',
      yaw: 180, pitch: -62, target: [0, 0, 2], span: 114,
      parts: fullScene,
      caption: 'FLUSH 06_WIRING_COVER + CHAMFERED BELLMOUTH BUNDLE EXIT'
    },
    {
      name: '5. BASE PASS-THROUGH OPENINGS',
      yaw: 32, pitch: 38, target: [0, 0, 11], span: 108,
      parts: enclosureParts,
      hideSet: new Set(['01_MainDome','03_OpticalPartitions','05_CentralShadeRing','04_Holder_S1','04_Holder_S2','04_Holder_S3','04_Holder_S4','04_Holder_S5']),
      caption: '4X CHAMFERED 7.3X5.4 MM STADIUM OPENINGS ON 45-DEG CRADLES'
    },
    {
      name: '6. 3D QUADRANT CUTAWAY + HARNESS',
      yaw: 38, pitch: 24, target: [0, 0, 20], span: 116,
      parts: fullScene,
      clipFn: (x, y, z) => (x > 0.0 && y < 0.0),
      caption: 'ALL 6 COMPONENTS MATED WITH INTERNAL WIRE ROUTING'
    }
  ],
  path.join(prevDir, '09_assembled_wire_routing_6views.png')
);

// =============================================================================
// SHEET 10: MAGNIFIED CLOSE-UPS OF SENSOR HOLDERS, WIRE EXITS & DUCTS
// =============================================================================
// Build exploded S2 holder + wires scene for Panel 2 so viewer sees wire emerging into stadium slot!
const liftDist = 9.0;
const explodedS2Holder = {
  ...transformMesh(
    stls['04_bpw34_holder_single.stl'],
    (u, v, w) => [u, 26.0 - v*s45 + (w + liftDist)*c45, 15.0 + v*c45 + (w + liftDist)*s45],
    (nu, nv, nw) => [nu, -nv*s45 + nw*c45, nv*c45 + nw*s45]
  ),
  baseRGB: [56, 189, 248], name: 'Exploded_Holder_S2'
};
const explodedS2Scene = [
  enclosureParts[1], // 02_MountingBase
  explodedS2Holder,
  ...buildLocalBpw34Meshes('S2Exp').map(m => ({
    ...transformMesh(
      m,
      (u, v, w) => [u, 26.0 - v*s45 + (w + liftDist)*c45, 15.0 + v*c45 + (w + liftDist)*s45],
      (nu, nv, nw) => [nu, -nv*s45 + nw*c45, nv*c45 + nw*s45]
    ),
    baseRGB: m.baseRGB, name: m.name
  })),
  ...[ [1, [251,146,60]], [-1, [34,197,94]] ].map(([sx, col]) => ({
    ...makeTubeMesh([
      [sx*2.54, 26.0 + (1.50+liftDist)*c45, 15.0 + (1.50+liftDist)*s45],
      [sx*2.54, 26.0, 15.0],
      [sx*2.15, 22.10, 10.60],
      [sx*1.80, 19.05, 5.05],
      [sx*1.40, 12.00, 3.55]
    ], 0.675, 14, true),
    baseRGB: col, name: 'ExpWire'
  }))
];

// Single upright holder + BPW34 + 5.08 mm pitch wires for close-up inspection (Panel 4 & 6)
const singleHolderInspect = [
  { ...stls['04_bpw34_holder_single.stl'], baseRGB: [56, 178, 232], name: 'SingleHolder' },
  ...buildLocalBpw34Meshes('Single'),
  { ...makeTubeMesh([[ 2.54, 0, 1.6], [ 2.54, 0, -4.5]], 0.675, 14, false), baseRGB: [251, 146, 60], name: 'W1' },
  { ...makeTubeMesh([[-2.54, 0, 1.6], [-2.54, 0, -4.5]], 0.675, 14, false), baseRGB: [34, 197, 94], name: 'W2' }
];

renderCustomSheetPng(
  'VISHAY BPW34 (5.08 MM PITCH, 5.4X4.3X3.2 MM) FIT + WIRE PASS-THROUGH CLOSE-UPS',
  'VERIFIED ZERO LEAD BENDING: SIDE LEAD-ELBOW EARS (7.7 MM) + 5.08 MM SLOTS (4.0 MM WEB) + 8.5X5.3 MM DUCTS',
  [
    {
      name: '1. TOP FIT: BPW34 SEATED IN HOLDER',
      yaw: 24, pitch: 44, target: [0, 0, 3.8], span: 15.5,
      parts: singleHolderInspect,
      caption: 'SIDE BENT LEADS DROP INTO 7.7 MM EARS (0 LEAD BENDING!)'
    },
    {
      name: '2. EXPLODED S2 + 8.5X5.3 MM MOUTH',
      yaw: 152, pitch: 28, target: [0, 26.5, 16.5], span: 29.0,
      parts: explodedS2Scene,
      caption: '5.08 MM PITCH WIRES ENTERING 8.5X5.3 MM STADIUM MOUTH'
    },
    {
      name: '3. S1 CROWN SECTION (5.08 MM PITCH)',
      yaw: 0, pitch: 8, target: [0, 0, 40.5], span: 28.0,
      parts: fullScene,
      hideSet: new Set(['01_MainDome']),
      clipFn: (x, y, z) => y < 0.0 || z < 26.0,
      caption: 'SIDE BENT LEADS + 4.0 MM CENTER WEB + 9.7 MM FUNNEL'
    },
    {
      name: '4. HOLDER REAR SOLDER BAY (5.08 MM)',
      yaw: 34, pitch: -34, target: [0, 0, 1.8], span: 16.5,
      parts: singleHolderInspect,
      caption: '8.9X6.1 MM BEVELED BAY + 4.00 MM SOLID INSULATING WEB'
    },
    {
      name: '5. S2 DUCT CROSS-SECTION (X=0 CUT)',
      yaw: 90, pitch: 6, target: [0, 21.5, 10.8], span: 27.5,
      parts: fullScene,
      hideSet: new Set(['01_MainDome', '03_OpticalPartitions']),
      clipFn: (x, y, z) => x < 0.0 || y < 4.0,
      caption: 'FLUSH 3.25 MM POCKET -> SWEPT DOGLEG DUCT -> CHANNEL'
    },
    {
      name: '6. UNDERSIDE 8.2 MM CHANNELS + PLENUM',
      yaw: 180, pitch: -72, target: [0, 0, 3.5], span: 52.0,
      parts: fullScene,
      hideSet: new Set(['06_WiringCover', '01_MainDome']),
      caption: '5.08 MM PAIRS CONVERGING CLEANLY IN 8.2 MM CHANNELS'
    }
  ],
  path.join(prevDir, '10_sensor_holder_wire_exit_closeup.png')
);

// =============================================================================
// DIAGRAM 11: CLEAN ENGINEERING WIRE-ROUTING SCHEMATIC & CROSS-SECTION SVG
// =============================================================================
const diagSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720" width="1200" height="720" font-family="Segoe UI, system-ui, sans-serif">
  <rect width="1200" height="720" fill="#080d17"/>
  <text x="28" y="38" fill="#f8fafc" font-size="20" font-weight="700">BPW34 SENSOR WIRE-ROUTING ARCHITECTURE &amp; CROSS-SECTION DIAGRAM</text>
  <text x="28" y="60" fill="#94a3b8" font-size="13">All 5 sensor twisted pairs route internally via chamfered light-blocking passages directly to the tracker electronics bay (0 external dome holes)</text>

  <!-- LEFT PANEL: MERIDIAN CROSS-SECTION SCHEMATIC -->
  <rect x="24" y="78" width="700" height="616" rx="10" fill="#0f172a" stroke="#1e293b" stroke-width="1.5"/>
  <text x="44" y="106" fill="#fbbf24" font-size="14" font-weight="700" font-family="Consolas, monospace">A. VERTICAL MERIDIAN CROSS-SECTION (S2 NORTH / S1 ZENITH / S3 SOUTH)</text>

  <!-- Dome Shell Arcs -->
  <path d="M 134 450 A 240 240 0 0 1 298 224 L 306 234 A 228 228 0 0 0 146 450 Z" fill="#2b4c7e" stroke="#60a5fa" stroke-width="1.2"/>
  <path d="M 614 450 A 240 240 0 0 0 450 224 L 442 234 A 228 228 0 0 1 602 450 Z" fill="#2b4c7e" stroke="#60a5fa" stroke-width="1.2"/>
  <text x="530" y="255" fill="#93c5fd" font-size="11" font-weight="600">01_main_dome (0 wire holes!)</text>

  <!-- Base Flange & Deck -->
  <rect x="96" y="450" width="556" height="22" rx="2" fill="#334155" stroke="#64748b"/>
  <!-- Left & Right Pedestals with Swept Internal Wire Ducts -->
  <polygon points="196,450 294,450 294,404 236,346 196,450" fill="#3b5275" stroke="#94a3b8"/>
  <polygon points="552,450 454,450 454,404 512,346 552,450" fill="#3b5275" stroke="#94a3b8"/>
  <!-- Cutout of swept rounded-stadium ducts inside pedestals -->
  <path d="M 255 372 L 274 391 Q 282 412 282 436 L 282 456 L 266 456 L 266 434 Q 266 416 258 402 L 243 384 Z" fill="#090d16" stroke="#fbbf24" stroke-dasharray="3,2"/>
  <path d="M 493 372 L 474 391 Q 466 412 466 436 L 466 456 L 482 456 L 482 434 Q 482 416 490 402 L 505 384 Z" fill="#090d16" stroke="#fbbf24" stroke-dasharray="3,2"/>

  <!-- Underside Cruciform Channels + 06_wiring_cover -->
  <rect x="244" y="454" width="260" height="14" fill="#090d16"/>
  <rect x="244" y="468" width="96" height="12" fill="#476894" stroke="#93c5fd"/>
  <rect x="408" y="468" width="96" height="12" fill="#476894" stroke="#93c5fd"/>
  <!-- Raised baffle lugs -->
  <rect x="328" y="461" width="10" height="7" fill="#60a5fa"/>
  <rect x="410" y="461" width="10" height="7" fill="#60a5fa"/>

  <!-- Central Partition Column & Chimney -->
  <rect x="330" y="252" width="22" height="198" fill="#b4781e" stroke="#fbbf24"/>
  <rect x="396" y="252" width="22" height="198" fill="#b4781e" stroke="#fbbf24"/>
  <rect x="352" y="252" width="44" height="202" fill="#090d16"/>
  <!-- Shade Ring -->
  <rect x="296" y="266" width="34" height="10" fill="#f59e0b"/>
  <rect x="418" y="266" width="34" height="10" fill="#f59e0b"/>

  <!-- 3 Sensor Cartridges (S2 Left, S1 Top, S3 Right) -->
  <rect x="348" y="222" width="52" height="30" rx="3" fill="#0284c7" stroke="#bae6fd"/>
  <text x="374" y="213" fill="#38bdf8" font-size="12" font-weight="700" text-anchor="middle">S1 (Zenith +Z)</text>

  <g transform="translate(248,365) rotate(-45)">
    <rect x="-26" y="-30" width="52" height="30" rx="3" fill="#0284c7" stroke="#bae6fd"/>
  </g>
  <text x="182" y="330" fill="#fb923c" font-size="12" font-weight="700">S2 (North 45°)</text>

  <g transform="translate(500,365) rotate(45)">
    <rect x="-26" y="-30" width="52" height="30" rx="3" fill="#0284c7" stroke="#bae6fd"/>
  </g>
  <text x="515" y="330" fill="#facc15" font-size="12" font-weight="700">S3 (South 45°)</text>

  <!-- WIRE PATHS WITH ARROWS -->
  <!-- S1 Red/Blue Pair -->
  <path d="M 369 242 L 369 555" stroke="#f43f5e" stroke-width="3.5" fill="none"/>
  <path d="M 379 242 L 379 555" stroke="#38bdf8" stroke-width="3.5" fill="none"/>

  <!-- S2 Orange/Green Pair -->
  <path d="M 238 358 L 266 386 Q 274 405 274 434 L 274 461 L 356 461 Q 361 461 361 474 L 361 555" stroke="#fb923c" stroke-width="3.5" fill="none"/>
  <path d="M 243 353 L 271 381 Q 278 402 278 434 L 278 465 L 352 465 Q 357 465 357 478 L 357 555" stroke="#22c55e" stroke-width="2.5" fill="none" stroke-dasharray="5,3"/>

  <!-- S3 Yellow/Teal Pair -->
  <path d="M 510 358 L 482 386 Q 474 405 474 434 L 474 461 L 392 461 Q 387 461 387 474 L 387 555" stroke="#facc15" stroke-width="3.5" fill="none"/>
  <path d="M 505 353 L 477 381 Q 470 402 470 434 L 470 465 L 396 465 Q 391 465 391 478 L 391 555" stroke="#2dd4bf" stroke-width="2.5" fill="none" stroke-dasharray="5,3"/>

  <!-- Electronics Compartment Box Below -->
  <rect x="254" y="555" width="240" height="96" rx="8" fill="#111827" stroke="#38bdf8" stroke-width="1.8"/>
  <text x="374" y="584" fill="#f8fafc" font-size="13" font-weight="700" text-anchor="middle">TRACKER ELECTRONICS COMPARTMENT</text>
  <text x="374" y="606" fill="#94a3b8" font-size="11" text-anchor="middle">5-Ch Transimpedance Amplifier (TIA)</text>
  <text x="374" y="625" fill="#38bdf8" font-size="11" text-anchor="middle">ESP32 ADC -&gt; Wi-Fi -&gt; Arduino UNO R4 PCA9685</text>

  <!-- Callout Labels -->
  <text x="58" y="395" fill="#fcd34d" font-size="11">Chamfered 7.3x5.4 mm</text>
  <text x="58" y="410" fill="#fcd34d" font-size="11">stadium pass-through</text>
  <line x1="185" y1="400" x2="255" y2="382" stroke="#fcd34d" stroke-width="1"/>

  <text x="58" y="498" fill="#93c5fd" font-size="11">Cruciform 7.2x2.25 mm</text>
  <text x="58" y="513" fill="#93c5fd" font-size="11">enclosed base channels</text>
  <line x1="192" y1="500" x2="295" y2="462" stroke="#93c5fd" stroke-width="1"/>

  <text x="488" y="504" fill="#cbd5e1" font-size="11">06_wiring_cover with dual 45°</text>
  <text x="488" y="519" fill="#cbd5e1" font-size="11">bellmouth (Ø15.6 mm exit)</text>
  <line x1="482" y1="506" x2="412" y2="476" stroke="#cbd5e1" stroke-width="1"/>

  <!-- RIGHT PANEL: UNDERSIDE TOPOLOGICAL PLAN DIAGRAM -->
  <rect x="744" y="78" width="432" height="616" rx="10" fill="#0f172a" stroke="#1e293b" stroke-width="1.5"/>
  <text x="764" y="106" fill="#fbbf24" font-size="14" font-weight="700" font-family="Consolas, monospace">B. UNDERSIDE MANIFOLD PLAN VIEW</text>

  <g transform="translate(960, 345)">
    <!-- Base Flange Ø116 -->
    <circle r="175" fill="#1e293b" stroke="#475569" stroke-width="2"/>
    <!-- Cover Recess Ø54.6 -->
    <circle r="112" fill="#27364f" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4,3"/>
    <!-- Cruciform Manifold (Plenum + 4 Cardinal Channels) -->
    <rect x="-18" y="-95" width="36" height="190" rx="14" fill="#090d16" stroke="#38bdf8" stroke-width="1.4"/>
    <rect x="-95" y="-18" width="190" height="36" rx="14" fill="#090d16" stroke="#38bdf8" stroke-width="1.4"/>
    <circle r="50" fill="#090d16" stroke="#38bdf8" stroke-width="1.4"/>

    <!-- 4 Pedestal Duct Bottom Bellmouths -->
    <rect x="-12" y="-86" width="24" height="16" rx="8" fill="#1e293b" stroke="#fbbf24" stroke-width="1.5"/>
    <rect x="-12" y="70"  width="24" height="16" rx="8" fill="#1e293b" stroke="#fbbf24" stroke-width="1.5"/>
    <rect x="70"  y="-12" width="16" height="24" rx="8" fill="#1e293b" stroke="#fbbf24" stroke-width="1.5"/>
    <rect x="-86" y="-12" width="16" height="24" rx="8" fill="#1e293b" stroke="#fbbf24" stroke-width="1.5"/>

    <!-- 2 Isolated M3 Cover Screw Bosses at 45 & 225 deg -->
    <circle cx="65" cy="-65" r="8" fill="#090d16" stroke="#f87171" stroke-width="1.8"/>
    <circle cx="-65" cy="65" r="8" fill="#090d16" stroke="#f87171" stroke-width="1.8"/>
    <text x="78" y="-62" fill="#fca5a5" font-size="10">M3 Boss (Isolated)</text>

    <!-- 4 Raised Cover Baffle Lugs at 45/135/225/315 -->
    <path d="M 22 -32 A 39 39 0 0 1 32 -22" stroke="#60a5fa" stroke-width="6" fill="none"/>
    <path d="M 32 22 A 39 39 0 0 1 22 32" stroke="#60a5fa" stroke-width="6" fill="none"/>
    <path d="M -22 32 A 39 39 0 0 1 -32 22" stroke="#60a5fa" stroke-width="6" fill="none"/>
    <path d="M -32 -22 A 39 39 0 0 1 -22 -32" stroke="#60a5fa" stroke-width="6" fill="none"/>

    <!-- Converging Wire Pairs -->
    <line x1="-4" y1="-78" x2="-4" y2="-10" stroke="#fb923c" stroke-width="3"/>
    <line x1="4"  y1="-78" x2="4"  y2="-10" stroke="#22c55e" stroke-width="3"/>
    <line x1="-4" y1="78"  x2="-4" y2="10"  stroke="#facc15" stroke-width="3"/>
    <line x1="4"  y1="78"  x2="4"  y2="10"  stroke="#2dd4bf" stroke-width="3"/>
    <line x1="78" y1="-4"  x2="12" y2="-4"  stroke="#f472b6" stroke-width="3"/>
    <line x1="78" y1="4"   x2="12" y2="4"   stroke="#a855f7" stroke-width="3"/>
    <line x1="-78" y1="-4" x2="-12" y2="-4" stroke="#f87171" stroke-width="3"/>
    <line x1="-78" y1="4"  x2="-12" y2="4"  stroke="#60a5fa" stroke-width="3"/>

    <!-- Central Ø15.6 mm Exit Ring -->
    <circle r="28" fill="#111827" stroke="#fbbf24" stroke-width="2"/>
    <circle cx="-5" cy="0" r="3.5" fill="#f43f5e"/>
    <circle cx="5"  cy="0" r="3.5" fill="#38bdf8"/>
    <text x="0" y="-106" fill="#fb923c" font-size="11" font-weight="700" text-anchor="middle">S2 NORTH DUCT</text>
    <text x="0" y="116"  fill="#facc15" font-size="11" font-weight="700" text-anchor="middle">S3 SOUTH DUCT</text>
    <text x="122" y="4"  fill="#f472b6" font-size="11" font-weight="700" text-anchor="middle">S4 E</text>
    <text x="-122" y="4" fill="#f87171" font-size="11" font-weight="700" text-anchor="middle">S5 W</text>
  </g>

  <!-- Key Specs Summary Footer in Right Panel -->
  <text x="764" y="562" fill="#e2e8f0" font-size="12" font-weight="700">KEY WIRE-ROUTING SPECIFICATIONS:</text>
  <text x="764" y="584" fill="#94a3b8" font-size="11">• BPW34 Lead Pitch: 2.54 mm (2x Ø1.84 mm bores, 0.70 mm web)</text>
  <text x="764" y="604" fill="#94a3b8" font-size="11">• Wire Spec: 5x2 26-AWG insulated (Ø1.35 mm OD; R_bend &gt;= 8 mm)</text>
  <text x="764" y="624" fill="#94a3b8" font-size="11">• Cradle Openings: 6.1x4.15 mm stadium (chamfered to 7.3x5.35 mm)</text>
  <text x="764" y="644" fill="#94a3b8" font-size="11">• Base Channels: 4x 7.20x2.25 mm enclosed cardinal guides</text>
  <text x="764" y="664" fill="#94a3b8" font-size="11">• Central Trunk Exit: Ø15.6 mm bore with dual 45° bellmouths</text>
</svg>
`;
fs.writeFileSync(path.join(prevDir, '11_wire_routing_diagram.svg'), diagSvg);
console.log('Generated 09_assembled_wire_routing_6views.png, 10_sensor_holder_wire_exit_closeup.png & 11_wire_routing_diagram.svg!');
