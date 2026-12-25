-- KingMaim AI: conversation storage
-- Run this file in Supabase Dashboard > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New chat',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists conversations_user_updated_idx
  on public.conversations(user_id, updated_at desc);
create index if not exists messages_conversation_created_idx
  on public.messages(conversation_id, created_at);
create index if not exists messages_user_id_idx
  on public.messages(user_id);

alter table public.conversations enable row level security;
alter table public.messages enable row level security;

drop policy if exists "Users manage their own conversations" on public.conversations;
create policy "Users manage their own conversations"
  on public.conversations
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users manage their own messages" on public.messages;
create policy "Users manage their own messages"
  on public.messages
  for all
  to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.conversations as conversation
      where conversation.id = messages.conversation_id
        and conversation.user_id = (select auth.uid())
    )
  )
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.conversations as conversation
      where conversation.id = messages.conversation_id
        and conversation.user_id = (select auth.uid())
    )
  );

grant select, insert, update, delete
  on public.conversations, public.messages
  to authenticated;

create or replace function public.touch_conversation_updated_at()
returns trigger language plpgsql
set search_path = ''
as $
begin
  update public.conversations
  set updated_at = now()
  where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists messages_touch_conversation on public.messages;
create trigger messages_touch_conversation
after insert on public.messages
for each row execute function public.touch_conversation_updated_at();
