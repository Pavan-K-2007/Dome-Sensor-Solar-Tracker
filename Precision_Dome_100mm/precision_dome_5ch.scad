// =============================================================================
// PRECISION FIVE-CHANNEL PHOTODIODE SENSOR DOME — REPAIRED & WIRE-ROUTED CAD
// Dual-Axis Light Adaptive Solar Tracking System — Vishay BPW34 Instrumentation
// =============================================================================
// Wire-Routing & Mesh Architecture Summary:
//   - S1 (Zenith, Z = 47.0 mm, +Z normal): Supported by 03_optical_partitions.
//     Leads exit -Z through chamfered crown funnel -> Ø14 mm central chimney ->
//     central base hub -> chamfered Ø15.6 mm exit in 06_wiring_cover.
//   - S2..S5 (N/S/E/W @ R = 26.0 mm, Z = 15.0 mm, 45 deg outward inclination):
//     Supported by 4x inclined dovetail pedestals on 02_mounting_base.
//     Leads exit along (-cos 45, -sin 45) directly into 4x enclosed, chamfered
//     rounded-stadium pass-through ducts inside the pedestals -> light-blocking
//     dogleg into 4x recessed underside radial cable channels -> central plenum
//     -> strain-relief anchor -> chamfered exit in 06_wiring_cover.
//   - 01_main_dome requires ZERO wire holes (zero stray light, zero pinch risk).
// =============================================================================

render_mode = "assembled"; // "assembled"|"cutaway"|"main_dome"|"mounting_base"|"optical_partitions"|"bpw34_holder"|"bpw34_holders_5"|"central_shade_ring"|"wiring_cover"
include_shade_ring  = true;
show_bpw34_dummies  = true;
show_wire_harness   = true;

// Adaptive Tessellation Settings
$fa = 1.5;
$fs = 0.25;
fn_primary = 240;
fn_medium  = 128;
fn_hole    = 48;
eps        = 0.05;

// =============================================================================
// 1. MASTER PARAMETRIC VARIABLES (Millimeters & Degrees)
// =============================================================================

// --- Primary Dome & Flange Envelope (Unchanged) ---
dome_outer_dia       = 100.0;
dome_height          = 50.0;
wall_thickness       = 2.0;
base_thickness       = 3.0;
flange_radial_width  = 8.0;

dome_outer_r         = dome_outer_dia / 2.0;                 // 50.0 mm
dome_inner_r         = dome_outer_r - wall_thickness;        // 48.0 mm
dome_z_scale         = dome_height / dome_outer_r;           // 1.00
base_outer_dia       = dome_outer_dia + 2.0 * flange_radial_width; // 116.0 mm
base_outer_r         = base_outer_dia / 2.0;                 // 58.0 mm
base_deck_h          = 6.5;

// --- Sensor Configuration & Configurable Count ---
num_dir_sensors      = 4;                                    // Configurable directional count (default 4: N, E, S, W)
include_zenith_s1    = true;                                 // Central top-facing sensor S1
dir_elevation_deg    = 45.0;
dir_sensor_radius    = 26.0;
dir_sensor_z         = 15.0;
zenith_sensor_z      = base_thickness + dome_height - 6.0;   // 47.0 mm

// Azimuth angle generator (0=N +Y, 180=S -Y, 90=E +X, 270=W -X for default 4)
dir_sensor_angles    = (num_dir_sensors == 4)
  ? [0.0, 180.0, 90.0, 270.0]
  : [for (k = [0 : num_dir_sensors - 1]) k * (360.0 / num_dir_sensors)];

// --- Optical Aperture & Isolation Geometry ---
zenith_aperture_dia  = 28.0;
quad_win_az_span_deg = 62.0;
quad_win_el_min_deg  = 14.0;
quad_win_el_max_deg  = 62.0;

baffle_angles_deg    = [for (k = [0 : num_dir_sensors - 1]) (180.0 / num_dir_sensors) + k * (360.0 / num_dir_sensors)];
baffle_thickness     = 2.4;
baffle_radial_clear  = 0.60;
baffle_top_z         = zenith_sensor_z - 3.0;                // 44.0 mm
central_col_od       = 24.0;
central_col_id       = 14.0;

