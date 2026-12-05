# Mesh Diagnostic & Independent STL Validation Report

**Project:** Precision Ø100 mm 5-Channel BPW34 Solar Sensor Dome  
**Validation Method:** Direct binary `.stl` re-import from `/repaired_models/stl/` (float32 IEEE-754 parsing, undirected/directed half-edge manifold audit, Divergence-Theorem signed volume, algebraic Euler characteristic $\chi = V - E + F$, BFS connected-component counting, spatial-hash Möller–Trumbore non-adjacent triangle self-intersection testing, and 10-body world-space assembly interference checking).

---

## 1. Root-Cause Forensic Diagnosis of Original Defects

Inspection of `Precision_Dome_100mm/precision_dome_5ch.scad`, `Precision_Dome_100mm/build_and_validate.js`, `Precision_Dome_100mm/meshy_assembled_dome.obj`, and all seven original `.stl` files revealed **five distinct root causes**:

1. **Coarse Voxel Marching-Cubes Discretization Instead of Exact B-Rep Export (`build_and_validate.js`):**
   - Because OpenSCAD CLI was not used to export the STLs, `build_and_validate.js` sampled signed-distance fields on a Cartesian grid (`res = 0.22 mm` to `0.55 mm`).
   - Curved spheres and cylinders exhibited `0.50–0.55 mm` contour-ring staircasing ("graininess"), while sharp `60°` dovetails, hex nut pockets, and rectangular BPW34 pockets suffered `45°` diagonal chamfering and jagged edges, inflating total polygon count to **839,472 triangles (~40.0 MB)**.
2. **Discontinuous Spatial Branches & Defective Marching-Cubes Lookup Tables (`109,725` Open Boundary Edges):**
   - Spatial `if (...)` branches inside `sdfMainDome`, `sdfMountingBase`, `sdfOpticalPartitions`, `sdfBpw34Holder`, and `sdfCentralShadeRing` introduced discontinuous step jumps across adjacent grid cells, tearing open **`3,924` to `28,588` boundary edges (holes)** in every single STL.
3. **Inverted Face Winding / Inside-Out Surface Normals (`volMm3 < 0` on All 7 Models):**
   - Inside-solid voxel corner bits (`val < 0`) were paired with a `TRI_TABLE` oriented toward decreasing scalar gradients, inverting triangle vertex winding across all seven original STL files (negative enclosed volumes `-495.1 mm³` to `-47,259.1 mm³`, plus `27` to `9,020` inconsistent edge windings per file).
4. **Underlying Parametric CAD Defects in `precision_dome_5ch.scad`:**
   - **Asymmetric Shade-Ring Slots:** `mod_central_shade_ring()` used `cube([slot_w, ...], center = false)` starting at `X = 0`, offsetting all four radial slots to `[0 .. +3.00 mm]` instead of `[-1.50 .. +1.50 mm]` and preventing assembly over centered `[-1.20 .. +1.20 mm]` optical baffles.
   - **Sub-Nozzle Lead Divider Wall:** `bpw34_holder_cartridge()` specified `lead_slot_dia = 2.20 mm` on a `2.54 mm` lead pitch, leaving a `0.34 mm` center divider thinner than a standard `0.40 mm` FDM nozzle.
   - **North Keyway Wall Breach:** `mod_alignment_features("dome_keyway_cut")` cut `2.30 mm` radially into a `2.00 mm` dome shell wall.
   - **Internal Screw/Slot & Blade/Spigot Collisions:** `mod_screw_holes("wiring_cover")` drilled `45°/225°` screw bores straight through the `45°/225°` partition keyway slot floor (`138` self-intersecting triangles if meshed directly), while the lower `1.0 mm` outer tip of `03_optical_partitions` (`R = 45.80..47.33 mm`) overlapped the base spigot rim (`Z = 6.50 mm`) and the `2.6 mm` neck groove blocked vertical drop-in of `05_central_shade_ring`.
   - **Coplanar Boolean Faces & Low `$fn`:** Spigot and flange shared an exact coplanar union plane at `Z = 3.00 mm`, and `$fn = 128` on Ø116 mm geometry produced `2.85 mm` flat chords.
5. **Destructive Stride Decimation in `meshy_assembled_dome.obj`:**
   - The OBJ exporter iterated `for (let i = 0; i < nTris; i += step)` (`step = 7`), deleting 6/7ths of all triangles and turning every part into disconnected triangle soup.

---

## 2. Before-vs-After Topological & Volumetric Comparison

