import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Zap } from 'lucide-react';
import type { HardwareState } from '../types/bot';
import { EMOTION_MAP } from '../data/hardwareData';
import { renderOledFrame } from '../utils/oledRenderer';

interface BotStageProps {
  state: HardwareState;
  audioActiveFreq: number | null;
  onHeadTouchStart: () => void;
  onHeadTouchEnd: () => void;
  onChinTouchStart: () => void;
  onChinTouchEnd: () => void;
  onDistanceChange: (mm: number) => void;
  onLookChange: (x: number, y: number) => void;
  onToggleSilhouette: (mode: 'cat' | 'bat') => void;
  onToggleMute: () => void;
}

export function BotStage({
  state,
  audioActiveFreq,
  onHeadTouchStart,
  onHeadTouchEnd,
  onChinTouchStart,
  onChinTouchEnd,
  onDistanceChange,
  onLookChange,
  onToggleSilhouette,
  onToggleMute,
}: BotStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const blinkRef = useRef({ nextBlinkAt: 2400, blinkStart: -1 });
  const [hoverTrackActive, setHoverTrackActive] = useState(false);

  // Smooth 60fps OLED canvas render loop
  useEffect(() => {
    let rafId = 0;

    const renderLoop = (now: number) => {
      const b = blinkRef.current;
      let blinkAmount = 0;

      if (state.emotion === 'sleepy' || state.emotion === 'low_battery') {
        blinkAmount = 0.2;
      } else if (now >= b.nextBlinkAt) {
        if (b.blinkStart < 0) b.blinkStart = now;
        const elapsed = now - b.blinkStart;
        const duration = 170;
        if (elapsed < duration) {
          blinkAmount = Math.sin((elapsed / duration) * Math.PI);
        } else {
          b.blinkStart = -1;
          b.nextBlinkAt = now + 2600 + Math.random() * 2400;
        }
      }

      if (canvasRef.current) {
        renderOledFrame(canvasRef.current, {
          emotion: state.emotion,
          silhouette: state.silhouette,
          oledColor: state.oledColor,
          pixelGrid: state.pixelGrid,
          lookX: state.lookOffsetX,
          lookY: state.lookOffsetY,
          blinkAmount,
          timeMs: now,
          batteryPercent: state.batteryPercent,
          isCharging: state.isCharging,
          distanceMm: state.distanceMm,
        });
      }

      rafId = requestAnimationFrame(renderLoop);
    };

    rafId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(rafId);
  }, [state]);

  const handleStageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setHoverTrackActive(true);
    onLookChange(Math.max(-1, Math.min(1, nx)), Math.max(-1, Math.min(1, ny)));
  };

  const handleStageMouseLeave = () => {
    setHoverTrackActive(false);
    onLookChange(0, 0);
  };

  // Realistic electrical telemetry calculation
  const cellVoltage = (3.15 + (state.batteryPercent / 100) * 1.05).toFixed(2);
  const baseEspMa = state.powerMode === 'active' ? 42 : 11;
  const oledMa = state.emotion === 'sleepy' ? 6 : 14;
  const tofMa = state.powerMode === 'active' ? 18 : 2;
  const audioMa = audioActiveFreq ? 85 : 0;
  const totalCurrentMa = baseEspMa + oledMa + tofMa + audioMa;

  const emotionMeta = EMOTION_MAP[state.emotion];
  const proximityRatio = Math.max(0, Math.min(1, (1200 - state.distanceMm) / 1150));

  const glowClass =
    state.oledColor === 'ice_blue'
      ? 'shadow-[0_0_32px_rgba(56,189,248,0.18)]'
      : state.oledColor === 'amber'
        ? 'shadow-[0_0_32px_rgba(245,158,11,0.18)]'
        : 'shadow-[0_0_32px_rgba(248,250,252,0.14)]';

  return (
    <section
      aria-label="Interactive ESP32 Bot Stage"
      className="flex flex-col rounded-xl border border-slate-200 bg-white"
    >
      {/* Top Stage Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900">
            Interactive Hardware Stage
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Move cursor to guide gaze · Touch crown or chin pads · Adjust proximity below
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Silhouette Mode Switcher */}
          <div className="flex items-center rounded-lg bg-slate-100 p-1" role="group" aria-label="Chassis silhouette">
            <button
              type="button"
              onClick={() => onToggleSilhouette('cat')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                state.silhouette === 'cat'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Cat Ears
            </button>
            <button
              type="button"
              onClick={() => onToggleSilhouette('bat')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                state.silhouette === 'bat'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bat Ears
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={state.soundMuted ? 'Unmute speaker' : 'Mute speaker'}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {state.soundMuted ? (
              <VolumeX className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
            )}
            <span>{state.soundMuted ? 'Muted' : 'Audio On'}</span>
          </button>
        </div>
      </div>

      {/* Physical Desk Bot Bench Area */}
      <div
        ref={stageRef}
        onMouseMove={handleStageMouseMove}
        onMouseLeave={handleStageMouseLeave}
        className="relative flex flex-col items-center justify-center overflow-hidden bg-[#F1F5F9] px-6 py-10 sm:py-12"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(148, 163, 184, 0.22) 1px, transparent 0)',
          backgroundSize: '20px 20px',
        }}
      >
        {/* Bot Enclosure Wrapper */}
        <div className="relative flex flex-col items-center select-none">
          {/* Ears SVG (Cat vs Bat silhouette) */}
          <div className="relative z-10 -mb-2 flex w-[308px] sm:w-[348px] justify-between px-4 pointer-events-none">
            {state.silhouette === 'cat' ? (
              <>
                <svg width="68" height="54" viewBox="0 0 68 54" fill="none" aria-hidden="true">
                  <path
                    d="M6 52 L16 8 C18 2 25 2 29 7 L62 48 Z"
                    fill="#111827"
                    stroke="#334155"
                    strokeWidth="1.5"
                  />
                  <path d="M16 44 L22 17 L48 44 Z" fill="#1E293B" />
                </svg>
                <svg width="68" height="54" viewBox="0 0 68 54" fill="none" aria-hidden="true">
                  <path
                    d="M62 52 L52 8 C50 2 43 2 39 7 L6 48 Z"
                    fill="#111827"
                    stroke="#334155"
                    strokeWidth="1.5"
                  />
                  <path d="M52 44 L46 17 L20 44 Z" fill="#1E293B" />
                </svg>
              </>
            ) : (
              <>
                <svg width="86" height="62" viewBox="0 0 86 62" fill="none" aria-hidden="true">
                  <path
                    d="M4 58 L8 6 C10 1 18 2 25 10 L42 26 L78 52 Z"
                    fill="#111827"
                    stroke="#334155"
                    strokeWidth="1.5"
                  />
                  <path d="M15 48 L17 18 L36 32 L54 49 Z" fill="#1E293B" />
                </svg>
                <svg width="86" height="62" viewBox="0 0 86 62" fill="none" aria-hidden="true">
                  <path
                    d="M82 58 L78 6 C76 1 68 2 61 10 L44 26 L8 52 Z"
                    fill="#111827"
                    stroke="#334155"
                    strokeWidth="1.5"
                  />
                  <path d="M71 48 L69 18 L50 32 L32 49 Z" fill="#1E293B" />
                </svg>
              </>
            )}
          </div>

          {/* Main Matte Anodized Chassis */}
          <div className="relative z-20 w-[332px] sm:w-[376px] rounded-[28px] border border-slate-700 bg-[#111827] p-5 shadow-xl">
            {/* Head Capacitive Touch Pad (GPIO 4) */}
            <button
              type="button"
              onPointerDown={onHeadTouchStart}
              onPointerUp={onHeadTouchEnd}
              onPointerLeave={onHeadTouchEnd}
              className={`mx-auto mb-3.5 flex h-9 w-48 items-center justify-center rounded-lg border text-[11px] font-mono transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                state.headTouchActive
                  ? 'border-sky-400 bg-sky-500/20 text-sky-200 scale-[0.98]'
                  : 'border-slate-700/90 bg-slate-800/70 text-slate-400 hover:border-slate-500 hover:text-slate-200'
              }`}
              title="Capacitive Touch0 (GPIO 4) — Click or press & hold to pet head"
            >
              {state.headTouchActive ? 'TOUCH0 ACTIVE · PETTING' : 'HEAD TOUCH PAD · GPIO 4'}
            </button>

            {/* Speaker Grille (Left & Right Flanks) */}
            <div className="relative flex items-center gap-2.5">
              {/* Left speaker vent */}
              <div className="hidden sm:flex flex-col gap-1.5 py-2" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((slot) => (
                  <span
                    key={slot}
                    className={`h-1.5 w-1.5 rounded-full transition-colors ${
                      audioActiveFreq ? 'bg-sky-400' : 'bg-slate-700'
                    }`}
                  />
                ))}
              </div>

              {/* 0.96" SSD1306 OLED Screen Module Bezel */}
              <div
                className={`relative flex-1 overflow-hidden rounded-xl border-2 border-slate-800 bg-[#04070D] p-2.5 transition-shadow ${glowClass}`}
              >
                <div className="mb-1.5 flex items-center justify-between text-[9px] font-mono text-slate-600">
                  <span>SSD1306 · 128×64</span>
                  <span>I2C 0x3C</span>
                </div>
                <canvas
                  ref={canvasRef}
                  width={512}
                  height={256}
                  className="block w-full aspect-[2/1] rounded-md bg-[#04070D]"
                  aria-label={`OLED screen displaying ${emotionMeta.label} expression`}
                />
              </div>

              {/* Right speaker vent */}
              <div className="hidden sm:flex flex-col gap-1.5 py-2" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((slot) => (
                  <span
                    key={slot}
                    className={`h-1.5 w-1.5 rounded-full transition-colors ${
                      audioActiveFreq ? 'bg-sky-400' : 'bg-slate-700'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Lower Hardware Strip: VL53L0X ToF Sensor + Chin Touch + USB-C */}
            <div className="mt-4 flex items-center justify-between gap-3">
              {/* VL53L0X Optical Window */}
              <div
                className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5"
                title="VL53L0X 940nm Time-of-Flight Laser Ranging Module (I2C 0x29)"
              >
                <div className="flex items-center gap-1" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full border border-slate-600 bg-slate-950 flex items-center justify-center">
                    <span
                      className={`h-1 w-1 rounded-full ${
                        state.distanceMm < 450 ? 'bg-rose-400' : 'bg-rose-900'
                      }`}
                    />
                  </span>
                  <span className="h-2.5 w-2.5 rounded-full border border-slate-600 bg-slate-950" />
                </div>
                <span className="font-mono text-[10px] text-slate-300 tabular-nums">
                  {state.distanceMm} mm
                </span>
              </div>

              {/* Chin Capacitive Touch Pad (GPIO 15) */}
              <button
                type="button"
                onPointerDown={onChinTouchStart}
                onPointerUp={onChinTouchEnd}
                onPointerLeave={onChinTouchEnd}
                className={`flex-1 rounded-lg border py-1.5 px-2.5 text-center font-mono text-[11px] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                  state.chinTouchActive
                    ? 'border-sky-400 bg-sky-500/20 text-sky-200 scale-[0.98]'
                    : 'border-slate-700/90 bg-slate-800/70 text-slate-400 hover:border-slate-500 hover:text-slate-200'
                }`}
                title="Capacitive Touch3 (GPIO 15) — Click or hold to rub chin"
              >
                {state.chinTouchActive ? 'PURR TOUCH' : 'CHIN · GPIO 15'}
              </button>

              {/* USB-C Port Indicator */}
              <div
                className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 font-mono text-[10px] ${
                  state.isCharging
                    ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-700/80 bg-slate-900 text-slate-500'
                }`}
                title="TP4056 USB-C 5V Charging Port"
              >
                <Zap className="h-3 w-3" aria-hidden="true" />
                <span>{state.isCharging ? 'CHG' : 'USB'}</span>
              </div>
            </div>
          </div>

          {/* VL53L0X Proximity Beam & Interactive Approach Ruler */}
          <div className="mt-5 w-full max-w-[376px] rounded-lg border border-slate-200 bg-white/95 px-4 py-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">
                VL53L0X Approach Zone
              </span>
              <span className="font-mono text-slate-900 tabular-nums">
                {state.distanceMm} mm
                <span className="ml-2 text-slate-500">
                  {state.distanceMm < 140
                    ? 'Startle Range'
                    : state.distanceMm < 450
                      ? 'Approach Detected'
                      : 'Clear Field'}
                </span>
              </span>
            </div>

            <div className="mt-2.5 flex items-center gap-3">
              <span className="font-mono text-[10px] text-slate-400 tabular-nums">50mm</span>
              <div className="relative flex-1 flex items-center">
                <input
                  type="range"
                  min={50}
                  max={1200}
                  step={10}
                  value={state.distanceMm}
                  onChange={(e) => onDistanceChange(Number(e.target.value))}
                  aria-label="VL53L0X person distance in millimeters"
                  className="instrument-slider w-full"
                />
              </div>
              <span className="font-mono text-[10px] text-slate-400 tabular-nums">1200mm</span>
            </div>

            {/* Visual proximity intensity bar */}
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full transition-all duration-150 ${
                  state.distanceMm < 140
                    ? 'bg-rose-500'
                    : state.distanceMm < 450
                      ? 'bg-sky-600'
                      : 'bg-slate-300'
                }`}
                style={{ width: `${Math.round(proximityRatio * 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Precision Telemetry Readout Strip */}
      <div className="grid grid-cols-2 divide-y divide-slate-200 border-t border-slate-200 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="px-5 py-3.5">
          <div className="text-[11px] font-medium text-slate-500">Emotion State</div>
          <div className="mt-0.5 flex items-baseline gap-2">
            <span className="font-display text-base font-semibold text-slate-900">
              {emotionMeta.label}
            </span>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              {state.autoMood ? 'Auto FSM' : 'Manual'}
            </span>
          </div>
        </div>

        <div className="px-5 py-3.5">
          <div className="text-[11px] font-medium text-slate-500">18650 Cell Rail</div>
          <div className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
            {cellVoltage} V
            <span className="ml-1.5 text-xs font-normal text-slate-500">
              / {state.batteryPercent}%
            </span>
          </div>
        </div>

        <div className="px-5 py-3.5">
          <div className="text-[11px] font-medium text-slate-500">System Draw</div>
          <div className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
            {totalCurrentMa} mA
            <span className="ml-1.5 text-xs font-normal text-slate-500">
              {state.powerMode === 'active' ? '3.3V Active' : 'Light Sleep'}
            </span>
          </div>
        </div>

        <div className="px-5 py-3.5">
          <div className="text-[11px] font-medium text-slate-500">Last Event</div>
          <div className="mt-0.5 truncate font-mono text-xs font-medium text-slate-700" title={state.lastTrigger}>
            {hoverTrackActive ? 'Cursor gaze tracking' : state.lastTrigger}
          </div>
        </div>
      </div>
    </section>
  );
}
