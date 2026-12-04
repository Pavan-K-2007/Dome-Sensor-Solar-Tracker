// =============================================================================
// PRECISION FIVE-CHANNEL PHOTODIODE SENSOR DOME (Ø100 mm MODULAR ASSEMBLY)
// Dual-Axis Light Adaptive Solar Tracking System — Vishay BPW34 Instrumentation
// =============================================================================
// Engineering Architecture:
//   6-Part Modular, Serviceable, Support-Minimal FDM Assembly:
//     1. Main Hemispherical Dome        (01_main_dome.stl)          [Black PETG]
//     2. Circular Mounting Base         (02_mounting_base.stl)      [Black PETG]
//     3. Removable Optical Partitions   (03_optical_partitions.stl) [Matte-Black PLA/PETG]
//     4. 5x Reusable BPW34 Holders      (04_bpw34_holder_single.stl)[Matte-Black PETG]
//     5. Interchangeable Shade Ring     (05_central_shade_ring.stl) [Matte-Black PLA/PETG]
//     6. Flush Bottom Wiring Cover      (06_wiring_cover.stl)       [Black PETG]
//
// Sensor Designation (Strict Project Map):
//   S1 = Central Top-Facing (Zenith, 90 deg vertically upwards)
//   S2 = North-Facing       (Azimuth   0 deg, +Y, Elevation = dir_elevation_deg)
//   S3 = South-Facing       (Azimuth 180 deg, -Y, Elevation = dir_elevation_deg)
//   S4 = East-Facing        (Azimuth  90 deg, +X, Elevation = dir_elevation_deg)
//   S5 = West-Facing        (Azimuth 270 deg, -X, Elevation = dir_elevation_deg)
//
// Select export/view mode below before pressing F6 (Render) -> Export STL:
//   "assembled"          | "exploded"       | "cutaway"
//   "main_dome"          | "mounting_base"  | "optical_partitions"
//   "bpw34_holder"       | "bpw34_holders_5"| "central_shade_ring" | "wiring_cover"
// =============================================================================

render_mode = "assembled";
include_shade_ring = true;
show_bpw34_dummies = true;

$fn = 96;

// =============================================================================
// 1. MASTER PARAMETRIC VARIABLES (All values in millimeters & degrees)
// =============================================================================

// --- Primary Dome Envelope (Requirement 2 defaults) ---
dome_outer_dia       = 100.0;                   // Outer diameter of true hemisphere
dome_height          = 50.0;                    // True hemisphere height (R = 50 mm)
wall_thickness       = 2.0;                     // Dome shell thickness (FDM opaque)
base_thickness       = 3.0;                     // Mounting flange thickness
flange_radial_width  = 8.0;                     // Radial width outside dome -> Ø116 mm OD

dome_outer_r         = dome_outer_dia / 2.0;    // 50.0 mm
dome_inner_r         = dome_outer_r - wall_thickness; // 48.0 mm
dome_z_scale         = dome_height / dome_outer_r;    // 1.00 for true hemisphere
base_outer_dia       = dome_outer_dia + 2.0 * flange_radial_width; // 116.0 mm
base_outer_r         = base_outer_dia / 2.0;    // 58.0 mm
base_deck_h          = 6.5;                     // Internal deck Z top (leaves 3.5mm wiring bay)

// --- Sensor Positions & Adjustable Inclination (Requirement 1) ---
dir_elevation_deg    = 45.0;                    // Practical inclination above horizon (0..80 deg)
dir_sensor_radius    = 26.0;                    // Radial position of S2..S5 cradles on base
dir_sensor_z         = 15.0;                    // Z pivot height of S2..S5 cradles (from Z=0)
zenith_sensor_z      = base_thickness + dome_height - 6.0; // S1 active plane Z = 47.0 mm

// Azimuth lookup: S2=North(0), S3=South(180), S4=East(90), S5=West(270)
dir_sensor_specs     = [
  ["S2",   0.0], // North (+Y)
  ["S3", 180.0], // South (-Y)
  ["S4",  90.0], // East  (+X)
  ["S5", 270.0]  // West  (-X)
];

