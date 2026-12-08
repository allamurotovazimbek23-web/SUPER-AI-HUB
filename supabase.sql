-- SUPER-AI HUB — Supabase sxemasi
-- Supabase > SQL Editor: hammasini joylab RUN bosing. Qayta ishga tushirish ham xavfsiz.

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  credits int not null default 50 check (credits >= 0),
  created_at timestamptz not null default now()
);

create table if not exists providers (
  id bigint generated always as identity primary key,
  name text not null,
  kind text not null check (kind in ('openai','anthropic','gemini')),
  endpoint text not null default '',
  model text not null,
  api_key text not null default '',
  tasks text[] not null default '{chat,dm,post,plan,book,slide}',
  priority int not null default 10,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists payments (
  id bigint generated always as identity primary key,
  user_id uuid references profiles(id) on delete cascade,
  email text,
  plan text not null,
  amount int not null check (amount >= 0),
  credits int not null check (credits >= 0),
  note text not null default '',
  image text not null default '',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create table if not exists settings (
  key text primary key,
  value text not null default ''
);

-- Eski jadvallardagi bo'shliqlarni to'ldirish (idempotent)
alter table providers alter column endpoint set default '';
alter table providers alter column api_key set default '';
alter table providers alter column priority set default 10;
alter table providers alter column enabled set default true;
alter table payments alter column status set default 'pending';
alter table payments alter column note set default '';
alter table payments alter column image set default '';
alter table settings alter column value set default '';

create index if not exists providers_pick_idx on providers (enabled, priority);
create index if not exists payments_status_idx on payments (status, created_at desc);
create index if not exists payments_user_idx on payments (user_id);

insert into settings(key, value) values
  ('card', '8600 0000 0000 0000'),
  ('owner', 'ISM FAMILIYA'),
  ('phone', ''),
  ('telegram', '')
on conflict (key) do nothing;

insert into providers(name, kind, endpoint, model, priority)
select * from (values
  ('Claude','anthropic','https://api.anthropic.com/v1/messages','claude-sonnet-4-5',1),
  ('Gemini','gemini','','gemini-2.0-flash',2),
  ('OpenAI','openai','https://api.openai.com/v1/chat/completions','gpt-4o-mini',3),
  ('OpenRouter','openai','https://openrouter.ai/api/v1/chat/completions','openai/gpt-4o-mini',4),
  ('Groq','openai','https://api.groq.com/openai/v1/chat/completions','llama-3.3-70b-versatile',5)
) v(name, kind, endpoint, model, priority)
where not exists (select 1 from providers);

-- Noto'g'ri model nomini tuzatish
update providers set model = 'claude-sonnet-4-5' where model = 'claude-sonnet-5-5';

alter table profiles enable row level security;
alter table providers enable row level security;
alter table payments enable row level security;
alter table settings enable row level security;
-- Siyosat yo'q: jadvallarga faqat server (service_role) murojaat qiladi.

-- Yangi auth foydalanuvchisi uchun profil avtomatik yaratiladi (50 kredit)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, credits)
  values (new.id, lower(coalesce(new.email, new.id::text)), 50)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Profilsiz qolgan mavjud foydalanuvchilarni to'ldirish
insert into public.profiles (id, email, credits)
select u.id, lower(coalesce(u.email, u.id::text)), 50
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
on conflict (id) do nothing;

-- Kredit funksiyalari (faqat server orqali)
create or replace function spend_credits(uid uuid, amt int) returns int
language plpgsql security definer set search_path = public as $$
declare r int;
begin
  if uid is null or amt is null or amt < 0 then return -1; end if;
  update profiles set credits = credits - amt where id = uid and credits >= amt returning credits into r;
  return coalesce(r, -1);
end $$;

create or replace function add_credits(uid uuid, amt int) returns int
language plpgsql security definer set search_path = public as $$
declare r int;
begin
  if uid is null or amt is null or amt <= 0 then return -1; end if;
  update profiles set credits = greatest(credits + amt, 0) where id = uid returning credits into r;
  return coalesce(r, -1);
end $$;

revoke all on function spend_credits(uuid, int), add_credits(uuid, int) from public, anon, authenticated;
grant execute on function spend_credits(uuid, int), add_credits(uuid, int) to service_role;