shade_ring_outer_dia = 46.0;
shade_ring_thick     = 2.2;
shade_ring_collar_h  = 4.5;
shade_ring_z         = 38.0;
shade_ring_clear     = 0.25;

// --- Reusable Vishay BPW34 Holder Cartridge (Datasheet: 5.4 x 4.3 x 3.2 mm, 5.08 mm pitch) ---
fdm_fit_tol          = 0.25;
holder_len           = 11.4;
holder_wid           = 10.4;
holder_h             = 6.4;
bpw34_slot_l         = 5.80;                                 // 5.40 mm body + 0.40 mm slip clearance
bpw34_slot_w         = 4.70;                                 // 4.30 mm body + 0.40 mm slip clearance
bpw34_slot_d         = 3.25;                                 // Flush seating for 3.20 mm package height!
bpw34_elbow_span     = 7.30;                                 // Clears side-exiting bent lead elbows (~6.6 mm)
bpw34_elbow_w        = 2.40;                                 // Y-width of ±X lead-bend drop-in relief ears
lead_pitch           = 5.08;                                 // Official Vishay BPW34 0.200" (5.08 mm) pin spacing!
lead_slot_w_x        = 1.50;                                 // Stadium slot X-width [±2.05..±3.55] -> 4.10 mm web!
lead_slot_w_y        = 2.20;                                 // Stadium slot Y-length
solder_cavity_l      = 8.10;
solder_cavity_w      = 5.30;
dovetail_w           = 11.4;
dovetail_h           = 2.4;

// --- Configurable BPW34 Wire Pass-Through & Cable Management Parameters (Section 6) ---
wire_conductor_od    = 1.35;                                 // 26 AWG silicone/PVC insulated hookup wire OD
wire_heatshrink_od   = 2.05;                                 // Ø2.0 mm heat-shrink sleeve over solder joint
wire_clearance       = 0.65;                                 // Per-side assembly & bend clearance
wire_slot_w          = 7.40;                                 // Clears 5.08 mm pitch + Ø2.05 mm heat-shrink + tol!
wire_slot_h          = 4.20;                                 // Rounded stadium minor axis
wire_mouth_chamfer   = 0.55;                                 // 45 deg rounded anti-chafe entry/exit chamfer (8.50x5.30)

wire_channel_w       = 8.20;                                 // Underside enclosed radial guide channel width
wire_channel_d       = 2.15;                                 // Recessed depth above Z=2.50 cover ceiling (2.25 mm clear over cover)
wire_plenum_dia      = 24.4;                                 // Central underside wire gathering plenum OD
cable_exit_dia       = 15.6;                                 // Central trunk bundle exit (chamfered to Ø17.0 mm)
cable_exit_chamfer   = 0.70;                                 // Anti-chafe bellmouth chamfer on wiring cover

// --- Mechanical Mounting & Alignment Parameters ---
spigot_clear         = 0.30;
spigot_od            = (dome_inner_r - spigot_clear) * 2.0;  // 95.4 mm
spigot_h             = 3.5;
north_key_w          = 5.0;
north_key_proj       = 0.85;                                 // Preserves 1.15 mm outer dome wall

tracker_mount_pcd    = dome_outer_dia + flange_radial_width; // 108.0 mm
tracker_mount_angles = [45.0, 135.0, 225.0, 315.0];
mount_screw_d        = 3.4;
mount_head_d         = 6.6;

dome_fasten_angles   = [0.0, 90.0, 180.0, 270.0];
dome_fasten_pcd      = dome_outer_dia + flange_radial_width; // 108.0 mm
dome_tab_w           = 8.0;
dome_tab_h           = 3.8;
m3_nut_af            = 5.7;

wiring_cover_dia     = 54.0;
wiring_cover_h       = 2.4;
wiring_cover_clear   = 0.30;

// =============================================================================
// 2. HELPER GEOMETRY PRIMITIVES (Rounded Stadiums & Chamfered Ducts)
// =============================================================================