// --- Optical Aperture Geometry on Main Dome ---
zenith_aperture_dia  = 28.0;                    // Unobstructed top opening for S1 (>132 deg FOV)
quad_win_az_span_deg = 62.0;                    // Quadrant window angular width (leaves 28 deg arches)
quad_win_el_min_deg  = 14.0;                    // Lower window cutoff above equator
quad_win_el_max_deg  = 62.0;                    // Upper window cutoff below zenith ring

// --- Optical Isolation Cross Partitions & Shade Ring (Requirement 3) ---
baffle_angles_deg    = [45.0, 135.0, 225.0, 315.0]; // Cross-shaped matte-black partitions
baffle_thickness     = 2.4;                     // Light-tight opaque partition wall
baffle_radial_clear  = 0.60;                    // Clearance inside dome_inner_r
baffle_top_z         = zenith_sensor_z - 3.0;   // Terminates 3.0 mm BELOW S1 (zero obstruction!)
central_col_od       = 24.0;                    // Central zenith support column OD
central_col_id       = 14.0;                    // Internal S1 wire chimney bore

// Optional Interchangeable Central Shade Ring (experimentally tune directional cutoff)
shade_ring_outer_dia = 46.0;                    // Editable: try 36, 46, or 56 mm!
shade_ring_thick     = 2.2;
shade_ring_collar_h  = 4.5;
shade_ring_z         = 38.0;                    // Mounted cleanly below S1 active face
shade_ring_clear     = 0.25;                    // Radial slip-fit clearance on central column

// --- Reusable Vishay BPW34 Holder Cartridge (Requirement 4) ---
// BPW34 nominal package: 5.40 x 4.40 x 2.00 mm; active die: 3.00 x 3.00 mm
fdm_fit_tol          = 0.25;                    // General slip-fit FDM tolerance
holder_len           = 11.4;                    // Cartridge X width
holder_wid           = 10.4;                    // Cartridge Y depth
holder_h             = 6.4;                     // Cartridge Z height
bpw34_slot_l         = 5.75;                    // 5.4 + 0.35 mm clearance
bpw34_slot_w         = 4.75;                    // 4.4 + 0.35 mm clearance
bpw34_slot_d         = 2.15;                    // 2.0 + 0.15 mm retention seat
lead_slot_dia        = 2.20;                    // Individual clearance for each of 2 leads
lead_pitch           = 2.54;                    // Standard BPW34 lead spacing
solder_cavity_l      = 7.80;                    // Wide rear soldering & heat-shrink access
solder_cavity_w      = 5.20;
dovetail_w           = 11.4;                    // Standardized slide-in dovetail width
dovetail_h           = 2.4;

// --- Mechanical Mounting, Alignment & Wiring (Requirements 5 & 7) ---
spigot_clear         = 0.30;                    // Dome-to-base concentric spigot slip clearance
spigot_od            = (dome_inner_r - spigot_clear) * 2.0; // 95.4 mm
spigot_h             = 3.5;
north_key_w          = 5.0;                     // Anti-rotation North key width
north_key_d          = 2.0;

// 4x Solar Tracker Panel Mounting Holes (on 8 mm outer flange -> Ø108 mm PCD)
tracker_mount_pcd    = dome_outer_dia + flange_radial_width; // 108.0 mm
tracker_mount_angles = [45.0, 135.0, 225.0, 315.0];
mount_screw_d        = 3.4;                     // M3 clearance (set 4.3 for M4 bolts)
mount_head_d         = 6.6;

// 4x Top-Accessible Dome-to-Base Fastener Tabs (removable WITHOUT unbolting base!)
dome_fasten_angles   = [0.0, 90.0, 180.0, 270.0];
dome_fasten_pcd      = dome_outer_dia + flange_radial_width; // 108.0 mm
dome_tab_w           = 8.0; // Flush with Ø116 mm base flange (54 + 4 = 58 mm)
dome_tab_h           = 4.0;
m3_nut_af            = 5.7;                     // Captive M3 hex nut pocket in base underside

