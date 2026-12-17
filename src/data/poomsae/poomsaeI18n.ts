import type {
  PoomsaeCommonError,
  PoomsaeForm,
  PoomsaeStep,
} from '../../types/taekwondo';

interface FormI18nMeta {
  nameZh: string;
  requiredBeltLabelZh: string;
  requiredBeltLabelKo: string;
  yeonmuseonNameZh: string;
  yeonmuseonNameKo: string;
  philosophyZh: string;
  philosophyKo: string;
  summaryZh: string;
  summaryKo: string;
  judgeFocusZh: string[];
  judgeFocusKo: string[];
  trigram?: {
    zh: string;
    elementZh: string;
    elementKo: string;
    meaningZh: string;
    meaningKo: string;
  };
}

const FORM_META_I18N: Record<string, FormI18nMeta> = {
  'taegeuk-1': {
    nameZh: '太极一章 (一章)',
    requiredBeltLabelZh: '8级 黄带',
    requiredBeltLabelKo: '8급 노랑띠 (황띠)',
    yeonmuseonNameZh: '太极三横演武线 (王字形)',
    yeonmuseonNameKo: '태극 3선 연무선 (王자형)',
    philosophyZh:
      '乾卦（☰）象征苍天与光明，为万物创生之源。太极一章奠定前行步、前弓步、基本格挡与直线冲拳的坚实根基。',
    philosophyKo:
      '건(☰)은 하늘과 빛, 만물 생성의 근원을 상징합니다. 태극 1장은 앞서기, 앞굽이, 기본 막기와 지르기의 토대를 세웁니다.',
    summaryZh:
      '18动入门核心品势，系统训练前行步、前弓步、下格挡、中内格挡、上格挡、中段冲拳与前踢，第18动气合。',
    summaryKo:
      '앞서기, 앞굽이, 아래막기, 몸통안막기, 얼굴막기, 몸통지르기, 앞차기를 익히는 18동작 기초 품새(18동작 기합).',
    judgeFocusZh: [
      '清晰区分前行步（1步长）与前弓步（1.5步 / 4.5脚长）的步幅与重心深度。',
      '前弓步后腿必须完全蹬直，后脚外展精准保持约 30°。',
      '每次格挡与冲拳末段干脆旋腕锁紧，眼神先于转身锁定目标。',
      '最后「回归(바로)」精准落回初始准备点。',
    ],
    judgeFocusKo: [
      '앞서기(1보)와 앞굽이(1보 반 / 4.5족장)의 보폭과 깊이 차이를 명확히 구분하세요.',
      '앞굽이에서 뒷무릎을 완전히 펴고 뒷발 각도를 약 30°로 유지하세요.',
      '모든 막기와 지르기 말단에 정확한 손목 회전과 시선 처리를 완성하세요.',
      '마지막 바로 동작에서 최초 준비 지점으로 정확히 복귀하세요.',
    ],
    trigram: {
      zh: '乾',
      elementZh: '天与光明',
      elementKo: '하늘과 빛',
      meaningZh: '宇宙万物创生之始，纯粹阳刚与光明正大。',
      meaningKo: '만물 창조의 근원이자 순수한 양기의 기상.',
    },
  },
  'taegeuk-2': {
    nameZh: '太极二章 (二章)',
    requiredBeltLabelZh: '7级 黄绿带',
    requiredBeltLabelKo: '7급 노랑초록띠',
    yeonmuseonNameZh: '太极三横演武线 (王字形)',
    yeonmuseonNameKo: '태극 3선 연무선 (王자형)',
    philosophyZh:
      '兑卦（☱）象征清澈湖泽，外柔内刚、喜悦从容。太极二章融合前行步与前弓步的流畅交替、上段冲拳及三连前踢收尾。',
    philosophyKo:
      '태(☱)는 겉으로는 부드럽고 기쁘나 속은 단단한 연못을 상징합니다. 앞서기와 앞굽이 교차, 얼굴지르기, 3연속 앞차기를 수련합니다.',
    summaryZh:
      '18动进阶基础品势，强化前行步/前弓步步深对比、精准人中高度上段冲拳与中轴三连前踢冲拳收官（第18动气合）。',
    summaryKo:
      '앞서기·앞굽이 전환, 얼굴지르기, 정면 얼굴막기 및 3연속 앞차기 지르기로 마무리하는 18동작 품새(18동작 기합).',
    judgeFocusZh: [
      '底线与中线明确呈现前行步格挡与前弓步冲拳的高低步幅对比。',
      '第8、10动上段冲拳精准瞄准自身人中高度，切忌高于头顶。',
      '第12转13动干净利落完成 270° 逆时针大转身。',
      '第16–18动连续三次前踢保持稳定节奏与清晰折膝。',
    ],
    judgeFocusKo: [
      '앞서기 막기와 앞굽이 지르기의 명확한 깊이 대비를 표현하세요.',
      '8·10동작 얼굴지르기는 자신의 인중 높이를 정확히 겨냥하세요.',
      '12에서 13동작으로 이어지는 270° 왼쪽 회전을 흔들림 없이 완성하세요.',
      '16~18동작 3연속 앞차기에서 균형과 일정한 템포를 유지하세요.',
    ],
    trigram: {
      zh: '兑',
      elementZh: '湖泽与喜悦',
      elementKo: '연못과 기쁨',
      meaningZh: '外显柔和欣悦，内藏坚定沉稳的武道气度。',
      meaningKo: '외유내강 — 부드러움 속에 깃든 단단한 내면.',
    },
  },
  'taegeuk-3': {
    nameZh: '太极三章 (三章)',
    requiredBeltLabelZh: '6级 绿带',
    requiredBeltLabelKo: '6급 초록띠',
    yeonmuseonNameZh: '太极三横演武线 (王字形)',
    yeonmuseonNameKo: '태극 3선 연무선 (王자형)',
    philosophyZh:
      '离卦（☲）象征烈火与旭日，炽热光明而敏捷果敢。太极三章首次引入三七步（后弓步）、刀手击颈与高速连续双冲拳。',
    philosophyKo:
      '리(☲)는 불과 태양의 열정과 밝음을 상징합니다. 태극 3장은 뒷굽이, 손날 목치기, 두번지르기를 도입해 민첩성을 기릅니다.',
    summaryZh:
      '20动绿带核心品势，掌握三七步单刀手外格挡、刀手击颈、连续双冲拳及下格挡反击连招（第20动气合）。',
    summaryKo:
      '뒷굽이 한손날 바깥막기, 손날 목치기, 몸통 두번지르기 및 아래막기·지르기 연계를 수련하는 20동작 품새(20동작 기합).',
    judgeFocusZh: [
      '第7、9动三七步严格保持后70%/前30%重心比例与双脚L型对齐。',
      '第2、4、14、16动连续双冲拳节奏干脆「嗒-嗒」不拖泥带水。',
      '第5、6动刀手击颈时，辅助开掌务必护于心窝前方。',
      '第17–20动下格挡与逆冲拳清晰分拍，发力凌厉。',
    ],
    judgeFocusKo: [
      '7·9동작 뒷굽이에서 70:30 체중 배분과 L자 정렬을 정확히 유지하세요.',
      '2·4·14·16동작 두번지르기를 경쾌한 2박자 스냅으로 구분하세요.',
      '5·6동작 손날 목치기 시 반대 편손으로 명치를 정확히 방어하세요.',
      '17~20동작 아래막기와 지르기의 연결 절도를 선명히 표현하세요.',
    ],
    trigram: {
      zh: '离',
      elementZh: '烈火与旭日',
      elementKo: '불과 태양',
      meaningZh: '温暖光明、锐意进取与如火般迅疾的爆发力。',
      meaningKo: '뜨거운 열정, 밝은 지혜, 활발하고 민첩한 움직임.',
    },
  },
  'taegeuk-4': {
    nameZh: '太极四章 (四章)',
    requiredBeltLabelZh: '5级 绿蓝带',
    requiredBeltLabelKo: '5급 초록파랑띠',
    yeonmuseonNameZh: '太极三横演武线 (王字形)',
    yeonmuseonNameKo: '태극 3선 연무선 (王자형)',
    philosophyZh:
      '震卦（☳）象征惊雷，威严震撼而临危不乱。太极四章标志踏入中级进阶，涵盖双刀手格挡、竖贯手、燕形击颈与连续行进侧踢。',
    philosophyKo:
      '진(☳)은 천둥의 위엄과 침착한 용기를 상징합니다. 태극 4장은 손날몸통막기, 편손끝 세워찌르기, 제비품 목치기, 연속 옆차기를 익힙니다.',
    summaryZh:
      '20动中阶里程碑品势，重点锤炼双刀手中格挡、竖贯手突刺、燕形击颈、左右连续侧踢与拳背前击（第20动气合）。',
    summaryKo:
      '손날몸통막기, 편손끝 세워찌르기, 제비품 목치기, 왼·오른 연속 옆차기와 등주먹 앞치기가 핵심인 20동작 품새(20동작 기합).',
    judgeFocusZh: [
      '双刀手中格挡双手五指紧并，后护手距心窝约5厘米。',
      '第7–8动连续侧踢支撑脚充分外旋180°，足刀水平有力踹出。',
      '第5、13动燕形击颈双刀手同步定格，高挡手切忌握拳。',
      '第10、12动前踢后须主动向后撤腿还原三七步内格挡。',
    ],
    judgeFocusKo: [
      '손날몸통막기 시 손가락을 밀착하고 뒤 손날은 명치 앞 5cm를 유지하세요.',
      '7~8동작 연속 옆차기에서 축발 180° 회전과 수평 발날을 유지하세요.',
      '5·13동작 제비품 목치기 시 얼굴막기 손도 반드시 편 손날을 유지하세요.',
      '10·12동작 앞차기 후 발을 뒤로 회수해 뒷굽이 안막기로 착지하세요.',
    ],
    trigram: {
      zh: '震',
      elementZh: '惊雷与威严',
      elementKo: '우레 (천둥)',
      meaningZh: '威严果断、骤变之际仍保持镇定从容的强者之心。',
      meaningKo: '위엄과 과단성, 급변하는 상황에서도 흔들리지 않는 침착함.',
    },
  },
  'taegeuk-5': {
    nameZh: '太极五章 (五章)',
    requiredBeltLabelZh: '4级 蓝带',
    requiredBeltLabelKo: '4급 파랑띠',
    yeonmuseonNameZh: '太极三横演武线 (王字形)',
    yeonmuseonNameKo: '태극 3선 연무선 (王자형)',
    philosophyZh:
      '巽卦（☴）象征风：轻柔如微风、骤起如飓风。太极五章将沉稳铁锤下砸与横摆肘击、侧踢同步侧冲拳及后交叉步气合融于一体。',
    philosophyKo:
      '선(☴)은 부드러움과 강렬함을 겸비한 바람을 상징합니다. 메주먹 내려치기, 팔굽치기, 옆차기·옆지르기 동시동작, 뒤꼬아서기 기합을 수련합니다.',
    summaryZh:
      '20动蓝带核心品势，首次引入左/右站姿铁锤下砸、横摆肘击、肘标靶击与第20动跃入后交叉步拳背气合。',
    summaryKo:
      '왼·오른서기 메주먹 내려치기, 팔굽 돌려치기·표적치기, 뒤꼬아서기 등주먹 기합으로 이어지는 20동작 품새(20동작 기합).',
    judgeFocusZh: [
      '第2、4动前脚干脆抽回成左/右站姿（两脚90°），铁锤垂直沉砸。',
      '第16、18动侧踢必须与同侧侧冲拳完全同步展开，随后落地肘击掌标靶。',
      '第20动前踢跃入后交叉步重心下沉稳健，拳背疾击人中同步气合！',
      '清晰呈现沉稳铁锤与迅疾连续肘击之间的风之节奏反差。',
    ],
    judgeFocusKo: [
      '2·4동작에서 앞발을 당겨 왼·오른서기를 정확히 만들고 메주먹을 내려치세요.',
      '16·18동작 옆차기와 옆지르기를 완벽히 동시에 뻗은 뒤 팔굽 표적치기로 착지하세요.',
      '20동작 뒤꼬아서기 착지 균형과 등주먹 앞치기 기합을 일치시키세요.',
      '묵직한 메주먹과 경쾌한 팔굽·등주먹 사이의 완급 대비를 살리세요.',
    ],
    trigram: {
      zh: '巽',
      elementZh: '清风与疾岚',
      elementKo: '바람',
      meaningZh: '顺势而变、刚柔并济，微风与狂岚收放自如。',
      meaningKo: '미풍의 부드러움과 태풍의 위력을 자유자재로 조율하는 유연성.',
    },
  },
  'taegeuk-6': {
    nameZh: '太极六章 (六章)',
    requiredBeltLabelZh: '3级 蓝红带',
    requiredBeltLabelKo: '3급 파랑빨강띠',
    yeonmuseonNameZh: '太极三横演武线 (王字形)',
    yeonmuseonNameKo: '태극 3선 연무선 (王자형)',
    philosophyZh:
      '坎卦（☵）象征流水——柔韧适应而滴水穿石。太极六章独树一帜地将唯一气合设在全套中段第12动左横踢，并以5秒慢速下分开与后退步法彰显水之韵律。',
    philosophyKo:
      '감(☵)은 유연하면서도 바위를 뚫는 물을 상징합니다. 국기원 표준상 유일한 기합이 12동작 돌려차기에 위치하며 5초 아래헤쳐막기와 후진 방어가 특징입니다.',
    summaryZh:
      '19动高阶色带品势，引入横踢（Dollyeo-chagi）、单刀手上段拧身格挡、5秒慢速下分开、掌根格挡及第12动中段官方气合！',
    summaryKo:
      '돌려차기, 한손날 얼굴비틀어막기, 5초 아래헤쳐막기, 바탕손 막기 및 12동작 기합이 핵심인 19동작 품새.',
    judgeFocusZh: [
      '严守国技院官方规范：唯一气合在第12动左横踢（绝非第19动收尾）！',
      '第10动平行步下分开格挡用时约5秒沉稳呼气发力，展现强弱缓急。',
      '第6、12动横踢支撑脚充分外旋翻髋，以脚背水平清脆抽击。',
      '第16–19动平稳后退回归起势点，切忌上下起伏晃动。',
    ],
    judgeFocusKo: [
      '국기원 표준: 유일한 기합은 12동작 왼 돌려차기이며 19동작에는 기합하지 않습니다.',
      '10동작 나란히서기 아래헤쳐막기는 약 5초간 호흡하며 천천히 힘 있게 내립니다.',
      '6·12동작 돌려차기 시 축발 회전과 수평 발등 타격을 정확히 구현하세요.',
      '16~19동작 뒤로 물러서기 구간에서 시선과 중심 높이를 일정하게 유지하세요.',
    ],
    trigram: {
      zh: '坎',
      elementZh: '流水与恒韧',
      elementKo: '물',
      meaningZh: '如水般灵动变通、坚持不懈、柔能克刚。',
      meaningKo: '유연한 적응력과 멈추지 않는 끈기, 외유내강의 흐름.',
    },
  },
  'taegeuk-7': {
    nameZh: '太极七章 (七章)',
    requiredBeltLabelZh: '2级 红带',
    requiredBeltLabelKo: '2급 빨강띠',
    yeonmuseonNameZh: '太极三横演武线 (王字形)',
    yeonmuseonNameKo: '태극 3선 연무선 (王자형)',
    philosophyZh:
      '艮卦（☶）象征崇山——巍峨沉稳、知止有定。太极七章是红带技术集大成之作，全面引入虎步、剪刀格挡、顶膝反击、交叉下挡、月牙标靶踢与马步侧冲拳。',
    philosophyKo:
      '간(☶)은 묵직하고 부동한 산을 상징합니다. 태극 7장은 범서기, 보주먹 준비, 가위막기, 무릎치기, 표적차기, 주춤서기 옆지르기까지 집약한 빨강띠 정수 품새입니다.',
    summaryZh:
      '25动红带精华品势，集虎步、5秒抱拳聚气、连续剪刀格挡、顶膝双上勾拳、X拳下挡、击掌标靶踢与第25动马步侧冲拳气合于一身。',
    summaryKo:
      '범서기, 보주먹, 연속 가위막기, 무릎치기·제친두주먹, 엇걸어아래막기, 표적차기, 주춤서기 옆지르기 기합의 25동작 품새.',
    judgeFocusZh: [
      '虎步（Beom-seogi）后腿深屈承重90%，前脚脚跟高抬仅前脚掌轻点。',
      '第11动并步抱拳（Bojumeok）缓慢平稳上提至下颌高度历时5秒。',
      '第12–13动连续交替剪刀格挡上下两臂严格同步锁死。',
      '第21、23动月牙标靶踢清脆拍响掌心，落地沉稳扎入马步肘击！',
    ],
    judgeFocusKo: [
      '범서기에서 뒷다리 90% 체중과 앞발 뒤꿈치 들기를 정확히 유지하세요.',
      '11동작 모아서기 보주먹 준비는 약 5초간 침착하게 턱 높이까지 올리세요.',
      '12~13동작 연속 가위막기는 아래·바깥막기가 정확히 동시에 잠겨야 합니다.',
      '21·23동작 표적차기 타격음과 주춤서기 팔굽 표적치기를 강렬하게 연결하세요.',
    ],
    trigram: {
      zh: '艮',
      elementZh: '崇山与镇定',
      elementKo: '산',
      meaningZh: '巍然不动、厚重庄严，深谙进退与止戈之道。',
      meaningKo: '움직일 때와 멈출 때를 아는 산의 묵직함과 절제미.',
    },
  },
  'taegeuk-8': {
    nameZh: '太极八章 (八章)',
    requiredBeltLabelZh: '1级 红黑带 (品带)',
    requiredBeltLabelKo: '1급 품띠 (홍흑띠)',
    yeonmuseonNameZh: '太极冠冕线 (直进北向起势)',
    yeonmuseonNameKo: '태극 정면 직진 연무선',
    philosophyZh:
      '坤卦（☷）象征大地——厚德载物、色带圆满、化茧黑带。太极八章独具特色地直进正北起势，融合双飞跃前踢、单山格挡、5秒拉抓上勾拳与第19、27动双气合！',
    philosophyKo:
      '곤(☷)은 만물을 결실 맺는 대지로 유급 과정의 완성과 검은띠 도약을 상징합니다. 정면 직진 시작, 두발당성 앞차기, 외산틀막기, 19·27동작 2회 기합이 특징입니다.',
    summaryZh:
      '27动准黑带压轴巨作，囊括助力格挡、空中双飞跃前踢、单山格挡、5秒拉抓击颌拳、虎步流转与第19动/第27动双气合！',
    summaryKo:
      '거들어막기, 두발당성·뛰어앞차기, 외산틀막기, 5초 당겨턱지르기, 범서기 연계 및 19·27동작 2회 기합의 27동작 품새.',
    judgeFocusZh: [
      '第3动与第19动腾空前踢务必充分离地展现清晰滞空高度与稳健落地！',
      '第6、8动由单山格挡转入5秒慢速拉抓击颌拳，力量深沉凝练。',
      '严守双气合节点：第19动腾空跳前踢组合与第27动收官冲拳。',
      '第20–23与24–27动收尾四拍连击节奏如鼓点般紧凑分明。',
    ],
    judgeFocusKo: [
      '3동작과 19동작 뛰어앞차기의 충분한 체공 높이와 안정된 앞굽이 착지를 보여 주세요.',
      '6·8동작 외산틀막기 후 5초 느린 당겨 턱지르기의 강렬한 긴장감을 표현하세요.',
      '19동작(뛰어앞차기)과 27동작(마무리 지르기)의 2회 기합을 정확히 넣으세요.',
      '20~27동작 좌우 4연속 근접 콤보의 박자와 각도를 선명하게 유지하세요.',
    ],
    trigram: {
      zh: '坤',
      elementZh: '厚土与圆满',
      elementKo: '땅 (대지)',
      meaningZh: '纯粹阴柔厚载万物，色带功法大成并迈向黑带新章。',
      meaningKo: '유급 수련의 완성과 검은띠 1단으로 거듭나는 대지의 뿌리.',
    },
  },
  koryo: {
    nameZh: '高丽 (黑带一段)',
    requiredBeltLabelZh: '黑带一段 (初段)',
    requiredBeltLabelKo: '1단 초단 (검은띠)',
    yeonmuseonNameZh: '「士」字形演武线 (先辈士人)',
    yeonmuseonNameKo: '士(선비 사) 자 연무선',
    philosophyZh:
      '取名于孕育「Korea」之名的高丽王朝，弘扬文武兼修、浩然刚直的先辈（Seonbi）精神。演武线勾勒「士」字，将通推聚气、低高双侧踢与虎口击喉凝练成有段者第一里程碑。',
    philosophyKo:
      '고려 왕조와 강직한 선비 정신을 계승한 1단 품새입니다. 士 자 연무선을 따라 통밀기 준비, 거듭 옆차기, 아귀손 칼재비를 펼칩니다.',
    summaryZh:
      '30动黑带一段旗舰品势，以通推准备开篇，集低高连贯双侧踢、虎口击喉、压膝破膝、低仰贯手与8秒慢拉铁锤于一身（第16、30动气合）。',
    summaryKo:
      '통밀기 준비, 거듭 옆차기, 아귀손 칼재비, 무릎꺾기, 아래 편손끝, 8초 느린 메주먹 및 16·30동작 기합의 30동작 1단 품새.',
    judgeFocusZh: [
      '开场以约5秒沉静通推准备（Tongmilgi）聚气凝神展现黑带气场。',
      '第2、5动低高双侧踢须不落地连续踹出膝高接面高两脚，清晰分明！',
      '第28动并步低铁锤慢拉足8秒，静极生动引爆最终收官连击。',
      '在第16动马步侧标靶拳与第30动虎口击喉爆发洪亮黑带气合。',
    ],
    judgeFocusKo: [
      '5초간 호흡을 가다듬는 통밀기 준비로 유단자의 기품을 세우세요.',
      '2·5동작 거듭 옆차기는 발을 내리지 않고 하단→상단 높이 차이를 선명히 차세요.',
      '28동작 모아서기 메주먹 아래 표적치기를 약 8초간 깊은 호흡으로 당기세요.',
      '16동작과 마지막 30동작 아귀손 칼재비에서 강렬한 유단자 기합을 터뜨리세요.',
    ],
  },
  keumgang: {
    nameZh: '金刚 (黑带二段)',
    requiredBeltLabelZh: '黑带二段 (二段)',
    requiredBeltLabelKo: '2단 이단 (검은띠)',
    yeonmuseonNameZh: '「山」字形演武线 (金刚山)',
    yeonmuseonNameKo: '山(뫼 산) 자 연무선',
    philosophyZh:
      '「金刚」意为金刚石般坚不可摧，并致敬壮丽金刚山。演武线如巍峨「山」字，将5秒单腿鹤立平衡与震地山字挡、360°疾转大门轴融为刚柔绝唱。',
    philosophyKo:
      '깨지지 않는 금강석과 금강산의 위엄을 형상화한 2단 품새입니다. 山 자 연무선 위에서 학다리서기 금강막기, 360° 큰돌쩌귀, 발구르기 산틀막기를 수행합니다.',
    summaryZh:
      '27动黑带二段巨作，展现鹤立步金刚格挡、360°旋转大门轴、震地马步双山挡与肘标靶收官（第13、27动气合）。',
    summaryKo:
      '학다리서기 금강막기, 360° 회전 큰돌쩌귀, 발구르기 산틀막기, 13·27동작 기합으로 구성된 27동작 2단 품새.',
    judgeFocusZh: [
      '鹤立步（Hakdari-seogi）静立5秒纹丝不动，抬脚紧贴支撑膝内侧。',
      '连续三次360°旋转大门轴须中轴垂直流畅落地，切忌跳步摇晃。',
      '马步双山挡（Santeul-makgi）配合清脆响亮踏地发声彰显山岳厚重。',
      '第13动与第27动双气合干脆威严。',
    ],
    judgeFocusKo: [
      '학다리서기 5초 정지 시 발목 흔들림 없이 중심축을 수직으로 고정하세요.',
      '360° 큰돌쩌귀 회전 후 주춤서기 착지가 흐트러지지 않게 제어하세요.',
      '산틀막기와 동시에 힘 있는 발구르기로 산의 묵직함을 표현하세요.',
      '13동작과 27동작 기합을 위엄 있게 마무리하세요.',
    ],
  },
  taebaek: {
    nameZh: '太白 (黑带三段)',
    requiredBeltLabelZh: '黑带三段 (教范)',
    requiredBeltLabelKo: '3단 삼단 (교범)',
    yeonmuseonNameZh: '「工」字形演武线 (贯通天地)',
    yeonmuseonNameKo: '工(장인 공 / 천지연결) 자 연무선',
    philosophyZh:
      '取名于朝鲜民族发祥圣山太白山（白头山），弘扬「弘益人间」之博大胸怀。演武线「工」字连通苍天与大地，动作轻盈迅疾如行云流水。',
    philosophyKo:
      '홍익인간 이념과 성산 태백에서 유래한 3단 품새입니다. 하늘과 땅을 잇는 工 자 연무선을 따라 민첩하고 정교한 동작을 펼칩니다.',
    summaryZh:
      '26动黑带三段品势，融合虎步双刀手下分开、燕形击颈、金刚中格挡、剪刀挡、侧踢与击掌标靶踢（第12、26动气合）。',
    summaryKo:
      '범서기 손날 아래헤쳐막기, 제비품 목치기, 금강 몸통막기, 가위막기, 표적차기 및 12·26동작 기합의 26동작 3단 품새.',
    judgeFocusZh: [
      '全套凸显轻盈灵动的步法转换与迅捷爆发速度。',
      '横向「工」字翼清晰锁紧金刚中格挡接拉抓击颌与侧冲拳。',
      '收官前第25动标靶踢击掌清脆响亮，紧接肘标靶击与第26动气合。',
      '精准把握第12动与第26动双气合节点。',
    ],
    judgeFocusKo: [
      '가볍고 민첩한 스텝 전환과 절도 있는 스피드 대비를 살리세요.',
      '금강 몸통막기 후 당겨 턱지르기·옆지르기 연결을 매끄럽게 이어가세요.',
      '25동작 표적차기와 팔굽 표적치기 후 26동작 마무리 기합을 정확히 완수하세요.',
      '12동작과 26동작의 2회 기합을 분명히 표현하세요.',
    ],
  },
  pyongwon: {
    nameZh: '平原 (黑带四段)',
    requiredBeltLabelZh: '黑带四段 (国际师范)',
    requiredBeltLabelKo: '4단 사범',
    yeonmuseonNameZh: '「一」字广袤地平线演武线',
    yeonmuseonNameKo: '一(일직선 평원) 연무선',
    philosophyZh:
      '「平原」意为广袤无垠的大平原，是孕育人类和平生活的母源。纯一字横向演武线彰显国际师范的宏阔胸怀与动静自如。',
    philosophyKo:
      '광활한 평원과 평화를 상징하는 4단 사범 품새입니다. 일직선(一) 연무선 위에서 여유와 폭발력의 조화를 구현합니다.',
    summaryZh:
      '21动黑带四段官方全动数品势，沿东西一字地平线完整演绎通推聚气、上升肘击、转身侧踢、双肘横击（멍에치기）、鹤立金刚挡及第10、21动双气合。',
    summaryKo:
      '국기원 공식 21동작 전체 시퀀스(4단 사범) — 통밀기, 팔굽 올려치기, 뒤돌아 옆차기, 멍에치기, 학다리 금강막기 및 10·21동작 기합.',
    judgeFocusZh: [
      '沿东西单一直线演武线（一）严守横向精准对齐。',
      '鹤立步从容定格后瞬间转为疾风侧踢与肘标靶击。',
      '双肘横击（멍에치기）与展臂山字挡展现四段国际师范「静中动」威仪。',
      '严守第10动踏地拳背击与第21动收官双肘横击双气合！',
    ],
    judgeFocusKo: [
      '동서 일직선(一) 연무선을 벗어나지 않고 정확히 정렬하세요.',
      '학다리서기의 고요한 균형에서 폭발적 옆차기로 매끄럽게 전환하세요.',
      '멍에치기와 헤쳐 산틀막기에서 4단 사범의 정중동 기품을 표현하세요.',
      '10동작 발구르기 등주먹과 21동작 마무리 기합을 정확히 완수하세요.',
    ],
  },
  sipjin: {
    nameZh: '十进 (黑带五段)',
    requiredBeltLabelZh: '黑带五段 (资深师范)',
    requiredBeltLabelKo: '5단 오단',
    yeonmuseonNameZh: '「十」字四方演武线',
    yeonmuseonNameKo: '十(열 십) 자 연무선',
    philosophyZh:
      '源自十进制无穷递增与韩国传统「十长生」长寿哲学。「十」字演武线由稳固中轴向东南西北四方有序辐射。',
    philosophyKo:
      '십장생과 십진법의 무한한 질서를 담은 5단 품새입니다. 十 자 연무선으로 사방의 균형과 확장을 표현합니다.',
    summaryZh:
      '28动黑带五段官方全动数品势，沿「十」字轴心完整串联黄牛挡、掌助外格挡、展臂山字挡、慢速推岩势（바위밀기）及第15、28动双气合。',
    summaryKo:
      '국기원 공식 28동작 전체 시퀀스(5단) — 황소막기, 손바닥 거들어 바깥막기, 헤쳐 산틀막기, 바위밀기 및 15·28동작 기합.',
    judgeFocusZh: [
      '严守「十」字四个90°正方向切转，中心交汇点精准如一。',
      '黄牛挡与三段慢速推岩势（바위밀기）须配合深沉丹田呼吸体现重厚张力。',
      '高速双冲拳、交叉步侧冲拳与慢速推岩形成鲜明强弱缓急反差。',
      '在第15动仰拳双上勾击与第28动收官冲拳爆发洪亮五段气合。',
    ],
    judgeFocusKo: [
      '十 자 4방위 90° 전환과 중앙 교차점 정렬을 정밀하게 유지하세요.',
      '황소막기와 바위밀기에서 깊은 호흡과 묵직한 근육 긴장을 유지하세요.',
      '빠른 두번지르기·앞차기와 느린 바위밀기의 뚜렷한 완급 대비를 살리세요.',
      '15동작과 28동작 마무리 기합을 힘차게 완성하세요.',
    ],
  },
  jitae: {
    nameZh: '地太 (黑带六段)',
    requiredBeltLabelZh: '黑带六段 (高段师范)',
    requiredBeltLabelKo: '6단 육단',
    yeonmuseonNameZh: '「ㅗ」字足踏厚土演武线',
    yeonmuseonNameKo: 'ㅗ(대지 기상) 자 연무선',
    philosophyZh:
      '「地太」描绘人双足稳踏大地、仰望苍穹的生生不息之态。演武线呈「ㅗ」形，先扎稳厚重土地基线再昂扬向天攀升。',
    philosophyKo:
      '두 발로 땅을 굳건히 딛고 하늘을 우러르는 인간의 삶을 형상화한 6단 품새입니다.',
    summaryZh:
      '28动黑带六段官方全动数品势，完整呈现「ㅗ」字大地基线攻防、直冲苍穹连踢、黄牛挡、鹤立金刚挡、推岩缓行及第14、28动双气合。',
    summaryKo:
      '국기원 공식 28동작 전체 시퀀스(6단) — ㅗ 자 대지선 방어, 수직 전진 앞차기·옆차기, 황소막기, 학다리 금강막기 및 14·28동작 기합.',
    judgeFocusZh: [
      '下横大地基线扎根深厚，转入中竖上升段时昂扬舒展。',
      '兼具慢速鹤立金刚挡、推岩势的沉静与高侧踢的破空锐气。',
      '严守第14动前踢双冲拳与第28动收官上段冲拳双气合节点。',
    ],
    judgeFocusKo: [
      '하단 대지선에서 깊게 뿌리내린 뒤 중앙 수직선으로 힘차게 뻗어 오르세요.',
      '학다리 금강막기·바위밀기의 정적 안정감과 높은 옆차기의 기상을 대비하세요.',
      '14동작과 28동작 마무리 기합을 흔들림 없이 완성하세요.',
    ],
  },
  chonkwon: {
    nameZh: '天拳 (黑带七段)',
    requiredBeltLabelZh: '黑带七段 (高段大师)',
    requiredBeltLabelKo: '7단 칠단',
    yeonmuseonNameZh: '「ㅜ」字苍天垂光演武线',
    yeonmuseonNameKo: 'ㅜ(하늘의 권능) 자 연무선',
    philosophyZh:
      '「天拳」寓意苍天伟力与万物法则，倡导「知行合一」。演武线呈「ㅜ」形，以大鹏展翅（날개펴기）圆弧开启高段化境。',
    philosophyKo:
      '하늘의 큰 권능과 지행일치(知行合一)를 상징하는 7단 품새로 날개펴기와 우아한 곡선·회전 발차기가 특징입니다.',
    summaryZh:
      '27动黑带七段官方全动数品势，以大鹏展翅（날개펴기）启幕，涵盖跃升拳（솟음지르기）、腾空侧踢、转身背踢、左右推泰山（태산밀기）及第13、27动双气合。',
    summaryKo:
      '국기원 공식 27동작 전체 시퀀스(7단) — 날개펴기, 솟음지르기, 뛰어 옆차기, 회전 뒤차기, 좌우 태산밀기 및 13·27동작 기합.',
    judgeFocusZh: [
      '开场大鹏展翅（날개펴기）画弧大气舒展，尽显苍穹宏阔气韵。',
      '天幕横线上的横踢、腾空侧踢与转身背踢轻灵飘逸、落地无声。',
      '收官前第25–26动双侧虎步推泰山（태산밀기）沉稳厚重，接第27动终极气合！',
    ],
    judgeFocusKo: [
      '날개펴기의 크고 유려한 곡선으로 하늘의 광활함을 표현하세요.',
      '상단 수평선에서 돌려차기·뛰어 옆차기·뒤차기를 가볍고 정확히 연결하세요.',
      '25~26동작 범서기 태산밀기의 묵직한 호흡 후 27동작 마무리 기합을 완성하세요.',
    ],
  },
  hansoo: {
    nameZh: '汉水 (黑带八段)',
    requiredBeltLabelZh: '黑带八段 (大宗师)',
    requiredBeltLabelKo: '8단 팔단',
    yeonmuseonNameZh: '「水」字江海演武线',
    yeonmuseonNameKo: '水(물 수) 자 연무선',
    philosophyZh:
      '「汉水」意为浩瀚大水——滋养万物的生命之源。演武线勾勒汉字「水」，讲究蓄力而不耗力，柔韧连绵间迸发奔涌怒涛之力。',
    philosophyKo:
      '만물을 기르는 큰 물을 뜻하는 8단 품새입니다. 水 자 연무선 위에서 힘을 소모하지 않고 축적하는 물의 이치를 구현합니다.',
    summaryZh:
      '27动黑带八段官方全动数品势，沿「水」字中轴与四条斜向支流完整演绎刀手背中分开、靠步双上勾、鹤立小门轴（작은돌쩌귀）、侧踢燕形击颈及第15、27动双气合。',
    summaryKo:
      '국기원 공식 27동작 전체 시퀀스(8단) — 손날등 헤쳐막기, 곁다리서기, 학다리 작은돌쩌귀, 옆차기·제비품 및 15·27동작 기합.',
    judgeFocusZh: [
      '动作之间如水流般绵延不断，绝无生硬割裂停顿。',
      '鹤立步小门轴（작은돌쩌귀）蓄势静定，随即化作斜向急流侧踢与交叉拳背！',
      '精准把握第15动斜向侧踢燕形击颈与第27动潮涌双冲拳双气合。',
    ],
    judgeFocusKo: [
      '물 흐르듯 끊어짐 없는 자연스러운 연결 리듬을 유지하세요.',
      '학다리 작은돌쩌귀의 고요한 축력에서 대각선 옆차기·제비품으로 폭발하세요.',
      '15동작과 27동작 마무리 기합을 대사범의 품격으로 완성하세요.',
    ],
  },
  ilyeo: {
    nameZh: '一如 (黑带九段·终极)',
    requiredBeltLabelZh: '黑带九段 (至尊大宗师)',
    requiredBeltLabelKo: '9단 대사범 (최고 단)',
    yeonmuseonNameZh: '「卍」字宇宙合一演武线',
    yeonmuseonNameKo: '卍(만 자 / 일여) 연무선',
    philosophyZh:
      '渊源于新罗高僧元晓大师「一如」禅理——身心无二、物我合一的至高武道圆满境界。演武线呈神圣「卍」轮，圆满国技院全部17套官方品势！',
    philosophyKo:
      '원효대사의 일여(一如) 사상을 담아 몸과 마음, 우주가 하나 되는 9단 최고 품새입니다. 卍 자 연무선으로 17개 국기원 품새의 정점을 완성합니다.',
    summaryZh:
      '23动黑带九段官方全动数至高品势，沿「卍」字四象法轮完整演绎抱拳禅定、左右九段专属腘窝立（오금서기）贯手、交叉拳上格挡、双腾空侧踢及第12、23动双气合！',
    summaryKo:
      '국기원 공식 23동작 전체 시퀀스(9단 최고 품새) — 보주먹 명상, 좌우 오금서기 찌르기, 엇걸어 얼굴막기, 뛰어 옆차기 및 12·23동작 기합.',
    judgeFocusZh: [
      '返璞归真、去执忘我，在澄明沉静中展现举重若轻的至高宗师修为。',
      '两次九段专属腘窝立（오금서기）单腿贯手纹丝不动，动静如一。',
      '收官连环前踢接腾空侧踢与交叉拳上格挡轻灵超脱，归于中心一如合掌！',
    ],
    judgeFocusKo: [
      '군더더기 없는 무아의 고요함 속에서 최고 대사범의 품격을 구현하세요.',
      '9단 고유 좌우 오금서기 편손끝 찌르기에서 완벽한 정적 균형을 유지하세요.',
      '앞차기·뛰어 옆차기·엇걸어 얼굴막기 연계 후 중앙 보주먹 일여로 12·23동작 기합을 완성하세요.',
    ],
  },
};

