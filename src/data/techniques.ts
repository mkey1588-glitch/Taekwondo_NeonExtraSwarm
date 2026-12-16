import type {
  PalgwaeTrigram,
  TaekwondoTenet,
  TechniqueCategoryMeta,
  TechniqueCodexEntry,
} from '../types/taekwondo';
import { getTechniqueVideoRef } from './kukkiwonVideos';

export const TECHNIQUE_CATEGORIES: TechniqueCategoryMeta[] = [
  {
    id: 'seogi',
    hangul: '서기',
    romanization: 'Seogi',
    english: 'Stances',
    chinese: '步型 / 站姿',
    description:
      'Rooted biomechanical foundations governing balance, center-of-gravity control, weight distribution, and kinetic power transfer.',
    descriptionZh:
      '跆拳道一切发力的力学根基，精准控制重心高度、前后配重比例与蹬地反作用力传导。',
    descriptionKo:
      '균형, 무게중심 제어, 체중 배분 및 지면 반력 전달을 결정하는 태권도의 생체역학적 토대입니다.',
  },
  {
    id: 'makgi',
    hangul: '막기',
    romanization: 'Makgi',
    english: 'Blocks',
    chinese: '格挡 / 防守',
    description:
      'Defensive forearm, knifehand, and palm-heel trajectories that deflect incoming attacks across low, middle, and high target zones.',
    descriptionZh:
      '运用外腕、刀手与掌根轨迹，严密护卫下段、中段与上段三大区域并创造防反窗口。',
    descriptionKo:
      '바깥팔목·손날·바탕손의 궤적으로 하단·중단·상단 공격을 막고 반격 기회를 여는 방어 기술입니다.',
  },
  {
    id: 'jireugi',
    hangul: '지르기',
    romanization: 'Jireugi',
    english: 'Punches & Thrusts',
    chinese: '直拳 / 贯手突刺',
    description:
      'Linear penetrating attacks powered by rotational hip torque, hikite reaction force, and precise wrist snap on impact.',
    descriptionZh:
      '借助转髋扭矩与拉手反作用力，在最后寸劲瞬间旋腕爆发穿透打击的直线攻击技法。',
    descriptionKo:
      '골반 회전력과 반대손 당김(반동력), 임팩트 순간 손목 회전으로 관통력을 극대화하는 직선 공격입니다.',
  },
  {
    id: 'chigi',
    hangul: '치기',
    romanization: 'Chigi',
    english: 'Strikes',
    chinese: '击打 / 肘膝技',
    description:
      'Angular, whipping, and close-quarter impacts utilizing knifehand, backfist, hammerfist, elbow, arc-hand, and knee.',
    descriptionZh:
      '涵盖刀手、拳背、铁锤、肘击、虎口与顶膝的多角度鞭打及近身强攻技术。',
    descriptionKo:
      '손날, 등주먹, 메주먹, 팔굽, 아귀손, 무릎을 활용한 각도 타격 및 근접 제압 기술입니다.',
  },
  {
    id: 'chagi',
    hangul: '차기',
    romanization: 'Chagi',
    english: 'Kicks',
    chinese: '腿法 / 脚技',
    description:
      'Signature Taekwondo lower-limb weapons spanning linear thrusts, rotational whips, crescent target kicks, and 4–5pt Olympic spinning strikes.',
    descriptionZh:
      '跆拳道最具威名的下肢攻击体系，涵盖直线推踹、高速横鞭、月牙拍靶及4–5分奥运旋转绝技。',
    descriptionKo:
      '직선 차기, 회전 채찍질, 표적차기, 그리고 올림픽 4~5점 회전 발차기를 망라하는 태권도의 핵심 무기입니다.',
  },
];

