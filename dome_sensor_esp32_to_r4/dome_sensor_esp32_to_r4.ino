/*
  =============================================================================
  ESP32 DOME SENSOR <-> WEBSITE <-> ARDUINO UNO R4 WIFI (BIDIRECTIONAL BRIDGE)
  =============================================================================
  1. Reads 5 BPW34 photodiodes on ESP32 ADC1 pins (36, 39, 34, 35, 32) with
     mux-settling discard reads + 16x oversampling -> streams S1,S2,S3,S4,S5\n
     at an uninterrupted 20 Hz to USB Serial (Website), Wi-Fi UDP (UNO R4),
     and optional 1-wire UART2 TX (ESP32 GPIO 19 -> UNO R4 Pin D0 RX).
  2. Auto-discovers the UNO R4 SoftAP IP (192.168.4.1 / 192.48.56.2 / gateway)
     via bidirectional "R4OK" UDP handshake without ever blocking USB Serial.
  3. Forwards Website servo & calibration commands (CMD:MANUAL, CMD:AUTO, etc.)
     immediately over Wi-Fi UDP + GPIO 19 UART2.
  =============================================================================
*/

#include <WiFi.h>
#include <WiFiUdp.h>

const char* AP_SSID = "DomeTracker_R4";
const char* AP_PASS = "solar1234";
const uint16_t R4_UDP_PORT    = 4210;
const uint16_t LOCAL_UDP_PORT = 4211;

// Optional 1-wire hardware fallback: connect ESP32 GPIO 19 (TX) -> UNO R4 Pin D0 (RX) + shared GND
// (Uses GPIOs 18/19 — 100% safe on both ESP32-WROOM and ESP32-WROVER; avoids PSRAM pins 16/17!)
const int UART2_RX_PIN = 18;
const int UART2_TX_PIN = 19;

WiFiUDP udp;

const int N = 5;
const int PINS[N] = {36, 39, 34, 35, 32}; // S1 Top, S2 North, S3 East, S4 South, S5 West
const int OVERSAMPLE = 16;
const unsigned long PERIOD_MS     = 50;    // 20 Hz sensor stream
const unsigned long WIFI_RETRY_MS = 12000; // Full 12 s window for WPA2 + DHCP handshake

unsigned long lastWifiRetry   = 0;
unsigned long lastLinkReport  = 0;
unsigned long lastProbeMs     = 0;
unsigned long lastR4AckMs     = 0;
unsigned long udpTxCount      = 0;
bool wasWifiConnected         = false;
bool r4AckValid               = false;
IPAddress verifiedR4Ip(0, 0, 0, 0);

String webCmdBuf = "";

// Queue for CMD:... packets arriving before Wi-Fi associates
const int CMD_QUEUE_MAX = 8;
String pendingCmds[CMD_QUEUE_MAX];
int pendingCount = 0;

void queuePendingCmd(const String& cmd) {
  int comma = cmd.indexOf(',');
  String prefix = (comma > 0) ? cmd.substring(0, comma + 1) : cmd;
  for (int i = 0; i < pendingCount; i++) {
    if (pendingCmds[i].startsWith(prefix)) {
      pendingCmds[i] = cmd;
      return;
    }
  }
  if (pendingCount < CMD_QUEUE_MAX) {
    pendingCmds[pendingCount++] = cmd;
  } else {
    pendingCmds[CMD_QUEUE_MAX - 1] = cmd;
  }
}

IPAddress guessR4UnicastIp() {
  if (r4AckValid && verifiedR4Ip[0] != 0) return verifiedR4Ip;
  IPAddress lip = WiFi.localIP();
  IPAddress gw  = WiFi.gatewayIP();
  if (gw[0] != 0 && gw != lip) return gw;
  // Older UNO R4 WiFiS3 firmware defaults SoftAP to 192.48.56.2; standard config uses 192.168.4.1
  if (lip[0] == 192 && lip[1] == 48 && lip[2] == 56) return IPAddress(192, 48, 56, 2);
  if (lip[0] != 0) return IPAddress(lip[0], lip[1], lip[2], 1);
  return IPAddress(192, 168, 4, 1);
}

