alter table public.words
  add column if not exists romaji text;

update public.words
set romaji = case id
  when '11111111-1111-4111-8111-111111111111' then 'mizu'
  when '22222222-2222-4222-8222-222222222222' then 'hon'
  when '33333333-3333-4333-8333-333333333333' then 'neko'
  when '44444444-4444-4444-8444-444444444444' then 'yama'
  else romaji
end
where language = 'ja'
  and id in (
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
    '33333333-3333-4333-8333-333333333333',
    '44444444-4444-4444-8444-444444444444'
  );

alter table public.words
  alter column romaji set not null;