| Model | Original Tris | Repaired Tris | Size Reduction | Orig Open Edges | Repaired Open Edges | Orig Non-Manifold | Repaired Non-Manifold | Orig Signed Vol (mm³) | Repaired Vol (mm³) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `01_main_dome.stl` | 199,048 | **41,852** | -79.0% | 28,362 | **0** | 1 | **0** | -20,500.6 | **+16,311.05** |
| `02_mounting_base.stl` | 179,091 | **6,916** | -96.1% | 12,339 | **0** | 0 | **0** | -47,259.1 | **+52,577.56** |
| `03_optical_partitions.stl` | 143,979 | **7,088** | -95.1% | 28,588 | **0** | 0 | **0** | -19,602.3 | **+20,777.74** |
| `04_bpw34_holder_single.stl` | 26,157 | **476** | -98.2% | 6,319 | **0** | 0 | **0** | -495.1 | **+537.94** |
| `04b_bpw34_holders_5x_plate.stl` | 94,452 | **2,380** | -97.5% | 22,583 | **0** | 0 | **0** | -2,464.9 | **+2,689.68** |
| `05_central_shade_ring.stl` | 88,809 | **2,304** | -97.4% | 7,610 | **0** | 0 | **0** | -2,696.3 | **+2,853.54** |
| `06_wiring_cover.stl` | 107,936 | **1,768** | -98.4% | 3,924 | **0** | 0 | **0** | -4,610.0 | **+4,945.33** |
| **TOTAL (All 7 STLs)** | **839,472** | **62,784** | **-92.5%** | **109,725** | **0** | **1** | **0** | *(all inverted)* | *(all positive)* |

---

## 3. Complete 10-Point Independent STL Validation Matrix (Repaired STLs on Disk)

Every metric below was measured by re-importing the binary `.stl` files from `/repaired_models/stl/`:

| Repaired STL File | Vertices ($V$) | Edges ($E$) | Faces ($F$) | Euler $\chi = V-E+F$ | Topological Genus ($g$) | Open Edges | Non-Manifold Edges | Bad Winding / Inverted Normals | Degenerate Faces | Self-Intersections | Connected Components | Min Wall (mm) | Watertight & 2-Manifold |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|:---:|
| `01_main_dome.stl` | 20,910 | 62,778 | 41,852 | **-16** | 9 *(1 zenith + 4 windows + 4 M3)* | **0** | **0** | **0 / 0** | **0** | **0** | **1** | 1.15 *(key)* / 2.00 | **PASS** |
| `02_mounting_base.stl` | 3,430 | 10,374 | 6,916 | **-28** | 15 *(8 M3 + 1 exit + 2 zip + 4 wire)* | **0** | **0** | **0 / 0** | **0** | **0** | **1** | 1.50 | **PASS** |
| `03_optical_partitions.stl` | 3,544 | 10,632 | 7,088 | **0** | 1 *(central wire chimney)* | **0** | **0** | **0 / 0** | **0** | **0** | **1** | 2.05 *(2.40 blade)* | **PASS** |
| `04_bpw34_holder_single.stl` | 236 | 714 | 476 | **-2** | 2 *(2 isolated lead bores)* | **0** | **0** | **0 / 0** | **0** | **0** | **1** | 0.70 *(divider)* | **PASS** |
| `04b_bpw34_holders_5x_plate.stl` | 1,180 | 3,570 | 2,380 | **-10** | 10 *(5 × genus-2 cartridges)* | **0** | **0** | **0 / 0** | **0** | **0** | **5** *(5× plate)* | 0.70 *(divider)* | **PASS** |
| `05_central_shade_ring.stl` | 1,152 | 3,456 | 2,304 | **0** | 1 *(central slip-fit bore)* | **0** | **0** | **0 / 0** | **0** | **0** | **1** | 1.15 *(collar)* | **PASS** |
| `06_wiring_cover.stl` | 880 | 2,652 | 1,768 | **-4** | 3 *(1 cable bore + 2 M3 CSK)* | **0** | **0** | **0 / 0** | **0** | **0** | **1** | 1.50 | **PASS** |

---

## 4. World-Space Multi-Body Assembly Interference Verification

All 10 physical bodies (`01_main_dome`, `02_mounting_base`, `03_optical_partitions`, `05_central_shade_ring`, `06_wiring_cover`, plus `5× 04_bpw34_holder_single` at `S1` zenith and `S2–S5` `45°` cardinal stations) were transformed into assembled world coordinates (`62,288` total triangles) and tested for inter-part volumetric triangle penetrations:

- **Total inter-part triangle penetrations across all 10 mated bodies:** **`0`**
- **Assembled multi-object export (`repaired_models/meshy_assembled_dome_repaired.obj`):** Verified intact with **zero decimation** (`10` named manifold objects, `62,288` faces).