module orient_az(az_deg) {
  rotate([0, 0, -az_deg]) children();
}

// 2D Rounded Stadium (slot of total width w, total height h, semicircular ends)
module stadium_2d(w, h) {
  r = min(w, h) / 2.0;
  span = max(0.01, w - 2.0 * r);
  hull() {
    translate([-span / 2.0, 0]) circle(r = r, $fn = 36);
    translate([ span / 2.0, 0]) circle(r = r, $fn = 36);
  }
}

// Chamfered Enclosed Cradle-to-Underside Pass-Through Duct (Light-Blocking Dogleg)
module cradle_wire_passthrough_duct() {
  // Mouth at cradle seat (R = dir_sensor_radius, Z = dir_sensor_z, tilted at dir_elevation_deg)
  hull() {
    translate([0, dir_sensor_radius, dir_sensor_z])
      rotate([-(90.0 - dir_elevation_deg), 0, 0])
        translate([0, 0, eps])
          linear_extrude(height = 0.05)
            stadium_2d(wire_slot_w + 2 * wire_mouth_chamfer, wire_slot_h + 2 * wire_mouth_chamfer);
    translate([0, dir_sensor_radius, dir_sensor_z])
      rotate([-(90.0 - dir_elevation_deg), 0, 0])
        translate([0, 0, -wire_mouth_chamfer])
          linear_extrude(height = 0.05)
            stadium_2d(wire_slot_w, wire_slot_h);
  }
  // Upper coaxial 45-deg shaft (zero bending on BPW34 leads!)
  hull() {
    translate([0, dir_sensor_radius, dir_sensor_z])
      rotate([-(90.0 - dir_elevation_deg), 0, 0])
        translate([0, 0, -wire_mouth_chamfer])
          linear_extrude(height = 0.05)
            stadium_2d(wire_slot_w, wire_slot_h);
    translate([0, 20.0, 7.3])
      rotate([-22, 0, 0])
        linear_extrude(height = 0.05)
          stadium_2d(wire_slot_w - 0.3, wire_slot_h);
  }
  // Lower vertical dogleg into enclosed underside radial channel (blocks stray light!)
  hull() {
    translate([0, 20.0, 7.3])
      rotate([-22, 0, 0])
        linear_extrude(height = 0.05)
          stadium_2d(wire_slot_w - 0.3, wire_slot_h);
    translate([0, 19.0, wiring_cover_h + 0.1 + wire_channel_d + 0.40])
      linear_extrude(height = 0.05)
        stadium_2d(wire_slot_w - 0.4, wire_slot_h);
  }
  // Lower bellmouth chamfer into underside channel ceiling
  hull() {
    translate([0, 19.0, wiring_cover_h + 0.1 + wire_channel_d + 0.40])
      linear_extrude(height = 0.05)
        stadium_2d(wire_slot_w - 0.4, wire_slot_h);
    translate([0, 19.0, wiring_cover_h + 0.1 + wire_channel_d - eps])
      linear_extrude(height = 0.05)
        stadium_2d(wire_slot_w + 0.2, wire_slot_h + 0.5);
  }
}

// =============================================================================
// 3. MODULAR CAD COMPONENTS
// =============================================================================

module mod_screw_holes(kind = "tracker_mount") {
  if (kind == "tracker_mount") {
    for (a = tracker_mount_angles) {
      orient_az(a) translate([0, tracker_mount_pcd / 2, -eps]) {
        cylinder(d = mount_screw_d, h = base_thickness + 2.0, $fn = fn_hole);
        translate([0, 0, base_thickness - 0.5 + eps])
          cylinder(d = mount_head_d, h = 2.0, $fn = fn_hole);
      }
    }
  } else if (kind == "dome_to_base_base") {
    for (a = dome_fasten_angles) {
      orient_az(a) translate([0, dome_fasten_pcd / 2, -eps]) {
        cylinder(d = mount_screw_d, h = base_thickness + 2.0, $fn = fn_hole);
        cylinder(d = m3_nut_af / cos(30), h = 2.2 + eps, $fn = 6);
      }
    }
  } else if (kind == "dome_to_base_dome") {
    for (a = dome_fasten_angles) {
      orient_az(a) translate([0, dome_fasten_pcd / 2, -eps])
        cylinder(d = mount_screw_d, h = dome_tab_h + 2.0 * eps, $fn = fn_hole);
    }
  } else if (kind == "wiring_cover_base") {
    for (a = [45, 225]) {
      orient_az(a) translate([0, (wiring_cover_dia / 2) - 4.5, -eps])
        // Blind M3 tap bore isolated inside solid diagonal guide boss (stops 0.50 mm below partition slot!)
        cylinder(d = 2.9, h = 4.70 + eps, $fn = fn_hole);
    }
  }
}

