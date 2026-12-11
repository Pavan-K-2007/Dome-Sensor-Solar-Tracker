/*
  =============================================================================
  DOME SENSOR + WEB MANUAL DUAL-SERVO CONTROLLER — ARDUINO UNO R4 WIFI
  =============================================================================
  - Hosts Wi-Fi Hotspot "DomeTracker_R4" (password: "solar1234", IP: 192.168.4.1)
  - Receives from ESP32 over UDP (port 4210), USB Serial, OR Direct Wi-Fi HTTP:
      * Sensor stream:  S1,S2,S3,S4,S5   -> Automatic 3D Solar Tracking
      * Web Manual cmd: CMD:MANUAL,b,t   -> Moves Base to b (0..180), Tilt to t (0..180)
      * Web Auto cmd:   CMD:AUTO         -> Resumes automatic Dome-Sensor tracking
      * Direct HTTP:    http://192.168.4.1/cmd?m=manual&b=90&t=90 (if Wi-Fi Direct checked)
  - Physical jumper wires on Pins 2, 3, 4, 5 still override anytime!
  =============================================================================
*/

#include <Wire.h>
#include <Adafruit_PWMServoDriver.h>
#include <WiFiS3.h>
#include <WiFiUdp.h>
#include <EEPROM.h>

const char* AP_SSID = "DomeTracker_R4";
const char* AP_PASS = "solar1234";
const unsigned int UDP_PORT = 4210;

// Default tracking mode (can also be switched live from the web dashboard via CMD:SERVOCFG):
// 0 = Stationary Dome (3D Least-Squares Sun Vector -> Exact Pan/Tilt Pointing)
// 1 = Dome Mounted ON the Moving Upper Panel (Closed-loop differential nulling)
uint8_t trackingMode = 0;

WiFiUDP udp;
WiFiServer httpServer(80);
Adafruit_PWMServoDriver pwm(0x40);

// Manual jumper-wire inputs
const int BASE_LEFT  = 2;
const int BASE_RIGHT = 3;
const int TILT_UP    = 4;
const int TILT_DOWN  = 5;

// PCA9685 servo channels
const int BASE_SERVO = 0;  // Bottom servo: left/right (Azimuth: 0=Left/West, 90=Front/North, 180=Right/East)
const int TILT_SERVO = 1;  // Upper servo:  up/down    (Elevation: 90=Flat Zenith, >90=Tilt Front, <90=Tilt Rear)

// Servo pulse range in microseconds
const int SERVO_MIN_US = 600;
const int SERVO_MAX_US = 2400;

// Safe mechanical rotation caps around 90-deg center (configurable live via CMD:SERVOLIM & saved in EEPROM)
// Default: Base +/-65 deg [25..155] (prevents gear end-stop slam/wire twist),
//          Tilt +/-45 deg [45..135] (prevents panel frame hitting lower servo bracket).
int maxBaseSwing   = 90; // Base cap removed: full 0..180 deg travel
int maxTiltSwing   = 45;
int BASE_MIN_ANGLE = 90 - maxBaseSwing; // 0 deg
int BASE_MAX_ANGLE = 90 + maxBaseSwing; // 180 deg
int TILT_MIN_ANGLE = 90 - maxTiltSwing; // 45 deg
int TILT_MAX_ANGLE = 90 + maxTiltSwing; // 135 deg

// Hardware Servo Direction Alignment (configurable live from Website & persisted in EEPROM):
// - Standard upright hobby servos rotate CCW as pulse increases (600->2400 us), whereas compass
//   azimuth (N 0 -> E 90 -> S 180 -> W 270) increases CW. Setting invertBase = true makes logical
//   baseAngle (0=Left/West, 90=Center/North, 180=Right/East) rotate CW on an upright servo!
bool  invertBase     = true;
bool  invertTilt     = false;
float servoForwardAz = 0.0f;   // Dome compass azimuth (deg) that the tracker faces at Base=90, Tilt>90
bool  inRearHemisphere = false; // Hysteresis state preventing 180-deg base flips near East/West (90/270 deg)

// Servo state
int baseAngle = 90;
int tiltAngle = 90;
int targetBaseAngle = 90;
int targetTiltAngle = 90;

// Website Manual Mode state
bool webManualMode = false;
int webTargetBase  = 90;
int webTargetTilt  = 90;

// Movement settings
const int STEP_SIZE     = 2;                    // Auto & jumper step size
const int WEB_STEP_SIZE = 6;                    // Snappy step for website sliders & D-pad
const int ANGLE_DEADBAND = 2;
const unsigned long MOVE_INTERVAL_MS  = 25;
const unsigned long MANUAL_HOLD_MS    = 1500;
const unsigned long SENSOR_TIMEOUT_MS = 3500;

unsigned long lastMoveTime   = 0;
unsigned long lastManualTime = 0;
unsigned long lastSensorTime = 0;

// Dome Sensor Geometry & Calibration
const int MAX_SENSORS = 9;
const float ADC_FULL_SCALE   = 4095.0f;
const float MIN_LIGHT_THR    = 0.008f;          // ~33 ADC counts so indoor 4.7k BPW34 signals track cleanly
const float CLOUD_SPREAD_THR = 0.20f;
const float EMA_ALPHA        = 0.28f;

float SENSOR_AZ_EL[MAX_SENSORS][2] = {
  {  0.0f, 90.0f}, // Slot 0: Top (Zenith)
  {  0.0f, 30.0f}, // Slot 1: North (inclined 30 deg above horizontal)
  { 90.0f, 30.0f}, // Slot 2: East
  {180.0f, 30.0f}, // Slot 3: South
  {270.0f, 30.0f}, // Slot 4: West
  { 45.0f, 30.0f}, // S6 NE
  {135.0f, 30.0f}, // S7 SE
  {225.0f, 30.0f}, // S8 SW
  {315.0f, 30.0f}  // S9 NW
};

// Maps logical direction slot [Top, North, East, South, West] -> physical ESP32 ADC index (0..4)
uint8_t channelMap[5] = {0, 1, 2, 3, 4};

struct StoredCal {
  uint32_t magic;
  uint8_t  chMap[5];
  float    azEl[5][2];
  float    gain[5];
};
const uint32_t CAL_EEPROM_MAGIC = 0x444F4D35UL; // "DOM5"