const RAW_TECHNIQUES: TechniqueCodexEntry[] = [
  /* ------------------------------------------------------------------------ */
  /*  SEOGI (STANCES) — 10 ENTRIES                                            */
  /* ------------------------------------------------------------------------ */
  {
    id: 'naranhi-seogi',
    category: 'seogi',
    hangul: '나란히서기',
    romanization: 'Naranhi-seogi',
    english: 'Parallel Ready Stance',
    chinese: '平行准备步',
    beltLevel: '10-geup',
    targetZone: 'neutral',
    biomechanics: [
      'Feet parallel and pointing straight forward, spaced exactly one foot-length apart (inside edges).',
      'Weight distributed evenly 50/50 across both soles; knees unlocked but straight.',
      'In Kibon-junbi, fists rest one fist-width in front of lower abdomen (Danjon) with elbows relaxed.',
    ],
    biomechanicsZh: [
      '双脚内缘平行正朝前方，间距精确为一脚长。',
      '体重50/50均匀落于双足掌，膝盖伸直而不僵死。',
      '基本准备势时双拳置于丹田前方一拳距离，双肩沉松。',
    ],
    biomechanicsKo: [
      '양발 안쪽 간격을 정확히 한 족장으로 두고 평행하게 정면을 향합니다.',
      '체중을 양발에 50:50으로 고르게 배분하고 무릎은 자연스럽게 폅니다.',
      '기본 준비 서기 시 두 주먹은 단전 앞 한 주먹 거리에 편안히 둡니다.',
    ],
    commonErrors: [
      'Toes flared outward into a V-shape instead of strictly parallel.',
      'Stance wider than one shoulder width.',
    ],
    commonErrorsZh: [
      '脚尖向外撇成外八字，未能保持严格平行。',
      '两脚间距过宽超过一肩宽。',
    ],
    commonErrorsKo: [
      '발끝이 팔자(V자)로 벌어지는 실수.',
      '보폭이 어깨너비보다 과도하게 넓어지는 실수.',
    ],
    featuredInPoomsae: ['taegeuk-1', 'taegeuk-6', 'keumgang', 'pyongwon'],
    description:
      'The universal Kukkiwon ready stance (Junbi) establishing centered breathing, symmetry, and calm readiness before every Poomsae.',
    descriptionZh:
      '国技院品势通用起势站姿（准备势），建立丹田沉气、中轴对称与宁静专注的演武状态。',
    descriptionKo:
      '모든 품새 시작 전 호흡과 대칭, 고요한 집중을 확립하는 국기원 표준 준비 서기입니다.',
  },
  {
    id: 'ap-seogi',
    category: 'seogi',
    hangul: '앞서기',
    romanization: 'Ap-seogi',
    english: 'Walking Stance',
    chinese: '前行步 (走步)',
    beltLevel: '10-geup',
    targetZone: 'neutral',
    biomechanics: [
      'Length of one natural walking pace (~3 foot lengths from rear heel to front toes).',
      'Width equals one fist-width laterally between inside foot edges; rear foot turned outward 30°.',
      'Weight split evenly 50/50 with both legs straight yet supple for rapid transitions.',
    ],
    biomechanicsZh: [
      '步长为自然迈步一足步（后脚跟至前脚尖约3脚长）。',
      '两脚内侧横向间距约一拳宽，后脚自然外展约30°。',
      '前后体重50/50均衡分配，双腿挺直灵动便于疾速转换方向。',
    ],
    biomechanicsKo: [
      '자연스러운 한 걸음(약 3족장) 길이로 앞뒤 발을 배치합니다.',
      '양발 안쪽 폭은 주먹 하나 간격이며 뒷발은 약 30° 바깥으로 둡니다.',
      '체중을 50:50으로 유지해 신속한 방향 전환과 발차기가 용이합니다.',
    ],
    commonErrors: [
      'Stretching too long into a shallow Ap-kubi.',
      'Standing on a single straight tightrope line (zero lateral width).',
    ],
    commonErrorsZh: [
      '步幅迈得过大，与前弓步（Ap-kubi）混淆不清。',
      '双脚踩在同一直线上失去横向稳定宽度。',
    ],
    commonErrorsKo: [
      '보폭이 지나치게 길어져 어설픈 앞굽이처럼 되는 오류.',
      '양발이 일직선(외줄) 위에 놓여 좌우 균형을 잃는 오류.',
    ],
    featuredInPoomsae: ['taegeuk-1', 'taegeuk-2', 'taegeuk-3', 'taegeuk-4', 'taegeuk-7'],
    description:
      'Agile upright walking stance prized for rapid directional changes, brisk strikes, and effortless kicks.',
    descriptionZh:
      '轻快挺拔的基础行进步型，兼顾重心灵活度与快速出拳起腿能力。',
    descriptionKo:
      '신속한 방향 전환과 경쾌한 타격·발차기 연결에 최적화된 기본 서기입니다.',
  },
  {
    id: 'ap-kubi',
    category: 'seogi',
    hangul: '앞굽이',
    romanization: 'Ap-kubi',
    english: 'Forward / Front Stance',
    chinese: '前弓步',
    beltLevel: '9-geup',
    targetZone: 'neutral',
    biomechanics: [
      'Length equals 4.5 foot lengths (1.5 natural paces); width equals 1 shoulder width between centers of feet.',
      'Front knee deeply bent vertically over front toes (plumb line hits big toe); rear leg locked completely straight.',
      'Rear foot angled outward precisely 30° with entire heel pressed firmly to floor; 60% front / 40% rear weight.',
    ],
    biomechanicsZh: [
      '标准步长4.5脚长（约1.5自然步），横向宽度约一肩宽。',
      '前膝深屈垂直对准脚尖，后腿膝关节完全蹬直锁紧！',
      '后脚外展严格保持约30°且脚跟紧贴地面不离地；重心前60%/后40%。',
    ],
    biomechanicsKo: [
      '길이 4.5족장(1보 반), 너비 한 어깨너비의 깊은 전진 서기입니다.',
      '앞무릎은 발끝 수직선까지 깊게 굽히고 뒷무릎은 완전히 곧게 폅니다.',
      '뒷발은 30° 바깥으로 두고 뒤꿈치를 지면에 밀착하며 앞 60%·뒤 40% 체중을 싣습니다.',
    ],
    commonErrors: [
      'Rear knee slightly bent or rear heel lifting during impact.',
      'Rear foot rotated outward past 45°–60°, opening hips prematurely.',
    ],
    commonErrorsZh: [
      '发力瞬间后膝微弯或后脚跟离地浮起（裁判常见扣分项）。',
      '后脚外撇超过45°–60°导致骨盆过早侧开泄力。',
    ],
    commonErrorsKo: [
      '뒷무릎이 굽거나 임팩트 순간 뒷꿈치가 들리는 감점 요인.',
      '뒷발이 45° 이상 과도하게 벌어져 골반이 열리는 실수.',
    ],
    featuredInPoomsae: ['taegeuk-1', 'taegeuk-2', 'taegeuk-3', 'taegeuk-4', 'taegeuk-5', 'taegeuk-6', 'taegeuk-7', 'taegeuk-8', 'koryo'],
    description:
      'The signature power stance of Kukkiwon Taekwondo, channeling forward ground-reaction force into devastating punches and blocks.',
    descriptionZh:
      '国技院跆拳道最具代表性的强攻步型，将地面向前反作用力源源不断贯入冲拳与重挡。',
    descriptionKo:
      '강력한 전진 지면 반력을 지르기와 막기에 실어 주는 국기원 대표 공격 서기입니다.',
  },
  {
    id: 'dwit-kubi',
    category: 'seogi',
    hangul: '뒷굽이',
    romanization: 'Dwit-kubi',
    english: 'Back Stance (L-Stance)',
    chinese: '三七步 (后弓步)',
    beltLevel: '6-geup',
    targetZone: 'neutral',
    biomechanics: [
      'Length of 3 foot lengths with both heels aligned along a single straight axis (L-formation).',
      'Front foot points straight ahead (0°); rear foot points strictly perpendicular (90°).',
      '70% of body weight anchored over the deeply bent rear leg; 30% on the slightly bent front leg; torso upright.',
    ],
    biomechanicsZh: [
      '步长3脚长，前后双脚跟对齐于同一直线构成标准「L型」。',
      '前脚正指前方（0°），后脚严格垂直侧开（90°）。',
      '70%重心沉稳压在深屈后腿，30%在微屈前腿，上身保持端正不前倾。',
    ],
    biomechanicsKo: [
      '길이 3족장, 양발 뒤꿈치를 일직선(L자형)으로 정렬합니다.',
      '앞발은 정면(0°), 뒷발은 정확히 직각(90°)을 이룹니다.',
      '체중의 70%를 깊게 굽힌 뒷다리에, 30%를 앞다리에 두고 상체를 곧게 세웁니다.',
    ],
    commonErrors: [
      'Shifting weight 50/50 instead of anchoring 70% over the rear hip.',
      'Allowing rear knee to collapse inward instead of tracking directly over rear toes.',
    ],
    commonErrorsZh: [
      '重心前移变成50/50，丧失后腿70%防守蓄力。',
      '后膝向内扣塌，未顺着后脚脚尖方向外撑。',
    ],
    commonErrorsKo: [
      '체중이 앞으로 쏠려 50:50이 되는 실수.',
      '뒷무릎이 발끝 방향을 따르지 않고 안으로 무너지는 오류.',
    ],
    featuredInPoomsae: ['taegeuk-3', 'taegeuk-4', 'taegeuk-5', 'taegeuk-6', 'taegeuk-7', 'taegeuk-8', 'koryo', 'keumgang', 'taebaek'],
    description:
      'A poised defensive counter-stance that protects the center mass while coiling the lead leg for instantaneous snapping kicks or forward lunges.',
    descriptionZh:
      '沉着稳健的防守反击步型，既能退守护住中线，又令前腿轻盈蓄势随时起踢或前扑。',
    descriptionKo:
      '중심을 뒤에 두어 방어 안정성을 높이고 앞발 공격·전환에 즉각 대비하는 서기입니다.',
  },
  {
    id: 'juchum-seogi',
    category: 'seogi',
    hangul: '주춤서기',
    romanization: 'Juchum-seogi',
    english: 'Horse-Riding Stance',
    chinese: '马步 (骑马步)',
    beltLevel: '8-geup',
    targetZone: 'neutral',
    biomechanics: [
      'Feet spaced 2 shoulder-widths apart (approx. 2.5–3 foot lengths) with outer edges strictly parallel pointing straight ahead.',
      'Hips dropped low with knees pressed outward directly over the middle toes; shins nearly vertical.',
      'Spine held completely upright with 50/50 weight distribution and glutes tucked under.',
    ],
    biomechanicsZh: [
      '双脚开立两肩宽（约2.5–3脚长），双脚外缘严格平行朝正前方。',
      '沉髋坐胯，双膝向外撑开垂对脚尖，小腿尽量垂直地面。',
      '脊柱端直不前俯、收臀立腰，左右重心50/50如磐石扎根。',
    ],
    biomechanicsKo: [
      '양발을 두 어깨너비로 벌리고 발 바깥선을 평행하게 정면으로 둡니다.',
      '골반을 낮추고 무릎을 바깥으로 밀어 정강이가 수직에 가깝게 유지합니다.',
      '척추를 곧게 세우고 체중을 50:50으로 균등 배분합니다.',
    ],
    commonErrors: [
      'Toes duck-footed outward instead of parallel.',
      'Torso leaning forward or knees buckling inward.',
    ],
    commonErrorsZh: [
      '脚尖向外撇呈八字状，未能保持双脚平行。',
      '上身前倾撅臀或双膝内扣。',
    ],
    commonErrorsKo: [
      '발끝이 바깥으로 벌어지는 실수.',
      '상체가 앞으로 숙여지거나 무릎이 안으로 모이는 오류.',
    ],
    featuredInPoomsae: ['taegeuk-7', 'koryo', 'keumgang', 'taebaek', 'pyongwon', 'sipjin'],
    description:
      'An immovable lateral foundation building lower-body endurance, rooting strength, and explosive sideways power.',
    descriptionZh:
      '锤炼下盘根力与横向爆发的核心基础步型，广泛应用于太极七章及高段黑带品势。',
    descriptionKo:
      '강인한 하체 근력과 좌우 폭발력을 기르는 부동의 기마 서기입니다.',
  },
  {
    id: 'beom-seogi',
    category: 'seogi',
    hangul: '범서기',
    romanization: 'Beom-seogi',
    english: 'Tiger Stance',
    chinese: '虎步',
    beltLevel: '2-geup',
    targetZone: 'neutral',
    biomechanics: [
      'Compact 1.5–2 foot lengths with ~90% weight loaded on the bent rear leg (rear foot angled ~30°).',
      'Front foot rests lightly on the ball of the foot (Ap-chuk) with the heel elevated high off the mat.',
      'Both knees bent and spring-loaded for instant lead-leg kicking or explosive forward pounce.',
    ],
    biomechanicsZh: [
      '紧凑1.5–2脚长步幅，约90%体重压在弯曲后腿上（后脚外展约30°）。',
      '前脚仅以前脚掌肉垫轻点地面，脚跟高抬离地。',
      '双膝富有弹性蓄势，随时可零预兆弹出前腿前踢或迅猛扑进。',
    ],
    biomechanicsKo: [
      '1.5~2족장의 짧은 보폭으로 뒷다리에 약 90% 체중을 싣습니다(뒷발 30°).',
      '앞발은 뒤꿈치를 높게 들고 앞축만 지면에 가볍게 닿게 합니다.',
      '호랑이가 도약 직전 웅크린 듯 즉각적인 앞발 차기에 대비합니다.',
    ],
    commonErrors: [
      'Setting the front heel down flat onto the floor.',
      'Over-rotating rear foot to 90° like Dwit-kubi.',
    ],
    commonErrorsZh: [
      '前脚脚跟落地踩平失去虎步弹性。',
      '后脚过度外展至90°做成三七步。',
    ],
    commonErrorsKo: [
      '앞발 뒤꿈치가 바닥에 닿는 감점 실수.',
      '뒷발을 뒷굽이처럼 90°로 과도하게 돌리는 오류.',
    ],
    featuredInPoomsae: ['taegeuk-7', 'taegeuk-8', 'taebaek', 'jitae', 'hansoo'],
    description:
      'Modeled on a coiled tiger ready to spring, balancing extreme agility with effortless front-leg kick initiation.',
    descriptionZh:
      '仿效猛虎蓄势欲扑之姿，太极七章首次亮相，兼备极高闪避机动性与前腿快踢启动能力。',
    descriptionKo:
      '호랑이의 민첩한 도약 자세를 본뜬 서기로 태극 7장부터 본격 등장합니다.',
  },
  {
    id: 'kkoa-seogi',
    category: 'seogi',
    hangul: '꼬아서기',
    romanization: 'Kkoa-seogi',
    english: 'Cross Stance (Ap / Dwi)',
    chinese: '交叉步 (前/后交叉)',
    beltLevel: '4-geup',
    targetZone: 'neutral',
    biomechanics: [
      'One foot crosses tightly in front (Ap-kkoa) or behind (Dwi-kkoa) the primary weight-bearing foot.',
      'Primary foot plants flat supporting ~80% weight; crossed foot rests briskly on ball of foot with heel raised.',
      'Knees nested close together and flexed to absorb landing shock cleanly.',
    ],
    biomechanicsZh: [
      '一脚紧密交叉于主力脚前方（前交叉）或后方（后交叉）。',
      '主力脚全掌踏稳承载约80%体重，交叉脚前脚掌点地抬跟。',
      '双膝紧贴微屈稳稳吸收跃步、转身或膝击落地冲力。',
    ],
    biomechanicsKo: [
      '한 발을 디딤발 앞(앞꼬아)이나 뒤(뒤꼬아)로 바짝 교차합니다.',
      '디딤발에 약 80% 체중을 싣고 교차 발은 뒤꿈치를 들어 앞축으로 지지합니다.',
      '무릎을 밀착해 굽혀 도약·회전 착지 충격을 안정적으로 흡수합니다.',
    ],
    commonErrors: [
      'Standing straight-legged or planting both heels flat.',
      'Spacing the feet too far apart laterally, sacrificing balance.',
    ],
    commonErrorsZh: [
      '直腿站立或双脚跟同时踩平导致动作僵硬。',
      '双脚交叉间距过大容易失衡晃动。',
    ],
    commonErrorsKo: [
      '무릎을 펴고 서거나 양발 뒤꿈치를 모두 붙이는 실수.',
      '양발 간격이 벌어져 중심이 흔들리는 실수.',
    ],
    featuredInPoomsae: ['taegeuk-5', 'taegeuk-7', 'koryo', 'keumgang'],
    description:
      'Dynamic transitional landing stance absorbing kinetic momentum after leaping kicks, spins, and knee strikes.',
    descriptionZh:
      '用于跃踢落地、膝击收势与高速旋转过渡的动感缓冲步型，以太极五章第20动气合最为经典。',
    descriptionKo:
      '도약 발차기, 회전, 무릎치기 착지 시 탄력을 흡수하는 역동적 전환 서기입니다.',
  },
  {
    id: 'hakdari-seogi',
    category: 'seogi',
    hangul: '학다리서기',
    romanization: 'Hakdari-seogi',
    english: 'Crane One-Leg Stance',
    chinese: '鹤立步 (单腿独立)',
    beltLevel: '2-dan',
    targetZone: 'neutral',
    biomechanics: [
      '100% weight rooted through a slightly flexed standing leg (knee unlocked for micro-stability).',
      'Elevated foot\'s sole/instep presses snugly against the inner knee hollow of the standing leg.',
      'Hips level and spine tall; gaze fixed calmly on target without ankle wobble.',
    ],
    biomechanicsZh: [
      '100%体重沉稳扎根于微屈支撑腿（微解锁膝盖以精细控衡）。',
      '抬起脚足底紧贴支撑腿膝关节内侧窝处。',
      '骨盆水平、脊柱拔伸，目光凝视目标纹丝不动。',
    ],
    biomechanicsKo: [
      '미세하게 굽힌 디딤발에 100% 체중을 안정적으로 뿌리내립니다.',
      '들어 올린 발바닥·발등을 디딤발 무릎 안쪽에 밀착 고정합니다.',
      '골반 수평과 곧은 척추를 유지하며 흔들림 없이 정면을 응시합니다.',
    ],
    commonErrors: [
      'Locking standing knee rigid, causing rapid balance oscillation.',
      'Dropping lifted foot down toward the shin/ankle instead of knee level.',
    ],
    commonErrorsZh: [
      '支撑膝绷死锁直引发脚踝抖动跳步（-0.3重大扣分）。',
      '抬起脚下垂至小腿或脚踝处，未贴紧膝窝高度。',
    ],
    commonErrorsKo: [
      '디딤 무릎을 완전히 잠가 발목이 떨리거나 중심을 잃는 실수.',
      '들어 올린 발이 정강이나 발목 아래로 처지는 오류.',
    ],
    featuredInPoomsae: ['keumgang', 'pyongwon', 'jitae', 'chonkwon', 'ilyeo'],
    description:
      'Signature Black Belt balance stance of Poomsae Keumgang, embodying stillness like a crane perched atop Diamond Mountain.',
    descriptionZh:
      '黑带二段金刚品势标志性单腿平衡步型，如仙鹤独立金刚峰顶，尽显大师级核心控制力。',
    descriptionKo:
      '2단 금강 품새를 대표하는 외발 균형 서기로 고단자의 정적 균형미를 상징합니다.',
  },
  {
    id: 'moa-seogi',
    category: 'seogi',
    hangul: '모아서기',
    romanization: 'Moa-seogi',
    english: 'Closed Stance',
    chinese: '并步 (闭足立)',
    beltLevel: '2-geup',
    targetZone: 'neutral',
    biomechanics: [
      'Inside edges of both feet pressed flush together from big toes through heels.',
      'Legs straight, core braced, pelvis neutral, and crown lifted tall.',
      'Frequently paired with slow meditative tension moves (Bojumeok-junbi, Koryo slow hammerfist).',
    ],
    biomechanicsZh: [
      '双脚从大脚趾至脚后跟内缘完全紧密并拢贴合。',
      '双腿挺直、核心收紧、百会微领向上。',
      '常与慢速聚气冥想动作（如太极七章抱拳准备、高丽8秒铁锤）配合演练。',
    ],
    biomechanicsKo: [
      '양발 엄지발가락부터 뒤꿈치까지 안쪽을 완전히 밀착합니다.',
      '다리를 곧게 펴고 코어를 세워 중심축을 수직으로 정렬합니다.',
      '보주먹 준비나 고려 8초 느린 동작 등 집중과 호흡의 순간에 주로 사용합니다.',
    ],
    commonErrors: ['Leaving an unintended gap between heels or balls of feet.'],
    commonErrorsZh: ['双脚脚跟或脚尖之间留有空隙未完全并拢。'],
    commonErrorsKo: ['양발 뒤꿈치나 앞축 사이에 틈이 벌어지는 실수.'],
    featuredInPoomsae: ['taegeuk-7', 'koryo', 'chonkwon', 'ilyeo'],
    description:
      'Centered vertical alignment stance uniting stillness, meditation, and controlled breathing transitions.',
    descriptionZh:
      '凝神聚气、回归中轴的静心步型，体现品势强弱缓急的动静转化。',
    descriptionKo:
      '호흡과 정신을 중앙으로 모으는 수직 정렬 서기입니다.',
  },
  {
    id: 'wen-oreun-seogi',
    category: 'seogi',
    hangul: '왼서기 / 오른서기',
    romanization: 'Wen-seogi / Oreun-seogi',
    english: 'Left / Right Compact Stance',
    chinese: '左站姿 / 右站姿',
    beltLevel: '4-geup',
    targetZone: 'neutral',
    biomechanics: [
      'Feet spaced one foot-length apart with lead foot facing 90° toward the target and rear foot facing straight ahead.',
      'Weight balanced evenly 50/50 with natural upright posture.',
    ],
    biomechanicsZh: [
      '两脚间距一脚长，前脚朝目标侧开90°，后脚朝正前方，结构紧凑。',
      '体重50/50均匀站立，配合铁锤垂直下砸发力。',
    ],
    biomechanicsKo: [
      '양발 간격 한 족장으로 앞발은 목표 방향 90°, 뒷발은 정면을 향합니다.',
      '체중을 50:50으로 두고 메주먹 내려치기와 조화롭게 연결합니다.',
    ],
    commonErrors: ['Staying overly wide like Ap-kubi after pulling back from a low block.'],
    commonErrorsZh: ['由前弓步撤回时步幅过大未能缩回至一脚长。'],
    commonErrorsKo: ['앞굽이에서 당겨 올 때 보폭을 충분히 좁히지 않는 실수.'],
    featuredInPoomsae: ['taegeuk-5'],
    description:
      'Compact 90°-angled natural stance introduced in Taegeuk 5 Jang to pair with downward hammerfist strikes.',
    descriptionZh:
      '太极五章专属紧凑自然步型，专门衔接铁锤下砸（Mejumeok-naeryeo-chigi）展现风之沉劲。',
    descriptionKo:
      '태극 5장에서 메주먹 내려치기와 함께 등장하는 90° 자연 서기입니다.',
  },

  /* ------------------------------------------------------------------------ */
  /*  MAKGI (BLOCKS) — 10 ENTRIES                                             */
  /* ------------------------------------------------------------------------ */
  {
    id: 'arae-makgi',
    category: 'makgi',
    hangul: '아래막기',
    romanization: 'Arae-makgi',
    english: 'Low Block',
    chinese: '下格挡',
    beltLevel: '10-geup',
    targetZone: 'low',
    biomechanics: [
      'Chamber blocking fist palm-in above opposite shoulder; guiding arm extends forward at abdomen height.',
      'Sweep outer forearm (Bakkat-palmok) sharply downward, snapping wrist 180° at final 15% of travel.',
      'Terminate one fist-width above the front knee/thigh with elbow slightly unlocked; reaction hand snaps to hip.',
    ],
    biomechanicsZh: [
      '蓄力拳拳心向内提至异侧肩上，引导手前伸至下腹高度。',
      '外前臂沿直线向下斜劈，末段15%骤然旋腕180°寸劲锁定。',
      '定格于前大腿上方约一拳距离，拉手同时紧收腰际产生反向扭矩。',
    ],
    biomechanicsKo: [
      '막는 주먹을 반대 어깨 위로 감아 올리고 보조 팔은 복부 앞으로 뻗습니다.',
      '바깥팔목으로 내려 막으며 마지막 순간 손목을 180° 회전해 스냅을 줍니다.',
      '앞 허벅지 위 주먹 하나 거리에 고정하고 반대손은 허리로 강하게 당깁니다.',
    ],
    commonErrors: [
      'Stopping fist directly on the leg or letting arm sweep too far outside the thigh.',
      'Failing to chamber high enough over the opposite shoulder.',
    ],
    commonErrorsZh: [
      '格挡拳直接砸贴在大腿上或偏离大腿外侧过远。',
      '起始蓄力手高度不足（未举过异侧肩部）。',
    ],
    commonErrorsKo: [
      '주먹이 허벅지에 닿거나 바깥으로 지나치게 벗어나는 실수.',
      '예비 동작에서 주먹을 반대 어깨까지 충분히 올리지 않는 오류.',
    ],
    featuredInPoomsae: ['taegeuk-1', 'taegeuk-2', 'taegeuk-3', 'taegeuk-5', 'taegeuk-6', 'koryo'],
    description:
      'Foundational lower-gate deflection sweeping kicks and groin attacks safely off the centerline.',
    descriptionZh:
      '最核心的下段防守技法，干净利落拨离下腹、裆部与前腿阻击踢攻击。',
    descriptionKo:
      '하단 발차기와 밀어차기를 중심선 밖으로 쳐내는 기본 하단 방어 기술입니다.',
  },
  {
    id: 'momtong-an-makgi',
    category: 'makgi',
    hangul: '몸통안막기',
    romanization: 'Momtong-an-makgi',
    english: 'Middle Inside Block',
    chinese: '中段内格挡',
    beltLevel: '9-geup',
    targetZone: 'middle',
    biomechanics: [
      'Chamber blocking fist outside ear/shoulder with palm facing outward; opposite hand reaches forward.',
      'Sweep outer forearm inward across torso, snapping palm inward at solar-plexus centerline.',
      'Fist finishes at exact shoulder height with 90°–110° elbow bend, one palm-width clear of torso.',
    ],
    biomechanicsZh: [
      '蓄力拳提至同侧耳旁拳心朝外，辅助手自然前伸定位。',
      '外腕由外向内横扫过胸前，抵达中线瞬间拧腕拳心朝向自身。',
      '拳头定格与肩齐平，肘角呈90°–110°且距躯干约一掌宽。',
    ],
    biomechanicsKo: [
      '막는 주먹을 귀 옆 바깥에서 준비하고 반대 팔을 앞으로 뻗습니다.',
      '바깥팔목으로 몸통 중심선까지 안으로 쳐내며 손목을 회전합니다.',
      '주먹 높이는 어깨선, 팔꿈치는 90°~110° 각도로 몸통과 한 뼘 간격을 둡니다.',
    ],
    commonErrors: [
      'Overshooting the centerline past the opposite shoulder.',
      'Dropping elbow down against ribs instead of floating cleanly.',
    ],
    commonErrorsZh: [
      '格挡过头越过中线跑到异侧肩外。',
      '肘部夹死贴紧肋部丧失发力弹性。',
    ],
    commonErrorsKo: [
      '주먹이 정중선을 지나 반대 어깨까지 넘어가는 실수.',
      '팔꿈치가 갈비뼈에 붙어 힘이 분산되는 실수.',
    ],
    featuredInPoomsae: ['taegeuk-1', 'taegeuk-2', 'taegeuk-3', 'taegeuk-4', 'taegeuk-5', 'taegeuk-7', 'koryo'],
    description:
      'Core trunk-level deflection sweeping linear punches inward across the centerline.',
    descriptionZh:
      '中段核心防守技术，强力将对手直拳或中段突进从外向内拨离中线。',
    descriptionKo:
      '정면 몸통 공격을 바깥에서 안쪽으로 강하게 쳐내는 핵심 중단 방어입니다.',
  },
  {
    id: 'momtong-bakkat-makgi',
    category: 'makgi',
    hangul: '몸통바깥막기',
    romanization: 'Momtong-bakkat-makgi',
    english: 'Middle Outward Block',
    chinese: '中段外格挡',
    beltLevel: '5-geup',
    targetZone: 'middle',
    biomechanics: [
      'Chamber blocking fist beneath opposite elbow/ribcage with palm facing inward.',
      'Drive outer forearm outward across the body, rotating wrist crisply so palm faces inward at outer shoulder line.',
      'Elbow remains flexed 90°–110° at one fist distance from torso.',
    ],
    biomechanicsZh: [
      '蓄力拳藏于异侧肋下拳心向内，随后由内向外划弧横扫。',
      '抵达同侧肩线外缘瞬间旋腕定格，肘部微屈90°–110°护紧躯干。',
    ],
    biomechanicsKo: [
      '막는 주먹을 반대 겨드랑이 아래에서 준비해 바깥쪽으로 힘 있게 쳐냅니다.',
      '어깨선 바깥쪽에서 손목을 감아 멈추며 팔꿈치는 90°~110°를 유지합니다.',
    ],
    commonErrors: ['Sweeping fist way outside shoulder line, leaving torso unguarded.'],
    commonErrorsZh: ['手臂挥出肩线太远导致中门大开。'],
    commonErrorsKo: ['주먹이 어깨 바깥선을 과도하게 벗어나 몸통이 열리는 실수.'],
    featuredInPoomsae: ['taegeuk-4', 'taegeuk-6'],
    description:
      'Lateral outer-forearm sweep clearing middle attacks outward to open counter-punching angles.',
    descriptionZh:
      '由内向外强力拨开来袭拳腿，瞬间暴露对手中路空门以备反击。',
    descriptionKo:
      '안에서 바깥으로 상대 공격을 밀어내며 반격 각도를 여는 중단 바깥막기입니다.',
  },
  {
    id: 'olgul-makgi',
    category: 'makgi',
    hangul: '얼굴막기',
    romanization: 'Olgul-makgi',
    english: 'High Rising Block',
    chinese: '上格挡 (架挡)',
    beltLevel: '8-geup',
    targetZone: 'high',
    biomechanics: [
      'Cross blocking forearm under opposite forearm at chest level before driving upward.',
      'Finish one fist-width above forehead centerline, forearm angled upward ~15° so strikes glance off cleanly.',
      'Outer forearm faces forward with knuckles rotated downward/outward.',
    ],
    biomechanicsZh: [
      '双臂于胸前交叉蓄力后，格挡臂迅猛向上架起。',
      '定格于额头正上方一拳距离，小臂呈约15°斜坡令下劈之力滑开。',
      '外腕朝前、拳背微转朝下外侧，拉手紧收腰际。',
    ],
    biomechanicsKo: [
      '가슴 앞에서 양팔을 교차한 뒤 막는 팔목을 위로 힘차게 올립니다.',
      '이마 위 주먹 하나 간격에 약 15° 경사를 두어 위에서 내려치는 공격을 흘립니다.',
      '바깥팔목이 정면을 향하며 반대 주먹은 허리로 강하게 당깁니다.',
    ],
    commonErrors: [
      'Holding forearm flat horizontally or resting it directly against the forehead.',
      'Allowing blocking hand to drift behind the hairline.',
    ],
    commonErrorsZh: [
      '小臂完全水平或紧贴额头，无法卸去下劈冲击力。',
      '架挡手臂过于靠后越过发际线。',
    ],
    commonErrorsKo: [
      '팔목이 수평이거나 이마에 밀착되는 실수.',
      '막는 팔이 머리 뒤쪽으로 넘어가는 실수.',
    ],
    featuredInPoomsae: ['taegeuk-1', 'taegeuk-2', 'taegeuk-5'],
    description:
      'Overhead rising roof deflection protecting the cranium against downward strikes and axe kicks.',
    descriptionZh:
      '头顶屋脊式斜坡上格挡，严密护卫头盔与面门免遭下劈腿与高段重击。',
    descriptionKo:
      '내려차기나 상단 공격으로부터 머리를 완벽히 보호하는 기본 상단 방어입니다.',
  },
  {
    id: 'sonnal-momtong-makgi',
    category: 'makgi',
    hangul: '손날 몸통막기',
    romanization: 'Sonnal-momtong-makgi',
    english: 'Double Knifehand Middle Block',
    chinese: '双刀手中格挡',
    beltLevel: '5-geup',
    targetZone: 'middle',
    biomechanics: [
      'Both hands taut in knifehand (fingers pressed tightly together, thumbs folded cleanly across palms).',
      'Lead knifehand blocks outward to shoulder height (110° elbow); rear knifehand hovers horizontally 5cm off solar plexus.',
      'Paired almost universally with 70/30 Dwit-kubi (Back Stance).',
    ],
    biomechanicsZh: [
      '双手五指并拢紧绷呈刚劲刀手，拇指内扣紧贴掌缘。',
      '前刀手外挡与肩齐高（肘角110°），后刀手平护于心窝前约5厘米处。',
      '几乎固定与后70/前30的三七步（Dwit-kubi）配合演练。',
    ],
    biomechanicsKo: [
      '양손 네 손가락을 밀착하고 엄지를 접어 단단한 손날을 만듭니다.',
      '앞 손날은 어깨 높이로 막고 뒤 손날은 명치 앞 5cm에서 몸통을 방어합니다.',
      '주로 70:30 뒷굽이와 결합해 품새의 정수를 보여 줍니다.',
    ],
    commonErrors: [
      'Splayed fingers or protruding thumbs.',
      'Pressing rear supporting palm flat against the dobok chest.',
    ],
    commonErrorsZh: [
      '手指松散张开或拇指外翘。',
      '后护手紧贴道服胸口而未留出防护空隙。',
    ],
    commonErrorsKo: [
      '손가락이 벌어지거나 엄지가 튀어나오는 실수.',
      '보조 손날이 도복 가슴에 완전히 달라붙는 실수.',
    ],
    featuredInPoomsae: ['taegeuk-4', 'taegeuk-6', 'taegeuk-8', 'koryo', 'taebaek', 'sipjin', 'ilyeo'],
    description:
      'Hallmark open-hand double guard combining outer deflection with immediate centerline chest protection.',
    descriptionZh:
      '中高段品势最具辨识度的双刀手复合架势，兼顾外侧格挡与胸前二次护卫。',
    descriptionKo:
      '바깥 방어와 명치 보호를 동시에 수행하는 태권도 대표 개방형 이중 방어입니다.',
  },
  {
    id: 'hansonnal-olgul-biteureo-makgi',
    category: 'makgi',
    hangul: '한손날 얼굴비틀어막기',
    romanization: 'Hansonnal-olgul-biteureo-makgi',
    english: 'Single Knifehand High Twisting Block',
    chinese: '单刀手上段拧身格挡',
    beltLevel: '3-geup',
    targetZone: 'high',
    biomechanics: [
      'Executed with opposite hand to front leg in Ap-kubi, inducing a crisp 30° reverse torso twist.',
      'Knifehand slices upward and outward to temple height while opposite fist pulls cleanly to hip.',
    ],
    biomechanicsZh: [
      '在前弓步中以前腿异侧手向斜上方拧身格挡，带动上身约30°弹性扭转。',
      '刀手止于太阳穴高度，异侧握拳紧拉回腰际蓄积下一动横踢爆发力。',
    ],
    biomechanicsKo: [
      '앞굽이에서 앞발 반대쪽 손날로 얼굴 바깥을 비틀어 막아 상체에 30° 탄력을 만듭니다.',
      '반대 주먹은 허리로 당기며 곧바로 돌려차기로 폭발할 준비를 갖춥니다.',
    ],
    commonErrors: ['Failing to twist upper torso into the opposite-hand block.'],
    commonErrorsZh: ['未产生明显的肩髋反向拧转，动作显得平面呆板。'],
    commonErrorsKo: ['상체 비틀림 없이 팔만 올려 막는 실수.'],
    featuredInPoomsae: ['taegeuk-6'],
    description:
      'Signature twisting deflection of Taegeuk 6 Jang that coils the hips to unleash an immediate Dollyeo-chagi.',
    descriptionZh:
      '太极六章招牌拧身格挡，既能高架护头又能自然卷紧髋部为下一动横踢蓄力。',
    descriptionKo:
      '태극 6장의 상징 기술로 상체 비틀림을 통해 직후 돌려차기의 추진력을 끌어냅니다.',
  },
  {
    id: 'batangson-momtong-makgi',
    category: 'makgi',
    hangul: '바탕손 몸통막기',
    romanization: 'Batangson-momtong-makgi',
    english: 'Palm-Heel Middle Block',
    chinese: '掌根中格挡',
    beltLevel: '3-geup',
    targetZone: 'middle',
    biomechanics: [
      'Fingers slightly curled back with wrist cocked to present the firm meaty base of the palm (Batangson).',
      'Press diagonally inward-downward across solar plexus stopping at centerline.',
    ],
    biomechanicsZh: [
      '五指微屈向后立腕，充分突出厚实坚硬的掌根肉垫（바탕손）。',
      '由外向内斜下推压过心窝并精准止于中线，便于瞬间衔接逆冲拳。',
    ],
    biomechanicsKo: [
      '손목을 꺾어 단단한 손바닥 아래(바탕손)를 세우고 손가락을 살짝 굽힙니다.',
      '명치 정중선으로 비스듬히 눌러 막아 상대 공격을 무력화합니다.',
    ],
    commonErrors: ['Floppy flat hand slapping sideways instead of firm palm-heel push.'],
    commonErrorsZh: ['手掌松软拍打，未能立腕露出刚劲掌根。'],
    commonErrorsKo: ['손목이 꺾이지 않은 채 손바닥 전체로 가볍게 쳐내는 실수.'],
    featuredInPoomsae: ['taegeuk-6', 'taegeuk-7', 'taegeuk-8', 'koryo'],
    description:
      'Supple yet rigid palm-heel check that stifles punches and immediately traps for reverse counter-strikes.',
    descriptionZh:
      '以柔克刚的掌根推压格挡，化解直拳的同时顺势控手接发逆拳反击。',
    descriptionKo:
      '부드럽지만 단단한 바탕손으로 펀치를 제압하고 즉각 반격으로 이어가는 기술입니다.',
  },
  {
    id: 'gawi-makgi',
    category: 'makgi',
    hangul: '가위막기',
    romanization: 'Gawi-makgi',
    english: 'Scissor Block',
    chinese: '剪刀格挡',
    beltLevel: '2-geup',
    targetZone: 'middle',
    biomechanics: [
      'Simultaneous execution of Arae-makgi (Low Block) with one arm and Momtong-bakkat-makgi (Middle Outward Block) with the other.',
      'Arms cross cleanly at chest before snapping simultaneously into opposing vertical gates.',
    ],
    biomechanicsZh: [
      '双臂于胸前利落交叉，一瞬间同步锁定「下格挡」与「中段外格挡」。',
      '上下两路发力必须完全同步到达终点，宛如铁剪错开闭合。',
    ],
    biomechanicsKo: [
      '한 팔은 아래막기, 다른 팔은 몸통바깥막기를 완벽히 동시에 완성합니다.',
      '가슴 앞에서 교차한 뒤 가위날처럼 강하게 상·하단으로 펼쳐 잠급니다.',
    ],
    commonErrors: ['Staggering arrival timing so low block finishes before middle block.'],
    commonErrorsZh: ['两只手到达终点一前一后不同步，丧失剪刀合力。'],
    commonErrorsKo: ['양팔의 완성 타이밍이 어긋나 따로 노는 실수.'],
    featuredInPoomsae: ['taegeuk-7', 'taebaek'],
    description:
      'Dual-gate synchronized defense neutralizing simultaneous high/middle and low attacks like shears.',
    descriptionZh:
      '太极七章与太白品势核心双路复合格挡，一动同时封锁上下两路夹击。',
    descriptionKo:
      '중단과 하단의 동시 공격을 가위처럼 한 번에 차단하는 고난도 복합 막기입니다.',
  },
  {
    id: 'arae-hechyeo-makgi',
    category: 'makgi',
    hangul: '아래 헤쳐막기',
    romanization: 'Arae-hechyeo-makgi',
    english: 'Low Wedging / Spreading Block',
    chinese: '下分开格挡 (破抓技)',
    beltLevel: '3-geup',
    targetZone: 'low',
    biomechanics: [
      'Cross wrists cleanly in front of sternum, then press both outer forearms steadily downward and outward.',
      'Finish symmetrically one fist outside each thigh with tension maintained throughout a 5-second exhale.',
    ],
    biomechanicsZh: [
      '双腕于胸骨前交叉后，双外腕沉稳有力地向左右斜下方缓缓推开。',
      '对称定格于双侧大腿外一拳距离，全程配合约5秒深长呼气展现力量控制。',
    ],
    biomechanicsKo: [
      '명치 앞에서 손목을 교차한 뒤 양 바깥팔목을 좌우 아래로 힘 있게 펼쳐 내립니다.',
      '약 5초간 깊은 호흡과 긴장을 유지하며 양 허벅지 바깥 한 주먹 거리에 대칭 고정합니다.',
    ],
    commonErrors: ['Rushing the slow breathing cadence or raising shoulders.'],
    commonErrorsZh: ['动作过快仓促收尾或双肩耸起紧张。'],
    commonErrorsKo: ['5초 느린 템포를 서두르거나 어깨가 올라가는 감점 실수.'],
    featuredInPoomsae: ['taegeuk-6', 'keumgang', 'hansoo'],
    description:
      'Two-arm wedging release breaking wrist grabs or dual-arm clinches with meditative slow-tension control.',
    descriptionZh:
      '用于挣脱双手抓握与近身抱摔的双臂分压技，亦是品势慢动作表现力评分关键。',
    descriptionKo:
      '양손 잡기나 클린치를 풀어내는 동시에 품새 완급 표현력을 보여 주는 기술입니다.',
  },
  {
    id: 'keumgang-makgi',
    category: 'makgi',
    hangul: '금강막기',
    romanization: 'Keumgang-makgi',
    english: 'Diamond Block (High + Low)',
    chinese: '金刚格挡 (上+下复合)',
    beltLevel: '2-dan',
    targetZone: 'high',
    biomechanics: [
      'Simultaneous Olgul-makgi overhead and Arae-makgi across lower thigh while standing poised in Hakdari-seogi or Ap-kubi.',
      'Embodies unbreakable diamond symmetry protecting crown and lower gate simultaneously.',
    ],
    biomechanicsZh: [
      '常在鹤立步或前弓步中同步锁紧头顶上格挡与下段格挡。',
      '如金刚力士镇守山门，同时庇护头顶与下盘要害。',
    ],
    biomechanicsKo: [
      '학다리서기나 앞굽이에서 얼굴막기와 아래막기를 완벽한 대칭으로 동시에 수행합니다.',
      '금강석처럼 흔들리지 않는 상·하단 동시 방어 자세입니다.',
    ],
    commonErrors: ['Letting upper block drift too low while concentrating on one-leg balance.'],
    commonErrorsZh: ['专注单腿平衡时忽视了上格挡高度导致前臂下坠。'],
    commonErrorsKo: ['외발 균형에 신경 쓰느라 위쪽 얼굴막기 높이가 내려오는 실수.'],
    featuredInPoomsae: ['keumgang', 'pyongwon', 'jitae', 'chonkwon', 'hansoo', 'ilyeo'],
    description:
      'Iconic Black Belt dual-level fortress block named after Diamond Mountain (Mt. Keumgang).',
    descriptionZh:
      '以金刚山命名的黑带标志性复合堡垒格挡，贯通金刚至一如全部高段品势。',
    descriptionKo:
      '금강산의 위용을 본뜬 유단자 대표 상·하단 복합 방어 기술입니다.',
  },

  /* ------------------------------------------------------------------------ */
  /*  JIREUGI (PUNCHES & THRUSTS) — 6 ENTRIES                                 */
  /* ------------------------------------------------------------------------ */
  {
    id: 'momtong-jireugi',
    category: 'jireugi',
    hangul: '몸통지르기',
    romanization: 'Momtong-jireugi',
    english: 'Middle Straight Punch',
    chinese: '中段直冲拳 (1分)',
    beltLevel: '10-geup',
    targetZone: 'middle',
    kyorugiPoints: 1,
    biomechanics: [
      'Drive fist straight along solar-plexus centerline from hip chamber; rotate forearm 180° in final 15% of extension.',
      'Impact squarely with first two knuckles (Jeong-gwon) keeping wrist completely straight.',
      'Opposite reaction fist (Hikite) pulls explosively back above pelvic crest to double rotational torque.',
    ],
    biomechanicsZh: [
      '拳自腰际沿中线直线贯出，末段15%骤然内旋180°释放螺旋穿透劲。',
      '以食指与中指正拳拳峰（정권）正面击中目标，手腕笔直不弯折。',
      '异侧拉手爆发式抽回髋骨上方，形成双向对拉扭矩倍增拳力！',
    ],
    biomechanicsKo: [
      '허리에서 정중선 명치를 향해 직선으로 뻗으며 마지막 15%에서 180° 회전합니다.',
      '손목을 곧게 펴고 검지·중지 주먹등(정권)으로 정확히 타격합니다.',
      '반대 주먹을 허리로 강하게 당겨 반동력을 극대화합니다.',
    ],
    commonErrors: [
      'Flaring elbow outward before extending or bending wrist upward.',
      'Punching toward own shoulder instead of center solar plexus.',
    ],
    commonErrorsZh: [
      '出拳前手肘外张或击打瞬间手腕上翘受伤。',
      '拳路偏斜指向自己同侧肩部而非身体正中线心窝。',
    ],
    commonErrorsKo: [
      '팔꿈치가 미리 벌어지거나 손목이 꺾이는 실수.',
      '명치 정중선이 아닌 자기 어깨 방향으로 비켜 지르는 오류.',
    ],
    featuredInPoomsae: ['taegeuk-1', 'taegeuk-2', 'taegeuk-3', 'taegeuk-4', 'taegeuk-6', 'taegeuk-8', 'koryo', 'taebaek'],
    description:
      'The fundamental linear punch of Kukkiwon Taekwondo — and a valid 1-point Hogu scoring strike in Olympic Kyorugi.',
    descriptionZh:
      '国技院最核心的直线正拳技术，亦是奥运竞技实战击中电子护具得 1 分的有效拳法！',
    descriptionKo:
      '국기원 태권도의 근간이 되는 직선 펀치이자 올림픽 겨루기 1점 몸통 득점 기술입니다.',
  },
  {
    id: 'olgul-jireugi',
    category: 'jireugi',
    hangul: '얼굴지르기',
    romanization: 'Olgul-jireugi',
    english: 'High Straight Punch',
    chinese: '上段直冲拳',
    beltLevel: '7-geup',
    targetZone: 'high',
    biomechanics: [
      'Angle linear thrust cleanly upward from ribcage straight to philtrum (between nose and upper lip) height.',
      'Keep punching shoulder dropped and relaxed despite elevated target trajectory.',
    ],
    biomechanicsZh: [
      '拳自肋际沿斜上直线直指自身人中高度（鼻下唇上中线）。',
      '虽为高位打击仍须保持沉肩松颈，切忌耸肩僵硬。',
    ],
    biomechanicsKo: [
      '허리에서 대각선 위로 곧게 뻗어 자신의 인중 정중선을 정확히 겨냥합니다.',
      '높은 목표를 향하더라도 어깨가 들리지 않게 낮게 유지합니다.',
    ],
    commonErrors: ['Punching wildly above top of head or shrugging shoulders.'],
    commonErrorsZh: ['冲拳过高超出头顶或耸肩僵直。'],
    commonErrorsKo: ['머리 위 허공으로 너무 높게 지르거나 어깨에 힘이 들어가는 실수.'],
    featuredInPoomsae: ['taegeuk-2', 'jitae'],
    description:
      'Precise face-level punch targeting the philtrum centerline in Poomsae (note: face punches are prohibited Gam-jeom in WT Kyorugi!).',
    descriptionZh:
      '太极二章起引入的高位精确冲拳（注意：WT 竞技规则严禁拳击面部，犯规即判扣分！）。',
    descriptionKo:
      '품새에서 인중을 겨냥하는 상단 지르기입니다(단, WT 겨루기에서는 손으로 얼굴 공격 시 감점!).',
  },
  {
    id: 'dubeon-momtong-jireugi',
    category: 'jireugi',
    hangul: '두번 몸통지르기',
    romanization: 'Dubeon-momtong-jireugi',
    english: 'Double Middle Punch',
    chinese: '连续双冲拳',
    beltLevel: '6-geup',
    targetZone: 'middle',
    biomechanics: [
      'Rapid two-beat combination (Baro + Bandae) launched within a single grounded stance.',
      'First punch locks with full hip twist, instantaneously cycling into opposite hip torque for second strike.',
    ],
    biomechanicsZh: [
      '在同一稳固步型中以紧凑「嗒-嗒」双拍疾速连发左右双冲拳。',
      '第一拳必须充分送出转髋锁定，随即弹性切转反侧髋力轰出第二拳。',
    ],
    biomechanicsKo: [
      '한 서기 안에서 바로·반대 지르기를 경쾌한 2박자로 연속 타격합니다.',
      '첫 주먹을 끝까지 뻗은 뒤 골반 반동으로 두 번째 주먹을 즉각 연결합니다.',
    ],
    commonErrors: ['Shortening the first punch to rush the second.'],
    commonErrorsZh: ['为赶第二拳而把第一拳缩短成虚拳。'],
    commonErrorsKo: ['두 번째 주먹을 서두르다 첫 주먹이 절반만 나가는 실수.'],
    featuredInPoomsae: ['taegeuk-3', 'taegeuk-4', 'taegeuk-8', 'taebaek', 'sipjin', 'hansoo'],
    description:
      'Staccato twin-punch volley testing rhythmic hip-snap elasticity without lifting center of gravity.',
    descriptionZh:
      '考验重心不起伏前提下连续高频转髋发力的双拳连击，太极三、四、八章核心亮点。',
    descriptionKo:
      '무게중심 흔들림 없이 빠른 골반 탄성으로 연타하는 2연속 몸통지르기입니다.',
  },
  {
    id: 'yeop-jireugi',
    category: 'jireugi',
    hangul: '옆지르기',
    romanization: 'Yeop-jireugi',
    english: 'Side Punch',
    chinese: '侧冲拳',
    beltLevel: '2-geup',
    targetZone: 'middle',
    biomechanics: [
      'Executed from deep Juchum-seogi (Horse Stance) shooting fist laterally along shoulder plane.',
      'Spine stays strictly vertical; head turns 90° sharply toward punching target.',
    ],
    biomechanicsZh: [
      '常在深沉马步（Juchum-seogi）中沿肩平面向侧方90°贯通击出。',
      '脊柱严守垂直不向侧歪斜，头颈干脆利落转向出拳目标。',
    ],
    biomechanicsKo: [
      '낮은 주춤서기에서 어깨선을 따라 측면 90° 방향으로 직선 타격합니다.',
      '척추를 수직으로 유지하며 고개만 목표 쪽으로 날카롭게 돌립니다.',
    ],
    commonErrors: ['Leaning upper torso sideways over the knee toward the target.'],
    commonErrorsZh: ['出侧拳时上身随拳向目标侧倾倒。'],
    commonErrorsKo: ['주먹을 뻗는 쪽으로 상체가 기울어지는 실수.'],
    featuredInPoomsae: ['taegeuk-5', 'taegeuk-7', 'koryo', 'taebaek', 'pyongwon'],
    description:
      'Commanding lateral punch anchoring Juchum-seogi finales including the Kihap of Taegeuk 7 Jang.',
    descriptionZh:
      '霸气十足的侧向直线重拳，完美定格太极七章第25动马步气合收尾。',
    descriptionKo:
      '태극 7장 25동작 기합 마무리를 장식하는 묵직한 주춤서기 측면 지르기입니다.',
  },
  {
    id: 'danggyeo-teok-jireugi',
    category: 'jireugi',
    hangul: '당겨 턱지르기',
    romanization: 'Danggyeo-teok-jireugi',
    english: 'Pulling Jaw Uppercut Punch',
    chinese: '拉抓上勾击颌拳',
    beltLevel: '1-geup',
    targetZone: 'high',
    biomechanics: [
      'Lead hand grasps and pulls opponent\'s lapel/shoulder steadily back to chest while rear fist drives upward in a tight palm-up uppercut.',
      'In Taegeuk 8 Jang, performed over 5 seconds of controlled dynamic tension.',
    ],
    biomechanicsZh: [
      '前手模拟抓握对手衣领向胸前猛拉，同时后拳拳心朝上紧贴中线向上顶击下颌。',
      '在太极八章中以约5秒深沉慢速张力演绎，展现刚劲对拉合力。',
    ],
    biomechanicsKo: [
      '앞손으로 상대 옷깃을 가슴으로 당기며 동시에 뒷주먹을 손바닥 위로 턱을 향해 올려 지릅니다.',
      '태극 8장에서는 약 5초간 절제된 느린 긴장감으로 수행합니다.',
    ],
    commonErrors: ['Swinging a wide looping hook instead of a tight vertical-axis uppercut.'],
    commonErrorsZh: ['挥成宽幅外摆勾拳，失去贴中线垂直上冲劲道。'],
    commonErrorsKo: ['정중선을 벗어나 크게 휘두르는 훅 펀치가 되는 오류.'],
    featuredInPoomsae: ['taegeuk-8', 'taebaek', 'pyongwon'],
    description:
      'Close-quarter pull-and-uppercut generating crushing opposing-force impact against an opponent\'s chin.',
    descriptionZh:
      '近身抓拉与上勾顶颌合力共振的重击技，是太极八章最具张力的慢速动作。',
    descriptionKo:
      '당기는 힘과 올려 지르는 힘이 충돌해 폭발적 타격을 내는 근접 기술입니다.',
  },
  {
    id: 'pyeonsonkkeut-sewo-jireugi',
    category: 'jireugi',
    hangul: '편손끝 세워찌르기',
    romanization: 'Pyeonsonkkeut-sewo-jireugi',
    english: 'Vertical Spearhand Thrust',
    chinese: '竖贯手突刺',
    beltLevel: '5-geup',
    targetZone: 'middle',
    biomechanics: [
      'Slightly bend middle finger so index, middle, and ring tips align as a unified spear point; thumb tucked tightly.',
      'Palm faces strictly vertical (thumb edge up); supporting open hand braces underneath striking elbow.',
    ],
    biomechanicsZh: [
      '中指微屈使食、中、无名指尖齐平如矛尖，拇指紧贴掌心内收。',
      '掌面严格竖直（大拇指边朝上），辅助掌护托于突刺肘部正下方。',
    ],
    biomechanicsKo: [
      '가운뎃손가락을 살짝 굽혀 손끝을 일렬로 맞추고 엄지를 단단히 접습니다.',
      '손바닥을 수직(엄지 위)으로 세워 명치를 찌르며 보조 손은 팔꿈치 아래를 받칩니다.',
    ],
    commonErrors: ['Thrusting with palm horizontal instead of vertical (Sewo).'],
    commonErrorsZh: ['掌心朝下平刺，未能保持「竖贯手」垂直手型。'],
    commonErrorsKo: ['손바닥을 수평으로 눕혀 찌르는 실수.'],
    featuredInPoomsae: ['taegeuk-4', 'taebaek', 'sipjin'],
    description:
      'Precision piercing thrust aimed at the solar plexus, introduced in Taegeuk 4 Jang.',
    descriptionZh:
      '太极四章引入的精准中路穿刺技法，如长枪破甲直取心窝要害。',
    descriptionKo:
      '태극 4장에서 처음 등장하는 명치 정밀 관통 기술입니다.',
  },

  /* ------------------------------------------------------------------------ */
  /*  CHIGI (STRIKES) — 7 ENTRIES                                             */
  /* ------------------------------------------------------------------------ */
  {
    id: 'sonnal-mok-chigi',
    category: 'chigi',
    hangul: '손날 목치기',
    romanization: 'Sonnal-mok-chigi',
    english: 'Knifehand Neck Strike',
    chinese: '刀手击颈',
    beltLevel: '6-geup',
    targetZone: 'high',
    biomechanics: [
      'Chamber striking knifehand palm-in beside opposite ear; non-striking open hand reaches forward.',
      'Whip fleshy outer blade of hand horizontally inward to neck height, finishing palm-up while guard hand covers solar plexus.',
    ],
    biomechanicsZh: [
      '攻击刀手掌心向内蓄于异侧耳旁，辅助手张开前伸定位。',
      '手刀外缘水平横切至颈侧高度并翻掌向上定格，辅助手护于心窝前。',
    ],
    biomechanicsKo: [
      '치는 손날을 반대 귀 옆에서 감아 준비한 뒤 수평으로 목 높이를 내리칩니다.',
      '타격 시 손바닥이 위를 향하며 반대 편손은 명치 앞을 방어합니다.',
    ],
    commonErrors: ['Pulling non-striking hand into a fist at hip instead of open solar-plexus guard.'],
    commonErrorsZh: ['将辅助手握拳收于腰际，漏掉胸前护掌细节。'],
    commonErrorsKo: ['보조 손을 명치 방어 대신 주먹 쥐어 허리로 당기는 실수.'],
    featuredInPoomsae: ['taegeuk-3', 'koryo', 'chonkwon', 'ilyeo'],
    description:
      'Crisp rotational strike targeting the carotid/neck line with hardened outer blade of the hand.',
    descriptionZh:
      '以太极三章与高丽为代表的凌厉横向切击，以手刀外侧直取颈部动脉。',
    descriptionKo:
      '단단한 손날 바깥 면으로 목 측면을 예리하게 타격하는 회전 치기 기술입니다.',
  },
  {
    id: 'jebipoom-mok-chigi',
    category: 'chigi',
    hangul: '제비품 목치기',
    romanization: 'Jebipoom-mok-chigi',
    english: 'Swallow-Form Neck Strike',
    chinese: '燕形击颈',
    beltLevel: '5-geup',
    targetZone: 'high',
    biomechanics: [
      'Simultaneous open-knifehand high outer block overhead paired with opposite knifehand inward strike to neck.',
      'Resembles the angled wings of a diving swallow in flight.',
    ],
    biomechanicsZh: [
      '一手高刀手斜架护顶，同时另一手刀手横切击颈，形若飞燕俯冲展翅。',
      '攻防两手必须严格同时发力定格，两手均为张开刀手不可握拳！',
    ],
    biomechanicsKo: [
      '한 손날 얼굴막기와 반대 손날 목치기를 제비 날개처럼 동시에 완성합니다.',
      '위쪽 막는 손도 반드시 편 손날 형태를 유지해야 합니다.',
    ],
    commonErrors: ['Closing high blocking hand into a fist instead of keeping both hands open.'],
    commonErrorsZh: ['头顶格挡手误握成拳，破坏燕形双刀手规范。'],
    commonErrorsKo: ['위쪽 얼굴막기 손을 주먹으로 쥐는 감점 오류.'],
    featuredInPoomsae: ['taegeuk-4', 'taebaek'],
    description:
      'Graceful simultaneous defense-and-counter epitomizing Taekwondo efficiency.',
    descriptionZh:
      '攻防合于一瞬的经典美学招式，兼备高段防护与颈部反切杀伤力。',
    descriptionKo:
      '방어와 공격을 한 동작에 융합한 태권도 공방 일체의 미학입니다.',
  },
  {
    id: 'deungjumeok-ap-chigi',
    category: 'chigi',
    hangul: '등주먹 앞치기',
    romanization: 'Deungjumeok-ap-chigi',
    english: 'Backfist Front Strike',
    chinese: '拳背前击',
    beltLevel: '5-geup',
    targetZone: 'high',
    biomechanics: [
      'Fold elbow tightly near shoulder, then snap back of first two knuckles straight forward to philtrum height.',
      'Instantaneous wrist snap at apex prevents overextension and maximizes whip velocity.',
    ],
    biomechanicsZh: [
      '折叠手肘贴近胸肩蓄势，随即以前二指拳背直线弹鞭击向人中高度。',
      '抵达终点瞬间清脆抖腕回弹，兼具闪电速度与精准寸劲。',
    ],
    biomechanicsKo: [
      '팔꿈치를 접어 축적한 탄력으로 검지·중지 등주먹을 인중 향해 곧바로 튕겨 칩니다.',
      '임팩트 순간 손목 스냅으로 채찍 같은 속도를 극대화합니다.',
    ],
    commonErrors: ['Swinging arm in a wide horizontal arc instead of snapping straight ahead.'],
    commonErrorsZh: ['横向大弧度挥甩手臂而非沿中线直出鞭击。'],
    commonErrorsKo: ['직선 스냅 대신 옆으로 크게 휘두르는 실수.'],
    featuredInPoomsae: ['taegeuk-4', 'taegeuk-5', 'taegeuk-7', 'taegeuk-8', 'keumgang'],
    description:
      'Lightning-fast whip strike targeting the bridge of the nose or philtrum.',
    descriptionZh:
      '疾如闪电的高位鞭打绝技，广泛贯穿太极四、五、七、八章与金刚品势。',
    descriptionKo:
      '번개 같은 팔꿈치 스냅으로 인중을 타격하는 고속 치기 기술입니다.',
  },
  {
    id: 'mejumeok-naeryeo-chigi',
    category: 'chigi',
    hangul: '메주먹 내려치기',
    romanization: 'Mejumeok-naeryeo-chigi',
    english: 'Downward Hammerfist Strike',
    chinese: '铁锤下砸',
    beltLevel: '4-geup',
    targetZone: 'middle',
    biomechanics: [
      'Raise clenched fist smoothly above opposite ear, then drive fleshy base of fist downward in a heavy vertical arc.',
      'Stop crisply at solar-plexus height without bouncing.',
    ],
    biomechanicsZh: [
      '握紧铁拳提至异侧耳上，以小指侧厚实拳底沿垂直重弧猛力下砸。',
      '稳准停在心窝高度纹丝不弹，尽显千钧重锤质感。',
    ],
    biomechanicsKo: [
      '주먹을 반대 귀 위로 들어 올린 뒤 새끼손가락 쪽 메주먹으로 수직 내려칩니다.',
      '명치 높이에서 반동 없이 묵직하게 정지합니다.',
    ],
    commonErrors: ['Dropping strike down to knee height or letting wrist bend.'],
    commonErrorsZh: ['下砸过低垂到膝盖高度或手腕松垮弯曲。'],
    commonErrorsKo: ['명치 아래로 너무 낮게 내려치거나 손목이 꺾이는 실수.'],
    featuredInPoomsae: ['taegeuk-5', 'koryo', 'hansoo'],
    description:
      'Heavy bludgeoning strike channeling gravity and core compression like an iron mallet.',
    descriptionZh:
      '借重力与核心下压发力的沉重砸击技，高丽第28动更以8秒慢拉著称。',
    descriptionKo:
      '중력과 코어 압력을 실어 쇠망치처럼 내려찍는 중량감 있는 치기 기술입니다.',
  },
  {
    id: 'palkup-dollyeo-chigi',
    category: 'chigi',
    hangul: '팔굽 돌려치기',
    romanization: 'Palkup-dollyeo-chigi',
    english: 'Elbow Turning Strike',
    chinese: '横摆肘击',
    beltLevel: '4-geup',
    targetZone: 'high',
    biomechanics: [
      'Lead hand grasps and pulls target inward while rear elbow sweeps horizontally to chin/jaw height.',
      'Striking fist rests palm-down near chest; opposite open palm wraps cleanly over striking fist.',
    ],
    biomechanicsZh: [
      '前手模拟抓拉对手头肩内带，后肘保持下颌高度水平猛力横扫。',
      '击打拳拳心朝下收至胸前，异侧开掌稳稳包覆拳面。',
    ],
    biomechanicsKo: [
      '앞손으로 상대를 끌어당기며 뒷팔굽을 턱 높이로 수평 회전시켜 타격합니다.',
      '치는 주먹은 가슴 앞에 두고 반대 손바닥으로 주먹을 감쌉니다.',
    ],
    commonErrors: ['Allowing elbow tip to drop below shoulder level.'],
    commonErrorsZh: ['肘尖下坠低于肩平线，丧失高位杀伤角度。'],
    commonErrorsKo: ['팔굽 높이가 어깨 아래로 처지는 실수.'],
    featuredInPoomsae: ['taegeuk-5', 'taegeuk-8', 'pyongwon'],
    description:
      'Devastating close-range rotational elbow strike shattering clinch distance.',
    descriptionZh:
      '近身贴靠最具破坏力的水平旋肘重击，太极五章与八章关键近战招式。',
    descriptionKo:
      '근접 거리에서 상대의 가드를 부수는 파괴적인 수평 회전 팔굽 치기입니다.',
  },
  {
    id: 'mureup-chigi',
    category: 'chigi',
    hangul: '무릎치기',
    romanization: 'Mureup-chigi',
    english: 'Upward Knee Strike',
    chinese: '上顶膝击',
    beltLevel: '2-geup',
    targetZone: 'middle',
    biomechanics: [
      'Both hands pull imaginary opponent\'s shoulders downward toward hip while rear knee drives explosively upward above belt.',
      'Point toes sharply downward to tighten hamstring and expose bony patella impact point.',
    ],
    biomechanicsZh: [
      '双手如抓对手双肩向髋部猛拉下按，同时后膝爆发式向上顶过腰带高度。',
      '脚背绷直脚尖下指收紧小腿，凸显坚硬髌骨打击点。',
    ],
    biomechanicsKo: [
      '양손으로 상대 어깨를 아래로 끌어내리며 동시에 뒷무릎을 허리 위로 강하게 올려 칩니다.',
      '발끝을 아래로 뻗어 무릎 관절의 타격 강도를 높입니다.',
    ],
    commonErrors: ['Flexing foot upward (dorsiflexion) or dropping torso backward.'],
    commonErrorsZh: ['脚尖勾起或上身过度后仰失衡。'],
    commonErrorsKo: ['발끝을 위로 세우거나 상체가 뒤로 젖혀지는 실수.'],
    featuredInPoomsae: ['taegeuk-7'],
    description:
      'Close-quarter grappling counter unifying dual-arm pulling force with rising knee impact.',
    descriptionZh:
      '太极七章经典近身擒拿反杀技，双手下拉与强力顶膝上下夹击。',
    descriptionKo:
      '양손 당김과 상승 무릎 타격을 결합한 태극 7장의 대표 근접 제압 기술입니다.',
  },
  {
    id: 'agwison-kaljaebi',
    category: 'chigi',
    hangul: '아귀손 칼재비',
    romanization: 'Agwison-kaljaebi',
    english: 'Arc-Hand Throat Strike',
    chinese: '虎口击喉',
    beltLevel: '1-dan',
    targetZone: 'high',
    biomechanics: [
      'Press four fingers tightly together while abducting thumb straight outward to form a rigid U-shaped web (Agwison).',
      'Thrust directly forward at throat height from hip chamber with crisp forearm rotation.',
    ],
    biomechanicsZh: [
      '四指紧密并拢伸直，大拇指尽力外展张开形成刚劲 U 型虎口（아귀손）。',
      '自腰际直线旋腕贯出，精准锁击喉部高度。',
    ],
    biomechanicsKo: [
      '네 손가락을 붙이고 엄지를 직각으로 펼쳐 단단한 U자형 아귀손을 만듭니다.',
      '허리에서 목 높이를 향해 팔목 회전과 함께 예리하게 밀어 칩니다.',
    ],
    commonErrors: ['Leaving fingers spread apart or thumb drooping downward.'],
    commonErrorsZh: ['四指松开或拇指下垂未形成刚硬虎口弧度。'],
    commonErrorsKo: ['손가락이 벌어지거나 엄지가 처지는 실수.'],
    featuredInPoomsae: ['koryo', 'hansoo'],
    description:
      'Signature Black Belt strike of Poomsae Koryo demonstrating precise control and Dan-level focus.',
    descriptionZh:
      '黑带一段高丽品势灵魂招式，也是高丽第30动气合收官的代表性有段者技法。',
    descriptionKo:
      '1단 고려 품새의 핵심이자 30동작 기합 마무리를 장식하는 유단자 고유 기술입니다.',
  },

  /* ------------------------------------------------------------------------ */
  /*  CHAGI (KICKS) — 8 ENTRIES (WITH WT OLYMPIC KYORUGI POINT VALUES!)       */
  /* ------------------------------------------------------------------------ */
  {
    id: 'ap-chagi',
    category: 'chagi',
    hangul: '앞차기',
    romanization: 'Ap-chagi',
    english: 'Front Snap Kick',
    chinese: '前踢 (2分)',
    beltLevel: '10-geup',
    targetZone: 'middle',
    kyorugiPoints: 2,
    biomechanics: [
      '4-phase Kukkiwon mechanics: High vertical knee chamber -> Explosive snap extension -> Instant re-chamber -> Controlled placement.',
      'Extend ankle fully while pulling toes sharply back to strike strictly with ball of foot (Ap-chuk).',
      'Keep upper torso upright with fists in compact guard.',
    ],
    biomechanicsZh: [
      '严格遵循国技院四阶段力学：高提膝折叠 → 弹膝直线爆发 → 瞬间回折收腿 → 稳健落脚！',
      '绷脚背同时勾紧脚趾，以前脚掌肉垫（앞축）穿透打击，绝不踢空脚尖。',
      '踢击全程保持上身端正、双拳紧护肋前。',
    ],
    biomechanicsKo: [
      '국기원 4단계 메커니즘: 무릎 접기 → 탄력 뻗기 → 즉시 다시 접기 → 안정 착지.',
      '발등을 펴되 발가락을 젖혀 앞축(발볼)으로 정확히 타격합니다.',
      '상체를 곧게 유지하며 가드를 흐트러뜨리지 않습니다.',
    ],
    commonErrors: [
      'Swinging straight leg upward like a pendulum instead of chambering the knee.',
      'Dropping foot straight to mat without re-chambering.',
    ],
    commonErrorsZh: [
      '直腿像钟摆一样撩踢而未先高提折膝。',
      '踢完后直接直腿砸地未完成回折收膝。',
    ],
    commonErrorsKo: [
      '무릎을 접지 않고 다리를 펴서 휘두르는 실수.',
      '차고 난 뒤 다시 접지 않고 바닥으로 툭 떨어뜨리는 실수.',
    ],
    featuredInPoomsae: ['taegeuk-1', 'taegeuk-2', 'taegeuk-3', 'taegeuk-4', 'taegeuk-5', 'taegeuk-6', 'taegeuk-7', 'taegeuk-8', 'koryo', 'taebaek'],
    description:
      'The foundational linear kick of Taekwondo — rapid, deceptive, and valid for 2 points to the Hogu (or 3 to the head) in Kyorugi.',
    descriptionZh:
      '跆拳道万腿之母——启动隐蔽迅疾，在实战中击中护具得 2 分、击中头部得 3 分！',
    descriptionKo:
      '태권도 모든 발차기의 기초이자 실전 몸통 2점·얼굴 3점을 노리는 정통 직선 발차기입니다.',
  },
  {
    id: 'dollyeo-chagi',
    category: 'chagi',
    hangul: '돌려차기',
    romanization: 'Dollyeo-chagi',
    english: 'Roundhouse Kick',
    chinese: '横踢 (2分)',
    beltLevel: '8-geup',
    targetZone: 'middle',
    kyorugiPoints: 2,
    biomechanics: [
      'Pivot supporting foot 180° away from target so hip turns completely over into horizontal plane.',
      'Whip tightly chambered shin horizontally, striking cleanly with instep (Baldeung) on PSS Hogu sensor.',
      'Instant re-chamber preserves guard and prevents counter-kick exposure.',
    ],
    biomechanicsZh: [
      '支撑脚前脚掌充分外旋接近180°，带动骨盆完全翻髋至水平鞭打平面！',
      '小腿紧密折叠后水平鞭甩，以绷紧的脚背（발등）清脆击穿电子护具得分阈值。',
      '击中瞬间迅速折膝收回，随时可无缝衔接双飞踢或防反步法。',
    ],
    biomechanicsKo: [
      '축발을 180° 충분히 회전시켜 골반을 완전히 수평으로 틀어 줍니다.',
      '접힌 무릎에서 정강이를 채찍처럼 휘둘러 발등으로 전자호구 센서를 정확히 타격합니다.',
      '임팩트 직후 빠르게 회수해 카운터 노출을 차단합니다.',
    ],
    commonErrors: ['Failing to pivot standing foot, causing knee torque and weak upward slapping angle.'],
    commonErrorsZh: ['支撑脚未充分旋转导致膝关节扭伤且踢成斜上撩腿无穿透力。'],
    commonErrorsKo: ['축발 회전이 부족해 무릎에 무리가 가고 대각선으로 올려 차는 실수.'],
    featuredInPoomsae: ['taegeuk-6', 'chonkwon'],
    description:
      'The workhorse kick of Olympic Kyorugi (2 points Hogu / 3 points Head) and the Kihap centerpiece of Taegeuk 6 Jang.',
    descriptionZh:
      '奥运竞技赛场使用率最高的绝对王牌腿法（护具2分 / 头部3分），亦是太极六章第12动气合核心！',
    descriptionKo:
      '올림픽 겨루기 최다 득점 무기(몸통 2점·얼굴 3점)이자 태극 6장 12동작 기합 기술입니다.',
  },
  {
    id: 'yeop-chagi',
    category: 'chagi',
    hangul: '옆차기',
    romanization: 'Yeop-chagi',
    english: 'Side Thrust Kick / Cut-Kick',
    chinese: '侧踢 / 阻击踢 (2分)',
    beltLevel: '6-geup',
    targetZone: 'middle',
    kyorugiPoints: 2,
    biomechanics: [
      'Chamber knee deeply across chest while pivoting base foot 180° away from target.',
      'Thrust straight along heel-hip-shoulder line striking with outer footsword (Balnal) or heel (Dwikumchi); toes horizontal or slightly downward.',
      'In Olympic Kyorugi, lead-leg Cut-Kick controls distance (must not hold leg up >3s without attacking — Gam-jeom!).',
    ],
    biomechanicsZh: [
      '提膝深折贴胸、支撑脚外旋180°，沿脚跟—髋—肩直线活塞式猛踹而出！',
      '以足刀外侧（발날）或脚跟打击，脚尖水平或微向下扣防止滑脱。',
      '现代奥运实战中前腿阻击侧踢（Cut-Kick）统治中远距离——切记悬腿不可超过3秒否则判扣分！',
    ],
    biomechanicsKo: [
      '축발을 180° 돌리며 무릎을 가슴 쪽으로 깊게 접어 직선으로 밀어 찹니다.',
      '발날 또는 뒤꿈치로 타격하며 발끝은 수평 혹은 살짝 아래로 향하게 합니다.',
      '올림픽 실전 밀어차기(커트킥)는 거리 장악의 핵심이나 3초 초과 발 들기 시 감점됩니다.',
    ],
    commonErrors: ['Pointing kicking toes upward toward ceiling instead of turning foot blade sideways.'],
    commonErrorsZh: ['踢出时脚尖朝天而非侧立水平足刀。'],
    commonErrorsKo: ['발끝이 천장을 향하게 차서 관통력이 떨어지는 실수.'],
    featuredInPoomsae: ['taegeuk-4', 'taegeuk-5', 'koryo', 'taebaek', 'pyongwon', 'jitae', 'hansoo', 'ilyeo'],
    description:
      'Devastating linear piston kick dominating both Kukkiwon Poomsae scoring and modern WT Kyorugi spacing.',
    descriptionZh:
      '品势高分展示与现代奥运控距双料霸主，兼具超强击退力与2分电子护具穿透力。',
    descriptionKo:
      '품새 채점과 현대 WT 겨루기 거리 싸움을 모두 지배하는 강력한 직선 관통 발차기입니다.',
  },
  {
    id: 'naeryeo-chagi',
    category: 'chagi',
    hangul: '내려차기',
    romanization: 'Naeryeo-chagi',
    english: 'Axe Kick (Head Kick)',
    chinese: '下劈上段踢 (3分)',
    beltLevel: '5-geup',
    targetZone: 'high',
    kyorugiPoints: 3,
    biomechanics: [
      'Lift leg rapidly past opponent\'s guard in an inside-out or straight-up crescent arc past crown height.',
      'Snap straight heel violently downward onto headgear crown or clavicle to trigger 3-point head PSS sensor.',
    ],
    biomechanicsZh: [
      '由内向外或直线疾速高举过头顶越过对手中段双臂防线。',
      '在最高点绷紧髋屈肌与腘绳肌，以脚跟如战斧般垂直劈落头盔传感器豪取 3 分！',
    ],
    biomechanicsKo: [
      '상대 가드 너머 머리 위까지 다리를 빠르게 들어 올립니다.',
      '정점에서 뒤꿈치를 도끼처럼 수직으로 강하게 찍어 내려 3점 헤드기어를 타격합니다.',
    ],
    commonErrors: ['Dropping hands during high chamber, exposing body to counter-punch.'],
    commonErrorsZh: ['高抬腿时双手下垂导致胸口护具空门暴露。'],
    commonErrorsKo: ['다리를 들 때 양손 가드가 내려가 몸통 반격을 허용하는 실수.'],
    featuredInPoomsae: [],
    description:
      'Iconic 3-point Olympic head kick slicing vertically over high guards to strike the headgear.',
    descriptionZh:
      '破防神技！从天而降越过中格挡直劈电子头盔，瞬间斩获 3 分扭转战局。',
    descriptionKo:
      '상대의 중단 가드를 넘어 수직으로 헤드기어를 공략하는 3점 올림픽 대표 상단 기술입니다.',
  },
  {
    id: 'dwit-chagi',
    category: 'chagi',
    hangul: '뒤차기',
    romanization: 'Dwit-chagi',
    english: 'Spinning Back Kick',
    chinese: '转身背踢 / 后踢 (4分)',
    beltLevel: '4-geup',
    targetZone: 'middle',
    kyorugiPoints: 4,
    biomechanics: [
      'Pivot 180° looking sharply over kicking shoulder BEFORE extending leg; knees pass tightly brushing together.',
      'Drive heel directly backward like a piston with toes pointing downward to clear PSS Hogu threshold.',
      'Awards 4 points in WT Kyorugi (2pt Hogu + 2pt Turning Technical Bonus)!',
    ],
    biomechanicsZh: [
      '迅速背转180°并在出腿前先甩头越过踢击肩锁定目标；双膝擦身紧密经过。',
      '脚尖严格朝下，以脚后跟沿直线如活塞般猛蹬对手护具，轻松击穿最高 PSS 力度阈值！',
      'WT 奥运规则给予 2分躯干 + 2分旋转奖励 = 高达 4 分！',
    ],
    biomechanicsKo: [
      '180° 회전하며 차기 전 반드시 어깨 너머로 목표를 포착하고 양 무릎을 스치듯 통과시킵니다.',
      '발끝을 아래로 향한 채 뒤꿈치를 직선 피스톤처럼 꽂아 넣어 전자호구 기준을 가볍게 돌파합니다.',
      '몸통 2점 + 회전 기술 가산점 2점 = 총 4점의 결정적 카운터 무기입니다!',
    ],
    commonErrors: [
      'Opening hip sideways into a slow spinning side kick instead of tight linear thrust.',
      'Kicking blind without spotting target over shoulder.',
    ],
    commonErrorsZh: [
      '髋部提前侧开变成缓慢转身侧踢，失去直线速度与隐蔽性。',
      '未转头瞄准盲目盲踢。',
    ],
    commonErrorsKo: [
      '골반이 옆으로 열려 느린 뒤돌아 옆차기가 되는 실수.',
      '목표를 확인하지 않고 눈감고 차는 실수.',
    ],
    featuredInPoomsae: ['chonkwon'],
    description:
      'The premier 4-point Olympic counter-weapon punishing over-aggressive roundhouse kickers with massive PSS power.',
    descriptionZh:
      '奥运赛场最令进攻型选手胆寒的 4 分防反杀器！专克贸然前冲横踢，单脚瞬转局势。',
    descriptionKo:
      '공격적으로 파고드는 상대를 단숨에 제압하는 4점 올림픽 최강 카운터 기술입니다.',
  },
  {
    id: 'dwi-huryeo-chagi',
    category: 'chagi',
    hangul: '뒤후려차기',
    romanization: 'Dwi-huryeo-chagi',
    english: 'Spinning Hook Kick',
    chinese: '转身鞭头后摆踢 (5分)',
    beltLevel: '1-geup',
    targetZone: 'high',
    kyorugiPoints: 5,
    biomechanics: [
      'Explosive 180°–360° back-spin spotting opponent\'s headgear over shoulder.',
      'Extend leg past target face line then whip heel violently across headgear in a tight horizontal hook.',
      'Highest single-technique score in Olympic Taekwondo: 5 points (3pt Head + 2pt Turning Bonus)!',
    ],
    biomechanicsZh: [
      '高速爆发180°–360°背转，转头越肩锁定对手电子头盔位置。',
      '踢击腿伸越目标面部外侧后，小腿瞬间水平内鞭横扫头盔！',
      '奥运跆拳道单次得分皇冠明珠：头部3分 + 旋转奖励2分 = 5 分一击封神！',
    ],
    biomechanicsKo: [
      '폭발적인 180°~360° 배면 회전과 함께 어깨 너머로 헤드기어를 포착합니다.',
      '다리를 목표 옆으로 뻗은 뒤 뒤꿈치로 수평 채찍질하듯 얼굴을 후려 찹니다.',
      '얼굴 3점 + 회전 가산점 2점 = 올림픽 태권도 단일 최고 5점 기술입니다!',
    ],
    commonErrors: ['Over-spinning off balance and falling down (causing a Gam-jeom penalty!).'],
    commonErrorsZh: ['过度发力旋转失衡倒地，白白送给对手倒地扣分！'],
    commonErrorsKo: ['회전력을 제어하지 못해 넘어져 감점을 허용하는 실수.'],
    featuredInPoomsae: [],
    description:
      'The breathtaking 5-point crown jewel of World Taekwondo Olympic Kyorugi — instant round-turner when timed clean.',
    descriptionZh:
      '世界跆拳道赛场最具观赏性与逆转威力的 5 分绝杀腿法，把握防反与假动作窗口即可一击定乾坤！',
    descriptionKo:
      '화려함과 5점 역전 파괴력을 모두 갖춘 올림픽 태권도 최고의 필살기입니다.',
  },
  {
    id: 'pyojeok-chagi',
    category: 'chagi',
    hangul: '표적차기',
    romanization: 'Pyojeok-chagi',
    english: 'Crescent Target Kick',
    chinese: '月牙击掌标靶踢',
    beltLevel: '2-geup',
    targetZone: 'high',
    biomechanics: [
      'Hold target open palm stationary at chest/head height while swinging foot in a rapid inward crescent arc.',
      'Strike sole cleanly against stationary palm creating a crisp snap without swatting the hand toward the foot.',
    ],
    biomechanicsZh: [
      '目标手掌稳稳固定于胸前至头高位置不动，踢击腿疾速由外向内划月牙弧线。',
      '以脚掌清脆拍响静止靶掌，随后直接沉入马步接肘击掌标靶！',
    ],
    biomechanicsKo: [
      '표적 손바닥을 가슴~얼굴 높이에 고정한 채 안차기 궤적으로 발바닥을 힘 있게 맞춥니다.',
      '손을 발 쪽으로 내려 치지 않고 발이 정확히 손바닥 표적을 타격합니다.',
    ],
    commonErrors: ['Swinging target hand downward to meet a low kick.'],
    commonErrorsZh: ['脚踢得太低，反而用目标手向下拍打迎合脚面。'],
    commonErrorsKo: ['발이 낮아 손바닥을 아래로 내려 맞추는 감점 실수.'],
    featuredInPoomsae: ['taegeuk-7', 'taebaek', 'ilyeo'],
    description:
      'Showpiece Poomsae accuracy kick pairing audible focus with immediate Juchum-seogi elbow follow-up.',
    descriptionZh:
      '太极七章、太白与一如品势中的高观赏性精准击响腿法，紧接马步肘击极具气势。',
    descriptionKo:
      '경쾌한 타격음과 함께 주춤서기 팔굽 표적치기로 이어지는 품새 대표 기술입니다.',
  },
  {
    id: 'dubal-dangsang-ap-chagi',
    category: 'chagi',
    hangul: '두발당성 앞차기',
    romanization: 'Dubal-dangsang-ap-chagi',
    english: 'Double Jumping Front Kick',
    chinese: '双飞跃前踢 (空中二连前踢)',
    beltLevel: '1-geup',
    targetZone: 'high',
    biomechanics: [
      'Launch powerfully off rear leg driving lead knee upward for maximum hangtime.',
      'Execute crisp lower front kick with first leg then scissor explosively into high front kick with second leg while fully airborne.',
      'Land softly and balanced directly into Ap-kubi without stumbling.',
    ],
    biomechanicsZh: [
      '后腿猛力蹬地起跳，前膝高提拉升最大滞空高度。',
      '双脚完全离地悬空瞬间，空中剪刀式清脆连踢低、高两记前踢！',
      '轻盈稳健落入前弓步（Ap-kubi），无踉跄即刻衔接格挡双冲拳。',
    ],
    biomechanicsKo: [
      '뒷발로 강하게 도약하며 앞무릎을 높게 차올려 충분한 체공 시간을 확보합니다.',
      '완전히 공중에 뜬 상태에서 첫 발과 둘째 발을 가위질하듯 연속 앞차기합니다.',
      '흔들림 없이 앞굽이로 부드럽게 착지해 막기·두번지르기를 연결합니다.',
    ],
    commonErrors: ['Executing first kick before leaving the floor or landing off-balance.'],
    commonErrorsZh: ['未完全腾空就在地面踢出第一脚，或落地脚步晃动失衡。'],
    commonErrorsKo: ['충분히 뛰지 않고 지면에서 첫 발을 차거나 착지 시 중심이 무너지는 오류.'],
    featuredInPoomsae: ['taegeuk-8', 'ilyeo'],
    description:
      'Gravity-defying double aerial kick crowning Taegeuk 8 Jang and demonstrating Black-Belt-ready athleticism.',
    descriptionZh:
      '太极八章最具震撼力的空中剪刀二连前踢，是检验准黑带弹跳爆发与滞空控制力的试金石！',
    descriptionKo:
      '태극 8장의 백미이자 검은띠 승단 자격을 증명하는 고난도 공중 2연속 앞차기입니다.',
  },
];