module mod_alignment_features(mode = "base_positive") {
  if (mode == "base_positive") {
    translate([0, 0, base_thickness - 0.2])
      cylinder(d = spigot_od, h = base_deck_h - base_thickness + 0.2, $fn = fn_primary);
    translate([0, spigot_od / 2 + north_key_proj / 2 - 0.2, base_thickness + (base_deck_h - base_thickness) / 2 - 0.1])
      cube([north_key_w, north_key_proj + 0.4, base_deck_h - base_thickness + 0.2], center = true);
  } else if (mode == "dome_keyway_cut") {
    slot_r = spigot_od / 2 + north_key_proj + spigot_clear; // 48.85 mm
    translate([0, (dome_inner_r + slot_r) / 2 - 0.2, (spigot_h + 0.3) / 2 - eps])
      cube([north_key_w + 0.6, (slot_r - dome_inner_r) + 0.5, spigot_h + 0.3 + 2 * eps], center = true);
  } else if (mode == "partition_slots_cut") {
    slot_len = (dome_inner_r - 2.2) - (central_col_od / 2 - 1.0);
    for (ba = baffle_angles_deg) {
      orient_az(ba)
        translate([0, (central_col_od / 2 - 1.0) + slot_len / 2, base_deck_h - 0.65 + eps])
          cube([baffle_thickness + fdm_fit_tol * 2, slot_len, 1.30 + 2 * eps], center = true);
    }
    translate([0, 0, base_deck_h - 0.65 + eps])
      difference() {
        cylinder(d = central_col_od + fdm_fit_tol * 2, h = 1.30 + 2 * eps, center = true, $fn = fn_medium);
        cylinder(d = central_col_id - 0.4, h = 2.0, center = true, $fn = fn_medium);
      }
  }
}

module mod_bottom_mounting_flange() {
  union() {
    cylinder(r = base_outer_r, h = base_thickness - 0.4, $fn = fn_primary);
    translate([0, 0, base_thickness - 0.4 - eps])
      cylinder(r1 = base_outer_r, r2 = base_outer_r - 0.4, h = 0.4 + eps, $fn = fn_primary);
  }
}

// Underside Cruciform Cable Manifold + Through-Pedestal Ducts + Strain Relief
module mod_cable_routing_channels() {
  z_cov_ceil = wiring_cover_h + 0.1;                  // 2.50 mm
  z_manif_top = z_cov_ceil + wire_channel_d;          // 4.65 mm

  // 1. Flush underside recess for 06_wiring_cover
  translate([0, 0, -eps])
    cylinder(d = wiring_cover_dia + wiring_cover_clear * 2, h = z_cov_ceil + eps, $fn = fn_primary);

  // 2. Cruciform underside wire-guide manifold (central plenum + N/S/E/W channels; keeps 45/225 screw bosses solid!)
  translate([0, 0, z_cov_ceil - eps])
    linear_extrude(height = wire_channel_d + eps) {
      union() {
        circle(d = wire_plenum_dia, $fn = fn_medium);
        for (az = dir_sensor_angles) {
          rotate([0, 0, -az])
            hull() {
              circle(d = wire_channel_w, $fn = 40);
              translate([0, 22.0 - wire_channel_w / 2])
                circle(d = wire_channel_w, $fn = 40);
            }
        }
      }
    }