const STANCE_ZH: Record<string, string> = {
  'charyeot-seogi': '立正步',
  'naranhi-seogi': '平行准备步',
  'moa-seogi': '并步',
  'ap-seogi': '前行步',
  'ap-kubi': '前弓步',
  'dwit-kubi': '三七步',
  'juchum-seogi': '马步',
  'beom-seogi': '虎步',
  'hakdari-seogi': '鹤立步',
  'kkoa-seogi': '交叉步',
  'wen-seogi': '左站姿',
  'oreun-seogi': '右站姿',
  'pyeonhi-seogi': '稍息步',
  'gyeotdari-seogi': '靠步',
  'ogeum-seogi': '腘窝立 (九段鹤立)',
};

const TECHNIQUE_ZH: Record<string, string> = {
  'arae-makgi': '下格挡',
  'momtong-makgi': '中段格挡',
  'momtong-an-makgi': '中段内格挡',
  'momtong-bakkat-makgi': '中段外格挡',
  'olgul-makgi': '上格挡',
  'olgul-bakkat-makgi': '上段外格挡',
  'sonnal-momtong-makgi': '双刀手中格挡',
  'sonnal-arae-makgi': '双刀手下格挡',
  'hansonnal-momtong-bakkat-makgi': '单刀手中外格挡',
  'hansonnal-olgul-biteureo-makgi': '单刀手上段拧身格挡',
  'batangson-momtong-makgi': '掌根中格挡',
  'batangson-geodeureo-makgi': '助力掌根格挡',
  'geodeureo-momtong-makgi': '助力中格挡',
  'geodeureo-arae-makgi': '助力下格挡',
  'arae-hechyeo-makgi': '下分开格挡',
  'momtong-hechyeo-makgi': '中分开格挡',
  'gawi-makgi': '剪刀格挡',
  'otgeoreo-arae-makgi': '交叉拳下格挡',
  'wesanteul-makgi': '单山格挡',
  'keumgang-makgi': '金刚格挡',
  'keumgang-momtong-makgi': '金刚中格挡',
  'santeul-makgi': '双山格挡',
  'sonnal-arae-hechyeo-makgi': '刀手下分开格挡',
  tongmilgi: '通推聚气势',
  'hechyeo-santeul-makgi': '展臂山字格挡',
  'hwangso-makgi': '黄牛护头格挡',
  'bawi-milgi': '推岩聚力势',
  'sonbadak-geodeureo-makgi': '掌助外格挡',
  'nalgae-pyeogi': '大鹏展翅势',
  'taesan-milgi': '推泰山势',
  'sonnal-deung-hechyeo-makgi': '刀手背中分开格挡',
  'jageun-doltzeogi': '小门轴格挡',
  'otgeoreo-olgul-makgi': '交叉拳上格挡',
  'momtong-jireugi': '中段直冲拳',
  'olgul-jireugi': '上段冲拳',
  'dubeon-momtong-jireugi': '连续双冲拳',
  'yeop-jireugi': '侧冲拳',
  'danggyeo-teok-jireugi': '拉抓上勾击颌拳',
  'jechin-dujumeok-jireugi': '仰拳双上勾击',
  'pyeonsonkkeut-sewo-jireugi': '竖贯手突刺',
  'pyeonsonkkeut-arae-jireugi': '低仰贯手突刺',
  'sosum-jireugi': '跃升上冲拳',
  'sonnal-mok-chigi': '刀手击颈',
  'jebipoom-mok-chigi': '燕形击颈',
  'deungjumeok-ap-chigi': '拳背前击',
  'deungjumeok-bakkat-chigi': '拳背外击',
  'mejumeok-naeryeo-chigi': '铁锤下砸',
  'palkup-dollyeo-chigi': '横摆肘击',
  'palkup-pyojeok-chigi': '肘击掌标靶',
  'palkup-yeop-chigi': '侧顶肘击',
  'palkup-ollyeo-chigi': '上升上挑肘击',
  'meongye-chigi': '双肘横击 (멍에치기)',
  'mureup-chigi': '上顶膝击',
  'agwison-kaljaebi': '虎口击喉',
  'keun-doltzeogi': '大门轴推拉',
  'bojumeok-junbi': '抱拳禅定势',
  'ap-chagi': '前踢',
  'dollyeo-chagi': '横踢',
  'yeop-chagi': '侧踢',
  'geodeup-yeop-chagi': '低高连续双侧踢',
  'dubal-dangsang-ap-chagi': '双飞跃前踢',
  'pyojeok-chagi': '月牙击掌标靶踢',
  'dwit-chagi': '转身背踢 (后踢)',
  'twieo-yeop-chagi': '腾空侧踢',
};

