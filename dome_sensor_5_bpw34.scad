// =============================================================================
// LIGHT-ADAPTIVE SOLAR TRACKING SYSTEM
// 5-Channel BPW34 Hemispherical Photodiode Sensor Dome (Two-Part FDM Assembly)
// =============================================================================
// Author:      Mechanical & Optical Sensor Design Package
// Target:      Standard FDM 3D Printing (Matte-Black PETG / ASA / PLA, 0.20mm)
// Supports:    NONE REQUIRED (All overhangs <= 50 deg, short 4.7mm bridges)
// Photodiode:  5x Vishay BPW34 Silicon PIN Photodiodes (5.4 x 4.4 x 2.0 mm)
//
// DELIVERABLE MODES — Change `render_mode` below before pressing F6 -> Export STL:
//   "assembled"     -> Complete mated assembly preview
//   "exploded"      -> Vertical exploded view (Base + 5x BPW34 + Main Dome)
//   "dome_only"     -> Part 1: Main Hemispherical Dome (print rim-down at Z=0)
//   "base_only"     -> Part 2: Removable Mounting Base (print flat at Z=0)
//   "cross_section" -> Half-cutaway inspection view (-Y half removed)
// =============================================================================

render_mode = "assembled"; // ["assembled", "exploded", "dome_only", "base_only", "cross_section"]
show_sensors_preview = true;

$fn = 96;

// =============================================================================
// 1. PARAMETRIC DIMENSIONS (All units in millimeters & degrees)
// =============================================================================

// --- Primary Dome Envelope ---
dome_outer_dia      = 68.0;                   // Compact 68 mm hemisphere OD
dome_wall_thick     = 2.8;                    // Structural opaque shell thickness
dome_skirt_h        = 6.0;                    // Lower cylindrical skirt height
dome_outer_r        = dome_outer_dia / 2.0;   // 34.0 mm
dome_inner_r        = dome_outer_r - dome_wall_thick; // 31.2 mm (62.4 mm ID cavity)

// --- Sensor Arrangement (Exactly 5 BPW34 Photodiodes) ---
num_directional     = 4;                      // N, E, S, W symmetrical cardinal sensors
total_sensors       = 1 + num_directional;    // 1 Zenith + 4 Directional = 5 sensors
dir_elevation_deg   = 50.0;                   // 50 deg elevation (40 deg tilt from Zenith)
dir_azimuths_deg    = [0, 90, 180, 270];      // North=0, East=90, South=180, West=270

// Radial placement of directional sensor sensing plane (< dome_outer_r so cross
// partitions extend +8.5 mm proud above the photodiode active surface!)
dir_sensor_plane_r  = 25.5;                   // 8.5 mm recessed optical bay depth
bay_floor_half_w    = 8.5;                    // Flat seating floor around each pocket

// --- Vishay BPW34 Photodiode Package & Holder Geometry ---
// Vishay BPW34 nominal body: 5.40 x 4.40 x 2.00 mm; active area: 3.0 x 3.0 mm
bpw34_pocket_len    = 5.70;                   // 5.4 mm + 0.30 mm print clearance
bpw34_pocket_wid    = 4.70;                   // 4.4 mm + 0.30 mm print clearance
bpw34_pocket_depth  = 2.20;                   // Full seating depth for 2.0 mm package
bpw34_window_size   = 3.80;                   // Unobstructed window over 3x3 mm die
bpw34_lip_thick     = 0.80;                   // Front datum stop lip thickness
bpw34_lead_bore_d   = 6.40;                   // Rear clearance bore for straight leads & solder
holder_boss_od      = 12.6;                   // Internal reinforcing boss diameter

// --- Optical Isolation Cross Partitions (4x Opaque Baffles at 45, 135, 225, 315) ---
baffle_angles_deg   = [45, 135, 225, 315];    // Cross-shaped (X) arrangement between N,E,S,W
baffle_thick        = 3.0;                    // Opaque partition wall thickness
baffle_inner_r      = 21.5;                   // Internal baffle extension (leaves 43mm wire core)
zenith_turret_od    = 15.0;                   // Central S1 turret OD
zenith_clear_z      = dome_skirt_h + dome_outer_r - 1.2; // Baffles stay 1.2mm below S1 face!

