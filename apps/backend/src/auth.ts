import { createClient } from '@supabase/supabase-js';
import type { Request } from 'express';

import { config } from './config.js';

const supabase = config.isSupabaseConfigured
  ? createClient(config.supabaseUrl!, config.supabaseServiceRoleKey!)
  : null;

export class RequestError extends Error {
  public constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'RequestError';
  }
}

export const getPlayerId = async (request: Request): Promise<string> => {
  if (!supabase) {
    const playerId = request.header('x-player-id');
    if (!playerId || playerId.length > 128) {
      throw new RequestError(400, 'A valid x-player-id header is required.');
    }
    return playerId;
  }

  const authorization = request.header('authorization');
  if (!authorization?.startsWith('Bearer ')) {
    throw new RequestError(401, 'A Supabase access token is required.');
  }
  const token = authorization.slice('Bearer '.length);
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    throw new RequestError(401, 'The Supabase access token is invalid.');
  }
  return data.user.id;
};