const TECHNIQUE_KO: Record<string, string> = {
  'arae-makgi': '아래막기',
  'momtong-makgi': '몸통막기',
  'momtong-an-makgi': '몸통안막기',
  'momtong-bakkat-makgi': '몸통바깥막기',
  'olgul-makgi': '얼굴막기',
  'olgul-bakkat-makgi': '얼굴바깥막기',
  'sonnal-momtong-makgi': '손날 몸통막기',
  'sonnal-arae-makgi': '손날 아래막기',
  'hansonnal-momtong-bakkat-makgi': '한손날 몸통바깥막기',
  'hansonnal-olgul-biteureo-makgi': '한손날 얼굴비틀어막기',
  'batangson-momtong-makgi': '바탕손 몸통막기',
  'batangson-geodeureo-makgi': '바탕손 거들어막기',
  'geodeureo-momtong-makgi': '거들어 몸통막기',
  'geodeureo-arae-makgi': '거들어 아래막기',
  'arae-hechyeo-makgi': '아래 헤쳐막기',
  'momtong-hechyeo-makgi': '몸통 헤쳐막기',
  'gawi-makgi': '가위막기',
  'otgeoreo-arae-makgi': '엇걸어 아래막기',
  'wesanteul-makgi': '외산틀막기',
  'keumgang-makgi': '금강막기',
  'keumgang-momtong-makgi': '금강 몸통막기',
  'santeul-makgi': '산틀막기',
  'sonnal-arae-hechyeo-makgi': '손날 아래헤쳐막기',
  tongmilgi: '통밀기',
  'hechyeo-santeul-makgi': '헤쳐 산틀막기',
  'hwangso-makgi': '황소막기',
  'bawi-milgi': '바위밀기',
  'sonbadak-geodeureo-makgi': '손바닥 거들어 바깥막기',
  'nalgae-pyeogi': '날개펴기',
  'taesan-milgi': '태산밀기',
  'sonnal-deung-hechyeo-makgi': '손날등 몸통헤쳐막기',
  'jageun-doltzeogi': '작은돌쩌귀',
  'otgeoreo-olgul-makgi': '엇걸어 얼굴막기',
  'momtong-jireugi': '몸통지르기',
  'olgul-jireugi': '얼굴지르기',
  'dubeon-momtong-jireugi': '몸통 두번지르기',
  'yeop-jireugi': '옆지르기',
  'danggyeo-teok-jireugi': '당겨 턱지르기',
  'jechin-dujumeok-jireugi': '제친 두주먹 지르기',
  'pyeonsonkkeut-sewo-jireugi': '편손끝 세워찌르기',
  'pyeonsonkkeut-arae-jireugi': '편손끝 아래제쳐찌르기',
  'sosum-jireugi': '솟음지르기',
  'sonnal-mok-chigi': '손날 목치기',
  'jebipoom-mok-chigi': '제비품 목치기',
  'deungjumeok-ap-chigi': '등주먹 앞치기',
  'deungjumeok-bakkat-chigi': '등주먹 바깥치기',
  'mejumeok-naeryeo-chigi': '메주먹 내려치기',
  'palkup-dollyeo-chigi': '팔굽 돌려치기',
  'palkup-pyojeok-chigi': '팔굽 표적치기',
  'palkup-yeop-chigi': '팔굽 옆치기',
  'palkup-ollyeo-chigi': '팔굽 올려치기',
  'meongye-chigi': '멍에치기',
  'mureup-chigi': '무릎치기',
  'agwison-kaljaebi': '아귀손 칼재비',
  'keun-doltzeogi': '큰돌쩌귀',
  'bojumeok-junbi': '보주먹 준비',
  'ap-chagi': '앞차기',
  'dollyeo-chagi': '돌려차기',
  'yeop-chagi': '옆차기',
  'geodeup-yeop-chagi': '거듭 옆차기',
  'dubal-dangsang-ap-chagi': '두발당성 앞차기',
  'pyojeok-chagi': '표적차기',
  'dwit-chagi': '뒤차기',
  'twieo-yeop-chagi': '뛰어 옆차기',
};

