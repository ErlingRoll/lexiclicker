import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  LanguageCode,
  PlayerProgress,
  SkillKey,
  Word,
} from '@lexiclicker/models';

import { config } from './config.js';
import { asWord, seedWords, type SeedWord } from './seed.js';

const skillKeys: SkillKey[] = ['nouns', 'verbs', 'adjectives', 'listening', 'structure'];

const createProgress = (playerId: string, targetLanguage: LanguageCode): PlayerProgress => ({
  playerId,
  fluentLanguage: 'en',
  targetLanguage,
  level: 1,
  experience: 0,
  points: 0,
  skills: skillKeys.map((skill) => ({ skill, level: 1, experience: 0 })),
});

export interface PlayerRepository {
  getBootstrap(playerId: string, targetLanguage: LanguageCode): Promise<{
    player: PlayerProgress;
    question: Word;
  }>;
  submitAnswer(playerId: string, questionId: string, answer: string): Promise<{
    correct: boolean;
    correctAnswer: string;
    pointsAwarded: number;
    experienceAwarded: number;
    player: PlayerProgress;
    nextQuestion: Word;
  }>;
}

class MemoryRepository implements PlayerRepository {
  private readonly progress = new Map<string, PlayerProgress>();

  public async getBootstrap(playerId: string, targetLanguage: LanguageCode) {
    const player = this.getOrCreateProgress(playerId, targetLanguage);
    return { player, question: this.pickQuestion(undefined) };
  }

  public async submitAnswer(playerId: string, questionId: string, answer: string) {
    const question = seedWords.find((word) => word.id === questionId);
    if (!question) {
      throw new Error('Question not found.');
    }

    const player = this.getOrCreateProgress(playerId, question.language);
    const correct = answer.trim().toLocaleLowerCase() === question.english.toLocaleLowerCase();
    const pointsAwarded = correct ? 10 : 0;
    const experienceAwarded = correct ? 15 : 0;
    const nextPlayer = correct
      ? this.applyReward(player, question.skill, pointsAwarded, experienceAwarded)
      : player;
    this.progress.set(playerId, nextPlayer);

    return {
      correct,
      correctAnswer: question.english,
      pointsAwarded,
      experienceAwarded,
      player: nextPlayer,
      nextQuestion: this.pickQuestion(questionId),
    };
  }

  private getOrCreateProgress(playerId: string, targetLanguage: LanguageCode): PlayerProgress {
    const existing = this.progress.get(playerId);
    if (existing) {
      return existing;
    }
    const player = createProgress(playerId, targetLanguage);
    this.progress.set(playerId, player);
    return player;
  }

  private pickQuestion(excludeId: string | undefined): Word {
    const available = seedWords.filter((word) => word.id !== excludeId);
    const selected = available[Math.floor(Math.random() * available.length)] ?? seedWords[0];
    if (!selected) {
      throw new Error('No starter vocabulary is configured.');
    }
    return asWord(selected);
  }

  private applyReward(
    player: PlayerProgress,
    skill: SkillKey,
    pointsAwarded: number,
    experienceAwarded: number,
  ): PlayerProgress {
    const experience = player.experience + experienceAwarded;
    const skills = player.skills.map((item) => item.skill === skill
      ? { ...item, experience: item.experience + experienceAwarded, level: 1 + Math.floor((item.experience + experienceAwarded) / 100) }
      : item);
    return {
      ...player,
      points: player.points + pointsAwarded,
      experience,
      level: 1 + Math.floor(experience / 100),
      skills,
    };
  }
}

interface ProgressRow {
  player_id: string;
  fluent_language: LanguageCode;
  target_language: LanguageCode;
  level: number;
  experience: number;
  points: number;
}

interface SkillRow {
  skill: SkillKey;
  level: number;
  experience: number;
}

interface WordRow extends SeedWord {
  is_base: boolean;
}

class SupabaseRepository implements PlayerRepository {
  public constructor(private readonly client: SupabaseClient) {}

  public async getBootstrap(playerId: string, targetLanguage: LanguageCode) {
    const player = await this.getOrCreateProgress(playerId, targetLanguage);
    const { data, error } = await this.client
      .from('words')
      .select('id, language, category, english, japanese, reading, romaji, skill, is_base')
      .eq('language', targetLanguage)
      .eq('is_base', true)
      .limit(4);
    if (error) {
      throw error;
    }
    const words = (data as WordRow[]).map((word) => asWord(word));
    const question = words[0];
    if (!question) {
      throw new Error(`No starter vocabulary exists for ${targetLanguage}.`);
    }
    return { player, question };
  }

