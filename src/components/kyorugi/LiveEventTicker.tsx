import { Activity, Info } from 'lucide-react';
import type { RoundLogEvent } from '../../types/taekwondo';

export interface LiveEventTickerProps {
  log: RoundLogEvent[];
}

export function LiveEventTicker({ log }: LiveEventTickerProps) {
  const recent = [...log].reverse().slice(0, 6);

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.45fr_1fr]">
      {/* Live Olympic Judge Log */}
      <div className="hud-card rounded-2xl p-3.5">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F0B93A]">
            <Activity className="h-3.5 w-3.5" />
            Live WT Competition Telemetry Log
          </div>
          <span className="font-score text-[10px] text-[#A9B2C3]">
            {log.length} events
          </span>
        </div>

        {recent.length === 0 ? (
          <div className="rounded-lg border border-dashed border-white/10 bg-white/3 px-3 py-2 text-xs text-[#A9B2C3]">
            Awaiting opening exchange. Step into range with <kbd className="rounded bg-white/10 px-1 text-white">D</kbd> and strike with <kbd className="rounded bg-white/10 px-1 text-white">J</kbd>–<kbd className="rounded bg-white/10 px-1 text-white">O</kbd>.
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {recent.map((ev) => {
              const badgeColor =
                ev.type === 'gam-jeom'
                  ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                  : ev.type === 'ivr-overturn'
                    ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                    : ev.corner === 'chung'
                      ? 'border-[#1E6BFF]/40 bg-[#1E6BFF]/15 text-[#93C5FD]'
                      : 'border-[#E63946]/40 bg-[#E63946]/15 text-[#FCA5A5]';

              return (
                <div
                  key={ev.id}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${badgeColor}`}
                >
                  <span className="font-score text-[10px] opacity-75">
                    R{ev.round}·{Math.ceil(ev.timeRemainingSec)}s
                  </span>
                  <span>{ev.description}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Official WT Scoring & Rule Cheat Strip */}
      <div className="hud-card rounded-2xl p-3.5">
        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-300">
          <Info className="h-3.5 w-3.5" />
          WT Olympic Scoring Reference
        </div>
        <div className="grid grid-cols-3 gap-1.5 font-score text-[10px] font-bold">
          <div className="rounded-lg border border-white/10 bg-[#0A0F1A] px-2 py-1 text-sky-300">
            1PT · Punch
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0A0F1A] px-2 py-1 text-blue-300">
            2PT · Hogu Kick
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0A0F1A] px-2 py-1 text-purple-300">
            3PT · Head Kick
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0A0F1A] px-2 py-1 text-amber-300">
            4PT · Spin Hogu
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0A0F1A] px-2 py-1 text-rose-300">
            5PT · Spin Head
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0A0F1A] px-2 py-1 text-emerald-300">
            12 PTG · 5 GJ
          </div>
        </div>
      </div>
    </div>
  );
}
