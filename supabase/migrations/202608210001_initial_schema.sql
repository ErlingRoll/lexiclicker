create type public.language_code as enum ('en', 'ja');
create type public.skill_key as enum ('nouns', 'verbs', 'adjectives', 'listening', 'structure');

create table public.words (
  id uuid primary key,
  language public.language_code not null,
  category text not null,
  english text not null,
  japanese text not null,
  reading text not null,
  romaji text not null,
  skill public.skill_key not null,
  is_base boolean not null default false
);

create table public.player_language_progress (
  player_id uuid references auth.users(id) on delete cascade not null,
  fluent_language public.language_code not null default 'en',
  target_language public.language_code not null,
  level integer not null default 1 check (level >= 1),
  experience integer not null default 0 check (experience >= 0),
  points integer not null default 0 check (points >= 0),
  primary key (player_id, target_language)
);

create table public.player_skill_progress (
  player_id uuid references auth.users(id) on delete cascade not null,
  target_language public.language_code not null,
  skill public.skill_key not null,
  level integer not null default 1 check (level >= 1),
  experience integer not null default 0 check (experience >= 0),
  primary key (player_id, target_language, skill)
);

create table public.practice_attempts (
  id bigint generated always as identity primary key,
  player_id uuid references auth.users(id) on delete cascade not null,
  word_id uuid references public.words(id) not null,
  answer text not null,
  correct boolean not null,
  points_awarded integer not null default 0,
  experience_awarded integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.words enable row level security;
alter table public.player_language_progress enable row level security;
alter table public.player_skill_progress enable row level security;
alter table public.practice_attempts enable row level security;

create policy "Authenticated users can read words"
  on public.words for select to authenticated using (true);

create policy "Players can manage their language progress"
  on public.player_language_progress for all to authenticated
  using (auth.uid() = player_id) with check (auth.uid() = player_id);

create policy "Players can manage their skill progress"
  on public.player_skill_progress for all to authenticated
  using (auth.uid() = player_id) with check (auth.uid() = player_id);

create policy "Players can read their practice attempts"
  on public.practice_attempts for select to authenticated
  using (auth.uid() = player_id);

insert into public.words (id, language, category, english, japanese, reading, romaji, skill, is_base)
values
  ('11111111-1111-4111-8111-111111111111', 'ja', 'starter nouns', 'water', '水', 'みず', 'mizu', 'nouns', true),
  ('22222222-2222-4222-8222-222222222222', 'ja', 'starter nouns', 'book', '本', 'ほん', 'hon', 'nouns', true),
  ('33333333-3333-4333-8333-333333333333', 'ja', 'starter nouns', 'cat', '猫', 'ねこ', 'neko', 'nouns', true),
  ('44444444-4444-4444-8444-444444444444', 'ja', 'starter nouns', 'mountain', '山', 'やま', 'yama', 'nouns', true);