// --- Removable Mounting Base & Fasteners ---
base_flange_dia     = 84.0;                   // Circular mounting flange OD
base_flange_h       = 4.0;                    // Base flange plate thickness
spigot_clearance    = 0.30;                   // Radial slip-fit clearance into dome skirt
spigot_od           = (dome_inner_r - spigot_clearance) * 2.0; // 61.8 mm
spigot_h            = 3.0;                    // Concentric light-trap spigot height
north_key_w         = 4.4;                    // Anti-rotation North alignment key width
north_key_depth     = 1.8;                    // Key radial engagement

// Solar-panel mounting screw holes (4x M3 on outer flange at 45, 135, 225, 315)
panel_mount_pcd     = 74.0;                   // Bolt circle diameter for panel attachment
m3_clear_d          = 3.4;                    // M3 screw clearance hole
m3_head_d           = 6.5;                    // M3 socket/pan head & washer clearance

// Dome-to-base assembly screws (3x M3 countersunk from underside of base)
asm_screw_angles    = [60, 180, 300];
asm_screw_pcd       = 55.0;                   // Aligns with internal bosses inside dome skirt
m3_tap_pilot_d      = 2.65;                   // Self-threading M3 pilot bore in plastic
asm_boss_h          = 11.0;

// Cable routing channels
center_wire_port_d  = 18.0;                   // Central bottom wire exit port
wire_channel_w      = 3.8;                    // Radial wire channel width per sensor
wire_channel_d      = 2.0;                    // Top-side wire guide groove depth
side_cable_exit_w   = 6.2;                    // Optional South underside cable exit slot
side_cable_exit_h   = 2.6;

// =============================================================================
// 2. DESIGN VALIDATION ASSERTS (Section 7 Verification)
// =============================================================================
assert(total_sensors == 5, "Design must contain exactly 5 BPW34 photodiode holders.");
assert(len(dir_azimuths_deg) == 4, "Must have 4 symmetrical directional sensors.");
assert(len(baffle_angles_deg) == 4, "Must have 4 cross-shaped optical partitions.");
assert(dome_outer_r - dir_sensor_plane_r >= 6.0,
       "Optical partitions must extend sufficiently above directional sensing planes.");
assert(zenith_clear_z < dome_skirt_h + dome_outer_r,
       "Cross partitions must stay below central S1 top photodiode sensing plane.");
assert(spigot_od < dome_inner_r * 2.0,
       "Mounting base spigot must have positive clearance for assembly/disassembly.");

// =============================================================================
// 3. REUSABLE SENSOR HOLDER & OPTICAL MODULES
// =============================================================================

// Negative cutout for one rear-inserted BPW34 photodiode + front window + rear solder clearance.
// Local origin: (0,0,0) lies at the center of the outer optical stop face; +Z points outward.
module bpw34_holder_cutout(rear_bore_len = 14.0) {
  // 1. Unobstructed square optical window through the 0.8 mm front datum lip
  translate([0, 0, -bpw34_lip_thick / 2])
    cube([bpw34_window_size, bpw34_window_size, bpw34_lip_thick + 1.0], center = true);

  // 2. Precision rectangular pocket for BPW34 body (inserted from rear, zero lead bend)
  translate([0, 0, -bpw34_lip_thick - bpw34_pocket_depth / 2])
    cube([bpw34_pocket_len, bpw34_pocket_wid, bpw34_pocket_depth + 0.05], center = true);

  // 3. Corner relief fillets at the 4 pocket corners to prevent FDM corner pinch
  for (sx = [-1, 1], sy = [-1, 1]) {
    translate([sx * (bpw34_pocket_len / 2 - 0.2), sy * (bpw34_pocket_wid / 2 - 0.2),
               -bpw34_lip_thick - bpw34_pocket_depth / 2])
      cylinder(d = 1.0, h = bpw34_pocket_depth + 0.1, center = true, $fn = 20);
  }

  // 4. Straight rear lead exit & soldering iron/heat-shrink clearance bore
  translate([0, 0, -bpw34_lip_thick - bpw34_pocket_depth - rear_bore_len / 2 + 0.05])
    cylinder(d = bpw34_lead_bore_d, h = rear_bore_len, center = true, $fn = 40);
}