float sensorNormals[MAX_SENSORS][3];
float sensorGain[MAX_SENSORS]   = {1, 1, 1, 1, 1, 1, 1, 1, 1};
float sensorOffset[MAX_SENSORS] = {0, 0, 0, 0, 0, 0, 0, 0, 0};
float smVal[MAX_SENSORS]        = {0};
int activeSensorCount = 5;
bool hasSensorLock = false;
bool pcaReady = false;
bool udpReboundOnce = false;
String usbBuf = "";
String uart1Buf = "";
unsigned long udpRxCount = 0;
unsigned long serialRxCount = 0;
unsigned long lastStatPrintMs = 0;
unsigned long lastUdpAckMs = 0;

void rebuildSensorNormals() {
  for (int i = 0; i < MAX_SENSORS; i++) {
    float az = SENSOR_AZ_EL[i][0] * (PI / 180.0f);
    float el = SENSOR_AZ_EL[i][1] * (PI / 180.0f);
    sensorNormals[i][0] = cosf(el) * sinf(az);
    sensorNormals[i][1] = sinf(el);
    sensorNormals[i][2] = cosf(el) * cosf(az);
  }
}

void saveCalToEEPROM() {
  StoredCal sc;
  sc.magic = CAL_EEPROM_MAGIC;
  for (int i = 0; i < 5; i++) {
    sc.chMap[i]   = channelMap[i];
    sc.azEl[i][0] = SENSOR_AZ_EL[i][0];
    sc.azEl[i][1] = SENSOR_AZ_EL[i][1];
    sc.gain[i]    = sensorGain[i];
  }
  EEPROM.put(0, sc);
}

void loadCalFromEEPROM() {
  StoredCal sc;
  EEPROM.get(0, sc);
  if (sc.magic != CAL_EEPROM_MAGIC) return;
  for (int i = 0; i < 5; i++) {
    if (sc.chMap[i] >= 5) return;
    if (isnan(sc.azEl[i][0]) || isnan(sc.azEl[i][1]) || isnan(sc.gain[i])) return;
  }
  for (int i = 0; i < 5; i++) {
    channelMap[i]      = sc.chMap[i];
    SENSOR_AZ_EL[i][0] = sc.azEl[i][0];
    SENSOR_AZ_EL[i][1] = sc.azEl[i][1];
    sensorGain[i]      = constrain(sc.gain[i], 0.2f, 4.0f);
  }
  rebuildSensorNormals();
  Serial.println("[CAL] Loaded saved sensor direction calibration from EEPROM.");
}

void applyServoSwingCaps(int bSwing, int tSwing) {
  maxBaseSwing   = 90; // Base rotation uncapped (bSwing ignored; saved EEPROM value too)
  maxTiltSwing   = constrain(tSwing, 15, 60); // Hard max +/-60 deg ([30..150]) so tilt never hits 0/180 deg!
  BASE_MIN_ANGLE = 90 - maxBaseSwing;
  BASE_MAX_ANGLE = 90 + maxBaseSwing;
  TILT_MIN_ANGLE = 90 - maxTiltSwing;
  TILT_MAX_ANGLE = 90 + maxTiltSwing;
  baseAngle       = constrain(baseAngle, BASE_MIN_ANGLE, BASE_MAX_ANGLE);
  tiltAngle       = constrain(tiltAngle, TILT_MIN_ANGLE, TILT_MAX_ANGLE);
  targetBaseAngle = constrain(targetBaseAngle, BASE_MIN_ANGLE, BASE_MAX_ANGLE);
  targetTiltAngle = constrain(targetTiltAngle, TILT_MIN_ANGLE, TILT_MAX_ANGLE);
  webTargetBase   = constrain(webTargetBase, BASE_MIN_ANGLE, BASE_MAX_ANGLE);
  webTargetTilt   = constrain(webTargetTilt, TILT_MIN_ANGLE, TILT_MAX_ANGLE);
}

struct StoredServoCfg {
  uint32_t magic;
  uint8_t  invBase, invTilt, mode, maxBase;
  uint8_t  maxTilt, pad1, pad2, pad3;
  float    forwardAz;
};
const uint32_t SERVO_EEPROM_MAGIC = 0x53525632UL; // "SRV2"
const int SERVO_EEPROM_ADDR = 128;

void saveServoCfgToEEPROM() {
  StoredServoCfg sc;
  sc.magic = SERVO_EEPROM_MAGIC;
  sc.invBase = invertBase; sc.invTilt = invertTilt; sc.mode = trackingMode;
  sc.maxBase = (uint8_t)maxBaseSwing;
  sc.maxTilt = (uint8_t)maxTiltSwing;
  sc.pad1 = sc.pad2 = sc.pad3 = 0;
  sc.forwardAz = servoForwardAz;
  EEPROM.put(SERVO_EEPROM_ADDR, sc);
}

void loadServoCfgFromEEPROM() {
  StoredServoCfg sc;
  EEPROM.get(SERVO_EEPROM_ADDR, sc);
  if (sc.magic != SERVO_EEPROM_MAGIC || isnan(sc.forwardAz)) return;
  invertBase = sc.invBase != 0;
  invertTilt = sc.invTilt != 0;
  trackingMode = sc.mode ? 1 : 0;
  servoForwardAz = sc.forwardAz;
  applyServoSwingCaps(sc.maxBase, sc.maxTilt);
  Serial.println("[SERVO] Loaded saved servo direction & rotation caps from EEPROM.");
}

int pulseToTicks(int pulseUs) {
  return (int)((pulseUs * 4096.0f) / 20000.0f);
}

void moveServo(int channel, int angle) {
  if (channel == BASE_SERVO) angle = constrain(angle, BASE_MIN_ANGLE, BASE_MAX_ANGLE);
  else if (channel == TILT_SERVO) angle = constrain(angle, TILT_MIN_ANGLE, TILT_MAX_ANGLE);
  else angle = constrain(angle, 0, 180);

  if (!pcaReady) return;

  int hwAngle = angle;
  if (channel == BASE_SERVO && invertBase) hwAngle = 180 - angle;
  if (channel == TILT_SERVO && invertTilt) hwAngle = 180 - angle;

  int pulseUs = map(hwAngle, 0, 180, SERVO_MIN_US, SERVO_MAX_US);
  pwm.setPWM(channel, 0, pulseToTicks(pulseUs));
}

