import type {
  Locale,
  PoomsaeForm,
  PoomsaeScoreBreakdown,
  PoomsaeStep,
  StepTempo,
  TargetZone,
} from '../../types/taekwondo';
import type { BeltVisualSpec } from '../../store/useDojangStore';

export type PoomsaeCameraPreset =
  | 'dojang-34'
  | 'front-judge'
  | 'side-bio'
  | 'top-down';

export function getFormName(form: PoomsaeForm, locale: Locale): string {
  if (locale === 'zh') return form.nameZh || form.nameEn;
  if (locale === 'ko') return form.nameKo || form.nameEn;
  return form.nameEn;
}

export function getFormBeltLabel(form: PoomsaeForm, locale: Locale): string {
  if (locale === 'zh') return form.requiredBeltLabelZh || form.requiredBeltLabel;
  if (locale === 'ko') return form.requiredBeltLabelKo || form.requiredBeltLabel;
  return form.requiredBeltLabel;
}

export function getYeonmuseonName(form: PoomsaeForm, locale: Locale): string {
  if (locale === 'zh') return form.yeonmuseonNameZh || form.yeonmuseonName;
  if (locale === 'ko') return form.yeonmuseonNameKo || form.yeonmuseonName;
  return form.yeonmuseonName;
}

export function getFormPhilosophy(form: PoomsaeForm, locale: Locale): string {
  if (locale === 'zh') return form.philosophyZh || form.philosophy;
  if (locale === 'ko') return form.philosophyKo || form.philosophy;
  return form.philosophy;
}

export function getFormJudgeFocus(form: PoomsaeForm, locale: Locale): string[] {
  if (locale === 'zh' && form.judgeFocusZh?.length) return form.judgeFocusZh;
  if (locale === 'ko' && form.judgeFocusKo?.length) return form.judgeFocusKo;
  return form.judgeFocus;
}

export function getStepStanceLabel(step: PoomsaeStep, locale: Locale): string {
  if (locale === 'zh') return step.stanceZh || step.stanceEn;
  if (locale === 'ko') return step.stanceKo || step.stanceEn;
  return step.stanceEn;
}

export function getStepTechniqueLabel(step: PoomsaeStep, locale: Locale): string {
  if (locale === 'zh') return step.techniqueZh || step.techniqueEn;
  if (locale === 'ko') return step.techniqueKo || step.techniqueEn;
  return step.techniqueEn;
}

export function getStepSecondaryLabel(step: PoomsaeStep, locale: Locale): string | undefined {
  if (locale === 'zh') return step.secondaryTechniqueZh || step.secondaryTechniqueEn;
  if (locale === 'ko') return step.secondaryTechniqueKo || step.secondaryTechniqueEn;
  return step.secondaryTechniqueEn;
}

export function getStepCheckpoints(step: PoomsaeStep, locale: Locale): string[] {
  if (locale === 'zh' && step.keyCheckpointsZh?.length) return step.keyCheckpointsZh;
  if (locale === 'ko' && step.keyCheckpointsKo?.length) return step.keyCheckpointsKo;
  return step.keyCheckpoints;
}

export function getBeltShortLabel(belt: BeltVisualSpec | undefined, locale: Locale): string {
  if (!belt) return '';
  if (locale === 'zh') return `${belt.shortNameZh} ${belt.chineseName}`;
  if (locale === 'ko') return belt.koreanName;
  return `${belt.shortName} (${belt.englishName})`;
}

export function getTargetZoneMeta(zone: TargetZone, locale: Locale): {
  label: string;
  hangul: string;
  roman: string;
} {
  if (zone === 'high') {
    return {
      hangul: '얼굴',
      roman: 'Olgul',
      label: locale === 'zh' ? '上段 (头部)' : locale === 'ko' ? '얼굴 (상단)' : 'High (Head)',
    };
  }
  if (zone === 'middle') {
    return {
      hangul: '몸통',
      roman: 'Momtong',
      label: locale === 'zh' ? '中段 (躯干)' : locale === 'ko' ? '몸통 (중단)' : 'Middle (Trunk)',
    };
  }
  if (zone === 'low') {
    return {
      hangul: '아래',
      roman: 'Arae',
      label: locale === 'zh' ? '下段 (下盘)' : locale === 'ko' ? '아래 (하단)' : 'Low (Lower)',
    };
  }
  return {
    hangul: '준비',
    roman: 'Junbi',
    label: locale === 'zh' ? '准备 / 中立' : locale === 'ko' ? '준비 / 중립' : 'Neutral / Ready',
  };
}

