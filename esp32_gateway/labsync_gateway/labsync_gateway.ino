// ============================================================
//  LabSync ESP32-CAM Gateway Firmware — Arduino IDE
//
//  Required library (install via Library Manager):
//    PubSubClient by Nick O'Leary
//
//  ── ESP32-CAM → 74HC595 wiring ──────────────────────────
//  ESP32-CAM    595 Pin    Signal
//  IO16      →  pin 14     SER   (serial data in)
//  IO2       →  pin 11     SRCLK (shift clock)
//  IO4       →  pin 12     RCLK  (register/latch clock)
//  3.3V      →  pin 16     VCC
//  3.3V      →  pin 10     SRCLR (tied HIGH = never clear)
//  GND       →  pin 8      GND
//  GND       →  pin 13     OE    (tied LOW  = always enabled)
//  IO14      →  IR Sensor 1 OUT  (active-LOW)
//  IO15      →  IR Sensor 2 OUT  (active-LOW)
//
//  ── 74HC595 output mapping (MSB-first → QA = bit 0) ────
//  595 Pin   Q name  Bit   Connects to
//  pin 15    QA      bit0  — unused —
//  pin 1     QB      bit1  MOSFET #1 gate (1 kΩ)
//  pin 2     QC      bit2  MOSFET #2 gate (1 kΩ)
//  pin 3     QD      bit3  Red   LED 1    (220 Ω)
//  pin 4     QE      bit4  Green LED 1    (220 Ω)
//  pin 5     QF      bit5  Red   LED 2    (220 Ω)
//  pin 6     QG      bit6  Green LED 2    (220 Ω)
//  pin 7     QH      bit7  — unused —
//
//  ── MQTT topics ──────────────────────────────────────────
//  labsync/gateway/command  <- "lock" | "unlock"
//  labsync/gateway/status   -> "locked" | "unlocked" | "online"
//  labsync/sensor/ir1       -> "blocked" | "clear"
//  labsync/sensor/ir2       -> "blocked" | "clear"
// ============================================================

#include <WiFi.h>
#include <PubSubClient.h>

// ── WiFi / MQTT config ──────────────────────────────────────
#define WIFI_SSID       "YOUR_SSID"
#define WIFI_PASS       "YOUR_PASSWORD"
#define MQTT_HOST       "192.168.1.100"   // IP of your Mosquitto broker
#define MQTT_PORT       1883

// ── GPIO pin definitions ────────────────────────────────────
#define PIN_IR1         14              // IR Sensor 1 OUT
#define PIN_IR2         15              // IR Sensor 2 OUT
#define PIN_SER         16              // 595 pin 14 — serial data
#define PIN_SRCLK       2               // 595 pin 11 — shift clock
#define PIN_RCLK        4               // 595 pin 12 — register/latch clock

// ── 74HC595 output bit masks ────────────────────────────────
//  (bit 0 = QA/pin15 unused, bit 7 = QH/pin7 unused)
#define SR_MOSFET1      (1 << 1)    // QB  pin 1  — MOSFET #1
#define SR_MOSFET2      (1 << 2)    // QC  pin 2  — MOSFET #2
#define SR_RED1         (1 << 3)    // QD  pin 3  — Red   LED 1
#define SR_GREEN1       (1 << 4)    // QE  pin 4  — Green LED 1
#define SR_RED2         (1 << 5)    // QF  pin 5  — Red   LED 2
#define SR_GREEN2       (1 << 6)    // QG  pin 6  — Green LED 2

#define MASK_MOSFETS    (SR_MOSFET1 | SR_MOSFET2)          // 0x06
#define MASK_RED        (SR_RED1    | SR_RED2)             // 0x28
#define MASK_GREEN      (SR_GREEN1  | SR_GREEN2)           // 0x50

#define SR_STATE_LOCKED    (MASK_RED)                      // 0x28 — red on
#define SR_STATE_UNLOCKED  (MASK_GREEN | MASK_MOSFETS)     // 0x56 — green + MOSFETs on

// ── MQTT topics ─────────────────────────────────────────────
#define TOPIC_CMD       "labsync/gateway/command"
#define TOPIC_STATUS    "labsync/gateway/status"
#define TOPIC_IR1       "labsync/sensor/ir1"
#define TOPIC_IR2       "labsync/sensor/ir2"

// ── Timing ──────────────────────────────────────────────────
#define UNLOCK_DURATION_MS  5000    // Auto-relock after 5 s

// ── Objects ─────────────────────────────────────────────────
WiFiClient   wifiClient;
PubSubClient mqtt(wifiClient);

// ── State ───────────────────────────────────────────────────
volatile bool ir1Flag    = false;
volatile bool ir2Flag    = false;
bool          isUnlocked = false;
unsigned long unlockTime = 0;

// ============================================================
//  74HC595 — shift register
// ============================================================

