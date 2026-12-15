-- Audit trail for person edits (see lib/change-log.ts).
-- One row per field change or structural action, with old/new values,
-- actor (signed-in user) and timestamp. Populated by server actions in
-- app/person/[id]/form-actions.ts and the photo upload route.

create table if not exists "family-tree".change_log (
    id             text primary key,
    person_id      text,          -- person the change is about
    person_name    text,          -- snapshot of the name at change time
    actor_email    text,          -- who made the change (session user)
    actor_person_id text,
    action         text not null, -- update | add_person | add_spouse | add_child | add_parent | add_comment | set_default_photo | photo_upload
    field          text,          -- changed column for action = 'update'
    old_value      text,
    new_value      text,
    created_at     timestamptz not null default now()
);

create index if not exists change_log_created_idx
    on "family-tree".change_log (created_at desc);
create index if not exists change_log_person_idx
    on "family-tree".change_log (person_id, created_at desc);