export const TECHNIQUES: TechniqueCodexEntry[] = RAW_TECHNIQUES.map((entry) => ({
  ...entry,
  kukkiwonVideo: getTechniqueVideoRef(entry.id),
}));

/* -------------------------------------------------------------------------- */
/*  PALGWAE — THE 8 TRIGRAMS OF TAEGEUK POOMSAE (TRILINGUAL ZH/EN/KO)         */
/* -------------------------------------------------------------------------- */

export const PALGWAE_TRIGRAMS: PalgwaeTrigram[] = [
  {
    id: 'geon',
    number: 1,
    symbol: '☰',
    lines: [true, true, true],
    hangul: '건',
    romanization: 'Geon',
    hanja: '乾',
    chinese: '乾卦 (天)',
    element: 'Heaven & Light',
    elementZh: '天与光明',
    elementKo: '하늘과 빛',
    meaning: 'Creation, vitality, and pure Yang strength',
    meaningZh: '万物创生、至阳至健、光明正大',
    meaningKo: '만물의 시작, 순수한 양기, 창조의 근원',
    philosophy:
      'Geon represents Heaven — the radiant origin of all things. Just as daylight illuminates every path, Taegeuk 1 Jang establishes clarity, upright posture, and foundational discipline.',
    philosophyZh:
      '乾卦（☰）象征苍天与光明，为万物创生之源。正如日光普照万物，太极一章奠定正直站姿、清晰攻防与扎实根基。',
    philosophyKo:
      '건(☰)은 만물의 근원인 하늘과 빛을 상징하며, 태극 1장은 바른 자세와 태권도의 근본을 세웁니다.',
    poomsaeId: 'taegeuk-1',
    poomsaeName: 'Taegeuk 1 Jang (Il Jang)',
    poomsaeNameZh: '太极一章',
    poomsaeNameKo: '태극 1장',
    accentColor: '#F0B93A',
  },
  {
    id: 'tae',
    number: 2,
    symbol: '☱',
    lines: [true, true, false],
    hangul: '태',
    romanization: 'Tae',
    hanja: '兌',
    chinese: '兑卦 (泽)',
    element: 'Lake & Joyfulness',
    elementZh: '湖泽与喜悦',
    elementKo: '연못과 기쁨',
    meaning: 'Inner firmness veiled by outer calm and joy',
    meaningZh: '外柔内刚、澄澈欣悦、深沉坚定',
    meaningKo: '외유내강, 부드러운 기쁨 속의 단단함',
    philosophy:
      'Like a serene alpine lake reflecting the sky above deep bedrock, Tae teaches the martial artist to cultivate gentle grace outwardly while remaining unshakably strong within.',
    philosophyZh:
      '兑卦（☱）如高山静湖映照苍穹，教导武者外表温和优雅而内心坚如磐石，寓刚于柔。',
    philosophyKo:
      '태(☱)는 겉으로 부드럽고 기쁘나 속은 단단한 연못처럼 외유내강의 무도인을 길러냅니다.',
    poomsaeId: 'taegeuk-2',
    poomsaeName: 'Taegeuk 2 Jang (I Jang)',
    poomsaeNameZh: '太极二章',
    poomsaeNameKo: '태극 2장',
    accentColor: '#38BDF8',
  },
  {
    id: 'ri',
    number: 3,
    symbol: '☲',
    lines: [true, false, true],
    hangul: '리',
    romanization: 'Ri',
    hanja: '離',
    chinese: '离卦 (火日)',
    element: 'Fire & Sun',
    elementZh: '烈火与旭日',
    elementKo: '불과 태양',
    meaning: 'Warmth, radiance, passion, and sharp focus',
    meaningZh: '炽热光明、蓬勃锐气、迅疾灵动',
    meaningKo: '열정, 밝은 빛, 민첩하고 활발한 에너지',
    philosophy:
      'Fire brings light, warmth, and swift transformation. Taegeuk 3 Jang channels disciplined passion into rapid double punches and razor-sharp knifehand strikes.',
    philosophyZh:
      '离卦（☲）象征烈火与旭日，蕴含光明与蓬勃生命力；太极三章以疾速双冲拳与刀手击颈展现凌厉锋芒。',
    philosophyKo:
      '리(☲)는 불과 태양의 열정을 뜻하며, 태극 3장은 빠른 두번지르기와 손날 목치기로 역동성을 표현합니다.',
    poomsaeId: 'taegeuk-3',
    poomsaeName: 'Taegeuk 3 Jang (Sam Jang)',
    poomsaeNameZh: '太极三章',
    poomsaeNameKo: '태극 3장',
    accentColor: '#EF4444',
  },
  {
    id: 'jin',
    number: 4,
    symbol: '☳',
    lines: [true, false, false],
    hangul: '진',
    romanization: 'Jin',
    hanja: '震',
    chinese: '震卦 (雷)',
    element: 'Thunder',
    elementZh: '惊雷与威严',
    elementKo: '우레 (천둥)',
    meaning: 'Awesome power paired with fearless composure',
    meaningZh: '雷霆威仪、临危不乱、果决发力',
    meaningKo: '위엄 있는 힘과 위기 속의 침착한 용기',
    philosophy:
      'Thunder shakes the earth yet passes leaving clear air. Taegeuk 4 Jang teaches the practitioner to remain tranquil under sudden pressure while answering with decisive force.',
    philosophyZh:
      '震卦（☳）如响雷震彻大地而雨过天晴，锤炼武者泰山崩于前而色不变、出手如雷霆般果断之气魄。',
    philosophyKo:
      '진(☳)은 천둥의 위엄을 뜻하며, 태극 4장은 갑작스러운 위기에도 흔들리지 않는 침착함과 과감함을 가르칩니다.',
    poomsaeId: 'taegeuk-4',
    poomsaeName: 'Taegeuk 4 Jang (Sa Jang)',
    poomsaeNameZh: '太极四章',
    poomsaeNameKo: '태극 4장',
    accentColor: '#A855F7',
  },
  {
    id: 'seon',
    number: 5,
    symbol: '☴',
    lines: [false, true, true],
    hangul: '선',
    romanization: 'Seon',
    hanja: '巽',
    chinese: '巽卦 (风)',
    element: 'Wind',
    elementZh: '清风与疾岚',
    elementKo: '바람',
    meaning: 'Adaptable energy — gentle breeze or mighty gale',
    meaningZh: '如风无形、柔似微风、烈若飓风',
    meaningKo: '미풍의 부드러움과 태풍의 파괴력을 아우르는 유연함',
    philosophy:
      'Wind bends reeds gently yet uproots ancient oaks when gathered. Taegeuk 5 Jang masters rhythm contrast between calm hammerfists and tempestuous elbow/cross-stance attacks.',
    philosophyZh:
      '巽卦（☴）象征风：轻柔时拂面无声，汇聚时拔木摧山；太极五章在沉稳铁锤与凌厉肘击交叉步间尽显节奏变幻。',
    philosophyKo:
      '선(☴)은 바람의 양면성을 담아 태극 5장의 메주먹과 팔굽·뒤꼬아서기 리듬 대비를 완성합니다.',
    poomsaeId: 'taegeuk-5',
    poomsaeName: 'Taegeuk 5 Jang (O Jang)',
    poomsaeNameZh: '太极五章',
    poomsaeNameKo: '태극 5장',
    accentColor: '#10B981',
  },
  {
    id: 'gam',
    number: 6,
    symbol: '☵',
    lines: [false, true, false],
    hangul: '감',
    romanization: 'Gam',
    hanja: '坎',
    chinese: '坎卦 (水)',
    element: 'Water',
    elementZh: '流水与恒韧',
    elementKo: '물',
    meaning: 'Fluid adaptability and relentless perseverance',
    meaningZh: '柔水顺流、滴水穿石、百折不挠',
    meaningKo: '유연한 적응력과 바위를 뚫는 끊임없는 흐름',
    philosophy:
      'Water never fights an obstacle head-on; it flows around, persists patiently, and ultimately shapes valleys. Taegeuk 6 Jang blends flowing roundhouse kicks with calm backward poise.',
    philosophyZh:
      '坎卦（☵）如流水遇障绕行而终成江海，太极六章以行云流水的第12动气合横踢与后退化劲诠释以柔克刚。',
    philosophyKo:
      '감(☵)은 유연하게 흐르며 결국 산을 깎는 물처럼, 태극 6장의 돌려차기와 유려한 후진 방어를 상징합니다.',
    poomsaeId: 'taegeuk-6',
    poomsaeName: 'Taegeuk 6 Jang (Yuk Jang)',
    poomsaeNameZh: '太极六章',
    poomsaeNameKo: '태극 6장',
    accentColor: '#1E6BFF',
  },
  {
    id: 'gan',
    number: 7,
    symbol: '☶',
    lines: [false, false, true],
    hangul: '간',
    romanization: 'Gan',
    hanja: '艮',
    chinese: '艮卦 (山)',
    element: 'Mountain',
    elementZh: '崇山与镇定',
    elementKo: '산',
    meaning: 'Ponderous stillness, dignity, and knowing when to halt',
    meaningZh: '巍峨如山、知止有定、厚重威严',
    meaningKo: '산의 묵직함과 움직일 때와 멈출 때를 아는 절제',
    philosophy:
      'A mountain stands serene through every storm. Taegeuk 7 Jang embodies majestic weight and restraint through Tiger Stance, Scissor Blocks, and grounded Horse Stance.',
    philosophyZh:
      '艮卦（☶）象征不动崇山，教导武者明察进退、当止则止；太极七章以虎步、剪刀挡与马步侧冲拳凝练山岳气韵。',
    philosophyKo:
      '간(☶)은 폭풍 속에서도 흔들리지 않는 산처럼 태극 7장의 범서기·가위막기·주춤서기를 통해 절제를 구현합니다.',
    poomsaeId: 'taegeuk-7',
    poomsaeName: 'Taegeuk 7 Jang (Chil Jang)',
    poomsaeNameZh: '太极七章',
    poomsaeNameKo: '태극 7장',
    accentColor: '#F59E0B',
  },
  {
    id: 'gon',
    number: 8,
    symbol: '☷',
    lines: [false, false, false],
    hangul: '곤',
    romanization: 'Gon',
    hanja: '坤',
    chinese: '坤卦 (地)',
    element: 'Earth',
    elementZh: '厚土与圆满',
    elementKo: '땅 (대지)',
    meaning: 'Pure Yin foundation — completion and rebirth into Black Belt',
    meaningZh: '厚德载物、色带圆满、化茧黑带',
    meaningKo: '만물을 품고 길러내는 대지 — 유급 과정의 완성과 유단으로의 도약',
    philosophy:
      'Earth receives the light of Heaven and brings all life to fruition. Taegeuk 8 Jang synthesizes the entire color-belt journey, preparing the student to cross the threshold to 1st Dan.',
    philosophyZh:
      '坤卦（☷）如沃土承接天光孕育丰收，太极八章集八大色带功法之大成，引领修行者跨越红黑带迈向黑带一段！',
    philosophyKo:
      '곤(☷)은 하늘의 기운을 받아 만물을 결실 맺는 땅으로, 태극 8장은 유급을 완성해 검은띠 1단으로 이끕니다.',
    poomsaeId: 'taegeuk-8',
    poomsaeName: 'Taegeuk 8 Jang (Pal Jang)',
    poomsaeNameZh: '太极八章',
    poomsaeNameKo: '태극 8장',
    accentColor: '#D97706',
  },
];

