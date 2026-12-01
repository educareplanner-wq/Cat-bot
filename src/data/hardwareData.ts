import type { EmotionId, EmotionMeta, WiringComponent } from '../types/bot';

export const EMOTION_LIST: EmotionMeta[] = [
  {
    id: 'neutral',
    label: 'Attentive',
    triggerHint: 'Idle resting state with periodic blinks and ambient scanning',
    arousal: 35,
    valence: 60,
  },
  {
    id: 'happy',
    label: 'Happy',
    triggerHint: 'Head touch pet or friendly approach within 320 mm',
    arousal: 72,
    valence: 92,
  },
  {
    id: 'curious',
    label: 'Curious',
    triggerHint: 'VL53L0X detects someone approaching between 180 and 450 mm',
    arousal: 64,
    valence: 70,
  },
  {
    id: 'purring',
    label: 'Purring',
    triggerHint: 'Sustained chin rub or held capacitive touch (> 900 ms)',
    arousal: 28,
    valence: 98,
  },
  {
    id: 'startled',
    label: 'Startled',
    triggerHint: 'Sudden close hand (< 140 mm) or rapid double-poke',
    arousal: 95,
    valence: 32,
  },
  {
    id: 'sleepy',
    label: 'Sleepy',
    triggerHint: 'No proximity or touch activity for extended idle window',
    arousal: 12,
    valence: 55,
  },
  {
    id: 'annoyed',
    label: 'Annoyed',
    triggerHint: 'Repeated rapid pokes (> 3 taps within 2.5 seconds)',
    arousal: 78,
    valence: 22,
  },
  {
    id: 'low_battery',
    label: 'Low Battery',
    triggerHint: '18650 cell drops below 15% (3.35 V) without USB-C power',
    arousal: 18,
    valence: 28,
  },
];

export const EMOTION_MAP: Record<EmotionId, EmotionMeta> = EMOTION_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<EmotionId, EmotionMeta>
);

