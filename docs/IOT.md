# Connecting a real soil sensor (ESP32)

AgriSentinel accepts readings from physical devices over HTTPS. Readings from a real device are tagged **Measured** in the UI; readings from the built-in simulator are tagged **Simulated**.

## 1. Register the device

Dashboard → **Soil & IoT Sensors** → **Register device**. Choose the zone it sits in and leave *Virtual* off.
The response shows a device ID and a **one-time device key**. Copy the key right away: only its SHA-256 hash is stored, so it can't be shown again.

## 2. Send readings

```
POST /api/v1/sensors/readings
Content-Type: application/json
x-device-id: d_xxxxxxxx
x-device-key: <device key>

{
  "soilMoisture": 31.5,     // % volumetric, required (0–100)
  "soilTemp": 27.1,         // °C
  "airTemp": 32.4,          // °C
  "humidity": 64,           // %
  "ph": 6.6,
  "ec": 1.1,                // dS/m
  "rainfall": 0,            // mm since last reading
  "battery": 88,            // %
  "ts": "2026-12-17T06:30:00Z"  // optional, defaults to server time
}
```

Responses: `201 {accepted:true}`, `401` for an unknown device or bad key, `422` for validation errors, and `429` above 120 readings per minute.

## 3. Minimal ESP32 sketch (Arduino)

```cpp
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>

const char* SSID = "...";  const char* PASS = "...";
const char* URL  = "https://your-host/api/v1/sensors/readings";
const char* DEV  = "d_xxxxxxxx";
const char* KEY  = "...";            // store in NVS / secrets, never commit

void setup() { WiFi.begin(SSID, PASS); while (WiFi.status() != WL_CONNECTED) delay(500); }

void loop() {
  int raw = analogRead(34);                          // capacitive moisture probe
  float moisture = constrain(map(raw, 3000, 1200, 0, 100), 0, 100); // calibrate dry/wet per soil!
  WiFiClientSecure c; c.setInsecure();               // pin the CA cert in production
  HTTPClient http; http.begin(c, URL);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-device-id", DEV);
  http.addHeader("x-device-key", KEY);
  http.POST("{\"soilMoisture\":" + String(moisture, 1) + "}");
  http.end();
  esp_sleep_enable_timer_wakeup(15ULL * 60 * 1000000); // every 15 min
  esp_deep_sleep_start();
}
```

## Notes

- **Calibrate** capacitive probes against your soil (dry and saturated readings). Uncalibrated moisture values can be off by 10 percentage points or more.
- A device that hasn't reported for 15 minutes is shown as **offline**, and the fusion engine then treats soil data for that zone as missing.
- MQTT: run a small bridge (for example Node-RED or mosquitto with a webhook) that forwards to the HTTPS endpoint with the same headers.