/* -------------------------------------------------------------------------- */
/*  FIVE TENETS OF TAEKWONDO (태권도 5대 정신 — TRILINGUAL ZH/EN/KO)          */
/* -------------------------------------------------------------------------- */

export const TAEKWONDO_TENETS: TaekwondoTenet[] = [
  {
    id: 'ye-ui',
    hangul: '예의',
    romanization: 'Ye-ui',
    hanja: '禮儀',
    english: 'Courtesy',
    chinese: '礼仪',
    meaning: 'Profound respect for instructors, opponents, rules, and every living being.',
    meaningZh: '尊师重道、礼敬对手与赛场规则，以谦逊有礼立身处世。',
    meaningKo: '사범님, 상대 선수, 경기 규칙 및 모든 생명을 깊이 존중하는 마음입니다.',
    dojangApplication:
      'Always bow (Kyeong-rye) upon entering the Dojang, greeting Sabumnim, and before/after every Kyorugi bout regardless of outcome.',
    dojangApplicationZh:
      '出入道馆向国旗师范行鞠躬礼（경례），无论胜负赛前赛后均以礼相待。',
    dojangApplicationKo:
      '도장 출입과 사범님 인사, 모든 겨루기 경기 전후에 승패와 상관없이 바르게 경례합니다.',
  },
  {
    id: 'yeom-chi',
    hangul: '염치',
    romanization: 'Yeom-chi',
    hanja: '廉恥',
    english: 'Integrity',
    chinese: '廉耻 (诚信)',
    meaning: 'Distinguishing right from wrong with honesty and owning every action without excuse.',
    meaningZh: '明辨是非、坦荡正直，勇于承担自身失误而绝不弄虚作假。',
    meaningKo: '옳고 그름을 바르게 분별하고 변명 없이 정직하게 행동하는 품성입니다.',
    dojangApplication:
      'Honor Referee rulings, accept honest Gam-jeom calls gracefully, and never falsify Poomsae effort or score.',
    dojangApplicationZh:
      '尊重裁判执裁，坦然接受合理扣分（감점），踏实锤炼每一动品势真功夫。',
    dojangApplicationKo:
      '심판 판정과 정당한 감점을 깨끗이 승복하며 성실하게 수련합니다.',
  },
  {
    id: 'in-nae',
    hangul: '인내',
    romanization: 'In-nae',
    hanja: '忍耐',
    english: 'Perseverance',
    chinese: '忍耐',
    meaning: 'Relentless patience and steadfast repetition toward true mastery.',
    meaningZh: '坚韧不拔、持之以恒，在千百次重复枯燥基础训练中淬炼极致技艺。',
    meaningKo: '진정한 숙달에 이를 때까지 끈기 있게 반복하고 견뎌내는 의지입니다.',
    dojangApplication:
      'Refine every Ap-kubi angle, stance transition, and kicking chamber thousands of times until excellence becomes effortless.',
    dojangApplicationZh:
      '反复打磨每一次前弓步30°后脚角度、滑步距离与提膝折腿，直至化为本能。',
    dojangApplicationKo:
      '앞굽이 각도와 발차기 접기 동작을 수천 번 반복해 완벽함이 자연스러워지게 합니다.',
  },
  {
    id: 'geuk-gi',
    hangul: '극기',
    romanization: 'Geuk-gi',
    hanja: '克己',
    english: 'Self-Control',
    chinese: '克己',
    meaning: 'Commanding one\'s emotions, temper, and martial power both inside and outside the arena.',
    meaningZh: '驾驭情绪与强大武力，场上冷静收招、场下严于律己绝不滥用暴力。',
    meaningKo: '경기장 안팎에서 감정과 무도의 힘을 스스로 절제하고 다스리는 능력입니다.',
    dojangApplication:
      'Stop instantaneously at Kal-yeo, maintain calm tactical breathing in Round 3 tiebreakers, and never misuse strength.',
    dojangApplicationZh:
      '主裁喊「갈려」瞬间收腿，决胜局平分时刻保持冷静呼吸与精准判断。',
    dojangApplicationKo:
      '갈려 구령에 즉시 공격을 멈추고 3라운드 동점 위기에서도 평정심을 유지합니다.',
  },
  {
    id: 'baek-jeol-bul-gul',
    hangul: '백절불굴',
    romanization: 'Baek-jeol-bul-gul',
    hanja: '百折不屈',
    english: 'Indomitable Spirit',
    chinese: '百折不屈',
    meaning: 'Courage that refuses to yield even when bent a hundred times against overwhelming odds.',
    meaningZh: '虽经百折而永不低头的无畏勇气，直面强敌与高段晋级考验绝不退缩！',
    meaningKo: '백 번 꺾이더라도 결코 굴복하지 않고 정면으로 맞서는 불굴의 용기입니다.',
    dojangApplication:
      'Face Olympic-tier opponents and Black Belt Simsa boards with unwavering gaze, crisp Kihap, and fearless determination.',
    dojangApplicationZh:
      '以坚定目光与响亮气合迎战奥运级强劲对手与严苛黑带评审团！',
    dojangApplicationKo:
      '올림픽급 강자와 승단 심사위원 앞에서도 흔들리지 않는 눈빛과 기합으로 당당히 맞섭니다.',
  },
];
