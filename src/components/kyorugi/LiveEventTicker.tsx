import { Activity, Info } from 'lucide-react';
import type { RoundLogEvent } from '../../types/taekwondo';
import { useI18n } from '../../i18n';

export interface LiveEventTickerProps {
  log: RoundLogEvent[];
}

export function LiveEventTicker({ log }: LiveEventTickerProps) {
  const { locale } = useI18n();
  const recent = [...log].reverse().slice(0, 6);

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.45fr_1fr]">
      <div className="hud-card rounded-2xl p-3.5">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F0B93A]">
            <Activity className="h-3.5 w-3.5" />
            {locale === 'zh'
              ? 'WT 实时电子裁判日志'
              : locale === 'ko'
                ? 'WT 실시간 경기 기록'
                : 'Live WT Competition Telemetry Log'}
          </div>
          <span className="font-score text-[10px] text-[#A9B2C3]">
            {log.length}
          </span>
        </div>

        {recent.length === 0 ? (
          <div className="rounded-lg border border-dashed border-white/10 bg-white/3 px-3 py-2 text-xs text-[#A9B2C3]">
            {locale === 'zh'
              ? '使用 A/D/W/S/Q/E/Space 运步控距，Z/X/C 假动作，1/2/3 三区格挡，H/J/K/L/M/U/I/Y/O 进攻连招！'
              : locale === 'ko'
                ? 'A/D/W/S/Q/E/Space 스텝, Z/X/C 페이크, 1/2/3 3구역 막기, H~O 발차기로 경기를 시작하세요!'
                : 'Use A/D/W/S/Q/E/Space footwork, Z/X/C feints, 1/2/3 3-zone blocks, and H/J/K/L/M/U/I/Y/O strikes!'}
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

      <div className="hud-card rounded-2xl p-3.5">
        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-300">
          <Info className="h-3.5 w-3.5" />
          {locale === 'zh'
            ? 'WT 奥运计分与胜负规则'
            : locale === 'ko'
              ? 'WT 올림픽 채점 기준'
              : 'WT Olympic Scoring Reference'}
        </div>
        <div className="grid grid-cols-3 gap-1.5 font-score text-[10px] font-bold">
          <div className="rounded-lg border border-white/10 bg-[#0A0F1A] px-2 py-1 text-sky-300">
            1PT · {locale === 'zh' ? '中段直拳' : 'Punch'}
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0A0F1A] px-2 py-1 text-blue-300">
            2PT · {locale === 'zh' ? '躯干腿法' : 'Hogu Kick'}
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0A0F1A] px-2 py-1 text-purple-300">
            3PT · {locale === 'zh' ? '高位击头' : 'Head Kick'}
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0A0F1A] px-2 py-1 text-amber-300">
            4PT · {locale === 'zh' ? '转身躯干' : 'Spin Hogu'}
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0A0F1A] px-2 py-1 text-rose-300">
            5PT · {locale === 'zh' ? '转身击头' : 'Spin Head'}
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0A0F1A] px-2 py-1 text-emerald-300">
            12 PTG · 5 GJ
          </div>
        </div>
      </div>
    </div>
  );
}
