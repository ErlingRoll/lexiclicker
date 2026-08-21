import { z } from 'zod';

export const languageCodeSchema = z.enum(['en', 'ja']);
export type LanguageCode = z.infer<typeof languageCodeSchema>;

export const skillKeySchema = z.enum([
  'nouns',
  'verbs',
  'adjectives',
  'listening',
  'structure',
]);
export type SkillKey = z.infer<typeof skillKeySchema>;

export const wordSchema = z.object({
  id: z.string().uuid(),
  language: languageCodeSchema,
  category: z.string().min(1),
  english: z.string().min(1),
  japanese: z.string().min(1),
  reading: z.string().min(1),
  romaji: z.string().min(1),
  skill: skillKeySchema,
  unlocked: z.boolean(),
  choices: z.array(z.string().min(1)).min(2),
});
export type Word = z.infer<typeof wordSchema>;

export const skillProgressSchema = z.object({
  skill: skillKeySchema,
  level: z.number().int().min(1),
  experience: z.number().int().nonnegative(),
});
export type SkillProgress = z.infer<typeof skillProgressSchema>;

export const playerProgressSchema = z.object({
  playerId: z.string().min(1),
  fluentLanguage: languageCodeSchema,
  targetLanguage: languageCodeSchema,
  level: z.number().int().min(1),
  experience: z.number().int().nonnegative(),
  points: z.number().int().nonnegative(),
  skills: z.array(skillProgressSchema),
});
export type PlayerProgress = z.infer<typeof playerProgressSchema>;

export const bootstrapResponseSchema = z.object({
  player: playerProgressSchema,
  question: wordSchema,
});
export type BootstrapResponse = z.infer<typeof bootstrapResponseSchema>;

export const answerRequestSchema = z.object({
  questionId: z.string().uuid(),
  answer: z.string().min(1),
});
export type AnswerRequest = z.infer<typeof answerRequestSchema>;

export const answerResponseSchema = z.object({
  correct: z.boolean(),
  correctAnswer: z.string(),
  pointsAwarded: z.number().int().nonnegative(),
  experienceAwarded: z.number().int().nonnegative(),
  player: playerProgressSchema,
  nextQuestion: wordSchema,
});
export type AnswerResponse = z.infer<typeof answerResponseSchema>;

export const apiErrorSchema = z.object({
  error: z.string(),
  issues: z.array(z.string()).optional(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;