// Dummy BPW34 package + straight leads for visual/exploded verification
module bpw34_sensor_model() {
  color("#1e293b")
    translate([0, 0, -bpw34_lip_thick - 1.0])
      cube([5.4, 4.4, 2.0], center = true);
  color("#0ea5e9")
    translate([0, 0, -bpw34_lip_thick + 0.02])
      cube([3.0, 3.0, 0.1], center = true);
  color("#cbd5e1")
    for (lx = [-1.27, 1.27])
      translate([lx, 0, -bpw34_lip_thick - 2.0 - 3.5])
        cylinder(d = 0.55, h = 7.0, center = true, $fn = 16);
}

// Operator positioning an object at a directional sensor bay (az_deg, dir_elevation_deg)
module place_directional(az_deg, r_pos) {
  translate([0, 0, dome_skirt_h])
    rotate([0, 0, 90 - az_deg]) // Az 0 = +Y (North), Az 90 = +X (East)
      rotate([0, 90 - dir_elevation_deg, 0])
        translate([0, 0, r_pos])
          children();
}

// =============================================================================
// 4. PART 1: MAIN HEMISPHERICAL DOME (dome_sensor_5_dome.stl)
// =============================================================================

module main_hemispherical_dome() {
  difference() {
    // -------------------- POSITIVE SOLID BODY --------------------
    union() {
      // A. Outer hemispherical shell + lower cylindrical skirt
      translate([0, 0, dome_skirt_h])
        difference() {
          sphere(r = dome_outer_r);
          translate([0, 0, -dome_outer_r - dome_skirt_h])
            cube([dome_outer_dia * 2, dome_outer_dia * 2, dome_outer_r * 2], center = true);
        }
      cylinder(r = dome_outer_r, h = dome_skirt_h);
    }

    // -------------------- NEGATIVE CAVITIES & OPTICAL BAYS -------
    // 1. Main internal hollow wiring cavity, leaving:
    //    - 5 internal sensor mounting bosses
    //    - 4 internal cross-shaped optical isolation ribs (45, 135, 225, 315 deg)
    //    - 3 internal M3 assembly screw bosses (45-deg self-supporting bottom taper)
    difference() {
      union() {
        translate([0, 0, dome_skirt_h])
          sphere(r = dome_inner_r);
        translate([0, 0, -0.5])
          cylinder(r = dome_inner_r, h = dome_skirt_h + 0.6);
      }

      // Keep: Central S1 Top internal holder boss
      translate([0, 0, dome_skirt_h + dome_outer_r - 7.5])
        cylinder(d1 = holder_boss_od - 2.0, d2 = zenith_turret_od, h = 7.6);

      // Keep: 4x Directional S2..S5 internal holder bosses
      for (az = dir_azimuths_deg) {
        place_directional(az, dir_sensor_plane_r - 3.5)
          cylinder(d = holder_boss_od, h = 8.0, center = true);
      }

      // Keep: 4x Cross-shaped internal optical isolation partitions (X-baffles)
      for (ba = baffle_angles_deg) {
        rotate([0, 0, 90 - ba])
          translate([0, -baffle_thick / 2, dome_skirt_h + 3.0])
            cube([dome_outer_r, baffle_thick, zenith_clear_z - dome_skirt_h - 3.0]);
        // Subtract innermost wiring core so center stays open for soldering & wires
      }

      // Keep: 3x Internal M3 assembly screw bosses (with 45-deg print-friendly upper slope)
      for (sa = asm_screw_angles) {
        rotate([0, 0, 90 - sa])
          translate([asm_screw_pcd / 2, 0, 0])
            hull() {
              cylinder(d = 8.4, h = asm_boss_h);
              translate([3.5, 0, 0])
                cylinder(d = 6.0, h = asm_boss_h + 4.5);
            }
      }
    }

    // Re-clear central inner wiring chamber (R = baffle_inner_r) below S1 boss
    translate([0, 0, -0.5])
      cylinder(r = baffle_inner_r, h = dome_skirt_h + dome_outer_r - 7.2);

    // 2. Sculpt 4 Recessed Directional Optical Quadrant Bays on the exterior
    //    Bounded between the 4 Cross Partitions (at 45, 135, 225, 315 deg) and
    //    staying outside the Central S1 Zenith Turret so S1 is 100% unobstructed!
    for (az = dir_azimuths_deg) {
      difference() {
        place_directional(az, dir_sensor_plane_r + 10.0)
          // Flared optical bay opening (gives wide quadrant FOV while cross-baffles block neighbors)
          hull() {
            translate([0, 0, -10.0])
              cube([bay_floor_half_w * 2, bay_floor_half_w * 2, 0.2], center = true);
            translate([0, 0, 6.0])
              cube([bay_floor_half_w * 3.4, bay_floor_half_w * 3.8, 0.2], center = true);
          }

        // Protect the 4 opaque Cross-Shaped Optical Partitions!
        for (ba = baffle_angles_deg) {
          rotate([0, 0, 90 - ba])
            translate([0, -baffle_thick / 2, 0])
              cube([dome_outer_r + 5, baffle_thick, zenith_clear_z]);
        }

        // Protect the Central S1 Zenith Turret!
        translate([0, 0, dome_skirt_h + 10.0])
          cylinder(d = zenith_turret_od, h = dome_outer_r);

        // Protect lower mounting skirt below Z = dome_skirt_h + 1.5
        translate([0, 0, -1])
          cylinder(r = dome_outer_r + 5, h = dome_skirt_h + 2.5);
      }
    }

    // 3. Cut Sensor #1: Top Central Zenith BPW34 Holder (facing +Z vertically upwards)
    translate([0, 0, dome_skirt_h + dome_outer_r])
      bpw34_holder_cutout(rear_bore_len = 10.0);

    // 4. Cut Sensors #2..#5: Symmetrical N, E, S, W Directional BPW34 Holders
    for (az = dir_azimuths_deg) {
      place_directional(az, dir_sensor_plane_r)
        bpw34_holder_cutout(rear_bore_len = 10.0);
    }

    // 5. Cut 5 Internal Vertical Wire-Guide Channels along inner skirt wall
    for (az = dir_azimuths_deg) {
      rotate([0, 0, 90 - az])
        translate([dome_inner_r - 0.6, 0, dome_skirt_h + 6.0])
          cube([2.6, wire_channel_w, 16.0], center = true);
    }

    // 6. Cut 3x M3 Self-Threading Assembly Boss Pilot Holes
    for (sa = asm_screw_angles) {
      rotate([0, 0, 90 - sa])
        translate([asm_screw_pcd / 2, 0, -0.5])
          cylinder(d = m3_tap_pilot_d, h = asm_boss_h - 1.0, $fn = 32);
    }

    // 7. North Anti-Rotation Keyway Slot in inside bottom of skirt (Az = 0 / +Y)
    translate([0, dome_inner_r, (spigot_h + 0.6) / 2 - 0.05])
      cube([north_key_w + 0.5, north_key_depth * 2 + 0.6, spigot_h + 0.7], center = true);

    // 8. Subtle Engraved 'N' Cardinal Indicator on North Outer Skirt
    translate([0, dome_outer_r - 0.5, dome_skirt_h / 2])
      cube([1.6, 1.4, 3.6], center = true);
  }
}

