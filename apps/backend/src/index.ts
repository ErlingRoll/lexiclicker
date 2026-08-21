import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';

import {
  answerRequestSchema,
  bootstrapResponseSchema,
  languageCodeSchema,
} from '@lexiclicker/models';

import { config } from './config.js';
import { repository } from './repository.js';
import { getPlayerId, RequestError } from './auth.js';

const app = express();
app.use(cors({ origin: config.frontendOrigin }));
app.use(express.json());

app.get('/health', (_request, response) => {
  response.json({ status: 'ok', mode: config.isSupabaseConfigured ? 'supabase' : 'demo' });
});

app.get('/api/v1/bootstrap', async (request, response, next) => {
  try {
    const playerId = await getPlayerId(request);
    const targetLanguage = languageCodeSchema.parse(request.query.targetLanguage ?? 'ja');
    const result = bootstrapResponseSchema.parse(
      await repository.getBootstrap(playerId, targetLanguage),
    );
    response.json(result);
  } catch (error) {
    next(error);
  }
});

app.post('/api/v1/practice/answer', async (request, response, next) => {
  try {
    const playerId = await getPlayerId(request);
    const input = answerRequestSchema.parse(request.body);
    response.json(await repository.submitAnswer(playerId, input.questionId, input.answer));
  } catch (error) {
    next(error);
  }
});

app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
  if (error instanceof RequestError) {
    response.status(error.status).json({ error: error.message });
    return;
  }
  if (error instanceof Error && error.name === 'ZodError') {
    response.status(400).json({ error: 'The request was invalid.' });
    return;
  }
  console.error(error);
  response.status(500).json({ error: 'The server could not complete the request.' });
});

app.listen(config.port, () => {
  console.log(`Lexiclicker API listening on http://localhost:${config.port} (${config.isSupabaseConfigured ? 'supabase' : 'demo'} mode)`);
});