// Verify PCA9685 I2C presence & wake from SLEEP (0x10) if external 5V servo supply powered on late or dipped
bool checkAndHealPca9685() {
  Wire.beginTransmission(0x40);
  Wire.write((uint8_t)0x00); // MODE1 register
  if (Wire.endTransmission() != 0) {
    pcaReady = false;
    return false;
  }
  if (Wire.requestFrom((uint8_t)0x40, (uint8_t)1) != 1) {
    pcaReady = false;
    return false;
  }
  uint8_t mode1 = Wire.read();
  if (!pcaReady || (mode1 & 0x10) != 0) {
    pwm.begin();
    pwm.setPWMFreq(50);
    delay(10);
    pcaReady = true;
    moveServo(BASE_SERVO, baseAngle);
    moveServo(TILT_SERVO, tiltAngle);
    Serial.println("#PCA9685:OK");
  }
  return true;
}

float det3(const float m[3][3]) {
  return m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1])
       - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
       + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
}

// Cloud-cover detector & Solar Clock fallback state (0..100 % cloud index)
const float CLOUD_CLOCK_ON_PCT  = 42.0f; // Switch to Solar Clock tracking when cloud passes (>= 42%)
const float CLOUD_CLOCK_OFF_PCT = 32.0f; // Return to direct optical sensor tracking below 32%
float cloudBuf[50]      = {0};
int   cloudBufLen       = 0;
int   cloudBufHead      = 0;
unsigned long lastCloudSampleMs = 0;
float cloudRefMag       = 0.0f;
float cloudPct          = 0.0f;
bool  cloudClockActive  = false;

// Solar Clock ephemeris state (synced from Website via CMD:CLOCK or dead-reckoned onboard at 15 deg/hr)
bool  hasWebClock       = false;
float clockSunAz        = 180.0f;
float clockSunEl        = 45.0f;
bool  hasClearSunLock   = false;
float lastClearSunAz    = 180.0f;
float lastClearSunEl    = 45.0f;
unsigned long lastClearSunMs = 0;

// Web Passing-Cloud Simulation & Live Cloud-Clock Fallback flags
bool  enableLiveCloudClock = false; // Only override live sensors with clock when explicitly enabled from Web
bool  simClockOverride     = false;
unsigned long lastSimClockMs = 0;

float clamp01(float x) {
  return x < 0.0f ? 0.0f : (x > 1.0f ? 1.0f : x);
}

float getMinSensorEl() {
  float minEl = 90.0f;
  for (int i = 1; i <= 4 && i < activeSensorCount; i++) {
    if (SENSOR_AZ_EL[i][1] < minEl) minEl = SENSOR_AZ_EL[i][1];
  }
  return constrain(minEl, 10.0f, 85.0f);
}

/* Weighted Multi-Sensor Angle Averaging Solver (minimum elevation = directional photodiode inclination, 30 deg):
   - Subtracts common ambient background pedestal when directional contrast exists so room lighting never swamps a beam!
   - 1 active directional photodiode -> targets its exact azimuth & 30 deg elevation (panel never rotates to 0 deg).
   - 2 or more active photodiodes -> computes the weighted average angle between them in 2D zenith-tilt space:
       * Top (90 deg) + North (0/30 deg) -> 0 deg Az, 60 deg El (smooth midpoint tilt)
       * North (0/30) + East (90/30)     -> 45 deg Az (midpoint base), smooth averaged tilt
       * Opposite sensors or all 5 equal -> opposing tilts cancel -> 90 deg El (flat centered) */
bool solveSunVector(int count, float outVec[3], float &outMag) {
  outMag = 0.0f;
  float mx = 0.0f, mn = 1.0f;
  for (int i = 0; i < count; i++) {
    if (smVal[i] > mx) mx = smVal[i];
    if (smVal[i] < mn) mn = smVal[i];
  }
  if (mx < MIN_LIGHT_THR) return false;

  float contrast = mx - mn;
  bool hasGradient = (contrast > max(0.006f, 0.10f * mx));
  float bg  = hasGradient ? (mn * 0.95f) : 0.0f;
  float thr = hasGradient ? max(0.005f, 0.12f * (mx - bg)) : max(MIN_LIGHT_THR * 0.5f, 0.11f * mx);

  float sumW = 0.0f, sumRaw = 0.0f, zx = 0.0f, zz = 0.0f;
  int actCnt = 0;

  for (int i = 0; i < count; i++) {
    float w = smVal[i] - bg;
    if (w <= thr) continue;
    float azRad  = SENSOR_AZ_EL[i][0] * (PI / 180.0f);
    float zenDeg = max(0.0f, 90.0f - SENSOR_AZ_EL[i][1]); // 0 deg for Top (90), 60 deg for 30-deg sensors
    sumW   += w;
    sumRaw += smVal[i];
    zx     += w * zenDeg * sinf(azRad);
    zz     += w * zenDeg * cosf(azRad);
    actCnt++;
  }
  if (sumW <= 1e-6f || actCnt == 0) return false;

  float avgZx   = zx / sumW;
  float avgZz   = zz / sumW;
  float zenDist = sqrtf(avgZx * avgZx + avgZz * avgZz);
  float minEl   = getMinSensorEl();
  float elDeg   = constrain(90.0f - zenDist, minEl, 90.0f);
  float azRad   = (zenDist > 0.5f) ? atan2f(avgZx, avgZz) : 0.0f;
  float elRad   = elDeg * (PI / 180.0f);

  outVec[0] = cosf(elRad) * sinf(azRad);
  outVec[1] = sinf(elRad);
  outVec[2] = cosf(elRad) * cosf(azRad);
  outMag    = sumRaw / actCnt;
  return true;
}

/* Multi-Cue Cloud-Cover Detector (0..100 %):
   1) Diffuseness: all 4 ring sensors nearly equal AND ring/top approaches isotropic sky view factor
      (1 + sin(el_dir))/2 (0.75 at 30 deg inclination vs sin(30)=0.50 for clear overhead zenith sun).
   2) Flicker: linear-detrended RMS variability of irradiance over 5 s rolling window.
   3) Drop: intensity significantly below recent clear-sky peak reference. */