void srWrite(uint8_t data) {
  for (int i = 7; i >= 0; i--) {
    digitalWrite(PIN_SER,   (data >> i) & 0x01);
    digitalWrite(PIN_SRCLK, HIGH);
    delayMicroseconds(1);
    digitalWrite(PIN_SRCLK, LOW);
    delayMicroseconds(1);
  }
  // Latch shift register → output register
  digitalWrite(PIN_RCLK, HIGH);
  delayMicroseconds(1);
  digitalWrite(PIN_RCLK, LOW);
}

// ============================================================
//  IR sensor ISRs
// ============================================================

void IRAM_ATTR ir1ISR() { ir1Flag = true; }
void IRAM_ATTR ir2ISR() { ir2Flag = true; }

// ============================================================
//  Lock / Unlock
// ============================================================

void doLock() {
  isUnlocked = false;
  srWrite(SR_STATE_LOCKED);
  mqtt.publish(TOPIC_STATUS, "locked", true);
  Serial.println("[GATE] LOCKED  — Red LED1+2 ON, MOSFETs OFF");
}

void doUnlock() {
  isUnlocked = true;
  unlockTime = millis();
  srWrite(SR_STATE_UNLOCKED);
  mqtt.publish(TOPIC_STATUS, "unlocked", true);
  Serial.println("[GATE] UNLOCKED — Green LED1+2 ON, MOSFET1+2 ON");
}

// ============================================================
//  MQTT callback
// ============================================================

void mqttCallback(char* topic, byte* payload, unsigned int length) {
  char msg[length + 1];
  memcpy(msg, payload, length);
  msg[length] = '\0';
  Serial.printf("[MQTT] %s -> %s\n", topic, msg);

  if (strcmp(topic, TOPIC_CMD) == 0) {
    if      (strcmp(msg, "unlock") == 0) doUnlock();
    else if (strcmp(msg, "lock")   == 0) doLock();
  }
}

// ============================================================
//  WiFi connect helper
// ============================================================

void connectWiFi() {
  Serial.printf("Connecting to WiFi: %s", WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  int tries = 0;
  while (WiFi.status() != WL_CONNECTED && tries < 20) {
    delay(500);
    Serial.print(".");
    tries++;
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.printf("\nWiFi connected — IP: %s\n",
                  WiFi.localIP().toString().c_str());
  } else {
    Serial.println("\nWiFi not connected. Will retry in loop.");
  }
}

// ============================================================
//  MQTT connect helper
// ============================================================

void connectMQTT() {
  Serial.print("Connecting MQTT...");
  if (mqtt.connect("labsync_gateway")) {
    Serial.println(" connected");
    mqtt.subscribe(TOPIC_CMD);
    mqtt.publish(TOPIC_STATUS, "online", true);
  } else {
    Serial.printf(" failed (rc=%d)\n", mqtt.state());
  }
}

// ============================================================
//  setup
// ============================================================

void setup() {
  Serial.begin(115200);
  Serial.println("\nLabSync Gateway v1.0");

  // 595 control pins
  pinMode(PIN_SER,   OUTPUT);
  pinMode(PIN_SRCLK, OUTPUT);
  pinMode(PIN_RCLK,  OUTPUT);
  digitalWrite(PIN_SER,   LOW);
  digitalWrite(PIN_SRCLK, LOW);
  digitalWrite(PIN_RCLK,  LOW);

  // IR sensor inputs with hardware pull-up
  pinMode(PIN_IR1, INPUT_PULLUP);
  pinMode(PIN_IR2, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(PIN_IR1), ir1ISR, CHANGE);
  attachInterrupt(digitalPinToInterrupt(PIN_IR2), ir2ISR, CHANGE);

  // Boot into LOCKED state
  srWrite(SR_STATE_LOCKED);
  Serial.println("Initial state: LOCKED");

  connectWiFi();

  mqtt.setServer(MQTT_HOST, MQTT_PORT);
  mqtt.setCallback(mqttCallback);
  connectMQTT();

  Serial.println("Gateway ready. Waiting for commands...");
}

// ============================================================
//  loop
// ============================================================

void loop() {
  // Reconnect WiFi if dropped
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi lost. Reconnecting...");
    connectWiFi();
  }

  // Reconnect MQTT if dropped
  if (!mqtt.connected()) {
    connectMQTT();
  }
  mqtt.loop();

  // Auto-relock after UNLOCK_DURATION_MS
  if (isUnlocked && (millis() - unlockTime >= UNLOCK_DURATION_MS)) {
    Serial.println("Unlock timeout — relocking");
    doLock();
  }

  // IR sensor 1
  if (ir1Flag) {
    ir1Flag = false;
    const char* state = (digitalRead(PIN_IR1) == LOW) ? "blocked" : "clear";
    Serial.printf("[IR1] %s\n", state);
    mqtt.publish(TOPIC_IR1, state);
  }

  // IR sensor 2
  if (ir2Flag) {
    ir2Flag = false;
    const char* state = (digitalRead(PIN_IR2) == LOW) ? "blocked" : "clear";
    Serial.printf("[IR2] %s\n", state);
    mqtt.publish(TOPIC_IR2, state);
  }

  delay(10);
}