// Wiring Channels, Central Exit & Removable Bottom Wiring Cover
cable_exit_dia       = 16.0;                    // Central cable bundle pass-through
wire_channel_w       = 3.8;                     // Individual wire pair channel (5x)
wire_channel_d       = 2.6;
wiring_cover_dia     = 54.0;                    // Flush removable underside access plate
wiring_cover_h       = 2.4;
wiring_cover_clear   = 0.30;

// =============================================================================
// 2. DESIGN VALIDATION ASSERTIONS (Section 10 Verification)
// =============================================================================
assert(len(dir_sensor_specs) == 4, "Exactly 4 directional sensors (S2..S5) required.");
assert(dir_elevation_deg > 10 && dir_elevation_deg < 80,
       "Directional inclination must be between 10 and 80 deg for reliable tracking.");
assert(baffle_top_z <= zenith_sensor_z - 2.0,
       "Optical partitions must terminate below S1 to avoid obstructing central sensor.");
assert(shade_ring_z + shade_ring_thick <= zenith_sensor_z - 2.0,
       "Central shade ring must remain strictly below S1 active plane.");
assert(spigot_od < dome_inner_r * 2.0,
       "Concentric spigot must have positive slip clearance inside dome.");
assert(dome_outer_r - wall_thickness > dir_sensor_radius + 14.0,
       "Internal dome cavity must clear directional holders and wires.");

// =============================================================================
// 3. MODULAR CAD FUNCTIONS & MODULES (All 10 Required Modules — Section 8)
// =============================================================================

// --- Helper: Orient child to cardinal azimuth (0=N +Y, 90=E +X, 180=S -Y, 270=W -X) ---
module orient_az(az_deg) {
  rotate([0, 0, -az_deg]) children();
}

// --- MODULE 8: Screw Holes (Tracker Mount, Dome-to-Base Top Screws, Cover Screws) ---
module mod_screw_holes(kind = "tracker_mount") {
  if (kind == "tracker_mount") {
    for (a = tracker_mount_angles) {
      orient_az(a) translate([0, tracker_mount_pcd / 2, -0.5]) {
        cylinder(d = mount_screw_d, h = base_thickness + 4.0, $fn = 36);
        translate([0, 0, base_thickness - 0.5])
          cylinder(d = mount_head_d, h = 2.0, $fn = 36);
      }
    }
  } else if (kind == "dome_to_base_base") {
    for (a = dome_fasten_angles) {
      orient_az(a) translate([0, dome_fasten_pcd / 2, -0.5]) {
        cylinder(d = mount_screw_d, h = base_thickness + 4.0, $fn = 36);
        // Captive M3 hex nut recess on underside of mounting flange
        cylinder(d = m3_nut_af / cos(30), h = 2.4, $fn = 6);
      }
    }
  } else if (kind == "dome_to_base_dome") {
    for (a = dome_fasten_angles) {
      orient_az(a) translate([0, dome_fasten_pcd / 2, -0.5])
        cylinder(d = mount_screw_d, h = dome_tab_h + 2.0, $fn = 36);
    }
  } else if (kind == "wiring_cover") {
    for (a = [45, 225]) {
      orient_az(a) translate([0, (wiring_cover_dia / 2) - 4.5, -0.5]) {
        cylinder(d = 3.2, h = base_deck_h + 1.0, $fn = 28);
        cylinder(d = 6.0, h = 1.8, $fn = 28); // Flush countersink
      }
    }
  }
}

// --- MODULE 9: Alignment Features (Concentric Spigot, North Key, Partition Slots) ---
module mod_alignment_features(mode = "base_positive") {
  if (mode == "base_positive") {
    // Concentric light-trap spigot lip
    translate([0, 0, base_thickness])
      cylinder(d = spigot_od, h = spigot_h);
    // North (+Y) anti-rotation alignment key
    translate([0, spigot_od / 2 + north_key_d / 2 - 0.3, base_thickness + spigot_h / 2])
      cube([north_key_w, north_key_d + 0.6, spigot_h], center = true);
  } else if (mode == "dome_keyway_cut") {
    translate([0, dome_inner_r, (spigot_h + 0.6) / 2 - 0.05])
      cube([north_key_w + 0.6, north_key_d * 2 + 0.8, spigot_h + 0.8], center = true);
  } else if (mode == "partition_slots_cut") {
    // 4 keyed radial slots milled into base deck to locate the removable partition cross
    for (ba = baffle_angles_deg) {
      orient_az(ba)
        translate([0, (central_col_od / 2 + dome_inner_r - 2.0) / 2, base_deck_h - 1.2])
          cube([baffle_thickness + fdm_fit_tol * 2,
                (dome_inner_r - central_col_od / 2 - 2.0), 2.8], center = true);
    }
    // Central column socket ring
    translate([0, 0, base_deck_h - 1.2])
      difference() {
        cylinder(d = central_col_od + fdm_fit_tol * 2, h = 2.8, center = true);
        cylinder(d = central_col_id - 0.4, h = 3.2, center = true);
      }
  }
}

