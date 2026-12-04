# Precision Ø100 mm 5-Channel BPW34 Sensor Dome — Assembly & Print Guide

## Files in This Package
- `precision_dome_5ch.scad` — Parametric OpenSCAD CAD with all 10 modular modules (`render_mode` switch for every STL or view).
- `cad_viewer.html` — Interactive 6-part 3D browser CAD inspector with Explode slider, Cutaway mode, and Shade Ring diameter preview.
- `build_and_validate.js` — Automated STL generator + 6-suite 3D clearance & optical raycast validation script.
- `stl/01_main_dome.stl` — Main hemispherical dome (`Ø100 × 50 mm`, `2.0 mm` wall, top-accessible M3 tabs).
- `stl/02_mounting_base.stl` — Circular mounting base (`Ø116 mm` flange, `3.0 mm` base, `S1–S5` markings, 5 wire channels, strain relief).
- `stl/03_optical_partitions.stl` — Removable matte-black 4-blade cross optical isolation assembly + central `S1` column.
- `stl/04_bpw34_holder_single.stl` — Single reusable Vishay BPW34 holder cartridge (`11.4 × 10.4 × 6.4 mm`).
- `stl/04b_bpw34_holders_5x_plate.stl` — 5× BPW34 holders arranged on one build plate.
- `stl/05_central_shade_ring.stl` — Interchangeable `Ø46.0 mm` central shade ring (parametric in OpenSCAD).
- `stl/06_wiring_cover.stl` — Flush removable `Ø54.0 × 2.4 mm` underside wiring cover.

## Sensor Mapping & Exact Coordinates
| Sensor | Cardinal Direction | X (mm) | Y (mm) | Z (mm) | Azimuth | Elevation |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **S1** | Central Top (Zenith) | `0.00` | `0.00` | `47.00` | `0.0°` | `90.0°` |
| **S2** | North | `0.00` | `+26.00` | `15.00` | `0.0°` | `45.0°` |
| **S3** | South | `0.00` | `-26.00` | `15.00` | `180.0°` | `45.0°` |
| **S4** | East | `+26.00` | `0.00` | `15.00` | `90.0°` | `45.0°` |
| **S5** | West | `-26.00` | `0.00` | `15.00` | `270.0°` | `45.0°` |

## Printing & Assembly Summary
1. Print structural parts (`01`, `02`, `06`) in **Black PETG** and optical parts (`03`, `04`, `05`) in **Matte-Black PLA/PETG** (`0.20 mm` layers; `0.12–0.16 mm` for the `5×` BPW34 cartridges).
2. Insert each BPW34 straight into a `04_bpw34_holder_single.stl` cartridge (twin `Ø2.2 mm` isolated lead channels prevent bending and shorting), solder `26–28 AWG` flexible twisted pairs in the open rear cavity, and add heat-shrink.
3. Slide `S2–S5` into the labeled `45°` dovetail cradles on `02_mounting_base.stl`, route pairs down to the `Ø16 mm` central exit, zip-tie to the integrated strain-relief bridge, and close `06_wiring_cover.stl` (`2× M3×6`).
4. Drop `03_optical_partitions.stl` into the 4 keyed radial base slots, feed `S1`'s cable down the `Ø14 mm` central chimney, slide `S1` into the top cradle, and optionally drop `05_central_shade_ring.stl` onto the `Z = 38.0 mm` collar.
5. Bolt the base flat onto the solar tracker (`4× M3` at `45°, 135°, 225°, 315°` on `Ø108 mm` PCD), then attach `01_main_dome.stl` from above (`4× M3×8` at `0°, 90°, 180°, 270°`) so the dome remains removable without disconnecting the tracker.
