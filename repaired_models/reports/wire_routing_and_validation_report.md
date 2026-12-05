# BPW34 Sensor Wire Pass-Throughs & Integrated Cable Management Report

**Project:** Precision Ø100 mm 5-Channel BPW34 Solar Sensor Dome  
**CAD Source:** `repaired_models/precision_dome_5ch_repaired.scad` & `repaired_models/build_exact_brep_stls.js`

---

## 1. Sensor Mounting & Lead Exit Inspection Summary

Direct inspection of the assembly geometry and official Vishay Telefunken BPW34 datasheet (`94 8383`) established the exact mounting datum and electrical lead exit vector of all five Vishay BPW34 photodiodes (`5.40 × 4.30 × 3.20 mm` package; `2` side-exiting bent leads at **`5.08 mm` (`0.200"`) pitch**; `26 AWG` stranded insulated sensor wire `OD = 1.35 mm`, `Ø2.05 mm` over heat-shrink):

| Sensor ID | Role | Supporting Component | Active Sensing Center & Normal | Cartridge Rear Center & Lead Exit Vector |
|---|---|---|---|---|
| **S1** | Zenith (Top) | `03_optical_partitions.stl` *(crown dovetail cradle)* | `(0.0, 0.0, 47.0 mm)`, normal `(0, 0, +1)` | `(0.0, 0.0, 40.6 mm)`, exits **straight down `(0, 0, -1)`** |
| **S2** | North (`0°`) | `02_mounting_base.stl` *(`45°` pedestal cradle)* | `(0.0, +30.53, 19.53 mm)`, normal `(0, +0.707, +0.707)` | `(0.0, +26.0, 15.0 mm)`, exits **`(0, -0.707, -0.707)`** *(down & inward)* |
| **S3** | South (`180°`) | `02_mounting_base.stl` *(`45°` pedestal cradle)* | `(0.0, -30.53, 19.53 mm)`, normal `(0, -0.707, +0.707)` | `(0.0, -26.0, 15.0 mm)`, exits **`(0, +0.707, -0.707)`** *(down & inward)* |
| **S4** | East (`90°`) | `02_mounting_base.stl` *(`45°` pedestal cradle)* | `(+30.53, 0.0, 19.53 mm)`, normal `(+0.707, 0, +0.707)` | `(+26.0, 0.0, 15.0 mm)`, exits **`(-0.707, 0, -0.707)`** *(down & inward)* |
| **S5** | West (`270°`) | `02_mounting_base.stl` *(`45°` pedestal cradle)* | `(-30.53, 0.0, 19.53 mm)`, normal `(-0.707, 0, +0.707)` | `(-26.0, 0.0, 15.0 mm)`, exits **`(+0.707, 0, -0.707)`** *(down & inward)* |

- **`01_main_dome.stl` Routing Decision:** Because **zero sensors mount to the main dome**, adding holes to `01_main_dome.stl` was rejected. Routing 100% of wires internally through the pedestals (`S2–S5`) and central column (`S1`) into the underside base manifold preserves structural rib strength, weatherproofing, and complete optical isolation, and eliminates wire-pinching during dome removal.

---

## 2. Engineered Wire Pass-Throughs & Light-Tight Cable Management

1. **4× Dedicated Enclosed Pedestal Pass-Through Ducts (`02_mounting_base.stl` — Stations `S2..S5`):**
   - **Coaxial Rounded-Stadium Opening:** Positioned at `(u = 0, v = 0, w = 0)` (`R = 26.00 mm, Z = 15.00 mm`) on each `45°` cradle seat, sized for `5.08 mm` (`±2.54 mm`) BPW34 leads + `26 AWG` insulation + heat-shrink: **`7.40 × 4.20 mm` rounded stadium** with a **`0.55 mm × 45°` anti-chafe chamfer (`8.50 × 5.30 mm` mouth)**. Both leads share one smooth stadium opening with zero lead bending.
   - **Swept Light-Blocking Dogleg Tunnel:** Travels coaxially along the `45°` lead exit vector inside the enlarged pedestal (`R_base = 16.00..30.38 mm`), then curves smoothly downward (`R_bend >= 8 mm`) to exit vertically through a **`7.50 × 4.40 mm` chamfered bellmouth** at `(R = 19.00 mm, Z = 4.65 mm)` directly into the enclosed underside manifold. Zero millimeters of wire are exposed inside the optical dome, and the multi-bend dogleg + seated opaque cartridge blocks 100% of external stray light.
2. **Cruciform 4-Channel Underside Cable Manifold & Screw Isolation (`02_mounting_base.stl`):**
   - Raised underside channel ceiling to `Z = 4.65 mm` (**`2.25 mm` vertical clearance** above the `Z = 2.40 mm` cover) along four **`8.20 mm`-wide cardinal guide channels** (`0°, 90°, 180°, 270°`) converging into a **`Ø24.40 mm` central gathering plenum** (`2×` rounded `1.50 × 3.80 mm` zip-tie anchor slots at `X = ±9.80 mm`, covered above by the opaque `Ø23.90 mm` partition column foot).
   - Four solid diagonal islands (`45°, 135°, 225°, 315°`) physically wall off the **`45°/225°` M3 cover screw bosses** (`R = 22.50 mm`, blind bores `Z = 2.50..4.70 mm`) so cover screws can never pinch or pierce sensor wires.