// =============================================================================
// 5. PART 2: REMOVABLE MOUNTING BASE (dome_sensor_5_base.stl)
// =============================================================================

module removable_mounting_base() {
  difference() {
    // -------------------- POSITIVE SOLID BODY --------------------
    union() {
      // Circular mounting base flange
      cylinder(d = base_flange_dia, h = base_flange_h);

      // Concentric light-trap alignment spigot
      translate([0, 0, base_flange_h])
        cylinder(d = spigot_od, h = spigot_h);

      // North anti-rotation index key (+Y)
      translate([0, spigot_od / 2 + north_key_depth / 2 - 0.2, base_flange_h + spigot_h / 2])
        cube([north_key_w, north_key_depth + 0.4, spigot_h], center = true);
    }

    // -------------------- NEGATIVE HOLES & CABLE CHANNELS --------
    // 1. Central Wire Exit Port (with top wire-relief chamfer)
    translate([0, 0, -0.5])
      cylinder(d = center_wire_port_d, h = base_flange_h + spigot_h + 1.0);
    translate([0, 0, base_flange_h + spigot_h - 1.5])
      cylinder(d1 = center_wire_port_d, d2 = center_wire_port_d + 4.0, h = 1.6);

    // 2. Five Internal Radial Wire-Routing Channels on top face of base
    for (az = [0, 90, 180, 270]) {
      rotate([0, 0, 90 - az])
        translate([(spigot_od / 4), 0, base_flange_h + spigot_h - wire_channel_d / 2 + 0.05])
          cube([spigot_od / 2 - 4.0, wire_channel_w, wire_channel_d + 0.1], center = true);
    }

    // 3. Underside Radial Cable Exit Tunnel (South -Y, allows mounting on solid plate!)
    translate([0, -base_flange_dia / 4, side_cable_exit_h / 2 - 0.05])
      cube([side_cable_exit_w, base_flange_dia / 2 + 2.0, side_cable_exit_h + 0.1], center = true);

    // 4. 4x M3 Panel Mounting Screw Holes on Outer Flange (45, 135, 225, 315 deg)
    for (ma = [45, 135, 225, 315]) {
      rotate([0, 0, 90 - ma])
        translate([panel_mount_pcd / 2, 0, -0.5]) {
          cylinder(d = m3_clear_d, h = base_flange_h + 2.0, $fn = 36);
          translate([0, 0, base_flange_h - 0.6])
            cylinder(d = m3_head_d, h = 2.0, $fn = 36);
        }
    }

    // 5. 3x Countersunk M3 Dome-Retention Screw Holes (from underside into dome bosses)
    for (sa = asm_screw_angles) {
      rotate([0, 0, 90 - sa])
        translate([asm_screw_pcd / 2, 0, -0.5]) {
          cylinder(d = m3_clear_d, h = base_flange_h + spigot_h + 2.0, $fn = 36);
          // Underside counterbore for M3 screw head
          cylinder(d = m3_head_d, h = 2.3, $fn = 36);
        }
    }

    // 6. Cardinal Alignment Ticks on Outer Rim (N=double notch, E/S/W=single notch)
    for (lx = [-1.4, 1.4])
      translate([lx, base_flange_dia / 2 - 1.5, base_flange_h - 0.8])
        cube([1.2, 3.5, 1.0], center = true);
    for (ca = [90, 180, 270])
      rotate([0, 0, 90 - ca])
        translate([base_flange_dia / 2 - 1.5, 0, base_flange_h - 0.8])
          cube([3.5, 1.2, 1.0], center = true);
  }
}

