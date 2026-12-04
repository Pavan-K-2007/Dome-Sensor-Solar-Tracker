# Light-Adaptive Solar Panel System: Dome Sensor Solar Tracker
> **Theme:** IoT and Embedded Systems  
> **Track:** Solar Tracking & Renewable Energy Automation

---

## 📌 Project Overview

Conventional solar tracking systems often suffer from significant limitations:
- **Fixed solar panels** lose substantial solar energy because they remain static while the sun moves across the sky.
- **Astronomical/Clock-based trackers** follow theoretical solar coordinates regardless of local cloud cover, often pointing towards dark clouds when diffuse reflection is brighter elsewhere.
- **Individual LDR trackers** require individual photoresistors on every panel, increasing wiring complexity, bill of materials, and failure rates (LDRs also exhibit heavy thermal drift).

This project presents a **central 5-photodiode Dome Light Sensor** that determines the real-time direction of peak illumination to intelligently steer a solar panel array with minimal motor hunting.

---

## 🏗 System Architecture

```
[ 5 BPW34 Photodiodes ] 
  (Hemispherical Dome: Top, N, E, S, W)
             │ (Photocurrent, µA)
             ▼
[ 2× MCP6004 Quad Op-Amps ] 
  (Transimpedance Amplifier: 4.7 kΩ ∥ 100 pF)
             │ (Voltage 0 – 3.3V)
             ▼
[ ESP32 DevKit V1 (ADC1) ] 
  (16× Oversampling @ 20 Hz)
             │ (USB Serial / WebSocket: 115200 baud)
             ▼
[ Interactive 3D Web Dashboard ] 
  (Least-Squares Direction Vector + East-West Error + Tilt Preview)
```

---

## ⚡ Circuit & Hardware Specifications

### 1. Sensing Element
- **Photodiodes:** 5× **BPW34** Silicon PIN Photodiodes with high sensitivity and linear response.
- **Arrangement:** Hemispherical arrangement:
  - `S1 Top`: Azimuth $0^\circ$, Elevation $90^\circ$ (Zenith)
  - `S2 North`: Azimuth $0^\circ$, Elevation $55^\circ$
  - `S3 East`: Azimuth $90^\circ$, Elevation $55^\circ$
  - `S4 South`: Azimuth $180^\circ$, Elevation $55^\circ$
  - `S5 West`: Azimuth $270^\circ$, Elevation $55^\circ$

### 2. Transimpedance Amplifier Stage
- **Op-Amps:** 2× **MCP6004** Rail-to-Rail I/O quad op-amps powered from the ESP32 3.3V rail.
- **Gain:** Transimpedance feedback resistance $R_f = 4.7\text{ k}\Omega$ with $C_f = 100\text{ pF}$ filter capacitor.
- **Gain Multiplication:** Yields $\sim 47\times$ higher voltage output compared to passive $100\ \Omega$ shunt measurement ($40\text{ mV}$ in ambient room light, $70\text{ mV}$ with torch test).
- **Decoupling:** $100\text{ nF}$ decoupling capacitor placed across Pins 4 ($V_{DD}$) and 11 ($V_{SS}$) of each chip.

### 3. ESP32 Pin Allocation (ADC1)
ADC1 pins are used so analog conversions remain active even with Wi-Fi / Bluetooth enabled:
| Sensor Channel | Dome Orientation | Op-Amp Pin | ESP32 GPIO |
|---|---|---|---|
| **Sensor 1** | Top (Zenith) | U1 Pin 1 | **GPIO 36 (VP)** |
| **Sensor 2** | North | U1 Pin 7 | **GPIO 39 (VN)** |
| **Sensor 3** | East | U1 Pin 8 | **GPIO 34** |
| **Sensor 4** | South | U1 Pin 14 | **GPIO 35** |
| **Sensor 5** | West | U2 Pin 1 | **GPIO 32** |

---

## 🧮 Mathematical Modeling & Tracking Logic