export const WIRING_COMPONENTS: WiringComponent[] = [
  {
    id: 'esp32',
    name: 'ESP32-WROOM-32',
    partNumber: 'ESP32-DevKitC / WROOM-32E',
    role: 'Main Controller & Emotion FSM',
    interfaceBus: 'Dual-Core 240 MHz · I2C / Touch / DAC / ADC',
    voltage: '3.3 V logic',
    pins: ['GPIO 21 (SDA)', 'GPIO 22 (SCL)', 'GPIO 4 (Touch0)', 'GPIO 15 (Touch3)', 'GPIO 25 (Audio)', 'GPIO 34 (VBAT ADC)'],
    notes: 'Runs non-blocking millis() emotion state machine, OLED framebuffer rendering at 30 FPS, and light-sleep power saving.',
    estimatedCostUsd: 4.5,
  },
  {
    id: 'oled',
    name: '0.96" OLED Display',
    partNumber: 'SSD1306 128×64 I2C',
    role: 'Expressive Cat / Bat Face',
    interfaceBus: 'I2C (Addr 0x3C @ 400 kHz)',
    voltage: '3.3 V (12–18 mA avg)',
    pins: ['VCC → 3.3V', 'GND → GND', 'SDA → GPIO 21', 'SCL → GPIO 22'],
    notes: 'Shares I2C bus with VL53L0X. Use 4.7 kΩ pull-ups on SDA/SCL if breakout board lacks onboard resistors.',
    estimatedCostUsd: 3.2,
  },
  {
    id: 'vl53l0x',
    name: 'VL53L0X ToF Sensor',
    partNumber: 'GY-VL53L0X V2 (940 nm Laser)',
    role: 'Approach & Proximity Detection',
    interfaceBus: 'I2C (Addr 0x29)',
    voltage: '3.3 V (19 mA ranging)',
    pins: ['VIN → 3.3V', 'GND → GND', 'SDA → GPIO 21', 'SCL → GPIO 22', 'XSHUT → GPIO 19'],
    notes: 'Measures 30–1200 mm accurately regardless of object color. XSHUT allows hardware standby during sleep.',
    estimatedCostUsd: 3.8,
  },
  {
    id: 'touch',
    name: 'Capacitive Touch Pads',
    partNumber: 'Copper Foil Pads / TTP223 (×2)',
    role: 'Head Pet & Chin Rub Detection',
    interfaceBus: 'ESP32 Capacitive Touch (T0 / T3)',
    voltage: '3.3 V passive sense',
    pins: ['Head Pad → GPIO 4 (T0)', 'Chin Pad → GPIO 15 (T3)'],
    notes: 'Copper tape behind 1.5 mm 3D-printed PLA shell works natively with ESP32 touchRead() — no extra IC needed.',
    estimatedCostUsd: 0.8,
  },
  {
    id: 'speaker',
    name: 'Mini Speaker + Amp',
    partNumber: '8 Ω 1 W Speaker + PAM8302A',
    role: 'Chirps, Purrs & Alert Tones',
    interfaceBus: 'DAC1 / LEDC PWM (GPIO 25)',
    voltage: '5.0 V boost rail (PAM8302A)',
    pins: ['A+ → GPIO 25 (via 10 µF cap)', 'A- → GND', 'VIN → 5V Boost', 'SD → GPIO 26 (mute)'],
    notes: 'Pulling PAM8302A SD pin LOW puts amplifier into < 1 µA shutdown when idle to preserve 18650 battery life.',
    estimatedCostUsd: 2.4,
  },
  {
    id: 'battery',
    name: '18650 Li-Ion Cell',
    partNumber: 'INR18650-30Q (3000 mAh)',
    role: 'Standalone Power Storage',
    role2: '',
    interfaceBus: 'ADC Voltage Sense (100k / 100k divider)',
    voltage: '3.0 V – 4.2 V nominal 3.7 V',
    pins: ['BAT+ → TP4056 B+', 'BAT- → TP4056 B-', 'DIV_MID → GPIO 34 (ADC1_CH6)'],
    notes: 'Equal 100 kΩ resistor divider halves 4.2 V max to 2.1 V (safe for 3.3 V ESP32 ADC). Add 100 nF filter cap on GPIO 34.',
    estimatedCostUsd: 5.5,
  } as WiringComponent,
  {
    id: 'power',
    name: 'Charging & Power Stage',
    partNumber: 'TP4056 USB-C + MCP1700-3302E + MT3608',
    role: '1A Charging & Dual Voltage Rails',
    interfaceBus: 'USB-C 5V Input → 3.3V Logic + 5V Audio',
    voltage: '3.3 V LDO (250 mA) + 5.0 V Boost',
    pins: ['USB-C 5V → TP4056 IN', 'OUT+ → Power Switch → LDO + Boost', 'LDO OUT → 3.3V Rail'],
    notes: 'Use MCP1700-3302E (1.6 µA quiescent) or HT7333 instead of AMS1117 for vastly longer battery standby.',
    estimatedCostUsd: 2.9,
  },
];

export const FIRMWARE_SECTIONS: Record<
  'full' | 'oled' | 'sensors' | 'power',
  { title: string; subtitle: string; code: string }