export function getTempoLabel(tempo: StepTempo, locale: Locale): string {
  const map: Record<StepTempo, Record<Locale, string>> = {
    normal: { zh: '标准节奏', en: 'Normal', ko: '보통 템포' },
    slow: { zh: '慢速发力', en: 'Slow', ko: '느린 절제' },
    fast: { zh: '连贯疾速', en: 'Fast', ko: '빠른 연결' },
    explosive: { zh: '爆发寸劲', en: 'Explosive', ko: '폭발적 기합' },
  };
  return map[tempo]?.[locale] ?? tempo;
}

export function getLimbLabel(handOrFoot: PoomsaeStep['handOrFoot'], locale: Locale): string {
  const map: Record<PoomsaeStep['handOrFoot'], Record<Locale, string>> = {
    left: { zh: '左侧主攻', en: 'Left Lead', ko: '왼측 주도' },
    right: { zh: '右侧主攻', en: 'Right Lead', ko: '오른측 주도' },
    both: { zh: '双侧协同', en: 'Both Limbs', ko: '양측 협응' },
  };
  return map[handOrFoot]?.[locale] ?? handOrFoot;
}

export function getHeadingLabel(deg: number, locale: Locale): string {
  const n = ((deg % 360) + 360) % 360;
  if (locale === 'zh') {
    if (n >= 337.5 || n < 22.5) return '↑ 正前 (北 0°)';
    if (n < 67.5) return '↗ 右前 (45°)';
    if (n < 112.5) return '→ 正右 (东 90°)';
    if (n < 157.5) return '↘ 右后 (135°)';
    if (n < 202.5) return '↓ 正后 (南 180°)';
    if (n < 247.5) return '↙ 左后 (225°)';
    if (n < 292.5) return '← 正左 (西 270°)';
    return '↖ 左前 (315°)';
  }
  if (locale === 'ko') {
    if (n >= 337.5 || n < 22.5) return '↑ 정면 (북 0°)';
    if (n < 67.5) return '↗ 우전방 (45°)';
    if (n < 112.5) return '→ 우측 (동 90°)';
    if (n < 157.5) return '↘ 우후방 (135°)';
    if (n < 202.5) return '↓ 후면 (남 180°)';
    if (n < 247.5) return '↙ 좌후방 (225°)';
    if (n < 292.5) return '← 좌측 (서 270°)';
    return '↖ 좌전방 (315°)';
  }
  if (n >= 337.5 || n < 22.5) return '↑ Front (North 0°)';
  if (n < 67.5) return '↗ Front-Right (45°)';
  if (n < 112.5) return '→ Right (East 90°)';
  if (n < 157.5) return '↘ Back-Right (135°)';
  if (n < 202.5) return '↓ Back (South 180°)';
  if (n < 247.5) return '↙ Back-Left (225°)';
  if (n < 292.5) return '← Left (West 270°)';
  return '↖ Front-Left (315°)';
}

export function getGradeLabel(grade: PoomsaeScoreBreakdown['grade'], locale: Locale): string {
  const map: Record<PoomsaeScoreBreakdown['grade'], Record<Locale, string>> = {
    S: {
      zh: '世锦赛金牌级演武',
      en: 'World Championship Gold',
      ko: '세계선수권 금메달 수준',
    },
    A: {
      zh: '国技院宗师标准',
      en: 'Kukkiwon Master Standard',
      ko: '국기원 사범 표준',
    },
    B: {
      zh: '考级合格优秀标准',
      en: 'Simsa Passing Standard',
      ko: '승급 심사 합격 기준',
    },
    C: {
      zh: '基础稳固 · 仍需精进',
      en: 'Developing Form',
      ko: '기초 형성 · 정밀 보완 필요',
    },
    D: {
      zh: '建议返回3D研习校正',
      en: 'Requires Study & Calibration',
      ko: '3D 동작 학습으로 자세 교정 권장',
    },
  };
  return map[grade]?.[locale] ?? grade;
}