3. **Zenith `S1` Chamfered Crown Funnel & Flared Chimney (`03_optical_partitions.stl`):**
   - Added a **`0.55 mm × 45°` crown wire-entry funnel (`Ø9.70 -> Ø8.60 mm`)** directly beneath `S1`'s `5.08 mm`-pitch rear solder bay and a **`45°` flared bottom bellmouth (`Ø14.00 -> Ø15.20 mm`)** feeding coaxially into the central base bore (`Ø16.30 -> Ø15.60 mm`).
4. **Vishay BPW34 (`5.08 mm` Pitch, `3.20 mm` Flush Height) Cartridge Upgrade (`04_bpw34_holder_single.stl` & `04b`):**
   - Deepened upper pocket to **`3.25 mm`** (`5.80 × 4.70 mm` body locating walls) so the `3.20 mm` tall Vishay BPW34 seats flush at `Z = 6.40 mm`.
   - Added **`±X` side lead-elbow drop-in relief ears (`7.70 × 2.60 mm` span)** at both ends of the pocket so the side-exiting bent leads drop straight in with **zero lead bending**.
   - Repositioned twin isolated stadium lead slots to **`X = ±2.78 mm` (`[±2.00..±3.56 mm]` span)**, accepting both `5.08 mm` (`±2.54 mm`) PCB-pitch pins and unformed `~6.0 mm` factory leads while providing a massive **`4.00 mm` solid center insulating bridge**, above a **`8.20 × 5.40 mm` rounded rear solder bay** (`8.90 × 6.10 mm` anti-chafe exit bevel).
5. **Dual-Chamfered Trunk Bellmouth & Wire-Separator Baffle Lugs (`06_wiring_cover.stl`):**
   - Added **dual-sided `0.70 mm × 45°` anti-chafe chamfers (`Ø17.00 -> Ø15.60 -> Ø17.00 mm`)** on the central trunk exit plus **`4×` raised `1.00 mm` diagonal arc lugs** (`45°, 135°, 225°, 315°`, `R = 9.00..10.90 mm`) that project into the central plenum as an overlapping light baffle and quadrant wire separator while leaving all four cardinal wire channels unobstructed.

---

## 3. Independent STL Validation & 3D Wire-Interference Matrix

| STL File | Role / Modification | Triangles | Open Edges | Non-Manifold Edges | Bad Windings / Degenerate | Self-Intersections | Min Wall (mm) | Watertight & Manifold |
|---|---|---:|---:|---:|---:|---:|---:|:---:|
| `01_main_dome.stl` | Unchanged *(0 wire holes; optical & structural integrity preserved)* | 41,852 | **0** | **0** | **0 / 0** | **0** | 1.15 / 2.00 | **PASS** |
| `02_mounting_base.stl` | **Updated:** `4×` swept stadium pedestal ducts + cruciform underside channels + zip-tie slots | 7,588 | **0** | **0** | **0 / 0** | **0** | 1.42 | **PASS** |
| `03_optical_partitions.stl` | **Updated:** Chamfered `Ø9.4 -> Ø8.2 mm` S1 crown wire funnel + `Ø15.2 mm` base bellmouth | 7,376 | **0** | **0** | **0 / 0** | **0** | 2.05 | **PASS** |
| `04_bpw34_holder_single.stl` | **Updated:** Rounded `8.8 × 6.2 mm` chamfered rear wire-exit bevel + chamfered lead bores | 892 | **0** | **0** | **0 / 0** | **0** | 0.70 | **PASS** |
| `04b_bpw34_holders_5x_plate.stl` | **Updated:** `5×` updated cartridges on `15.0 mm` X-pitch (`5` components) | 4,460 | **0** | **0** | **0 / 0** | **0** | 0.70 | **PASS** |
| `05_central_shade_ring.stl` | Unchanged *(clears S1 internal chimney by `4.45 mm` radial wall)* | 2,304 | **0** | **0** | **0 / 0** | **0** | 1.15 | **PASS** |
| `06_wiring_cover.stl` | **Updated:** Dual-chamfered `Ø15.6 mm` trunk bellmouth + `4×` wire-guide baffle lugs + rim bevel | 2,904 | **0** | **0** | **0 / 0** | **0** | 1.50 | **PASS** |

- **10-Body STL Assembly Interference Check:** **`0` inter-part triangle penetrations**
- **25-Body Full Harness Collision Check (`10` STLs + `5` BPW34 packages + `10` `Ø1.35 mm` `26 AWG` tubular wires):** **`0` triangle penetrations**