void updateCloudCover(float peak, float estMag) {
  if (peak <= MIN_LIGHT_THR) {
    cloudPct *= 0.95f;
    if (cloudPct < CLOUD_CLOCK_OFF_PCT) cloudClockActive = false;
    return;
  }

  float top = smVal[0];
  float rMax = 0.0f, rMin = 1.0f, rSum = 0.0f;
  int rCnt = 0;
  for (int i = 1; i <= 4 && i < activeSensorCount; i++) {
    if (smVal[i] > rMax) rMax = smVal[i];
    if (smVal[i] < rMin) rMin = smVal[i];
    rSum += smVal[i];
    rCnt++;
  }
  float rMean  = (rCnt > 0) ? (rSum / rCnt) : 0.0f;
  float spread = (rMax > 0.0f) ? ((rMax - rMin) / rMax) : 1.0f;
  float ratio  = (top > MIN_LIGHT_THR) ? (rMean / top) : 0.0f;
  float spreadLim = max(0.10f, CLOUD_SPREAD_THR * 2.25f);
  float zenRatio  = sinf(getMinSensorEl() * (PI / 180.0f));
  float isoRatio  = 0.5f * (1.0f + zenRatio);
  float ratioLo   = zenRatio + 0.04f;
  float ratioSpan = max(0.06f, (isoRatio - zenRatio) * 0.65f);
  float diffuse   = clamp01((spreadLim - spread) / spreadLim) * clamp01((ratio - ratioLo) / ratioSpan);

  unsigned long now = millis();
  if (now - lastCloudSampleMs >= 100) {
    lastCloudSampleMs = now;
    cloudBuf[cloudBufHead] = estMag;
    cloudBufHead = (cloudBufHead + 1) % 50;
    if (cloudBufLen < 50) cloudBufLen++;
    cloudRefMag = max(cloudRefMag * 0.9998f, estMag);
  }

  float flick = 0.0f;
  if (cloudBufLen >= 20) {
    float mid = (cloudBufLen - 1) * 0.5f;
    float sy = 0.0f, sxy = 0.0f, sxx = 0.0f;
    int oldest = (cloudBufHead - cloudBufLen + 50) % 50;
    for (int k = 0; k < cloudBufLen; k++) {
      float y = cloudBuf[(oldest + k) % 50];
      float x = k - mid;
      sy  += y;
      sxy += x * y;
      sxx += x * x;
    }
    float mean  = sy / cloudBufLen;
    float slope = (sxx > 0.0f) ? (sxy / sxx) : 0.0f;
    float rss   = 0.0f;
    for (int k = 0; k < cloudBufLen; k++) {
      float y = cloudBuf[(oldest + k) % 50];
      float r = y - (mean + slope * (k - mid));
      rss += r * r;
    }
    float rsd = sqrtf(rss / cloudBufLen);
    if (mean > 1e-3f) flick = clamp01((rsd / mean - 0.025f) / 0.11f);
  }

  float dropRaw = (cloudRefMag > 0.15f) ? clamp01(1.0f - estMag / cloudRefMag) : 0.0f;
  float dropS   = clamp01((dropRaw - 0.10f) / 0.50f);

  float rawPct = clamp01(0.90f * diffuse + 0.36f * flick + 0.22f * dropS) * 100.0f;
  cloudPct += (rawPct - cloudPct) * 0.08f;

  if (!cloudClockActive && cloudPct >= CLOUD_CLOCK_ON_PCT)  cloudClockActive = true;
  if (cloudClockActive  && cloudPct <= CLOUD_CLOCK_OFF_PCT) cloudClockActive = false;
}

float wrap180(float a) {
  a = fmodf(a + 180.0f, 360.0f);
  if (a < 0) a += 360.0f;
  return a - 180.0f;
}

/* Convert a dome compass direction (azimuth 0=N, 90=E, 180=S, 270=W; elevation 0..90) into logical servo angles.
   Logical Base: 90 = tracker faces servoForwardAz, +angle = clockwise seen from above (toward East if forward = North).
   Logical Tilt: 90 = panel flat (faces zenith), >90 leans toward the tracker's front, <90 leans toward its back.
   Uses a front/back hemisphere choice (with 8 deg hysteresis) so the 0..180 deg base servo can reach all 360 deg. */
void aimToServoAngles(float azDeg, float elDeg, int &b, int &t) {
  // Never rotate panel completely to 0 deg elevation (floor at directional photodiode inclination, 30 deg)
  float minEl = getMinSensorEl();
  float zenithDist = 90.0f - constrain(elDeg, minEl, 90.0f);
  if (zenithDist < 3.5f) {            // Sun nearly overhead: keep current heading, lay panel flat
    b = baseAngle;
    t = 90;
    return;
  }
  float rel = wrap180(azDeg - servoForwardAz);   // -180..180, 0 = straight ahead
  float absRel = fabsf(rel);
  if (inRearHemisphere) { if (absRel < 82.0f) inRearHemisphere = false; }
  else                  { if (absRel > 98.0f) inRearHemisphere = true; }

  if (!inRearHemisphere) {
    b = (int)roundf(90.0f + rel);
    t = (int)roundf(90.0f + zenithDist);
  } else {
    b = (int)roundf(90.0f + wrap180(rel + 180.0f));
    t = (int)roundf(90.0f - zenithDist);
  }
  b = constrain(b, BASE_MIN_ANGLE, BASE_MAX_ANGLE);
  t = constrain(t, TILT_MIN_ANGLE, TILT_MAX_ANGLE);
}

