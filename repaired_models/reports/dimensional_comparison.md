# Dimensional Integrity, Assembly Fit & CAD Conflict Report

**Project:** Precision Ø100 mm 5-Channel BPW34 Solar Sensor Dome  
**Units:** Millimeters (`mm`) across all CAD sources and exported binary `.stl` files.

---

## 1. Bounding-Box & Primary Envelope Comparison

All external envelopes, mounting-hole pitch circles, optical window apertures, and photodiode sensing coordinates were preserved without mesh-smoothing shrinkage:

| Component | Nominal Design Envelope (mm) | Original Voxel STL BBox (mm) | Repaired Exact B-Rep STL BBox (mm) | Dimensional Deviation vs Nominal |
|---|---|---|---|---|
| `01_main_dome.stl` | `116.00 × 116.00 × 48.00` *(Ø100 dome + 4× R4 tabs @ Ø108 PCD; Ø28 zenith cut on R50 sphere -> Z = 48.00)* | `116.51 × 116.51 × 48.49` *(+0.5 mm voxel bloat)* | **`116.00 × 116.00 × 48.00`** | **`0.00 mm`** |
| `02_mounting_base.stl` | `116.00 × 116.00 × 20.80` *(Ø116 flange; 45° cradle top rail corners at Z = 20.80)* | `116.16 × 116.16 × 20.47` *(-0.33 mm clipped rail corners)* | **`116.00 × 116.00 × 20.80`** | **`0.00 mm`** |
| `03_optical_partitions.stl` | `R_max = 47.40` along `±45°` diagonals (`XY = 68.49 × 68.49`), `H = 38.50` (`Z_assy = 5.50..44.00`) | `69.00 × 69.00 × 38.86` *(+0.5 mm voxel bloat)* | **`68.49 × 68.49 × 38.50`** *(exact `R = 47.40` spherical arc)* | **`0.00 mm`** |
| `04_bpw34_holder_single.stl` | `11.40 × 10.40 × 6.40` | `11.66 × 10.56 × 6.60` *(+0.26 mm voxel bloat)* | **`11.40 × 10.40 × 6.40`** | **`0.00 mm`** |
| `04b_bpw34_holders_5x_plate.stl` | `71.40 × 10.40 × 6.40` *(5× on `15.00 mm` X-pitch)* | `71.50 × 10.50 × 6.55` | **`71.40 × 10.40 × 6.40`** | **`0.00 mm`** |
| `05_central_shade_ring.stl` | `46.00 × 46.00 × 4.50` *(Ø46.00 visor, `4.50 mm` collar+visor)* | `46.23 × 46.23 × 4.65` *(slots skewed off-center)* | **`46.00 × 46.00 × 4.50`** | **`0.00 mm`** |
| `06_wiring_cover.stl` | `54.00 × 54.00 × 2.40` | `54.29 × 54.29 × 2.55` *(+0.29 mm voxel bloat)* | **`54.00 × 54.00 × 2.40`** | **`0.00 mm`** |

---

## 2. Preserved Functional Interfaces & Mating Clearances

Every mechanical fastener pattern, optical datum, and sliding fit was verified across the exported STL meshes:

| Functional Interface | Male / Inner Feature (Repaired STL) | Female / Outer Feature (Repaired STL) | Verified Clearance | Status |
|---|---|---|---|---|
| **Tracker Mounting Pattern** | `4× Ø3.40 mm` thru-holes + `Ø6.60 mm` spotfaces @ **Ø108.00 mm PCD** (`45°, 135°, 225°, 315°`) | Solar tracker top plate M3 pattern | Standard M3 (`+0.40 mm` diametral) | **Preserved** |
| **Dome-to-Base Fasteners** | `4× Ø3.40 mm` tab holes @ **Ø108.00 mm PCD** (`0°, 90°, 180°, 270°`) | `4× Ø3.40 mm` base bores + `5.70 mm` AF (`2.20 mm` deep) underside M3 hex nut traps | `+0.20 mm` AF wrench-free nut capture | **Preserved** |
| **Dome-to-Base Concentric Spigot** | Base spigot **Ø95.40 mm** (`R = 47.70 mm`, `H = 3.50 mm`) | Dome inner bore **Ø96.00 mm** (`R = 48.00 mm`) | **`+0.30 mm` radial** (`0.60 mm` diametral) | **Preserved** |
| **North Polarity Key / Keyway** | Base `+Y` key `5.00 mm` wide × `R = 48.55 mm` (`Z = 3.00..6.50 mm`) | Dome `+Y` keyway `5.60 mm` wide × `R = 48.85 mm` (`Z_assy = 3.00..6.80 mm`) | **`+0.30 mm` all sides & axial** | **Preserved & Reinforced** |
| **Partition-to-Dome Spherical Gap** | `4×` diagonal blades (`45°, 135°, 225°, 315°`), `R_SPH = 47.40 mm` centered at `(0,0,3.00)` | Dome inner hemisphere `R_IN = 48.00 mm` centered at `(0,0,3.00)` | **Exact `0.60 mm` radial gap** | **Preserved** |
| **Partition-to-Base Keyed Socket** | Lower foot (`R_col = 11.95`, `R_tip = 45.40`, `2.32 mm` blade) at `Z_assy = 5.50..6.80 mm` | Base recessed cross-socket (`R_col = 12.25`, `R_tip = 45.80`, `2.90 mm` slot, `Z = 5.10..6.50 mm`) | **`+0.29..0.40 mm` radial & `+0.40 mm` axial** | **Verified Fit** |
| **BPW34 Dovetail Cartridges (`5×`)** | `60°` male dovetail (`9.80 -> 11.40 mm` over `2.40 mm` height × `10.40 mm` width) | `S1` zenith & `4× 45°` directional female cradles (`10.30 -> 11.90 mm` over `2.40 mm` height) | **`+0.25 mm` per side** sliding lock | **Preserved** |
| **Photodiode Optical Coordinates** | `S1`: `(0, 0, 47.00 mm)` (`+Z` normal); `S2–S5`: `R = 26.00 mm, Z = 15.00 mm` (`45°` outward elevation at `0°, 180°, 90°, 270°`) | Dome `Ø28.00 mm` zenith aperture + `4×` `62° az × [14°..62°] el` quadrant windows | Unobstructed FOV + `±45°` cross-baffle isolation | **Preserved** |
| **Central Shade-Ring Slip Fit** | Partition stepped neck **Ø22.40 mm** (`R = 11.20 mm`) + `2.24–2.36 mm` upper fins (`R >= 13.10 mm`) | Shade ring **Ø22.90 mm** ID (`R = 11.45 mm`), `2.95–3.00 mm` centered radial slots (`R >= 12.60 mm`) | **`+0.25 mm` radial** slip fit; unobstructed top drop-in | **Repaired & Verified** |
| **Underside Wiring Cover** | Cover **Ø54.00 × 2.40 mm**, `Ø16.00 mm` exit, `2×` M3 CSK @ `R = 22.50 mm` (`45°, 225°`) | Base recess **Ø54.60 × 2.50 mm** + `2× Ø2.90 mm` blind M3 tap bores (`Z = 2.50..4.65 mm`) | **`+0.30 mm` radial**, `0.10 mm` flush inset | **Preserved & Light-Tight** |

---

## 3. Documented CAD Conflicts Discovered & Resolved

Per Section 4 (*"If you discover a dimensional conflict, document it instead of silently changing the design"*), five physical/manufacturing conflicts in the original `precision_dome_5ch.scad` were identified, documented, and surgically resolved in both `repaired_models/precision_dome_5ch_repaired.scad` and `repaired_models/stl/*`:

1. **Conflict 1 — Asymmetric Off-Center Slots on `05_central_shade_ring.stl`:**
   - *Original conflict:* `mod_central_shade_ring()` used `cube([slot_w, ...], center = false)` at `X = 0`, placing all four slots on `[0 .. +3.00 mm]` instead of `[-1.50 .. +1.50 mm]`. It could not physically assemble onto the centered `[-1.20 .. +1.20 mm]` partition blades.
   - *Resolution:* Centered the radial slot cut (`translate([-slot_w/2, ...])`), making all four slots symmetric (`±1.475..1.50 mm`) about `45°, 135°, 225°, 315°`.
2. **Conflict 2 — Shade-Ring Vertical Drop-In Blockage & Lower Blade-Tip Interference on `03_optical_partitions.stl`:**
   - *Original conflict:* (a) At `Z_assy = 5.50..6.50 mm`, the partition blade tips (`R = 47.33 mm`) collided with the solid base spigot rim (`R = 45.80..47.70 mm`, where base slots terminated at `R = 45.80 mm` to keep the spigot wall closed). (b) Above `Z_assy = 40.60 mm`, the upper partition fins extended inward to `R = 10.30 mm`, blocking the continuous inner collar (`R = 11.45..12.60 mm`) of `05_central_shade_ring.stl` from dropping down onto its `Z = 38.00 mm` seat.
   - *Resolution:* Added a `1.30 mm` lower foot step (`R_tip = 45.40 mm` for `z_part = 0..1.30 mm`, clearing the `R = 45.80 mm` base slot end by `0.40 mm` before stepping out to `R_SPH = 47.40 mm` above the base deck) and extended the `R = 11.20..13.10 mm` annular clearance slot to the top of the blades (`Z_assy = 44.00 mm`) so `05_central_shade_ring.stl` drops smoothly into place from above.
3. **Conflict 3 — Sub-Nozzle `0.34 mm` Lead Divider Wall in `04_bpw34_holder_single.stl`:**
   - *Original conflict:* Two `Ø2.20 mm` lead holes on BPW34's `2.54 mm` pin pitch left a `2.54 - 2.20 = 0.34 mm` web, which slicers drop with a standard `0.40 mm` nozzle (merging both holes and risking cathode/anode lead shorts).
   - *Resolution:* Adjusted lead bore diameter from `Ø2.20 mm` to **`Ø1.84 mm`** (still providing `3.7×` clearance for `0.50 mm` BPW34 leads without lead bending) while increasing the center insulating web to **`0.70 mm`** (`~2` Arachne extrusion lines on a `0.40 mm` nozzle).
4. **Conflict 4 — North Keyway Outer Wall Breach in `01_main_dome.stl`:**
   - *Original conflict:* Cutting a `2.30 mm` deep keyway into a `2.00 mm` dome wall (`R = 48.00..50.00 mm`) perforated the outer dome surface by `0.30 mm`.
   - *Resolution:* Tuned positive base North key projection to `0.85 mm` (`R = 48.55 mm`) and dome keyway depth to `0.85 mm` (`R = 48.85 mm`), maintaining `+0.30 mm` clearance while preserving a solid **`1.15 mm` (`~3` perimeters)** outer dome wall.
5. **Conflict 5 — Wiring-Cover Screw Bore Piercing Partition Slot Floor in `02_mounting_base.stl`:**
   - *Original conflict:* The `45°` and `225°` wiring-cover screw bores (`R = 22.50 mm`, `h = 7.50 mm`) drilled straight up through the `45°` and `225°` optical partition keyway slots, creating `138` self-intersecting faces and a stray-light leak path from underneath.
   - *Resolution:* Terminated the `Ø2.90 mm` blind M3 tap bores at `Z = 4.65 mm` (`2.15 mm` thread engagement above the `Z = 2.50 mm` recess ceiling) beneath the `Z = 5.10 mm` partition slot floor, preserving a solid **`0.45 mm` (`2–3` layers)** light-tight barrier.
