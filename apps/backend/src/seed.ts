import type { LanguageCode, SkillKey, Word } from '@lexiclicker/models';

export interface SeedWord {
  id: string;
  language: LanguageCode;
  category: string;
  english: string;
  japanese: string;
  reading: string;
  romaji: string;
  skill: SkillKey;
}

export const seedWords: SeedWord[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    language: 'ja',
    category: 'starter nouns',
    english: 'water',
    japanese: '水',
    reading: 'みず',
    romaji: 'mizu',
    skill: 'nouns',
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    language: 'ja',
    category: 'starter nouns',
    english: 'book',
    japanese: '本',
    reading: 'ほん',
    romaji: 'hon',
    skill: 'nouns',
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    language: 'ja',
    category: 'starter nouns',
    english: 'cat',
    japanese: '猫',
    reading: 'ねこ',
    romaji: 'neko',
    skill: 'nouns',
  },
  {
    id: '44444444-4444-4444-8444-444444444444',
    language: 'ja',
    category: 'starter nouns',
    english: 'mountain',
    japanese: '山',
    reading: 'やま',
    romaji: 'yama',
    skill: 'nouns',
  },
];

const choicePool = seedWords.map((word) => word.english);

export const asWord = (seedWord: SeedWord): Word => ({
  ...seedWord,
  unlocked: true,
  choices: [seedWord.english, ...choicePool.filter((choice) => choice !== seedWord.english).slice(0, 3)]
    .sort(() => Math.random() - 0.5),
});