### 1. 3D Light Vector Estimation (Least Squares)
Under a diffuser, photodiode response follows Lambert's cosine law:
$$R_i \approx \mathbf{S}_i \cdot \mathbf{L}$$
where $\mathbf{S}_i$ is the known unit normal of sensor $i$ and $\mathbf{L} = [L_x, L_y, L_z]^T$ is the unknown light direction vector.
To prevent top-zenith bias (which occurs with standard weighted averages), the dashboard formulates a least-squares normal equation over active sensors ($k \ge 3$):
$$\mathbf{A} = \sum_{i \in \text{active}} \mathbf{S}_i \mathbf{S}_i^T, \quad \mathbf{b} = \sum_{i \in \text{active}} R_i \mathbf{S}_i$$
$$\mathbf{L} = \mathbf{A}^{-1} \mathbf{b}$$
Azimuth ($\theta$) and Elevation ($\phi$) are derived from the normalized vector $\mathbf{\hat{L}}$:
$$\theta = \left(\text{atan2}(\hat{L}_x, \hat{L}_z) \times \frac{180}{\pi} + 360\right) \bmod 360^\circ$$
$$\phi = \arcsin(\hat{L}_y) \times \frac{180}{\pi}$$

### 2. East-West Tracking Error & Deadband
Single-axis tracking computes normalized differential illumination:
$$\text{Error}_{EW} = \frac{E - W}{E + W}$$
- **Threshold / Deadband:** If $|\text{Error}_{EW}| < 0.05$, the system status is set to `HOLD` to eliminate continuous mechanical oscillation (hunting).
- **Direction:** If $\text{Error}_{EW} > +0.05$, tilt toward East; if $\text{Error}_{EW} < -0.05$, tilt toward West.

### 3. Diffuse Sky (Cloudy) Detection
The 4 perimeter sensors ($S_2, S_3, S_4, S_5$) are evaluated for uniformity:
$$\text{Spread} = \frac{\max(S_\text{ring}) - \min(S_\text{ring})}{\max(S_\text{ring})}$$
If $\text{Spread} < 0.20$, light is diffuse (cloudy). The tracker stows the solar panel **flat** to maximize isotropic diffuse radiation capture and prevent parasitic motor consumption.

---

## 💻 Dashboard Features (`index.html`)

- **3D Celestial Dome Canvas:** Real-time projection of celestial hemisphere with azimuth indicators ($0^\circ, 90^\circ, 180^\circ, 270^\circ$).
- **Web Serial API Integration:** Directly streams live sensor readings from the ESP32 over USB serial in Chromium browsers (Chrome/Edge) without needing local intermediary servers.
- **WebSocket Fallback:** Network telemetry support over Wi-Fi (`ws://<ESP32_IP>:81`).
- **Live HUD Metrics:**
  - Sun Azimuth & Elevation angles
  - Normalized East-West Error
  - Sky Condition Classifier: `Dark` | `Direct light` | `Diffuse (cloudy)`
  - Decision Preview: `toward East` | `toward West` | `near flat (cloudy)` | `hold (inside deadband)`
  - Individual sensor bar indicators and raw ADC counts.
- **Calibration Utilities:** Single-click Dark Offset Zeroing (`Zero (dark)`) with persistent browser `localStorage`.
- **Demo Mode:** Built-in simulation of sun orbit for UI testing without physical hardware connected.

---

## 🚀 How to Run

1. **Flash ESP32 Firmware:**
   - Open `dome_sensor_5_esp32.ino` in Arduino IDE or PlatformIO.
   - Select `ESP32 Dev Module`, compile, and flash to your board at 115200 baud.
2. **Launch Dashboard:**
   - Open `index.html` in Google Chrome or Microsoft Edge.
   - Click **USB Serial** and select the ESP32 COM port.
   - (Optional) Click **Demo** to preview dynamic orbital tracking without hardware.

---

## 🖨 3D Printable Enclosure (9 Sensors)

A custom hollow hemispherical dome model has been designed for 3D printing, featuring receptacles for **9 photodiodes** (BPW34 / 5mm PIN sensors):

- **Model Files:**
  - `dome_sensor_9.stl` – Pre-generated slice-ready binary STL mesh (128k+ triangles).
  - `dome_sensor_9.scad` – Fully parametric OpenSCAD source code.
  - `view_3d_dome.html` – Interactive in-browser 3D CAD preview with dimensions and STL download.
  - `generate_stl.js` – Standalone Node.js SDF generator script.