// --- MODULE 2: Bottom Mounting Flange (8 mm Radial Width, Smooth Edge) ---
module mod_bottom_mounting_flange() {
  union() {
    cylinder(r = base_outer_r - 0.8, h = base_thickness);
    translate([0, 0, 0.8])
      minkowski() {
        cylinder(r = base_outer_r - 0.8, h = max(0.2, base_thickness - 1.6));
        sphere(r = 0.8, $fn = 24);
      }
  }
}

// --- MODULE 7: Cable-Routing Channels, Central Exit & Strain Relief ---
module mod_cable_routing_channels(mode = "cut") {
  if (mode == "cut") {
    // Central cable exit bore
    translate([0, 0, -0.5])
      cylinder(d = cable_exit_dia, h = base_deck_h + 2.0);
    // Underside wiring chamber covered by flush wiring cover
    translate([0, 0, -0.1])
      cylinder(d = wiring_cover_dia + wiring_cover_clear * 2, h = wiring_cover_h + 0.2);
    translate([0, 0, wiring_cover_h - 0.1])
      cylinder(d = wiring_cover_dia - 8.0, h = 2.2);
    // 5 Individual radial cable-routing channels (S2..S5 from cradles -> central chamber; S1 down column)
    for (spec = dir_sensor_specs) {
      orient_az(spec[1])
        translate([0, dir_sensor_radius * 0.52, base_deck_h - wire_channel_d / 2 + 0.1])
          cube([wire_channel_w, dir_sensor_radius * 0.95, wire_channel_d + 0.2], center = true);
      // Vertical drop port into underside wiring bay directly behind each directional cradle
      orient_az(spec[1])
        translate([0, dir_sensor_radius - 6.5, -0.5])
          cylinder(d = 4.6, h = base_deck_h + 2.0, $fn = 24);
    }
    // Zip-tie strain-relief slots flanking the central cable exit
    for (sx = [-1, 1]) {
      translate([sx * (cable_exit_dia / 2 + 3.5), 0, -0.5])
        cube([2.4, 5.0, base_deck_h + 2.0], center = true);
    }
  }
}

// --- Reusable Single BPW34 Photodiode Holder Cartridge (Used for all 5 sensors!) ---
// Local origin: (0,0,0) = bottom center of cartridge; +Z points out of active sensing face.
module bpw34_holder_cartridge() {
  difference() {
    union() {
      // Main cartridge body
      translate([0, 0, holder_h / 2])
        cube([holder_len, holder_wid, holder_h], center = true);
      // Standardized bottom slide-in dovetail mounting rail (fits all 5 cradles!)
      linear_extrude(height = dovetail_h, scale = [0.84, 1.0])
        square([dovetail_w, holder_wid], center = true);
    }

    // 1. Precision BPW34 Package Pocket (top-inserted with gentle snap retention, removable!)
    translate([0, 0, holder_h - bpw34_slot_d / 2 + 0.05])
      cube([bpw34_slot_l, bpw34_slot_w, bpw34_slot_d + 0.1], center = true);

    // Corner relief drill cuts so FDM corner radius never pinches BPW34 body
    for (sx = [-1, 1], sy = [-1, 1]) {
      translate([sx * (bpw34_slot_l / 2 - 0.15), sy * (bpw34_slot_w / 2 - 0.15),
                 holder_h - bpw34_slot_d / 2])
        cylinder(d = 0.9, h = bpw34_slot_d + 0.2, center = true, $fn = 16);
    }

    // Side tweezers extraction notches (remove BPW34 cleanly without damaging holder or dome!)
    for (sy = [-1, 1]) {
      translate([0, sy * (bpw34_slot_w / 2 + 0.6), holder_h - 0.8])
        cube([2.4, 2.2, 2.2], center = true);
    }

    // 2. Twin Dedicated Terminal Lead Clearance Channels (zero stress, anti-short divider!)
    for (lx = [-lead_pitch / 2, lead_pitch / 2]) {
      translate([lx, 0, holder_h / 2 - 0.6])
        cylinder(d = lead_slot_dia, h = holder_h + 1.0, center = true, $fn = 24);
    }

    // 3. Generous Rear Soldering & Heat-Shrink Relief Cavity
    translate([0, 0, 1.3])
      cube([solder_cavity_l, solder_cavity_w, 3.0], center = true);
  }
}