const STANCE_CUE_ZH: Record<string, string> = {
  'ap-seogi': '保持一自然步长（约3脚长）、两脚内距一拳宽、重心前后均衡。',
  'ap-kubi': '步长4.5脚长，前膝垂对脚尖，后腿完全蹬直且后脚外展30°不抬跟。',
  'dwit-kubi': '后腿深屈承载70%重心、前腿30%，双脚跟对齐呈标准90°L型。',
  'juchum-seogi': '双脚平行开立两肩宽、沉髋坐胯、双膝外撑脊柱端直。',
  'beom-seogi': '约90%重心压于弯曲后腿，前脚脚跟高抬仅前脚掌虚点地面。',
  'hakdari-seogi': '单支撑腿微屈稳立不晃，抬起脚足底紧贴支撑腿膝窝内侧。',
  'kkoa-seogi': '双膝紧贴下沉缓冲落地冲力，交叉脚前脚掌点地抬跟。',
  'moa-seogi': '双脚从脚尖至脚跟内侧完全并拢，立腰凝神控制深长呼吸。',
  'naranhi-seogi': '双脚内缘平行间距一脚长，双肩沉松气沉丹田。',
  'wen-seogi': '前脚撤回紧凑成一脚长90°自然站姿，上身稳健居中。',
  'oreun-seogi': '前脚撤回紧凑成一脚长90°自然站姿，上身稳健居中。',
  'ogeum-seogi': '单腿独立稳住中轴，抬起脚收扣于支撑膝后腘窝彰显九段静定。',
  'gyeotdari-seogi': '主力腿微屈承重85%，辅助脚脚尖轻点主力脚内侧呈紧凑靠步。',
};

