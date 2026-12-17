import type { CanonicalStanceId, PoomsaeForm } from '../../types/taekwondo';
import { TAEGEUK_1_TO_4 } from './taegeuk1to4';
import { TAEGEUK_5_TO_8 } from './taegeuk5to8';
import { DAN_FORMS as RAW_DAN_FORMS } from './danForms';
import { localizePoomsaeForm } from './poomsaeI18n';
import { getPoomsaeVideoRef } from '../kukkiwonVideos';

function hydratePoomsaeForm(form: PoomsaeForm): PoomsaeForm {
  const localized = localizePoomsaeForm(form);
  return {
    ...localized,
    kukkiwonVideo: getPoomsaeVideoRef(localized.id),
  };
}

export const TAEGEUK_FORMS: PoomsaeForm[] = [
  ...TAEGEUK_1_TO_4,
  ...TAEGEUK_5_TO_8,
].map(hydratePoomsaeForm);

export const DAN_FORMS: PoomsaeForm[] = RAW_DAN_FORMS.map(hydratePoomsaeForm);

export const POOMSAE_LIST: PoomsaeForm[] = [...TAEGEUK_FORMS, ...DAN_FORMS];

const POOMSAE_BY_ID: ReadonlyMap<string, PoomsaeForm> = new Map(
  POOMSAE_LIST.map((form) => [form.id, form])
);

export function getPoomsaeById(id: string): PoomsaeForm | undefined {
  return POOMSAE_BY_ID.get(id);
}

export const CANONICAL_STANCE_IDS: readonly CanonicalStanceId[] = [
  'charyeot-seogi',
  'naranhi-seogi',
  'moa-seogi',
  'ap-seogi',
  'ap-kubi',
  'dwit-kubi',
  'juchum-seogi',
  'beom-seogi',
  'hakdari-seogi',
  'kkoa-seogi',
  'wen-seogi',
  'oreun-seogi',
  'pyeonhi-seogi',
  'gyeotdari-seogi',
  'ogeum-seogi',
] as const;

export const CANONICAL_TECHNIQUE_IDS = [
  // Blocks (Makgi)
  'arae-makgi',
  'momtong-makgi',
  'momtong-an-makgi',
  'momtong-bakkat-makgi',
  'olgul-makgi',
  'olgul-bakkat-makgi',
  'sonnal-momtong-makgi',
  'sonnal-arae-makgi',
  'hansonnal-momtong-bakkat-makgi',
  'hansonnal-olgul-biteureo-makgi',
  'batangson-momtong-makgi',
  'batangson-geodeureo-makgi',
  'geodeureo-momtong-makgi',
  'geodeureo-arae-makgi',
  'arae-hechyeo-makgi',
  'momtong-hechyeo-makgi',
  'gawi-makgi',
  'otgeoreo-arae-makgi',
  'wesanteul-makgi',
  'keumgang-makgi',
  'keumgang-momtong-makgi',
  'santeul-makgi',
  'sonnal-arae-hechyeo-makgi',
  'tongmilgi',
  'hechyeo-santeul-makgi',
  'hwangso-makgi',
  'bawi-milgi',
  'sonbadak-geodeureo-makgi',
  'nalgae-pyeogi',
  'taesan-milgi',
  'sonnal-deung-hechyeo-makgi',
  'jageun-doltzeogi',
  'otgeoreo-olgul-makgi',
  // Punches & Thrusts (Jireugi)
  'momtong-jireugi',
  'olgul-jireugi',
  'dubeon-momtong-jireugi',
  'yeop-jireugi',
  'danggyeo-teok-jireugi',
  'jechin-dujumeok-jireugi',
  'pyeonsonkkeut-sewo-jireugi',
  'pyeonsonkkeut-arae-jireugi',
  'sosum-jireugi',
  // Strikes (Chigi)
  'sonnal-mok-chigi',
  'jebipoom-mok-chigi',
  'deungjumeok-ap-chigi',
  'deungjumeok-bakkat-chigi',
  'mejumeok-naeryeo-chigi',
  'palkup-dollyeo-chigi',
  'palkup-pyojeok-chigi',
  'palkup-yeop-chigi',
  'palkup-ollyeo-chigi',
  'meongye-chigi',
  'mureup-chigi',
  'agwison-kaljaebi',
  'keun-doltzeogi',
  'bojumeok-junbi',
  // Kicks (Chagi)
  'ap-chagi',
  'dollyeo-chagi',
  'yeop-chagi',
  'geodeup-yeop-chagi',
  'dubal-dangsang-ap-chagi',
  'pyojeok-chagi',
  'dwit-chagi',
  'twieo-yeop-chagi',
] as const;

export type CanonicalTechniqueId = (typeof CANONICAL_TECHNIQUE_IDS)[number];