export const POOMSAE_UI: Record<
  Locale,
  {
    studioEyebrow: string;
    modeStudySub: string;
    modeExecuteSub: string;
    modeRefereeSub: string;
    allFormsBtn: string;
    filterAll: string;
    filterTaegeuk: string;
    filterDan: string;
    searchPlaceholder: string;
    taegeukSection: string;
    danSection: string;
    noFormsMatch: string;
    bestWt: string;
    kihapPrefix: string;
    personalBest: string;
    notScored: string;
    simsaPassMark: string;
    codexBtn: string;
    simsaBtn: string;
    kyorugiBtn: string;
    dobokFormBelt: string;
    dobokMyBelt: string;
    viewportStudy: string;
    viewportExecute: string;
    viewportReferee: string;
    judgeBanner: string;
    orbitHint: string;
    // Yeonmuseon
    ymClickHint: string;
    ymFront: string;
    // Study controls
    playForm: string;
    pause: string;
    restart: string;
    prevMove: string;
    nextMove: string;
    loopStep: string;
    stanceHeader: string;
    techniqueHeader: string;
    heading: string;
    actions: string;
    performLive: string;
    // Execution game
    execSubtitle: string;
    execTitlePrefix: string;
    execDesc: string;
    beginBtn: string;
    retryBtn: string;
    tempoTournament: string;
    tempoPractice: string;
    hintsOn: string;
    hintsBlind: string;
    accuracyLabel: string;
    presentationLabel: string;
    liveScoreLabel: string;
    streakLabel: string;
    deductionsLabel: string;
    tempoPulse: string;
    windowNow: string;
    windowPrep: string;
    windowLate: string;
    stepOf: string;
    blindActive: string;
    blindPrompt: string;
    cueLabel: string;
    targetZoneWord: string;
    limbWord: string;
    kihapReady: string;
    kihapArmPrompt: string;
    kihapNowPick: string;
    kihapSilent: string;
    recentDeductions: string;
    fbStart: string;
    fbTimeout: string;
    fbMajorWrong: string;
    fbPerfectKihap: string;
    fbPerfectKime: string;
    fbClean: string;
    fbKihapArmed: string;
    fbHoldKihap: string;
    fbMinorRushed: string;
    fbMinorKihap: string;
    // Scorecard modal
    scHeader: string;
    scFinalScore: string;
    scOutOf: string;
    scPassedMsg: string;
    scFailedMsg: string;
    scNewBest: string;
    scMaxStreak: string;
    scMinorCount: string;
    scMajorCount: string;
    scSpeedPower: string;
    scRhythmTempo: string;
    scExpression: string;
    scDeductionsLog: string;
    scRulesBadge: string;
    scZeroDeductions: string;
    scReviewStudy: string;
    scPerformAgain: string;
    scNextForm: string;
    // Referee Eye
    refHeader: string;
    refSub: string;
    refReplay: string;
    refJudgeSight: string;
    refExpectedTitle: string;
    refMandatoryKihap: string;
    refClean: string;
    refCleanDesc: string;
    refMinor: string;
    refMinorDesc: string;
    refMajor: string;
    refMajorDesc: string;
    refExactMatch: string;
    refMismatch: string;
    refYouCalled: string;
    refNextClip: string;
    refViewReport: string;
    refCalComplete: string;
    refNewEval: string;
    refCalAcc: string;
    refExactCalls: string;
    refYourDed: string;
    refOfficialDed: string;
    refSimAcc: string;
    refOffAcc: string;
    refRankS: string;
    refRankB: string;
    refRankD: string;
  }