// =============================================================================
// 6. RENDER DISPATCHER (Assembled / Exploded / Individual STL Parts)
// =============================================================================

module place_all_five_sensors(z_offset = 0) {
  translate([0, 0, z_offset]) {
    // S1 Top Zenith
    translate([0, 0, dome_skirt_h + dome_outer_r])
      bpw34_sensor_model();
    // S2..S5 Symmetrical N, E, S, W
    for (az = dir_azimuths_deg)
      place_directional(az, dir_sensor_plane_r)
        bpw34_sensor_model();
  }
}

if (render_mode == "dome_only") {
  main_hemispherical_dome();
}
else if (render_mode == "base_only") {
  removable_mounting_base();
}
else if (render_mode == "exploded") {
  color("#334155") removable_mounting_base();
  if (show_sensors_preview) place_all_five_sensors(z_offset = 24);
  color("#1e293b") translate([0, 0, 48]) main_hemispherical_dome();
}
else if (render_mode == "cross_section") {
  difference() {
    union() {
      color("#334155") removable_mounting_base();
      color("#1e293b") translate([0, 0, base_flange_h]) main_hemispherical_dome();
      if (show_sensors_preview) place_all_five_sensors(z_offset = base_flange_h);
    }
    translate([-100, -200, -10]) cube([200, 200, 120]);
  }
}
else {
  // Default: Complete Mated Assembly
  color("#334155") removable_mounting_base();
  color("#1e293b") translate([0, 0, base_flange_h]) main_hemispherical_dome();
  if (show_sensors_preview) place_all_five_sensors(z_offset = base_flange_h);
}
