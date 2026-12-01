import { useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { FIRMWARE_SECTIONS } from '../data/hardwareData';

interface FirmwareViewProps {
  onDownloadFull: () => void;
}

type SectionKey = keyof typeof FIRMWARE_SECTIONS;

const SECTION_TABS: { id: SectionKey; label: string }[] = [
  { id: 'full', label: 'Full Sketch (.ino)' },
  { id: 'oled', label: 'OLED Face Engine' },
  { id: 'sensors', label: 'VL53L0X & Touch FSM' },
  { id: 'power', label: '18650 ADC & Audio' },
];

export function FirmwareView({ onDownloadFull }: FirmwareViewProps) {
  const [activeSection, setActiveSection] = useState<SectionKey>('full');
  const [copied, setCopied] = useState(false);

  const current = FIRMWARE_SECTIONS[activeSection];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(current.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900">
            ESP32 Arduino / PlatformIO Firmware
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Non-blocking emotion state machine using Adafruit SSD1306, Adafruit VL53L0X, ESP32 TouchRead, and LEDC audio.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy Snippet</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onDownloadFull}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-sky-700 whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download MoodCat_ESP32.ino</span>
          </button>
        </div>
      </div>

      {/* Section Switcher + Code Container */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {SECTION_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeSection === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 font-mono text-xs text-slate-500">
            <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{current.title}</span>
          </div>
        </div>

        <div className="border-b border-slate-200 bg-slate-50 px-5 py-2.5 text-xs text-slate-600">
          {current.subtitle}
        </div>

        <pre className="max-h-[540px] overflow-auto bg-[#0F172A] p-6 font-mono text-xs leading-relaxed text-slate-200">
          <code>{current.code}</code>
        </pre>
      </div>

      {/* Required Libraries Strip */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-6 md:grid-cols-3">
        <div>
          <div className="font-mono text-xs font-semibold text-slate-900">
            Adafruit_SSD1306 + Adafruit_GFX
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Drives the 128×64 I2C OLED at 400 kHz fast-mode clock for smooth 30 FPS blinking and eye tracking.
          </p>
        </div>
        <div>
          <div className="font-mono text-xs font-semibold text-slate-900">
            Adafruit_VL53L0X
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Polls non-blocking continuous range measurements via <code className="font-mono text-slate-800">isRangeComplete()</code> without stalling animations.
          </p>
        </div>
        <div>
          <div className="font-mono text-xs font-semibold text-slate-900">
            ESP32 Arduino Core 3.x
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Provides native <code className="font-mono text-slate-800">touchRead()</code> capacitive sensing and <code className="font-mono text-slate-800">ledcWriteTone()</code> speaker synthesis.
          </p>
        </div>
      </div>
    </div>
  );
}
