-- StudyAI Supabase PostgreSQL + pgvector Schema
-- Run this migration in the Supabase SQL Editor.

create extension if not exists "pgcrypto";
create extension if not exists "vector";

-- 1. Profiles & session restoration state
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  theme_preference text not null default 'system' check (theme_preference in ('light', 'dark', 'system')),
  onboarding_completed boolean not null default false,
  last_document_id uuid,
  last_page_number integer default 1,
  last_conversation_id uuid,
  last_scroll_position numeric default 0,
  last_active_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Documents
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  file_name text not null,
  storage_path text not null,
  file_size bigint not null default 0,
  mime_type text not null default 'application/pdf',
  file_hash text,
  page_count integer not null default 0,
  status text not null default 'uploading' check (status in ('uploading', 'extracting', 'embedding', 'ready', 'failed')),
  error_message text,
  toc_json jsonb not null default '[]'::jsonb,
  last_opened_at timestamptz,
  last_page_number integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_documents_user_id on public.documents(user_id);
create index if not exists idx_documents_hash on public.documents(user_id, file_hash);

-- 3. Extracted pages (preserving original PDF page numbers)
create table if not exists public.document_pages (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  page_number integer not null,
  heading text,
  text_content text not null default '',
  word_count integer not null default 0,
  created_at timestamptz not null default now(),
  unique(document_id, page_number)
);

create index if not exists idx_document_pages_doc on public.document_pages(document_id, page_number);

-- 4. Semantic RAG chunks + pgvector embeddings
create table if not exists public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  page_number integer not null,
  chunk_index integer not null,
  content text not null,
  token_count integer not null default 0,
  embedding vector(1536),
  created_at timestamptz not null default now()
);

create index if not exists idx_document_chunks_doc on public.document_chunks(document_id, page_number);
create index if not exists idx_document_chunks_embedding on public.document_chunks
  using ivfflat (embedding vector_cosine_ops) with (lists = 100);

-- 5. Page-level learning progress
create table if not exists public.page_progress (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  page_number integer not null,
  status text not null default 'not_visited' check (status in ('not_visited', 'visited', 'reading', 'partially_studied', 'studied', 'reviewed')),
  manual_status_override text check (manual_status_override in ('not_visited', 'visited', 'reading', 'partially_studied', 'studied', 'reviewed')),
  active_reading_seconds integer not null default 0,
  visit_count integer not null default 0,
  questions_count integer not null default 0,
  explanations_count integer not null default 0,
  bookmarks_count integer not null default 0,
  highlights_count integer not null default 0,
  quiz_score numeric,
  engagement_score numeric not null default 0,
  mastery_score numeric not null default 0,
  overall_score numeric not null default 0,
  scroll_ratio numeric not null default 0,
  first_visited_at timestamptz,
  last_visited_at timestamptz,
  updated_at timestamptz not null default now(),
  unique(document_id, page_number)
);

create index if not exists idx_page_progress_user_doc on public.page_progress(user_id, document_id);

-- 6. Study sessions (active time heartbeats)
create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid references public.documents(id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  last_heartbeat_at timestamptz not null default now(),
  active_seconds integer not null default 0,
  pages_visited integer[] not null default '{}',
  is_active boolean not null default true
);

create index if not exists idx_study_sessions_user on public.study_sessions(user_id, started_at desc);

-- 7. AI Conversations & Messages
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  title text not null default 'New study chat',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  citations jsonb not null default '[]'::jsonb,
  action_type text,
  target_page integer,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation on public.messages(conversation_id, created_at asc);

-- 8. Bookmarks & Highlights
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  page_number integer not null,
  label text not null default 'Bookmarked page',
  note text,
  created_at timestamptz not null default now(),
  unique(document_id, user_id, page_number)
);

create table if not exists public.highlights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  page_number integer not null,
  selected_text text not null,
  color text not null default '#7c3aed',
  note text,
  rects jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 9. Quizzes & Attempts
create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  title text not null,
  page_numbers integer[] not null default '{}',
  questions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  score_percent numeric not null default 0,
  correct_count integer not null default 0,
  total_count integer not null default 0,
  page_scores jsonb not null default '{}'::jsonb,
  completed_at timestamptz not null default now()
);

-- 10. Activity events
create table if not exists public.activity_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid references public.documents(id) on delete cascade,
  page_number integer,
  event_type text not null check (event_type in (
    'page_view',
    'question_asked',
    'explanation_generated',
    'bookmark_added',
    'highlight_added',
    'quiz_completed',
    'status_updated',
    'document_uploaded',
    'review_completed'
  )),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_events_user_created on public.activity_events(user_id, created_at desc);

-- Vector search RPC function
create or replace function public.match_document_chunks(
  query_embedding vector(1536),
  match_document_id uuid,
  match_count int default 6,
  match_threshold float default 0.25
)
returns table (
  id uuid,
  page_number integer,
  chunk_index integer,
  content text,
  similarity float
)
language sql stable
as $$
  select
    c.id,
    c.page_number,
    c.chunk_index,
    c.content,
    1 - (c.embedding <=> query_embedding) as similarity
  from public.document_chunks c
  where c.document_id = match_document_id
    and c.user_id = auth.uid()
    and c.embedding is not null
    and 1 - (c.embedding <=> query_embedding) > match_threshold
  order by c.embedding <=> query_embedding
  limit match_count;
$$;

-- Trigger to auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.documents enable row level security;
alter table public.document_pages enable row level security;
alter table public.document_chunks enable row level security;
alter table public.page_progress enable row level security;
alter table public.study_sessions enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.bookmarks enable row level security;
alter table public.highlights enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.activity_events enable row level security;

create policy "Users manage own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "Users manage own documents" on public.documents
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own document_pages" on public.document_pages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own document_chunks" on public.document_chunks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own page_progress" on public.page_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own study_sessions" on public.study_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own conversations" on public.conversations
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own messages" on public.messages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own bookmarks" on public.bookmarks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own highlights" on public.highlights
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own quizzes" on public.quizzes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own quiz_attempts" on public.quiz_attempts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own activity_events" on public.activity_events
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Private storage bucket for PDFs
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 52428800, array['application/pdf'])
on conflict (id) do nothing;

create policy "Users upload own PDFs" on storage.objects
  for insert with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users read own PDFs" on storage.objects
  for select using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users delete own PDFs" on storage.objects
  for delete using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