// Visual dummy of a Vishay BPW34 seated in the cartridge (for preview/validation)
module bpw34_dummy_in_holder() {
  color("#0f172a") translate([0, 0, holder_h - 1.05]) cube([5.4, 4.4, 2.0], center = true);
  color("#0284c7") translate([0, 0, holder_h - 0.02]) cube([3.0, 3.0, 0.12], center = true);
  color("#e2e8f0") for (lx = [-1.27, 1.27])
    translate([lx, 0, holder_h - 5.2]) cylinder(d = 0.5, h = 6.4, center = true, $fn = 14);
}

// Matching receiver dovetail cradle block (used on central column for S1 & base for S2..S5)
module holder_dovetail_cradle() {
  difference() {
    translate([0, 0, -1.6])
      cube([dovetail_w + 3.6, holder_wid + 2.4, 3.4], center = true);
    // Dovetail slide slot (+fdm_fit_tol clearance)
    translate([0, 0.6, -0.05])
      linear_extrude(height = dovetail_h + 0.4, scale = [0.84, 1.0])
        square([dovetail_w + fdm_fit_tol * 2, holder_wid + 2.0], center = true);
    // Open wire/solder passthrough straight underneath cartridge
    translate([0, 0, -2.0])
      cube([solder_cavity_l + 0.6, solder_cavity_w + 0.6, 5.0], center = true);
  }
}

// --- MODULE 4: Central Photodiode Holder (S1 — Vertically Upwards at Zenith) ---
module mod_central_photodiode_holder(z_lift = 0) {
  translate([0, 0, zenith_sensor_z - holder_h + z_lift]) {
    color("#334155") bpw34_holder_cartridge();
    if (show_bpw34_dummies) bpw34_dummy_in_holder();
  }
}

// --- MODULE 5: Four Directional Photodiode Holders (S2 N, S3 S, S4 E, S5 W) ---
module mod_directional_photodiode_holders(r_explode = 0) {
  for (spec = dir_sensor_specs) {
    orient_az(spec[1])
      translate([0, dir_sensor_radius, dir_sensor_z])
        rotate([-(90.0 - dir_elevation_deg), 0, 0]) // Normal tilts outward toward +Y at dir_elevation_deg
          translate([0, 0, r_explode]) {
            color("#334155") bpw34_holder_cartridge();
            if (show_bpw34_dummies) bpw34_dummy_in_holder();
          }
  }
}

