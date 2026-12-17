import {
  Bot,
  Clock,
  Gamepad2,
  Play,
  Shield,
  Star,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import type { ControlMode, OlympicWeightClass } from '../../types/taekwondo';
import { useI18n } from '../../i18n';
import { KoreanTerm } from '../common/KoreanTerm';
import type { AiArchetypeId } from '../../engine/combat/combatTypes';
import { AI_ARCHETYPE_LIST } from '../../engine/combat/aiBrains';

export interface MatchSetupPanelProps {
  weightClasses: OlympicWeightClass[];
  selectedWeightClassId: string;
  onSelectWeightClass: (id: string) => void;
  selectedAiId: AiArchetypeId;
  onSelectAi: (id: AiArchetypeId) => void;
  controlMode: ControlMode;
  onSelectControlMode: (mode: ControlMode) => void;
  gamepadCount?: number;
  roundDurationSec: 45 | 60 | 120;
  onSelectRoundDuration: (sec: 45 | 60 | 120) => void;
  olympicRating: number;
  wins: number;
  losses: number;
  onStartMatch: () => void;
}

export function MatchSetupPanel({
  weightClasses,
  selectedWeightClassId,
  onSelectWeightClass,
  selectedAiId,
  onSelectAi,
  controlMode,
  onSelectControlMode,
  gamepadCount = 0,
  roundDurationSec,
  onSelectRoundDuration,
  olympicRating,
  wins,
  losses,
  onStartMatch,
}: MatchSetupPanelProps) {
  const { locale, t, lt, pick } = useI18n();
  const selectedWeight =
    weightClasses.find((w) => w.id === selectedWeightClassId) ?? weightClasses[0];

  return (
    <div className="space-y-4">
      <div className="hud-card relative overflow-hidden rounded-2xl p-5 sm:p-6">
        <div className="taegeuk-accent-bar absolute inset-x-0 top-0 h-[3px]" />
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#F0B93A]/35 bg-[#F0B93A]/12 px-3 py-1 text-[11px] font-bold tracking-wider text-[#FFD466]">
              <Trophy className="h-3.5 w-3.5" />
              {locale === 'zh'
                ? 'WT 三局两胜奥运规则 · 真3D八角赛场'
                : locale === 'ko'
                  ? 'WT 3판 2선승 올림픽 규칙 · 3D 팔각 경기장'
                  : 'WORLD TAEKWONDO BEST-OF-3 · TRUE 3D OCTAGON'}
            </div>
            <h2 className="font-display-regal mt-2 text-2xl font-bold text-[#F5F2EB] sm:text-3xl">
              {locale === 'zh'
                ? '配置奥运实战对阵与公斤级别'
                : locale === 'ko'
                  ? '올림픽 겨루기 대전 및 체급 설정'
                  : 'CONFIGURE OLYMPIC BOUT & DIVISION'}
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#A9B2C3] sm:text-sm">
              {locale === 'zh'
                ? '体验9大步法、3种晃动假动作、上中下三区格挡与完美弹反、可取消腿法连招、电子护具力度门槛及全3D战局录像复盘。'
                : locale === 'ko'
                  ? '9대 스텝, 3종 페이크, 상중하 3구역 막기·저스트 블록, 캔슬 콤보, 전자호구 강도 판정과 3D 리플레이 분석을 경험하세요.'
                  : 'Fight with 9 tactical footworks, 3 feints, High/Mid/Low 3-zone blocking & Just-Block counters, cancelable combos, PSS thresholds, and 3D Replay Review.'}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="rounded-xl border border-white/10 bg-[#0A0F1A] px-4 py-2.5 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#A9B2C3]">
                {locale === 'zh' ? 'WT 积分' : 'Olympic Elo'}
              </div>
              <div className="font-score text-xl font-extrabold text-[#FFD466]">
                {olympicRating}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0A0F1A] px-4 py-2.5 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#A9B2C3]">
                {locale === 'zh' ? '生涯战绩' : 'Record'}
              </div>
              <div className="font-score text-xl font-extrabold text-white">
                <span className="text-emerald-400">{wins}W</span>
                <span className="mx-1 text-white/30">-</span>
                <span className="text-rose-400">{losses}L</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Control Mode Toggle: Solo vs Adaptive AI OR Local 2-Player Versus + Gamepad status */}
      <div className="hud-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#F0B93A]" />
            <h3 className="font-display-regal text-sm font-bold text-[#F5F2EB]">
              {t('controls.modeLabel')}
            </h3>
            <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/35 bg-sky-500/12 px-2.5 py-0.5 text-[10px] font-semibold text-sky-200">
              <Gamepad2 className="h-3 w-3" />
              {gamepadCount > 0
                ? t('controls.gamepadConnected', { count: gamepadCount })
                : t('controls.gamepadReady')}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:w-auto">
            <button
              type="button"
              onClick={() => onSelectControlMode('solo-ai')}
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-extrabold transition ${
                controlMode === 'solo-ai'
                  ? 'border-[#1E6BFF] bg-[#1E6BFF]/22 text-white shadow-[0_0_16px_rgba(30,107,255,0.28)]'
                  : 'border-white/10 bg-[#0A0F1A] text-[#A9B2C3] hover:border-white/25 hover:text-white'
              }`}
            >
              <Bot className="h-4 w-4" />
              <span>{t('controls.soloAi')}</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectControlMode('local-2p')}
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-extrabold transition ${
                controlMode === 'local-2p'
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100 shadow-[0_0_16px_rgba(34,197,139,0.28)]'
                  : 'border-white/10 bg-[#0A0F1A] text-[#A9B2C3] hover:border-white/25 hover:text-white'
              }`}
            >
              <Users className="h-4 w-4" />
              <span>{t('controls.local2p')}</span>
            </button>
          </div>
        </div>

        {controlMode === 'local-2p' && (
          <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-white/10 pt-3 text-[11px] md:grid-cols-2">
            <div className="rounded-xl border border-[#1E6BFF]/35 bg-[#1E6BFF]/10 px-3 py-2">
              <div className="font-bold text-[#93C5FD]">{t('controls.p1Chung')}</div>
              <div className="mt-1 text-[#C8D0DF]">
                {locale === 'zh'
                  ? '步法: WASD / Q E / Space · 三区格挡: 1 2 3 · 假动作: Z X C · 腿法: H J K L M U I Y O (或手柄1)'
                  : locale === 'ko'
                    ? '스텝: WASD / Q E / Space · 3구역 막기: 1 2 3 · 페이크: Z X C · 공격: H J K L M U I Y O (패드1)'
                    : 'Footwork: WASD / Q E / Space · Blocks: 1/2/3 · Feints: Z/X/C · Strikes: H J K L M U I Y O (or Pad 1)'}
              </div>
            </div>
            <div className="rounded-xl border border-[#E63946]/35 bg-[#E63946]/10 px-3 py-2">
              <div className="font-bold text-[#FCA5A5]">{t('controls.p2Hong')}</div>
              <div className="mt-1 text-[#C8D0DF]">
                {locale === 'zh'
                  ? '步法: ← → ↑ ↓ / , . / Enter · 三区格挡: 7 8 9 · 假动作: 0 · 腿法: P [ ] ; \' / 或小键盘 1-6 (或手柄2)'
                  : locale === 'ko'
                    ? '스텝: ← → ↑ ↓ / , . / Enter · 3구역 막기: 7 8 9 · 페이크: 0 · 공격: P [ ] ; \' / 또는 넘패드 1-6 (패드2)'
                    : 'Footwork: Arrows / , . / Enter · Blocks: 7/8/9 · Feint: 0 · Strikes: P [ ] ; \' / or Numpad 1-6 (or Pad 2)'}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.35fr_1fr]">
        {/* AI Archetype Selector */}
        <div
          className={`hud-card rounded-2xl p-5 transition ${
            controlMode === 'local-2p' ? 'opacity-65' : ''
          }`}
        >
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Swords className="h-4 w-4 text-[#E63946]" />
              <h3 className="font-display-regal text-base font-bold text-[#F5F2EB]">
                {controlMode === 'local-2p'
                  ? locale === 'zh'
                    ? '本地双人对战已启用 · 红方由玩家2实时操控'
                    : locale === 'ko'
                      ? '로컬 2인 대전 활성 · 홍 코너는 플레이어 2가 조작'
                      : 'LOCAL 2P ACTIVE · HUMAN PLAYER 2 CONTROLS HONG'
                  : locale === 'zh'
                    ? '选择红方自适应 AI 对手流派'
                    : locale === 'ko'
                      ? '홍 코너 적응형 AI 상대 선택'
                      : 'SELECT ADAPTIVE AI OPPONENT (HONG)'}
              </h3>
            </div>
            <KoreanTerm hangul="홍 선수" size="xs" variant="pill" />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {AI_ARCHETYPE_LIST.map((ai) => {
              const isSelected = ai.id === selectedAiId;
              return (
                <div
                  key={ai.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectAi(ai.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectAi(ai.id);
                    }
                  }}
                  className={`group flex cursor-pointer flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                    isSelected
                      ? 'hong-glow border-[#E63946] bg-gradient-to-br from-[#E63946]/20 to-[#111722]'
                      : 'border-white/10 bg-[#0A0F1A]/90 hover:border-white/25 hover:bg-[#131C2E]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <KoreanTerm hangul={ai.koreanTitle} size="xs" variant="inline" />
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 4 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3 w-3 ${
                              i < ai.difficultyStars
                                ? 'fill-[#F0B93A] text-[#F0B93A]'
                                : 'text-white/15'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="mt-1 text-base font-bold text-[#F5F2EB]">
                      {lt(ai.name)}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#A9B2C3]">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full border border-white/40"
                        style={{ backgroundColor: ai.beltColor }}
                      />
                      <span>{lt(ai.rankLabel)}</span>
                      <span className="font-score text-[#FFD466]">· {ai.eloRating}</span>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-[#A9B2C3]">
                      {lt(ai.description)}
                    </p>
                  </div>

                  <div className="mt-3 rounded-lg border border-white/8 bg-black/30 px-2.5 py-1.5 text-[11px] font-medium text-sky-300">
                    {lt(ai.tacticalStyle)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Weight Class, Round Duration & Launch */}
        <div className="hud-card flex flex-col justify-between rounded-2xl p-5">
          <div className="space-y-5">
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-[#1E6BFF]" />
                  <h3 className="font-display-regal text-sm font-bold text-[#F5F2EB]">
                    {locale === 'zh'
                      ? '奥运8大公斤级别'
                      : locale === 'ko'
                        ? '올림픽 8대 체급'
                        : 'OLYMPIC WEIGHT DIVISION'}
                  </h3>
                </div>
                {selectedWeight && (
                  <span className="font-score text-[11px] text-[#A9B2C3]">
                    PSS {selectedWeight.pssHoguThreshold}/{selectedWeight.pssHeadThreshold}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {weightClasses.map((wc) => {
                  const active = wc.id === selectedWeightClassId;
                  return (
                    <button
                      key={wc.id}
                      type="button"
                      onClick={() => onSelectWeightClass(wc.id)}
                      className={`cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                        active
                          ? 'border-[#1E6BFF] bg-[#1E6BFF]/22 text-white'
                          : 'border-white/10 bg-[#0A0F1A] text-[#A9B2C3] hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <div className="font-score text-xs font-extrabold">
                        {pick({ zh: wc.labelZh, en: wc.label, ko: wc.labelKo })}
                      </div>
                      <div className="mt-0.5 text-[10px] opacity-75">
                        PSS {wc.pssHoguThreshold}/{wc.pssHeadThreshold}
                      </div>
                    </button>
                  );
                })}
              </div>
              {selectedWeight && (
                <p className="mt-2 text-[11px] text-[#A9B2C3]">
                  {pick({
                    zh: selectedWeight.archetypeNoteZh,
                    en: selectedWeight.archetypeNote,
                    ko: selectedWeight.archetypeNoteKo,
                  })}
                </p>
              )}
            </div>

            <div>
              <div className="mb-2 flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#F0B93A]" />
                <h3 className="font-display-regal text-sm font-bold text-[#F5F2EB]">
                  {locale === 'zh'
                    ? '单局时长（三局两胜）'
                    : locale === 'ko'
                      ? '라운드 시간 (3판 2선승)'
                      : 'ROUND DURATION (BEST OF 3)'}
                </h3>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    {
                      sec: 45 as const,
                      label: '0:45',
                      sub: locale === 'zh' ? '闪电局' : 'Blitz',
                    },
                    {
                      sec: 60 as const,
                      label: '1:00',
                      sub: locale === 'zh' ? '畅爽默认' : 'Default',
                    },
                    {
                      sec: 120 as const,
                      label: '2:00',
                      sub: locale === 'zh' ? '奥运正赛' : 'Olympic',
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.sec}
                    type="button"
                    onClick={() => onSelectRoundDuration(opt.sec)}
                    className={`cursor-pointer rounded-xl border px-3 py-2 text-center transition ${
                      roundDurationSec === opt.sec
                        ? 'border-[#F0B93A] bg-[#F0B93A]/20 text-[#FFD466]'
                        : 'border-white/10 bg-[#0A0F1A] text-[#A9B2C3] hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <div className="font-score text-sm font-extrabold">{opt.label}</div>
                    <div className="text-[10px] opacity-80">{opt.sub}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onStartMatch}
              className="gold-glow flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#1E6BFF] via-[#3B82F6] to-[#F0B93A] px-6 py-3.5 text-sm font-extrabold tracking-wider text-white shadow-xl transition hover:brightness-110 active:scale-[0.99]"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>
                {locale === 'zh'
                  ? '踏入 3D 八角赛场 · 시작 (SI-JAK!)'
                  : locale === 'ko'
                    ? '3D 팔각 경기장 입장 · 시작!'
                    : 'ENTER 3D OCTAGON · 시작 (SI-JAK!)'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
