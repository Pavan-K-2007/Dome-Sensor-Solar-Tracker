/*
  =============================================================================
  ESP32 DOME SENSOR <-> WEBSITE <-> ARDUINO UNO R4 WIFI (BIDIRECTIONAL BRIDGE)
  =============================================================================
  1. Reads 5 photodiodes on ESP32 ADC1 pins (36, 39, 34, 35, 32) -> sends
     S1,S2,S3,S4,S5\n to both USB Serial (Website) and Wi-Fi UDP (UNO R4 WiFi).
  2. Reads manual servo commands (CMD:MANUAL,base,tilt or CMD:AUTO) sent from
     the Website over USB Serial and immediately forwards them over Wi-Fi UDP
     to the Arduino UNO R4 WiFi!
  =============================================================================
*/

#include <WiFi.h>
#include <WiFiUdp.h>

const char* AP_SSID = "DomeTracker_R4";
const char* AP_PASS = "solar1234";
const IPAddress R4_DEFAULT_IP(192, 168, 4, 1);
const uint16_t R4_UDP_PORT = 4210;

WiFiUDP udp;

const int N = 5;
const int PINS[N] = {36, 39, 34, 35, 32}; // S1 Top, S2 N, S3 E, S4 S, S5 W
const int OVERSAMPLE = 16;
const unsigned long PERIOD_MS = 50;       // 20 Hz sensor stream
const unsigned long WIFI_RETRY_MS = 12000; // Allow full 12 s for WPA2 + DHCP (never abort at 4 s!)
unsigned long lastWifiRetry = 0;
unsigned long lastLinkReport = 0;
unsigned long udpTxCount = 0;
bool wasWifiConnected = false;

String webCmdBuf = "";

// Small command queue so CMD:... packets sent right after USB Serial connect are delivered once Wi-Fi joins!
const int CMD_QUEUE_MAX = 8;
String pendingCmds[CMD_QUEUE_MAX];
int pendingCount = 0;

void queuePendingCmd(const String& cmd) {
  // Replace older command of same prefix (e.g. CMD:MANUAL, CMD:CALMAP) so queue never overflows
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

void connectToArduinoWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.persistent(false);
  WiFi.setSleep(false); // Keep UDP latency low for manual servo jogging
  WiFi.setAutoReconnect(true);
  WiFi.begin(AP_SSID, AP_PASS);
  lastWifiRetry = millis();
}

bool sendUdpToR4(const char* payload) {
  // Also mirror on Serial2 (GPIO 17 TX) for optional wired fallback to UNO R4 Pin D0 (RX)
  Serial2.println(payload);

  if (WiFi.status() == WL_CONNECTED) {
    IPAddress r4Ip = WiFi.gatewayIP();
    if (r4Ip[0] == 0) r4Ip = R4_DEFAULT_IP; // Fallback if WiFiS3 DHCP omits gateway option
    if (udp.beginPacket(r4Ip, R4_UDP_PORT) == 1) {
      udp.print(payload);
      udp.print('\n');
      if (udp.endPacket() == 1) {
        udpTxCount++;
        return true;
      }
    }
  }
  return false;
}

void setup() {
  Serial.begin(115200);
  Serial2.begin(115200, SERIAL_8N1, 16, 17); // Optional wired TX on GPIO 17 -> UNO R4 Pin 0 (RX)

  analogReadResolution(12);
  for (int i = 0; i < N; i++) {
    pinMode(PINS[i], INPUT);
    analogSetPinAttenuation(PINS[i], ADC_11db);
  }

  connectToArduinoWiFi();
  udp.begin(4211);

  Serial.println("# ESP32 Dome Sensor + Web Servo Bridge ready");
}

void loop() {
  bool wifiOk = (WiFi.status() == WL_CONNECTED);

  // Flush any queued Web commands the moment Wi-Fi connects to DomeTracker_R4!
  if (wifiOk && !wasWifiConnected) {
    wasWifiConnected = true;
    Serial.print("#R4WIFI:1,ip=");
    Serial.println(WiFi.localIP());
    for (int i = 0; i < pendingCount; i++) {
      sendUdpToR4(pendingCmds[i].c_str());
      delay(15);
    }
    pendingCount = 0;
  } else if (!wifiOk && wasWifiConnected) {
    wasWifiConnected = false;
    lastWifiRetry = millis();
    Serial.println("#R4WIFI:0");
  }

  // 1. Forward any Website Servo or Calibration Commands (CMD:MANUAL / CMD:AUTO / CMD:CAL...) to R4 immediately!
  while (Serial.available() > 0) {
    char c = (char)Serial.read();
    if (c == '\n' || c == '\r') {
      webCmdBuf.trim();
      if (webCmdBuf.startsWith("CMD:")) {
        if (!sendUdpToR4(webCmdBuf.c_str())) {
          queuePendingCmd(webCmdBuf); // Hold until Wi-Fi finishes connecting!
        }
        // Send a second UDP copy for critical mode/manual packets to guard against single-packet Wi-Fi loss
        else if (webCmdBuf.startsWith("CMD:MANUAL,") || webCmdBuf.startsWith("CMD:AUTO")) {
          sendUdpToR4(webCmdBuf.c_str());
        }
      }
      webCmdBuf = "";
    } else if (webCmdBuf.length() < 240) {
      webCmdBuf += c;
    } else {
      webCmdBuf = "";
    }
  }

  // 2. Non-destructive Wi-Fi retry every 12 s if UNO R4 WiFi booted later or reset
  if (!wifiOk && millis() - lastWifiRetry >= WIFI_RETRY_MS) {
    lastWifiRetry = millis();
    WiFi.begin(AP_SSID, AP_PASS);
  }

  // Periodic 1.5 s link telemetry line for Web Dashboard status indicator
  if (millis() - lastLinkReport >= 1500) {
    lastLinkReport = millis();
    if (wifiOk) {
      Serial.print("#R4WIFI:1,tx=");
      Serial.println(udpTxCount);
    } else {
      Serial.println("#R4WIFI:0");
    }
  }

  // 3. Sample & transmit 5 photodiode channels at 20 Hz
  static unsigned long lastSend = 0;
  if (millis() - lastSend < PERIOD_MS) return;
  lastSend = millis();

  uint32_t v[N];
  for (int i = 0; i < N; i++) {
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

  Serial.println(line);
  sendUdpToR4(line);
}