const STANCE_CUE_KO: Record<string, string> = {
  'ap-seogi': '자연스러운 한 걸음(약 3족장), 양발 폭 주먹 하나로 50:50 균형을 유지하세요.',
  'ap-kubi': '4.5족장 보폭, 앞무릎 수직 굽힘, 뒷무릎 완전 신전 및 뒷발 30° 밀착을 지키세요.',
  'dwit-kubi': '뒷다리 70%·앞다리 30% 체중 배분과 양발 뒤꿈치 L자(90°) 정렬을 유지하세요.',
  'juchum-seogi': '양발 평행 두 어깨너비, 골반을 낮추고 상체를 수직으로 세우세요.',
  'beom-seogi': '뒷다리에 약 90% 체중을 싣고 앞발 뒤꿈치를 높게 들어 앞축만 접지하세요.',
  'hakdari-seogi': '디딤발 흔들림 없이 들어 올린 발바닥을 무릎 안쪽에 단단히 밀착하세요.',
  'kkoa-seogi': '양 무릎을 밀착해 낮게 착지하고 교차 발 뒤꿈치를 들어 균형을 잡으세요.',
  'moa-seogi': '양발 안쪽을 완전히 붙이고 호흡과 시선을 정면 중심으로 모으세요.',
  'naranhi-seogi': '양발을 한 족장 간격으로 평행하게 두고 어깨 힘을 빼세요.',
  'wen-seogi': '앞발을 당겨 한 족장 간격 90° 자연 서기를 깔끔하게 완성하세요.',
  'oreun-seogi': '앞발을 당겨 한 족장 간격 90° 자연 서기를 깔끔하게 완성하세요.',
  'ogeum-seogi': '외발 중심축을 굳건히 세우고 발을 오금에 안정적으로 접어 붙이세요.',
  'gyeotdari-seogi': '주 디딤발에 85% 체중을 싣고 보조발 앞축을 안쪽에 가볍게 붙이세요.',
};