  // 3. Central S1 wire chimney pass-through (chamfered into plenum)
  translate([0, 0, z_manif_top - eps])
    cylinder(d = cable_exit_dia, h = base_deck_h - z_manif_top + 2 * eps, $fn = fn_medium);

  // 4. 2x Zip-tie strain-relief slots inside central hub (covered above by opaque partition column!)
  for (sx = [-1, 1]) {
    translate([sx * 9.8, 0, z_manif_top + (base_deck_h - z_manif_top) / 2])
      cube([1.6, 4.0, base_deck_h - z_manif_top + 1.0], center = true);
  }

  // 5. 4x Dedicated Enclosed Pedestal Wire Pass-Through Ducts (S2..S5)
  for (az = dir_sensor_angles) {
    orient_az(az) cradle_wire_passthrough_duct();
  }
}

// Reusable BPW34 Cartridge with Rounded Anti-Chafe Rear Wire-Exit Chamfer
module bpw34_holder_cartridge() {
  difference() {
    union() {
      translate([0, 0, dovetail_h - eps + (holder_h - dovetail_h + eps) / 2])
        cube([holder_len, holder_wid, holder_h - dovetail_h + eps], center = true);
      hull() {
        linear_extrude(height = 0.05)
          square([holder_len * 0.86, holder_wid], center = true);
        translate([0, 0, dovetail_h - 0.05])
          linear_extrude(height = 0.05)
            square([holder_len, holder_wid], center = true);
      }
    }

    // 1. BPW34 Package Pocket (3.25 mm flush depth) + ±X Side Lead-Elbow Drop-In Ears + ±Y Tweezers Notches
    translate([0, 0, holder_h - bpw34_slot_d / 2 + eps])
      cube([bpw34_slot_l, bpw34_slot_w, bpw34_slot_d + 2 * eps], center = true);
    translate([0, 0, holder_h - bpw34_slot_d / 2 + eps])
      cube([bpw34_elbow_span, bpw34_elbow_w, bpw34_slot_d + 2 * eps], center = true);
    for (sx = [-1, 1], sy = [-1, 1]) {
      translate([sx * (bpw34_slot_l / 2 - 0.15), sy * (bpw34_slot_w / 2 - 0.15),
                 holder_h - bpw34_slot_d / 2 + eps])
        cylinder(d = 0.85, h = bpw34_slot_d + 2 * eps, center = true, $fn = 24);
    }
    for (sy = [-1, 1]) {
      translate([0, sy * (bpw34_slot_w / 2 + 0.55), holder_h - bpw34_slot_d / 2 + eps])
        cube([2.4, 2.2, bpw34_slot_d + 2 * eps], center = true);
    }

    // 2. Twin Isolated 5.08 mm Pitch Lead Slots (X = ±2.80 mm, [±2.05..±3.55] -> 4.10 mm solid divider!)
    for (sx = [-1, 1]) {
      translate([sx * 2.80, 0, 2.0])
        linear_extrude(height = 2.5)
          rotate([0, 0, 90])
            stadium_2d(lead_slot_w_y, lead_slot_w_x);
    }

    // 3. Rounded Rear Soldering Cavity (Z = 0..2.15 mm) + 0.35 mm x 45 deg Anti-Chafe Wire Exit Bevel
    translate([0, 0, 0.35])
      linear_extrude(height = 1.80 + eps)
        offset(r = 0.60, $fn = 24)
          square([solder_cavity_l - 1.20, solder_cavity_w - 1.20], center = true);
    hull() {
      translate([0, 0, -eps])
        linear_extrude(height = 0.05)
          offset(r = 0.95, $fn = 24)
            square([solder_cavity_l - 1.20, solder_cavity_w - 1.20], center = true);
      translate([0, 0, 0.35])
        linear_extrude(height = 0.05)
          offset(r = 0.60, $fn = 24)
            square([solder_cavity_l - 1.20, solder_cavity_w - 1.20], center = true);
    }
  }
}