// --- MODULE 1: Main Hemispherical Dome (01_main_dome.stl) ---
module mod_main_hemispherical_dome() {
  difference() {
    union() {
      // Smooth true hemispherical shell (Ø100 x 50 mm, 2 mm wall)
      scale([1, 1, dome_z_scale])
        difference() {
          sphere(r = dome_outer_r);
          sphere(r = dome_inner_r);
          translate([0, 0, -dome_outer_r])
            cube([dome_outer_dia * 2, dome_outer_dia * 2, dome_outer_r * 2], center = true);
        }

      // Rounded bottom rim reinforcement lip
      difference() {
        cylinder(r = dome_outer_r, h = 2.6);
        translate([0, 0, -0.5]) cylinder(r = dome_inner_r, h = 4.0);
      }

      // 4x Top-Accessible Perimeter Fastener Tabs (at 0, 90, 180, 270 deg)
      // Allows removing dome WITHOUT unbolting base from solar tracker!
      for (a = dome_fasten_angles) {
        orient_az(a)
          hull() {
            translate([0, dome_outer_r - 1.5, dome_tab_h / 2])
              cube([dome_tab_w, 3.0, dome_tab_h], center = true);
            translate([0, dome_fasten_pcd / 2, 0])
              cylinder(d = dome_tab_w, h = dome_tab_h, $fn = 36);
          }
      }
    }

    // 1. Central Zenith Circular Optical Aperture (S1 — unobstructed upward exposure!)
    translate([0, 0, dome_height - 10.0])
      cylinder(d = zenith_aperture_dia, h = 16.0);

    // 2. Four Symmetrical Quadrant Optical Windows (N, S, E, W)
    //    Separated along 45/135/225/315 deg by solid meridian arches matching the X-baffles!
    for (spec = dir_sensor_specs) {
      orient_az(spec[1])
        intersection() {
          // Azimuthal wedge (-quad_win_az_span_deg/2 .. +quad_win_az_span_deg/2 around +Y)
          linear_extrude(height = dome_height + 2.0)
            polygon([
              [0, 0],
              [-(dome_outer_r + 10) * sin(quad_win_az_span_deg / 2), (dome_outer_r + 10) * cos(quad_win_az_span_deg / 2)],
              [ (dome_outer_r + 10) * sin(quad_win_az_span_deg / 2), (dome_outer_r + 10) * cos(quad_win_az_span_deg / 2)]
            ]);
          // Elevation band cut between quad_win_el_min_deg and quad_win_el_max_deg
          difference() {
            translate([0, 0, dome_outer_r * sin(quad_win_el_min_deg)])
              cylinder(r = dome_outer_r + 6, h = dome_outer_r * (sin(quad_win_el_max_deg) - sin(quad_win_el_min_deg)));
            // Keep smooth structural crown ring around zenith opening
            translate([0, 0, dome_height - 12.0])
              cylinder(d = zenith_aperture_dia + 8.0, h = 20.0);
          }
        }
    }

    // 3. Top-accessible M3 clearance holes in perimeter fastener tabs
    mod_screw_holes("dome_to_base_dome");

    // 4. North alignment keyway slot on inner rim
    mod_alignment_features("dome_keyway_cut");
  }
}

// --- MODULE 3: Removable Mounting Base (02_mounting_base.stl) ---
module mod_removable_base() {
  difference() {
    union() {
      // Outer circular mounting flange (Ø116 x 3 mm)
      mod_bottom_mounting_flange();
      // Internal deck & concentric spigot + North index key
      translate([0, 0, base_thickness])
        cylinder(d = spigot_od, h = base_deck_h - base_thickness);
      mod_alignment_features("base_positive");

      // 4x Inclined Angled Pedestal Cradles for S2 (N), S3 (S), S4 (E), S5 (W)
      for (spec = dir_sensor_specs) {
        orient_az(spec[1]) {
          // Structural pedestal rising from base deck to cradle pivot
          hull() {
            translate([0, dir_sensor_radius - 2.0, base_deck_h - 0.5])
              cube([dovetail_w + 3.6, 12.0, 1.0], center = true);
            translate([0, dir_sensor_radius, dir_sensor_z])
              rotate([-(90.0 - dir_elevation_deg), 0, 0])
                translate([0, 0, -2.5])
                  cube([dovetail_w + 3.6, holder_wid + 2.4, 2.0], center = true);
          }
          // Standardized dovetail cradle matching reusable BPW34 holder
          translate([0, dir_sensor_radius, dir_sensor_z])
            rotate([-(90.0 - dir_elevation_deg), 0, 0])
              holder_dovetail_cradle();
        }
      }
    }

    // Subtract dovetail slide channels cleanly after pedestal union
    for (spec = dir_sensor_specs) {
      orient_az(spec[1])
        translate([0, dir_sensor_radius, dir_sensor_z])
          rotate([-(90.0 - dir_elevation_deg), 0, 0]) {
            translate([0, 0.6, -0.05])
              linear_extrude(height = dovetail_h + 0.4, scale = [0.84, 1.0])
                square([dovetail_w + fdm_fit_tol * 2, holder_wid + 2.5], center = true);
            translate([0, 0, -3.5])
              cube([solder_cavity_l + 0.6, solder_cavity_w + 0.6, 9.0], center = true);
          }
    }

    // Partition alignment slots, cable routing channels & screw holes
    mod_alignment_features("partition_slots_cut");
    mod_cable_routing_channels("cut");
    mod_screw_holes("tracker_mount");
    mod_screw_holes("dome_to_base_base");
    mod_screw_holes("wiring_cover");

    // Engraved Sensor Identification Markings on Base Deck & Flange (S1..S5)
    for (item = [
      ["S2 N",   0, 41.5],
      ["S3 S", 180, 41.5],
      ["S4 E",  90, 41.5],
      ["S5 W", 270, 41.5]
    ]) {
      orient_az(item[1])
        translate([0, item[2], base_deck_h - 0.5])
          linear_extrude(height = 1.0)
            text(item[0], size = 3.8, halign = "center", valign = "center",
                 font = "Liberation Sans:style=Bold");
    }
    translate([0, 11.5, base_deck_h - 0.5])
      linear_extrude(height = 1.0)
        text("S1", size = 3.6, halign = "center", valign = "center",
             font = "Liberation Sans:style=Bold");
  }
}

