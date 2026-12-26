import {
  UNIVERSE_CONFIG,
  MEMORIES_CONFIG,
  MEMORY_ALBUM_CONFIG,
  SECRET_HEARTS_CONFIG,
  SOUNDTRACK_CONFIG,
  OPEN_WHEN_CONFIG,
  REASONS_JAR_CONFIG,
  QUIZ_CONFIG,
  WHO_IS_MORE_LIKELY_CONFIG,
  BUCKET_LIST_CONFIG,
  SPECIAL_DATES_CONFIG,
  FUTURE_LETTER_CONFIG,
  TWO_LIVES_CONFIG,
  VOICE_CONFESSION_CONFIG,
  FINAL_PROPOSAL_CONFIG,
} from './memoriesConfig';

export const EXPERIENCE_SCHEMA_VERSION = 1;

/**
 * Elements constructed from particle target coordinates/geometry.
 * These remain fixed until a dedicated particle-text generation pipeline is added.
 */
export const FIXED_PARTICLE_ELEMENTS = [
  'Section 1 — Particle-based opening dedication typography',
  'Section 2 — Kneeling man, standing woman, and proposal rose particle geometry',
  'Section 6 — Large particle rose geometry',
  'Section 8 — Particle-generated names and initials',
  'Section 9.5 — 143-language particle bouquet, multilingual phrases, and caption',
  'Section 10 — Particle-generated recipient name inside heart',
];

export function buildDefaultExperienceConfig(experienceId = 'default') {
  return {
    schemaVersion: EXPERIENCE_SCHEMA_VERSION,
    experienceId,
    identity: {
      recipientName: FINAL_PROPOSAL_CONFIG?.recipientName || 'My Love',
      partnerName: TWO_LIVES_CONFIG?.firstName || 'Me',
      coupleInitials: MEMORY_ALBUM_CONFIG?.coverInitials || 'A & M',
    },
    cinematic: {
      universe: UNIVERSE_CONFIG,
      twoLives: TWO_LIVES_CONFIG,
      memories: MEMORIES_CONFIG,
      voiceConfession: VOICE_CONFESSION_CONFIG,
      finalProposal: FINAL_PROPOSAL_CONFIG,
    },
    world: {
      memoryAlbum: MEMORY_ALBUM_CONFIG,
      secretHearts: SECRET_HEARTS_CONFIG,
      soundtrack: SOUNDTRACK_CONFIG,
      openWhen: OPEN_WHEN_CONFIG,
      reasonsJar: REASONS_JAR_CONFIG,
      quiz: QUIZ_CONFIG,
      whoIsMoreLikely: WHO_IS_MORE_LIKELY_CONFIG,
      bucketList: BUCKET_LIST_CONFIG,
      specialDates: SPECIAL_DATES_CONFIG,
      futureLetter: FUTURE_LETTER_CONFIG,
    },
    features: {
      secretHearts: true,
      soundtrack: true,
      places: true,
      memoryAlbum: true,
      quiz: true,
      whoIsMoreLikely: true,
      openWhen: true,
      reasonsJar: true,
      bucketList: true,
      specialDates: true,
      futureLetter: Boolean(FUTURE_LETTER_CONFIG?.enabled),
    },
  };
}