void pollR4UdpAck() {
  int pktSize;
  while ((pktSize = udp.parsePacket()) > 0) {
    char buf[32];
    int n = udp.read(buf, sizeof(buf) - 1);
    if (n > 0) {
      buf[n] = '\0';
      if (strncmp(buf, "R4OK", 4) == 0) {
        IPAddress rip = udp.remoteIP();
        if (rip[0] != 0) verifiedR4Ip = rip;
        lastR4AckMs = millis();
        r4AckValid = true;
      }
    }
  }
  if (r4AckValid && (millis() - lastR4AckMs > 6000)) {
    r4AckValid = false;
  }
}

bool sendRawUdp(const IPAddress& dst, const char* payload) {
  if (dst[0] == 0) return false;
  if (udp.beginPacket(dst, R4_UDP_PORT) == 1) {
    udp.print(payload);
    udp.print('\n');
    if (udp.endPacket() == 1) {
      udpTxCount++;
      return true;
    }
  }
  return false;
}

bool sendCommandToR4(const char* cmd) {
  Serial2.println(cmd); // Always mirror on GPIO 19 wired TX fallback
  if (WiFi.status() != WL_CONNECTED) return false;

  IPAddress target = guessR4UnicastIp();
  bool ok = sendRawUdp(target, cmd);
  // If UNO R4 IP hasn't ACKed yet, also send command to subnet broadcast so it lands regardless of .1 vs .2!
  if (!r4AckValid) {
    IPAddress lip = WiFi.localIP();
    if (lip[0] != 0) {
      sendRawUdp(IPAddress(lip[0], lip[1], lip[2], 255), cmd);
    }
  }
  return ok;
}

void sendSensorToR4(const char* sensorLine) {
  Serial2.println(sensorLine); // Always mirror 20 Hz sensors on GPIO 19 wired TX fallback
  if (WiFi.status() != WL_CONNECTED) return;

  if (r4AckValid) {
    // Verified 2-way UDP link: stream full 20 Hz directly to locked UNO R4 IP!
    sendRawUdp(verifiedR4Ip, sensorLine);
  } else if (millis() - lastProbeMs >= 450) {
    // Handshake / discovery phase: probe at ~2.2 Hz so unresolved ARP can NEVER stall 20 Hz USB Serial!
    lastProbeMs = millis();
    IPAddress guess = guessR4UnicastIp();
    sendRawUdp(guess, sensorLine);
    IPAddress lip = WiFi.localIP();
    if (lip[0] != 0) {
      sendRawUdp(IPAddress(lip[0], lip[1], lip[2], 255), "PING");
    }
  }
}

void connectToArduinoWiFi(bool firstBoot) {
  WiFi.mode(WIFI_STA);
  WiFi.persistent(false);
  if (firstBoot) {
    WiFi.disconnect(false, true); // Clear any stale cached channel/BSSID from previous boot
    delay(50);
  }
  WiFi.setSleep(false);
  WiFi.setTxPower(WIFI_POWER_11dBm); // Prevents close-range desk RF saturation & USB 5V rail brownouts
  WiFi.setAutoReconnect(true);
  WiFi.begin(AP_SSID, AP_PASS);
  lastWifiRetry = millis();
}

void setup() {
  Serial.begin(115200);
  Serial2.begin(115200, SERIAL_8N1, UART2_RX_PIN, UART2_TX_PIN);

  // Configure 12-bit 0..3.3V ADC1 without calling digital pinMode() (compatible with ESP32 Core 2.x & 3.x)
  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);
  for (int i = 0; i < N; i++) {
    analogSetPinAttenuation(PINS[i], ADC_11db);
    (void)analogRead(PINS[i]); // Prime ADC1 channel
  }

  connectToArduinoWiFi(true);
  udp.begin(LOCAL_UDP_PORT);

  Serial.println("# ESP32 Dome Sensor + Multi-Path R4 Bridge ready");
}