function dirLabelZh(deg: number): string {
  if (deg === 0) return '正北(12点方向)';
  if (deg === 90) return '正东(3点方向)';
  if (deg === 180) return '正南(6点方向)';
  if (deg === 270) return '正西(9点方向)';
  if (deg === 45) return '东北斜向';
  if (deg === 135) return '东南斜向';
  if (deg === 225) return '西南斜向';
  if (deg === 315) return '西北斜向';
  return `${deg}°方向`;
}

function dirLabelKo(deg: number): string {
  if (deg === 0) return '정면(12시 방향)';
  if (deg === 90) return '오른쪽(3시 방향)';
  if (deg === 180) return '후면(6시 방향)';
  if (deg === 270) return '왼쪽(9시 방향)';
  if (deg === 45) return '우측 전방 사선';
  if (deg === 135) return '우측 후방 사선';
  if (deg === 225) return '좌측 후방 사선';
  if (deg === 315) return '좌측 전방 사선';
  return `${deg}° 방향`;
}

function sidePrefixZh(textEn: string, textKo: string, fallback: 'left' | 'right' | 'both'): string {
  const lower = textEn.toLowerCase();
  if (lower.startsWith('left ') || textKo.startsWith('왼 ')) return '左';
  if (lower.startsWith('right ') || textKo.startsWith('오른 ')) return '右';
  if (lower.includes('back cross') || textKo.includes('뒤꼬아')) return '后';
  if (lower.includes('front cross') || textKo.includes('앞꼬아')) return '前';
  if (fallback === 'left') return '左';
  if (fallback === 'right') return '右';
  return '';
}