void updateTargetsFromSensors() {
  // If Web Passing-Cloud Simulation is actively driving the servos, do not overwrite with room sensors
  if (simClockOverride && (millis() - lastSimClockMs < 2500)) {
    return;
  }

  float peak = 0.0f;
  for (int i = 0; i < activeSensorCount; i++) if (smVal[i] > peak) peak = smVal[i];

  float sunVec[3] = {0.0f, 1.0f, 0.0f};
  float estMag = 0.0f;
  bool hasSun = solveSunVector(activeSensorCount, sunVec, estMag);
  updateCloudCover(peak, estMag);

  // Cloud passing above the sensor (ONLY when Live Cloud-Clock Fallback is explicitly enabled, so normal
  // indoor room ceiling light never hijacks or freezes live flashlight/sensor tracking!):
  if (enableLiveCloudClock && (cloudClockActive || (peak < MIN_LIGHT_THR && hasWebClock && clockSunEl > 2.0f))) {
    if (hasWebClock) {
      if (clockSunEl > 1.0f) {
        int b, t;
        aimToServoAngles(clockSunAz, clockSunEl, b, t);
        targetBaseAngle = b;
        targetTiltAngle = t;
      } else {
        targetTiltAngle = constrain(90, TILT_MIN_ANGLE, TILT_MAX_ANGLE);
      }
      return;
    } else if (hasClearSunLock) {
      // Standalone onboard clock dead-reckoning: advance last clear-sky sun azimuth at 15 deg/hour
      float elapsedHrs = (millis() - lastClearSunMs) / 3600000.0f;
      float estAz = fmodf(lastClearSunAz + elapsedHrs * 15.0f + 360.0f, 360.0f);
      int b, t;
      aimToServoAngles(estAz, lastClearSunEl, b, t);
      targetBaseAngle = b;
      targetTiltAngle = t;
      return;
    }
  }

  if (peak < MIN_LIGHT_THR) {
    targetBaseAngle = baseAngle;
    targetTiltAngle = tiltAngle;
    return;
  }

  if (trackingMode == 0) {
    if (!hasSun) return;

    float azDeg = fmodf(atan2f(sunVec[0], sunVec[2]) * (180.0f / PI) + 360.0f, 360.0f);
    float elDeg = constrain(asinf(constrain(sunVec[1], -1.0f, 1.0f)) * (180.0f / PI), 0.0f, 90.0f);
    lastClearSunAz = azDeg;
    lastClearSunEl = elDeg;
    lastClearSunMs = millis();
    hasClearSunLock = true;

    int b, t;
    aimToServoAngles(azDeg, elDeg, b, t);
    targetBaseAngle = b;
    targetTiltAngle = t;
  } else {
    // Dome rides on the moving platform: null the differences.
    // Logical base increases clockwise (toward East when facing North); tilt > 90 leans toward the front/North.
    float n = smVal[1], e = smVal[2], s = smVal[3], w = smVal[4];
    float ewErr = (e + w > MIN_LIGHT_THR) ? (e - w) / (e + w) : 0.0f;
    float nsErr = (n + s > MIN_LIGHT_THR) ? (n - s) / (n + s) : 0.0f;
    if (fabs(ewErr) > 0.06f)
      targetBaseAngle = constrain(baseAngle + (ewErr > 0 ? STEP_SIZE : -STEP_SIZE), BASE_MIN_ANGLE, BASE_MAX_ANGLE);
    if (fabs(nsErr) > 0.06f)
      targetTiltAngle = constrain(tiltAngle + (nsErr > 0 ? STEP_SIZE : -STEP_SIZE), TILT_MIN_ANGLE, TILT_MAX_ANGLE);
  }
}

