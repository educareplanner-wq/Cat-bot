import { BatteryCharging, Hand, Eye, Sliders, Sparkles } from 'lucide-react';
import type { EmotionId, HardwareState, OledColor, PowerMode } from '../types/bot';
import { EMOTION_LIST, EMOTION_MAP } from '../data/hardwareData';

interface ControlDeckProps {
  state: HardwareState;
  onSelectEmotion: (emotion: EmotionId) => void;
  onToggleAutoMood: (auto: boolean) => void;
  onSimulatePetHead: () => void;
  onSimulateRubChin: () => void;
  onSimulatePoke: () => void;
  onSimulateWalkUp: () => void;
  onBatteryChange: (percent: number) => void;
  onToggleCharging: () => void;
  onPowerModeChange: (mode: PowerMode) => void;
  onOledColorChange: (color: OledColor) => void;
  onTogglePixelGrid: () => void;
  onVolumeChange: (volume: number) => void;
}

const OLED_COLORS: { id: OledColor; label: string; swatch: string }[] = [
  { id: 'ice_blue', label: 'Ice Blue', swatch: 'bg-sky-400' },
  { id: 'crisp_white', label: 'White', swatch: 'bg-slate-100 border border-slate-300' },
  { id: 'amber', label: 'Amber', swatch: 'bg-amber-400' },
];

export function ControlDeck({
  state,
  onSelectEmotion,
  onToggleAutoMood,
  onSimulatePetHead,
  onSimulateRubChin,
  onSimulatePoke,
  onSimulateWalkUp,
  onBatteryChange,
  onToggleCharging,
  onPowerModeChange,
  onOledColorChange,
  onTogglePixelGrid,
  onVolumeChange,
}: ControlDeckProps) {
  const activeMeta = EMOTION_MAP[state.emotion];
  const cellVoltage = (3.15 + (state.batteryPercent / 100) * 1.05).toFixed(2);
  const avgMa = state.powerMode === 'active' ? 74 : 19;
  const estHours = Math.max(0.5, ((state.batteryPercent / 100) * 3000) / avgMa).toFixed(1);

  const touchReadHead = state.headTouchActive ? 16 : 46;
  const touchReadChin = state.chinTouchActive ? 14 : 48;

  return (
    <aside
      aria-label="Sensor and Power Control Deck"
      className="flex flex-col divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white"
    >
      {/* Section 1: Emotion State Machine */}
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-sky-600" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Emotion State Machine
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onToggleAutoMood(!state.autoMood)}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              state.autoMood
                ? 'border-sky-600 bg-sky-50 text-sky-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {state.autoMood ? 'Auto Cycle: On' : 'Auto Cycle: Off'}
          </button>
        </div>

        <p className="mt-1.5 text-xs text-slate-500">
          {activeMeta.triggerHint}
        </p>

        <div className="mt-3.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-2">
          {EMOTION_LIST.map((emo) => {
            const isSelected = state.emotion === emo.id;
            return (
              <button
                key={emo.id}
                type="button"
                onClick={() => onSelectEmotion(emo.id)}
                className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors whitespace-nowrap truncate cursor-pointer ${
                  isSelected
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                }`}
              >
                {emo.label}
              </button>
            );
          })}
        </div>

        {/* Arousal / Valence indicators */}
        <div className="mt-4 grid grid-cols-2 gap-4">
          <div>
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Valence</span>
              <span className="font-mono tabular-nums text-slate-700">{activeMeta.valence}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full bg-sky-600 transition-all duration-200"
                style={{ width: `${activeMeta.valence}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Arousal</span>
              <span className="font-mono tabular-nums text-slate-700">{activeMeta.arousal}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full bg-slate-700 transition-all duration-200"
                style={{ width: `${activeMeta.arousal}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Touch & Proximity Interactions */}
      <div className="p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Hand className="h-4 w-4 text-sky-600" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Physical Sensor Triggers
            </h2>
          </div>
          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
            T0: {touchReadHead} · T3: {touchReadChin}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onSimulatePetHead}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-sky-300 hover:bg-sky-50 whitespace-nowrap cursor-pointer"
          >
            Pet Head (GPIO 4)
          </button>
          <button
            type="button"
            onClick={onSimulateRubChin}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-sky-300 hover:bg-sky-50 whitespace-nowrap cursor-pointer"
          >
            Rub Chin (GPIO 15)
          </button>
          <button
            type="button"
            onClick={onSimulatePoke}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-amber-300 hover:bg-amber-50 whitespace-nowrap cursor-pointer"
          >
            Quick Poke
          </button>
          <button
            type="button"
            onClick={onSimulateWalkUp}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-sky-300 hover:bg-sky-50 whitespace-nowrap cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>Walk Closer</span>
          </button>
        </div>
      </div>

      {/* Section 3: 18650 Battery & Charging Circuit */}
      <div className="p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BatteryCharging className="h-4 w-4 text-sky-600" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold text-slate-900">
              18650 Power & Charging
            </h2>
          </div>
          <span className="font-mono text-xs font-medium text-slate-700 tabular-nums">
            {cellVoltage} V · ~{estHours} h
          </span>
        </div>

        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <label htmlFor="battery-slider">Cell Charge (3000 mAh)</label>
            <span className="font-mono font-medium text-slate-900 tabular-nums">
              {state.batteryPercent}%
            </span>
          </div>
          <input
            id="battery-slider"
            type="range"
            min={5}
            max={100}
            step={1}
            value={state.batteryPercent}
            onChange={(e) => onBatteryChange(Number(e.target.value))}
            className="instrument-slider mt-2 w-full"
          />
        </div>

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onToggleCharging}
            className={`flex-1 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              state.isCharging
                ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {state.isCharging ? 'USB-C Plugged (Charging)' : 'Plug in USB-C Charger'}
          </button>

          <div className="flex items-center rounded-lg bg-slate-100 p-1" role="group" aria-label="ESP32 power mode">
            <button
              type="button"
              onClick={() => onPowerModeChange('active')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                state.powerMode === 'active'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Active
            </button>
            <button
              type="button"
              onClick={() => onPowerModeChange('light_sleep')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                state.powerMode === 'light_sleep'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sleep
            </button>
          </div>
        </div>
      </div>

      {/* Section 4: OLED Display & Speaker Output */}
      <div className="p-5">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-sky-600" aria-hidden="true" />
          <h2 className="font-display text-sm font-semibold text-slate-900">
            OLED & Speaker Output
          </h2>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5" role="group" aria-label="OLED phosphor color">
            {OLED_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onOledColorChange(c.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  state.oledColor === c.id
                    ? 'border-sky-600 bg-sky-50 text-sky-900'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span className={`h-2.5 w-2.5 rounded-full ${c.swatch}`} aria-hidden="true" />
                <span>{c.label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onTogglePixelGrid}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              state.pixelGrid
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            Pixel Matrix
          </button>
        </div>

        <div className="mt-3.5">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <label htmlFor="volume-slider">PAM8302A Speaker Gain</label>
            <span className="font-mono font-medium text-slate-900 tabular-nums">
              {state.soundMuted ? 'Muted' : `${Math.round(state.soundVolume * 100)}%`}
            </span>
          </div>
          <input
            id="volume-slider"
            type="range"
            min={0}
            max={100}
            step={5}
            value={state.soundMuted ? 0 : Math.round(state.soundVolume * 100)}
            onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
            className="instrument-slider mt-2 w-full"
          />
        </div>
      </div>
    </aside>
  );
}