module holder_dovetail_rails() {
  for (sx = [-1, 1]) {
    hull() {
      translate([sx * 6.125, 0, 0])
        linear_extrude(height = 0.05)
          square([1.95, 11.6], center = true);
      translate([sx * 6.525, 0, dovetail_h - 0.05])
        linear_extrude(height = 0.05)
          square([1.15, 11.6], center = true);
    }
  }
}

module mod_main_hemispherical_dome() {
  difference() {
    union() {
      scale([1, 1, dome_z_scale])
        difference() {
          sphere(r = dome_outer_r, $fn = fn_primary);
          sphere(r = dome_inner_r, $fn = fn_primary);
          translate([0, 0, -dome_outer_r - eps])
            cube([dome_outer_dia * 2, dome_outer_dia * 2, dome_outer_r * 2 + 2 * eps], center = true);
        }
      for (a = dome_fasten_angles) {
        orient_az(a)
          hull() {
            translate([0, dome_outer_r - 1.2, dome_tab_h / 2])
              cube([dome_tab_w, 2.4, dome_tab_h], center = true);
            translate([0, dome_fasten_pcd / 2, 0])
              cylinder(d = dome_tab_w, h = dome_tab_h, $fn = fn_hole);
          }
      }
    }
    translate([0, 0, -eps])
      cylinder(r = dome_inner_r, h = dome_tab_h + 0.5, $fn = fn_primary);
    translate([0, 0, dome_height - 12.0])
      cylinder(d = zenith_aperture_dia, h = 16.0, $fn = fn_medium);
    for (az = dir_sensor_angles) {
      orient_az(az)
        intersection() {
          linear_extrude(height = dome_height + 2.0)
            polygon([
              [0, 0],
              [-(dome_outer_r + 10) * sin(quad_win_az_span_deg / 2), (dome_outer_r + 10) * cos(quad_win_az_span_deg / 2)],
              [ (dome_outer_r + 10) * sin(quad_win_az_span_deg / 2), (dome_outer_r + 10) * cos(quad_win_az_span_deg / 2)]
            ]);
          difference() {
            translate([0, 0, dome_outer_r * sin(quad_win_el_min_deg)])
              cylinder(r = dome_outer_r + 6,
                       h = dome_outer_r * (sin(quad_win_el_max_deg) - sin(quad_win_el_min_deg)),
                       $fn = fn_primary);
            translate([0, 0, dome_height - 14.0])
              cylinder(d = zenith_aperture_dia + 8.0, h = 20.0, $fn = fn_medium);
          }
        }
    }
    mod_screw_holes("dome_to_base_dome");
    mod_alignment_features("dome_keyway_cut");
  }
}

module mod_removable_base() {
  difference() {
    union() {
      mod_bottom_mounting_flange();
      mod_alignment_features("base_positive");

      // 4x Enlarged Pedestal Cradles housing Enclosed Wire Pass-Through Ducts!
      for (az = dir_sensor_angles) {
        orient_az(az) {
          hull() {
            translate([0, 23.2, base_deck_h - 0.4])
              cube([15.0, 14.4, 0.8], center = true);
            translate([0, dir_sensor_radius, dir_sensor_z])
              rotate([-(90.0 - dir_elevation_deg), 0, 0])
                translate([0, 0, -0.4])
                  cube([15.0, 12.4, 0.8], center = true);
          }
          translate([0, dir_sensor_radius, dir_sensor_z])
            rotate([-(90.0 - dir_elevation_deg), 0, 0])
              holder_dovetail_rails();
        }
      }
    }
    mod_alignment_features("partition_slots_cut");
    mod_cable_routing_channels();
    mod_screw_holes("tracker_mount");
    mod_screw_holes("dome_to_base_base");
    mod_screw_holes("wiring_cover_base");
  }
}

module mod_optical_isolation_partitions() {
  baffle_outer_r = dome_inner_r - baffle_radial_clear;
  col_top_z      = zenith_sensor_z - holder_h; // 40.6 mm
  z0             = base_deck_h - 1.0;          // 5.5 mm

