# FDM 3D Printing Optimization, Orientation & Slicer Guide

**Project:** Precision Ø100 mm 5-Channel BPW34 Solar Sensor Dome  
**Target Process:** Standard Desktop FDM (`0.40 mm` brass/hardened nozzle, Arachne perimeter generator enabled)

---

## 1. Material & Optical Surface Selection

Because directional solar tracking relies on clean differential irradiance between quadrants (`S2–S5`) and zenith (`S1`), internal diffuse/specular reflections must be minimized:

- **Optical Isolation Components (`03_optical_partitions.stl`, `05_central_shade_ring.stl`):**
  - **Recommended filament:** **Matte-Black PETG** or **Carbon-Fiber / Matte-Black PLA** (surface reflectance `< 4%`). Avoid glossy black PETG on internal baffles unless lightly scuffed or coated with flat matte-black acrylic paint.
- **Exterior Weather-Exposed Structural Housing (`01_main_dome.stl`, `02_mounting_base.stl`, `06_wiring_cover.stl`, `04_bpw34_holder_single.stl`):**
  - **Recommended filament:** **UV-stabilized Black or Dark Grey ASA / PETG** (glass-transition temperature $T_g \ge 80\,^\circ\text{C}$ prevents outdoor solar thermal creep).

---

## 2. Part-by-Part Printability, Overhang Audit & Slicer Settings

Per Section 5, overhangs and bridges were audited directly on the repaired geometry rather than distorting functional apertures:

| STL File | Recommended Bed Orientation | Overhang & Bridge Analysis | Supports Needed? | Layer Height | Perimeters / Infill |
|---|---|---|---|---|---|
| `01_main_dome.stl` | **Bottom rim (`Z = 0`) flat on build plate** | • Spherical shell from `0°` to `45°` elevation is self-supporting (`<= 45°` from vertical).<br>• **Critical Overhangs:** The 4 quadrant window upper lintels at `62°` elevation (`28°` from horizontal, spanning `~30 mm` arc chord) and the upper spherical crown (`62° -> 73.7°` elevation around the `Ø28 mm` zenith aperture) exceed `55°` overhang.<br>• North keyway ceiling (`5.6 mm` span at `Z = 3.8 mm`) bridges cleanly without support. | **Yes — Tree / Organic Supports (`Touching Buildplate Only`, threshold `52°`)** under the 4 window lintels & crown ring | `0.16 mm` *(adaptive `0.12 mm` above `Z = 36 mm` for smooth crown)* | `4` walls (`1.6 mm` -> solid `2.0 mm` shell), `25%` gyroid |
| `02_mounting_base.stl` | **Bottom flange (`Z = 0`) flat on build plate** | • `4×` directional sensor cradles incline at **exact `45.0°`** — prints cleanly without support.<br>• **Bridges:** Underside `Ø54.6 mm` wiring-cover recess steps inward via supported annular ledges (`R = 27.3 -> 19.2 -> 8.0 mm`); keep **Bridge Settings enabled** (or optional snug support inside central `Ø54.6 × 2.5 mm` recess for crispest bottom screw-boss face).<br>• `4×` underside M3 hex nut traps (`5.7 mm` AF at `Z = 2.2 mm`) easily bridge `5.7 mm` in 1 layer. | **Optional** *(Buildplate-only snug support inside `Ø54.6 mm` center recess; **none** on top cradles/slots)* | `0.20 mm` | `4` walls, `5` top/bottom layers, `25%` gyroid |
| `03_optical_partitions.stl` | **Bottom foot (`Z = 0`) flat on build plate** | • Outer blade profile curves inward from vertical (`0° -> 42°` overhang) — 100% self-supporting.<br>• `1.30 mm` lower foot step (`0.04 mm` radial shoulder + `1.85 mm` outer tip overhang at `Z = 1.30 mm`) is tiny; enable a `4 mm` outer brim for tall-blade bed stability, or support only the `1.85 mm` outer blade-tip step at `Z = 1.30 mm`.<br>• Inner wire chimney tapers at **exact `45.0°`** (`Z = 31.8 -> 35.1 mm`) — zero internal support! | **None** *(use `4 mm` outer brim on blade tips; tiny buildplate support under `1.85 mm` tip step optional)* | `0.20 mm` | `3` walls (`2.40 mm` blades print as **solid `6`-line walls** with zero hollow gap), `20%` grid |
| `04_bpw34_holder_single.stl` & `04b_bpw34_holders_5x_plate.stl` | **Upside-down (`Z = 6.40 mm` sensing face flat on smooth PEI plate!)** *or* upright (`Z = 0` down) | • **Best Orientation — Flipped `180°` (`Z = 6.40 mm` down):** Places the BPW34 sensing rim flush on the bed, turns the `60°` dovetail flanks into zero-overhang inward chamfers (`30°` from vertical), and turns both pocket ceilings (`5.75 × 4.75 mm` and `7.80 × 5.20 mm`) into short `5 mm` clean bridges with **zero supports**!<br>• **Thin-Wall Check:** Center divider between twin `Ø1.84 mm` lead bores is **`0.70 mm`** — enable **Arachne perimeter generator** (`min wall width = 75%`) so it prints as two fused extrusion beads. | **None** *(0 supports when printed flipped `180°` sensing-face down)* | `0.16 mm` | `3` walls, **Arachne ON**, `100%` rectilinear infill |
| `05_central_shade_ring.stl` | **Flipped `180°` (`Z = 4.50 mm` flat Ø46 mm visor face on build plate!)** | • In upright orientation (`Z = 0` down), the `Ø46.0 mm` visor cantilevers `9.35 mm` radially outward at `Z = 2.30 mm` (`90°` air overhang).<br>• **Flipping `180°` (`Z = 4.50 mm` flat top face on build plate)** eliminates 100% of overhangs — every wall is vertical (`0°`) and requires **zero supports**! | **None** *(MUST flip `180°` visor-down in slicer)* | `0.16 mm` | `4` walls, `100%` concentric/rectilinear |
| `06_wiring_cover.stl` | **Flipped `180°` (`Z = 2.40 mm` flat inner face on build plate)** | • In `Z = 0` down orientation, the `Ø6.2 -> Ø3.2 mm` conical M3 countersinks overhang inward at `45°` (printable either way, but flipping `180°` prints the countersinks upward as open cones with crisp screw seating and gives the exterior bottom face a clean top-ironed or textured finish). | **None** | `0.20 mm` | `4` walls, `100%` infill |

---

## 3. Recommended Global Slicer Checklist (PrusaSlicer / OrcaSlicer / Bambu Studio)

1. **Perimeter Generator:** **Arachne** (ensures solid fill of the `0.70 mm` BPW34 lead divider wall, `1.15 mm` North keyway wall, and `2.36–2.40 mm` partition blades).
2. **Dimensional Compensation:** Leave `X-Y Contour / Hole Compensation = 0.00 mm` initially — nominal `+0.25 mm` to `+0.30 mm` FDM clearances are already built into all dovetails, spigots, keyways, and slip-fit bores.
3. **Seam Position:** Set to **Aligned** or **Rear** on `01_main_dome.stl` and `03_optical_partitions.stl` so Z-seams do not sit on dovetail sliding flanks (`04_bpw34_holder_single.stl`: place seam on the `+Y` or `-Y` non-sliding end face).
4. **Post-Print Fit Check:** Test-slide one `04_bpw34_holder_single.stl` into a `45°` base cradle before soldering the BPW34 leads; the `60°` dovetail should slide in with light thumb pressure and zero angular play.