void loop() {
  bool wifiOk = (WiFi.status() == WL_CONNECTED);

  if (wifiOk) {
    pollR4UdpAck();
  }

  // Handle Wi-Fi association transitions & flush queued Web commands
  if (wifiOk && !wasWifiConnected) {
    wasWifiConnected = true;
    r4AckValid = false;
    udp.stop();
    udp.begin(LOCAL_UDP_PORT);
    Serial.print("#R4WIFI:1,ip=");
    Serial.print(WiFi.localIP());
    Serial.print(",r4=");
    Serial.println(guessR4UnicastIp());
    for (int i = 0; i < pendingCount; i++) {
      sendCommandToR4(pendingCmds[i].c_str());
      delay(10);
    }
    pendingCount = 0;
  } else if (!wifiOk && wasWifiConnected) {
    wasWifiConnected = false;
    r4AckValid = false;
    lastWifiRetry = millis();
    Serial.println("#R4WIFI:0");
  }

  // 1. Forward Website Servo & Calibration Commands (CMD:MANUAL / CMD:AUTO / CMD:CAL...) immediately!
  while (Serial.available() > 0) {
    char c = (char)Serial.read();
    if (c == '\n' || c == '\r') {
      webCmdBuf.trim();
      if (webCmdBuf.startsWith("CMD:")) {
        if (!sendCommandToR4(webCmdBuf.c_str())) {
          queuePendingCmd(webCmdBuf);
        } else if (webCmdBuf.startsWith("CMD:MANUAL,") || webCmdBuf.startsWith("CMD:AUTO")) {
          // Redundant UDP packet for critical servo commands
          sendCommandToR4(webCmdBuf.c_str());
        }
      }
      webCmdBuf = "";
    } else if (webCmdBuf.length() < 240) {
      webCmdBuf += c;
    } else {
      webCmdBuf = "";
    }
  }

  // 2. Non-destructive Wi-Fi retry every 12 s if UNO R4 booted later
  if (!wifiOk && millis() - lastWifiRetry >= WIFI_RETRY_MS) {
    lastWifiRetry = millis();
    WiFi.begin(AP_SSID, AP_PASS);
  }

  // Periodic 1.5 s link telemetry for Website status indicator
  if (millis() - lastLinkReport >= 1500) {
    lastLinkReport = millis();
    if (wifiOk && r4AckValid) {
      Serial.print("#R4WIFI:2,ip=");
      Serial.print(WiFi.localIP());
      Serial.print(",r4=");
      Serial.print(verifiedR4Ip);
      Serial.print(",tx=");
      Serial.println(udpTxCount);
    } else if (wifiOk) {
      Serial.print("#R4WIFI:1,ip=");
      Serial.print(WiFi.localIP());
      Serial.print(",r4=");
      Serial.print(guessR4UnicastIp());
      Serial.print(",tx=");
      Serial.println(udpTxCount);
    } else {
      Serial.print("#R4WIFI:0,st=");
      Serial.println((int)WiFi.status());
    }
  }

  // 3. Sample 5 BPW34 photodiode channels at 20 Hz & ALWAYS print to USB Serial FIRST!
  static unsigned long lastSend = 0;
  if (millis() - lastSend < PERIOD_MS) return;
  lastSend = millis();

  uint32_t v[N];
  for (int i = 0; i < N; i++) {
    // Discard 2 mux-settling reads to prevent channel-to-channel charge ghosting on high-Z sensors
    (void)analogRead(PINS[i]);
    delayMicroseconds(20);
    (void)analogRead(PINS[i]);
    uint32_t sum = 0;
    for (int k = 0; k < OVERSAMPLE; k++) {
      sum += analogRead(PINS[i]);
    }
    v[i] = sum / OVERSAMPLE;
  }

  char line[64];
  snprintf(line, sizeof(line), "%lu,%lu,%lu,%lu,%lu",
           (unsigned long)v[0], (unsigned long)v[1], (unsigned long)v[2],
           (unsigned long)v[3], (unsigned long)v[4]);

  // USB Serial to Website FIRST so sensor dashboard is 100% real-time regardless of Wi-Fi state
  Serial.println(line);

  // Forward to UNO R4 over Wi-Fi UDP + GPIO 19 UART2
  sendSensorToR4(line);
}