  difference() {
    union() {
      intersection() {
        union() {
          for (ba = baffle_angles_deg) {
            orient_az(ba)
              translate([0, 8.0 + (baffle_outer_r - 8.0) / 2, (baffle_top_z + z0) / 2])
                cube([baffle_thickness, baffle_outer_r - 8.0, baffle_top_z - z0], center = true);
          }
        }
        translate([0, 0, base_thickness])
          scale([1, 1, dome_z_scale])
            sphere(r = baffle_outer_r, $fn = fn_primary);
      }
      translate([0, 0, z0])
        cylinder(d = central_col_od, h = col_top_z - z0, $fn = fn_medium);
      translate([0, 0, col_top_z - eps])
        holder_dovetail_rails();
    }

    // S1 Wire Chimney with Chamfered Crown Funnel & Flared Base Bellmouth
    translate([0, 0, z0 - eps])
      cylinder(d1 = central_col_id + 1.2, d2 = central_col_id, h = 0.65, $fn = fn_medium);
    translate([0, 0, z0 + 0.60])
      cylinder(d = central_col_id, h = 31.0, $fn = fn_medium);
    translate([0, 0, z0 + 31.55])
      cylinder(d1 = central_col_id, d2 = 8.2, h = 2.95, $fn = fn_medium);
    translate([0, 0, col_top_z - 0.60])
      cylinder(d1 = 8.2, d2 = 9.4, h = 0.65, $fn = fn_medium);

    // Lower 1.30 mm outer blade-tip relief
    translate([0, 0, z0 - eps])
      difference() {
        cylinder(r = baffle_outer_r + 2.0, h = 1.30 + eps, $fn = fn_primary);
        translate([0, 0, -eps])
          cylinder(r = 45.40, h = 1.30 + 3 * eps, $fn = fn_primary);
      }

    // Vertical drop-in shade-ring annular slot
    translate([0, 0, shade_ring_z])
      difference() {
        cylinder(d = 26.20, h = baffle_top_z - shade_ring_z + 1.0, $fn = fn_medium);
        translate([0, 0, -eps])
          cylinder(d = central_col_od - 1.6, h = baffle_top_z - shade_ring_z + 1.0 + 2 * eps, $fn = fn_medium);
      }
  }
}

module mod_central_shade_ring() {
  ring_id = (central_col_od - 1.6) + shade_ring_clear * 2;
  slot_w  = baffle_thickness + fdm_fit_tol * 2.4;
  difference() {
    union() {
      cylinder(d = ring_id + 4.4, h = shade_ring_collar_h, $fn = fn_medium);
      translate([0, 0, shade_ring_collar_h - shade_ring_thick])
        cylinder(d = shade_ring_outer_dia, h = shade_ring_thick, $fn = fn_primary);
    }
    translate([0, 0, -eps])
      cylinder(d = ring_id, h = shade_ring_collar_h + 2 * eps, $fn = fn_medium);
    for (ba = baffle_angles_deg) {
      orient_az(ba)
        translate([-slot_w / 2, ring_id / 2 + 1.1, -eps])
          cube([slot_w, shade_ring_outer_dia / 2, shade_ring_collar_h + 2 * eps]);
    }
  }
}