// Handle BOTH Website Commands (CMD:...) AND Sensor Packets (S1,S2,S3,S4,S5)
void handleIncomingPacket(String line) {
  line.trim();
  if (line.length() == 0 || line[0] == '#') return;

  // 1. Check for Website Control Commands
  if (line.startsWith("CMD:AUTO")) {
    webManualMode = false;
    simClockOverride = false;
    Serial.println("[WEB] Mode -> AUTO (Dome Sensor + Solar Clock Fallback)");
    return;
  }

  // 1a. Solar Clock Ephemeris Sync & Web Passing-Cloud Simulation Servo Drive:
  //     CMD:CLOCK,<clockAz>,<clockEl>,<mode 0=off | 1=simDrive | 2=liveCloudFallbackOn>
  if (line.startsWith("CMD:CLOCK,")) {
    int c1 = line.indexOf(',');
    int c2 = line.indexOf(',', c1 + 1);
    int c3 = line.indexOf(',', c2 + 1);
    if (c1 > 0 && c2 > c1 && c3 > c2) {
      float az = fmodf(line.substring(c1 + 1, c2).toFloat() + 360.0f, 360.0f);
      float el = constrain(line.substring(c2 + 1, c3).toFloat(), 0.0f, 90.0f);
      int clkMode = line.substring(c3 + 1).toInt();
      clockSunAz = az;
      clockSunEl = el;
      hasWebClock = true;
      if (clkMode == 1) {
        simClockOverride = true;
        lastSimClockMs = millis();
        if (!webManualMode) {
          int b, t;
          aimToServoAngles(az, el, b, t);
          targetBaseAngle = b;
          targetTiltAngle = t;
        }
      } else {
        simClockOverride = false;
        enableLiveCloudClock = (clkMode == 2);
      }
    }
    return;
  }
  if (line.startsWith("CMD:MANUAL,")) {
    int c1 = line.indexOf(',');
    int c2 = line.indexOf(',', c1 + 1);
    if (c1 > 0 && c2 > c1) {
      int b = line.substring(c1 + 1, c2).toInt();
      int t = line.substring(c2 + 1).toInt();
      webManualMode = true;
      webTargetBase = constrain(b, BASE_MIN_ANGLE, BASE_MAX_ANGLE);
      webTargetTilt = constrain(t, TILT_MIN_ANGLE, TILT_MAX_ANGLE);
      Serial.print("[WEB] Manual -> Base: ");
      Serial.print(webTargetBase);
      Serial.print(" deg | Tilt: ");
      Serial.print(webTargetTilt);
      Serial.println(" deg");
    }
    return;
  }

  // 1c. Servo direction alignment: CMD:SERVOCFG,invBase,invTilt,forwardAz,mode
  if (line.startsWith("CMD:SERVOCFG,")) {
    int pos = 13;
    float tmp[4];
    int n = 0;
    while (pos < (int)line.length() && n < 4) {
      int comma = line.indexOf(',', pos);
      if (comma < 0) comma = line.length();
      tmp[n++] = line.substring(pos, comma).toFloat();
      pos = comma + 1;
    }
    if (n == 4) {
      invertBase = tmp[0] > 0.5f;
      invertTilt = tmp[1] > 0.5f;
      servoForwardAz = fmodf(tmp[2] + 360.0f, 360.0f);
      trackingMode = tmp[3] > 0.5f ? 1 : 0;
      saveServoCfgToEEPROM();
      moveServo(BASE_SERVO, baseAngle);   // re-apply with new inversion
      moveServo(TILT_SERVO, tiltAngle);
      Serial.print("[SERVO] invBase="); Serial.print(invertBase);
      Serial.print(" invTilt="); Serial.print(invertTilt);
      Serial.print(" forwardAz="); Serial.print(servoForwardAz);
      Serial.print(" mode="); Serial.println(trackingMode);
    }
    return;
  }

  // 1c-2. Servo maximum rotation caps around 90 deg center: CMD:SERVOLIM,maxBaseSwing,maxTiltSwing
  if (line.startsWith("CMD:SERVOLIM,")) {
    int c1 = line.indexOf(',');
    int c2 = line.indexOf(',', c1 + 1);
    if (c1 > 0 && c2 > c1) {
      int mb = line.substring(c1 + 1, c2).toInt();
      int mt = line.substring(c2 + 1).toInt();
      applyServoSwingCaps(mb, mt);
      saveServoCfgToEEPROM();
      moveServo(BASE_SERVO, baseAngle);
      moveServo(TILT_SERVO, tiltAngle);
      Serial.print("[SERVO] Rotation Caps -> Base: [");
      Serial.print(BASE_MIN_ANGLE); Serial.print(".."); Serial.print(BASE_MAX_ANGLE);
      Serial.print("] | Tilt: [");
      Serial.print(TILT_MIN_ANGLE); Serial.print(".."); Serial.print(TILT_MAX_ANGLE);
      Serial.println("]");
    }
    return;
  }

  // 1d. Point the tracker at a dome compass direction: CMD:AIM,azimuth,elevation
  if (line.startsWith("CMD:AIM,")) {
    int c1 = line.indexOf(',');
    int c2 = line.indexOf(',', c1 + 1);
    if (c1 > 0 && c2 > c1) {
      float az = line.substring(c1 + 1, c2).toFloat();
      float el = line.substring(c2 + 1).toFloat();
      int b, t;
      aimToServoAngles(fmodf(az + 360.0f, 360.0f), el, b, t);
      webManualMode = true;
      webTargetBase = b;
      webTargetTilt = t;
    }
    return;
  }

  // 1b. Check for Website Sensor Direction Calibration Commands
  if (line.startsWith("CMD:CALMAP,")) {
    int pos = 11;
    uint8_t tmp[5];
    int n = 0;
    while (pos < (int)line.length() && n < 5) {
      int comma = line.indexOf(',', pos);
      if (comma < 0) comma = line.length();
      int v = line.substring(pos, comma).toInt();
      tmp[n++] = (uint8_t)constrain(v, 0, 4);
      pos = comma + 1;
    }
    if (n == 5) {
      for (int i = 0; i < 5; i++) channelMap[i] = tmp[i];
      saveCalToEEPROM();
      Serial.print("[CAL] Channel Map -> Top:CH"); Serial.print(channelMap[0] + 1);
      Serial.print(" N:CH"); Serial.print(channelMap[1] + 1);
      Serial.print(" E:CH"); Serial.print(channelMap[2] + 1);
      Serial.print(" S:CH"); Serial.print(channelMap[3] + 1);
      Serial.print(" W:CH"); Serial.println(channelMap[4] + 1);
    }
    return;
  }
  if (line.startsWith("CMD:CALANG,")) {
    int pos = 11;
    float tmp[10];
    int n = 0;
    while (pos < (int)line.length() && n < 10) {
      int comma = line.indexOf(',', pos);
      if (comma < 0) comma = line.length();
      tmp[n++] = line.substring(pos, comma).toFloat();
      pos = comma + 1;
    }
    if (n == 10) {
      for (int i = 0; i < 5; i++) {
        SENSOR_AZ_EL[i][0] = fmodf(tmp[i * 2] + 360.0f, 360.0f);
        SENSOR_AZ_EL[i][1] = constrain(tmp[i * 2 + 1], 0.0f, 90.0f);
      }
      rebuildSensorNormals();
      saveCalToEEPROM();
      Serial.println("[CAL] Sensor Az/El orientations updated & saved to EEPROM.");
    }
    return;
  }
  if (line.startsWith("CMD:CALGAIN,")) {
    int pos = 12;
    float tmp[5];
    int n = 0;
    while (pos < (int)line.length() && n < 5) {
      int comma = line.indexOf(',', pos);
      if (comma < 0) comma = line.length();
      tmp[n++] = constrain(line.substring(pos, comma).toFloat(), 0.2f, 4.0f);
      pos = comma + 1;
    }
    if (n == 5) {
      for (int i = 0; i < 5; i++) sensorGain[i] = tmp[i];
      saveCalToEEPROM();
      Serial.println("[CAL] Sensor gains updated & saved to EEPROM.");
    }
    return;
  }
  if (line.startsWith("CMD:CALRESET")) {
    const float defAz[5] = {0.0f, 0.0f, 90.0f, 180.0f, 270.0f};
    const float defEl[5] = {90.0f, 30.0f, 30.0f, 30.0f, 30.0f};
    for (int i = 0; i < 5; i++) {
      channelMap[i] = i;
      SENSOR_AZ_EL[i][0] = defAz[i];
      SENSOR_AZ_EL[i][1] = defEl[i];
      sensorGain[i] = 1.0f;
    }
    rebuildSensorNormals();
    saveCalToEEPROM();
    Serial.println("[CAL] Reset sensor direction mapping to defaults.");
    return;
  }

  // 2. Otherwise parse 5-channel (or 9-channel) Photodiode Readings
  float vals[MAX_SENSORS];
  int count = 0, idx = 0, len = line.length();
  while (idx < len && count < MAX_SENSORS) {
    while (idx < len && (line[idx] == ',' || line[idx] == ' ' || line[idx] == '\t' || line[idx] == '[' || line[idx] == ']')) idx++;
    if (idx >= len) break;
    int start = idx;
    while (idx < len && line[idx] != ',' && line[idx] != ' ' && line[idx] != '\t' && line[idx] != ']') idx++;
    String token = line.substring(start, idx);
    char* endPtr = nullptr;
    float v = strtof(token.c_str(), &endPtr);
    if (endPtr != token.c_str()) vals[count++] = v;
    else return;
  }
  if (count < 5) return;
  activeSensorCount = (count >= 9) ? 9 : 5;

  for (int s = 0; s < activeSensorCount; s++) {
    int hw = (s < 5) ? channelMap[s] : s;
    float span = max(1.0f, ADC_FULL_SCALE - sensorOffset[hw]);
    float norm = constrain(sensorGain[s] * (vals[hw] - sensorOffset[hw]) / span, 0.0f, 1.0f);
    smVal[s] = hasSensorLock ? (smVal[s] + EMA_ALPHA * (norm - smVal[s])) : norm;
  }
  hasSensorLock = true;
  lastSensorTime = millis();
  if (!webManualMode) {
    updateTargetsFromSensors();
  }
}