> = {
  full: {
    title: 'MoodCat_ESP32.ino',
    subtitle: 'Complete Arduino / PlatformIO sketch integrating OLED, VL53L0X, Touch, Audio & 18650 monitoring',
    code: `/*
 * MoodCat / MoodBat — ESP32 Interactive Emotion Character
 * Hardware:
 *  - OLED 128x64 SSD1306 (I2C 0x3C: SDA=21, SCL=22)
 *  - VL53L0X ToF Sensor   (I2C 0x29: SDA=21, SCL=22, XSHUT=19)
 *  - Capacitive Touch     (Head=GPIO4/T0, Chin=GPIO15/T3)
 *  - Speaker Amp PAM8302A (Signal=GPIO25, Shutdown=GPIO26)
 *  - 18650 Battery ADC    (GPIO34 via 100k/100k voltage divider)
 */

#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <Adafruit_VL53L0X.h>

#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_ADDR 0x3C

#define PIN_TOUCH_HEAD 4
#define PIN_TOUCH_CHIN 15
#define PIN_XSHUT      19
#define PIN_SPEAKER    25
#define PIN_AMP_SD     26
#define PIN_VBAT_ADC   34

Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);
Adafruit_VL53L0X lox = Adafruit_VL53L0X();

enum Emotion {
  EMO_NEUTRAL,
  EMO_HAPPY,
  EMO_CURIOUS,
  EMO_PURRING,
  EMO_STARTLED,
  EMO_SLEEPY,
  EMO_ANNOYED,
  EMO_LOW_BATT
};

Emotion currentMood = EMO_NEUTRAL;
unsigned long lastInteractionMs = 0;
unsigned long lastBlinkMs = 0;
unsigned long moodLockUntilMs = 0;
uint8_t pokeCount = 0;
unsigned long firstPokeMs = 0;
int16_t touchBaselineHead = 45;
int16_t touchBaselineChin = 45;

// --- Non-blocking piezo/DAC chirp helper ---
void playToneBurst(uint16_t freqHz, uint16_t durationMs) {
  digitalWrite(PIN_AMP_SD, HIGH); // Enable PAM8302A
  ledcAttach(PIN_SPEAKER, freqHz, 8);
  ledcWriteTone(PIN_SPEAKER, freqHz);
  delay(durationMs);
  ledcWriteTone(PIN_SPEAKER, 0);
  digitalWrite(PIN_AMP_SD, LOW);  // Shutdown amp (<1uA idle)
}

void playEmotionVoice(Emotion emo) {
  switch (emo) {
    case EMO_HAPPY:    playToneBurst(720, 70); playToneBurst(1040, 90); break;
    case EMO_CURIOUS:  playToneBurst(480, 90); playToneBurst(680, 90);  break;
    case EMO_PURRING:  playToneBurst(150, 80); playToneBurst(170, 80);  break;
    case EMO_STARTLED: playToneBurst(1320, 60); playToneBurst(920, 70); break;
    case EMO_SLEEPY:   playToneBurst(420, 140); break;
    case EMO_ANNOYED:  playToneBurst(210, 120); break;
    case EMO_LOW_BATT: playToneBurst(520, 80); playToneBurst(310, 140); break;
    default: break;
  }
}

float readBatteryVoltage() {
  uint32_t sum = 0;
  for (int i = 0; i < 8; i++) sum += analogRead(PIN_VBAT_ADC);
  float adcAvg = sum / 8.0f;
  // 12-bit ADC (0..4095) @ 3.3V ref * 2.0 (100k/100k divider) * calibration
  return (adcAvg / 4095.0f) * 3.3f * 2.0f * 1.04f;
}

void drawCatFace(Emotion emo, bool blinking, int8_t lookX, float vbat) {
  display.clearDisplay();
  int lx = 36 + lookX;
  int rx = 92 + lookX;
  int ey = 26;

  if (blinking) {
    display.fillRect(lx - 12, ey, 24, 3, SSD1306_WHITE);
    display.fillRect(rx - 12, ey, 24, 3, SSD1306_WHITE);
  } else if (emo == EMO_HAPPY || emo == EMO_PURRING) {
    display.drawCircleHelper(lx, ey + 6, 11, 0x03, SSD1306_WHITE);
    display.drawCircleHelper(rx, ey + 6, 11, 0x03, SSD1306_WHITE);
  } else if (emo == EMO_STARTLED) {
    display.fillRoundRect(lx - 13, ey - 14, 26, 28, 7, SSD1306_WHITE);
    display.fillRoundRect(rx - 13, ey - 14, 26, 28, 7, SSD1306_WHITE);
    display.fillCircle(lx, ey, 3, SSD1306_BLACK);
    display.fillCircle(rx, ey, 3, SSD1306_BLACK);
  } else if (emo == EMO_SLEEPY || emo == EMO_LOW_BATT) {
    display.fillRoundRect(lx - 12, ey + 2, 24, 6, 2, SSD1306_WHITE);
    display.fillRoundRect(rx - 12, ey + 2, 24, 6, 2, SSD1306_WHITE);
  } else if (emo == EMO_ANNOYED) {
    display.fillRoundRect(lx - 12, ey - 6, 24, 15, 3, SSD1306_WHITE);
    display.fillRoundRect(rx - 12, ey - 6, 24, 15, 3, SSD1306_WHITE);
    display.fillTriangle(lx - 13, ey - 8, lx + 13, ey - 1, lx + 13, ey - 10, SSD1306_BLACK);
    display.fillTriangle(rx + 13, ey - 8, rx - 13, ey - 1, rx - 13, ey - 10, SSD1306_BLACK);
  } else {
    int h = (emo == EMO_CURIOUS) ? 24 : 21;
    display.fillRoundRect(lx - 12, ey - h / 2, 24, h, 6, SSD1306_WHITE);
    display.fillRoundRect(rx - 12, ey - h / 2, 24, h, 6, SSD1306_WHITE);
    display.fillRect(lx - 5, ey - 5, 4, 4, SSD1306_BLACK);
    display.fillRect(rx - 5, ey - 5, 4, 4, SSD1306_BLACK);
  }

  // Cat nose + ':3' mouth
  display.fillRect(62, 42, 4, 2, SSD1306_WHITE);
  display.drawPixel(60, 48, SSD1306_WHITE);
  display.drawPixel(64, 47, SSD1306_WHITE);
  display.drawPixel(68, 48, SSD1306_WHITE);

  // Corner battery outline
  display.drawRect(112, 3, 12, 6, SSD1306_WHITE);
  int pct = constrain((int)((vbat - 3.2f) / 1.0f * 100.0f), 0, 100);
  display.fillRect(113, 4, (pct * 10) / 100, 4, SSD1306_WHITE);
  display.display();
}

void setEmotion(Emotion next, uint16_t holdMs = 2400) {
  if (currentMood != next) {
    currentMood = next;
    playEmotionVoice(next);
  }
  moodLockUntilMs = millis() + holdMs;
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_AMP_SD, OUTPUT);
  digitalWrite(PIN_AMP_SD, LOW);
  pinMode(PIN_XSHUT, OUTPUT);
  digitalWrite(PIN_XSHUT, HIGH);

  Wire.begin(21, 22);
  Wire.setClock(400000);

  if (!display.begin(SSD1306_SWITCHCAPVCC, OLED_ADDR)) {
    Serial.println("SSD1306 allocation failed");
    while (1) delay(100);
  }

  if (!lox.begin()) {
    Serial.println("VL53L0X init failed");
  } else {
    lox.startRangeContinuous();
  }

  // Calibrate capacitive touch pads on boot
  touchBaselineHead = touchRead(PIN_TOUCH_HEAD);
  touchBaselineChin = touchRead(PIN_TOUCH_CHIN);
  lastInteractionMs = millis();
}

void loop() {
  unsigned long now = millis();
  float vbat = readBatteryVoltage();

  // 1. Read Capacitive Touch (lower value = finger touching)
  bool headTouched = touchRead(PIN_TOUCH_HEAD) < (touchBaselineHead * 0.72);
  bool chinTouched = touchRead(PIN_TOUCH_CHIN) < (touchBaselineChin * 0.72);

  if (headTouched || chinTouched) {
    lastInteractionMs = now;
    if (now - firstPokeMs > 2500) {
      pokeCount = 0;
      firstPokeMs = now;
    }
    pokeCount++;
    if (pokeCount > 4) {
      setEmotion(EMO_ANNOYED, 2800);
    } else if (chinTouched) {
      setEmotion(EMO_PURRING, 2600);
    } else {
      setEmotion(EMO_HAPPY, 2200);
    }
  }

  // 2. Read VL53L0X Approach Distance
  uint16_t distMm = 1200;
  if (lox.isRangeComplete()) {
    distMm = lox.readRange();
  }

  if (now > moodLockUntilMs) {
    if (vbat < 3.35f) {
      setEmotion(EMO_LOW_BATT, 4000);
    } else if (distMm < 140) {
      lastInteractionMs = now;
      setEmotion(EMO_STARTLED, 1800);
    } else if (distMm < 450) {
      lastInteractionMs = now;
      setEmotion(EMO_CURIOUS, 1200);
    } else if (now - lastInteractionMs > 20000) {
      setEmotion(EMO_SLEEPY, 1500);
    } else {
      currentMood = EMO_NEUTRAL;
    }
  }

  // 3. Natural Blink Cycle + Render
  bool isBlinking = (now - lastBlinkMs > 3600);
  if (now - lastBlinkMs > 3740) lastBlinkMs = now;

  int8_t lookX = (currentMood == EMO_NEUTRAL) ? (int8_t)(sin(now / 1400.0) * 3) : 0;
  drawCatFace(currentMood, isBlinking, lookX, vbat);
  delay(33); // ~30 FPS
}
`,
  },
  oled: {
    title: 'OLED Face Engine (SSD1306)',
    subtitle: '128×64 procedural eye geometry, blinking, and cat/bat mouth expressions',
    code: `void drawCatFace(Emotion emo, bool blinking, int8_t lookX, float vbat) {
  display.clearDisplay();
  int lx = 36 + lookX;
  int rx = 92 + lookX;
  int ey = 26;

  if (blinking) {
    display.fillRect(lx - 12, ey, 24, 3, SSD1306_WHITE);
    display.fillRect(rx - 12, ey, 24, 3, SSD1306_WHITE);
  } else if (emo == EMO_HAPPY || emo == EMO_PURRING) {
    // Upward joyful eye arcs
    display.drawCircleHelper(lx, ey + 6, 11, 0x03, SSD1306_WHITE);
    display.drawCircleHelper(rx, ey + 6, 11, 0x03, SSD1306_WHITE);
  } else if (emo == EMO_STARTLED) {
    // Tall wide eyes with pinpoint pupils
    display.fillRoundRect(lx - 13, ey - 14, 26, 28, 7, SSD1306_WHITE);
    display.fillRoundRect(rx - 13, ey - 14, 26, 28, 7, SSD1306_WHITE);
    display.fillCircle(lx, ey, 3, SSD1306_BLACK);
    display.fillCircle(rx, ey, 3, SSD1306_BLACK);
  } else if (emo == EMO_ANNOYED) {
    // Inward angled brow cutout
    display.fillRoundRect(lx - 12, ey - 6, 24, 15, 3, SSD1306_WHITE);
    display.fillRoundRect(rx - 12, ey - 6, 24, 15, 3, SSD1306_WHITE);
    display.fillTriangle(lx - 13, ey - 8, lx + 13, ey - 1, lx + 13, ey - 10, SSD1306_BLACK);
    display.fillTriangle(rx + 13, ey - 8, rx - 13, ey - 1, rx - 13, ey - 10, SSD1306_BLACK);
  } else {
    int h = (emo == EMO_CURIOUS) ? 24 : 21;
    display.fillRoundRect(lx - 12, ey - h / 2, 24, h, 6, SSD1306_WHITE);
    display.fillRoundRect(rx - 12, ey - h / 2, 24, h, 6, SSD1306_WHITE);
  }
  display.display();
}`,
  },
  sensors: {
    title: 'VL53L0X + Touch FSM',
    subtitle: 'Auto-calibrated capacitive touch thresholds & continuous laser ranging',
    code: `// Calibrate ambient capacitance at boot
touchBaselineHead = touchRead(PIN_TOUCH_HEAD);
touchBaselineChin = touchRead(PIN_TOUCH_CHIN);

// In loop(): detect 28% capacitance drop when finger approaches copper pad
bool headTouched = touchRead(PIN_TOUCH_HEAD) < (touchBaselineHead * 0.72);
bool chinTouched = touchRead(PIN_TOUCH_CHIN) < (touchBaselineChin * 0.72);

// VL53L0X continuous non-blocking range check
uint16_t distMm = 1200;
if (lox.isRangeComplete()) {
  distMm = lox.readRange();
}

// Emotion priority arbitration
if (distMm < 140)      setEmotion(EMO_STARTLED, 1800);
else if (distMm < 450) setEmotion(EMO_CURIOUS, 1200);
else if (chinTouched)  setEmotion(EMO_PURRING, 2600);
else if (headTouched)  setEmotion(EMO_HAPPY, 2200);`,
  },
  power: {
    title: '18650 ADC & Amp Shutdown',
    subtitle: 'Battery voltage sensing via 100k/100k divider + zero-idle audio gate',
    code: `float readBatteryVoltage() {
  uint32_t sum = 0;
  for (int i = 0; i < 8; i++) {
    sum += analogRead(PIN_VBAT_ADC);
  }
  float adcAvg = sum / 8.0f;
  // 100k/100k divider halves 4.2V max down to 2.1V for GPIO 34
  return (adcAvg / 4095.0f) * 3.3f * 2.0f * 1.04f;
}

void playToneBurst(uint16_t freqHz, uint16_t durationMs) {
  digitalWrite(PIN_AMP_SD, HIGH); // Wake PAM8302A only while speaking
  ledcAttach(PIN_SPEAKER, freqHz, 8);
  ledcWriteTone(PIN_SPEAKER, freqHz);
  delay(durationMs);
  ledcWriteTone(PIN_SPEAKER, 0);
  digitalWrite(PIN_AMP_SD, LOW);  // < 1 uA quiescent draw
}`,
  },
};