  public async submitAnswer(playerId: string, questionId: string, answer: string) {
    const { data, error } = await this.client
      .from('words')
      .select('id, language, category, english, japanese, reading, romaji, skill, is_base')
      .eq('id', questionId)
      .single();
    if (error) {
      throw error;
    }
    const question = data as WordRow;
    const player = await this.getOrCreateProgress(playerId, question.language);
    const correct = answer.trim().toLocaleLowerCase() === question.english.toLocaleLowerCase();
    const pointsAwarded = correct ? 10 : 0;
    const experienceAwarded = correct ? 15 : 0;
    const nextPlayer = correct
      ? this.applyReward(player, question.skill, pointsAwarded, experienceAwarded)
      : player;
    await this.saveProgress(nextPlayer);
    const { error: attemptError } = await this.client.from('practice_attempts').insert({
      player_id: playerId,
      word_id: questionId,
      answer,
      correct,
      points_awarded: pointsAwarded,
      experience_awarded: experienceAwarded,
    });
    if (attemptError) {
      throw attemptError;
    }
    const bootstrap = await this.getBootstrap(playerId, question.language);

    return {
      correct,
      correctAnswer: question.english,
      pointsAwarded,
      experienceAwarded,
      player: nextPlayer,
      nextQuestion: bootstrap.question,
    };
  }

  private async getOrCreateProgress(playerId: string, targetLanguage: LanguageCode): Promise<PlayerProgress> {
    const { data, error } = await this.client
      .from('player_language_progress')
      .select('player_id, fluent_language, target_language, level, experience, points')
      .eq('player_id', playerId)
      .eq('target_language', targetLanguage)
      .maybeSingle();
    if (error) {
      throw error;
    }
    if (!data) {
      const initial = createProgress(playerId, targetLanguage);
      await this.saveProgress(initial);
      return initial;
    }
    const { data: skillData, error: skillError } = await this.client
      .from('player_skill_progress')
      .select('skill, level, experience')
      .eq('player_id', playerId)
      .eq('target_language', targetLanguage);
    if (skillError) {
      throw skillError;
    }
    const row = data as ProgressRow;
    return {
      playerId: row.player_id,
      fluentLanguage: row.fluent_language,
      targetLanguage: row.target_language,
      level: row.level,
      experience: row.experience,
      points: row.points,
      skills: (skillData as SkillRow[]).length > 0
        ? skillData as SkillRow[]
        : createProgress(playerId, targetLanguage).skills,
    };
  }

  private async saveProgress(player: PlayerProgress): Promise<void> {
    const { error } = await this.client.from('player_language_progress').upsert({
      player_id: player.playerId,
      fluent_language: player.fluentLanguage,
      target_language: player.targetLanguage,
      level: player.level,
      experience: player.experience,
      points: player.points,
    });
    if (error) {
      throw error;
    }
    const { error: skillError } = await this.client.from('player_skill_progress').upsert(
      player.skills.map((skillProgress) => ({
        player_id: player.playerId,
        target_language: player.targetLanguage,
        skill: skillProgress.skill,
        level: skillProgress.level,
        experience: skillProgress.experience,
      })),
    );
    if (skillError) {
      throw skillError;
    }
  }

  private applyReward(
    player: PlayerProgress,
    skill: SkillKey,
    pointsAwarded: number,
    experienceAwarded: number,
  ): PlayerProgress {
    const experience = player.experience + experienceAwarded;
    const skills = player.skills.map((item) => item.skill === skill
      ? { ...item, experience: item.experience + experienceAwarded, level: 1 + Math.floor((item.experience + experienceAwarded) / 100) }
      : item);
    return {
      ...player,
      points: player.points + pointsAwarded,
      experience,
      level: 1 + Math.floor(experience / 100),
      skills,
    };
  }
}

export const repository: PlayerRepository = config.isSupabaseConfigured
  ? new SupabaseRepository(createClient(config.supabaseUrl!, config.supabaseServiceRoleKey!))
  : new MemoryRepository();