> = {
  zh: {
    studioEyebrow: '国技院 3D 生物力学品势工作室',
    modeStudySub: '3D 慢放拆解',
    modeExecuteSub: 'WT 10.00 实景',
    modeRefereeSub: '裁判挑错挑战',
    allFormsBtn: '全部 17 套品势',
    filterAll: '全部国技院品势',
    filterTaegeuk: '太极 1–8 章 (色带)',
    filterDan: '黑带段位品势 (1–9段)',
    searchPlaceholder: '搜索太极、高丽、金刚、水、火...',
    taegeukSection: '太极色带品势 (태극 품새 1–8장)',
    danSection: '有段者黑带品势 (유단자 품새 · 1–9段)',
    noFormsMatch: '未找到匹配的国技院品势。',
    bestWt: '最佳 WT',
    kihapPrefix: '气合动作',
    personalBest: '个人最高 WT 分',
    notScored: '尚未评分',
    simsaPassMark: '考级合格线',
    codexBtn: '技术图鉴',
    simsaBtn: '升段考级',
    kyorugiBtn: '进入 3D 奥运实战场 →',
    dobokFormBelt: '道服腰带：本品势等级',
    dobokMyBelt: '道服腰带：我的当前带位',
    viewportStudy: '3D 动作研习',
    viewportExecute: 'WT 10.00 实时评分',
    viewportReferee: '国际裁判视角',
    judgeBanner: '裁判检视模式 — 辨识3D关节失误与方向偏差',
    orbitHint: '鼠标拖拽360°环绕 · 滚轮缩放',
    ymClickHint: '点击演武线任意节点，直接跳转至对应动作',
    ymFront: '正面 · 北',
    playForm: '连续演练',
    pause: '暂停',
    restart: '从第1动重播',
    prevMove: '上一动 (←)',
    nextMove: '下一动 (→)',
    loopStep: '单动循环',
    stanceHeader: '步型 · 서기',
    techniqueHeader: '技术动作 · 기술',
    heading: '演武朝向',
    actions: '连动数',
    performLive: '立即实景考核 →',
    execSubtitle: '世界跆拳道联盟 (WT) 公认品势 10.00 分实时演练',
    execTitlePrefix: '实景演练',
    execDesc: '当节奏脉冲环缩至金色甜点区时，按键盘 1–4 键（或点击卡片）依次完成全部动作；遇到气合动作时务必先按空格键 (Space) 蓄力气合！',
    beginBtn: '开始演武 (시-작!)',
    retryBtn: '重新演武 (시-작!)',
    tempoTournament: 'WT 竞赛节奏',
    tempoPractice: '道馆练习节奏 (不超时)',
    hintsOn: '韩语口令提示：开启',
    hintsBlind: '盲演精通模式 (+0.15 表现力加成!)',
    accuracyLabel: '准确度',
    presentationLabel: '表现力',
    liveScoreLabel: '实时 WT 总分',
    streakLabel: '连击状态',
    deductionsLabel: '累计扣分',
    tempoPulse: '节奏脉冲环',
    windowNow: '寸劲窗口 — 立即出招！',
    windowPrep: '蓄势预备中...',
    windowLate: '即将超时，立刻完成！',
    stepOf: '进度',
    blindActive: '盲演精通加成生效 (+0.15 表现力)',
    blindPrompt: '凭记忆回忆当前步型与技术动作！',
    cueLabel: '当前口令',
    targetZoneWord: '目标区',
    limbWord: '主攻侧',
    kihapReady: '气合已蓄力',
    kihapArmPrompt: '按 [SPACE] 发声气合！',
    kihapNowPick: '立即选择对应动作 [1-4]',
    kihapSilent: '[SPACE] · 本动无需气合',
    recentDeductions: '近期扣分记录：',
    fbStart: '시작! 跟随节奏脉冲依次完成每个国技院动作！',
    fbTimeout: '-0.3 严重失误 · 动作犹豫超时',
    fbMajorWrong: '-0.3 严重失误 · 应做',
    fbPerfectKihap: '기합! 气合爆发完美演武！',
    fbPerfectKime: '完美寸劲 ·',
    fbClean: '动作标准 ·',
    fbKihapArmed: '기합! 气合已蓄力 — 立即执行动作！',
    fbHoldKihap: '保持静气 — 本动作并非气合点',
    fbMinorRushed: '节奏过急 / 提前抢拍',
    fbMinorKihap: '遗漏规定气合发声 (기합)',
    scHeader: '世界跆拳道联盟 (WT) 官方裁判评分表',
    scFinalScore: '最终 WT 得分',
    scOutOf: '满分 10.00',
    scPassedMsg: '已达到国技院升段考级与竞技合格标准！',
    scFailedMsg: '继续精进 — 达到 6.50 分即可通过考级品势标准',
    scNewBest: '刷新个人纪录！',
    scMaxStreak: '最高连击',
    scMinorCount: '轻微扣分 (-0.1)',
    scMajorCount: '严重扣分 (-0.3)',
    scSpeedPower: '速度与力量',
    scRhythmTempo: '节奏与韵律',
    scExpression: '精气神表现',
    scDeductionsLog: '裁判扣分明细',
    scRulesBadge: 'WT 公认品势规则',
    scZeroDeductions: '无懈可击！零技术扣分完美演武！',
    scReviewStudy: '返回 3D 动作研习',
    scPerformAgain: '再次挑战演武',
    scNextForm: '演练下一套品势 →',
    refHeader: 'WT 国际裁判评分平板 · 심판 평가',
    refSub: '仔细观察上方 3D 选手的步型深度、手脚高度、身体平衡与演武朝向，做出权威判罚！',
    refReplay: '重播动作 [R]',
    refJudgeSight: '裁判标尺',
    refExpectedTitle: '国技院标准动作要求',
    refMandatoryKihap: '必须发声气合 (기합)！',
    refClean: '标准无误',
    refCleanDesc: '步型深度、高度区域、平衡与朝向均符合国技院规范。',
    refMinor: '轻微扣分',
    refMinorDesc: '弓步过浅、身体晃动、发力迟缓或遗漏气合发声。',
    refMajor: '严重扣分',
    refMajorDesc: '格挡/打击高度区严重偏差或演武朝向大幅偏离。',
    refExactMatch: '与主裁完全一致！精准判罚',
    refMismatch: '官方主裁判罚',
    refYouCalled: '你的判罚',
    refNextClip: '下一动作片段 [Enter] →',
    refViewReport: '查看裁判校准报告 →',
    refCalComplete: 'WT 裁判火眼校准完成',
    refNewEval: '开启新一轮 7 动评审',
    refCalAcc: '判罚校准准确率',
    refExactCalls: '精确命中官方主裁判罚',
    refYourDed: '你的累计扣分',
    refOfficialDed: '官方主裁扣分',
    refSimAcc: '你的准确度打分',
    refOffAcc: '官方准确度打分',
    refRankS: 'WT 国际 S 级公认品势裁判',
    refRankB: '国家级品势执裁裁判',
    refRankD: '道馆见习裁判员',
  },
  en: {
    studioEyebrow: 'Kukkiwon 3D Biomechanics Studio',
    modeStudySub: '3D Choreographer',
    modeExecuteSub: 'WT 10.00 Live',
    modeRefereeSub: 'Judge Challenge',
    allFormsBtn: 'All 17 Forms',
    filterAll: 'All Kukkiwon',
    filterTaegeuk: 'Taegeuk 1–8',
    filterDan: 'Black Belt Dan',
    searchPlaceholder: 'Search Taegeuk, Koryo, Water...',
    taegeukSection: 'Taegeuk Geup Curriculum (태극 품새 1–8장)',
    danSection: 'Yudanja Black Belt Dan Forms (유단자 품새 · 1st–9th Dan)',
    noFormsMatch: 'No Kukkiwon Poomsae matched your search.',
    bestWt: 'Best WT',
    kihapPrefix: 'Kihap',
    personalBest: 'Personal Best WT',
    notScored: 'Not Scored',
    simsaPassMark: 'Simsa Pass Mark',
    codexBtn: 'Codex',
    simsaBtn: 'Simsa Exam',
    kyorugiBtn: 'Enter 3D Kyorugi Octagon →',
    dobokFormBelt: 'Dobok: Form Belt',
    dobokMyBelt: 'Dobok: My Belt',
    viewportStudy: '3D MASTER STUDY',
    viewportExecute: 'LIVE WT 10.00 SEQUENCER',
    viewportReferee: 'REFEREE INSPECTION',
    judgeBanner: 'JUDGE VIEW — EVALUATE 3D JOINTS & HEADING',
    orbitHint: 'Drag 360° to orbit · Scroll to zoom',
    ymClickHint: 'Click any floor node to jump directly to that movement',
    ymFront: 'FRONT · N',
    playForm: 'Play Form',
    pause: 'Pause',
    restart: 'Restart from Move 1',
    prevMove: 'Previous Move (←)',
    nextMove: 'Next Move (→)',
    loopStep: 'Loop Step',
    stanceHeader: 'Stance · 서기',
    techniqueHeader: 'Technique · 기술',
    heading: 'Heading',
    actions: 'Actions',
    performLive: 'Perform Live →',
    execSubtitle: 'WT Recognized Poomsae Live 10.00 Sequencer',
    execTitlePrefix: 'Perform',
    execDesc: 'Execute every movement using keys 1–4 when the Rhythm Pulse Ring enters the gold sweet spot, and press Space first on Kihap movements!',
    beginBtn: 'Begin Performance (시-작!)',
    retryBtn: 'Perform Again (시-작!)',
    tempoTournament: 'WT Tournament Tempo',
    tempoPractice: 'Practice Tempo (No Timeout)',
    hintsOn: 'Korean Cue Hints: ON',
    hintsBlind: 'Blind Mastery Mode (+0.15 Presentation!)',
    accuracyLabel: 'Accuracy',
    presentationLabel: 'Presentation',
    liveScoreLabel: 'Live WT Score',
    streakLabel: 'Streak',
    deductionsLabel: 'Deductions',
    tempoPulse: 'Tempo Pulse',
    windowNow: 'NOW — Strike Window!',
    windowPrep: 'Chamber & Prepare...',
    windowLate: 'Execute Immediately!',
    stepOf: 'Step',
    blindActive: 'Blind Mastery Active (+0.15 Presentation)',
    blindPrompt: 'Recall stance & technique from memory!',
    cueLabel: 'Cue',
    targetZoneWord: 'Target',
    limbWord: 'Lead',
    kihapReady: 'KIHAP READY',
    kihapArmPrompt: 'PRESS [SPACE] FIRST!',
    kihapNowPick: 'Now Pick Move [1-4]',
    kihapSilent: '[SPACE] · Silent Move',
    recentDeductions: 'Recent Deductions:',
    fbStart: '시-작! Execute each movement crisply in rhythm!',
    fbTimeout: '-0.3 HESITATION TIMEOUT',
    fbMajorWrong: '-0.3 MAJOR · Expected',
    fbPerfectKihap: '기합! PERFECT KIHAP EXECUTION!',
    fbPerfectKime: 'PERFECT KIME ·',
    fbClean: 'CLEAN EXECUTION ·',
    fbKihapArmed: '기합! KIHAP ARMED — EXECUTE NOW!',
    fbHoldKihap: 'Hold Kihap — No shout on this movement',
    fbMinorRushed: 'Rushed Tempo / Early Transition',
    fbMinorKihap: 'Missed Mandatory Kihap (기합)',
    scHeader: 'World Taekwondo Official Judges Panel',
    scFinalScore: 'FINAL WT SCORE',
    scOutOf: 'out of 10.00',
    scPassedMsg: 'Official Simsa & Competition Passing Standard Achieved',
    scFailedMsg: 'Keep training — reach ≥ 6.50 to clear Simsa threshold',
    scNewBest: 'New Personal Best!',
    scMaxStreak: 'Max Streak',
    scMinorCount: 'Minor (-0.1)',
    scMajorCount: 'Major (-0.3)',
    scSpeedPower: 'Speed & Power',
    scRhythmTempo: 'Rhythm & Tempo',
    scExpression: 'Expression of Energy',
    scDeductionsLog: 'Judges Deductions Log',
    scRulesBadge: 'WT Recognized Rules',
    scZeroDeductions: 'Flawless Kukkiwon execution! Zero technical accuracy deductions.',
    scReviewStudy: 'Review in 3D Study',
    scPerformAgain: 'Perform Again',
    scNextForm: 'Next Poomsae →',
    refHeader: 'WT International Referee Tablet · 심판 평가',
    refSub: 'Inspect the 3D athlete above against official Kukkiwon specs and record your deduction!',
    refReplay: 'Replay [R]',
    refJudgeSight: 'Judge Sight',
    refExpectedTitle: 'Expected Kukkiwon Standard',
    refMandatoryKihap: 'Mandatory KIHAP (기합)!',
    refClean: 'CLEAN',
    refCleanDesc: 'Proper stance geometry, correct height zone, balanced kime.',
    refMinor: 'MINOR FAULT',
    refMinorDesc: 'Shallow stance, off-balance lean, rushed tempo, or missed Kihap.',
    refMajor: 'MAJOR FAULT',
    refMajorDesc: 'Severe target height zone error or wrong Yeonmuseon heading.',
    refExactMatch: 'Exact WT Judge Calibration!',
    refMismatch: 'Master Judge Ruled',
    refYouCalled: 'You called',
    refNextClip: 'Next Clip [Enter] →',
    refViewReport: 'View Calibration Report →',
    refCalComplete: 'WT Judge Calibration Complete',
    refNewEval: 'New 7-Move Evaluation',
    refCalAcc: 'Calibration Accuracy',
    refExactCalls: 'exact calls matching Master Judge',
    refYourDed: 'Your Deductions',
    refOfficialDed: 'Official Master Judge',
    refSimAcc: 'Simulated Accuracy',
    refOffAcc: 'Official Accuracy',
    refRankS: 'WT International Class S Referee',
    refRankB: 'National Poomsae Judge',
    refRankD: 'Dojang Trainee Judge',
  },
  ko: {
    studioEyebrow: '국기원 3D 생체역학 품새 스튜디오',
    modeStudySub: '3D 동작 분석',
    modeExecuteSub: 'WT 10.00 실전',
    modeRefereeSub: '심판 감점 판정',
    allFormsBtn: '전체 17개 품새',
    filterAll: '전체 품새',
    filterTaegeuk: '태극 1–8장',
    filterDan: '유단자 품새 (1–9단)',
    searchPlaceholder: '태극, 고려, 금강, 물, 불 검색...',
    taegeukSection: '태극 유급자 품새 (태극 1–8장)',
    danSection: '유단자 품새 (고려 ~ 일여 · 1–9단)',
    noFormsMatch: '검색어와 일치하는 품새가 없습니다.',
    bestWt: '최고 WT',
    kihapPrefix: '기합',
    personalBest: '개인 최고 WT 점수',
    notScored: '미채점',
    simsaPassMark: '심사 합격 기준',
    codexBtn: '기술도감',
    simsaBtn: '승급심사',
    kyorugiBtn: '3D 올림픽 겨루기 입장 →',
    dobokFormBelt: '도복 띠: 품새 기준 띠',
    dobokMyBelt: '도복 띠: 내 현재 띠',
    viewportStudy: '3D 동작 학습',
    viewportExecute: 'WT 10.00 실시간 채점',
    viewportReferee: '국제 심판 검수',
    judgeBanner: '심판 검수 모드 — 3D 관절 자세 및 방향 오류 판정',
    orbitHint: '드래그로 360° 회전 · 스크롤 확대/축소',
    ymClickHint: '연무선 노드를 클릭해 해당 동작으로 즉시 이동하세요',
    ymFront: '정면 · 북',
    playForm: '연속 재생',
    pause: '일시정지',
    restart: '1동작부터 다시',
    prevMove: '이전 동작 (←)',
    nextMove: '다음 동작 (→)',
    loopStep: '동작 반복',
    stanceHeader: '서기 · Stance',
    techniqueHeader: '기술 · Technique',
    heading: '진행 방향',
    actions: '동작 수',
    performLive: '실전 채점 도전 →',
    execSubtitle: 'WT 공인 품새 10.00점 실시간 시퀀서',
    execTitlePrefix: '실전 시연',
    execDesc: '리듬 펄스 링이 황금 스윗스팟에 닿을 때 키보드 1–4 키로 정확한 동작을 수행하고, 기합 동작에서는 먼저 스페이스바(Space)로 기합을 외치세요!',
    beginBtn: '시연 시작 (시작!)',
    retryBtn: '다시 시연 (시작!)',
    tempoTournament: 'WT 대회 템포',
    tempoPractice: '연습 템포 (시간제한 없음)',
    hintsOn: '한국어 구령 힌트: 켜짐',
    hintsBlind: '암기 숙달 모드 (+0.15 표현성 보너스!)',
    accuracyLabel: '정확성',
    presentationLabel: '표현성',
    liveScoreLabel: '실시간 WT 총점',
    streakLabel: '연속 성공',
    deductionsLabel: '누적 감점',
    tempoPulse: '리듬 펄스',
    windowNow: '지금! 극대화 타이밍!',
    windowPrep: '예비 동작 준비...',
    windowLate: '즉시 수행하세요!',
    stepOf: '진행',
    blindActive: '암기 숙달 보너스 활성 (+0.15 표현성)',
    blindPrompt: '기억으로 서기와 기술을 선택하세요!',
    cueLabel: '구령',
    targetZoneWord: '타깃',
    limbWord: '주도 측',
    kihapReady: '기합 준비 완료',
    kihapArmPrompt: '[SPACE] 먼저 기합!',
    kihapNowPick: '이제 동작 선택 [1-4]',
    kihapSilent: '[SPACE] · 일반 동작',
    recentDeductions: '최근 감점 내역:',
    fbStart: '시작! 리듬에 맞춰 국기원 품새를 수행하세요!',
    fbTimeout: '-0.3 큰 감점 · 시간 초과 / 머뭇거림',
    fbMajorWrong: '-0.3 큰 감점 · 정답:',
    fbPerfectKihap: '기합! 완벽한 기합 시연!',
    fbPerfectKime: '완벽한 절도 ·',
    fbClean: '정확한 시연 ·',
    fbKihapArmed: '기합 준비 완료 — 즉시 동작을 수행하세요!',
    fbHoldKihap: '기합 보류 — 이 동작은 기합 구간이 아닙니다',
    fbMinorRushed: '템포 조급 / 이른 전환',
    fbMinorKihap: '필수 기합 누락 (기합)',
    scHeader: '세계태권도연맹 (WT) 공인 품새 채점표',
    scFinalScore: '최종 WT 점수',
    scOutOf: '10.00 만점',
    scPassedMsg: '국기원 승급심사 및 대회 합격 기준을 달성했습니다!',
    scFailedMsg: '6.50점 이상 달성 시 심사 품새 기준을 통과합니다',
    scNewBest: '개인 최고 기록 갱신!',
    scMaxStreak: '최고 연속',
    scMinorCount: '작은 감점 (-0.1)',
    scMajorCount: '큰 감점 (-0.3)',
    scSpeedPower: '속도와 힘',
    scRhythmTempo: '리듬과 템포',
    scExpression: '기의 표현',
    scDeductionsLog: '심판 감점 기록',
    scRulesBadge: 'WT 공인 품새 규정',
    scZeroDeductions: '무결점 시연! 기술 정확성 감점 0점!',
    scReviewStudy: '3D 동작 학습으로 복습',
    scPerformAgain: '다시 시연하기',
    scNextForm: '다음 품새 수련 →',
    refHeader: 'WT 국제 심판 채점 태블릿 · 심판 평가',
    refSub: '상단 3D 선수의 서기 깊이, 높이, 균형, 방향을 검수하고 정확한 감점을 판정하세요!',
    refReplay: '동작 다시보기 [R]',
    refJudgeSight: '심판 가이드',
    refExpectedTitle: '국기원 기준 동작 명세',
    refMandatoryKihap: '필수 기합 (기합) 동작!',
    refClean: '정확 (감점 없음)',
    refCleanDesc: '서기 비율, 목표 높이, 중심 균형 및 방향이 모두 정확함.',
    refMinor: '작은 감점',
    refMinorDesc: '얕은 서기, 상체 흔들림, 조급한 리듬 또는 기합 누락.',
    refMajor: '큰 감점',
    refMajorDesc: '목표 높이 구역 이탈 또는 연무선 방향 크게 오차.',
    refExactMatch: '주심 판정과 완벽 일치!',
    refMismatch: '공식 주심 판정',
    refYouCalled: '내 판정',
    refNextClip: '다음 동작 검수 [Enter] →',
    refViewReport: '심판 보정 리포트 보기 →',
    refCalComplete: 'WT 심판 눈 보정 평가 완료',
    refNewEval: '새 7동작 검수 시작',
    refCalAcc: '판정 일치율',
    refExactCalls: '공식 주심 판정과 정확 일치',
    refYourDed: '내 누적 감점',
    refOfficialDed: '공식 주심 감점',
    refSimAcc: '내 정확성 점수',
    refOffAcc: '공식 정확성 점수',
    refRankS: 'WT 국제 S급 공인 품새 심판',
    refRankB: '국내 공인 품새 심판',
    refRankD: '도장 수습 심판',
  },
};
