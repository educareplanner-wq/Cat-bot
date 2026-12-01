import { useCallback, useEffect, useRef, useState } from 'react';
import { TopBar } from './components/TopBar';
import { BotStage } from './components/BotStage';
import { ControlDeck } from './components/ControlDeck';
import { HardwareWiringView } from './components/HardwareWiringView';
import { FirmwareView } from './components/FirmwareView';
import { FIRMWARE_SECTIONS } from './data/hardwareData';
import { soundEngine } from './utils/soundEngine';
import type {
  EmotionId,
  HardwareState,
  OledColor,
  PowerMode,
  SilhouetteMode,
  WorkspaceTab,
} from './types/bot';

const INITIAL_STATE: HardwareState = {
  emotion: 'neutral',
  autoMood: true,
  silhouette: 'cat',
  distanceMm: 620,
  headTouchActive: false,
  chinTouchActive: false,
  batteryPercent: 78,
  isCharging: false,
  powerMode: 'active',
  oledColor: 'ice_blue',
  pixelGrid: true,
  soundMuted: false,
  soundVolume: 0.45,
  lookOffsetX: 0,
  lookOffsetY: 0,
  lastTrigger: 'Boot complete · Autonomous FSM ready',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('simulator');
  const [state, setState] = useState<HardwareState>(INITIAL_STATE);
  const [audioActiveFreq, setAudioActiveFreq] = useState<number | null>(null);

  const lastInteractionAtRef = useRef<number>(Date.now());
  const moodLockUntilRef = useRef<number>(0);
  const pokeTimesRef = useRef<number[]>([]);
  const headHoldTimerRef = useRef<number | null>(null);
  const audioPulseTimerRef = useRef<number | null>(null);
  const prevDistZoneRef = useRef<'far' | 'approach' | 'close'>('far');

  // Wire Web Audio speaker pulse indicator for chassis grille feedback
  useEffect(() => {
    soundEngine.setOnPlayListener((freq, durationMs) => {
      setAudioActiveFreq(freq);
      if (audioPulseTimerRef.current) {
        window.clearTimeout(audioPulseTimerRef.current);
      }
      audioPulseTimerRef.current = window.setTimeout(() => {
        setAudioActiveFreq(null);
      }, Math.max(140, durationMs + 60));
    });
    return () => soundEngine.setOnPlayListener(null);
  }, []);

  const triggerEmotion = useCallback(
    (nextEmotion: EmotionId, reason: string, lockMs = 2600, playSound = true) => {
      moodLockUntilRef.current = Date.now() + lockMs;
      setState((prev) => {
        if (prev.emotion !== nextEmotion && playSound) {
          soundEngine.playEmotionSound(nextEmotion);
        }
        return {
          ...prev,
          emotion: nextEmotion,
          lastTrigger: reason,
        };
      });
    },
    []
  );

  // Autonomous Emotion State Machine loop (runs every 500ms)
  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = Date.now();

      setState((prev) => {
        // Gentle charging simulation when USB-C is plugged in
        let nextBatt = prev.batteryPercent;
        if (prev.isCharging && prev.batteryPercent < 100) {
          nextBatt = Math.min(100, prev.batteryPercent + 1);
        }

        if (!prev.autoMood) {
          return nextBatt !== prev.batteryPercent ? { ...prev, batteryPercent: nextBatt } : prev;
        }

        // Respect active sensor/touch lock
        if (now < moodLockUntilRef.current) {
          return nextBatt !== prev.batteryPercent ? { ...prev, batteryPercent: nextBatt } : prev;
        }

        // Priority 1: Low battery state
        if (nextBatt < 15 && !prev.isCharging) {
          if (prev.emotion !== 'low_battery') {
            soundEngine.playEmotionSound('low_battery');
          }
          return {
            ...prev,
            batteryPercent: nextBatt,
            emotion: 'low_battery',
            lastTrigger: '18650 < 15% (3.35 V)',
          };
        }

        // Priority 2: Light sleep mode
        if (prev.powerMode === 'light_sleep') {
          return {
            ...prev,
            batteryPercent: nextBatt,
            emotion: 'sleepy',
            lastTrigger: 'ESP32 Light Sleep mode',
          };
        }

        // Priority 3: Idle timeout -> Sleepy after 18s without interaction
        if (now - lastInteractionAtRef.current > 18000 && prev.distanceMm >= 450) {
          if (prev.emotion !== 'sleepy') {
            soundEngine.playEmotionSound('sleepy');
          }
          return {
            ...prev,
            batteryPercent: nextBatt,
            emotion: 'sleepy',
            lastTrigger: 'Idle timeout (18s)',
          };
        }

        // Priority 4: VL53L0X ambient proximity holding
        if (prev.distanceMm < 450) {
          const target: EmotionId = prev.distanceMm < 140 ? 'startled' : 'curious';
          return {
            ...prev,
            batteryPercent: nextBatt,
            emotion: target,
            lastTrigger:
              target === 'startled'
                ? `VL53L0X close (${prev.distanceMm} mm)`
                : `VL53L0X approach (${prev.distanceMm} mm)`,
          };
        }

        // Otherwise return to attentive neutral with occasional subtle idle glance
        if (prev.emotion !== 'neutral') {
          return {
            ...prev,
            batteryPercent: nextBatt,
            emotion: 'neutral',
            lastTrigger: 'Autonomous idle state',
          };
        }

        return nextBatt !== prev.batteryPercent ? { ...prev, batteryPercent: nextBatt } : prev;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, []);

  // Touch Handlers
  const registerPokeCheck = (): boolean => {
    const now = Date.now();
    pokeTimesRef.current = pokeTimesRef.current.filter((t) => now - t < 2500);
    pokeTimesRef.current.push(now);
    return pokeTimesRef.current.length >= 4;
  };

  const handleHeadTouchStart = () => {
    lastInteractionAtRef.current = Date.now();
    const isAnnoyed = registerPokeCheck();
    setState((prev) => ({ ...prev, headTouchActive: true, powerMode: 'active' }));

    if (isAnnoyed) {
      soundEngine.playTouchTick('poke');
      triggerEmotion('annoyed', 'Repeated rapid head pokes (GPIO 4)', 3000, true);
      return;
    }

    soundEngine.playTouchTick('head');
    triggerEmotion('happy', 'Head Touch0 petted (GPIO 4)', 2500, true);

    if (headHoldTimerRef.current) window.clearTimeout(headHoldTimerRef.current);
    headHoldTimerRef.current = window.setTimeout(() => {
      triggerEmotion('purring', 'Sustained head pet -> Purring', 3200, true);
    }, 850);
  };

  const handleHeadTouchEnd = () => {
    if (headHoldTimerRef.current) {
      window.clearTimeout(headHoldTimerRef.current);
      headHoldTimerRef.current = null;
    }
    setState((prev) => ({ ...prev, headTouchActive: false }));
  };

  const handleChinTouchStart = () => {
    lastInteractionAtRef.current = Date.now();
    setState((prev) => ({ ...prev, chinTouchActive: true, powerMode: 'active' }));
    soundEngine.playTouchTick('chin');
    triggerEmotion('purring', 'Chin Touch3 rub (GPIO 15)', 3000, true);
  };

  const handleChinTouchEnd = () => {
    setState((prev) => ({ ...prev, chinTouchActive: false }));
  };

  // Control Deck Simulation Shortcuts
  const handleSimulatePetHead = () => {
    handleHeadTouchStart();
    window.setTimeout(() => {
      setState((prev) => ({ ...prev, headTouchActive: false }));
    }, 260);
  };

  const handleSimulateRubChin = () => {
    handleChinTouchStart();
    window.setTimeout(() => {
      setState((prev) => ({ ...prev, chinTouchActive: false }));
    }, 320);
  };

  const handleSimulatePoke = () => {
    lastInteractionAtRef.current = Date.now();
    const annoyed = registerPokeCheck();
    soundEngine.playTouchTick('poke');
    if (annoyed) {
      triggerEmotion('annoyed', 'Too many pokes -> Annoyed', 3200, true);
    } else {
      triggerEmotion('startled', 'Quick poke -> Startled', 1800, true);
    }
  };

  const handleDistanceChange = (mm: number) => {
    lastInteractionAtRef.current = Date.now();
    const zone: 'far' | 'approach' | 'close' =
      mm < 140 ? 'close' : mm < 450 ? 'approach' : 'far';

    setState((prev) => ({ ...prev, distanceMm: mm, powerMode: 'active' }));

    if (zone !== prevDistZoneRef.current) {
      prevDistZoneRef.current = zone;
      if (zone === 'close') {
        triggerEmotion('startled', `VL53L0X sudden close (${mm} mm)`, 2200, true);
      } else if (zone === 'approach') {
        triggerEmotion('curious', `VL53L0X approach (${mm} mm)`, 2000, true);
      } else {
        triggerEmotion('neutral', `VL53L0X clear (${mm} mm)`, 1000, false);
      }
    }
  };

  const handleSimulateWalkUp = () => {
    const nextDist = state.distanceMm > 450 ? 280 : state.distanceMm > 140 ? 110 : 720;
    handleDistanceChange(nextDist);
  };

  const handleSelectEmotion = (emotion: EmotionId) => {
    lastInteractionAtRef.current = Date.now();
    moodLockUntilRef.current = Date.now() + 6000;
    soundEngine.playEmotionSound(emotion);
    setState((prev) => ({
      ...prev,
      emotion,
      autoMood: false,
      lastTrigger: `Manual override -> ${emotion}`,
    }));
  };

  const handleToggleAutoMood = (auto: boolean) => {
    lastInteractionAtRef.current = Date.now();
    moodLockUntilRef.current = 0;
    setState((prev) => ({
      ...prev,
      autoMood: auto,
      lastTrigger: auto ? 'Auto FSM enabled' : 'Manual control mode',
    }));
  };

  const handleBatteryChange = (percent: number) => {
    setState((prev) => {
      const next: HardwareState = {
        ...prev,
        batteryPercent: percent,
        lastTrigger: `18650 adjusted to ${percent}%`,
      };
      if (percent < 15 && !prev.isCharging) {
        soundEngine.playEmotionSound('low_battery');
        next.emotion = 'low_battery';
        next.lastTrigger = '18650 low voltage (< 15%)';
      } else if (prev.emotion === 'low_battery' && percent >= 20) {
        next.emotion = 'neutral';
      }
      return next;
    });
  };

  const handleToggleCharging = () => {
    lastInteractionAtRef.current = Date.now();
    setState((prev) => {
      const nextCharging = !prev.isCharging;
      soundEngine.playChargerPlug(nextCharging);
      return {
        ...prev,
        isCharging: nextCharging,
        emotion: nextCharging ? 'happy' : prev.emotion,
        lastTrigger: nextCharging ? 'USB-C TP4056 charging active' : 'USB-C unplugged (18650)',
      };
    });
  };

  const handlePowerModeChange = (mode: PowerMode) => {
    lastInteractionAtRef.current = Date.now();
    setState((prev) => ({
      ...prev,
      powerMode: mode,
      emotion: mode === 'light_sleep' ? 'sleepy' : 'neutral',
      lastTrigger: mode === 'light_sleep' ? 'ESP32 Light Sleep' : 'ESP32 Active 240 MHz',
    }));
  };

  const handleToggleSilhouette = (mode: SilhouetteMode) => {
    setState((prev) => ({
      ...prev,
      silhouette: mode,
      lastTrigger: mode === 'cat' ? 'Cat ear shell' : 'Bat ear shell',
    }));
  };

  const handleOledColorChange = (color: OledColor) => {
    setState((prev) => ({ ...prev, oledColor: color }));
  };

  const handleTogglePixelGrid = () => {
    setState((prev) => ({ ...prev, pixelGrid: !prev.pixelGrid }));
  };

  const handleToggleMute = () => {
    setState((prev) => {
      const nextMuted = !prev.soundMuted;
      soundEngine.setMuted(nextMuted);
      return { ...prev, soundMuted: nextMuted };
    });
  };

  const handleVolumeChange = (volume: number) => {
    soundEngine.setVolume(volume);
    const muted = volume <= 0.01;
    soundEngine.setMuted(muted);
    setState((prev) => ({
      ...prev,
      soundVolume: volume,
      soundMuted: muted,
    }));
  };

  const handleLookChange = useCallback((x: number, y: number) => {
    setState((prev) => {
      if (Math.abs(prev.lookOffsetX - x) < 0.02 && Math.abs(prev.lookOffsetY - y) < 0.02) {
        return prev;
      }
      return { ...prev, lookOffsetX: x, lookOffsetY: y };
    });
  }, []);

  const handleDownloadFirmware = () => {
    const blob = new Blob([FIRMWARE_SECTIONS.full.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'MoodCat_ESP32.ino';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onDownloadFirmware={handleDownloadFirmware}
      />

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-6 py-8">
        {activeTab === 'simulator' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-7 xl:col-span-8">
              <BotStage
                state={state}
                audioActiveFreq={audioActiveFreq}
                onHeadTouchStart={handleHeadTouchStart}
                onHeadTouchEnd={handleHeadTouchEnd}
                onChinTouchStart={handleChinTouchStart}
                onChinTouchEnd={handleChinTouchEnd}
                onDistanceChange={handleDistanceChange}
                onLookChange={handleLookChange}
                onToggleSilhouette={handleToggleSilhouette}
                onToggleMute={handleToggleMute}
              />
            </div>

            <div className="lg:col-span-5 xl:col-span-4">
              <ControlDeck
                state={state}
                onSelectEmotion={handleSelectEmotion}
                onToggleAutoMood={handleToggleAutoMood}
                onSimulatePetHead={handleSimulatePetHead}
                onSimulateRubChin={handleSimulateRubChin}
                onSimulatePoke={handleSimulatePoke}
                onSimulateWalkUp={handleSimulateWalkUp}
                onBatteryChange={handleBatteryChange}
                onToggleCharging={handleToggleCharging}
                onPowerModeChange={handlePowerModeChange}
                onOledColorChange={handleOledColorChange}
                onTogglePixelGrid={handleTogglePixelGrid}
                onVolumeChange={handleVolumeChange}
              />
            </div>
          </div>
        )}

        {activeTab === 'hardware' && <HardwareWiringView />}

        {activeTab === 'firmware' && (
          <FirmwareView onDownloadFull={handleDownloadFirmware} />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs text-slate-500">
          <span>MoodCat · Standalone ESP32 Interactive Emotion Companion</span>
          <span className="font-mono">
            SSD1306 128×64 · VL53L0X ToF · Touch0/Touch3 · PAM8302A · 18650 + TP4056
          </span>
        </div>
      </footer>
    </div>
  );
}
