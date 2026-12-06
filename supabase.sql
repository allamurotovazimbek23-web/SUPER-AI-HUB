-- Supabase > SQL Editor ga to'liq joylab RUN bosing
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  credits int not null default 50 check (credits >= 0),
  created_at timestamptz default now()
);
create table if not exists providers (
  id bigint generated always as identity primary key,
  name text not null,
  kind text not null check (kind in ('openai','anthropic','gemini')),
  endpoint text default '',
  model text not null,
  api_key text default '',
  tasks text[] not null default '{chat,dm,post,plan,book,slide}',
  priority int default 10,
  enabled boolean default true,
  created_at timestamptz default now()
);
create table if not exists payments (
  id bigint generated always as identity primary key,
  user_id uuid references profiles(id) on delete cascade,
  email text,
  plan text not null,
  amount int not null,
  credits int not null,
  note text default '',
  image text default '',
  status text not null default 'pending',
  created_at timestamptz default now()
);
create table if not exists settings (key text primary key, value text not null default '');

insert into settings(key,value) values ('card','8600 0000 0000 0000'),('owner','ISM FAMILIYA') on conflict do nothing;

insert into providers(name,kind,endpoint,model,priority)
select * from (values
  ('Claude','anthropic','https://api.anthropic.com/v1/messages','claude-sonnet-5-5',1),
  ('Gemini','gemini','','gemini-2.0-flash',2),
  ('OpenAI','openai','https://api.openai.com/v1/chat/completions','gpt-4o-mini',3),
  ('OpenRouter','openai','https://openrouter.ai/api/v1/chat/completions','openai/gpt-4o-mini',4),
  ('Groq','openai','https://api.groq.com/openai/v1/chat/completions','llama-3.3-70b-versatile',5)
) v(name,kind,endpoint,model,priority)
where not exists (select 1 from providers);

alter table profiles enable row level security;
alter table providers enable row level security;
alter table payments enable row level security;
alter table settings enable row level security;
-- Siyosat yo'q: faqat server (service_role) ga ruxsat, brauzer to'g'ridan-to'g'ri o'qiy olmaydi.

create or replace function spend_credits(uid uuid, amt int) returns int
language plpgsql security definer as $$
declare r int;
begin
  update profiles set credits = credits - amt where id = uid and credits >= amt returning credits into r;
  return coalesce(r, -1);
end $$;

create or replace function add_credits(uid uuid, amt int) returns int
language plpgsql security definer as $$
declare r int;
begin
  update profiles set credits = greatest(credits + amt, 0) where id = uid returning credits into r;
  return coalesce(r, -1);
end $$;

revoke execute on function spend_credits(uuid,int), add_credits(uuid,int) from public, anon, authenticated;
grant execute on function spend_credits(uuid,int), add_credits(uuid,int) to service_role;
