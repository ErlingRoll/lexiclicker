import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { AnswerResponse, BootstrapResponse, Word } from '@lexiclicker/models';
import { ApiClientError, type ApiClient } from '@lexiclicker/api-client';

import { createApiClient } from './lib/api';
import {
  getPlayerIdentity,
  getRememberSession,
  isSupabaseConfigured,
  signIn,
  signOut,
  type PlayerIdentity,
} from './lib/auth';

const skillLabels: Record<string, string> = {
  nouns: 'Nouns',
  verbs: 'Verbs',
  adjectives: 'Adjectives',
  listening: 'Listening',
  structure: 'Structure',
};

export function App() {
  const [api, setApi] = useState<ApiClient>();
  const [game, setGame] = useState<BootstrapResponse>();
  const [answerResult, setAnswerResult] = useState<AnswerResponse>();
  const [selectedAnswer, setSelectedAnswer] = useState<string>();
  const [loading, setLoading] = useState(true);
  const [loginRequired, setLoginRequired] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();

  const loadPractice = async (identity: PlayerIdentity) => {
    const client = createApiClient(identity);
    const bootstrap = await client.getBootstrap('ja');
    setApi(client);
    setGame(bootstrap);
    setAnswerResult(undefined);
    setSelectedAnswer(undefined);
    setLoginRequired(false);
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const identity = await getPlayerIdentity();
        if (!identity) {
          if (active) {
            setLoginRequired(true);
          }
          return;
        }
        await loadPractice(identity);
        if (active) {
          setError(undefined);
        }
      } catch (loadError) {
        if (active) {
          setError(getErrorMessage(loadError));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleLogin = async (email: string, password: string, rememberSession: boolean) => {
    setError(undefined);
    const identity = await signIn(email, password, rememberSession);
    await loadPractice(identity);
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      setApi(undefined);
      setGame(undefined);
      setAnswerResult(undefined);
      setSelectedAnswer(undefined);
      setError(undefined);
      setLoginRequired(isSupabaseConfigured);
    } catch (signOutError) {
      setError(getErrorMessage(signOutError));
    }
  };

  const question = answerResult?.nextQuestion ?? game?.question;
  const player = answerResult?.player ?? game?.player;
  const progressToNextLevel = player ? (player.experience % 100) : 0;
  const skillProgress = useMemo(() => player?.skills.filter((skill) => skill.skill !== 'listening' && skill.skill !== 'structure'), [player]);

  const submitAnswer = async (answer: string) => {
    if (!api || !question || submitting || answerResult) {
      return;
    }
    setSelectedAnswer(answer);
    setSubmitting(true);
    setError(undefined);
    try {
      const result = await api.submitAnswer({ questionId: question.id, answer });
      setAnswerResult(result);
    } catch (submitError) {
      setError(getErrorMessage(submitError));
      setSelectedAnswer(undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const nextCard = () => {
    if (answerResult) {
      setGame((current) => current
        ? { ...current, player: answerResult.player, question: answerResult.nextQuestion }
        : current);
    }
    setAnswerResult(undefined);
    setSelectedAnswer(undefined);
  };

  if (loading) {
    return <LoadingState />;
  }

  if (loginRequired) {
    return <LoginScreen onLogin={handleLogin} error={error} />;
  }

  if (error && !game) {
    return <ErrorState message={error} />;
  }

  if (!game || !question || !player) {
    return <ErrorState message="No practice session is available." />;
  }

  return (
    <div className="min-h-screen bg-mist text-ink">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-7 lg:px-10">
        <a className="flex items-center gap-3" href="/">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-violet text-lg font-black text-white shadow-lg shadow-violet/25">L</span>
          <span className="text-xl font-black tracking-tight">lexiclicker</span>
        </a>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3 rounded-full bg-white px-4 py-2 text-sm font-semibold shadow-sm">
            <span className="h-2 w-2 rounded-full bg-mint" />
            <span>English</span>
            <span className="text-slate-300">to</span>
            <span>Japanese</span>
            <span className="ml-1 text-slate-400">⌄</span>
          </div>
          {isSupabaseConfigured && (
            <button
              className="rounded-full px-3 py-2 text-sm font-bold text-slate-500 transition hover:bg-white hover:text-violet"
              onClick={() => void handleSignOut()}
              type="button"
            >
              Sign out
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-6 pb-12 lg:grid-cols-[1fr_340px] lg:px-10">
        <section>
          <div className="mb-8 flex items-end justify-between">
            <div>
              <p className="mb-2 text-sm font-bold uppercase tracking-[0.2em] text-violet">Daily practice</p>
              <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Build your word power.</h1>
              <p className="mt-3 max-w-lg text-base leading-7 text-slate-500">A few focused clicks a day will take you a long way. Your Japanese journey starts here.</p>
            </div>
            <div className="hidden rounded-2xl bg-peach/25 px-4 py-3 text-right sm:block">
              <p className="text-xs font-bold uppercase tracking-widest text-orange-700">streak</p>
              <p className="text-2xl font-black text-orange-900">1 day</p>
            </div>
          </div>

          <PracticeCard
            question={question}
            selectedAnswer={selectedAnswer}
            answerResult={answerResult}
            submitting={submitting}
            onAnswer={submitAnswer}
            onNext={nextCard}
          />
          {error && <p className="mt-4 text-center text-sm font-semibold text-rose-600">{error}</p>}
        </section>

        <aside className="space-y-5">
          <div className="rounded-3xl bg-ink p-6 text-white shadow-soft">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold text-indigo-200">Your journey</p>
                <p className="mt-1 text-3xl font-black">Level {player.level}</p>
              </div>
              <span className="rounded-xl bg-white/10 px-3 py-2 text-sm font-bold">{player.points} pts</span>
            </div>
            <div className="mt-7">
              <div className="mb-2 flex justify-between text-xs font-semibold text-indigo-200">
                <span>{player.experience} XP</span>
                <span>{progressToNextLevel}/100 to next</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-mint transition-all duration-500" style={{ width: `${progressToNextLevel}%` }} />
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-white p-6 shadow-soft">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-black">Skills</h2>
              <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Japanese</span>
            </div>
            <div className="space-y-4">
              {skillProgress?.map((skill) => (
                <div key={skill.skill}>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="font-semibold">{skillLabels[skill.skill]}</span>
                    <span className="font-bold text-violet">Lv. {skill.level}</span>
                  </div>
                  <div className="h-2 rounded-full bg-mist">
                    <div className="h-full rounded-full bg-violet" style={{ width: `${skill.experience % 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-dashed border-violet/30 bg-violet/5 p-6">
            <p className="text-xs font-bold uppercase tracking-widest text-violet">Coming up</p>
            <h2 className="mt-2 font-black">Unlock the market</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">Spend points on themed packs like greetings, family, and transportation.</p>
          </div>
        </aside>
      </main>
    </div>
  );
}

function PracticeCard({
  question,
  selectedAnswer,
  answerResult,
  submitting,
  onAnswer,
  onNext,
}: {
  question: Word;
  selectedAnswer: string | undefined;
  answerResult: AnswerResponse | undefined;
  submitting: boolean;
  onAnswer: (answer: string) => void;
  onNext: () => void;
}) {
  return (
    <div className="rounded-[2rem] bg-white p-6 shadow-soft sm:p-10">
      <div className="mb-8 flex items-center justify-between">
        <span className="rounded-full bg-mint/25 px-3 py-1.5 text-xs font-black uppercase tracking-widest text-emerald-800">Vocabulary</span>
        <span className="text-sm font-semibold text-slate-400">1 of 5</span>
      </div>
      <div className="text-center">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-slate-400">What does this mean?</p>
        <p className="mt-5 text-7xl font-black tracking-tight text-ink">{question.japanese}</p>
        <div className="mt-3 flex items-center justify-center gap-2 text-base font-semibold text-slate-400">
          <span>{question.reading}</span>
          <span className="text-slate-300">·</span>
          <span className="text-violet">{question.romaji}</span>
        </div>
      </div>
      <div className="mt-10 grid gap-3 sm:grid-cols-2">
        {question.choices.map((choice, index) => {
          const isSelected = selectedAnswer === choice;
          const isCorrect = answerResult?.correctAnswer === choice;
          const isWrong = isSelected && answerResult && !answerResult.correct;
          return (
            <button
              className={`rounded-2xl border-2 px-5 py-4 text-left font-bold transition ${
                isCorrect ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                  : isWrong ? 'border-rose-300 bg-rose-50 text-rose-800'
                    : isSelected ? 'border-violet bg-violet/5 text-violet'
                      : 'border-slate-100 bg-white text-ink hover:border-violet/40 hover:bg-violet/5'
              }`}
              disabled={Boolean(answerResult) || submitting}
              key={choice}
              onClick={() => onAnswer(choice)}
              type="button"
            >
              <span className="mr-3 text-sm text-slate-400">{String.fromCharCode(65 + index)}</span>
              {choice}
            </button>
          );
        })}
      </div>
      {answerResult && (
        <div className={`mt-6 flex items-center justify-between rounded-2xl px-5 py-4 ${answerResult.correct ? 'bg-emerald-50' : 'bg-rose-50'}`}>
          <div>
            <p className={`font-black ${answerResult.correct ? 'text-emerald-800' : 'text-rose-800'}`}>
              {answerResult.correct ? 'Nice work!' : `The answer is ${answerResult.correctAnswer}.`}
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-500">
              {answerResult.correct ? `+${answerResult.pointsAwarded} points · +${answerResult.experienceAwarded} XP` : 'Keep going - every try builds recall.'}
            </p>
          </div>
          <button className="rounded-xl bg-ink px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet" onClick={onNext} type="button">
            Next card
          </button>
        </div>
      )}
    </div>
  );
}

function LoadingState() {
  return <div className="grid min-h-screen place-items-center bg-mist"><p className="animate-pulse font-bold text-violet">Loading your practice deck...</p></div>;
}

function LoginScreen({
  onLogin,
  error,
}: {
  onLogin: (email: string, password: string, rememberSession: boolean) => Promise<void>;
  error: string | undefined;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberSession, setRememberSession] = useState(getRememberSession);
  const [submitting, setSubmitting] = useState(false);
  const [loginError, setLoginError] = useState<string>();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setLoginError(undefined);
    try {
      await onLogin(email, password, rememberSession);
    } catch (submitError) {
      setLoginError(getErrorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-mist px-6 py-10 text-ink">
      <div className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center">
        <div className="mb-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-violet text-2xl font-black text-white shadow-lg shadow-violet/25">L</span>
          <p className="mt-5 text-sm font-bold uppercase tracking-[0.2em] text-violet">Welcome back</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight">Keep learning.</h1>
          <p className="mt-3 text-slate-500">Sign in to keep your points, skills, and Japanese practice progress together.</p>
        </div>
        <form className="rounded-[2rem] bg-white p-7 shadow-soft sm:p-9" onSubmit={(event) => void handleSubmit(event)}>
          <label className="block text-sm font-bold" htmlFor="email">Email</label>
          <input
            autoComplete="email"
            className="mt-2 w-full rounded-xl border-2 border-slate-100 px-4 py-3 outline-none transition placeholder:text-slate-300 focus:border-violet"
            id="email"
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            required
            type="email"
            value={email}
          />
          <label className="mt-5 block text-sm font-bold" htmlFor="password">Password</label>
          <input
            autoComplete="current-password"
            className="mt-2 w-full rounded-xl border-2 border-slate-100 px-4 py-3 outline-none transition placeholder:text-slate-300 focus:border-violet"
            id="password"
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Your password"
            required
            type="password"
            value={password}
          />
          <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm text-slate-600">
            <input
              checked={rememberSession}
              className="mt-0.5 h-4 w-4 accent-violet"
              onChange={(event) => setRememberSession(event.target.checked)}
              type="checkbox"
            />
            <span>
              <span className="block font-bold text-ink">Keep me signed in on this device</span>
              <span className="mt-1 block text-xs leading-5 text-slate-400">Turn this off to keep the session only for this browser session.</span>
            </span>
          </label>
          {(loginError ?? error) && (
            <p className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{loginError ?? error}</p>
          )}
          <button
            className="mt-6 w-full rounded-xl bg-ink px-5 py-3.5 font-bold text-white transition hover:bg-violet disabled:cursor-not-allowed disabled:opacity-60"
            disabled={submitting}
            type="submit"
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return <div className="grid min-h-screen place-items-center bg-mist px-6 text-center"><div><p className="text-lg font-black text-rose-700">Practice session unavailable</p><p className="mt-2 text-slate-500">{message}</p></div></div>;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Something went wrong while loading practice.';
}
