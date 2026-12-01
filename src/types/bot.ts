export type EmotionId =
  | 'neutral'
  | 'happy'
  | 'curious'
  | 'purring'
  | 'startled'
  | 'sleepy'
  | 'annoyed'
  | 'low_battery';

export type OledColor = 'ice_blue' | 'crisp_white' | 'amber';

export type SilhouetteMode = 'cat' | 'bat';

export type WorkspaceTab = 'simulator' | 'hardware' | 'firmware';

export type PowerMode = 'active' | 'light_sleep';

export interface EmotionMeta {
  id: EmotionId;
  label: string;
  triggerHint: string;
  arousal: number; // 0-100
  valence: number; // 0-100
}

export interface HardwareState {
  emotion: EmotionId;
  autoMood: boolean;
  silhouette: SilhouetteMode;
  distanceMm: number; // VL53L0X range: 50..1200 mm
  headTouchActive: boolean;
  chinTouchActive: boolean;
  batteryPercent: number; // 0..100
  isCharging: boolean;
  powerMode: PowerMode;
  oledColor: OledColor;
  pixelGrid: boolean;
  soundMuted: boolean;
  soundVolume: number; // 0..1
  lookOffsetX: number; // -1..1
  lookOffsetY: number; // -1..1
  lastTrigger: string;
}

export interface WiringComponent {
  id: string;
  name: string;
  partNumber: string;
  role: string;
  interfaceBus: string;
  voltage: string;
  pins: string[];
  notes: string;
  estimatedCostUsd: number;
}