// --- MODULE 6: Removable Optical Isolation Partitions (03_optical_partitions.stl) ---
module mod_optical_isolation_partitions() {
  baffle_outer_r = dome_inner_r - baffle_radial_clear; // 47.4 mm
  col_top_z      = zenith_sensor_z - holder_h;         // Cradle datum for S1

  difference() {
    union() {
      // 4x Matte-Black Radial Cross Partitions contoured smoothly inside dome cavity
      intersection() {
        union() {
          for (ba = baffle_angles_deg) {
            orient_az(ba)
              translate([0, baffle_outer_r / 2, (baffle_top_z + base_deck_h - 1.0) / 2])
                cube([baffle_thickness, baffle_outer_r, baffle_top_z - (base_deck_h - 1.0)], center = true);
          }
        }
        // Trim radial walls to follow true hemispherical inner dome profile!
        translate([0, 0, base_thickness])
          scale([1, 1, dome_z_scale])
            sphere(r = baffle_outer_r);
      }

      // Central Zenith Chimney Column supporting S1 Holder & Shade Ring Shoulder
      translate([0, 0, base_deck_h - 1.0])
        cylinder(d = central_col_od, h = (col_top_z - (base_deck_h - 1.0)));

      // Horizontal Dovetail Cradle for S1 Central Photodiode at crown of column
      translate([0, 0, col_top_z])
        holder_dovetail_cradle();
    }

    // Hollow central cable chimney down through column for S1 wires
    translate([0, 0, base_deck_h - 2.0])
      cylinder(d = central_col_id, h = zenith_sensor_z);

    // Clear S1 dovetail slide slot cleanly
    translate([0, 0.6, col_top_z - 0.05])
      linear_extrude(height = dovetail_h + 0.4, scale = [0.84, 1.0])
        square([dovetail_w + fdm_fit_tol * 2, holder_wid + 2.5], center = true);

    // Stepped concentric seating groove for Interchangeable Central Shade Ring
    translate([0, 0, shade_ring_z])
      difference() {
        cylinder(d = central_col_od + 2.0, h = shade_ring_collar_h);
        cylinder(d = central_col_od - 1.6, h = shade_ring_collar_h + 0.2);
      }
  }
}