// Optional Direct Wi-Fi HTTP handler (when laptop/phone joins DomeTracker_R4 Wi-Fi)
void pollHttpDirect() {
  WiFiClient client = httpServer.available();
  if (!client) return;

  unsigned long t0 = millis();
  String req = "";
  while (client.connected() && millis() - t0 < 25) {
    if (client.available()) {
      char c = (char)client.read();
      if (c == '\n') break;
      if (req.length() < 240) req += c;
    }
  }

  int rawIdx = req.indexOf("/cmd?raw=");
  if (rawIdx >= 0) {
    int endIdx = req.indexOf(' ', rawIdx);
    if (endIdx < 0) endIdx = req.length();
    String enc = req.substring(rawIdx + 9, endIdx);
    enc.replace("%2C", ",");
    enc.replace("%2c", ",");
    enc.replace("%3A", ":");
    enc.replace("%3a", ":");
    enc.replace("%20", " ");
    handleIncomingPacket(enc);
  } else if (req.indexOf("/cmd?m=auto") >= 0) {
    webManualMode = false;
  } else if (req.indexOf("/cmd?m=manual") >= 0) {
    int bi = req.indexOf("b=");
    int ti = req.indexOf("t=");
    if (bi > 0 && ti > 0) {
      webManualMode = true;
      webTargetBase = constrain(req.substring(bi + 2).toInt(), BASE_MIN_ANGLE, BASE_MAX_ANGLE);
      webTargetTilt = constrain(req.substring(ti + 2).toInt(), TILT_MIN_ANGLE, TILT_MAX_ANGLE);
    }
  }

  client.print("HTTP/1.1 200 OK\r\nAccess-Control-Allow-Origin: *\r\nContent-Length: 2\r\nConnection: close\r\n\r\nOK");
  client.stop();
}

void handlePacketLines(const char* rawBuf) {
  String block(rawBuf);
  int start = 0;
  int len = block.length();
  while (start < len) {
    int nl = block.indexOf('\n', start);
    if (nl < 0) nl = len;
    String oneLine = block.substring(start, nl);
    oneLine.trim();
    if (oneLine.length() > 0) handleIncomingPacket(oneLine);
    start = nl + 1;
  }
}

void setup() {
  Serial.begin(115200);
  Serial1.begin(115200); // Optional direct UART link on Pins D0 (RX) / D1 (TX)

  rebuildSensorNormals();
  loadCalFromEEPROM();
  loadServoCfgFromEEPROM();

  pinMode(BASE_LEFT, INPUT_PULLUP);
  pinMode(BASE_RIGHT, INPUT_PULLUP);
  pinMode(TILT_UP, INPUT_PULLUP);
  pinMode(TILT_DOWN, INPUT_PULLUP);

  Wire.begin();
  Wire.setClock(100000);
  if (!checkAndHealPca9685()) {
    Serial.println("#ERR:PCA9685_NOT_FOUND Check SDA, SCL, VCC and GND!");
  }

  if (WiFi.status() == WL_NO_MODULE) {
    Serial.println("#ERR:WIFI_NO_MODULE Check UNO R4 WiFi ESP32-S3 firmware!");
  } else {
    // Use official 1-argument WiFi.config for WiFiS3 SoftAP IP override + 2000 ms stabilization before udp.begin!
    WiFi.config(IPAddress(192, 168, 4, 1));
    int apStatus = WiFi.beginAP(AP_SSID, AP_PASS);
    delay(2000);

    uint8_t udpOk = udp.begin(UDP_PORT);
    httpServer.begin();
    Serial.print("#R4AP:STARTED status=");
    Serial.print(apStatus);
    Serial.print(",udp=");
    Serial.print(udpOk);
    Serial.print(",ssid=");
    Serial.print(AP_SSID);
    Serial.print(",ip=");
    Serial.println(WiFi.localIP());
  }
}

