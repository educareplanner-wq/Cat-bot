import { useState } from 'react';
import { Cpu, Zap } from 'lucide-react';
import { WIRING_COMPONENTS } from '../data/hardwareData';

export function HardwareWiringView() {
  const [selectedId, setSelectedId] = useState<string>('esp32');
  const selected = WIRING_COMPONENTS.find((c) => c.id === selectedId) ?? WIRING_COMPONENTS[0];
  const totalBom = WIRING_COMPONENTS.reduce((sum, item) => sum + item.estimatedCostUsd, 0);

  const isHighlighted = (id: string) => selectedId === id;

  return (
    <div className="space-y-8">
      {/* Top Intro + Interactive Schematic Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Left: Interactive System Block & Pinout Schematic */}
        <div className="lg:col-span-8 flex flex-col rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
            <div>
              <h1 className="font-display text-lg font-semibold text-slate-900">
                System Schematic & Power Architecture
              </h1>
              <p className="mt-0.5 text-xs text-slate-500">
                Select any hardware module to inspect GPIO assignments, bus addresses, and wiring notes
              </p>
            </div>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              I2C 400 kHz · 3.3 V Logic / 5.0 V Audio
            </span>
          </div>

          <div className="flex-1 bg-[#F8FAFC] p-5 overflow-x-auto">
            <svg
              viewBox="0 0 820 470"
              className="w-full min-w-[640px] h-auto select-none"
              role="img"
              aria-label="Interactive ESP32 MoodCat wiring schematic"
            >
              {/* Subtle Blueprint Grid */}
              <defs>
                <pattern id="pcbGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E2E8F0" strokeWidth="0.7" />
                </pattern>
              </defs>
              <rect width="820" height="470" fill="url(#pcbGrid)" rx="10" />

              {/* Orthogonal Wiring Traces */}
              {/* I2C Bus (GPIO 21 / 22) from ESP32 to OLED & VL53L0X */}
              <path
                d="M 460 175 L 545 175 L 545 92 L 580 92"
                fill="none"
                stroke={isHighlighted('oled') || isHighlighted('esp32') ? '#0284C7' : '#94A3B8'}
                strokeWidth={isHighlighted('oled') ? '2.5' : '1.75'}
              />
              <path
                d="M 545 175 L 545 215 L 580 215"
                fill="none"
                stroke={isHighlighted('vl53l0x') || isHighlighted('esp32') ? '#0284C7' : '#94A3B8'}
                strokeWidth={isHighlighted('vl53l0x') ? '2.5' : '1.75'}
              />

              {/* Capacitive Touch (GPIO 4, GPIO 15) */}
              <path
                d="M 460 285 L 545 285 L 545 340 L 580 340"
                fill="none"
                stroke={isHighlighted('touch') || isHighlighted('esp32') ? '#0284C7' : '#94A3B8'}
                strokeWidth={isHighlighted('touch') ? '2.5' : '1.75'}
              />

              {/* Speaker Amp (GPIO 25, 26) */}
              <path
                d="M 300 295 L 230 295 L 230 355 L 200 355"
                fill="none"
                stroke={isHighlighted('speaker') || isHighlighted('esp32') ? '#0284C7' : '#94A3B8'}
                strokeWidth={isHighlighted('speaker') ? '2.5' : '1.75'}
              />

              {/* Power Stage: Battery <-> TP4056 -> LDO/Boost -> ESP32 */}
              <path
                d="M 190 95 L 240 95"
                fill="none"
                stroke={isHighlighted('battery') || isHighlighted('power') ? '#059669' : '#94A3B8'}
                strokeWidth="2"
              />
              <path
                d="M 190 195 L 240 195"
                fill="none"
                stroke={isHighlighted('power') || isHighlighted('esp32') ? '#059669' : '#94A3B8'}
                strokeWidth="2"
              />
              {/* 3.3V Rail from Power Stage to ESP32 */}
              <path
                d="M 380 128 L 380 155"
                fill="none"
                stroke={isHighlighted('power') || isHighlighted('esp32') ? '#D97706' : '#94A3B8'}
                strokeWidth="2"
              />
              {/* Battery ADC sense (GPIO 34) */}
              <path
                d="M 110 132 L 110 250 L 300 250"
                fill="none"
                strokeDasharray="5 4"
                stroke={isHighlighted('battery') || isHighlighted('esp32') ? '#0284C7' : '#94A3B8'}
                strokeWidth="1.6"
              />
              {/* 5V Boost to Speaker Amp */}
              <path
                d="M 240 218 L 125 218 L 125 320"
                fill="none"
                stroke={isHighlighted('power') || isHighlighted('speaker') ? '#D97706' : '#94A3B8'}
                strokeWidth="1.75"
              />

              {/* Trace Labels */}
              <text x="485" y="167" className="fill-slate-600 text-[10px] font-mono">
                SDA 21 / SCL 22
              </text>
              <text x="485" y="278" className="fill-slate-600 text-[10px] font-mono">
                GPIO 4 / 15
              </text>
              <text x="205" y="287" className="fill-slate-600 text-[10px] font-mono">
                GPIO 25 / 26
              </text>
              <text x="158" y="244" className="fill-slate-600 text-[10px] font-mono">
                100k/100k → GPIO 34
              </text>
              <text x="388" y="146" className="fill-amber-700 text-[10px] font-mono">
                3.3 V LDO
              </text>
              <text x="132" y="275" className="fill-amber-700 text-[10px] font-mono">
                5 V Boost
              </text>

              {/* NODE 1: 18650 Battery */}
              <g
                onClick={() => setSelectedId('battery')}
                className="cursor-pointer"
              >
                <rect
                  x="30"
                  y="45"
                  width="160"
                  height="86"
                  rx="8"
                  fill="#FFFFFF"
                  stroke={isHighlighted('battery') ? '#0284C7' : '#CBD5E1'}
                  strokeWidth={isHighlighted('battery') ? '2.5' : '1.25'}
                />
                <text x="44" y="72" className="fill-slate-900 text-[13px] font-semibold">
                  18650 Li-Ion Cell
                </text>
                <text x="44" y="92" className="fill-slate-500 text-[11px] font-mono">
                  3.7 V nom · 3000 mAh
                </text>
                <text x="44" y="112" className="fill-sky-700 text-[10px] font-mono">
                  B+ / B- → TP4056
                </text>
              </g>

              {/* NODE 2: Charging & Voltage Conversion */}
              <g
                onClick={() => setSelectedId('power')}
                className="cursor-pointer"
              >
                <rect
                  x="240"
                  y="42"
                  width="220"
                  height="86"
                  rx="8"
                  fill="#FFFFFF"
                  stroke={isHighlighted('power') ? '#0284C7' : '#CBD5E1'}
                  strokeWidth={isHighlighted('power') ? '2.5' : '1.25'}
                />
                <text x="256" y="69" className="fill-slate-900 text-[13px] font-semibold">
                  TP4056 + LDO + Boost
                </text>
                <text x="256" y="89" className="fill-slate-500 text-[11px] font-mono">
                  USB-C 5V IN · DW01A Prot
                </text>
                <text x="256" y="109" className="fill-amber-700 text-[10px] font-mono">
                  MCP1700 3.3V + MT3608 5V
                </text>
              </g>

              {/* NODE 3: ESP32 Brain */}
              <g
                onClick={() => setSelectedId('esp32')}
                className="cursor-pointer"
              >
                <rect
                  x="300"
                  y="155"
                  width="160"
                  height="168"
                  rx="10"
                  fill="#0F172A"
                  stroke={isHighlighted('esp32') ? '#38BDF8' : '#334155'}
                  strokeWidth={isHighlighted('esp32') ? '2.5' : '1.5'}
                />
                <text x="318" y="185" className="fill-white text-[14px] font-semibold">
                  ESP32-WROOM-32
                </text>
                <text x="318" y="205" className="fill-slate-400 text-[10px] font-mono">
                  Main Brain · 240 MHz
                </text>
                <text x="318" y="232" className="fill-sky-300 text-[10px] font-mono">
                  GPIO 21/22 : I2C Bus
                </text>
                <text x="318" y="250" className="fill-sky-300 text-[10px] font-mono">
                  GPIO 19    : XSHUT
                </text>
                <text x="318" y="268" className="fill-sky-300 text-[10px] font-mono">
                  GPIO 4/15  : Touch
                </text>
                <text x="318" y="286" className="fill-sky-300 text-[10px] font-mono">
                  GPIO 25/26 : Speaker
                </text>
                <text x="318" y="304" className="fill-sky-300 text-[10px] font-mono">
                  GPIO 34    : VBAT ADC
                </text>
              </g>

              {/* NODE 4: SSD1306 OLED */}
              <g
                onClick={() => setSelectedId('oled')}
                className="cursor-pointer"
              >
                <rect
                  x="580"
                  y="45"
                  width="210"
                  height="96"
                  rx="8"
                  fill="#FFFFFF"
                  stroke={isHighlighted('oled') ? '#0284C7' : '#CBD5E1'}
                  strokeWidth={isHighlighted('oled') ? '2.5' : '1.25'}
                />
                <text x="596" y="72" className="fill-slate-900 text-[13px] font-semibold">
                  0.96" SSD1306 OLED
                </text>
                <text x="596" y="92" className="fill-slate-500 text-[11px] font-mono">
                  128×64 Face · Addr 0x3C
                </text>
                <text x="596" y="114" className="fill-sky-700 text-[10px] font-mono">
                  VCC 3.3V · SDA 21 · SCL 22
                </text>
              </g>

              {/* NODE 5: VL53L0X ToF */}
              <g
                onClick={() => setSelectedId('vl53l0x')}
                className="cursor-pointer"
              >
                <rect
                  x="580"
                  y="170"
                  width="210"
                  height="96"
                  rx="8"
                  fill="#FFFFFF"
                  stroke={isHighlighted('vl53l0x') ? '#0284C7' : '#CBD5E1'}
                  strokeWidth={isHighlighted('vl53l0x') ? '2.5' : '1.25'}
                />
                <text x="596" y="197" className="fill-slate-900 text-[13px] font-semibold">
                  VL53L0X ToF Sensor
                </text>
                <text x="596" y="217" className="fill-slate-500 text-[11px] font-mono">
                  Laser Ranging · Addr 0x29
                </text>
                <text x="596" y="239" className="fill-sky-700 text-[10px] font-mono">
                  SDA 21 · SCL 22 · XSHUT 19
                </text>
              </g>

              {/* NODE 6: Capacitive Touch Pads */}
              <g
                onClick={() => setSelectedId('touch')}
                className="cursor-pointer"
              >
                <rect
                  x="580"
                  y="295"
                  width="210"
                  height="96"
                  rx="8"
                  fill="#FFFFFF"
                  stroke={isHighlighted('touch') ? '#0284C7' : '#CBD5E1'}
                  strokeWidth={isHighlighted('touch') ? '2.5' : '1.25'}
                />
                <text x="596" y="322" className="fill-slate-900 text-[13px] font-semibold">
                  Capacitive Touch Pads
                </text>
                <text x="596" y="342" className="fill-slate-500 text-[11px] font-mono">
                  Head Pet & Chin Rub Foil
                </text>
                <text x="596" y="364" className="fill-sky-700 text-[10px] font-mono">
                  GPIO 4 (T0) · GPIO 15 (T3)
                </text>
              </g>

              {/* NODE 7: Speaker + PAM8302A */}
              <g
                onClick={() => setSelectedId('speaker')}
                className="cursor-pointer"
              >
                <rect
                  x="30"
                  y="320"
                  width="170"
                  height="96"
                  rx="8"
                  fill="#FFFFFF"
                  stroke={isHighlighted('speaker') ? '#0284C7' : '#CBD5E1'}
                  strokeWidth={isHighlighted('speaker') ? '2.5' : '1.25'}
                />
                <text x="46" y="347" className="fill-slate-900 text-[13px] font-semibold">
                  8Ω Speaker + Amp
                </text>
                <text x="46" y="367" className="fill-slate-500 text-[11px] font-mono">
                  PAM8302A Class-D (5V)
                </text>
                <text x="46" y="389" className="fill-sky-700 text-[10px] font-mono">
                  GPIO 25 (DAC) · GPIO 26 (SD)
                </text>
              </g>
            </svg>
          </div>
        </div>

        {/* Right: Selected Component Inspector */}
        <div className="lg:col-span-4 flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-sky-700">
              <Cpu className="h-4 w-4" aria-hidden="true" />
              <span>Component Inspector</span>
            </div>
            <h2 className="mt-2 font-display text-xl font-semibold text-slate-900">
              {selected.name}
            </h2>
            <p className="mt-1 font-mono text-xs text-slate-500">
              {selected.partNumber}
            </p>

            <div className="mt-5 space-y-4 border-t border-slate-200 pt-4 text-sm">
              <div>
                <div className="text-xs font-medium text-slate-500">Function</div>
                <div className="mt-0.5 text-slate-900">{selected.role}</div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">Bus & Interface</div>
                <div className="mt-0.5 font-mono text-xs text-slate-800">{selected.interfaceBus}</div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">Supply Rail</div>
                <div className="mt-0.5 font-mono text-xs text-slate-800">{selected.voltage}</div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">Pin Connections</div>
                <ul className="mt-1.5 space-y-1 font-mono text-xs text-slate-700">
                  {selected.pins.map((pin) => (
                    <li key={pin} className="border-b border-slate-100 pb-1 last:border-b-0">
                      {pin}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">Engineering Notes</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {selected.notes}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4 text-xs">
            <span className="text-slate-500">Unit Est. Cost</span>
            <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
              ${selected.estimatedCostUsd.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Bill of Materials Table */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-sky-600" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-slate-900">
              Complete Bill of Materials & Pinout Map
            </h2>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
            Total Est. Build: ${totalBom.toFixed(2)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="px-6 py-3">Subsystem</th>
                <th className="px-6 py-3">Part / IC</th>
                <th className="px-6 py-3">Interface</th>
                <th className="px-6 py-3">Voltage Rail</th>
                <th className="px-6 py-3 text-right">Est. Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {WIRING_COMPONENTS.map((comp) => {
                const active = comp.id === selectedId;
                return (
                  <tr
                    key={comp.id}
                    onClick={() => setSelectedId(comp.id)}
                    className={`cursor-pointer transition-colors ${
                      active ? 'bg-sky-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="px-6 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                      {comp.name}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {comp.partNumber}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-slate-600">
                      {comp.interfaceBus}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {comp.voltage}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs font-medium text-slate-900 tabular-nums whitespace-nowrap">
                      ${comp.estimatedCostUsd.toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