// --- MODULE 10: Optional Interchangeable Central Shade Ring (05_central_shade_ring.stl) ---
module mod_central_shade_ring() {
  ring_id = (central_col_od - 1.6) + shade_ring_clear * 2;
  difference() {
    union() {
      // Registration slip collar
      cylinder(d = ring_id + 4.4, h = shade_ring_collar_h);
      // Annular optical shade visor (experimentally adjusts directional upper light cutoff)
      translate([0, 0, shade_ring_collar_h - shade_ring_thick])
        cylinder(d = shade_ring_outer_dia, h = shade_ring_thick);
    }
    translate([0, 0, -0.5])
      cylinder(d = ring_id, h = shade_ring_collar_h + 1.0);
    // 4x Radial clearance notches so ring drops straight down over the 4 cross partitions!
    for (ba = baffle_angles_deg) {
      orient_az(ba)
        translate([0, shade_ring_outer_dia / 4 + 4.0, -0.5])
          cube([baffle_thickness + fdm_fit_tol * 2.4, shade_ring_outer_dia / 2, shade_ring_collar_h + 2.0], center = false);
    }
  }
}

// --- Removable Flush Bottom Wiring Cover (06_wiring_cover.stl) ---
module mod_wiring_cover() {
  difference() {
    cylinder(d = wiring_cover_dia, h = wiring_cover_h);
    // Central cable exit hole matching base
    translate([0, 0, -0.5])
      cylinder(d = cable_exit_dia, h = wiring_cover_h + 1.0);
    // 2x Countersunk M3 cover screw holes
    for (a = [45, 225]) {
      orient_az(a) translate([0, (wiring_cover_dia / 2) - 4.5, -0.5]) {
        cylinder(d = 3.2, h = wiring_cover_h + 1.0, $fn = 28);
        cylinder(d = 6.0, h = 1.6, $fn = 28);
      }
    }
  }
}

// =============================================================================
// 4. ASSEMBLY & STL EXPORT DISPATCHER
// =============================================================================

if (render_mode == "main_dome") {
  mod_main_hemispherical_dome();
}
else if (render_mode == "mounting_base") {
  mod_removable_base();
}
else if (render_mode == "optical_partitions") {
  translate([0, 0, -(base_deck_h - 1.0)]) // Seat flat on build plate at Z = 0
    mod_optical_isolation_partitions();
}
else if (render_mode == "bpw34_holder") {
  bpw34_holder_cartridge();
}
else if (render_mode == "bpw34_holders_5") {
  for (i = [0 : 4])
    translate([(i - 2) * 16.0, 0, 0])
      bpw34_holder_cartridge();
}
else if (render_mode == "central_shade_ring") {
  mod_central_shade_ring();
}
else if (render_mode == "wiring_cover") {
  mod_wiring_cover();
}
else if (render_mode == "exploded") {
  color("#1e293b") translate([0, 0, -24]) mod_wiring_cover();
  color("#334155") mod_removable_base();
  mod_directional_photodiode_holders(r_explode = 14);
  color("#0f172a") translate([0, 0, 32]) mod_optical_isolation_partitions();
  mod_central_photodiode_holder(z_lift = 52);
  if (include_shade_ring)
    color("#f59e0b") translate([0, 0, shade_ring_z + 68]) mod_central_shade_ring();
  color("#1e293b", 0.85) translate([0, 0, base_thickness + 96]) mod_main_hemispherical_dome();
}
else if (render_mode == "cutaway") {
  difference() {
    union() {
      color("#1e293b") mod_wiring_cover();
      color("#334155") mod_removable_base();
      color("#0f172a") mod_optical_isolation_partitions();
      mod_central_photodiode_holder();
      mod_directional_photodiode_holders();
      if (include_shade_ring)
        color("#f59e0b") translate([0, 0, shade_ring_z]) mod_central_shade_ring();
      color("#1e293b") translate([0, 0, base_thickness]) mod_main_hemispherical_dome();
    }
    translate([-100, -140, -10]) cube([200, 140, 120]);
  }
}
else {
  // Complete Assembled View
  color("#1e293b") mod_wiring_cover();
  color("#334155") mod_removable_base();
  color("#0f172a") mod_optical_isolation_partitions();
  mod_central_photodiode_holder();
  mod_directional_photodiode_holders();
  if (include_shade_ring)
    color("#f59e0b") translate([0, 0, shade_ring_z]) mod_central_shade_ring();
  color("#1e293b", 0.90) translate([0, 0, base_thickness]) mod_main_hemispherical_dome();
}
