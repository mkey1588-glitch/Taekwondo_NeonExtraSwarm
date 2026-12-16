import type {
  BlockZone,
  CombatMoveId,
  FootworkId,
  LocalizedText,
  MatchReplayRecording,
  ReplayFrame3D,
  ReplayTimelineEvent,
  TacticalAnalysisSummary,
} from '../../types/taekwondo';

const FOOTWORK_SET = new Set<string>([
  'forward-slide-1',
  'forward-slide-2',
  'back-slide-1',
  'back-slide-2',
  'forward-step',
  'back-step',
  'switch-hop',
  'diag-advance',
  'diag-retreat',
]);

function clampScore(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

function gradeFromScore(score: number): 'S' | 'A' | 'B' | 'C' | 'D' {
  if (score >= 90) return 'S';
  if (score >= 78) return 'A';
  if (score >= 64) return 'B';
  if (score >= 48) return 'C';
  return 'D';
}

/**
 * Computes a complete Kukkiwon/WT tactical coaching summary from recorded
 * 3D match frames and tagged combat events for the player (Chung).
 */
export function analyzeMatchReplay(
  frames: ReplayFrame3D[],
  events: ReplayTimelineEvent[]
): TacticalAnalysisSummary {
  const chungEvents = events.filter((e) => e.corner === 'chung');

  // 1. Distance control: % of frames held in optimal engagement window (0.85m..2.35m)
  let inOptimalFrames = 0;
  for (const f of frames) {
    if (f.distanceM >= 0.82 && f.distanceM <= 2.45) {
      inOptimalFrames += 1;
    }
  }
  const distanceControlScore =
    frames.length > 0
      ? clampScore(35 + (inOptimalFrames / frames.length) * 65)
      : 60;

  // 2. Footwork variety & usage
  const footworkEvents = chungEvents.filter((e) => e.type === 'footwork');
  const uniqueFootworks = new Set<string>();
  let usedDiagonal = false;
  for (const e of footworkEvents) {
    if (e.moveId && FOOTWORK_SET.has(e.moveId)) {
      uniqueFootworks.add(e.moveId);
      if (e.moveId === 'diag-advance' || e.moveId === 'diag-retreat') {
        usedDiagonal = true;
      }
    }
  }
  const footworkUsedCount = footworkEvents.length;
  const footworkVarietyScore = clampScore(
    Math.min(55, uniqueFootworks.size * 11) +
      Math.min(35, footworkUsedCount * 4.5) +
      (usedDiagonal ? 10 : 0)
  );

  // 3. Feint attempts & conversions (scored hit or counter within 2.0s after feint)
  const feintEvents = chungEvents.filter((e) => e.type === 'feint');
  const hitTimes = chungEvents
    .filter(
      (e) =>
        e.type === 'pss-hit' ||
        e.type === 'counter-timing' ||
        (e.type === 'combo-link' && (e.points ?? 0) > 0)
    )
    .map((e) => e.timeSec);
  let feintConversions = 0;
  for (const fe of feintEvents) {
    if (hitTimes.some((ht) => ht >= fe.timeSec && ht - fe.timeSec <= 2.1)) {
      feintConversions += 1;
    }
  }

  // 4. 3-Zone Blocking accuracy (High / Mid / Low + Just Blocks)
  const zoneTotals: Record<BlockZone, { attempts: number; successes: number }> = {
    high: { attempts: 0, successes: 0 },
    mid: { attempts: 0, successes: 0 },
    low: { attempts: 0, successes: 0 },
  };
  let blockAttempts = 0;
  let blockSuccesses = 0;
  let justBlocks = 0;
  let wrongZoneBlocks = 0;

  for (const e of chungEvents) {
    if (
      e.type === 'block-success' ||
      e.type === 'just-block' ||
      e.type === 'block-wrong-zone'
    ) {
      blockAttempts += 1;
      const z: BlockZone = e.blockZone ?? 'mid';
      zoneTotals[z].attempts += 1;
      if (e.type === 'block-success') {
        blockSuccesses += 1;
        zoneTotals[z].successes += 1;
      } else if (e.type === 'just-block') {
        blockSuccesses += 1;
        justBlocks += 1;
        zoneTotals[z].successes += 1;
      } else {
        wrongZoneBlocks += 1;
      }
    }
  }

  const blockAccuracyByZone = {
    high:
      zoneTotals.high.attempts > 0
        ? clampScore((zoneTotals.high.successes / zoneTotals.high.attempts) * 100)
        : 100,
    mid:
      zoneTotals.mid.attempts > 0
        ? clampScore((zoneTotals.mid.successes / zoneTotals.mid.attempts) * 100)
        : 100,
    low:
      zoneTotals.low.attempts > 0
        ? clampScore((zoneTotals.low.successes / zoneTotals.low.attempts) * 100)
        : 100,
  };

  const overallBlockScore =
    blockAttempts > 0
      ? clampScore(
          (blockSuccesses / blockAttempts) * 85 + Math.min(15, justBlocks * 7)
        )
      : 65;

  // 5. Combo chaining & counter-timing
  const comboLinkEvents = chungEvents.filter((e) => e.type === 'combo-link');
  const counterHits = chungEvents.filter(
    (e) => e.type === 'counter-timing'
  ).length;
  // Estimate max chain length from clustered combo-link timestamps (within 1.5s)
  let maxComboLength = chungEvents.some((e) => e.type === 'pss-hit') ? 1 : 0;
  let currentStreak = 1;
  for (let i = 0; i < comboLinkEvents.length; i++) {
    if (
      i > 0 &&
      comboLinkEvents[i].timeSec - comboLinkEvents[i - 1].timeSec <= 1.6
    ) {
      currentStreak += 1;
    } else {
      currentStreak = 2;
    }
    if (currentStreak > maxComboLength) maxComboLength = currentStreak;
  }

  const comboTimingScore = clampScore(
    Math.min(50, comboLinkEvents.length * 14) +
      Math.min(30, counterHits * 15) +
      Math.min(20, maxComboLength * 5)
  );

  const feintScore =
    feintEvents.length > 0
      ? clampScore(45 + (feintConversions / feintEvents.length) * 55)
      : 55;

  const overallScore = clampScore(
    distanceControlScore * 0.24 +
      footworkVarietyScore * 0.22 +
      overallBlockScore * 0.22 +
      comboTimingScore * 0.2 +
      feintScore * 0.12
  );

  // 6. Actionable trilingual coaching tips
  const coachingTips: LocalizedText[] = [];

  if (wrongZoneBlocks > 0) {
    coachingTips.push({
      zh: `出现 ${wrongZoneBlocks} 次格挡分区失误：读清对手提膝高度——下劈/高横踢用上格挡，横踢/后踢用中格挡，低位侧截踢用下格挡。`,
      en: `${wrongZoneBlocks} wrong-zone block(s) detected: read knee elevation—use High Block for head/spinning head kicks, Mid Block for roundhouse/back kicks, and Low Block for cut-kicks.`,
      ko: `막기 구역 오류 ${wrongZoneBlocks}회: 상대 무릎 높이를 읽고 상단 발차기는 얼굴막기, 몸통은 몸통막기, 저단 옆차기는 아래막기로 대응하세요.`,
    });
  } else if (justBlocks > 0) {
    coachingTips.push({
      zh: `完成 ${justBlocks} 次完美格挡（Just Block）！格挡瞬间立即接前滑步横踢或后踢，最大化防反电子护具得分。`,
      en: `Sharp defense with ${justBlocks} Just Block(s)! Immediately cancel out of Just Block into a counter roundhouse or Dwit-chagi while the counter bonus is active.`,
      ko: `완벽한 저스트 블록 ${justBlocks}회 성공! 막기 직후 반격 보너스 구간에 돌려차기나 뒤차기로 즉시 역습하세요.`,
    });
  }

  if (!usedDiagonal) {
    coachingTips.push({
      zh: `建议多运用「斜上步」与「斜撤步」切出侧角，躲避对手直线前脚截踢并远离红区边界线。`,
      en: `Mix in Diagonal Step-In and Diagonal Angle-Out footwork to slip straight cut-kicks and circle cleanly off the red boundary line.`,
      ko: `사선 전진/후퇴 스텝을 활용해 상대의 직선 커트킥을 피하고 빨간 경계선에서 각도를 열어 빠져나오세요.`,
    });
  } else {
    coachingTips.push({
      zh: `斜向切角步法运用出色（共使用 ${uniqueFootworks.size} 种步法），有效掌控了八角台空间与进攻角度。`,
      en: `Strong octagonal angle control across ${uniqueFootworks.size} distinct footwork patterns—keep pairing slides with stance switches.`,
      ko: `${uniqueFootworks.size}가지 스텝과 사선 각도 전환이 뛰어납니다. 발바꾸기 스텝과 조합해 리듬을 더 흔들어 보세요.`,
    });
  }

  if (feintEvents.length === 0) {
    coachingTips.push({
      zh: `本局尚未使用晃动/提膝假动作。先用「提膝假动作」诱发对手护胸或后撤，再衔接上段下劈或旋风踢！`,
      en: `No feints used yet—throw a Knee Feint or Shoulder Feint to bait the opponent's guard before launching a 3pt head kick or 4pt turning kick.`,
      ko: `페이크 활용이 없었습니다. 무릎 페이크나 상체 페이크로 상대 가드를 유도한 뒤 얼굴차기나 회전킥으로 연결하세요.`,
    });
  } else {
    coachingTips.push({
      zh: `假动作转化率 ${feintConversions}/${feintEvents.length}：假动作诱骗成功后立即取消接腿法，可稳定触发时机迎击力度加成。`,
      en: `Feint conversion ${feintConversions}/${feintEvents.length}: cancel straight from Knee/Shoulder Feint into a kick to stack the Timing Counter PSS power boost.`,
      ko: `페이크 전환 ${feintConversions}/${feintEvents.length}: 페이크 직후 발차기로 캔슬 연결하면 타이밍 카운터 PSS 파워 보너스가 극대화됩니다.`,
    });
  }

  if (maxComboLength >= 3) {
    coachingTips.push({
      zh: `最高打出 ${maxComboLength} 连击组合与 ${counterHits} 次迎击命中！保持体能留白以防尾段失衡倒地被判感点。`,
      en: `Explosive ${maxComboLength}-move combo flow with ${counterHits} counter-timing hits! Watch stamina reserve on spinning finishes to avoid whiff falls.`,
      ko: `최대 ${maxComboLength}연속 콤보와 카운터 ${counterHits}회 적중! 회전킥 마무리 시 스태미나를 관리해 넘어짐 감점을 피하세요.`,
    });
  } else {
    coachingTips.push({
      zh: `尝试在步法滑进或横踢命中后的取消窗口中衔接「双飞踢」或「后踢」，提升连招节奏评分。`,
      en: `Chain kicks inside the cancel window—link Forward Slide → Roundhouse → Back Kick or Double Roundhouse to elevate your combo timing score.`,
      ko: `전진 스텝이나 돌려차기 직후 캔슬 타이밍에 이단 돌려차기나 뒤차기를 연결해 콤보 리듬 점수를 높이세요.`,
    });
  }

  return {
    overallGrade: gradeFromScore(overallScore),
    overallScore,
    distanceControlScore,
    footworkVarietyScore,
    footworkUsedCount,
    feintAttempts: feintEvents.length,
    feintConversions,
    blockAttempts,
    blockSuccesses,
    justBlocks,
    wrongZoneBlocks,
    blockAccuracyByZone,
    maxComboLength,
    comboTimingScore,
    counterHits,
    coachingTips: coachingTips.slice(0, 4),
  };
}

/**
 * Generates a rich, authentic pre-loaded 16-second 3D Olympic Finals Showcase Replay
 * demonstrating footwork, diagonal angles, feints, 3-zone blocking (Just Block + wrong-zone example),
 * combo chaining, and a 5pt Spinning Hook Kick highlight finish!
 */
export function createShowcaseOlympicReplay(): MatchReplayRecording {
  const frames: ReplayFrame3D[] = [];
  const dt = 1 / 15; // 15Hz smooth 3D playback
  const durationSec = 16.0;
  const totalFrames = Math.floor(durationSec / dt);

  for (let i = 0; i <= totalFrames; i++) {
    const t = Number((i * dt).toFixed(3));

    // Choreographed Olympic tactical exchange timeline (Chung Blue vs Hong Red)
    let cx = -1.35;
    let cz = 0;
    let cStance: 'left' | 'right' = 'left';
    let cAction: string = 'idle';
    let cPhase = 0;
    let cBlock: BlockZone | null = null;
    let cFeint: 'bounce-feint' | 'knee-feint' | 'shoulder-feint' | null = null;
    let cHitstun = 0;
    let cScore = 0;
    let cStamina = 96;

    let hx = 1.35;
    let hz = 0;
    let hStance: 'left' | 'right' = 'right';
    let hAction: string = 'idle';
    let hPhase = 0;
    let hBlock: BlockZone | null = null;
    let hHitstun = 0;
    let hScore = 0;
    let hStamina = 96;

    if (t < 1.2) {
      // Opening bounce & spacing check
      cx = -1.45 + Math.sin(t * 4) * 0.1;
      hx = 1.45 - Math.sin(t * 3.6) * 0.1;
    } else if (t < 2.2) {
      // Chung Forward Slide 1 -> Switch-Hop
      const p = (t - 1.2) / 1.0;
      cx = -1.45 + p * 0.72;
      hx = 1.45 - p * 0.15;
      cAction = p < 0.55 ? 'forward-slide-1' : 'switch-hop';
      cPhase = p < 0.55 ? p / 0.55 : (p - 0.55) / 0.45;
      if (p >= 0.55) cStance = 'right';
      cStamina = 89;
    } else if (t < 3.4) {
      // Chung Knee Feint baits Hong into Mid Block -> Chung lands Head Kick (+3pt)
      const p = (t - 2.2) / 1.2;
      cx = -0.73 + p * 0.22;
      hx = 1.3 - p * 0.35;
      cStance = 'right';
      if (p < 0.45) {
        cAction = 'knee-feint';
        cFeint = 'knee-feint';
        cPhase = p / 0.45;
        hAction = 'block-mid';
        hBlock = 'mid';
        hPhase = p / 0.45;
      } else {
        cAction = 'naeryeo-chagi';
        cPhase = (p - 0.45) / 0.55;
        if (p > 0.72) {
          hHitstun = 0.25;
          hAction = 'hitstun';
          cScore = 3;
        }
      }
      cStamina = 74;
    } else if (t < 4.9) {
      // Reset bounce + Hong presses forward with Low Cut-Kick; Chung misreads with High Block (wrong zone -> +2pt Hong)
      const p = (t - 3.4) / 1.5;
      cScore = 3;
      cx = -0.51 - p * 0.42;
      hx = 0.95 - p * 0.45;
      if (p > 0.45 && p < 0.82) {
        hAction = 'cut-kick';
        hPhase = (p - 0.45) / 0.37;
        cAction = 'block-high';
        cBlock = 'high';
        cPhase = (p - 0.45) / 0.37;
      } else if (p >= 0.82) {
        hScore = 2;
        cHitstun = 0.22;
        cAction = 'hitstun';
        cx -= (p - 0.82) * 1.4;
      }
    } else if (t < 6.8) {
      // Chung Diagonal Angle-Out -> Back Slide 2 to avoid boundary, then circles center!
      const p = (t - 4.9) / 1.9;
      cScore = 3;
      hScore = 2;
      cx = -1.2 - Math.sin(p * Math.PI) * 0.55 + p * 0.4;
      cz = Math.sin(p * Math.PI * 0.85) * 0.95;
      hx = 0.5 - p * 0.55;
      hz = cz * 0.45;
      cAction = p < 0.5 ? 'diag-retreat' : 'back-slide-2';
      cPhase = p < 0.5 ? p / 0.5 : (p - 0.5) / 0.5;
    } else if (t < 8.8) {
      // Hong lunges with Roundhouse -> Chung reads Mid JUST BLOCK -> Instant Counter Dwit-chagi (+4pt!)
      const p = (t - 6.8) / 2.0;
      cScore = 3;
      hScore = 2;
      cz = 0.45 * (1 - p);
      hz = 0.2 * (1 - p);
      cx = -0.8 + p * 0.25;
      hx = 0.45 - p * 0.1;
      if (p < 0.42) {
        hAction = 'dollyeo-chagi';
        hPhase = p / 0.42;
        cAction = 'block-mid';
        cBlock = 'mid';
        cPhase = p / 0.42;
      } else if (p < 0.88) {
        cAction = 'dwit-chagi';
        cPhase = (p - 0.42) / 0.46;
        if (p > 0.65) {
          cScore = 7;
          hHitstun = 0.3;
          hAction = 'hitstun';
          hx += (p - 0.65) * 2.4;
        }
      } else {
        cScore = 7;
        hx = 1.15;
      }
    } else if (t < 11.4) {
      // Chung Diagonal Step-In + Shoulder Feint -> Double Roundhouse combo (+2pt +2pt = 11)
      const p = (t - 8.8) / 2.6;
      cScore = 7;
      hScore = 2;
      cx = -0.55 + p * 0.68;
      cz = -Math.sin(p * Math.PI) * 0.72;
      hx = 1.15 - p * 0.12;
      hz = -0.25 * Math.sin(p * Math.PI);
      if (p < 0.3) {
        cAction = 'diag-advance';
        cPhase = p / 0.3;
      } else if (p < 0.55) {
        cAction = 'shoulder-feint';
        cFeint = 'shoulder-feint';
        cPhase = (p - 0.3) / 0.25;
      } else {
        cAction = 'double-roundhouse';
        cPhase = (p - 0.55) / 0.45;
        if (p > 0.7) cScore = 9;
        if (p > 0.86) {
          cScore = 11;
          hHitstun = 0.24;
          hAction = 'hitstun';
        }
      }
    } else if (t < 13.8) {
      // Hong answers with Head Kick -> Chung High JUST BLOCK -> Forward Step
      const p = (t - 11.4) / 2.4;
      cScore = 11;
      hScore = 2;
      cx = 0.13 - p * 0.25;
      hx = 1.03 + p * 0.15;
      if (p < 0.45) {
        hAction = 'naeryeo-chagi';
        hPhase = p / 0.45;
        cAction = 'block-high';
        cBlock = 'high';
        cPhase = p / 0.45;
      } else {
        cAction = 'forward-step';
        cPhase = (p - 0.45) / 0.55;
        cStance = 'left';
      }
    } else {
      // Grand Olympic Finish: Forward Slide 2 -> 360° Spinning Hook Kick (Dwi-huryeo-chagi +5pt -> 16-2 PTG!)
      const p = (t - 13.8) / 2.2;
      cScore = 11;
      hScore = 2;
      cx = -0.12 + p * 0.55;
      hx = 1.18 + Math.max(0, p - 0.65) * 1.4;
      if (p < 0.35) {
        cAction = 'forward-slide-2';
        cPhase = p / 0.35;
      } else if (p < 0.85) {
        cAction = 'dwi-huryeo-chagi';
        cPhase = (p - 0.35) / 0.5;
        if (p > 0.64) {
          cScore = 16;
          hHitstun = 0.4;
          hAction = 'hitstun';
        }
      } else {
        cScore = 16;
        cAction = 'victory';
        cPhase = (p - 0.85) / 0.15;
      }
    }

    frames.push({
      timeSec: t,
      round: 1,
      clockRemaining: Math.max(0, 60 - t),
      distanceM: Number(Math.hypot(hx - cx, hz - cz).toFixed(2)),
      chung: {
        x: Number(cx.toFixed(3)),
        z: Number(cz.toFixed(3)),
        facing: hx >= cx ? 1 : -1,
        stanceSide: cStance,
        stamina: cStamina,
        action: cAction,
        actionPhase: Number(cPhase.toFixed(3)),
        activeBlockZone: cBlock,
        feintActive: cFeint,
        hitstun: cHitstun,
        knockdown: 0,
        score: cScore,
        gamJeom: 0,
        gaitPhase: Number((t * 2.4).toFixed(3)),
        moveDir: cAction === 'idle' ? 0 : cAction.includes('back') || cAction.includes('retreat') ? -1 : 1,
      },
      hong: {
        x: Number(hx.toFixed(3)),
        z: Number(hz.toFixed(3)),
        facing: cx >= hx ? 1 : -1,
        stanceSide: hStance,
        stamina: hStamina,
        action: hAction,
        actionPhase: Number(hPhase.toFixed(3)),
        activeBlockZone: hBlock,
        feintActive: null,
        hitstun: hHitstun,
        knockdown: 0,
        score: hScore,
        gamJeom: 0,
        gaitPhase: Number((t * 2.2).toFixed(3)),
        moveDir: hAction === 'idle' ? 0 : 1,
      },
    });
  }

  const events: ReplayTimelineEvent[] = [
    {
      id: 'sc-1',
      timeSec: 1.3,
      round: 1,
      corner: 'chung',
      type: 'footwork',
      moveId: 'forward-slide-1',
      label: { zh: '前滑步切入', en: 'Forward Slide 1×', ko: '전진 미끄럼 스텝' },
      detail: { zh: '快速缩小距离至中距黄金区', en: 'Closed range into Mid Kick Zone', ko: '중거리 발차기 구간 진입' },
    },
    {
      id: 'sc-2',
      timeSec: 1.85,
      round: 1,
      corner: 'chung',
      type: 'footwork',
      moveId: 'switch-hop',
      label: { zh: '跳换步变架', en: 'Switch-Stance Hop', ko: '발바꾸기 스텝' },
    },
    {
      id: 'sc-3',
      timeSec: 2.4,
      round: 1,
      corner: 'chung',
      type: 'feint',
      moveId: 'knee-feint',
      label: { zh: '提膝假动作诱骗', en: 'Lead-Knee Feint Bait', ko: '무릎 페이크' },
      detail: { zh: '成功诱发红方中段格挡露出头部空档', en: 'Baited Hong into Mid Block, opening head lane', ko: '상대 몸통막기 유도 후 상단 빈틈 확보' },
    },
    {
      id: 'sc-4',
      timeSec: 3.1,
      round: 1,
      corner: 'chung',
      type: 'pss-hit',
      moveId: 'naeryeo-chagi',
      points: 3,
      label: { zh: '+3 下劈击头得分', en: '+3pt Head Kick (Naeryeo)', ko: '+3점 내려차기 득점' },
    },
    {
      id: 'sc-5',
      timeSec: 4.55,
      round: 1,
      corner: 'chung',
      type: 'block-wrong-zone',
      moveId: 'block-high',
      blockZone: 'high',
      label: { zh: '误判格挡区（上格挡漏低截踢）', en: 'Wrong-Zone Block (High vs Low Cut-Kick)', ko: '막기 구역 오류 (얼굴막기 vs 저단 옆차기)' },
      detail: { zh: '红方低位侧截踢得分 +2pt，此处应切换下格挡', en: 'Hong scored +2pt Cut-Kick; Low Block was required', ko: '홍 저단 옆차기 +2점 실점, 아래막기 필요' },
    },
    {
      id: 'sc-6',
      timeSec: 5.3,
      round: 1,
      corner: 'chung',
      type: 'footwork',
      moveId: 'diag-retreat',
      label: { zh: '斜撤步避开边界', en: 'Diagonal Angle-Out', ko: '사선 후퇴 스텝' },
    },
    {
      id: 'sc-7',
      timeSec: 7.45,
      round: 1,
      corner: 'chung',
      type: 'just-block',
      moveId: 'block-mid',
      blockZone: 'mid',
      label: { zh: '中格挡完美弹反 (Just Block)', en: 'Mid Zone JUST BLOCK!', ko: '몸통막기 저스트 블록!' },
      detail: { zh: '零失分化解红方横踢并打开防反窗口', en: 'Zero PSS bleed vs Hong Roundhouse; counter window opened', ko: '상대 돌려차기 완벽 방어 및 반격 창 개방' },
    },
    {
      id: 'sc-8',
      timeSec: 8.15,
      round: 1,
      corner: 'chung',
      type: 'counter-timing',
      moveId: 'dwit-chagi',
      points: 4,
      label: { zh: '+4 时机迎击后踢！', en: '+4pt Counter Spinning Back Kick!', ko: '+4점 카운터 뒤차기!' },
    },
    {
      id: 'sc-9',
      timeSec: 9.1,
      round: 1,
      corner: 'chung',
      type: 'footwork',
      moveId: 'diag-advance',
      label: { zh: '斜上步侧翼切入', en: 'Diagonal Step-In', ko: '사선 전진 스텝' },
    },
    {
      id: 'sc-10',
      timeSec: 9.7,
      round: 1,
      corner: 'chung',
      type: 'feint',
      moveId: 'shoulder-feint',
      label: { zh: '晃肩转髋假动作', en: 'Shoulder/Hip Twist Feint', ko: '상체 페이크' },
    },
    {
      id: 'sc-11',
      timeSec: 10.75,
      round: 1,
      corner: 'chung',
      type: 'combo-link',
      moveId: 'double-roundhouse',
      points: 4,
      label: { zh: '连招衔接：双飞踢 (+2+2)', en: 'Combo Link: Double Roundhouse (+4)', ko: '콤보 연결: 이단 돌려차기 (+4)' },
    },
    {
      id: 'sc-12',
      timeSec: 12.25,
      round: 1,
      corner: 'chung',
      type: 'just-block',
      moveId: 'block-high',
      blockZone: 'high',
      label: { zh: '上格挡完美防住击头！', en: 'High Zone JUST BLOCK!', ko: '얼굴막기 저스트 블록!' },
    },
    {
      id: 'sc-13',
      timeSec: 14.1,
      round: 1,
      corner: 'chung',
      type: 'combo-link',
      moveId: 'forward-slide-2',
      label: { zh: '2次前滑步取消衔接旋踢', en: 'Combo Link: Double Slide → Spin', ko: '콤보: 이단 전진 → 회전킥' },
    },
    {
      id: 'sc-14',
      timeSec: 15.25,
      round: 1,
      corner: 'chung',
      type: 'counter-timing',
      moveId: 'dwi-huryeo-chagi',
      points: 5,
      label: { zh: '+5 奥运后旋踢终结 (PTG 16-2!)', en: '+5pt Spinning Hook Kick PTG Finish!', ko: '+5점 뒤후려차기 PTG 피니시!' },
    },
  ];

  const analysis = analyzeMatchReplay(frames, events);

  return {
    id: 'showcase-olympic-final',
    title: {
      zh: '奥运示范战局 · 步法/假动作/三区格挡/5分后旋踢',
      en: 'Olympic Finals Showcase · Footwork, Feints, 3-Zone Block & 5pt Finish',
      ko: '올림픽 결승 시범 경기 · 스텝·페이크·3구역 막기·5점 피니시',
    },
    createdAt: new Date().toISOString(),
    weightClassId: 'm-68',
    opponentName: 'Olympic Gold Finalist',
    opponentTier: '5th Dan · Master',
    winner: 'chung',
    winReason: 'PTG',
    finalScore: { chung: 16, hong: 2 },
    roundsWon: { chung: 2, hong: 0 },
    durationSec,
    isShowcase: true,
    frames,
    events,
    analysis,
  };
}

export function isFootworkMove(id: CombatMoveId): id is FootworkId {
  return FOOTWORK_SET.has(id);
}
