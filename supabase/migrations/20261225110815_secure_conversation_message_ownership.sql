-- Secure chat history so authenticated users can only access messages
-- belonging to conversations they own.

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

create index if not exists messages_user_id_idx
  on public.messages(user_id);

create or replace function public.touch_conversation_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.conversations
  set updated_at = now()
  where id = new.conversation_id;
  return new;
end;
$$;
