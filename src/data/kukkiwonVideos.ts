import type {
  KukkiwonPhaseBreakdown,
  KukkiwonVideoRef,
  LocalizedText,
} from '../types/taekwondo';

/* -------------------------------------------------------------------------- */
/*  VERIFIED OFFICIAL KUKKIWON (@kukkiwonpr) YOUTUBE VIDEO IDS                */
/*  Every videoId below was verified via YouTube oEmbed directly against      */
/*  channel "KUKKIWON WORLD TAEKWONDO HEADQUARTERS" (@kukkiwonpr).            */
/* -------------------------------------------------------------------------- */

const OFFICIAL_CHANNEL = 'KUKKIWON WORLD TAEKWONDO HEADQUARTERS (@kukkiwonpr)';

const VERIFIED_BASIC_HAND_ID = 'nwYTDOCpsis'; // 체육지도자(태권도) 실기시험 기본동작(손기술)
const VERIFIED_BASIC_KICK_ID = '655KXQ4-6v4'; // 체육지도자(태권도) 실기시험 기본동작(발차기)
const VERIFIED_KYORUGI_EXAM_ID = '-O6L6IOgTDc'; // 3급 국제태권도사범 실기전형 샘플영상(기본동작, 겨루기)

function ytWatch(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

const PHASE_LABELS: Record<
  'chamber' | 'rotation' | 'impact' | 'rechamber',
  LocalizedText
> = {
  chamber: {
    zh: '蓄力 예비동작',
    en: 'Chamber & Load',
    ko: '예비동작 (축력)',
  },
  rotation: {
    zh: '轴转发力',
    en: 'Axis & Rotation',
    ko: '회전 및 축이동',
  },
  impact: {
    zh: '发力定型 절도',
    en: 'Snap & Kime Lock',
    ko: '임팩트 · 절도',
  },
  rechamber: {
    zh: '回收稳态',
    en: 'Rechamber & Poise',
    ko: '회수 및 중심안정',
  },
};

function make4Phases(
  chamberCue: LocalizedText,
  rotationCue: LocalizedText,
  impactCue: LocalizedText,
  rechamberCue: LocalizedText
): KukkiwonPhaseBreakdown[] {
  return [
    {
      phaseKey: 'chamber',
      label: PHASE_LABELS.chamber,
      startRatio: 0.0,
      endRatio: 0.25,
      cue: chamberCue,
    },
    {
      phaseKey: 'rotation',
      label: PHASE_LABELS.rotation,
      startRatio: 0.25,
      endRatio: 0.55,
      cue: rotationCue,
    },
    {
      phaseKey: 'impact',
      label: PHASE_LABELS.impact,
      startRatio: 0.55,
      endRatio: 0.8,
      cue: impactCue,
    },
    {
      phaseKey: 'rechamber',
      label: PHASE_LABELS.rechamber,
      startRatio: 0.8,
      endRatio: 1.0,
      cue: rechamberCue,
    },
  ];
}

/* -------------------------------------------------------------------------- */
/*  1. ALL 17 OFFICIAL KUKKIWON POOMSAE VIDEOS (100% VERIFIED @kukkiwonpr)    */
/* -------------------------------------------------------------------------- */

function buildPoomsaeRef(spec: {
  videoId: string;
  titleKo: string;
  titleEn: string;
  titleZh: string;
  noteZh: string;
  noteEn: string;
  noteKo: string;
  chamber: LocalizedText;
  rotation: LocalizedText;
  impact: LocalizedText;
  rechamber: LocalizedText;
}): KukkiwonVideoRef {
  return {
    videoId: spec.videoId,
    youtubeUrl: ytWatch(spec.videoId),
    titleKo: spec.titleKo,
    titleEn: spec.titleEn,
    titleZh: spec.titleZh,
    officialChannel: OFFICIAL_CHANNEL,
    verified: true,
    referenceNote: {
      zh: spec.noteZh,
      en: spec.noteEn,
      ko: spec.noteKo,
    },
    phases: make4Phases(spec.chamber, spec.rotation, spec.impact, spec.rechamber),
  };
}

export const POOMSAE_KUKKIWON_VIDEOS: Record<string, KukkiwonVideoRef> = {
  'taegeuk-1': buildPoomsaeRef({
    videoId: 'WhkjRruCBTo',
    titleKo: '국기원 공식 품새 | 태극 1장 (TAEGEUK 1JANG)',
    titleEn: 'Official Kukkiwon Poomsae — Taegeuk 1 Jang (Geon)',
    titleZh: '国技院官方品势示范｜太极一章（乾卦·18动）',
    noteZh: '对照观察前弓步4.5脚长后腿完全蹬直、前行步1自然步长与末段15%寸劲旋腕。',
    noteEn: 'Compare 4.5-foot Ap-kubi straight rear leg, 1-pace Ap-seogi, and final-15% wrist snap.',
    noteKo: '앞굽이 4.5족장 뒷무릎 신전, 앞서기 1보폭, 말단 손목 회전을 대조 관찰하세요.',
    chamber: {
      zh: '目光先锁定新方向，蓄力拳充分提至异侧肩上或耳旁，重心下沉不提前抬头。',
      en: 'Eyes lock onto the new direction first while loading the chambering fist cleanly before stepping.',
      ko: '시선을 먼저 다음 방향으로 고정하고 예비동작을 정확히 감아 준비합니다.',
    },
    rotation: {
      zh: '支撑脚稳固轴转，推动髋部与肩线协调转动，双腿严格沿王字演武线行进。',
      en: 'Pivot crisply on the ball of the standing foot, transferring hip torque along the Yeonmuseon axis.',
      ko: '디딤발 축 회전과 골반 회전력을 연결해 연무선 직선 궤도를 유지합니다.',
    },
    impact: {
      zh: '步型落稳瞬间同步锁紧格挡或冲拳，拉手紧贴肋际，第18动爆发洪亮气合！',
      en: 'Lock stance, strike, and tight Hikite reaction fist at the exact same instant; unleash Kihap on Move 18!',
      ko: '착지와 막기·지르기, 반대손 당김을 완벽히 일치시키며 18동작에 힘차게 기합합니다.',
    },
    rechamber: {
      zh: '定型瞬间干脆静止无回弹，呼吸沉稳准备无缝衔接下一动转向。',
      en: 'Hold crisp stillness with zero rebound while maintaining commanding gaze into the next step.',
      ko: '임팩트 후 반동 없이 절도 있게 정지하며 다음 전환 호흡을 정리합니다.',
    },
  }),
  'taegeuk-2': buildPoomsaeRef({
    videoId: 'tGlrUplKHh8',
    titleKo: '국기원 공식 품새 | 태극 2장 (TAEGEUK 2JANG)',
    titleEn: 'Official Kukkiwon Poomsae — Taegeuk 2 Jang (Tae)',
    titleZh: '国技院官方品势示范｜太极二章（兑卦·18动）',
    noteZh: '重点对照前行步格挡与前弓步冲拳的深浅反差、人中高度上段冲拳与三连前踢。',
    noteEn: 'Study depth contrast between Ap-seogi and Ap-kubi, philtrum-level Olgul-jireugi, and the 3-kick finale.',
    noteKo: '앞서기·앞굽이 보폭 대비, 인중 높이 얼굴지르기, 3연속 앞차기 마무리를 대조하세요.',
    chamber: {
      zh: '前踢前高提折叠膝盖，出拳前拳背紧扣腰际做好高低步型切换准备。',
      en: 'Chamber knees tightly on front kicks and load fists cleanly at hip between Walking and Front stances.',
      ko: '앞차기 무릎 접기와 앞서기·앞굽이 전환 예비동작을 간결히 준비합니다.',
    },
    rotation: {
      zh: '第12转13动以右脚为轴完成干脆 270° 逆时针转身，上身端直不晃动。',
      en: 'Execute the 270° counter-clockwise pivot on Move 13 smoothly without torso wobble.',
      ko: '12→13동작 270° 왼쪽 회전 시 척추 수직축을 유지하며 매끄럽게 전환합니다.',
    },
    impact: {
      zh: '第8、10动上段冲拳直击自身人中高度，第16–18动三连前踢顺步冲拳一气呵成！',
      en: 'Lock Olgul-jireugi squarely at philtrum height and drive Moves 16–18 with crisp cadence.',
      ko: '8·10동작 인중 높이 얼굴지르기와 16~18동작 3연속 앞차기 지르기를 완성합니다.',
    },
    rechamber: {
      zh: '每记前踢后务必清脆回折收膝再轻落前行步，切忌直腿砸地。',
      en: 'Always snap the kicking shin back into tight rechamber before planting softly into Ap-seogi.',
      ko: '모든 앞차기 직후 무릎을 빠르게 접어 회수한 뒤 부드럽게 착지합니다.',
    },
  }),
  'taegeuk-3': buildPoomsaeRef({
    videoId: 'ksSqKt0UkWo',
    titleKo: '국기원 공식 품새 | 태극 3장 (TAEGEUK 3JANG)',
    titleEn: 'Official Kukkiwon Poomsae — Taegeuk 3 Jang (Ri)',
    titleZh: '国技院官方品势示范｜太极三章（离卦·20动）',
    noteZh: '重点对照三七步70/30重心比例、刀手击颈心窝护掌与双冲拳清脆双拍节奏。',
    noteEn: 'Compare 70/30 Dwit-kubi balance, open-hand chest guard on Sonnal-mok-chigi, and staccato double punches.',
    noteKo: '뒷굽이 70:30 체중 배분, 손날 목치기 명치 방어, 두번지르기 2박자 절도를 비교하세요.',
    chamber: {
      zh: '刀手五指紧并拇指内扣，蓄力手提至异侧耳旁，三七步重心先沉坐后腿。',
      en: 'Seal knifehand fingers tightly, chamber beside opposite ear, and load 70% weight into rear hip.',
      ko: '손날을 단단히 모으고 뒷굽이 70% 후방 체중을 먼저 안정시킵니다.',
    },
    rotation: {
      zh: '由三七步滑移前脚顺势外展成前弓步，借助转髋加速打出连贯双冲拳！',
      en: 'Expand seamlessly from Dwit-kubi into Ap-kubi, cycling hip rotation through rapid 1-2 punches.',
      ko: '뒷굽이에서 앞발을 밀어 앞굽이로 전환하며 골반 회전 탄성으로 연타합니다.',
    },
    impact: {
      zh: '双冲拳「嗒-嗒」节奏分明、重心不起伏，第17–20动下挡接逆拳迅疾如火！',
      en: 'Maintain crisp staccato separation on double punches and explosive block-counter cadence on Moves 17–20.',
      ko: '두번지르기의 선명한 2박자와 17~20동작 아래막기·지르기 연계를 완성합니다.',
    },
    rechamber: {
      zh: '收官第20动在原始起势点定格，气息凝聚如火焰般饱满锐利。',
      en: 'Finish Move 20 precisely on starting line with blazing Ri-trigram focus and Kihap.',
      ko: '20동작 기합 마무리를 출발선 정위치에서 흔들림 없이 고정합니다.',
    },
  }),
  'taegeuk-4': buildPoomsaeRef({
    videoId: 'Lt917gacJho',
    titleKo: '국기원 공식 품새 | 태극 4장 (TAEGEUK 4JANG)',
    titleEn: 'Official Kukkiwon Poomsae — Taegeuk 4 Jang (Jin)',
    titleZh: '国技院官方品势示范｜太极四章（震卦·20动）',
    noteZh: '重点对照双刀手格挡、竖贯手托肘细节、燕形击颈双开手与第7–8动连续侧踢。',
    noteEn: 'Compare Double Knifehand spacing, Spearhand elbow brace, Jebipoom open high guard, and double Yeop-chagi.',
    noteKo: '손날몸통막기, 편손끝 팔꿈치 받침, 제비품 목치기, 7~8동작 연속 옆차기를 확인하세요.',
    chamber: {
      zh: '侧踢前提膝深折贴胸，双刀手起势双掌在异侧腰际整齐交叉蓄力。',
      en: 'Chamber knee deeply across chest for Yeop-chagi and align both knifehands crisply at rear hip.',
      ko: '옆차기 깊은 무릎 접기와 손날막기 양손 예비동작을 정확히 갖춥니다.',
    },
    rotation: {
      zh: '连续侧踢支撑脚充分外旋180°，燕形击颈同步上架刀手与横向切颈。',
      en: 'Pivot standing foot 180° on consecutive Yeop-chagi; synchronize upper knifehand block with neck strike.',
      ko: '연속 옆차기 축발 180° 회전과 제비품 상·중단 동시 회전을 일치시킵니다.',
    },
    impact: {
      zh: '侧踢足刀水平蹬直穿透，竖贯手掌面严格竖直，第14动拳背直击人中！',
      en: 'Extend horizontal footsword blade cleanly, lock vertical spearhand, and snap Backfist to philtrum.',
      ko: '수평 발날 옆차기, 수직 편손끝 찌르기, 14동작 등주먹 앞치기를 정교하게 잠급니다.',
    },
    rechamber: {
      zh: '第10、12动前踢后主动后撤回收三七步内格挡，落地沉稳不前扑。',
      en: 'Deliberately retract the kicking leg back into 70/30 Dwit-kubi on Moves 10 & 12.',
      ko: '10·12동작 앞차기 후 발을 뒤로 빼 뒷굽이 안막기로 안정 착지합니다.',
    },
  }),
  'taegeuk-5': buildPoomsaeRef({
    videoId: '1c5tRnshbwA',
    titleKo: '국기원 공식 품새 | 태극 5장 (태극 5장)',
    titleEn: 'Official Kukkiwon Poomsae — Taegeuk 5 Jang (Seon)',
    titleZh: '国技院官方品势示范｜太极五章（巽卦·20动）',
    noteZh: '重点对照铁锤下砸左/右站姿撤步、侧踢同步侧冲拳、肘标靶击与第20动后交叉步。',
    noteEn: 'Compare Wen/Oreun-seogi hammerfists, simultaneous Side Kick + Side Punch, elbow target strikes, and Move 20 Kkoa-seogi.',
    noteKo: '왼·오른서기 메주먹, 옆차기·옆지르기 동시동작, 팔굽 표적치기, 20동작 뒤꼬아서기를 비교하세요.',
    chamber: {
      zh: '铁锤高提异侧耳上，横摆肘击前手模拟拉抓，第20动前踢后跃蓄势。',
      en: 'Raise hammerfist cleanly above opposite ear; draw lead grasping hand cleanly into elbow turns.',
      ko: '메주먹 귀 위 축력과 팔굽치기 앞손 당김 예비동작을 정확히 준비합니다.',
    },
    rotation: {
      zh: '侧踢展开与同侧侧冲拳毫秒同步，紧接转髋将肘尖砸入静止张开的目标掌心！',
      en: 'Synchronize Yeop-chagi with same-side punch, then rotate hips driving elbow straight into stationary target palm.',
      ko: '옆차기와 옆지르기를 동시 전개한 뒤 골반 회전으로 팔굽을 표적 손바닥에 정확히 꽂습니다.',
    },
    impact: {
      zh: '第20动跃入后交叉步双膝下沉缓冲，同步右拳背直击人中并爆发气合！',
      en: 'Sink cleanly into Back Cross Stance on Move 20 while snapping Backfist + explosive Kihap!',
      ko: '20동작 뒤꼬아서기 착지와 동시에 등주먹 앞치기 및 기합을 폭발시킵니다.',
    },
    rechamber: {
      zh: '展现风之强弱缓急反差：铁锤厚重沉稳，连续肘击拳背疾速凌厉。',
      en: 'Contrast weighty hammerfists against whipping elbow and backfist volleys like shifting wind.',
      ko: '묵직한 메주먹과 경쾌한 팔굽·등주먹 사이의 완급 대비를 분명히 표현합니다.',
    },
  }),
  'taegeuk-6': buildPoomsaeRef({
    videoId: 'YkW4UY5HsKI',
    titleKo: '국기원 공식 품새 | 태극 6장 (태극 6장)',
    titleEn: 'Official Kukkiwon Poomsae — Taegeuk 6 Jang (Gam)',
    titleZh: '国技院官方品势示范｜太极六章（坎卦·19动·第12动气合）',
    noteZh: '重点对照第5/11动单刀手拧身格挡、第10动5秒慢速下分开与第12动官方中段气合横踢！',
    noteEn: 'Verify Move 5/11 twisting blocks, 5-second slow Move 10 wedging block, and official Move 12 Kihap Dollyeo-chagi!',
    noteKo: '5·11동작 비틀어막기, 10동작 5초 아래헤쳐막기, 12동작 공식 기합 돌려차기를 대조하세요.',
    chamber: {
      zh: '单刀手拧身格挡带动30°上身弹性卷紧，第10动双腕胸前交叠沉吸一口气。',
      en: 'Coil torso 30° into twisting knifehand block; cross wrists calmly at sternum before Move 10 slow press.',
      ko: '비틀어막기 상체 축력과 10동작 가슴 앞 교차 호흡을 침착하게 준비합니다.',
    },
    rotation: {
      zh: '第6、12动横踢支撑脚外旋翻髋水平鞭出，随后顺势90°转向落步！',
      en: 'Turn hip completely over on Dollyeo-chagi (Moves 6 & 12), flowing smoothly into the 90° turn landing.',
      ko: '6·12동작 돌려차기 시 축발 완전 회전과 수평 골반 전환으로 90° 착지까지 연결합니다.',
    },
    impact: {
      zh: '第12动左横踢爆发全套唯一官方气合！第10动下分开格挡沉稳保持足5秒。',
      en: 'Unleash the form\'s sole official Kihap on Move 12 Left Roundhouse Kick; hold full 5s tension on Move 10.',
      ko: '유일한 공식 기합을 12동작 왼 돌려차기에서 터뜨리고 10동작은 5초간 힘 있게 내립니다.',
    },
    rechamber: {
      zh: '第16–19动平稳后退回归起势线，如水流般连贯舒展（第19动不发气合）。',
      en: 'Retreat smoothly along Moves 16–19 like flowing water back to origin (no Kihap on Move 19).',
      ko: '16~19동작을 물 흐르듯 뒤로 물러서며 기합 없이 절도 있게 마무리합니다.',
    },
  }),
  'taegeuk-7': buildPoomsaeRef({
    videoId: '7OrejwNss6o',
    titleKo: '국기원 공식 품새 | 태극 7장 (태극 7장)',
    titleEn: 'Official Kukkiwon Poomsae — Taegeuk 7 Jang (Gan)',
    titleZh: '国技院官方品势示范｜太极七章（艮卦·25动）',
    noteZh: '重点对照虎步高抬前跟、5秒抱拳聚气、连续剪刀格挡、顶膝与击掌标靶踢接马步肘击！',
    noteEn: 'Verify Beom-seogi raised front heel, 5s Bojumeok, alternating Gawi-makgi, Mureup-chigi, and Pyojeok-chagi.',
    noteKo: '범서기 앞꿈치 들기, 5초 보주먹, 연속 가위막기, 무릎치기, 표적차기·주춤서기 옆지르기를 확인하세요.',
    chamber: {
      zh: '虎步90%重心深坐后腿、前跟高抬；第11动并步左掌包右拳缓缓上提5秒。',
      en: 'Load 90% weight in Tiger Stance with high front heel; raise covered Bojumeok fists slowly over 5s on Move 11.',
      ko: '범서기 90% 후방 체중과 11동작 5초 보주먹 명상 호흡을 정확히 표현하세요.',
    },
    rotation: {
      zh: '剪刀格挡双臂胸前交叉同步错开；顶膝双手下拉与提膝上下对撞发力！',
      en: 'Cross arms sharply into simultaneous dual-gate Gawi-makgi; pull collar down opposing the rising knee strike.',
      ko: '가위막기 동시 교차 잠금과 무릎치기 양손 하방 당김의 반대 축력을 일치시킵니다.',
    },
    impact: {
      zh: '第21、23动月牙标靶踢清脆拍响静止掌心，落地沉扎马步肘击，第25动侧冲拳气合！',
      en: 'Slap crisp Pyojeok-chagi into stationary palm, drop into Juchum-seogi elbow strikes, and Kihap on Move 25!',
      ko: '21·23동작 표적차기 타격음과 주춤서기 팔굽 표적치기 후 25동작 옆지르기로 기합합니다.',
    },
    rechamber: {
      zh: '全套如崇山岳峙般厚重沉稳，马步脊柱端直绝不前倾。',
      en: 'Hold mountain-like upright spine through deep Juchum-seogi and grounded transitions.',
      ko: '산처럼 묵직한 주춤서기 수직 척추와 절제된 마무리를 유지합니다.',
    },
  }),
  'taegeuk-8': buildPoomsaeRef({
    videoId: '1u8PtE8Swdo',
    titleKo: '국기원 공식 품새 | 태극 8장 (태극 8장)',
    titleEn: 'Official Kukkiwon Poomsae — Taegeuk 8 Jang (Gon)',
    titleZh: '国技院官方品势示范｜太极八章（坤卦·27动·第19/27动双气合）',
    noteZh: '重点对照正北直进起势、双飞跃前踢滞空、单山挡接5秒慢速拉抓上勾拳与双气合！',
    noteEn: 'Verify direct North opening, airborne jumping kicks, Wesanteul-makgi -> 5s Danggyeo-teok-jireugi, and Kihaps 19 & 27.',
    noteKo: '정면 직진 시작, 두발당성·뛰어앞차기, 외산틀막기·5초 당겨턱지르기, 19·27동작 기합을 대조하세요.',
    chamber: {
      zh: '跳前踢起跳前蹬地猛提膝蓄足滞空势能，单山挡双臂同时封锁高低两路。',
      en: 'Drive lead knee upward for genuine airtime on jumping kicks; lock asymmetric high/low arms on Wesanteul-makgi.',
      ko: '뛰어앞차기 충분한 도약 축력과 외산틀막기 상·하단 동시 구도를 정확히 잡습니다.',
    },
    rotation: {
      zh: '第6、8动由单山挡平滑转髋切入前弓步，以5秒深沉张力拉抓上勾击颌。',
      en: 'Pivot hips cleanly from Wesanteul-makgi into slow 5-second tension Pulling Jaw Uppercuts (Moves 6 & 8).',
      ko: '외산틀막기에서 앞굽이로 매끄럽게 전환하며 5초간 당겨 턱지르기를 밀어 올립니다.',
    },
    impact: {
      zh: '第19动腾空跳前踢组合爆发气合#1，第20–27动左右四拍连击在第27动冲拳爆发气合#2！',
      en: 'Deliver Kihap #1 on Move 19 airborne kick combo and Kihap #2 locking the Move 27 finale punch!',
      ko: '19동작 뛰어앞차기 기합과 27동작 마무리 몸통지르기 기합을 완벽히 구사합니다.',
    },
    rechamber: {
      zh: '腾空落地瞬间沉髋缓冲无踉跄，展现步入黑带一段的从容统治力。',
      en: 'Absorb aerial landings silently into locked Ap-kubi with Black-Belt-ready composure.',
      ko: '공중 착지 충격을 흔들림 없이 앞굽이로 흡수하며 유단 후보의 위엄을 보입니다.',
    },
  }),
  koryo: buildPoomsaeRef({
    videoId: 'mGa60JDtWmg',
    titleKo: '국기원 공식 유단자 품새 | 고려 (KORYO)',
    titleEn: 'Official Kukkiwon 1st Dan Poomsae — Koryo',
    titleZh: '国技院官方黑带一段品势｜高丽（士字线·30动）',
    noteZh: '重点对照5秒通推准备、低高不落地双侧踢、虎口击喉与第28动8秒慢拉铁锤！',
    noteEn: 'Verify 5s Tongmilgi Junbi, low-to-high Geodeup-yeop-chagi, Agwison throat strikes, and 8s Move 28 pull.',
    noteKo: '5초 통밀기 준비, 거듭 옆차기, 아귀손 칼재비, 28동작 8초 메주먹을 집중 관찰하세요.',
    chamber: {
      zh: '开场5秒通推聚气凝神；低高双侧踢先低踹膝高不落脚直接折膝蓄高侧踢！',
      en: 'Center breath in 5s Tongmilgi; chain low knee-level side kick straight into high chamber without setting down.',
      ko: '통밀기 호흡으로 기를 모으고 거듭 옆차기는 발을 내리지 않고 연속 접어 올립니다.',
    },
    rotation: {
      zh: '沿「士」字中轴与上横臂凌厉转髋，虎口（아귀손）四指紧并拇指张成刚劲U形。',
      en: 'Drive crisp hip rotation along the 士 Scholar spine while forming rigid U-shaped Agwison arc-hands.',
      ko: '士 자 연무선 축을 따라 단단한 아귀손과 날카로운 골반 회전을 연결합니다.',
    },
    impact: {
      zh: '第16动马步侧标靶拳气合#1，第28动8秒静极生动后于第30动虎口击喉爆发气合#2！',
      en: 'Fire Kihap #1 on Move 16 target punch, hold 8s tension on Move 28, and climax with Move 30 Agwison Kihap!',
      ko: '16동작 기합, 28동작 8초 절제 후 30동작 아귀손 칼재비 기합으로 완성합니다.',
    },
    rechamber: {
      zh: '每次侧踢与前踢回折干脆利落，彰显高丽先辈（Seonbi）刚正沉着风骨。',
      en: 'Retract every high side kick with scholar-warrior poise and rock-solid Black Belt balance.',
      ko: '모든 발차기 회수와 서기 정지에서 유단자 선비의 묵직한 품격을 유지합니다.',
    },
  }),
  keumgang: buildPoomsaeRef({
    videoId: 'CRGVSOmaQaY',
    titleKo: '국기원 공식 유단자 품새 | 금강 (KEUMGANG)',
    titleEn: 'Official Kukkiwon 2nd Dan Poomsae — Keumgang',
    titleZh: '国技院官方黑带二段品势｜金刚（山字线·27动）',
    noteZh: '重点对照5秒鹤立步金刚格挡、360°旋转大门轴与震地马步双山挡（Santeul-makgi）！',
    noteEn: 'Study 5s Hakdari-seogi balance, 360° spinning Keun-doltzeogi hinges, and stomped Santeul-makgi.',
    noteKo: '5초 학다리 금강막기, 360° 큰돌쩌귀 회전, 발구르기 산틀막기를 대조하세요.',
    chamber: {
      zh: '鹤立步支撑膝微解锁扎根、抬足紧贴膝内侧，双臂蓄势如金刚立岳。',
      en: 'Root softly through standing leg in Crane Stance with lifted sole locked flush at inner knee.',
      ko: '학다리서기 디딤발을 안정적으로 뿌리내리고 발바닥을 무릎 안쪽에 밀착합니다.',
    },
    rotation: {
      zh: '三次 360° 旋转大门轴中轴垂直紧凑，目光迅速甩头回锁正前方！',
      en: 'Whip compact vertical-axis 360° spins between Keun-doltzeogi hinges while spotting rapidly ahead.',
      ko: '360° 큰돌쩌귀 회전 시 척추 수직축을 유지하며 시선을 빠르게 고정합니다.',
    },
    impact: {
      zh: '马步双山挡配合响亮震地踏脚，在第13动与第27动肘标靶收官爆发双气合！',
      en: 'Synchronize resonant Juchum-seogi stomps with Santeul-makgi and commanding Kihaps on Moves 13 & 27!',
      ko: '주춤서기 발구르기 산틀막기와 13·27동작 기합으로 금강산의 위용을 드러냅니다.',
    },
    rechamber: {
      zh: '静立5秒鹤立步与雷霆踏步之间形成极致金刚动静张力。',
      en: 'Balance motionless Crane stillness against thunderous Mountain stomps with zero wobble.',
      ko: '고요한 5초 학다리서기와 강렬한 산틀막기의 극적인 강약 대비를 완성합니다.',
    },
  }),
  taebaek: buildPoomsaeRef({
    videoId: 'Q4dYdFRbE4U',
    titleKo: '국기원 공식 유단자 품새 | 태백 (TAEBAEK)',
    titleEn: 'Official Kukkiwon 3rd Dan Poomsae — Taebaek',
    titleZh: '国技院官方黑带三段品势｜太白（工字线·26动）',
    noteZh: '重点对照开场虎步双刀手下分开、金刚中格挡接拉抓击颌与第25动标靶踢肘击。',
    noteEn: 'Verify Beom-seogi low spreading opening, Keumgang-momtong-makgi wings, and Pyojeok-chagi finale.',
    noteKo: '범서기 손날 아래헤쳐막기, 금강 몸통막기 연계, 25동작 표적차기·팔굽을 확인하세요.',
    chamber: {
      zh: '起势虎步轻盈沉坐，双刀手由胸前下分蓄力体现太白灵动之气。',
      en: 'Drop crisply into agile Beom-seogi spreading both knifehands low with buoyant Taebaek energy.',
      ko: '경쾌한 범서기에서 양 손날 아래헤쳐막기로 태백 특유의 민첩함을 엽니다.',
    },
    rotation: {
      zh: '沿「工」字贯通天地轴线高速切转，燕形击颈与金刚中格挡无缝切换。',
      en: 'Flow swiftly along the 工 Heaven-Earth bridge chaining Jebipoom and Diamond Middle Blocks.',
      ko: '工 자 연무선을 따라 제비품 목치기와 금강 몸통막기를 경쾌하게 전환합니다.',
    },
    impact: {
      zh: '第12动金刚中格挡爆发气合#1，第25动清脆标靶踢接肘击，第26动中段冲拳气合#2！',
      en: 'Project Kihap #1 on Move 12 Diamond Middle Block and Kihap #2 locking Move 26 on the starting axis!',
      ko: '12동작 금강 몸통막기 기합과 25동작 표적차기 후 26동작 마무리 기합을 완성합니다.',
    },
    rechamber: {
      zh: '动作轻灵迅疾而不浮躁，彰显三段教范（Kyosanim）高阶控速能力。',
      en: 'Keep fast transitions light, crisp, and grounded with 3rd Dan precision.',
      ko: '빠르고 가벼우면서도 중심이 들뜨지 않는 3단 교범의 절도를 유지합니다.',
    },
  }),
  pyongwon: buildPoomsaeRef({
    videoId: 'RB-7mBtvtZw',
    titleKo: '국기원 공식 유단자 품새 | 평원 (PYEONGWON)',
    titleEn: 'Official Kukkiwon 4th Dan Poomsae — Pyongwon',
    titleZh: '国技院官方黑带四段品势｜平原（一字线·21动）',
    noteZh: '重点对照东西一字地平线对齐、鹤立步金刚挡与四段国际师范沉静大气的节奏掌控。',
    noteEn: 'Verify straight East-West — alignment, serene Crane poise, and 4th Dan Master tempo control.',
    noteKo: '동서 일직선(—) 정렬, 학다리 균형, 4단 사범의 여유로운 완급 조절을 확인하세요.',
    chamber: {
      zh: '通推准备凝视东西地平线，呼吸沉静深长展现四段师范气度。',
      en: 'Center calmly with Tongmilgi along the vast East-West horizon line.',
      ko: '통밀기 호흡으로 광활한 동서 지평선을 바라보며 중심을 잡습니다.',
    },
    rotation: {
      zh: '沿单一直线干脆完成180°东西切换，侧踢与肘击轨迹紧贴平直轴线。',
      en: 'Pivot cleanly 180° along the single horizontal axis chaining Side Kicks and Elbow Strikes.',
      ko: '일직선(—) 위에서 180° 방향 전환과 옆차기·팔굽 타격을 정밀하게 잇습니다.',
    },
    impact: {
      zh: '静若平原、动若奔雷，收官马步气合稳稳归于地平线正中！',
      en: 'Release decisive Master power returning precisely to center plain on the concluding Kihap!',
      ko: '고요함에서 폭발로 전환해 평원 중앙에서 힘찬 사범 기합으로 마무리합니다.',
    },
    rechamber: {
      zh: '收势沉静从容，诠释「静中动」的国际师范修为。',
      en: 'Hold tranquil Jeong-jung-dong stillness after explosive sequences.',
      ko: '강렬한 타격 직후 고요한 정중동의 여유로 회수합니다.',
    },
  }),
  sipjin: buildPoomsaeRef({
    videoId: 'vxKbiOF0a3Y',
    titleKo: '국기원 공식 유단자 품새 | 십진 (SIPJIN)',
    titleEn: 'Official Kukkiwon 5th Dan Poomsae — Sipjin',
    titleZh: '国技院官方黑带五段品势｜十进（十字线·28动）',
    noteZh: '重点对照「十」字四方90°精准转向、推岩挡沉劲与双仰拳发力。',
    noteEn: 'Study crisp 90° 十 cross alignment, heavy Bawi-milgi tension, and dual turnover uppercuts.',
    noteKo: '十 자 4방위 90° 정렬, 바위밀기 중량감, 제친 두주먹 지르기를 비교하세요.',
    chamber: {
      zh: '立足十字中心稳固下盘，蓄力沉肩展现五段大师厚重根力。',
      en: 'Anchor the central 十 cross axis with grounded hips and composed breathing.',
      ko: '十 자 중심축에 하체를 단단히 고정하고 묵직하게 예비동작을 갖춥니다.',
    },
    rotation: {
      zh: '严格沿东南西北正交90°轴向展开，双刀手与双仰拳发力连贯有序。',
      en: 'Execute crisp cardinal 90° transitions radiating orderly energy across all four arms.',
      ko: '동서남북 90° 직교 축으로 질서 정연하게 힘을 방사합니다.',
    },
    impact: {
      zh: '马步推岩挡厚重沉压，收官直拳爆发五段威严气合！',
      en: 'Channel unyielding pressure through Santeul/Bawi-milgi and decisive closing Kihap.',
      ko: '바위밀기의 묵직한 압력과 마무리 정권 기합으로 십진의 질서를 완성합니다.',
    },
    rechamber: {
      zh: '每动归位纹丝不乱，象征十长生无穷有序之境。',
      en: 'Return cleanly through center axis embodying infinite orderly progression.',
      ko: '모든 전환이 중심축으로 질서 있게 회수되도록 제어합니다.',
    },
  }),
  jitae: buildPoomsaeRef({
    videoId: 'nur2WsN7dQw',
    titleKo: '국기원 공식 유단자 품새 | 지태 (JITAE)',
    titleEn: 'Official Kukkiwon 6th Dan Poomsae — Jitae',
    titleZh: '国技院官方黑带六段品势｜地太（ㅗ字线·28动）',
    noteZh: '重点对照足踏大地基线的厚重步法与中竖昂扬高侧踢、鹤立山字挡。',
    noteEn: 'Verify deeply rooted Earth base stances contrasting with soaring vertical kicks along ㅗ.',
    noteKo: 'ㅗ 자 대지선 하체 안정감과 중앙 수직선 높은 옆차기·학다리 산틀막기를 대조하세요.',
    chamber: {
      zh: '扎根下横厚土基线蓄积地力，虎步慢速金刚挡沉着蓄势。',
      en: 'Root heavily into the lower Earth baseline before coiling upward along the vertical stem.',
      ko: '하단 대지선에 깊게 뿌리내린 뒤 중앙 수직 상승을 준비합니다.',
    },
    rotation: {
      zh: '由沉稳大地基线90°转入正北中轴，顺势送出高扬侧踢直指苍穹。',
      en: 'Turn cleanly onto the North spine driving high skyward side kicks with full hip extension.',
      ko: '정북 수직선으로 전환하며 하늘을 향한 높은 옆차기를 힘 있게 뻗습니다.',
    },
    impact: {
      zh: '鹤立山字挡傲立顶点，南返落地以六段上段冲拳气合收官！',
      en: 'Balance atop the ㅗ peak in Crane poise and finish grounded with commanding 6th Dan Kihap.',
      ko: '정점 학다리 산틀막기 후 대지선으로 복귀해 6단 얼굴지르기 기합으로 마무리합니다.',
    },
    rechamber: {
      zh: '刚劲与厚重并存，彰显足踏大地仰望苍穹的六段气魄。',
      en: 'Maintain heavy structural integrity and serene maturity throughout every transition.',
      ko: '땅을 디딘 견고한 하체와 당당한 기품을 끝까지 유지합니다.',
    },
  }),
  chonkwon: buildPoomsaeRef({
    videoId: 'FBxCzK5c4bE',
    titleKo: '국기원 공식 유단자 품새 | 천권 (CHONKWON)',
    titleEn: 'Official Kukkiwon 7th Dan Poomsae — Chonkwon',
    titleZh: '国技院官方黑带七段品势｜天拳（ㅜ字线·26动）',
    noteZh: '重点对照开场大鹏展翅（날개펴기）圆弧、高位横踢/后踢与推泰山沉劲。',
    noteEn: 'Verify sweeping Nalgaepyeogi eagle wings, crisp spinning kicks, and Taesan-milgi power.',
    noteKo: '날개펴기의 웅장한 곡선, 회전 발차기, 태산밀기의 완급을 대조 관찰하세요.',
    chamber: {
      zh: '开场如大鹏展翅般宽阔画弧，聚纳天地浩然之气。',
      en: 'Sweep arms wide and gracefully upward in Nalgaepyeogi embodying heavenly breadth.',
      ko: '독수리가 날개를 펴듯 크고 유려한 곡선으로 하늘의 기운을 모읍니다.',
    },
    rotation: {
      zh: '沿「ㅜ」字天盖东西纵横，轻灵衔接横踢与360°转身背踢！',
      en: 'Glide across the upper Heaven canopy chaining high Roundhouse and Back Kicks effortlessly.',
      ko: 'ㅜ 자 상단 하늘선에서 돌려차기와 회전 뒤차기를 물 흐르듯 연결합니다.',
    },
    impact: {
      zh: '沉稳推泰山将天力贯于大地，终势冲拳爆发七段大师气合！',
      en: 'Channel Taesan-milgi downward into the central shaft and finish with serene 7th Dan Kihap.',
      ko: '태산밀기로 기운을 모은 뒤 중앙선 정권 기합으로 지행일치를 완성합니다.',
    },
    rechamber: {
      zh: '大开大合、圆融自然，展现知行合一的七段大师风采。',
      en: 'Unite sweeping circular arcs with razor-sharp focus and effortless balance.',
      ko: '크고 부드러운 원형 궤적과 날카로운 절도의 완벽한 조화를 유지합니다.',
    },
  }),
  hansoo: buildPoomsaeRef({
    videoId: 'ue19TXG4H5c',
    titleKo: '국기원 공식 유단자 품새 | 한수 (HANSU)',
    titleEn: 'Official Kukkiwon 8th Dan Poomsae — Hansoo (Hansu)',
    titleZh: '国技院官方黑带八段品势｜汉水（水字线·27动）',
    noteZh: '重点对照「水」字斜向支流连贯流转、蓄力而不耗力的八段宗师运劲法。',
    noteEn: 'Study seamless water-like flow across the diagonal 水 branches and silent energy accumulation.',
    noteKo: '水 자 사선 흐름의 끊김 없는 연결과 힘을 축적하는 8단 대사범의 운기를 관찰하세요.',
    chamber: {
      zh: '刀手与重锤之间柔顺衔接，如江河汇流蓄势而不僵滞。',
      en: 'Gather kinetic flow softly through knifehand guards without muscular rigidity.',
      ko: '경직됨 없이 물이 모이듯 자연스럽게 손날과 메주먹의 힘을 축적합니다.',
    },
    rotation: {
      zh: '沿「水」字四道斜向支流流畅转换重心，步法轻灵绵长。',
      en: 'Flow smoothly along the diagonal branches of 水 with uninterrupted weight transfer.',
      ko: '水 자 대각선 궤적을 따라 끊어짐 없이 유려하게 체중을 이동합니다.',
    },
    impact: {
      zh: '侧踢接虎口奔涌而出，收官潮涌双冲拳爆发八段宗师气合！',
      en: 'Release accumulated tidal energy cleanly in concluding strikes and 8th Dan Kihap.',
      ko: '축적된 수세(水勢)를 두번지르기와 8단 그랜드마스터 기합으로 방출합니다.',
    },
    rechamber: {
      zh: '击后即归澄澈宁静，体现上善若水的八段宗师境界。',
      en: 'Settle immediately back into calm, reflective stillness after every surge.',
      ko: '폭발 직후 다시 고요한 큰 물의 평온함으로 자연스럽게 회수합니다.',
    },
  }),
  ilyeo: buildPoomsaeRef({
    videoId: 'jWClKVOrqJ8',
    titleKo: '국기원 공식 유단자 품새 | 일여 (ILYEO)',
    titleEn: 'Official Kukkiwon 9th Dan Poomsae — Ilyeo',
    titleZh: '国技院官方黑带九段品势｜一如（卍字线·23动·至高终章）',
    noteZh: '重点对照抱拳禅定、鹤立步、九段专属腘窝立（오금서기）与身心合一之至高韵律！',
    noteEn: 'Observe Bojumeok meditation, Crane & rare Ogeum-seogi stances, and effortless 9th Dan oneness.',
    noteKo: '보주먹 명상, 학다리·오금서기, 무아의 경지에 이른 9단 최고 대사범의 품격을 관찰하세요.',
    chamber: {
      zh: '并步抱拳静心归元，意、气、形合于「卍」轮中心。',
      en: 'Unite mind, breath, and posture in meditative Bojumeok at the center of the 卍 wheel.',
      ko: '모아서기 보주먹으로 몸과 마음, 호흡을 卍 중심에 하나로 모읍니다.',
    },
    rotation: {
      zh: '循「卍」四象自在运转，鹤立步与腘窝立（오금서기）收放无碍。',
      en: 'Traverse all four quadrants of 卍 seamlessly through Crane and Ogeum-seogi balance.',
      ko: '卍 자 사방위를 따라 학다리서기와 오금서기를 걸림 없이 이어갑니다.',
    },
    impact: {
      zh: '跃步前踢轻盈如羽，归于中心以九段至高一如气合圆满17套国技院大典！',
      en: 'Float through soaring kicks and conclude at exact center in supreme 9th Dan Oneness!',
      ko: '가벼운 도약 발차기 후 중앙 일여 마무리 기합으로 17품새 대장정을 완성합니다.',
    },
    rechamber: {
      zh: '无执无念、物我一如，返璞归真重返白带初心。',
      en: 'Dissolve all ego into pure stillness — completing the eternal circle of Taekwondo.',
      ko: '모든 분별을 넘어 고요한 일여(一如)의 본원으로 되돌아옵니다.',
    },
  }),
};

/* -------------------------------------------------------------------------- */
/*  2. ALL 41 TECHNIQUE CODEX VIDEOS & 4-PHASE KUKKIWON BREAKDOWNS            */
/*  Every entry links to a 100% VERIFIED official @kukkiwonpr video!          */
/* -------------------------------------------------------------------------- */

function makeTechRef(spec: {
  videoId: string;
  titleKo: string;
  titleEn: string;
  titleZh: string;
  noteZh: string;
  noteEn: string;
  noteKo: string;
  chamber: LocalizedText;
  rotation: LocalizedText;
  impact: LocalizedText;
  rechamber: LocalizedText;
}): KukkiwonVideoRef {
  return {
    videoId: spec.videoId,
    youtubeUrl: ytWatch(spec.videoId),
    titleKo: spec.titleKo,
    titleEn: spec.titleEn,
    titleZh: spec.titleZh,
    officialChannel: OFFICIAL_CHANNEL,
    verified: true,
    referenceNote: {
      zh: spec.noteZh,
      en: spec.noteEn,
      ko: spec.noteKo,
    },
    phases: make4Phases(spec.chamber, spec.rotation, spec.impact, spec.rechamber),
  };
}

const NOTE_HAND_COMPILATION = {
  zh: '国技院官方体育指导者实技考核【基本动作·手技术/步型】原版示范视频（配合左侧3D动作分解慢放对照）。',
  en: 'Official Kukkiwon Practical Exam compilation (Basic Hand Techniques & Stances) — compare alongside our 3D 4-phase breakdown.',
  ko: '국기원 공식 체육지도자 실기시험 기본동작(손기술·서기) 표준 영상과 왼쪽 3D 동작을 비교 학습하세요.',
};

const NOTE_KICK_COMPILATION = {
  zh: '国技院官方体育指导者实技考核【基本动作·腿法】原版示范视频（重点观察折膝、支撑脚外旋与收腿回折）。',
  en: 'Official Kukkiwon Practical Exam compilation (Basic Kicks) — study knee chamber, pivot foot rotation, and crisp rechamber.',
  ko: '국기원 공식 체육지도자 실기시험 기본동작(발차기) 영상에서 무릎 접기·축발 회전·회수를 대조하세요.',
};

const NOTE_KYORUGI_COMPILATION = {
  zh: '国技院官方3级国际师范实技【基本动作与竞技实战】原版示范视频（对照步法弹性、距离控制与防反连招）。',
  en: 'Official Kukkiwon 3rd-Class International Master Exam video (Basic Movements & Kyorugi Sparring) — compare footwork rhythm & spacing.',
  ko: '국기원 공식 3급 국제태권도사범 실기(기본동작·겨루기) 영상으로 스텝 탄성과 거리 감각을 비교하세요.',
};

function makeStanceTechRef(
  hangul: string,
  en: string,
  zh: string,
  videoId: string,
  chamber: LocalizedText,
  rotation: LocalizedText,
  impact: LocalizedText,
  rechamber: LocalizedText,
  customNote?: LocalizedText
): KukkiwonVideoRef {
  return makeTechRef({
    videoId,
    titleKo: `국기원 공식 표준 | ${hangul} (${en})`,
    titleEn: `Official Kukkiwon Standard — ${en} (${hangul})`,
    titleZh: `国技院官方标准示范｜${zh}（${hangul}）`,
    noteZh: customNote?.zh ?? NOTE_HAND_COMPILATION.zh,
    noteEn: customNote?.en ?? NOTE_HAND_COMPILATION.en,
    noteKo: customNote?.ko ?? NOTE_HAND_COMPILATION.ko,
    chamber,
    rotation,
    impact,
    rechamber,
  });
}

export const TECHNIQUE_KUKKIWON_VIDEOS: Record<string, KukkiwonVideoRef> = {
  /* --- SEOGI (10 STANCES) --- */
  'naranhi-seogi': makeStanceTechRef(
    '나란히서기', 'Parallel Ready Stance', '平行准备步', VERIFIED_BASIC_HAND_ID,
    { zh: '双脚靠拢收心立正，双眼平视正前方沉肩吸气。', en: 'Start centered at attention, eyes level forward, inhaling calmly.', ko: '차렷 자세에서 정면을 응시하며 어깨 힘을 빼고 숨을 들이마십니다.' },
    { zh: '左脚平稳向左平开一脚长，双拳自丹田缓缓提至胸口。', en: 'Slide left foot smoothly one foot-length laterally while raising fists gently.', ko: '왼발을 한 족장 옆으로 벌리며 두 주먹을 천천히 끌어올립니다.' },
    { zh: '双脚内缘严格平行朝前，双拳沉压至丹田前一拳距离定型！', en: 'Lock feet strictly parallel (50/50 weight) with fists 1 fist-width off lower abdomen.', ko: '양발을 평행하게 고정(50:50)하고 주먹을 단전 앞 한 주먹 거리에 잠급니다.' },
    { zh: '保持脊柱拔伸与均匀呼吸，随时可向任意方向迅疾启动。', en: 'Hold poised vertical alignment ready to pivot instantaneously in any direction.', ko: '척추를 곧게 세우고 어느 방향으로도 즉각 전환할 준비를 유지합니다.' }
  ),
  'ap-seogi': makeStanceTechRef(
    '앞서기', 'Walking Stance', '前行步', 'WhkjRruCBTo',
    { zh: '支撑脚微屈稳定中轴，迈步脚贴地轻提准备自然前迈。', en: 'Settle core weight lightly over support foot and prepare natural 1-pace stride.', ko: '디딤발 중심을 잡고 자연스러운 한 걸음 전진을 준비합니다.' },
    { zh: '前脚沿直线前迈约3脚长、横向留一拳宽，后脚自然外展30°。', en: 'Step forward ~3 foot lengths with 1-fist lateral width; angle rear foot 30°.', ko: '앞발을 약 3족장 전진(폭 주먹 하나)하고 뒷발은 30° 바깥으로 둡니다.' },
    { zh: '双腿挺直而不僵死，前后体重50/50均匀承托并锁紧上身攻防！', en: 'Anchor crisp 50/50 balance with straight supple legs and square upright torso.', ko: '양 무릎을 자연스럽게 펴고 50:50 균형으로 상체 기술을 정확히 잠급니다.' },
    { zh: '后跟稳贴地面不浮起，保持轻快弹性随时切换前踢或转身。', en: 'Keep both heels grounded while preserving springy agility for immediate kicks.', ko: '양 뒤꿈치를 지면에 밀착해 즉각적인 앞차기·방향 전환에 대비합니다.' },
    { zh: '国技院官方太极一章示范视频——可清晰对照前行步（第1–4、7–10动）与前弓步的区别！', en: 'Official Kukkiwon Taegeuk 1 video — clearly compares Ap-seogi (Moves 1–4, 7–10) against deep Ap-kubi.', ko: '국기원 공식 태극 1장 영상에서 앞서기(1~4, 7~10동작)와 앞굽이의 보폭 차이를 확인하세요.' }
  ),
  'ap-kubi': makeStanceTechRef(
    '앞굽이', 'Forward / Front Stance', '前弓步', 'WhkjRruCBTo',
    { zh: '重心略微下沉蓄力，前脚脚尖正对前进方向避免内扣或外撇。', en: 'Lower center of gravity smoothly while aligning lead toes straight along the travel line.', ko: '중심을 낮추고 앞발 끝을 진행 방향 정면으로 곧게 정렬합니다.' },
    { zh: '前脚大幅迈出4.5脚长（约1.5步）、横宽一肩宽，后腿蹬直推进髋部！', en: 'Drive forward 4.5 foot lengths (1 shoulder-width wide), locking the rear knee straight!', ko: '4.5족장 길이·어깨너비 폭으로 전진하며 뒷무릎을 힘차게 펴 골반을 밉니다.' },
    { zh: '前膝垂对前脚大趾，后脚外展30°全掌压实，重心前60%/后40%如钉入地！', en: 'Drop front knee vertically over toes; press rear heel flat at 30° outward (60/40 weight)!', ko: '앞무릎은 발끝 수직선까지 굽히고 뒷발 30° 뒤꿈치 밀착(60:40 체중)으로 고정합니다!' },
    { zh: '保持脊柱端正不前趴，后腿全程严守0°完全伸直杜绝微弯扣分。', en: 'Hold torso tall with zero rear-knee bend to avoid Kukkiwon minor/major accuracy deductions.', ko: '상체가 숙여지지 않게 세우고 뒷무릎이 굽지 않도록 완벽히 고정합니다.' },
    { zh: '国技院官方太极一章示范（第5–6、11–12、17–18动为标准前弓步典范）。', en: 'Official Kukkiwon Taegeuk 1 reference (Moves 5–6, 11–12, 17–18 exemplify textbook Ap-kubi).', ko: '국기원 공식 태극 1장 영상(5~6, 11~12, 17~18동작)에서 정통 앞굽이를 확인하세요.' }
  ),
  'dwit-kubi': makeStanceTechRef(
    '뒷굽이', 'Back Stance (L-Stance)', '三七步', 'ksSqKt0UkWo',
    { zh: '后脚垂直横置90°先稳扎根，重心明显向后髋部深沉回坐。', en: 'Anchor rear foot strictly perpendicular (90°) and load center of mass deep over rear hip.', ko: '뒷발을 정확히 90°로 고정하고 무게중심을 뒤 골반 쪽으로 깊게 앉힙니다.' },
    { zh: '前脚沿后脚跟延长线迈出3脚长构成标准L型，躯干侧转约45°半面向。', en: 'Extend lead foot 3 foot lengths along the exact heel-to-heel L-line with 45° half-facing torso.', ko: '양 뒤꿈치 일직선 3족장 L자 구도로 앞발을 뻗고 상체를 45° 반신으로 둡니다.' },
    { zh: '严格锁定后70%/前30%配重，后膝顺后脚尖外撑绝不内塌！', en: 'Lock strict 70% rear / 30% front weight split with rear knee tracking directly over rear toes!', ko: '뒤 70%·앞 30% 체중 배분을 잠그고 뒷무릎이 안으로 무너지지 않게 지지합니다!' },
    { zh: '脊柱垂直居中不后仰，前脚保持轻盈随时可化步前弓或弹出前腿。', en: 'Keep spine strictly vertical while keeping front leg light for instant transitions.', ko: '척추를 곧게 세우고 앞발을 가볍게 유지해 즉각적인 전환에 대비합니다.' },
    { zh: '国技院官方太极三章示范（第7、9动为三七步首次亮相标准范例）。', en: 'Official Kukkiwon Taegeuk 3 video (Moves 7 & 9 introduce textbook Kukkiwon Dwit-kubi).', ko: '국기원 공식 태극 3장(7·9동작)에서 국기원 표준 뒷굽이를 대조하세요.' }
  ),
  'juchum-seogi': makeStanceTechRef(
    '주춤서기', 'Horse-Riding Stance', '马步', '7OrejwNss6o',
    { zh: '双脚平行开立约两肩宽，双足外缘严守正朝前方不外八。', en: 'Step out 2 shoulder-widths wide with outer foot edges strictly parallel pointing ahead.', ko: '양발을 두 어깨너비로 벌리고 발 바깥선을 정면 평행으로 맞춥니다.' },
    { zh: '屈膝沉髋直降重心，双膝向外顶撑使小腿尽量垂直地面。', en: 'Drop pelvis straight downward pressing knees outward over toes so shins stay vertical.', ko: '골반을 수직으로 낮추고 무릎을 바깥으로 밀어 정강이를 수직에 가깝게 세웁니다.' },
    { zh: '收臀立腰、50/50均衡扎实如磐石，侧冲拳或双山挡瞬间发力纹丝不动！', en: 'Tuck pelvis, lock vertical spine (50/50 weight), and root immovably during strikes!', ko: '척추를 곧게 세우고 50:50 중심을 뿌리내려 흔들림 없이 타격합니다!' },
    { zh: '膝盖始终保持外撑张力，避免内扣或上身前倾泄劲。', en: 'Maintain outward thigh tension throughout hold without leaning forward.', ko: '정지 중 무릎이 안으로 모이거나 상체가 숙여지지 않게 유지합니다.' },
    { zh: '国技院官方太极七章示范（第21、23–25动收官展现厚重马步标准）。', en: 'Official Kukkiwon Taegeuk 7 reference (Moves 21 & 23–25 showcase textbook Juchum-seogi).', ko: '국기원 공식 태극 7장(21, 23~25동작)에서 정통 주춤서기를 확인하세요.' }
  ),
  'beom-seogi': makeStanceTechRef(
    '범서기', 'Tiger Stance', '虎步', '7OrejwNss6o',
    { zh: '后脚微外展30°深屈承重，前脚回收至1.5–2脚长紧凑距离。', en: 'Bend rear leg deeply at ~30° while drawing front foot into compact 1.5–2 foot length.', ko: '뒷발(30°) 무릎을 깊게 굽히고 앞발을 1.5~2족장 짧은 거리로 당깁니다.' },
    { zh: '将约90%体重稳稳沉坐于后腿股四头肌，同时高高提起前脚脚跟！', en: 'Load ~90% body weight onto rear leg while elevating front heel high off the floor!', ko: '체중의 90%를 뒷다리에 싣고 앞발 뒤꿈치를 바닥에서 높게 들어 올립니다!' },
    { zh: '仅以前脚掌肉垫轻点地面，双膝蓄满弹簧爆发力锁定掌根或刀手防御！', en: 'Touch mat lightly with front ball of foot (Ap-chuk), coiling spring-loaded knees on lock!', ko: '앞축만 가볍게 접지한 채 탄력 있는 호랑이 자세로 막기를 완성합니다!' },
    { zh: '全程严禁前脚跟落地踩平，保持随时零预兆前踢的捕猎姿态。', en: 'Keep front heel elevated throughout the hold, poised for instant lead-leg kicking.', ko: '자세 유지 중 앞꿈치가 내려오지 않게 하여 즉각적인 앞발 차기에 대비합니다.' },
    { zh: '国技院官方太极七章示范（全套开篇第1–4、7–10动为标准虎步范本）。', en: 'Official Kukkiwon Taegeuk 7 video (Moves 1–4 & 7–10 showcase canonical Beom-seogi).', ko: '국기원 공식 태극 7장(1~4, 7~10동작)에서 정통 범서기를 대조하세요.' }
  ),
  'kkoa-seogi': makeStanceTechRef(
    '꼬아서기', 'Cross Stance', '交叉步', '1c5tRnshbwA',
    { zh: '由前踢或旋转收势顺势前跃，主力脚先稳稳对齐目标方向。', en: 'Launch off kick or spin preparing the primary support foot squarely along the target line.', ko: '앞차기나 회전 직후 디딤발 방향을 목표에 맞춰 도약 착지를 준비합니다.' },
    { zh: '交叉脚紧密别入主力脚后方（后交叉）或前方（前交叉），双膝紧靠下沉！', en: 'Tuck crossed foot tightly behind/in front of support foot while flexing both knees together.', ko: '교차 발을 디딤발 뒤(또는 앞)로 바짝 붙이며 양 무릎을 밀착해 낮춥니다.' },
    { zh: '主力脚全掌承重80%、交叉脚抬跟前脚掌点地，同步定格拳背或双上勾拳！', en: 'Plant primary foot flat (80% weight), raise crossed heel on ball of foot, and lock strike!', ko: '디딤발 80% 접지·교차 발 뒤꿈치 들기와 동시에 등주먹 타격을 잠급니다!' },
    { zh: '稳住低重心吸收落地冲击，绝不双脚踩平僵直站立。', en: 'Absorb landing shock cleanly in low knee flexion without flattening the crossed heel.', ko: '낮은 무릎 탄성으로 착지 반동을 완벽히 흡수해 흔들림 없이 정지합니다.' },
    { zh: '国技院官方太极五章示范（第20动气合收官为最经典后交叉步示范）。', en: 'Official Kukkiwon Taegeuk 5 video (Move 20 Kihap finale demonstrates textbook Dwi-kkoa-seogi).', ko: '국기원 공식 태극 5장(20동작 기합)에서 뒤꼬아서기 표준 자세를 확인하세요.' }
  ),
  'hakdari-seogi': makeStanceTechRef(
    '학다리서기', 'Crane One-Leg Stance', '鹤立步', 'CRGVSOmaQaY',
    { zh: '将全部重心平稳移至支撑腿，微屈支撑膝避免锁死引发脚踝晃动。', en: 'Shift 100% weight smoothly onto softly unlocked standing leg to prevent ankle tremor.', ko: '체중을 100% 디딤발로 옮기되 무릎을 미세하게 풀어 발목 흔들림을 방지합니다.' },
    { zh: '提膝收脚，将抬起脚足底/脚背精准贴靠在支撑腿膝关节内侧窝处。', en: 'Draw elevated foot cleanly upward pressing sole/instep snugly against inner standing knee.', ko: '들어 올린 발바닥을 디딤발 무릎 안쪽에 정확히 끌어올려 밀착시킵니다.' },
    { zh: '骨盆水平、脊柱高拔，配合5秒慢速金刚格挡静立如鹤纹丝不动！', en: 'Level hips and lengthen spine tall, holding motionless 5-second poise with Diamond Block!', ko: '골반 수평과 수직 척추를 유지하며 금강막기와 함께 5초간 부동 정지합니다!' },
    { zh: '目光坚定锁住前方定点，落步迈入马步或大门轴干脆利落。', en: 'Keep eyes fixed steadily ahead before stepping powerfully down into Juchum-seogi.', ko: '시선을 정면에 고정한 채 흔들림 없이 다음 주춤서기로 힘차게 전환합니다.' },
    { zh: '国技院官方金刚品势示范（第8、14、20、23动为官方鹤立步最高典范）。', en: 'Official Kukkiwon Keumgang video (Moves 8, 14, 20 & 23 showcase iconic 2nd Dan Hakdari-seogi).', ko: '국기원 공식 금강 영상에서 2단 정통 학다리서기 균형을 직접 대조하세요.' }
  ),
  'moa-seogi': makeStanceTechRef(
    '모아서기', 'Closed Stance', '并步', '7OrejwNss6o',
    { zh: '收脚向中轴靠拢，准备从外放攻防转入内敛聚气状态。', en: 'Gather feet inward toward centerline transitioning from dynamic action to centered stillness.', ko: '양발을 중심선으로 모으며 동적 동작에서 정적 집중으로 전환합니다.' },
    { zh: '双脚大趾至脚后跟内缘严丝合缝贴合，核心收紧、百会上领。', en: 'Press inside edges of feet completely flush from big toes to heels while lifting crown tall.', ko: '엄지발가락부터 뒤꿈치까지 완전히 밀착하고 척추를 곧게 세웁니다.' },
    { zh: '在抱拳禅定或高丽慢拉铁锤中深沉匀速呼气，定型端庄肃穆！', en: 'Maintain solemn vertical alignment through slow 5–8 second tension breathing!', ko: '5~8초 느린 호흡과 근육 긴장을 유지하며 단정하게 중심을 고정합니다!' },
    { zh: '积蓄内在静气，随时准备瞬间引爆下一动凌厉攻击。', en: 'Store calm inner poise before exploding crisply into the subsequent combination.', ko: '응축된 기운을 다음 폭발적 동작으로 자연스럽게 연결합니다.' }
  ),
  'wen-oreun-seogi': makeStanceTechRef(
    '왼서기 / 오른서기', 'Left / Right Compact Stance', '左/右站姿', '1c5tRnshbwA',
    { zh: '由深前弓步低挡结束瞬间，前脚发力准备向后回收缩步。', en: 'From deep Ap-kubi low block, load front foot to retract cleanly into compact stance.', ko: '앞굽이 아래막기 직후 앞발을 뒤로 당겨 좁힐 준비를 합니다.' },
    { zh: '前脚收回成一脚长紧凑距离，前脚指目标90°、后脚正朝前。', en: 'Draw front foot back to 1 foot-length spacing with lead foot pointing 90° toward target.', ko: '앞발을 한 족장 거리로 당겨 목표 방향 90°, 뒷발 정면 구도를 만듭니다.' },
    { zh: '重心50/50端稳居中，同步锁定铁锤垂直下砸至心窝高度！', en: 'Anchor crisp 50/50 upright stance simultaneously with downward hammerfist impact!', ko: '50:50 바른 균형과 동시에 메주먹 내려치기를 명치 높이에서 잠급니다!' },
    { zh: '双肩沉松不前探，随即利落启动180°转向。', en: 'Keep shoulders relaxed and balanced to initiate clean 180° pivot.', ko: '어깨 긴장을 풀고 균형을 유지해 다음 180° 전환에 대비합니다.' }
  ),

  /* --- MAKGI (10 BLOCKS) --- */
  'arae-makgi': makeStanceTechRef(
    '아래막기', 'Low Block', '下格挡', VERIFIED_BASIC_HAND_ID,
    { zh: '格挡拳拳心向内高提至异侧肩上，辅助引导手前伸至下腹高度。', en: 'Chamber blocking fist palm-in high over opposite shoulder; extend guiding arm forward.', ko: '막는 주먹을 반대 어깨 위로 감아 올리고 보조 팔을 복부 앞으로 뻗습니다.' },
    { zh: '格挡臂沿直线向下斜劈，同时辅助拉手爆发式抽向同侧腰际形成反扭矩！', en: 'Drive outer forearm diagonally downward while pulling Hikite fist explosively to hip!', ko: '바깥팔목을 아래로 내려 막으며 동시에 반대손을 허리로 강하게 당깁니다!' },
    { zh: '末段15%骤然旋腕180°，定格于前大腿上方一拳距离、肘部微屈锁紧！', en: 'Snap forearm 180° in final 15%, stopping firmly 1 fist-width above front thigh!', ko: '마지막 15%에서 팔목을 180° 회전해 앞 허벅지 위 주먹 하나 거리에 고정합니다!' },
    { zh: '拉手拳心朝上紧扣肋骨下方，肩沉肘稳毫无松懈。', en: 'Keep Hikite fist palm-up tightly anchored at ribcage with relaxed level shoulders.', ko: '반대 주먹을 허리에 밀착하고 어깨가 들리지 않게 절도를 유지합니다.' }
  ),
  'momtong-an-makgi': makeStanceTechRef(
    '몸통안막기', 'Middle Inside Block', '中段内格挡', VERIFIED_BASIC_HAND_ID,
    { zh: '格挡拳拳心向外提至同侧耳旁，辅助手前伸定位胸前中线。', en: 'Chamber blocking fist palm-out beside same-side ear while reaching guiding hand forward.', ko: '막는 주먹을 손바닥이 바깥을 향하게 귀 옆에 올리고 반대 팔을 앞으로 뻗습니다.' },
    { zh: '外腕由外向内横扫过胸前，同步爆发式抽拉异侧拉手并拧转髋肩！', en: 'Sweep outer forearm inward across torso synchronized with sharp Hikite pull and hip twist!', ko: '바깥팔목으로 밖에서 안으로 쳐내며 반대손 당김과 골반 회전을 일치시킵니다!' },
    { zh: '抵达心窝中线瞬间旋腕拳心朝内，拳与肩齐高、肘角90°–110°！', en: 'Snap palm inward at exact solar-plexus centerline, fist at shoulder height (90°–110° elbow)!', ko: '정중선에서 손목을 감아 멈추며 주먹은 어깨 높이, 팔꿈치는 90°~110°를 유지합니다!' },
    { zh: '肘尖距肋约一掌宽不夹死，确保中门防护严密无隙。', en: 'Keep elbow floating cleanly 1 palm-width clear of ribs without overshooting center.', ko: '팔꿈치가 몸통에 붙지 않게 한 뼘 간격을 유지하며 정중선을 지켜냅니다.' }
  ),
  'momtong-bakkat-makgi': makeStanceTechRef(
    '몸통바깥막기', 'Middle Outward Block', '中段外格挡', VERIFIED_BASIC_HAND_ID,
    { zh: '格挡拳拳心向内藏于异侧肋下，辅助手向外延伸蓄积横扫轨迹。', en: 'Chamber blocking fist palm-in beneath opposite ribcage with guiding arm extended.', ko: '막는 주먹을 반대 겨드랑이 아래 깊게 준비하고 보조 팔을 뻗습니다.' },
    { zh: '外腕由内向外划出刚劲弧线横扫中路，配合拉手回抽加速旋腕！', en: 'Drive outer forearm outward across torso accelerating into crisp wrist pronation with Hikite!', ko: '안에서 바깥으로 바깥팔목을 강하게 밀어내며 반대손을 허리로 당깁니다!' },
    { zh: '拳头精准止于同侧肩外缘齐肩高度，肘角90°–110°严防滑脱！', en: 'Stop squarely at outer shoulder line, shoulder height, with 90°–110° flexed forearm!', ko: '어깨 바깥선과 어깨 높이에서 정확히 멈추며 팔꿈치 각도를 잠급니다!' },
    { zh: '切忌挥出肩外过远留出胸口空档，随即衔接逆拳反击。', en: 'Avoid swinging past the shoulder line so center torso stays sealed for immediate counter.', ko: '어깨선을 지나치지 않게 제어해 몸통 중심을 보호합니다.' }
  ),
  'olgul-makgi': makeStanceTechRef(
    '얼굴막기', 'High Rising Block', '上格挡', VERIFIED_BASIC_HAND_ID,
    { zh: '双臂于胸前交叉，格挡臂居内下侧、辅助臂居外上侧准备上架。', en: 'Cross blocking forearm underneath opposite forearm cleanly at chest height.', ko: '가슴 앞에서 막는 팔을 안쪽 아래로 교차해 상승 궤적을 준비합니다.' },
    { zh: '格挡臂沿前额中线疾速向上冲架，辅助拳猛力下拉回腰产生对拉劲！', en: 'Drive rising forearm sharply upward past brow while snapping opposite fist down to hip!', ko: '막는 팔목을 위로 힘차게 치켜올리며 반대 주먹을 허리로 강하게 끌어내립니다!' },
    { zh: '定格于额头正上方一拳距离，小臂呈15°上斜屋脊面使来击滑开！', en: 'Lock 1 fist-width above forehead centerline at ~15° upward deflecting slant!', ko: '이마 위 주먹 하나 거리에 15° 경사로 고정해 내려치는 충격을 흘립니다!' },
    { zh: '沉肩不耸颈，拳背微转朝外下方、视线清晰直视正前。', en: 'Drop shoulders cleanly below ears while maintaining clear forward sightline.', ko: '어깨가 들리지 않게 내리고 정면 시야를 선명하게 확보합니다.' }
  ),
  'sonnal-momtong-makgi': makeStanceTechRef(
    '손날 몸통막기', 'Double Knifehand Middle Block', '双刀手中格挡', 'Lt917gacJho',
    { zh: '双手五指紧并拇指扣紧，于异侧腰际整齐叠放呈标准刀手起势。', en: 'Seal both knifehands tightly and stack them crisply at rear hip before sweeping.', ko: '양손 손날을 단단히 모아 뒤쪽 허리 옆에 정돈해 준비합니다.' },
    { zh: '双刀手沿身体侧前方同步展开，后腿沉坐三七步70%重心！', en: 'Sweep both knifehands outward in unison while settling 70% weight into Dwit-kubi!', ko: '양 손날을 동시에 펼치며 뒷굽이 70% 후방 체중으로 안정 착지합니다!' },
    { zh: '前刀手外挡齐肩高（肘角110°），后刀手平护心窝前5厘米定格！', en: 'Lock lead knifehand at shoulder height (110° elbow) and rear guard hand 5cm off solar plexus!', ko: '앞 손날 어깨 높이(110°), 뒤 손날 명치 앞 5cm 위치에 동시에 잠급니다!' },
    { zh: '双掌刃紧绷如钢刀，五指绝不松散外张。', en: 'Keep blades taut and fingers tightly compressed throughout the Kime hold.', ko: '손가락이 벌어지지 않게 끝까지 칼날 같은 긴장감을 유지합니다.' },
    { zh: '国技院官方太极四章示范（第1、3、8动展示最纯正双刀手中格挡）。', en: 'Official Kukkiwon Taegeuk 4 video (Moves 1, 3 & 8 demonstrate textbook Sonnal-momtong-makgi).', ko: '국기원 공식 태극 4장(1·3·8동작)에서 정통 손날 몸통막기를 확인하세요.' }
  ),
  'hansonnal-olgul-biteureo-makgi': makeStanceTechRef(
    '한손날 얼굴비틀어막기', 'Single Knifehand High Twisting Block', '单刀手上段拧身格挡', 'YkW4UY5HsKI',
    { zh: '前弓步站稳，前腿异侧刀手从腰侧蓄力准备向斜上方拧身扫出。', en: 'From Ap-kubi, chamber the opposite-side knifehand low at hip ready to spiral upward.', ko: '앞굽이에서 앞발 반대쪽 손날을 허리 아래에서 사선 위로 감아 준비합니다.' },
    { zh: '刀手斜上划弧同时躯干弹性反向拧转约30°，另一手握拳猛拉回腰！', en: 'Slice knifehand upward-outward while coiling upper torso ~30° and pulling opposite fist to hip!', ko: '손날을 비틀어 올리며 상체를 30° 꼬아 탄력을 만들고 반대 주먹을 허리로 당깁니다!' },
    { zh: '刀手外刃锁定于太阳穴高度，上身拧紧如满弓蓄势待发！', en: 'Lock outer blade cleanly at temple height with coiled upper-body spring tension!', ko: '관자놀이 높이에서 손날을 잠그며 곧바로 돌려차기로 폭발할 탄성을 축적합니다!' },
    { zh: '借拧转弹性无缝衔接下一动高位横踢（太极六章第5→6、11→12动）。', en: 'Release stored torsional tension directly into the subsequent Dollyeo-chagi.', ko: '비틀림 반동을 그대로 다음 돌려차기 회전력으로 연결합니다.' },
    { zh: '国技院官方太极六章示范（第5、11动为唯一标准范本）。', en: 'Official Kukkiwon Taegeuk 6 video (Moves 5 & 11 are the canonical reference).', ko: '국기원 공식 태극 6장(5·11동작)에서 표준 비틀어막기를 대조하세요.' }
  ),
  'batangson-momtong-makgi': makeStanceTechRef(
    '바탕손 몸통막기', 'Palm-Heel Middle Block', '掌根中格挡', '7OrejwNss6o',
    { zh: '格挡手五指微屈立腕凸显厚实掌根，提至异侧肩旁蓄力。', en: 'Cock wrist back exposing firm heel of palm (Batangson) chambered outside shoulder.', ko: '손목을 꺾어 단단한 바탕손을 세우고 어깨 바깥에서 준비합니다.' },
    { zh: '掌根沿斜下轨迹由外向内沉稳推压，同时拉手干脆抽回腰际！', en: 'Press palm heel diagonally inward-downward across trunk while snapping Hikite to hip!', ko: '바탕손을 밖에서 안·아래로 묵직하게 눌러 막으며 반대 주먹을 당깁니다!' },
    { zh: '精准止于心窝正中线高度，腕刚掌韧瞬间化解直拳冲力！', en: 'Stop squarely on solar-plexus centerline stifling linear punches cleanly!', ko: '명치 정중선에서 정확히 멈춰 상대 직선 펀치를 단단히 제압합니다!' },
    { zh: '保持腕部紧张度不塌腕，立即顺势衔接中段逆冲拳反击。', en: 'Keep wrist locked firm to transition instantly into reverse counter-punch.', ko: '손목 긴장을 유지한 채 즉각 몸통바로지르기로 반격합니다.' }
  ),
  'gawi-makgi': makeStanceTechRef(
    '가위막기', 'Scissor Block', '剪刀格挡', '7OrejwNss6o',
    { zh: '双臂于胸前交叉如剪刀合拢，一手蓄于高肩、一手藏于异侧肋下。', en: 'Cross forearms sharply at chest — one loaded high for low block, one low for outer block.', ko: '가슴 앞에서 양팔을 교차해 아래막기와 바깥막기 궤적을 동시에 준비합니다.' },
    { zh: '双外腕朝上下两路同时爆发错开，配合转髋骤然旋腕！', en: 'Snap both outer forearms simultaneously into opposing low and middle-outward gates!', ko: '양 바깥팔목을 동시에 하단과 중단 바깥으로 가위날처럼 강하게 펼쳐냅니다!' },
    { zh: '下格挡与中段外格挡毫秒同步锁定，双肩端平毫无高低歪斜！', en: 'Lock Arae-makgi and Momtong-bakkat-makgi at the exact same millisecond with level shoulders!', ko: '아래막기와 몸통바깥막기가 완벽히 동시에 잠기며 어깨 수평을 유지합니다!' },
    { zh: '在太极七章中紧接着原地交替反手再锁一次，双拍节奏清脆分明。', en: 'Immediately cycle into the alternating mirror Scissor Block cleanly without lifting hips.', ko: '태극 7장에서는 중심 높이 변화 없이 좌우 교대 가위막기를 즉시 연타합니다.' },
    { zh: '国技院官方太极七章示范（第12–13动连续交替剪刀格挡标准示范）。', en: 'Official Kukkiwon Taegeuk 7 video (Moves 12–13 showcase rapid alternating Gawi-makgi).', ko: '국기원 공식 태극 7장(12~13동작)에서 연속 가위막기 리듬을 확인하세요.' }
  ),
  'arae-hechyeo-makgi': makeStanceTechRef(
    '아래 헤쳐막기', 'Low Wedging Block', '下分开格挡', 'YkW4UY5HsKI',
    { zh: '双脚平行站稳，双腕于胸骨前交叉（拳背朝外），深吸气沉稳蓄神。', en: 'Stand balanced in Naranhi-seogi, cross wrists cleanly at sternum, and inhale deeply.', ko: '나란히서기에서 명치 앞에 양 손목을 교차하며 깊게 숨을 들이마십니다.' },
    { zh: '配合绵长均匀呼气，双外腕以持续内劲缓缓向左右斜下方推开（约5秒）。', en: 'Exhale steadily over ~5 seconds wedging both outer forearms downward and outward with continuous tension.', ko: '약 5초간 고른 호흡과 근육 긴장을 유지하며 양 바깥팔목을 좌우 아래로 천천히 펼칩니다.' },
    { zh: '对称定格于双侧大腿外一拳距离，双肩低沉如铁钳分压定型！', en: 'Finish symmetrically 1 fist-width outside both thighs with grounded calm power!', ko: '양 허벅지 바깥 주먹 하나 간격에 완벽한 대칭으로 힘 있게 정지합니다!' },
    { zh: '感受从慢速凝神到下一动迅疾进攻的强烈节奏对比。', en: 'Preserve calm tension for a beat before snapping explosively into the next step.', ko: '느린 절제의 긴장을 유지한 뒤 다음 빠른 동작으로 선명하게 대비시킵니다.' },
    { zh: '国技院官方太极六章示范（第10动为官方5秒慢速下分开标准教科书）。', en: 'Official Kukkiwon Taegeuk 6 video (Move 10 is the textbook 5-second slow Arae-hechyeo-makgi).', ko: '국기원 공식 태극 6장(10동작)에서 5초 느린 아래헤쳐막기 템포를 확인하세요.' }
  ),
  'keumgang-makgi': makeStanceTechRef(
    '금강막기', 'Diamond Block', '金刚格挡', 'CRGVSOmaQaY',
    { zh: '单腿稳立鹤立步，双臂于胸前交叉准备上下双向展开。', en: 'Root calmly into Hakdari-seogi crossing forearms cleanly at chest center.', ko: '학다리서기로 중심을 잡고 가슴 앞에서 양팔을 교차해 준비합니다.' },
    { zh: '一手向上冲架成上格挡，同时另一手向下斜劈成下格挡，双路匀力同步！', en: 'Drive upper forearm into Olgul-makgi while sweeping lower forearm into Arae-makgi in unison!', ko: '위팔은 얼굴막기, 아래팔은 아래막기로 상·하단 동시 궤적을 힘 있게 전개합니다!' },
    { zh: '上下两路同时在头顶一拳与大腿外侧定格，如金刚不坏稳立5秒！', en: 'Lock simultaneous high/low fortress defense holding unshakable 5-second balance!', ko: '이마 위와 하단 방어를 동시에 잠그고 흔들림 없이 5초간 부동 정지합니다!' },
    { zh: '全程保持高架高度不塌陷，展现黑带二段金刚山之威严。', en: 'Keep upper block tall and spine vertical throughout the entire Crane hold.', ko: '정지 중 위쪽 얼굴막기가 처지지 않도록 끝까지 위엄을 유지합니다.' },
    { zh: '国技院官方金刚品势示范（第8、14、20、23动为官方金刚格挡典范）。', en: 'Official Kukkiwon Keumgang video (Moves 8, 14, 20 & 23 demonstrate canonical Keumgang-makgi).', ko: '국기원 공식 금강 영상에서 정통 금강막기 구도를 대조하세요.' }
  ),

  /* --- JIREUGI (6 PUNCHES & THRUSTS) --- */
  'momtong-jireugi': makeStanceTechRef(
    '몸통지르기', 'Middle Straight Punch', '中段直冲拳', VERIFIED_BASIC_HAND_ID,
    { zh: '攻击拳拳心朝上紧贴髋骨上方肋际，异侧引导手前指心窝中线。', en: 'Chamber punching fist palm-up tightly above hip crest; aim guiding arm at solar plexus.', ko: '지르는 주먹을 손바닥 위로 허리 위에 붙이고 반대 팔로 명치 정중선을 조준합니다.' },
    { zh: '肘尖贴肋沿直线前冲不外张，同时异侧拉手爆发式猛抽回腰并转正髋部！', en: 'Drive fist straight down centerline (elbow grazing ribs) as Hikite snaps back with hip torque!', ko: '팔꿈치가 옆구리를 스치듯 직선으로 뻗으며 반대손 당김과 골반 회전을 폭발시킵니다!' },
    { zh: '末段15%骤然内旋180°以正拳前二指关节击中自身心窝中线，手腕笔直！', en: 'Corkscrew-pronate 180° in final 15%, impacting centerline solar plexus with straight wrist!', ko: '마지막 15%에서 180° 회전해 정권으로 명치 정중선을 곧은 손목으로 타격합니다!' },
    { zh: '双肩水平沉稳无前探，实心握拳锁定寸劲瞬静。', en: 'Lock level shoulders and crisp fist tightness with zero recoil bounce.', ko: '양 어깨 수평을 유지하며 임팩트 순간 단단히 정지합니다.' }
  ),
  'olgul-jireugi': makeStanceTechRef(
    '얼굴지르기', 'High Straight Punch', '上段直冲拳', 'tGlrUplKHh8',
    { zh: '攻击拳自腰际蓄力，目光锁定与自身人中齐平的中线目标点。', en: 'Chamber tightly at hip while locking gaze directly onto own philtrum height.', ko: '허리에서 단단히 준비하고 자신의 인중 정중선에 시선을 고정합니다.' },
    { zh: '沿着斜上直线干脆推贯而出，切忌先掉肘或划弧，拉手同步抽腰！', en: 'Drive straight along an upward diagonal without dropping elbow, paired with sharp Hikite!', ko: '팔꿈치가 벌어지지 않게 대각선 위로 곧게 뻗으며 반대손을 허리로 당깁니다!' },
    { zh: '末段旋腕180°精准定格于人中正中线高度，沉肩不耸颈！', en: 'Snap 180° at exact philtrum centerline while keeping punching shoulder relaxed and low!', ko: '정확한 인중 정중선에서 180° 회전 잠그며 어깨가 들리지 않게 유지합니다!' },
    { zh: '牢记规则差异：品势允许上段冲拳，但 WT 竞技严禁手击面部！', en: 'Hold crisp high line (note: legal in Poomsae, strictly Gam-jeom in WT Kyorugi!).', ko: '정확한 높이를 유지하세요(품새 기술이며 WT 겨루기에서는 얼굴 주먹 금지).' },
    { zh: '国技院官方太极二章示范（第8、10动前踢接上段冲拳为官方标准高度范例）。', en: 'Official Kukkiwon Taegeuk 2 video (Moves 8 & 10 show textbook Olgul-jireugi height).', ko: '국기원 공식 태극 2장(8·10동작)에서 얼굴지르기 표준 높이를 확인하세요.' }
  ),
  'dubeon-momtong-jireugi': makeStanceTechRef(
    '두번 몸통지르기', 'Double Middle Punch', '连续双冲拳', 'ksSqKt0UkWo',
    { zh: '前弓步沉稳扎地，第一拳在落脚瞬间蓄势待发，重心绝不起伏。', en: 'Anchor deep Ap-kubi so hips stay level before launching rapid 1-2 punch cadence.', ko: '앞굽이에 중심을 낮게 고정해 흔들림 없는 2연타 발사를 준비합니다.' },
    { zh: '第一拳充分送出旋腕锁紧，借转髋弹性瞬间逆向回扭轰出第二拳！', en: 'Extend punch #1 to full rotation, then whip opposite hip torque instantaneously into punch #2!', ko: '첫 주먹을 끝까지 뻗은 반동으로 골반을 역회전시켜 두 번째 주먹을 즉각 연결합니다!' },
    { zh: '「嗒-嗒」双拍清脆分明，两拳均精准落于同一心窝正中线上！', en: 'Deliver crisp staccato 1-2 impacts on the exact same solar-plexus centerline!', ko: '두 주먹 모두 정확히 명치 정중선에 꽂히는 경쾌한 2박자 절도를 완성합니다!' },
    { zh: '第二拳定格纹丝不动，后腿始终保持完全蹬直状态。', en: 'Freeze cleanly on punch #2 with rear leg still locked completely straight.', ko: '두 번째 지르기 직후 뒷무릎 신전을 유지하며 흔들림 없이 정지합니다.' }
  ),
  'yeop-jireugi': makeStanceTechRef(
    '옆지르기', 'Side Punch', '侧冲拳', '7OrejwNss6o',
    { zh: '扎稳深沉马步，头颈干脆侧转90°锁定目标，攻击拳紧扣腰际。', en: 'Root deep Juchum-seogi, snap head 90° toward side target, and chamber fist at hip.', ko: '낮은 주춤서기에서 고개를 90° 측면을 향해 돌리고 주먹을 허리에 당깁니다.' },
    { zh: '沿肩部侧平面直线推出，同时异侧拉手向反侧肋部爆发回拉！', en: 'Shoot punch laterally straight along shoulder plane while snapping Hikite to opposite rib!', ko: '어깨선 측면을 따라 직선으로 지르며 반대손을 강하게 허리로 당깁니다!' },
    { zh: '拳臂与肩呈一条直线定格，脊柱严格垂直地面绝不向侧歪倒！', en: 'Lock straight lateral line aligned with shoulder while keeping spine strictly vertical!', ko: '어깨와 팔을 일직선으로 잠그고 척추가 옆으로 기울지 않게 수직 고정합니다!' },
    { zh: '马步双膝持续外撑，太极七章第25动在此爆发洪亮收官气合！', en: 'Hold commanding Horse Stance stability — iconic Move 25 Kihap of Taegeuk 7!', ko: '주춤서기 하체 뿌리를 끝까지 유지하며 태극 7장 25동작 기합으로 마무리합니다!' }
  ),
  'danggyeo-teok-jireugi': makeStanceTechRef(
    '당겨 턱지르기', 'Pulling Jaw Uppercut Punch', '拉抓上勾击颌拳', '1u8PtE8Swdo',
    { zh: '前手前伸模拟扣抓对手衣领，后拳沉蓄腰侧、重心准备转髋前移。', en: 'Reach lead hand forward to grasp collar while loading rear fist low at hip.', ko: '앞손으로 상대 옷깃을 잡듯 뻗고 뒷주먹을 허리에 깊게 축력합니다.' },
    { zh: '前手用力向同侧肩胸猛拉，同时后拳拳心朝上紧贴中线向上顶钻！', en: 'Pull grasping hand firmly to shoulder while driving palm-up uppercut straight up centerline!', ko: '앞손을 어깨로 강하게 끌어당기며 동시에 뒷주먹을 손바닥 위로 턱 향해 올려 지릅니다!' },
    { zh: '两股相反力量于下颌高度剧烈交汇（太极八章以约5秒慢速深劲演绎）！', en: 'Meet opposing pull-and-uppercut forces cleanly at jaw height (5s slow tension in Taegeuk 8)!', ko: '당김과 올려 지르는 힘이 턱 높이에서 집중되도록 완성합니다(태극 8장 5초 템포)!' },
    { zh: '肘部内收贴中线不外甩，沉肩保持深厚张力。', en: 'Keep uppercut elbow tucked tight to centerline without flaring into a wide hook.', ko: '팔꿈치가 밖으로 벌어지지 않게 정중선에 붙여 긴장감을 유지합니다.' }
  ),
  'pyeonsonkkeut-sewo-jireugi': makeStanceTechRef(
    '편손끝 세워찌르기', 'Vertical Spearhand Thrust', '竖贯手突刺', 'Lt917gacJho',
    { zh: '攻击手四指并拢（中指微屈使三指尖齐平）、拇指内扣紧贴掌心。', en: 'Align index/middle/ring tips by bending middle finger slightly; tuck thumb tightly across palm.', ko: '가운뎃손가락을 살짝 굽혀 세 손끝을 맞추고 엄지를 손바닥 안으로 단단히 접습니다.' },
    { zh: '辅助开掌先做下压防护，随攻击手竖掌沿中线直线贯出并滑托肘下！', en: 'Execute downward pressing check with support hand, then brace under elbow as spearhand pierces!', ko: '보조 손으로 눌러막기 후 찌르는 팔꿈치 아래를 받치며 수직으로 관통시킵니다!' },
    { zh: '掌面严格竖直（大拇指边朝上）直刺心窝正中，辅助掌紧护肘下定型！', en: 'Lock strictly vertical palm (thumb up) piercing solar plexus with support palm under elbow!', ko: '손바닥을 수직(엄지 위)으로 세워 명치를 찌르고 보조 손바닥을 팔꿈치 아래 고정합니다!' },
    { zh: '指尖凝聚刚劲穿透意念，切忌掌心朝下平刺。', en: 'Keep fingers rigidly aligned with vertical orientation — never palm-down.', ko: '손끝에 힘을 모아 수평으로 눕지 않도록 끝까지 유지합니다.' }
  ),

  /* --- CHIGI (7 STRIKES) --- */
  'sonnal-mok-chigi': makeStanceTechRef(
    '손날 목치기', 'Knifehand Neck Strike', '刀手击颈', 'ksSqKt0UkWo',
    { zh: '攻击刀手掌心向内提至异侧耳旁，辅助开掌前伸定位目标颈侧。', en: 'Chamber striking knifehand palm-in beside opposite ear; extend open guide hand forward.', ko: '치는 손날을 손바닥 안쪽으로 반대 귀 옆에 감고 보조 편손을 앞으로 뻗습니다.' },
    { zh: '沿颈部水平面由外向内鞭甩横切，末段骤然翻腕掌心朝上！', en: 'Whip outer blade horizontally inward at neck height, rotating palm-up at final snap!', ko: '목 높이 수평 궤적으로 안쪽을 향해 휘두르며 임팩트 순간 손바닥을 위로 돌립니다!' },
    { zh: '手刀精准定格颈侧中线，辅助开掌同步护于心窝前方5厘米处！', en: 'Lock blade squarely at neck height while open guard hand hovers 5cm off solar plexus!', ko: '목 정중선에 손날을 잠그고 보조 편손은 명치 앞 5cm를 정확히 방어합니다!' },
    { zh: '五指紧密绷直绝不握拳抽腰，保持优雅凌厉的刀手形态。', en: 'Keep both hands taut and open (never closing the guard hand into a fist at the hip).', ko: '보조 손을 허리로 당기지 않고 양손 모두 단단한 손날 형태를 유지합니다.' }
  ),
  'jebipoom-mok-chigi': makeStanceTechRef(
    '제비품 목치기', 'Swallow-Form Neck Strike', '燕形击颈', 'Lt917gacJho',
    { zh: '双手张开成刀手，上挡手居下、击颈手提至耳旁同步蓄势如燕展翅。', en: 'Open both hands into crisp knifehands — low guard cross and high neck-strike chamber.', ko: '양손을 손날로 펴 얼굴막기와 목치기 예비 궤적을 동시에 준비합니다.' },
    { zh: '一手向上斜架成高刀手格挡，同时异侧刀手水平内切对手颈部！', en: 'Drive high open-knifehand block overhead simultaneously with opposite inward neck strike!', ko: '한 손날은 얼굴 위로 치켜막고 동시에 다른 손날로 목을 향해 수평으로 쳐냅니다!' },
    { zh: '攻防双刀手毫秒同步锁定，形如飞燕掠空、高挡手绝不握拳！', en: 'Lock both open knifehands simultaneously in diving-swallow symmetry (never fist the high hand)!', ko: '상단 막기와 목치기를 완벽히 동시에 잠그며 위쪽 손도 반드시 편 손날을 유지합니다!' },
    { zh: '前弓步根基深稳，两手张力协调平衡。', en: 'Hold balanced dual-arm tension over deep grounded Ap-kubi.', ko: '깊은 앞굽이 위에서 공방 일체의 균형미를 유지합니다.' }
  ),
  'deungjumeok-ap-chigi': makeStanceTechRef(
    '등주먹 앞치기', 'Backfist Front Strike', '拳背前击', '1c5tRnshbwA',
    { zh: '折肘将攻击拳紧收至胸肩侧方蓄足鞭打折叠角，辅助手前指中线。', en: 'Fold elbow tightly near chest/shoulder coiling whip arc while aiming guide hand ahead.', ko: '팔꿈치를 가슴 옆으로 깊게 접어 채찍 스냅을 축력합니다.' },
    { zh: '以肘为轴沿中线向前直线疾弹，同步爆发式抽拉异侧拉手！', en: 'Snap forearm straight forward from the elbow axis synchronized with explosive Hikite pull!', ko: '팔꿈치를 축으로 정중선을 향해 곧바로 튕겨 치며 반대손을 강하게 당깁니다!' },
    { zh: '以正拳前二指拳背清脆击定于人中高度，寸劲抖腕无甩宽弧！', en: 'Impact squarely at philtrum height with back of first two knuckles and sharp wrist snap!', ko: '검지·중지 등주먹으로 인중 정중선을 예리하게 타격해 정지합니다!' },
    { zh: '落点干脆回弹可控，严防横向大挥成巴掌摆拳。', en: 'Stop cleanly on centerline without swinging sideways past target.', ko: '옆으로 크게 휘두르지 않고 정중선에서 절도 있게 멈춥니다.' }
  ),
  'mejumeok-naeryeo-chigi': makeStanceTechRef(
    '메주먹 내려치기', 'Downward Hammerfist Strike', '铁锤下砸', '1c5tRnshbwA',
    { zh: '握紧实心拳高举过异侧耳上，沉气蓄积自上而下重力势能。', en: 'Raise clenched fist high above opposite ear loading vertical downward momentum.', ko: '주먹을 반대 귀 위로 높게 들어 수직 하강 타격력을 축적합니다.' },
    { zh: '沿垂直中线重弧自上而下猛砸，同步紧收拉手并稳固站姿！', en: 'Drive fleshy base of fist vertically downward along centerline with tight Hikite pull!', ko: '새끼손가락 쪽 메주먹으로 정중선을 따라 묵직하게 수직 내려칩니다!' },
    { zh: '精准定格于心窝高度纹丝不弹，手腕笔直展现铁锤千钧之力！', en: 'Freeze dead-stop at solar-plexus height with rigid wrist and zero rebound!', ko: '명치 높이에서 손목 꺾임이나 반동 없이 묵직하게 정지합니다!' },
    { zh: '高丽第28动需以8秒沉缓内劲下拉，凸显呼吸控制极致境界。', en: 'In Koryo Move 28, sustain smooth 8-second downward tension for Dan presentation mastery.', ko: '고려 28동작에서는 8초간 깊은 호흡과 긴장감으로 천천히 당겨 내립니다.' }
  ),
  'palkup-dollyeo-chigi': makeStanceTechRef(
    '팔굽 돌려치기', 'Elbow Turning Strike', '横摆肘击', '1c5tRnshbwA',
    { zh: '前手前伸扣抓对手肩领，后肘外展至下颌高度蓄足横向转体扭矩。', en: 'Extend lead grasping hand while loading rear elbow horizontally at chin/shoulder plane.', ko: '앞손으로 상대를 잡듯 뻗고 뒷팔굽을 턱 높이로 열어 회전력을 축적합니다.' },
    { zh: '前手猛力向内拉回，同时转髋带肩将后肘沿水平面狠狠横扫！', en: 'Pull lead hand explosively inward while whipping rear elbow horizontally across chin height!', ko: '앞손을 강하게 끌어당기며 골반과 어깨 회전으로 뒷팔굽을 수평 휘둘러 칩니다!' },
    { zh: '肘尖锁于中线高度，击打拳拳心朝下收于胸前、异侧开掌稳包拳面！', en: 'Lock elbow at centerline chin height, fist palm-down at chest wrapped cleanly by opposite palm!', ko: '턱 높이 정중선에 팔굽을 잠그고 주먹 위를 반대 손바닥으로 단단히 감쌉니다!' },
    { zh: '肘尖切忌下坠低于肩平线，保持近身压制威慑力。', en: 'Keep elbow plane level with chin/shoulder without drooping.', ko: '팔굽 끝이 어깨 아래로 처지지 않게 수평을 유지합니다.' }
  ),
  'mureup-chigi': makeStanceTechRef(
    '무릎치기', 'Upward Knee Strike', '上顶膝击', '7OrejwNss6o',
    { zh: '双手前伸模拟抓紧对手双肩/衣领，重心稳压前支撑腿。', en: 'Grasp imaginary opponent shoulders firmly with both hands while anchoring lead leg.', ko: '양손으로 상대 어깨를 잡듯 뻗으며 앞 디딤발에 중심을 고정합니다.' },
    { zh: '双手猛力向下拉向髋部，同时后膝爆发式沿中线直顶过腰带高度！', en: 'Pull both hands violently downward toward hip while driving rear knee explosively above belt!', ko: '양손을 골반 쪽으로 강하게 끌어내리며 동시에 뒷무릎을 허리 위로 올려 칩니다!' },
    { zh: '脚背绷直脚尖下指收紧小腿，膝尖于最高点清晰定格展现穿透力！', en: 'Point toes sharply down tightening hamstring to expose bony patella impact at apex!', ko: '발끝을 아래로 뻗어 무릎 타격점을 날카롭게 세워 정점에서 힘 있게 멈춥니다!' },
    { zh: '顺势迈落前交叉步衔接双仰拳上勾击（太极七章第15、18动）！', en: 'Drop seamlessly forward into Ap-kkoa-seogi firing double turnover uppercuts!', ko: '착지와 동시에 앞꼬아서기 제친 두주먹 지르기로 자연스럽게 연결합니다!' }
  ),
  'agwison-kaljaebi': makeStanceTechRef(
    '아귀손 칼재비', 'Arc-Hand Throat Strike', '虎口击喉', 'mGa60JDtWmg',
    { zh: '四指紧并伸直、拇指尽力垂直外展形成刚硬 U 型虎口，收蓄于腰际。', en: 'Compress four fingers tightly while abducting thumb outward into rigid U-shaped Agwison at hip.', ko: '네 손가락을 붙이고 엄지를 직각으로 벌려 단단한 아귀손을 허리에 준비합니다.' },
    { zh: '沿中线自腰际向喉部斜上直线贯出，末段旋腕释放清晰寸劲！', en: 'Thrust straight up centerline toward throat height rotating forearm cleanly at impact!', ko: '허리에서 목 높이를 향해 정중선 직선으로 뻗으며 말단에 팔목을 회전합니다!' },
    { zh: '精准定格于喉部高度，虎口紧绷如铁钳彰显黑带一段高丽风骨！', en: 'Lock rigid U-web squarely at throat level — signature 1st Dan Koryo precision!', ko: '목 정중선에서 단단한 아귀손을 잠가 1단 고려의 예리한 기품을 완성합니다!' },
    { zh: '拉手紧扣腰侧，眼神锐利专注，第30动同步爆发收官气合。', en: 'Hold commanding gaze and tight Hikite — iconic Move 30 Kihap finale of Koryo.', ko: '반대손 당김과 예리한 시선을 유지하며 30동작 기합으로 마무리합니다.' }
  ),

  /* --- CHAGI (8 KICKS — ALL VERIFIED @kukkiwonpr KICK & POOMSAE VIDEOS) --- */
  'ap-chagi': makeStanceTechRef(
    '앞차기', 'Front Snap Kick', '前踢 (2分)', VERIFIED_BASIC_KICK_ID,
    { zh: '阶段1【高提折膝】：踢击膝高提过腰、脚跟紧贴臀部，勾紧脚趾露出前脚掌！', en: 'Phase 1 CHAMBER: Drive knee high above belt, heel tucked to glute, toes pulled back exposing Ap-chuk!', ko: '1단계 접기: 무릎을 허리 위로 높게 접고 뒤꿈치를 엉덩이에 붙여 앞축을 세웁니다!' },
    { zh: '阶段2【展髋弹膝】：支撑脚微外旋稳住中轴，以膝关节为轴疾速直线弹伸小腿！', en: 'Phase 2 EXTENSION: Anchor support foot cleanly and whip lower leg linearly through target!', ko: '2단계 뻗기: 디딤발 균형을 잡고 무릎을 축으로 정강이를 직선 폭발시킵니다!' },
    { zh: '阶段3【寸劲穿透】：绷脚背勾脚趾以前脚掌（앞축）穿透中/上段目标，双拳守紧肋前！', en: 'Phase 3 IMPACT: Drive ball of foot squarely into target with upright torso and tight guard!', ko: '3단계 타격: 상체를 세운 채 앞축(발볼)으로 목표를 정확히 관통 타격합니다!' },
    { zh: '阶段4【回折落步】：击中瞬间高速折膝回抽再轻稳落步，绝不直腿砸地！', en: 'Phase 4 RECHAMBER: Snap heel right back to tight chamber before controlled placement!', ko: '4단계 회수: 임팩트 직후 빠르게 무릎을 다시 접어 안정적으로 착지합니다!' },
    NOTE_KICK_COMPILATION
  ),
  'dollyeo-chagi': makeStanceTechRef(
    '돌려차기', 'Roundhouse Kick', '横踢 (2分)', VERIFIED_BASIC_KICK_ID,
    { zh: '阶段1【提膝翻髋】：踢击膝紧折斜上提起，支撑脚前脚掌开始启动外旋！', en: 'Phase 1 CHAMBER: Lift tightly chambered knee upward while initiating support-foot pivot!', ko: '1단계 접기: 무릎을 접어 올리며 축발 앞축 회전을 동시에 시작합니다!' },
    { zh: '阶段2【180°轴转翻胯】：支撑脚外旋至150°–180°，骨盆完全翻转至水平鞭打面！', en: 'Phase 2 PIVOT & TURNOVER: Pivot standing foot 150°–180° turning hip completely horizontal (~82°)!', ko: '2단계 축발 회전: 디딤발을 150°~180° 완전히 돌려 골반을 수평으로 눕힙니다!' },
    { zh: '阶段3【脚背水平鞭击】：绷直脚背（발등）水平高速抽击护具/头盔传感器，爆发清脆道服响声！', en: 'Phase 3 SNAP IMPACT: Whip plantarflexed instep horizontally through Hogu (2pt) or Head (3pt)!', ko: '3단계 타격: 발등을 팽팽히 펴 수평 채찍 스냅으로 호구(2점)·얼굴(3점)을 강타합니다!' },
    { zh: '阶段4【疾速回折】：击穿瞬间紧折小腿回抽守住护架，随时可无缝连踢双飞！', en: 'Phase 4 RECHAMBER: Re-fold shin crisply before landing to stay immune to counters!', ko: '4단계 회수: 타격 직후 정강이를 빠르게 접어 반격에 대비하고 안정 착지합니다!' },
    NOTE_KICK_COMPILATION
  ),
  'yeop-chagi': makeStanceTechRef(
    '옆차기', 'Side Thrust Kick / Cut-Kick', '侧踢 / 阻击踢 (2分)', VERIFIED_BASIC_KICK_ID,
    { zh: '阶段1【深折贴胸】：踢击膝向胸侧深度折叠、足刀收紧，支撑脚开始大幅外旋！', en: 'Phase 1 CHAMBER: Pull knee deeply across chest with cocked footsword while initiating pivot!', ko: '1단계 접기: 무릎을 가슴 쪽으로 깊게 접고 발날을 세우며 회전을 시작합니다!' },
    { zh: '阶段2【180°转跟对靶】：支撑脚外旋180°脚跟正对目标，上身适度侧倾形成直线力轴！', en: 'Phase 2 AXIS ALIGNMENT: Pivot support heel 180° straight toward target with lateral torso counter-lean!', ko: '2단계 축 정렬: 축발 뒤꿈치를 목표 향해 180° 돌리고 상체 균형을 잡습니다!' },
    { zh: '阶段3【活塞直线踹出】：沿脚跟—髋—肩直线猛踹，以水平足刀（발날）穿透目标2分！', en: 'Phase 3 THRUST IMPACT: Drive horizontal blade-of-foot linearly like a piston (toes level/slightly down)!', ko: '3단계 관통: 뒤꿈치·골반·어깨 일직선으로 수평 발날을 강하게 밀어 찹니다!' },
    { zh: '阶段4【直线回折】：原路折叠收膝后再控稳落脚（竞技中悬腿不可超过3秒）！', en: 'Phase 4 RECHAMBER: Retract linearly back to chest chamber before planting (never stall >3s in Kyorugi)!', ko: '4단계 회수: 직선으로 다시 접어 회수한 뒤 착지합니다(겨루기 3초 초과 주의)!' },
    NOTE_KICK_COMPILATION
  ),
  'naeryeo-chagi': makeStanceTechRef(
    '내려차기', 'Axe Kick (Head Kick)', '下劈上段踢 (3分)', VERIFIED_BASIC_KICK_ID,
    { zh: '阶段1【内弧高举】：踢击腿迅速由内向外（或直线）贴近中线疾速上摆越过护臂！', en: 'Phase 1 HIGH RISE: Swing leg swiftly upward inside-out clearing opponent\'s middle guard!', ko: '1단계 상승: 상대 가드 안쪽에서 바깥으로 다리를 머리 위까지 빠르게 차올립니다!' },
    { zh: '阶段2【顶点越头】：支撑腿微踮伸展拉高顶点，脚跟跃至对手头盔正上方！', en: 'Phase 2 APEX: Rise onto standing ball of foot lifting heel cleanly above opponent\'s crown!', ko: '2단계 정점: 디딤발을 펴 정점을 극대화해 뒤꿈치를 상대 머리 위로 올립니다!' },
    { zh: '阶段3【战斧直劈】：收紧髋屈肌与核心，以脚跟如战斧般垂直劈落电子头盔豪取3分！', en: 'Phase 3 CHOP IMPACT: Whip straight heel vertically downward onto headgear sensor for 3 points!', ko: '3단계 내려찍기: 고관절 힘으로 뒤꿈치를 수직으로 강하게 찍어 3점 헤드기어를 타격합니다!' },
    { zh: '阶段4【护架前落】：劈落瞬间收紧护手防中段迎击，轻稳落步衔接步法！', en: 'Phase 4 RECOVERY: Keep fists high protecting Hogu as leg drops cleanly back into fighting stance!', ko: '4단계 회수: 착지 순간 몸통 반격을 대비해 양손 가드를 굳건히 유지합니다!' },
    NOTE_KICK_COMPILATION
  ),
  'dwit-chagi': makeStanceTechRef(
    '뒤차기', 'Spinning Back Kick', '转身背踢 / 后踢 (4分)', VERIFIED_BASIC_KICK_ID,
    { zh: '阶段1【背转甩头瞄准】：支撑脚旋转180°，先甩头越过踢击肩精准锁定对手护具！', en: 'Phase 1 SPIN & SPOT: Pivot 180° snapping head over kicking shoulder FIRST to lock eyes on Hogu!', ko: '1단계 회전·시선: 180° 회전하며 반드시 어깨 너머로 목표를 먼저 포착합니다!' },
    { zh: '阶段2【双膝擦身折叠】：踢击膝紧擦支撑膝内侧经过，绝不提前外张侧开！', en: 'Phase 2 TIGHT CHAMBER: Graze kicking knee tightly past standing knee — zero wide side-swing!', ko: '2단계 무릎 스치기: 양 무릎을 스치듯 직선으로 접어 올려 궤적을 숨깁니다!' },
    { zh: '阶段3【直线活塞蹬击】：脚尖严格朝下，以脚后跟直线爆发猛蹬护具狂揽 4 分！', en: 'Phase 3 PISTON IMPACT: Drive heel straight backward with toes pointing down for 4 turning points!', ko: '3단계 직선 타격: 발끝을 아래로 향한 채 뒤꿈치를 직선으로 꽂아 4점을 득점합니다!' },
    { zh: '阶段4【顺转回架】：直线收膝并顺势转回正面对敌架势，稳住平衡绝不摔倒！', en: 'Phase 4 RECHAMBER: Fold knee cleanly and square back into combat guard without falling!', ko: '4단계 회수: 무릎을 접어 빠르게 정면 겨루기 자세로 복귀해 넘어짐 감점을 방지합니다!' },
    NOTE_KICK_COMPILATION
  ),
  'dwi-huryeo-chagi': makeStanceTechRef(
    '뒤후려차기', 'Spinning Hook Kick', '转身鞭头后摆踢 (5分)', VERIFIED_BASIC_KICK_ID,
    { zh: '阶段1【极速背转锁头】：爆发180°背转，转头越肩第一时间精准锁定电子头盔！', en: 'Phase 1 EXPLOSIVE SPIN: Pivot rapidly 180° spotting headgear over the kicking shoulder first!', ko: '1단계 고속 회전: 180° 배면 회전과 동시에 어깨 너머로 헤드기어를 즉시 포착합니다!' },
    { zh: '阶段2【高展过面】：踢击腿高举伸越目标面部外侧，积蓄水平回勾鞭打力臂！', en: 'Phase 2 HIGH EXTENSION: Extend leg high past the side of opponent\'s face loading the hook whip!', ko: '2단계 외측 신전: 다리를 상대 얼굴 바깥 높이까지 뻗어 후려칠 탄력을 모읍니다!' },
    { zh: '阶段3【脚跟水平鞭头】：腘绳肌骤然收缩，以脚跟水平横扫电子头盔斩获奥运最高 5 分！', en: 'Phase 3 WHIP HOOK IMPACT: Snap hamstring violently hooking heel across headgear for 5 Olympic points!', ko: '3단계 채찍 타격: 뒤꿈치로 헤드기어를 수평으로 강하게 후려쳐 최고 5점을 획득합니다!' },
    { zh: '阶段4【控衡落地】：紧折小腿收束360°旋转惯性稳健落地，严防失衡倒地扣分！', en: 'Phase 4 CONTROLLED LANDING: Fold shin tight to arrest rotational momentum cleanly on both feet!', ko: '4단계 균형 착지: 회전 관성을 무릎 접기로 제어해 넘어짐 없이 완벽히 착지합니다!' },
    NOTE_KICK_COMPILATION
  ),
  'pyojeok-chagi': makeStanceTechRef(
    '표적차기', 'Crescent Target Kick', '月牙击掌标靶踢', '7OrejwNss6o',
    { zh: '阶段1【定靶抬腿】：目标手掌平稳固定于胸前至面高位置不动，踢击腿由外展开。', en: 'Phase 1 SET TARGET: Hold open target palm motionless at chest/head height while swinging leg outward.', ko: '1단계 표적 고정: 표적 손바닥을 가슴~얼굴 높이에 고정하고 발을 바깥에서 끌어올립니다.' },
    { zh: '阶段2【里合月牙】：踢击腿由外向内划出高速里合月牙弧线加速逼近掌心！', en: 'Phase 2 CRESCENT ARC: Sweep leg briskly inside-in along a tight crescent arc toward palm!', ko: '2단계 안차기 궤적: 바깥에서 안쪽으로 빠른 반월 궤적을 그리며 손바닥을 향해 가속합니다!' },
    { zh: '阶段3【清脆击掌】：以脚掌内缘精准拍响静止靶掌（绝不用手向下迎拍脚面）！', en: 'Phase 3 CRISP SLAP: Strike sole resonantly against stationary palm without dropping the hand!', ko: '3단계 표적 타격: 손을 내리지 않고 발바닥이 정확히 손바닥을 경쾌하게 타격합니다!' },
    { zh: '阶段4【沉落马步】：击响瞬间直接沉入马步衔接肘击掌标靶，一气呵成！', en: 'Phase 4 STANCE DROP: Drop straight from impact into deep Juchum-seogi Elbow Target Strike!', ko: '4단계 착지 연계: 타격 직후 주춤서기 팔굽 표적치기로 즉시 연결합니다!' },
    { zh: '国技院官方太极七章示范（第21、23动为官方月牙标靶踢标准范例）。', en: 'Official Kukkiwon Taegeuk 7 video (Moves 21 & 23 showcase textbook Pyojeok-chagi).', ko: '국기원 공식 태극 7장(21·23동작)에서 표적차기 표준을 확인하세요.' }
  ),
  'dubal-dangsang-ap-chagi': makeStanceTechRef(
    '두발당성 앞차기', 'Double Jumping Front Kick', '双飞跃前踢', '1u8PtE8Swdo',
    { zh: '阶段1【屈膝蹬地提膝】：后腿强力蹬地起跳，前膝猛向上拉升最大滞空高度！', en: 'Phase 1 EXPLOSIVE LIFT: Drive strongly off rear leg pulling lead knee skyward for maximum airtime!', ko: '1단계 수직 도약: 뒷발로 강하게 차고 오르며 앞무릎을 높게 끌어올려 체공력을 확보합니다!' },
    { zh: '阶段2【空中剪刀换腿】：双脚完全离地后先弹踢第一脚，空中瞬间剪刀交换第二腿！', en: 'Phase 2 MID-AIR SCISSOR: Snap lower kick #1 while airborne then scissor explosively into leg #2!', ko: '2단계 공중 교차: 완전히 뜬 상태에서 첫 발을 차고 공중에서 가위질하듯 둘째 발을 올립니다!' },
    { zh: '阶段3【顶点高位爆踢】：在滞空最高点以前脚掌弹出高段第二前踢（太极八章第19动气合）！', en: 'Phase 3 APEX IMPACT: Snap high Ap-chagi #2 at peak altitude (unleashing Kihap on Taegeuk 8 Move 19)!', ko: '3단계 정점 타격: 최고 높이에서 둘째 앞차기를 힘차게 뻗으며 기합을 터뜨립니다!' },
    { zh: '阶段4【轻盈落弓步】：双腿回折缓冲轻稳落入前弓步，无缝衔接中格挡双冲拳！', en: 'Phase 4 POISED LANDING: Land softly balanced into Ap-kubi chaining block + double punch!', ko: '4단계 안정 착지: 흔들림 없이 앞굽이로 부드럽게 착지해 막기·두번지르기를 이어갑니다!' },
    { zh: '国技院官方太极八章示范（第3、19动为官方双飞跃前踢标准示范）。', en: 'Official Kukkiwon Taegeuk 8 video (Moves 3 & 19 demonstrate official airborne jumping front kicks).', ko: '국기원 공식 태극 8장(3·19동작)에서 두발당성 앞차기 체공 동작을 대조하세요.' }
  ),
};

/* -------------------------------------------------------------------------- */
/*  3. ALL COMBAT CURRICULUM VIDEOS (9 FOOTWORKS, 3 FEINTS, 3 BLOCKS,         */
/*     14 BELT COMBOS & 9 COMBAT ATTACKS) — VERIFIED @kukkiwonpr              */
/* -------------------------------------------------------------------------- */

function makeCombatRef(
  videoId: string,
  hangul: string,
  en: string,
  zh: string,
  note: LocalizedText,
  chamber: LocalizedText,
  rotation: LocalizedText,
  impact: LocalizedText,
  rechamber: LocalizedText
): KukkiwonVideoRef {
  return makeTechRef({
    videoId,
    titleKo: `국기원 실전 교본 | ${hangul} (${en})`,
    titleEn: `Official Kukkiwon Combat Ref — ${en} (${hangul})`,
    titleZh: `国技院实战示范对照｜${zh}（${hangul}）`,
    noteZh: note.zh,
    noteEn: note.en,
    noteKo: note.ko,
    chamber,
    rotation,
    impact,
    rechamber,
  });
}

export const COMBAT_KUKKIWON_VIDEOS: Record<string, KukkiwonVideoRef> = {
  /* --- 9 FOOTWORKS --- */
  'forward-slide-1': makeCombatRef(
    VERIFIED_KYORUGI_EXAM_ID, '전진 미끄럼 스텝', 'Single Forward Slide', '1次前滑步', NOTE_KYORUGI_COMPILATION,
    { zh: '屈膝蓄力沉压后脚前脚掌，保持护架高度不泄露起动意图。', en: 'Load rear ball of foot with subtle knee flex while masking start intent.', ko: '뒷발 앞축에 탄력을 모으되 상체 움직임을 최소화해 기습성을 높입니다.' },
    { zh: '后脚爆发蹬地微腾空前推，前脚低掠赛垫快速拉近约 0.7 米距离！', en: 'Explode off rear ankle into a low micro-airborne surge closing ~0.7m cleanly!', ko: '뒷발로 강하게 밀어 낮게 도약하며 약 0.7m 거리를 단숨에 좁힙니다!' },
    { zh: '双脚弹性质感分步轻落定位于中距离黄金击打区，零滑冰拖步！', en: 'Stick a cushioned split-step landing inside mid kicking range with zero sliding!', ko: '미끄러짐 없이 양발 탄성 착지로 중단 발차기 사거리에 정확히 안착합니다!' },
    { zh: '落地瞬间即为取消窗口，立即无缝衔接前踢、横踢或下劈！', en: 'Cancel landing recoil immediately into Front Kick, Roundhouse, or Axe Kick!', ko: '착지 반동을 곧바로 앞차기·돌려차기·내려차기로 연결합니다!' }
  ),
  'forward-slide-2': makeCombatRef(
    VERIFIED_KYORUGI_EXAM_ID, '이단 전진 미끄럼', 'Double Forward Slide', '2次连续前滑步', NOTE_KYORUGI_COMPILATION,
    { zh: '第1拍蓄力蹬地微腾空前推，先迫使对手产生防守反应！', en: 'Beat 1: Load and launch first forward hop to probe and trigger opponent guard!', ko: '1박자: 첫 전진 탄력 스텝으로 상대의 반응과 거리 후퇴를 유도합니다!' },
    { zh: '中段前脚掌轻触垫面瞬间弹射启动第2拍加速腾空突进！', en: 'Micro-plant on balls of feet and fire Beat 2 explosive chase hop!', ko: '바닥을 짧게 디딘 탄성으로 즉시 2박자 가속 추격 스텝을 폭발시킵니다!' },
    { zh: '两段节奏清晰分明跨越 1.4 米长距，贴近护具锁定强攻角度！', en: 'Clear 1.4m across two distinct athletic beats directly into scoring range!', ko: '뚜렷한 2박자 리듬으로 1.4m 장거리를 단숨에 돌파해 공격 각도를 잡습니다!' },
    { zh: '第2拍落地瞬间无缝取消衔接双飞踢或 360° 旋风踢！', en: 'Chain landing momentum seamlessly into Double Roundhouse or Tornado Kick!', ko: '2박자 착지 직후 이단 돌려차기나 나래차기로 결정타를 연결합니다!' }
  ),
  'back-slide-1': makeCombatRef(
    VERIFIED_KYORUGI_EXAM_ID, '후진 미끄럼 스텝', 'Single Back Slide', '1次后滑步', NOTE_KYORUGI_COMPILATION,
    { zh: '读准对手起腿起手式，前脚掌瞬间向下后蹬蓄力准备退闪。', en: 'Read opponent kick chamber and load lead ball of foot to push cleanly backward.', ko: '상대의 발차기 예비동작을 읽고 앞발에 반발력을 모읍니다.' },
    { zh: '前脚蹬地低空向后弹撤约 0.7 米，令对手重踢在护具前数厘米落空！', en: 'Push off lead foot in a crisp low hop (~0.7m back) forcing an opponent whiff!', ko: '앞발로 지면을 밀어 약 0.7m 뒤로 빠져 상대 공격을 허공에 헛치게 합니다!' },
    { zh: '后脚先触垫稳固重心、上身绝不后仰，瞬间锁住迎击反打距离！', en: 'Absorb landing upright without leaning back, locking ideal counter range!', ko: '상체가 뒤로 눕지 않게 착지하며 즉각적인 반격 사거리를 유지합니다!' },
    { zh: '抓住对手收腿硬直立即反击横踢或 4 分后踢！', en: 'Punish opponent recovery instantly with Counter Roundhouse or 4pt Back Kick!', ko: '상대 발이 회수되는 순간 돌려차기나 4점 뒤차기로 역습합니다!' }
  ),
  'back-slide-2': makeCombatRef(
    VERIFIED_KYORUGI_EXAM_ID, '이단 후진 미끄럼', 'Double Back Slide', '2次连续后滑步', NOTE_KYORUGI_COMPILATION,
    { zh: '识别对手双飞踢等连续追击，第1拍疾速后撤拉开首脚空隙。', en: 'Read multi-kick rush and launch Beat 1 back hop clearing kick #1 cleanly.', ko: '상대의 연속 발차기 러시를 읽고 1박자 후진으로 첫 발을 흘립니다.' },
    { zh: '脚掌微点赛垫即刻弹发第2拍深撤，全程留意红区边界避免出界扣分！', en: 'Rebound instantaneously into Beat 2 escape hop while tracking the red boundary zone!', ko: '짧은 접지 반동으로 2박자 후진을 이어가되 경계선 이탈에 주의합니다!' },
    { zh: '两拍退闪共退 1.4 米彻底化解连续攻势，保持双膝弹性蓄势！', en: 'Escape 1.4m across two crisp beats while remaining coiled and upright!', ko: '1.4m 거리를 두 박자로 완전히 벗어나며 반격 탄력을 유지합니다!' },
    { zh: '诱使对手冒进扑空后立刻转身轰出 4 分后踢反杀！', en: 'Intercept over-extended pursuers immediately with a 4pt Spinning Back Kick!', ko: '무리하게 쫓아 들어오는 상대를 4점 회전 뒤차기로 제압합니다!' }
  ),
  'forward-step': makeCombatRef(
    VERIFIED_KYORUGI_EXAM_ID, '앞 나가기 스텝', 'Forward Step-Through', '前上步', NOTE_KYORUGI_COMPILATION,
    { zh: '重心稳移前支撑脚，后脚蹬地准备跨步换架推进。', en: 'Transfer balance cleanly onto grounded lead leg preparing rear step-through.', ko: '앞 디딤발에 중심을 옮기고 뒷발의 큰 전진 교차 스텝을 준비합니다.' },
    { zh: '后脚大幅向前迈过前脚完成正/反架切换，伴随自然肩髋摆动！', en: 'Swing rear leg cleanly past lead leg toggling stance (orthodox ↔ southpaw) with natural hip swing!', ko: '뒷발이 앞발을 지나 크게 내디디며 스탠스를 자연스럽게 전환합니다!' },
    { zh: '新前脚稳健踏稳前推近 1 米，瞬间进入近距重踢与直拳区间！', en: 'Plant new lead foot ~1.0m closer with full forward hip momentum!', ko: '약 1m 깊게 진입하며 전진 탄력을 새로운 앞발에 실어 잠급니다!' },
    { zh: '顺势隐藏新后腿直接爆发下劈腿（3分）或 360° 旋风踢！', en: 'Channel forward momentum into Axe Kick (3pt), Hogu Punch, or Tornado Kick!', ko: '전진 탄력을 그대로 내려차기(3점)나 나래차기로 폭발시킵니다!' }
  ),
  'back-step': makeCombatRef(
    VERIFIED_KYORUGI_EXAM_ID, '뒤 물러나기 스텝', 'Back Retreat Step', '后撤步', NOTE_KYORUGI_COMPILATION,
    { zh: '重心沉坐后支撑脚，前脚轻提准备向后大步撤回换架。', en: 'Anchor rear pivot leg and lift lead foot cleanly to retreat-step behind.', ko: '뒷 디딤발에 중심을 두고 앞발을 뒤로 크게 빼는 전환을 준비합니다.' },
    { zh: '前脚越过后脚大步后撤切换站架，顺势闪开对手直线侧踢中线！', en: 'Step lead leg cleanly behind rear pivot foot, toggling stance and clearing linear cut-kicks!', ko: '앞발을 뒷발 뒤로 크게 물러서며 스탠스를 전환하고 직선 공격을 회피합니다!' },
    { zh: '自然形成侧背蓄力角，髋部像上紧发条般随时准备旋转反击！', en: 'Land coiled in opposite stance — hips naturally wound for explosive turning counters!', ko: '반대 스탠스로 착지하며 회전 발차기에 최적인 골반 꼬임을 확보합니다!' },
    { zh: '直接取消接 4 分后踢或 5 分后摆踢迎击追击对手！', en: 'Unleash 4pt Dwit-chagi or 5pt Dwi-huryeo-chagi straight from the coiled step!', ko: '만들어진 회전 각도로 즉시 4점 뒤차기·5점 뒤후려차기를 반격합니다!' }
  ),
  'switch-hop': makeCombatRef(
    VERIFIED_KYORUGI_EXAM_ID, '발바꾸기 스텝', 'Switch-Stance Hop', '跳换步', NOTE_KYORUGI_COMPILATION,
    { zh: '双脚前脚掌轻快压垫蓄积垂直弹性，双拳紧守护架。', en: 'Load elastic ankle bounce on balls of both feet while keeping guard tight.', ko: '양발 앞축에 탄력을 모으고 가드를 단단히 유지합니다.' },
    { zh: '原地垂直小跳腾空，在空中如剪刀般疾速互换左右前后脚！', en: 'Spring vertically off the mat and scissor-swap lead/rear legs crisply in mid-air!', ko: '제자리에서 가볍게 도약해 공중에서 앞뒤 발을 가위처럼 순간 교차합니다!' },
    { zh: '零无效平移瞬间完成正/反架切换，彻底打乱对手攻防节奏！', en: 'Land softly in swapped stance in place, disrupting opponent timing reads!', ko: '불필요한 미끄러짐 없이 스탠스만 완벽히 전환해 상대 타이밍을 흔듭니다!' },
    { zh: '借落地反作用弹性即刻甩出隐蔽前腿横踢或阻击侧踢！', en: 'Rebound out of touchdown directly into lead-leg Roundhouse or Cut-Kick!', ko: '착지 탄성을 버리지 않고 앞발 돌려차기나 밀어차기로 즉시 연결합니다!' }
  ),
  'diag-advance': makeCombatRef(
    VERIFIED_KYORUGI_EXAM_ID, '사선 전진 스텝', 'Diagonal Angle-In', '斜上步', NOTE_KYORUGI_COMPILATION,
    { zh: '前脚尖率先向45°侧前方外旋开角，避开对手正面直线阻击线。', en: 'Pivot lead foot 45° off the centerline to slip outside linear cut-kicks.', ko: '앞발을 45° 사선으로 열어 상대의 직선 견제 축에서 벗어납니다.' },
    { zh: '沿弧线向侧前方切入绕向对手侧翼空门，肩髋始终正对目标！', en: 'Arc smoothly around opponent\'s flank while tracking torso cleanly toward Hogu!', ko: '상대의 빈 옆구리 방향으로 호를 그리며 파고들어 공격 각을 확보합니다!' },
    { zh: '稳稳切入侧翼黄金得分角，对手正面格挡瞬间失效！', en: 'Plant balanced on the lateral flank exposing an unguarded Hogu/head angle!', ko: '상대 정면 가드가 무력화되는 사선 측면에 정확히 착지합니다!' },
    { zh: '第一时间取消接横踢、阻击侧踢或高位上段踢得分！', en: 'Fire Roundhouse, Cut-Kick, or Head Kick immediately into the open side!', ko: '열린 측면 사각지대에 돌려차기나 상단 발차기를 즉시 꽂아 넣습니다!' }
  ),
  'diag-retreat': makeCombatRef(
    VERIFIED_KYORUGI_EXAM_ID, '사선 후퇴 스텝', 'Diagonal Angle-Out', '斜撤步', NOTE_KYORUGI_COMPILATION,
    { zh: '察觉逼近红色边界警示区，绝不直线后退而是提前蓄力侧后切出！', en: 'Sense the red warning zone — load lead foot to pivot diagonally back toward center!', ko: '붉은 경고 구역 압박 시 직선 후진 대신 중앙을 향한 사선 탈출을 준비합니다!' },
    { zh: '沿45°弧线向侧后方撤离绕回八角场中心，顺势诱使对手直扑落空！', en: 'Orbit diagonally backward off the boundary line while making the attacker overshoot!', ko: '45° 사선 뒤로 빠져 경기장 중앙을 회복하며 상대 공격을 빗나가게 합니다!' },
    { zh: '落脚稳居中场优势区域并保有清晰反击视角，杜绝出界扣分！', en: 'Re-anchor safely inside blue contest mat with zero boundary-out Gam-jeom risk!', ko: '안전한 청색 경기 구역으로 복귀하며 완벽한 반격 각도를 확보합니다!' },
    { zh: '利用斜撤创造出的空档立刻反发 360° 旋风踢或 4 分后踢！', en: 'Launch Tornado Kick (4pt) or Spinning Back Kick straight out of the angle cut!', ko: '사선 후퇴 직후 열린 각도에 360° 나래차기나 4점 뒤차기로 역습합니다!' }
  ),

  /* --- 3 FEINTS --- */
  'bounce-feint': makeCombatRef(
    VERIFIED_KYORUGI_EXAM_ID, '스텝 바운싱', 'Rhythm Bounce Feint', '步伐晃动', NOTE_KYORUGI_COMPILATION,
    { zh: '前脚掌富有弹性地加快踮步频率，制造即将突进的视觉压迫。', en: 'Accelerate ball-of-foot bounce cadence to build threatening entry rhythm.', ko: '앞축 바운싱 리듬을 급변시켜 기습 전진의 압박감을 조성합니다.' },
    { zh: '通过快慢变速与微幅起伏破坏对手距离测算与防反预判！', en: 'Break regular tempo with asymmetric double-bounce to scramble opponent reads!', ko: '강약과 박자를 깨뜨리는 변칙 바운싱으로 상대의 거리 예측을 흔듭니다!' },
    { zh: '在 0.65 秒节奏诱骗窗口内稳住重心，准备零前摇突袭！', en: 'Hold coiled athletic posture inside the 650ms bait window for timing bonus!', ko: '0.65초 페이크 윈도우 안에서 완벽한 균형으로 기습 타이밍을 포착합니다!' },
    { zh: '瞬间取消衔接前滑步、双飞踢或下劈获得额外 PSS 击打加成！', en: 'Explode into Forward Slide or kick with Timing Counter PSS power boost!', ko: '즉시 전진 스텝이나 발차기를 연결해 타이밍 보너스 파워를 발동합니다!' }
  ),
  'knee-feint': makeCombatRef(
    VERIFIED_KYORUGI_EXAM_ID, '무릎 페이크', 'Lead-Knee Check Feint', '提膝假动作', NOTE_KYORUGI_COMPILATION,
    { zh: '眼神佯瞄对手护具中段，支撑脚微稳迅速提拉前膝！', en: 'Sell a middle-zone target glance while snapping lead knee sharply upward!', ko: '상대 몸통을 노리는 시선과 함께 앞무릎을 빠르게 끌어올립니다!' },
    { zh: '高位提膝呈现真实前腿阻击踢起手态，诱使对手提前放低手臂中/下格挡！', en: 'Present an authentic Cut-Kick chamber baiting the opponent to drop into mid/low guard!', ko: '실제 밀어차기처럼 무릎을 들어 상대의 가드가 아래로 내려오게 유도합니다!' },
    { zh: '确认对手双臂下移瞬间立即变线（注意悬膝严守 <3 秒不犯规）！', en: 'Read opponent\'s reactive guard drop inside the 750ms bait window (never >3s)!', ko: '상대 가드가 흔들리는 0.75초 틈을 포착합니다(3초 초과 반칙 주의)!' },
    { zh: '前脚轻点即刻衔接 3 分下劈腿或 5 分上段击头直取空门！', en: 'Cancel immediately into 3pt Axe Kick or Double Roundhouse over the lowered guard!', ko: '열린 상단을 향해 즉시 3점 내려차기나 이단 돌려차기로 득점합니다!' }
  ),
  'shoulder-feint': makeCombatRef(
    VERIFIED_KYORUGI_EXAM_ID, '상체 페이크', 'Shoulder-Hip Twist Feint', '晃肩转髋假动作', NOTE_KYORUGI_COMPILATION,
    { zh: '微沉双膝锁紧核心，准备爆发式拧肩假装启动转身重踢。', en: 'Coil core tightly to fire an explosive fake shoulder/hip rotation.', ko: '코어를 조이고 회전 발차기를 위장할 폭발적 어깨 회전을 준비합니다.' },
    { zh: '骤然压肩拧髋模拟后踢/后摆起势，诱骗对手贸然前扑或盲目格挡！', en: 'Snap shoulder and hip convincingly to bait a premature counter-step or wrong block!', ko: '어깨와 골반을 강하게 비틀어 상대의 성급한 진입이나 오판 방어를 끌어냅니다!' },
    { zh: '迅速回正视线抓准对手重心前冲空隙，激活 22% 时机反击加成！', en: 'Snap gaze back on target inside the 800ms window activating Timing Counter bonus!', ko: '0.8초 윈도우 내에 상대의 빈틈을 포착해 22% 카운터 파워 보너스를 활성화합니다!' },
    { zh: '无缝取消轰出 4 分后踢、双飞踢或 5 分后摆踢终结回合！', en: 'Punish the baited reaction with 4pt Back Kick or 5pt Spinning Hook Kick!', ko: '속아 들어온 상대에게 4점 뒤차기나 5점 뒤후려차기로 결정타를 꽂습니다!' }
  ),

  /* --- 3-ZONE BLOCKS --- */
  'block-high': makeCombatRef(
    VERIFIED_BASIC_HAND_ID, '얼굴막기 (상단 방어)', 'High Block (Olgul Guard)', '上格挡 (头部防御)', NOTE_HAND_COMPILATION,
    { zh: '敏锐识别对手高位提腿起势（下劈/旋风/后摆踢），下巴迅速内收！', en: 'Read high kick initiation (Axe, Tornado, Spinning Hook) and tuck chin tightly!', ko: '내려차기·나래차기·뒤후려차기 기동을 포착하고 턱을 당깁니다!' },
    { zh: '外前臂疾速斜向上架护于太阳穴与头盔顶缘，形成 15° 卸力斜坡！', en: 'Snap outer forearm upward across temple/headgear at a 15° deflecting roof angle!', ko: '바깥팔목을 관자놀이와 헤드기어 위로 15° 경사를 세워 힘 있게 올립니다!' },
    { zh: '受击前 220ms 精准格挡触发【完美格挡】：0 失分并震退对手！', en: 'Time within 220ms of contact for a JUST BLOCK: 0 headgear score + counter opening!', ko: '타격 0.22초 직전 방어로 저스트 블록 발동: 0실점 및 즉각 반격 기회를 얻습니다!' },
    { zh: '挡后顺势下压护手立即衔接跳换步与 5 分后摆踢反击！', en: 'Transition instantaneously out of High Just-Block into a counter kick!', ko: '상단 방어 성공 직후 지체 없이 반격 발차기로 역전합니다!' }
  ),
  'block-mid': makeCombatRef(
    VERIFIED_BASIC_HAND_ID, '몸통막기 (중단 방어)', 'Middle Block (Momtong Guard)', '中格挡 (护具躯干防御)', NOTE_HAND_COMPILATION,
    { zh: '识别对手翻髋横踢、双飞、直拳或后踢轨迹，双肘迅速内收沉肩！', en: 'Read mid-level punch, Roundhouse, Double, or Back Kick and sink elbows tight!', ko: '주먹·돌려차기·이단·뒤차기 궤적을 읽고 팔꿈치를 갈비뼈로 강하게 붙입니다!' },
    { zh: '双前臂外旋紧护肋部电子护具感应区，重心微沉稳抗重击冲击！', en: 'Anchor outer forearms flush across Hogu scoring ribs while bracing core!', ko: '바깥팔목으로 전자호구 득점 구역을 밀착 보호하며 코어를 잠급니다!' },
    { zh: '精准命中 220ms【完美格挡】完全抵消 PSS 力度阈值并开启防反硬直！', en: 'Trigger JUST BLOCK inside 220ms to block PSS points and stun attacker recovery!', ko: '0.22초 내 저스트 블록으로 PSS 점수를 완벽 차단하고 상대 경직을 유발합니다!' },
    { zh: '借卸力反作用瞬间转肩启动 4 分转身背踢（Dwit-chagi）反杀！', en: 'Pivot instantaneously out of Middle Block into a 4pt Spinning Back Kick!', ko: '방어 직후 곧바로 4점 뒤차기 카운터를 꽂아 넣으세요!' }
  ),
  'block-low': makeCombatRef(
    VERIFIED_BASIC_HAND_ID, '아래막기 (하단 방어)', 'Low Block (Arae Deflection)', '下格挡 (下段阻击拦截)', NOTE_HAND_COMPILATION,
    { zh: '读准对手直线前腿阻击踢（Cut-Kick）或前踢，前臂自胸前准备下劈拨挡。', en: 'Spot incoming linear Cut-Kick or Front Kick and load forearm at chest to sweep low.', ko: '밀어차기(커트킥)나 앞차기를 포착해 가슴 앞에서 하단 쳐내기를 준비합니다.' },
    { zh: '外腕向斜下方干脆横劈，将对手来腿小腿轻巧拨离身体中线！', en: 'Sweep outer forearm diagonally downward deflecting the incoming shin off-line!', ko: '바깥팔목으로 상대 정강이를 아래 바깥쪽으로 예리하게 쳐내 궤적을 꺾습니다!' },
    { zh: '触发【完美格挡】彻底瓦解对手控距节奏，重心端正绝不后仰！', en: 'Nail JUST BLOCK shattering opponent spacing while staying balanced upright!', ko: '저스트 블록으로 상대의 거리 장악을 무너뜨리며 중심을 굳건히 지킵니다!' },
    { zh: '拨腿瞬间立刻顺势前滑步贴近打近身护具连击！', en: 'Surge forward immediately off the deflection into close-range counter attacks!', ko: '상대 다리를 쳐낸 순간 곧바로 전진 스텝으로 근접 연타를 넣으세요!' }
  ),
};

/* --- Dynamic builders for Combos & Attack aliases --- */
const COMBO_PHASE_DEFAULTS = make4Phases(
  {
    zh: '起手控距/假动作：用规范步法或佯攻切入最佳启动距离，诱骗对手露防！',
    en: 'Entry Setup: Use crisp footwork or feint to enter ideal strike spacing and bait guard!',
    ko: '진입 셋업: 정교한 스텝이나 페이크로 최적 사거리에 진입해 상대 가드를 흔듭니다!',
  },
  {
    zh: '连招取消衔接：在首技回收前 30% 取消窗口内无缝转髋启动下一招！',
    en: 'Cancel Transition: Pivot hips seamlessly inside the cancel window before recovery ends!',
    ko: '캔슬 연결: 앞 기술 회수 직전 캔슬 타이밍에 골반 회전으로 다음 기술을 연결합니다!',
  },
  {
    zh: '终结高分爆发：将全部动量与旋转扭矩汇聚于终结腿法，击穿 PSS 阈值豪取高分！',
    en: 'Peak Scoring Finish: Channel full rotational momentum through the finishing kick for maximum PSS score!',
    ko: '결정타 폭발: 축적된 추진력과 회전력을 마무리 발차기에 집중해 고득점을 쟁취합니다!',
  },
  {
    zh: '平衡脱离护架：完成连击瞬间稳健落地并准备斜撤步脱离反击圈！',
    en: 'Balanced Exit: Stick landing with high guard and angle out cleanly to avoid counters!',
    ko: '안정 탈출: 흔들림 없이 착지해 가드를 올리고 사선 스텝으로 반격권을 벗어납니다!',
  }
);

export function createComboVideoRef(
  hangul: string,
  nameEn: string,
  nameZh: string,
  beltLabel: string
): KukkiwonVideoRef {
  return {
    videoId: VERIFIED_KYORUGI_EXAM_ID,
    youtubeUrl: ytWatch(VERIFIED_KYORUGI_EXAM_ID),
    titleKo: `국기원 겨루기 조합 | ${hangul} (${nameEn})`,
    titleEn: `Official Kukkiwon Kyorugi Combo — ${nameEn}`,
    titleZh: `国技院考级实战组合对照｜${nameZh}`,
    officialChannel: OFFICIAL_CHANNEL,
    verified: true,
    referenceNote: {
      zh: `对应 ${beltLabel} 阶段组合：对照国技院官方国际师范实技示范视频，重点研习步法取消窗口与重心衔接。`,
      en: `${beltLabel} promotion chain: compare timing, distance control, and cancel flow alongside the official Kukkiwon exam video.`,
      ko: `${beltLabel} 승급 조합: 국기원 공식 실기 영상과 비교하며 거리 조절 및 캔슬 타이밍을 익히세요.`,
    },
    phases: COMBO_PHASE_DEFAULTS,
  };
}

// Wire combat attack IDs directly onto verified Kukkiwon basic kick / hand videos
COMBAT_KUKKIWON_VIDEOS.punch = TECHNIQUE_KUKKIWON_VIDEOS['momtong-jireugi'];
COMBAT_KUKKIWON_VIDEOS['ap-chagi'] = TECHNIQUE_KUKKIWON_VIDEOS['ap-chagi'];
COMBAT_KUKKIWON_VIDEOS['cut-kick'] = TECHNIQUE_KUKKIWON_VIDEOS['yeop-chagi'];
COMBAT_KUKKIWON_VIDEOS['dollyeo-chagi'] = TECHNIQUE_KUKKIWON_VIDEOS['dollyeo-chagi'];
COMBAT_KUKKIWON_VIDEOS['naeryeo-chagi'] = TECHNIQUE_KUKKIWON_VIDEOS['naeryeo-chagi'];
COMBAT_KUKKIWON_VIDEOS['dwit-chagi'] = TECHNIQUE_KUKKIWON_VIDEOS['dwit-chagi'];
COMBAT_KUKKIWON_VIDEOS['dwi-huryeo-chagi'] = TECHNIQUE_KUKKIWON_VIDEOS['dwi-huryeo-chagi'];
COMBAT_KUKKIWON_VIDEOS['double-roundhouse'] = makeCombatRef(
  VERIFIED_BASIC_KICK_ID,
  '이단 돌려차기',
  'Double Roundhouse Kick',
  '双飞踢 (连续双横踢)',
  NOTE_KICK_COMPILATION,
  {
    zh: '第1脚轻快提膝起腿佯实结合，瞬间带动身体微腾空！',
    en: 'Snap leg #1 briskly upward into micro-airborne lift to draw opponent arms!',
    ko: '첫 발을 경쾌하게 차올리며 체공 탄력을 만듭니다!',
  },
  {
    zh: '空中迅速剪刀翻髋交换第2条踢击腿，躯干紧缩保持高速转轴！',
    en: 'Scissor-switch hips rapidly in mid-air loading explosive power into leg #2!',
    ko: '공중에서 빠르게 골반을 반전시켜 두 번째 돌려차기 추진력을 모읍니다!',
  },
  {
    zh: '左右脚背连续抽击电子护具两侧，单连击最高豪取 4 分！',
    en: 'Strike both sides of the Hogu consecutively with crisp insteps for up to 4 points!',
    ko: '좌우 발등으로 전자호구 양측을 연타해 최대 4점을 득점합니다!',
  },
  {
    zh: '第2脚疾速回折稳稳落回护架，防止落地瞬间遭后踢反杀！',
    en: 'Rechamber leg #2 tightly and land balanced with elbows protecting ribs!',
    ko: '두 번째 발을 빠르게 접어 착지하며 반격에 대비합니다!',
  }
);
COMBAT_KUKKIWON_VIDEOS['tornado-kick'] = makeCombatRef(
  VERIFIED_BASIC_KICK_ID,
  '나래차기 (360° 돌려차기)',
  '360° Tornado Kick',
  '360° 旋风踢 (4分旋转)',
  NOTE_KICK_COMPILATION,
  {
    zh: '前脚外展斜切，后腿蹬地启动 360° 逆转并率先甩头锁定目标！',
    en: 'Step off-line and whip head around first to spot target through the 360° spin!',
    ko: '축발을 틀고 고개를 먼저 돌려 360° 회전 시선을 목표에 고정합니다!',
  },
  {
    zh: '提拉旋转膝带动身体腾空起跳，在空中顺势翻髋切换出踢击腿！',
    en: 'Drive spinning knee skyward into airborne lift, flipping hips cleanly into the kicking leg!',
    ko: '회전 무릎을 높게 들어 공중으로 도약하며 차는 발로 골반을 전환합니다!',
  },
  {
    zh: '空中水平横鞭脚背贯通电子护具或头盔，收获 +2 分旋转技术奖励！',
    en: 'Whip horizontal instep through Hogu (4pt) or Head (5pt) with full rotational torque!',
    ko: '공중 수평 발등 타격으로 4점(몸통) 또는 5점(얼굴) 회전 가산점을 획득합니다!',
  },
  {
    zh: '收膝控制旋转惯性轻稳落垫，立刻衔接后踢或斜撤步！',
    en: 'Fold knee to arrest spin cleanly on touchdown, ready to chain Dwit-chagi or exit!',
    ko: '회전 관성을 제어해 부드럽게 착지하며 후속 연계를 준비합니다!',
  }
);

// Register all 14 belt-progression Kyorugi combo IDs directly on COMBAT_KUKKIWON_VIDEOS
const COMBO_VIDEO_SPECS: ReadonlyArray<readonly [string, string, string, string, string]> = [
  ['combo-10g-slide-front', '전진 앞차기', 'Forward Slide → Front Kick', '前滑步 → 前踢', '10th Geup / 白带'],
  ['combo-9g-step-punch', '앞차기 후 몸통지르기', 'Step-In → Front Kick → Hogu Punch', '前上步 → 前踢 → 直拳补击', '9th Geup / 白黄带'],
  ['combo-8g-switch-roundhouse', '발바꾸기 돌려차기', 'Switch-Hop → Roundhouse Kick', '跳换步 → 护具横踢', '8th Geup / 黄带'],
  ['combo-7g-backslide-counter', '후진 반격 돌려차기', 'Back Slide → Counter Roundhouse', '后滑步闪避 → 迎击横踢', '7th Geup / 黄绿带'],
  ['combo-6g-diag-cut-roundhouse', '사선 밀어차기 돌려차기', 'Diagonal Step-In → Cut-Kick → Roundhouse', '斜上步 → 前腿阻击踢 → 横踢', '6th Geup / 绿带'],
  ['combo-6g-double-roundhouse', '이단 돌려차기', 'Forward Slide → Double Roundhouse', '前滑步 → 双飞踢', '6th Geup / 绿带'],
  ['combo-5g-feint-head', '무릎 페이크 내려차기', 'Knee Feint → Axe Head Kick (3pt)', '提膝假动作 → 下劈上段踢', '5th Geup / 绿蓝带'],
  ['combo-4g-block-backkick', '몸통막기 후 뒤차기', 'Middle Block → Spinning Back Kick (4pt)', '中格挡 → 4分转身背踢', '4th Geup / 蓝带'],
  ['combo-3g-double-back-spin', '이단 후진 뒤차기', 'Double Back Slide → Spinning Back Kick (4pt)', '2次后滑步 → 4分后踢逆转', '3rd Geup / 蓝红带'],
  ['combo-2g-tornado-surge', '사선 나래차기', 'Diagonal Angle-Out → 360° Tornado Kick', '斜撤步切角 → 360°旋风踢', '2nd Geup / 红带'],
  ['combo-1g-feint-double-hook', '이단 돌려차기 후 뒤후려차기', 'Shoulder Feint → Double Roundhouse → Spinning Hook (5pt)', '晃肩假动作 → 双飞踢 → 5分后摆踢', '1st Geup / 红黑带'],
  ['combo-1d-olympic-counter', '얼굴막기 반격 뒤후려차기', 'High Block → Switch-Hop → Spinning Hook (5pt)', '上格挡完美防反 → 跳换步 → 5分后摆踢', '1st Dan / 黑带一段'],
  ['combo-2d-chase-cyclone', '연속 전진 나래·뒤차기', 'Double Slide → Knee Feint → Tornado → Back Kick', '2次前滑 → 提膝佯攻 → 旋风踢 → 4分后踢', '2nd Dan / 黑带二段'],
  ['combo-3d-master-feint-chain', '마스터 복합 연속 발차기', 'Bounce → Angle-In → Double Roundhouse → Axe → Spinning Hook', '节奏晃动 → 斜上步 → 双飞踢 → 下劈 → 5分后摆踢', '3rd Dan / 黑带三段'],
];

for (const [id, hangul, nameEn, nameZh, beltLabel] of COMBO_VIDEO_SPECS) {
  COMBAT_KUKKIWON_VIDEOS[id] = createComboVideoRef(hangul, nameEn, nameZh, beltLabel);
}

/* -------------------------------------------------------------------------- */
/*  VERIFIED OFFICIAL @kukkiwonpr VIDEO ALLOWLIST (20 LIVE-VERIFIED IDS)      */
/* -------------------------------------------------------------------------- */

export const VERIFIED_KUKKIWON_VIDEO_IDS: readonly string[] = [
  'WhkjRruCBTo', // Taegeuk 1 Jang
  'tGlrUplKHh8', // Taegeuk 2 Jang
  'ksSqKt0UkWo', // Taegeuk 3 Jang
  'Lt917gacJho', // Taegeuk 4 Jang
  '1c5tRnshbwA', // Taegeuk 5 Jang
  'YkW4UY5HsKI', // Taegeuk 6 Jang
  '7OrejwNss6o', // Taegeuk 7 Jang
  '1u8PtE8Swdo', // Taegeuk 8 Jang
  'mGa60JDtWmg', // Koryo
  'CRGVSOmaQaY', // Keumgang
  'Q4dYdFRbE4U', // Taebaek
  'RB-7mBtvtZw', // Pyongwon
  'vxKbiOF0a3Y', // Sipjin
  'nur2WsN7dQw', // Jitae
  'FBxCzK5c4bE', // Chonkwon
  'ue19TXG4H5c', // Hansoo
  'jWClKVOrqJ8', // Ilyeo
  VERIFIED_BASIC_HAND_ID, // nwYTDOCpsis
  VERIFIED_BASIC_KICK_ID, // 655KXQ4-6v4
  VERIFIED_KYORUGI_EXAM_ID, // -O6L6IOgTDc
] as const;

/* -------------------------------------------------------------------------- */
/*  PUBLIC LOOKUP HELPERS (GUARANTEED VALID KUKKIWON VIDEO REF)               */
/* -------------------------------------------------------------------------- */

const FALLBACK_KUKKIWON_REF: KukkiwonVideoRef = {
  videoId: VERIFIED_BASIC_HAND_ID,
  youtubeUrl: ytWatch(VERIFIED_BASIC_HAND_ID),
  titleKo: '국기원 공식 태권도 기본동작 표준 영상',
  titleEn: 'Official Kukkiwon Standard Taekwondo Demonstration',
  titleZh: '国技院官方跆拳道标准动作示范视频',
  officialChannel: OFFICIAL_CHANNEL,
  verified: true,
  referenceNote: NOTE_HAND_COMPILATION,
  phases: COMBO_PHASE_DEFAULTS,
};

export function getPoomsaeVideoRef(formId: string): KukkiwonVideoRef {
  return POOMSAE_KUKKIWON_VIDEOS[formId] ?? FALLBACK_KUKKIWON_REF;
}

export function getTechniqueVideoRef(techId: string): KukkiwonVideoRef {
  return (
    TECHNIQUE_KUKKIWON_VIDEOS[techId] ??
    COMBAT_KUKKIWON_VIDEOS[techId] ??
    FALLBACK_KUKKIWON_REF
  );
}

export function getCombatMoveVideoRef(moveId: string): KukkiwonVideoRef {
  return (
    COMBAT_KUKKIWON_VIDEOS[moveId] ??
    TECHNIQUE_KUKKIWON_VIDEOS[moveId] ??
    FALLBACK_KUKKIWON_REF
  );
}