void loop() {
  // 1. Drain all queued UDP packets from ESP32 & send lightweight "R4OK" ACK so ESP32 locks onto our exact IP
  int pktSize;
  for (int p = 0; p < 12 && (pktSize = udp.parsePacket()) > 0; p++) {
    char pkt[240];
    int n = udp.read(pkt, sizeof(pkt) - 1);
    if (n > 0) {
      pkt[n] = '\0';
      udpRxCount++;
      bool isPingOrCmd = (strncmp(pkt, "PING", 4) == 0) || (strncmp(pkt, "CMD:", 4) == 0);
      if (isPingOrCmd || (millis() - lastUdpAckMs >= 800)) {
        lastUdpAckMs = millis();
        IPAddress rip = udp.remoteIP();
        uint16_t rport = udp.remotePort();
        if (rip[0] != 0 && rport != 0) {
          udp.beginPacket(rip, rport);
          udp.write((const uint8_t*)"R4OK\n", 5);
          udp.endPacket();
        }
      }
      if (strncmp(pkt, "PING", 4) != 0) {
        handlePacketLines(pkt);
      }
    }
  }

  // Re-bind UDP socket once at 7 s if no UDP traffic arrived yet (guards against slow ESP32-S3 SoftAP boot)
  if (!udpReboundOnce && udpRxCount == 0 && millis() > 7000) {
    udpReboundOnce = true;
    udp.stop();
    udp.begin(UDP_PORT);
  }

  // 2. Accept commands & sensor lines over UNO R4's USB Serial, Pins D0/D1 UART (Serial1), or Direct Wi-Fi HTTP
  while (Serial.available() > 0) {
    char c = (char)Serial.read();
    if (c == '\n' || c == '\r') {
      if (usbBuf.length() > 0) { serialRxCount++; handleIncomingPacket(usbBuf); usbBuf = ""; }
    } else if (usbBuf.length() < 240) usbBuf += c;
    else usbBuf = "";
  }
  while (Serial1.available() > 0) {
    char c = (char)Serial1.read();
    if (c == '\n' || c == '\r') {
      if (uart1Buf.length() > 0) { serialRxCount++; handleIncomingPacket(uart1Buf); uart1Buf = ""; }
    } else if (uart1Buf.length() < 240) uart1Buf += c;
    else uart1Buf = "";
  }
  pollHttpDirect();

  // 3. Read physical jumper-wire overrides (Pins 2, 3, 4, 5 — ignore contradictory simultaneous L+R or U+D shorts)
  bool leftPressed  = (digitalRead(BASE_LEFT)  == LOW);
  bool rightPressed = (digitalRead(BASE_RIGHT) == LOW);
  bool upPressed    = (digitalRead(TILT_UP)    == LOW);
  bool downPressed  = (digitalRead(TILT_DOWN)  == LOW);
  bool validJumperLR = (leftPressed != rightPressed);
  bool validJumperUD = (upPressed != downPressed);
  bool manualJumper  = validJumperLR || validJumperUD;
  if (manualJumper) lastManualTime = millis();

  // Periodic 2 s PCA9685 sleep/brownout recovery + status heartbeat on USB Serial
  if (millis() - lastStatPrintMs >= 2000) {
    lastStatPrintMs = millis();
    bool pcaOk = checkAndHealPca9685();
    if (!pcaOk) {
      Serial.println("#ERR:PCA9685_NOT_FOUND Check SDA, SCL, VCC and GND!");
    } else {
      // Refresh current PWM hold pulses every 2 s
      moveServo(BASE_SERVO, baseAngle);
      moveServo(TILT_SERVO, tiltAngle);
    }
    Serial.print("#R4STAT:udp="); Serial.print(udpRxCount);
    Serial.print(",ser="); Serial.print(serialRxCount);
    Serial.print(",pca="); Serial.print(pcaOk ? 1 : 0);
    Serial.print(",mode="); Serial.print(manualJumper ? "JUMPER" : (webManualMode ? "MANUAL" : "AUTO"));
    Serial.print(",b="); Serial.print(baseAngle);
    Serial.print(",t="); Serial.print(tiltAngle);
    Serial.print(",tb="); Serial.print(targetBaseAngle);
    Serial.print(",tt="); Serial.print(targetTiltAngle);
    Serial.print(",ip="); Serial.println(WiFi.localIP());
  }

  // 4. Smoothly step servos every 35 ms
  if (millis() - lastMoveTime >= MOVE_INTERVAL_MS) {
    lastMoveTime = millis();

    if (manualJumper) {
      // Priority 1: Physical Jumper Wires
      if (leftPressed && !rightPressed) {
        baseAngle = constrain(baseAngle - STEP_SIZE, BASE_MIN_ANGLE, BASE_MAX_ANGLE);
        moveServo(BASE_SERVO, baseAngle);
      } else if (rightPressed && !leftPressed) {
        baseAngle = constrain(baseAngle + STEP_SIZE, BASE_MIN_ANGLE, BASE_MAX_ANGLE);
        moveServo(BASE_SERVO, baseAngle);
      }
      if (upPressed && !downPressed) {
        tiltAngle = constrain(tiltAngle + STEP_SIZE, TILT_MIN_ANGLE, TILT_MAX_ANGLE);
        moveServo(TILT_SERVO, tiltAngle);
      } else if (downPressed && !upPressed) {
        tiltAngle = constrain(tiltAngle - STEP_SIZE, TILT_MIN_ANGLE, TILT_MAX_ANGLE);
        moveServo(TILT_SERVO, tiltAngle);
      }
      targetBaseAngle = webTargetBase = baseAngle;
      targetTiltAngle = webTargetTilt = tiltAngle;
    }
    else if (webManualMode) {
      // Priority 2: Website Manual Sliders / D-Pad
      int bDiff = webTargetBase - baseAngle;
      if (bDiff != 0) {
        int step = min(WEB_STEP_SIZE, abs(bDiff));
        baseAngle = constrain(baseAngle + (bDiff > 0 ? step : -step), BASE_MIN_ANGLE, BASE_MAX_ANGLE);
        moveServo(BASE_SERVO, baseAngle);
      }
      int tDiff = webTargetTilt - tiltAngle;
      if (tDiff != 0) {
        int step = min(WEB_STEP_SIZE, abs(tDiff));
        tiltAngle = constrain(tiltAngle + (tDiff > 0 ? step : -step), TILT_MIN_ANGLE, TILT_MAX_ANGLE);
        moveServo(TILT_SERVO, tiltAngle);
      }
      targetBaseAngle = baseAngle;
      targetTiltAngle = tiltAngle;
    }
    else if ((millis() - lastManualTime > MANUAL_HOLD_MS) &&
             ((hasSensorLock && (millis() - lastSensorTime < SENSOR_TIMEOUT_MS)) ||
              (simClockOverride && (millis() - lastSimClockMs < 2500)))) {
      // Priority 3: Automatic Dome-Sensor Tracking (with Solar Clock Cloud Fallback & Sim Drive)
      int baseDiff = targetBaseAngle - baseAngle;
      if (abs(baseDiff) >= ANGLE_DEADBAND) {
        int step = min(STEP_SIZE, abs(baseDiff));
        baseAngle = constrain(baseAngle + (baseDiff > 0 ? step : -step), BASE_MIN_ANGLE, BASE_MAX_ANGLE);
        moveServo(BASE_SERVO, baseAngle);
      }
      int tiltDiff = targetTiltAngle - tiltAngle;
      if (abs(tiltDiff) >= ANGLE_DEADBAND) {
        int step = min(STEP_SIZE, abs(tiltDiff));
        tiltAngle = constrain(tiltAngle + (tiltDiff > 0 ? step : -step), TILT_MIN_ANGLE, TILT_MAX_ANGLE);
        moveServo(TILT_SERVO, tiltAngle);
      }
    }
  }
}
