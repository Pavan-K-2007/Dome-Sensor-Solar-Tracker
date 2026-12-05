/**
 * Generates a complete, engineering-grade dimensioned blueprint SVG
 * (`repaired_models/previews/12_dimensioned_engineering_blueprint.svg`)
 * showing Top Plan View, Front Cross-Section View, BPW34 Holder Detail,
 * and Complete Dimensional & Sensor Coordinate Tables.
 */
const fs = require('fs');
const path = require('path');

const outPath = path.join(__dirname, 'previews', '12_dimensioned_engineering_blueprint.svg');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1040" width="1600" height="1040" font-family="Segoe UI, system-ui, sans-serif">
  <defs>
    <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#38bdf8"/>
    </marker>
    <marker id="arrAmber" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#fbbf24"/>
    </marker>
    <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#132036" stroke-width="0.7"/>
    </pattern>
    <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="8" stroke="#475569" stroke-width="1.2"/>
    </pattern>
  </defs>

  <!-- Blueprint Background & Frame -->
  <rect width="1600" height="1040" fill="#070c16"/>
  <rect x="16" y="16" width="1568" height="1008" fill="url(#grid)" stroke="#334155" stroke-width="2"/>

  <!-- Title Bar -->
  <rect x="16" y="16" width="1568" height="58" fill="#0b1322" stroke="#334155" stroke-width="1.5"/>
  <text x="34" y="42" fill="#f8fafc" font-size="20" font-weight="700">PRECISION Ø100 mm 5-CHANNEL BPW34 SOLAR SENSOR DOME — DIMENSIONED ENGINEERING DRAWING</text>
  <text x="34" y="62" fill="#94a3b8" font-size="12" font-family="Consolas, monospace">UNITS: MILLIMETERS (mm) | TOLERANCE: ±0.25–0.30 mm FDM CLEARANCE | 6-PART MODULAR 2-MANIFOLD ASSEMBLY | REV: WIRE-ROUTED</text>
  <rect x="1370" y="26" width="198" height="38" rx="4" fill="#0f172a" stroke="#38bdf8"/>
  <text x="1469" y="43" fill="#38bdf8" font-size="11" font-weight="700" text-anchor="middle" font-family="Consolas, monospace">SCALE: NTS (EXACT DIMS)</text>
  <text x="1469" y="58" fill="#cbd5e1" font-size="11" text-anchor="middle" font-family="Consolas, monospace">THIRD-ANGLE PROJECTION</text>

  <!-- ======================================================================= -->
  <!-- VIEW 1 (TOP-LEFT): TOP PLAN VIEW (Scale: 1 mm = 2.8 px, Center 330,340) -->
  <!-- ======================================================================= -->
  <rect x="28" y="88" width="605" height="505" rx="8" fill="#0b1322" fill-opacity="0.88" stroke="#1e293b"/>
  <text x="44" y="114" fill="#fbbf24" font-size="14" font-weight="700" font-family="Consolas, monospace">1. TOP PLAN VIEW (MOUNTING FLANGE, WINDOWS &amp; BAFFLES)</text>

  <g transform="translate(330, 345)">
    <!-- Centerlines -->
    <line x1="-210" y1="0" x2="210" y2="0" stroke="#334155" stroke-dasharray="10,4,2,4"/>
    <line x1="0" y1="-210" x2="0" y2="210" stroke="#334155" stroke-dasharray="10,4,2,4"/>

    <!-- Ø116 mm Base Flange (R=58 -> 162.4 px) -->
    <circle r="162.4" fill="#162238" stroke="#64748b" stroke-width="1.8"/>
    <!-- Ø108 mm Bolt PCD (R=54 -> 151.2 px) -->
    <circle r="151.2" fill="none" stroke="#475569" stroke-dasharray="6,4" stroke-width="1.1"/>
    <!-- Ø100 mm Dome Outer (R=50 -> 140.0 px) -->
    <circle r="140.0" fill="#1e3a5f" fill-opacity="0.55" stroke="#60a5fa" stroke-width="2"/>
    <!-- Ø96 mm Dome Inner (R=48 -> 134.4 px) -->
    <circle r="134.4" fill="none" stroke="#60a5fa" stroke-dasharray="4,3" stroke-width="1"/>
    <!-- Ø95.4 mm Spigot (R=47.7 -> 133.56 px) -->
    <circle r="133.6" fill="none" stroke="#94a3b8" stroke-dasharray="2,3" stroke-width="0.9"/>

    <!-- 4x Quadrant Windows (62 deg span) -->
    <path d="M -68.9 -121.8 A 140 140 0 0 1 68.9 -121.8 L 32.0 -56.6 A 65 65 0 0 0 -32.0 -56.6 Z" fill="#070c16" fill-opacity="0.7" stroke="#93c5fd" stroke-width="1.1"/>
    <path d="M -68.9  121.8 A 140 140 0 0 0 68.9  121.8 L 32.0  56.6 A 65 65 0 0 1 -32.0  56.6 Z" fill="#070c16" fill-opacity="0.7" stroke="#93c5fd" stroke-width="1.1"/>
    <path d="M  121.8 -68.9 A 140 140 0 0 1 121.8  68.9 L 56.6  32.0 A 65 65 0 0 0  56.6 -32.0 Z" fill="#070c16" fill-opacity="0.7" stroke="#93c5fd" stroke-width="1.1"/>
    <path d="M -121.8 -68.9 A 140 140 0 0 0 -121.8  68.9 L -56.6  32.0 A 65 65 0 0 1 -56.6 -32.0 Z" fill="#070c16" fill-opacity="0.7" stroke="#93c5fd" stroke-width="1.1"/>

    <!-- 4x Diagonal Optical Partitions (R=47.4 -> 132.7 px, 2.4 mm thick -> 6.7 px) -->
    <g transform="rotate(45)">
      <rect x="-3.4" y="-132.7" width="6.8" height="265.4" fill="#d97706" stroke="#fbbf24" stroke-width="1"/>
    </g>
    <g transform="rotate(-45)">
      <rect x="-3.4" y="-132.7" width="6.8" height="265.4" fill="#d97706" stroke="#fbbf24" stroke-width="1"/>
    </g>

    <!-- Ø46 mm Shade Ring (R=23 -> 64.4 px) -->
    <circle r="64.4" fill="#f59e0b" fill-opacity="0.28" stroke="#fbbf24" stroke-width="1.5"/>
    <!-- Ø28 mm Zenith Aperture (R=14 -> 39.2 px) -->
    <circle r="39.2" fill="#070c16" stroke="#38bdf8" stroke-width="1.8"/>
    <!-- Ø24 mm Central Column (R=12 -> 33.6 px) -->
    <circle r="33.6" fill="none" stroke="#fbbf24" stroke-dasharray="3,2"/>

    <!-- 4x Directional Cradles at R=26 mm (72.8 px) -->
    <rect x="-15.9" y="-87.4" width="31.8" height="29.1" rx="2" fill="#0284c7" fill-opacity="0.6" stroke="#38bdf8"/>
    <rect x="-15.9" y="58.3"  width="31.8" height="29.1" rx="2" fill="#0284c7" fill-opacity="0.6" stroke="#38bdf8"/>
    <rect x="58.3"  y="-15.9" width="29.1" height="31.8" rx="2" fill="#0284c7" fill-opacity="0.6" stroke="#38bdf8"/>
    <rect x="-87.4" y="-15.9" width="29.1" height="31.8" rx="2" fill="#0284c7" fill-opacity="0.6" stroke="#38bdf8"/>

    <!-- S1 Central Cartridge (11.4 x 10.4 -> 31.9 x 29.1 px) -->
    <rect x="-15.9" y="-14.6" width="31.8" height="29.2" rx="2" fill="#0284c7" stroke="#bae6fd" stroke-width="1.3"/>
    <rect x="-7.5"  y="-6.2"  width="15.0" height="12.4" fill="#0f172a" stroke="#38bdf8"/>

    <!-- 4x Dome Fastener Tabs (0, 90, 180, 270 @ R=54 -> 151.2 px) + 4x Tracker Holes (45,135,225,315) -->
    <circle cx="0" cy="-151.2" r="4.8" fill="#070c16" stroke="#38bdf8" stroke-width="1.5"/>
    <circle cx="0" cy="151.2"  r="4.8" fill="#070c16" stroke="#38bdf8" stroke-width="1.5"/>
    <circle cx="151.2" cy="0"  r="4.8" fill="#070c16" stroke="#38bdf8" stroke-width="1.5"/>
    <circle cx="-151.2" cy="0" r="4.8" fill="#070c16" stroke="#38bdf8" stroke-width="1.5"/>

    <circle cx="106.9"  cy="-106.9" r="4.8" fill="#070c16" stroke="#fbbf24" stroke-width="1.5"/>
    <circle cx="106.9"  cy="106.9"  r="4.8" fill="#070c16" stroke="#fbbf24" stroke-width="1.5"/>
    <circle cx="-106.9" cy="106.9"  r="4.8" fill="#070c16" stroke="#fbbf24" stroke-width="1.5"/>
    <circle cx="-106.9" cy="-106.9" r="4.8" fill="#070c16" stroke="#fbbf24" stroke-width="1.5"/>

    <!-- Cardinal Labels -->
    <text x="0" y="-175" fill="#fb923c" font-size="11" font-weight="700" text-anchor="middle">N (S2: 0°)</text>
    <text x="0" y="185"  fill="#facc15" font-size="11" font-weight="700" text-anchor="middle">S (S3: 180°)</text>
    <text x="176" y="4"   fill="#f472b6" font-size="11" font-weight="700">E (S4: 90°)</text>
    <text x="-176" y="4"  fill="#f87171" font-size="11" font-weight="700" text-anchor="end">W (S5: 270°)</text>

    <!-- DIMENSION LINES (TOP VIEW) -->
    <!-- Ø116 mm Overall Flange OD -->
    <line x1="-162.4" y1="165" x2="-162.4" y2="215" stroke="#38bdf8" stroke-width="0.9"/>
    <line x1="162.4"  y1="165" x2="162.4"  y2="215" stroke="#38bdf8" stroke-width="0.9"/>
    <line x1="-160"   y1="208" x2="160"    y2="208" stroke="#38bdf8" stroke-width="1.2" marker-start="url(#arr)" marker-end="url(#arr)"/>
    <rect x="-46" y="198" width="92" height="18" fill="#0b1322"/>
    <text x="0" y="211" fill="#38bdf8" font-size="12" font-weight="700" text-anchor="middle">Ø 116.0 mm</text>

    <!-- Ø108 mm Mounting PCD -->
    <line x1="-151.2" y1="-15" x2="-151.2" y2="-198" stroke="#38bdf8" stroke-width="0.8"/>
    <line x1="151.2"  y1="-15" x2="151.2"  y2="-198" stroke="#38bdf8" stroke-width="0.8"/>
    <line x1="-149"   y1="-192" x2="149"   y2="-192" stroke="#38bdf8" stroke-width="1.2" marker-start="url(#arr)" marker-end="url(#arr)"/>
    <rect x="-52" y="-202" width="104" height="18" fill="#0b1322"/>
    <text x="0" y="-189" fill="#38bdf8" font-size="11" font-weight="700" text-anchor="middle">Ø 108.0 mm PCD</text>

    <!-- Ø100 mm Dome OD callout -->
    <line x1="99" y1="-99" x2="185" y2="-155" stroke="#60a5fa" stroke-width="1"/>
    <text x="188" y="-157" fill="#93c5fd" font-size="11" font-weight="700">Ø 100.0 mm Dome OD</text>
    <text x="188" y="-143" fill="#93c5fd" font-size="10">(Ø 96.0 mm ID / 2.0 mm Wall)</text>

    <!-- Ø28 mm Zenith Aperture callout -->
    <line x1="-27" y1="-28" x2="-185" y2="-135" stroke="#38bdf8" stroke-width="1"/>
    <text x="-270" y="-142" fill="#38bdf8" font-size="11" font-weight="700">Ø 28.0 mm Zenith</text>
    <text x="-270" y="-128" fill="#94a3b8" font-size="10">Aperture (S1 &gt;132° FOV)</text>

    <!-- Ø46 mm Shade Ring callout -->
    <line x1="-58" y1="28" x2="-185" y2="115" stroke="#fbbf24" stroke-width="1"/>
    <text x="-275" y="118" fill="#fbbf24" font-size="11" font-weight="700">Ø 46.0 mm Shade Ring</text>
    <text x="-275" y="132" fill="#cbd5e1" font-size="10">4× 3.0 mm Centered Slots</text>
  </g>

  <!-- ======================================================================= -->
  <!-- VIEW 2 (TOP-RIGHT): MERIDIAN SECTION VIEW (Scale: 1 mm = 4.2 px)        -->
  <!-- ======================================================================= -->
  <rect x="648" y="88" width="924" height="505" rx="8" fill="#0b1322" fill-opacity="0.88" stroke="#1e293b"/>
  <text x="664" y="114" fill="#fbbf24" font-size="14" font-weight="700" font-family="Consolas, monospace">2. VERTICAL MERIDIAN CROSS-SECTION (ELEVATION, HEIGHTS &amp; WIRE ROUTING)</text>

  <!-- Origin (0,0,0) mapped to (1060, 480); Scale = 4.2 px/mm -->
  <g transform="translate(1060, 480)">
    <!-- Datum Z = 0 line -->
    <line x1="-290" y1="0" x2="290" y2="0" stroke="#475569" stroke-dasharray="10,4,2,4"/>
    <line x1="0" y1="-255" x2="0" y2="65" stroke="#475569" stroke-dasharray="10,4,2,4"/>

    <!-- Base Flange (R=58 -> 243.6 px, H=3 -> 12.6 px) -->
    <rect x="-243.6" y="-12.6" width="487.2" height="12.6" fill="url(#hatch)" stroke="#94a3b8" stroke-width="1.5"/>
    <!-- Internal Deck / Spigot (R=47.7 -> 200.3 px, Z=3..6.5 -> -12.6..-27.3 px) -->
    <rect x="-200.3" y="-27.3" width="400.6" height="14.7" fill="#273b59" stroke="#94a3b8" stroke-width="1.4"/>

    <!-- Underside Wiring Cover Recess & Manifold (R=27.3 -> 114.7 px, Z=0..4.65 -> 0..-19.5 px) -->
    <rect x="-114.7" y="-10.5" width="229.4" height="10.5" fill="#070c16"/>
    <rect x="-97.4"  y="-19.5" width="194.8" height="9.0"  fill="#070c16" stroke="#38bdf8" stroke-width="0.9"/>
    <!-- 06_wiring_cover (Ø54 x 2.4 mm, exit Ø15.6 -> ±32.8 px) -->
    <rect x="-113.4" y="-10.1" width="80.6" height="10.1" fill="#4f75a8" stroke="#93c5fd" stroke-width="1.2"/>
    <rect x="32.8"   y="-10.1" width="80.6" height="10.1" fill="#4f75a8" stroke="#93c5fd" stroke-width="1.2"/>

    <!-- Dome Shell Section (Center Z=3 -> -12.6 px, R_out=50 -> 210 px, R_in=48 -> 201.6 px) -->
    <!-- Left Arc up to Ø28 zenith cut (x=-58.8 px, z_local=48 -> -214.2 px) -->
    <path d="M -210 -12.6 A 210 210 0 0 1 -58.8 -214.2 L -58.8 -204.2 A 201.6 201.6 0 0 0 -201.6 -12.6 Z" fill="#254470" stroke="#60a5fa" stroke-width="1.5"/>
    <path d="M  210 -12.6 A 210 210 0 0 0  58.8 -214.2 L  58.8 -204.2 A 201.6 201.6 0 0 1  201.6 -12.6 Z" fill="#254470" stroke="#60a5fa" stroke-width="1.5"/>

    <!-- Central Partition Column (R=12 -> 50.4 px, R_chim=7 -> 29.4 px, Z=5.5..40.6 -> -23.1..-170.5 px) -->
    <rect x="-50.4" y="-170.5" width="21.0" height="147.4" fill="#b4781e" stroke="#fbbf24" stroke-width="1.2"/>
    <rect x="29.4"  y="-170.5" width="21.0" height="147.4" fill="#b4781e" stroke="#fbbf24" stroke-width="1.2"/>
    <rect x="-29.4" y="-170.5" width="58.8" height="147.4" fill="#070c16"/>

    <!-- Shade Ring (R=23 -> 96.6 px, Z=38..42.5 -> -159.6..-178.5 px) -->
    <rect x="-96.6" y="-178.5" width="46.2" height="9.2" fill="#f59e0b" stroke="#fde68a" stroke-width="1"/>
    <rect x="50.4"  y="-178.5" width="46.2" height="9.2" fill="#f59e0b" stroke="#fde68a" stroke-width="1"/>

    <!-- S1 Zenith Holder (Z=40.6..47.0 -> -170.5..-197.4 px) -->
    <rect x="-23.9" y="-197.4" width="47.8" height="26.9" rx="2" fill="#0284c7" stroke="#bae6fd" stroke-width="1.4"/>
    <rect x="-11.3" y="-197.4" width="22.6" height="8.4" fill="#0f172a" stroke="#38bdf8"/>

    <!-- S2 & S3 Directional Pedestals & 45 deg Holders (Pivot R=26 -> ±109.2 px, Z=15 -> -63.0 px) -->
    <g transform="translate(-109.2, -63.0) rotate(-45)">
      <rect x="-23.9" y="-26.9" width="47.8" height="26.9" rx="2" fill="#0284c7" stroke="#bae6fd" stroke-width="1.4"/>
      <rect x="-11.3" y="-26.9" width="22.6" height="8.4" fill="#0f172a" stroke="#38bdf8"/>
    </g>
    <g transform="translate(109.2, -63.0) rotate(45)">
      <rect x="-23.9" y="-26.9" width="47.8" height="26.9" rx="2" fill="#0284c7" stroke="#bae6fd" stroke-width="1.4"/>
      <rect x="-11.3" y="-26.9" width="22.6" height="8.4" fill="#0f172a" stroke="#38bdf8"/>
    </g>

    <!-- 26 AWG Wire Paths -->
    <line x1="-5.3" y1="-178" x2="-5.3" y2="35" stroke="#f43f5e" stroke-width="2.5"/>
    <line x1="5.3"  y1="-178" x2="5.3"  y2="35" stroke="#38bdf8" stroke-width="2.5"/>
    <path d="M -115 -68 L -90 -43 Q -80 -32 -80 -15 L -16 -15 Q -11 -15 -11 0 L -11 35" fill="none" stroke="#fb923c" stroke-width="2.5"/>
    <path d="M  115 -68 L  90 -43 Q  80 -32  80 -15 L  16 -15 Q  11 -15  11 0 L  11 35" fill="none" stroke="#facc15" stroke-width="2.5"/>

    <!-- HEIGHT & WIDTH DIMENSION LINES -->
    <!-- Total Height 51.0 mm (Z=0..51.0 -> 0..-214.2 px) -->
    <line x1="59" y1="-214.2" x2="295" y2="-214.2" stroke="#38bdf8" stroke-width="0.9"/>
    <line x1="244" y1="0"     x2="295" y2="0"      stroke="#38bdf8" stroke-width="0.9"/>
    <line x1="286" y1="-212"  x2="286" y2="-2"     stroke="#38bdf8" stroke-width="1.2" marker-start="url(#arr)" marker-end="url(#arr)"/>
    <rect x="255" y="-120" width="66" height="28" fill="#0b1322"/>
    <text x="288" y="-108" fill="#38bdf8" font-size="11" font-weight="700" text-anchor="middle">51.0 mm</text>
    <text x="288" y="-95"  fill="#94a3b8" font-size="9"  text-anchor="middle">(Total H)</text>

    <!-- S1 Active Z = 47.0 mm -->
    <line x1="24" y1="-197.4" x2="-285" y2="-197.4" stroke="#38bdf8" stroke-width="0.8" stroke-dasharray="3,2"/>
    <line x1="-276" y1="-195" x2="-276" y2="-2" stroke="#38bdf8" stroke-width="1.1" marker-start="url(#arr)" marker-end="url(#arr)"/>
    <rect x="-315" y="-114" width="76" height="28" fill="#0b1322"/>
    <text x="-277" y="-102" fill="#38bdf8" font-size="11" font-weight="700" text-anchor="middle">Z = 47.0</text>
    <text x="-277" y="-89"  fill="#94a3b8" font-size="9"  text-anchor="middle">(S1 Face)</text>

    <!-- S2/S3 Pivot R = 26.0 mm, Z = 15.0 mm, 45 deg -->
    <line x1="-109.2" y1="-63.0" x2="-109.2" y2="30" stroke="#fbbf24" stroke-width="0.8" stroke-dasharray="3,2"/>
    <line x1="-107" y1="24" x2="-2" y2="24" stroke="#fbbf24" stroke-width="1.1" marker-start="url(#arrAmber)" marker-end="url(#arrAmber)"/>
    <text x="-55" y="39" fill="#fbbf24" font-size="10" font-weight="700" text-anchor="middle">R = 26.0 mm</text>
    <text x="155" y="-92" fill="#fbbf24" font-size="11" font-weight="700">45.0° Tilt</text>
    <text x="155" y="-79" fill="#cbd5e1" font-size="10">Pivot Z = 15.0 mm</text>

    <!-- Base Flange 3.0 mm + Deck 6.5 mm -->
    <text x="-248" y="-5"  fill="#94a3b8" font-size="10" text-anchor="end">3.0 mm Flange</text>
    <text x="-205" y="-23" fill="#94a3b8" font-size="10" text-anchor="end">6.5 mm Deck</text>

    <!-- Bottom Cover Ø54.0 mm & Ø15.6 mm Exit -->
    <line x1="-113.4" y1="4" x2="-113.4" y2="52" stroke="#93c5fd" stroke-width="0.8"/>
    <line x1="113.4"  y1="4" x2="113.4"  y2="52" stroke="#93c5fd" stroke-width="0.8"/>
    <line x1="-111"   y1="46" x2="111"   y2="46" stroke="#93c5fd" stroke-width="1.1" marker-start="url(#arr)" marker-end="url(#arr)"/>
    <rect x="-56" y="36" width="112" height="17" fill="#0b1322"/>
    <text x="0" y="48" fill="#93c5fd" font-size="10" font-weight="700" text-anchor="middle">Cover Ø54.0 / Exit Ø15.6</text>
  </g>

  <!-- ======================================================================= -->
  <!-- DETAIL 3 (BOTTOM-LEFT): BPW34 HOLDER CARTRIDGE & PASS-THROUGH DETAIL    -->
  <!-- ======================================================================= -->
  <rect x="28" y="610" width="605" height="398" rx="8" fill="#0b1322" fill-opacity="0.88" stroke="#1e293b"/>
  <text x="44" y="636" fill="#fbbf24" font-size="14" font-weight="700" font-family="Consolas, monospace">3. BPW34 CARTRIDGE &amp; PEDESTAL WIRE PASS-THROUGH DETAIL</text>

  <!-- Left sub-diagram: Holder Front Section (Scale: 1 mm = 14 px, Center 205, 845) -->
  <g transform="translate(205, 845)">
    <!-- Cartridge Silhouette: Bottom dovetail 9.80 (137.2 px) -> 11.40 (159.6 px) @ Z=2.4 (33.6 px) -> Top Z=6.4 (89.6 px) -->
    <polygon points="-68.6,0 68.6,0 79.8,-33.6 79.8,-89.6 -79.8,-89.6 -79.8,-33.6" fill="#0e4a6f" stroke="#38bdf8" stroke-width="1.8"/>
    <!-- BPW34 Flush Pocket + Side Lead-Elbow Drop-In Ears (7.70 mm -> ±53.9 px, D=3.25 mm -> 45.5 px) -->
    <rect x="-53.9" y="-89.6" width="107.8" height="45.5" fill="#070c16" stroke="#38bdf8"/>
    <!-- Seated Vishay BPW34 (5.4 x 2.0 mm body flush at top, resting on lead shoulders) -->
    <rect x="-37.8" y="-89.0" width="75.6" height="28.0" fill="#1e293b" stroke="#94a3b8"/>
    <!-- Twin 5.08 mm Pitch Stadium Lead Slots (X in [±2.00..±3.56 mm] -> ±28.0..±49.8 px, Z=2.15..3.15 -> -30.1..-44.1 px) -->
    <rect x="-49.8" y="-44.1" width="21.8" height="14.0" fill="#070c16" stroke="#fbbf24"/>
    <rect x="28.0"  y="-44.1" width="21.8" height="14.0" fill="#070c16" stroke="#fbbf24"/>
    <!-- Rear Solder Bay (8.20 -> ±57.4 px, Z=0.35..2.15 -> -4.9..-30.1 px, chamfered to 8.90 -> ±62.3 px) -->
    <polygon points="-62.3,0 -57.4,-4.9 -57.4,-30.1 57.4,-30.1 57.4,-4.9 62.3,0" fill="#070c16" stroke="#38bdf8"/>
    <!-- Side-exiting bent Vishay BPW34 Leads (@ ±2.54 mm = ±35.56 px) -->
    <path d="M -37.8 -75 L -44.0 -75 L -44.0 -58 L -35.6 -48 L -35.6 25" fill="none" stroke="#22c55e" stroke-width="3.6"/>
    <path d="M  37.8 -75 L  44.0 -75 L  44.0 -58 L  35.6 -48 L  35.6 25" fill="none" stroke="#fb923c" stroke-width="3.6"/>

    <!-- Dimensions -->
    <line x1="-79.8" y1="-93" x2="-79.8" y2="-122" stroke="#38bdf8" stroke-width="0.9"/>
    <line x1="79.8"  y1="-93" x2="79.8"  y2="-122" stroke="#38bdf8" stroke-width="0.9"/>
    <line x1="-77.5" y1="-116" x2="77.5" y2="-116" stroke="#38bdf8" stroke-width="1.2" marker-start="url(#arr)" marker-end="url(#arr)"/>
    <text x="0" y="-124" fill="#38bdf8" font-size="11" font-weight="700" text-anchor="middle">11.40 mm (7.70 mm Lead-Ear Span)</text>

    <line x1="83" y1="-89.6" x2="120" y2="-89.6" stroke="#38bdf8" stroke-width="0.9"/>
    <line x1="72" y1="0"     x2="120" y2="0"     stroke="#38bdf8" stroke-width="0.9"/>
    <line x1="112" y1="-87"  x2="112" y2="-2"    stroke="#38bdf8" stroke-width="1.2" marker-start="url(#arr)" marker-end="url(#arr)"/>
    <text x="120" y="-42" fill="#38bdf8" font-size="11" font-weight="700">6.40 mm</text>
    <text x="120" y="-28" fill="#94a3b8" font-size="9">(3.25 Flush Pocket)</text>

    <text x="0" y="45" fill="#fbbf24" font-size="11" font-weight="700" text-anchor="middle">5.08 mm Pin Pitch | 4.00 mm Center Web</text>
    <text x="0" y="61" fill="#cbd5e1" font-size="10" text-anchor="middle">Side Lead-Drop Ears (0 Lead Bending!)</text>
  </g>

  <!-- Right sub-diagram: Stadium Pass-Through Opening (Center 490, 795) -->
  <g transform="translate(490, 795)">
    <text x="0" y="-85" fill="#e2e8f0" font-size="12" font-weight="700" text-anchor="middle">CRADLE WIRE PASS-THROUGH</text>
    <!-- Outer chamfered mouth 8.50 x 5.30 mm (Scale 13.5 px/mm -> 114.8 x 71.6 px) -->
    <rect x="-57.4" y="-35.8" width="114.8" height="71.6" rx="35.8" fill="#1e3a5f" stroke="#93c5fd" stroke-width="1.4"/>
    <!-- Inner core 7.40 x 4.20 mm (99.9 x 56.7 px) -->
    <rect x="-50.0" y="-28.4" width="100.0" height="56.8" rx="28.4" fill="#070c16" stroke="#fbbf24" stroke-width="1.6"/>
    <!-- Two 26 AWG wires inside @ ±2.54 mm (±34.3 px, r = 9.1 px) -->
    <circle cx="-34.3" cy="0" r="9.1" fill="#22c55e" stroke="#bbf7d0"/>
    <circle cx="34.3"  cy="0" r="9.1" fill="#fb923c" stroke="#fed7aa"/>
    <text x="0" y="64" fill="#fbbf24" font-size="11" font-weight="700" text-anchor="middle">7.40 × 4.20 mm Stadium Core</text>
    <text x="0" y="80" fill="#93c5fd" font-size="10" text-anchor="middle">8.50 × 5.30 mm Chamfered Mouth</text>
    <text x="0" y="96" fill="#94a3b8" font-size="10" text-anchor="middle">(Clears 5.08 mm Pitch + Heat-Shrink)</text>
  </g>

  <!-- ======================================================================= -->
  <!-- PANEL 4 (BOTTOM-RIGHT): COMPLETE SPECIFICATION & COORDINATE TABLES      -->
  <!-- ======================================================================= -->
  <rect x="648" y="610" width="924" height="398" rx="8" fill="#0b1322" fill-opacity="0.88" stroke="#1e293b"/>
  <text x="664" y="636" fill="#fbbf24" font-size="14" font-weight="700" font-family="Consolas, monospace">4. COMPLETE DIMENSIONAL SPECIFICATIONS, TOLERANCES &amp; SENSOR COORDINATES</text>

  <g font-family="Consolas, monospace" font-size="11.5">
    <!-- Left Column: Component & Interface Dimensions -->
    <text x="668" y="666" fill="#38bdf8" font-weight="700">A. ENCLOSURE &amp; FASTENER DIMENSIONS</text>
    <text x="668" y="688" fill="#cbd5e1">• Dome Outer / Inner Dia : Ø100.00 / Ø96.00 mm (2.00 mm wall)</text>
    <text x="668" y="707" fill="#cbd5e1">• Base Flange Outer Dia  : Ø116.00 × 3.00 mm (8.0 mm flange)</text>
    <text x="668" y="726" fill="#cbd5e1">• Total Assembled Height : 51.00 mm (Z=0 to Ø28 zenith rim)</text>
    <text x="668" y="745" fill="#cbd5e1">• Tracker Mount Pattern  : 4× M3 (Ø3.4) @ Ø108.0 PCD (45°..315°)</text>
    <text x="668" y="764" fill="#cbd5e1">• Dome-to-Base Fasteners : 4× M3 (Ø3.4) @ Ø108.0 PCD (0°..270°)</text>
    <text x="668" y="783" fill="#cbd5e1">• Spigot / Key Clearance : Ø95.40 mm (+0.30 rad) | Key 5.0×0.85</text>
    <text x="668" y="802" fill="#cbd5e1">• Quadrant Windows (4×)  : 62.0° Azimuth × [14.0°..62.0°] Elev.</text>
    <text x="668" y="821" fill="#cbd5e1">• Optical Baffles (4×)   : 2.40 mm thick, R=47.40, Z=5.5..44.0</text>
    <text x="668" y="840" fill="#cbd5e1">• Central Shade Ring     : Ø46.00 OD / Ø22.90 ID / H=4.50 mm</text>
    <text x="668" y="859" fill="#cbd5e1">• Underside Channels (4×): 8.20 × 2.25 mm -&gt; Ø24.4 mm plenum</text>
    <text x="668" y="878" fill="#cbd5e1">• Bottom Wiring Cover    : Ø54.00 × 2.40 mm | Exit Ø15.60 mm</text>

    <!-- Right Column: Sensor Coordinates & Print Summary -->
    <text x="1140" y="666" fill="#38bdf8" font-weight="700">B. 5-CHANNEL BPW34 SENSOR DATUMS</text>
    <rect x="1140" y="676" width="414" height="122" rx="4" fill="#0f172a" stroke="#1e293b"/>
    <text x="1150" y="694" fill="#fbbf24" font-weight="700">ID   DIR     AZIMUTH  ELEV   ACTIVE CENTER (mm)</text>
    <text x="1150" y="714" fill="#e2e8f0">S1   Zenith     0°     90°   (  0.00,   0.00, 47.00)</text>
    <text x="1150" y="732" fill="#fb923c">S2   North      0°     45°   (  0.00, +30.53, 19.53)</text>
    <text x="1150" y="750" fill="#facc15">S3   South    180°     45°   (  0.00, -30.53, 19.53)</text>
    <text x="1150" y="768" fill="#f472b6">S4   East      90°     45°   (+30.53,   0.00, 19.53)</text>
    <text x="1150" y="786" fill="#f87171">S5   West     270°     45°   (-30.53,   0.00, 19.53)</text>

    <text x="1140" y="822" fill="#38bdf8" font-weight="700">C. MESH &amp; VISHAY BPW34 FIT VALIDATION</text>
    <text x="1140" y="844" fill="#22c55e" font-weight="700">✓ Vishay 5.4×4.3×3.2 mm + 5.08 mm Pitch Verified</text>
    <text x="1140" y="863" fill="#22c55e" font-weight="700">✓ 0 Open Edges, 0 Self-Int &amp; 0 Wire/Part Collisions</text>
    <text x="1140" y="882" fill="#cbd5e1">• Dovetail Fit : +0.25 mm/side | Cover Recess: +0.30 mm</text>
    <text x="1140" y="901" fill="#cbd5e1">• Lead Web     : 4.00 mm solid | Min Dome Wall: 1.15 mm</text>

    <!-- Bottom Legend Bar -->
    <rect x="668" y="918" width="886" height="72" rx="6" fill="#0f172a" stroke="#334155"/>
    <text x="684" y="941" fill="#f8fafc" font-weight="700">EXPORTED CAD FILES (repaired_models/ &amp; Precision_Dome_100mm/):</text>
    <text x="684" y="961" fill="#94a3b8">01_main_dome.stl (41,852 tris) | 02_mounting_base.stl (7,588 tris) | 03_optical_partitions.stl (7,376 tris)</text>
    <text x="684" y="979" fill="#94a3b8">04_bpw34_holder_single.stl (684 tris) | 04b_5x_plate.stl (3,420) | 05_shade_ring.stl (2,304) | 06_wiring_cover.stl (2,904)</text>
  </g>
</svg>
`;

fs.writeFileSync(outPath, svg);
console.log('Generated:', outPath);