function localizeStep(step: PoomsaeStep): PoomsaeStep {
  const baseStanceZh = STANCE_ZH[step.stanceId] ?? step.stanceEn;
  const stPrefix = sidePrefixZh(step.stanceEn, step.stanceKo, 'both');
  const needsStPrefix =
    stPrefix &&
    !baseStanceZh.startsWith(stPrefix) &&
    step.stanceId !== 'juchum-seogi' &&
    step.stanceId !== 'moa-seogi' &&
    step.stanceId !== 'naranhi-seogi';
  const stanceZh =
    (needsStPrefix ? `${stPrefix}${baseStanceZh}` : baseStanceZh) +
    (step.stanceEn.includes('360°')
      ? '（360°旋转）'
      : step.stanceEn.includes('Stomp')
        ? '（踏地发声）'
        : step.stanceEn.includes('Stepping Back')
          ? '（后退步）'
          : '');

  const baseTechZh = TECHNIQUE_ZH[step.techniqueId] ?? step.techniqueEn;
  const techPrefix =
    step.handOrFoot === 'left'
      ? '左'
      : step.handOrFoot === 'right'
        ? '右'
        : '';
  const addTechSide =
    techPrefix &&
    !baseTechZh.startsWith('双') &&
    !baseTechZh.startsWith('连续') &&
    !baseTechZh.startsWith('燕形') &&
    !baseTechZh.startsWith('剪刀') &&
    !baseTechZh.startsWith('交叉') &&
    !baseTechZh.startsWith('金刚') &&
    !baseTechZh.startsWith('单山') &&
    !baseTechZh.startsWith('通推') &&
    !baseTechZh.startsWith('抱拳') &&
    !baseTechZh.startsWith('大门轴') &&
    !baseTechZh.startsWith('小门轴') &&
    !baseTechZh.startsWith('展臂') &&
    !baseTechZh.startsWith('黄牛') &&
    !baseTechZh.startsWith('推岩') &&
    !baseTechZh.startsWith('推泰山') &&
    !baseTechZh.startsWith('大鹏');

  const secondaryTechniqueZh = step.secondaryTechniqueId
    ? TECHNIQUE_ZH[step.secondaryTechniqueId] ?? step.secondaryTechniqueEn
    : undefined;
  const secondaryTechniqueKo = step.secondaryTechniqueId
    ? TECHNIQUE_KO[step.secondaryTechniqueId] ?? step.secondaryTechniqueEn
    : undefined;

  let techniqueZh = addTechSide ? `${techPrefix}${baseTechZh}` : baseTechZh;
  if (secondaryTechniqueZh) {
    techniqueZh = `${techniqueZh} 接 ${secondaryTechniqueZh}`;
  }
  if (step.tempo === 'slow') {
    techniqueZh = `${techniqueZh}（慢速聚力）`;
  }
  if (step.isKihap) {
    techniqueZh = `${techniqueZh}（气合!）`;
  }

  const targetZoneZh =
    step.targetZone === 'high'
      ? '上段（面部/颈部）'
      : step.targetZone === 'middle'
        ? '中段（心窝/躯干）'
        : step.targetZone === 'low'
          ? '下段（小腹/腿前）'
          : '中轴平衡';

  const targetZoneKo =
    step.targetZone === 'high'
      ? '상단(얼굴·목)'
      : step.targetZone === 'middle'
        ? '중단(명치·몸통)'
        : step.targetZone === 'low'
          ? '하단(아래)'
          : '중심 정렬';

  const keyCheckpointsZh: string[] = [
    `目光先锁定${dirLabelZh(step.directionDeg)}，切入「${stanceZh}」完成「${techniqueZh}」（击打区域：${targetZoneZh}）。`,
    STANCE_CUE_ZH[step.stanceId] ?? '重心沉稳居中，动作末段干脆旋腕锁紧并同步收紧异侧拉手。',
  ];
  if (step.tempo === 'slow') {
    keyCheckpointsZh.push('放慢节奏配合深长呼气（约5–8秒），充分体现国技院强弱缓急表现力。');
  } else if (step.isKihap) {
    keyCheckpointsZh.push('在动作定格寸劲瞬间由丹田爆发短促洪亮的「气合（기합!）」！');
  } else if (secondaryTechniqueZh) {
    keyCheckpointsZh.push(`前招收势瞬间无缝衔接「${secondaryTechniqueZh}」，保持重心高度不起伏。`);
  }

  const keyCheckpointsKo: string[] = [
    `시선을 먼저 ${dirLabelKo(step.directionDeg)}으로 고정한 뒤「${step.stanceKo}」에서「${step.techniqueKo}」를 완성하세요(표적: ${targetZoneKo}).`,
    STANCE_CUE_KO[step.stanceId] ?? '중심을 단단히 잡고 임팩트 순간 손목 스냅과 반대손 당김을 일치시키세요.',
  ];
  if (step.tempo === 'slow') {
    keyCheckpointsKo.push('호흡과 근육 긴장을 유지하며 5~8초간 천천히 힘 있게 완급을 표현하세요.');
  } else if (step.isKihap) {
    keyCheckpointsKo.push('동작의 절정 순간 단전에서 뿜어 나오는 힘찬 기합(기합!)을 외치세요.');
  } else if (secondaryTechniqueKo) {
    keyCheckpointsKo.push(`연결 동작「${secondaryTechniqueKo}」까지 중심 높이 흔들림 없이 매끄럽게 이어가세요.`);
  }

  const commonErrors: PoomsaeCommonError[] = step.commonErrors.map((err) => ({
    ...err,
    descZh:
      err.descZh ??
      (err.type === 'major'
        ? `重大扣分风险（-0.3）：步型/方向偏差、漏发气合或「${techniqueZh}」执行不完整。`
        : `细节扣分风险（-0.1）：「${stanceZh}」角度微偏、高度偏差或发力末段不够干脆。`),
    descKo:
      err.descKo ??
      (err.type === 'major'
        ? `중대 감점 주의(-0.3): 서기·방향 착오, 기합 누락 또는「${step.techniqueKo}」미완성.`
        : `미세 감점 주의(-0.1):「${step.stanceKo}」각도·보폭 오차 또는 절도 부족.`),
  }));

  return {
    ...step,
    stanceZh,
    techniqueZh,
    ...(secondaryTechniqueZh ? { secondaryTechniqueZh } : {}),
    ...(secondaryTechniqueKo ? { secondaryTechniqueKo } : {}),
    keyCheckpointsZh,
    keyCheckpointsKo,
    commonErrors,
  };
}

export function localizePoomsaeForm(form: PoomsaeForm): PoomsaeForm {
  const meta = FORM_META_I18N[form.id];
  return {
    ...form,
    ...(meta
      ? {
          nameZh: meta.nameZh,
          requiredBeltLabelZh: meta.requiredBeltLabelZh,
          requiredBeltLabelKo: meta.requiredBeltLabelKo,
          yeonmuseonNameZh: meta.yeonmuseonNameZh,
          yeonmuseonNameKo: meta.yeonmuseonNameKo,
          philosophyZh: meta.philosophyZh,
          philosophyKo: meta.philosophyKo,
          summaryZh: meta.summaryZh,
          summaryKo: meta.summaryKo,
          judgeFocusZh: meta.judgeFocusZh,
          judgeFocusKo: meta.judgeFocusKo,
        }
      : {}),
    ...(form.trigram && meta?.trigram
      ? {
          trigram: {
            ...form.trigram,
            zh: meta.trigram.zh,
            elementZh: meta.trigram.elementZh,
            elementKo: meta.trigram.elementKo,
            meaningZh: meta.trigram.meaningZh,
            meaningKo: meta.trigram.meaningKo,
          },
        }
      : {}),
    steps: form.steps.map(localizeStep),
  };
}