// Upgraded Wiring Cover with Dual-Sided Anti-Chafe Exit Bellmouth + 4x Wire-Guide Baffle Lugs
module mod_wiring_cover() {
  difference() {
    union() {
      cylinder(d = wiring_cover_dia, h = wiring_cover_h - 0.35, $fn = fn_primary);
      translate([0, 0, wiring_cover_h - 0.35 - eps])
        cylinder(d1 = wiring_cover_dia, d2 = wiring_cover_dia - 0.70, h = 0.35 + eps, $fn = fn_primary);
      // 4x Diagonal Raised Wire-Separator / Light-Baffle Arc Lugs (project 1.0 mm into plenum!)
      for (ba = [45, 135, 225, 315]) {
        orient_az(ba)
          rotate([0, 0, 90 - 18])
            rotate_extrude(angle = 36, $fn = 96)
              translate([8.70, wiring_cover_h - eps])
                square([2.00, 1.00 + eps]);
      }
    }
    // Central cable bundle exit with dual-sided 45 deg anti-chafe chamfers
    translate([0, 0, -eps])
      cylinder(d1 = cable_exit_dia + 2 * cable_exit_chamfer, d2 = cable_exit_dia, h = cable_exit_chamfer + eps, $fn = fn_medium);
    translate([0, 0, cable_exit_chamfer - eps])
      cylinder(d = cable_exit_dia, h = wiring_cover_h - 2 * cable_exit_chamfer + 2 * eps, $fn = fn_medium);
    translate([0, 0, wiring_cover_h - cable_exit_chamfer])
      cylinder(d1 = cable_exit_dia, d2 = cable_exit_dia + 2 * cable_exit_chamfer, h = cable_exit_chamfer + eps, $fn = fn_medium);

    // 2x Countersunk M3 cover screw holes
    for (a = [45, 225]) {
      orient_az(a) translate([0, (wiring_cover_dia / 2) - 4.5, -eps]) {
        cylinder(d = 3.2, h = wiring_cover_h + 2 * eps, $fn = fn_hole);
        cylinder(d1 = 6.2, d2 = 3.2, h = 1.5 + eps, $fn = fn_hole);
      }
    }
  }
}

// 3D Preview Visualization of BPW34 Sensor Wire Paths
module mod_wire_harness_preview() {
  if (show_wire_harness) {
    // S1 Zenith twisted pair down central chimney (5.08 mm pin pitch -> ±2.54 mm!)
    for (sx = [-1, 1]) {
      color(sx > 0 ? "#ef4444" : "#38bdf8")
        for (seg = [[[sx*2.54,0,42.5],[sx*2.10,0,39.0]], [[sx*2.10,0,39.0],[sx*1.20,0,-6.0]]])
          hull() {
            translate(seg[0]) sphere(d = wire_conductor_od, $fn = 16);
            translate(seg[1]) sphere(d = wire_conductor_od, $fn = 16);
          }
    }
    // S2..S5 Directional pairs through pedestal ducts -> underside channels -> central exit
    for (az = dir_sensor_angles) {
      orient_az(az) for (sx = [-1, 1]) {
        pts = [
          [sx * 2.54, 26.8, 15.8],
          [sx * 2.40, 25.0, 14.0],
          [sx * 2.00, 20.0,  7.5],
          [sx * 1.80, 19.0,  3.6],
          [sx * 1.35,  5.0,  3.4],
          [sx * 1.10,  3.2, -6.0]
        ];
        color(sx > 0 ? "#f97316" : "#22c55e")
          for (k = [0 : len(pts) - 2]) {
            hull() {
              translate(pts[k])   sphere(d = wire_conductor_od, $fn = 16);
              translate(pts[k+1]) sphere(d = wire_conductor_od, $fn = 16);
            }
          }
      }
    }
  }
}

// Dispatcher
if (render_mode == "main_dome") mod_main_hemispherical_dome();
else if (render_mode == "mounting_base") mod_removable_base();
else if (render_mode == "optical_partitions") translate([0, 0, -(base_deck_h - 1.0)]) mod_optical_isolation_partitions();
else if (render_mode == "bpw34_holder") bpw34_holder_cartridge();
else if (render_mode == "bpw34_holders_5") for (i = [0:4]) translate([(i - 2) * 15.0, 0, 0]) bpw34_holder_cartridge();
else if (render_mode == "central_shade_ring") mod_central_shade_ring();
else if (render_mode == "wiring_cover") mod_wiring_cover();
else {
  mod_wiring_cover();
  mod_removable_base();
  mod_optical_isolation_partitions();
  if (include_zenith_s1) translate([0, 0, zenith_sensor_z - holder_h]) bpw34_holder_cartridge();
  for (az = dir_sensor_angles)
    orient_az(az) translate([0, dir_sensor_radius, dir_sensor_z]) rotate([-(90 - dir_elevation_deg), 0, 0]) bpw34_holder_cartridge();
  if (include_shade_ring) translate([0, 0, shade_ring_z]) mod_central_shade_ring();
  translate([0, 0, base_thickness]) mod_main_hemispherical_dome();
  mod_wire_harness_preview();
}
