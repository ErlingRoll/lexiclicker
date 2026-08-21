import { ApiClient, type ApiClientOptions } from '@lexiclicker/api-client';

import type { PlayerIdentity } from './auth';

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3001/api/v1';

export const createApiClient = (identity: PlayerIdentity): ApiClient => {
  const options: ApiClientOptions = {
    baseUrl: apiUrl,
    playerId: identity.playerId,
  };
  if (identity.accessToken) {
    options.accessToken = identity.accessToken;
  }
  return new ApiClient(options);
};