### 📐 Mechanical Specifications
| Parameter | Value | Notes |
|---|---|---|
| **Outer Diameter** | 70.0 mm | Compact spherical hemisphere |
| **Wall Thickness** | 3.2 mm | Rigid structural shell |
| **Inner Cavity** | 63.6 mm | Roomy internal wiring chamber |
| **Mounting Flange** | 88.0 mm dia, 3.5 mm thick | Base mounting rim |
| **Mounting Bolts** | 4× M3 holes on 78 mm PCD | Standard M3 chassis mount |
| **Bottom Cable Port** | Ø 28.0 mm | Central opening for sensor wire bundle |
| **Photodiode Port** | Ø 6.4 mm through-aperture | Accommodates light & leads |
| **Sensor Recess** | 5.6 mm × 4.6 mm × 1.8 mm | Flush pocket seat for BPW34 |

### 🧭 9-Sensor Coordinate Layout
| Sensor | Orientation | Azimuth ($\theta$) | Elevation ($\phi$) | Role |
|---|---|---|---|---|
| **S1** | Zenith (Top) | $0^\circ$ | $90^\circ$ | Noon / Overhead sun |
| **S2** | North | $0^\circ$ | $60^\circ$ | Upper hemisphere tracking |
| **S3** | East | $90^\circ$ | $60^\circ$ | Morning tracking |
| **S4** | South | $180^\circ$ | $60^\circ$ | Upper hemisphere tracking |
| **S5** | West | $270^\circ$ | $60^\circ$ | Afternoon tracking |
| **S6** | North-East | $45^\circ$ | $30^\circ$ | Low-angle morning transition |
| **S7** | South-East | $135^\circ$ | $30^\circ$ | Horizon morning sunrise capture |
| **S8** | South-West | $225^\circ$ | $30^\circ$ | Horizon evening sunset capture |
| **S9** | North-West | $315^\circ$ | $30^\circ$ | Low-angle evening transition |

### 🛠 Recommended 3D Printing Slicer Settings
- **Print Orientation:** Flat base facing down on build plate (0° overhang, completely stable).
- **Supports:** **None required** (self-supporting dome curvature and sensor holes).
- **Material:** PETG or ASA (recommended for outdoor UV/weather resistance) or PLA (for indoor prototypes).
- **Layer Height:** `0.20 mm` (or `0.16 mm` for ultra-smooth dome finish).
- **Perimeters / Walls:** `3 to 4 walls` (ensures the 3.2 mm shell is nearly 100% solid plastic).
- **Infill:** `20% - 30% Gyroid` or `Grid`.

---

## 🌐 Multi-Dome Solar Farm Digital Twin (`solar_farm.html`)

A standalone utility-scale SCADA simulator (`solar_farm.html`) models an entire **151.2 kWp solar farm (36 tracker tables across 4 quadrants)** governed by **4× 9-Photodiode Dome Sensor Masts** (`DOME-A` through `DOME-D`):

- **Phase 1 — 3D Isometric Plant Digital Twin:** 36 animated single-axis solar tables with real-time solar shadow casting, solar trajectory arc (`06:00`–`18:30`), and smooth Orbit/Pan/Zoom camera.
- **Phase 2 — Multi-Node Hardware & Polar Telemetry:** Bind **1 to 4 physical ESP32 Dome Sensors** over Web Serial to individual farm zones, or use **Mirror 1 ESP32 → Farm** to propagate a single hardware prototype across all 4 zones with spatial cloud attenuation.
- **Phase 3 — Cloud Transients, Backtracking & Consensus:** Drifting cloud cells trigger localized `FLAT STOW` in shaded quadrants while sunlit quadrants keep tracking; **NREL row-to-row backtracking** ($\text{GCR} = 0.48$) prevents low-sun self-shading; **1-click Sensor Fault injection** demonstrates neighbor-dome consensus failover.
- **Phase 4 — 3-Way Net Energy & Motor Wear Ledger:** Real-time kW chart and cumulative kWh comparison between **Adaptive Multi-Dome**, **Astronomical Clock Tracker**, and **Fixed-Tilt** arrays, accounting for actuator motor power saved via deadband holding and cloud stow.

---

## 🏗 Interactive Solar Farm Sandbox Builder (`solar_farm_builder.html`)

An interactive grid-based simulator (`solar_farm_builder.html`) where anyone can design and test custom solar plant layouts on an `8×8`, `12×12`, or `16×16` grid:

- **Click & Drag Grid Construction:** Paint **Solar Tracker Panels (`4.2 kWp`)**, **9-Channel Dome Sensor Masts**, and **Tall Shading Obstacles** (trees/pylons) in either **3D Isometric** or **2D Top-Down Blueprint** view.
- **Automatic Voronoi Master–Slave Zone Linking:** Every placed panel automatically links to its nearest Dome Sensor with color-coded zone tiles and control tethers (or remains fixed at `0°` if no Dome Sensor is placed).
- **Dynamic Row-Spacing & Obstacle Shadow Physics:** Placing panels on adjacent East–West cells introduces real row-to-row shading unless **Row Backtracking** is enabled; placing obstacles casts 3D solar shadows across neighboring cells and sensors.
- **Live Master–Slave Design Advisor:** Evaluates your sensor-to-panel ratio (`1:N`), cloud resilience, and peer-consensus failover readiness in real time.

---

## ⚙️ Dual-Axis Stacked Servo Firmware (`dome_servo_r4_wifi.ino`)

Drives two stacked `180°` pan-tilt servos via a **PCA9685 (`0x40`)** on an **Arduino UNO R4 WiFi**, linked to the **ESP32 Dome Sensor**:

- `dome_servo_r4_wifi.ino` — Runs on **Arduino UNO R4 WiFi**: solves 3D Least-Squares sun direction, maps full $360^\circ$ sky dome onto stacked Base (`Ch 0`, `0–180°`) + Tilt (`Ch 1`, `0–180°`, `90° = flat zenith`) servos with `3°` anti-hunting deadband, cloudy-sky flat stow, darkness hold, and instant manual jumper override on Pins `2, 3, 4, 5`.
- `dome_sensor_esp32_to_r4.ino` — Optional companion ESP32 sketch that keeps streaming `S1..S5` over USB to the web dashboard while simultaneously forwarding to the UNO R4 WiFi over `GPIO 17 (TX2) -> R4 Pin 0 (RX)` (or wireless Wi-Fi UDP when `USE_WIFI_UDP 1`).

---

## 🔬 5-Channel BPW34 Optical-Isolation Dome Package (`dome_sensor_5_bpw34.scad`)

A dedicated two-part FDM mechanical design tailored specifically for **five Vishay BPW34 photodiodes** (`S1 Zenith` + `S2..S5 Cardinal N/E/S/W` at `50°` elevation) with **4× Cross-Shaped Opaque Optical Partitions**:

- `dome_sensor_5_bpw34.scad` — Parametric OpenSCAD source (`render_mode = "assembled" | "exploded" | "dome_only" | "base_only" | "cross_section"`).
- `dome_sensor_5_dome.stl` — Part 1: Main `Ø68 mm` hemispherical dome with recessed optical bays, `+8.5 mm` proud cross-baffles (leaving `S1` 100% unobstructed), and zero-lead-bend rear-insertion BPW34 pockets.
- `dome_sensor_5_base.stl` — Part 2: Removable `Ø84 mm` circular mounting base with keyed concentric light-trap spigot, `4× M3` panel mounting holes (`Ø74 mm` PCD), `3× M3` retention screw holes, and `Ø18 mm` center + South radial cable channels.
- `dome_sensor_5_engineering.html` — Interactive 3D assembled/exploded CAD viewer with direct STL/SCAD downloads.

---

## 🎯 Precision Ø100 mm Modular 5-BPW34 Instrument Dome (`Precision_Dome_100mm/`)

Research-grade 6-part modular FDM assembly (`Ø100 × 50 mm` true hemisphere, `2.0 mm` wall, `Ø116 mm` base flange) designed for `S1 Top (90°)` + `S2 North`, `S3 South`, `S4 East`, `S5 West` (`45°` elevation):

- `Precision_Dome_100mm/precision_dome_5ch.scad` — Complete 10-module parametric OpenSCAD source.
- `Precision_Dome_100mm/stl/` — 7 individually exported & validated binary STLs (`01_main_dome.stl`, `02_mounting_base.stl`, `03_optical_partitions.stl`, `04_bpw34_holder_single.stl`, `04b_bpw34_holders_5x_plate.stl`, `05_central_shade_ring.stl`, `06_wiring_cover.stl`).
- `Precision_Dome_100mm/cad_viewer.html` — Interactive 6-part 3D CAD viewer with Explode slider, Cutaway, and Shade Ring OD tuning.
- `Precision_Dome_100mm/ASSEMBLY_AND_VALIDATION.md` — Full print tolerances, wiring/strain-relief procedure, and Section 10 validation results.
