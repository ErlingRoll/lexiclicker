import {
  answerResponseSchema,
  bootstrapResponseSchema,
  type AnswerRequest,
  type AnswerResponse,
  type BootstrapResponse,
  type LanguageCode,
} from '@lexiclicker/models';

export interface ApiClientOptions {
  baseUrl: string;
  playerId: string;
  accessToken?: string;
}

export class ApiClientError extends Error {
  public readonly status: number;

  public constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
  }
}

export class ApiClient {
  private readonly baseUrl: string;
  private readonly playerId: string;
  private readonly accessToken: string | undefined;

  public constructor(options: ApiClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, '');
    this.playerId = options.playerId;
    this.accessToken = options.accessToken;
  }

  public async getBootstrap(targetLanguage: LanguageCode = 'ja'): Promise<BootstrapResponse> {
    return this.request(`/bootstrap?targetLanguage=${targetLanguage}`, {
      method: 'GET',
    }, bootstrapResponseSchema);
  }

  public async submitAnswer(input: AnswerRequest): Promise<AnswerResponse> {
    return this.request('/practice/answer', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    }, answerResponseSchema);
  }

  private async request<T>(
    path: string,
    init: RequestInit,
    schema: { parse: (value: unknown) => T },
  ): Promise<T> {
    const headers = new Headers(init.headers);
    headers.set('x-player-id', this.playerId);
    if (this.accessToken) {
      headers.set('authorization', `Bearer ${this.accessToken}`);
    }

    const response = await fetch(`${this.baseUrl}${path}`, { ...init, headers });
    const body: unknown = await response.json();
    if (!response.ok) {
      const message = typeof body === 'object' && body !== null && 'error' in body
        ? String(body.error)
        : 'The request could not be completed.';
      throw new ApiClientError(message, response.status);
    }

    return schema.parse(body);
  }
}
