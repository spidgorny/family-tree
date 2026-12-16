-- Run once against the trusted existing database before deploying email sign-in.
-- Duplicate normalized email addresses cause the transaction to fail: resolve
-- them explicitly before rerunning rather than assigning an account arbitrarily.
BEGIN;

CREATE TABLE "family-tree".auth_accounts (
    person_id varchar(100) PRIMARY KEY REFERENCES "family-tree".people(id),
    email text NOT NULL UNIQUE CHECK (email = lower(trim(email))),
    enabled boolean NOT NULL DEFAULT true
);

INSERT INTO "family-tree".auth_accounts (person_id, email)
SELECT id, lower(trim(email))
FROM "family-tree".people
WHERE alive = 1 AND email IS NOT NULL AND trim(email) <> '';

CREATE TABLE "family-tree".auth_tokens (
    token_hash char(64) PRIMARY KEY,
    person_id varchar(100) NOT NULL REFERENCES "family-tree".auth_accounts(person_id) ON DELETE CASCADE,
    email text NOT NULL,
    browser_hash char(64) NOT NULL,
    expires_at timestamptz NOT NULL
);
CREATE INDEX auth_tokens_expires_at_idx ON "family-tree".auth_tokens (expires_at);

CREATE TABLE "family-tree".auth_request_limits (
    key text PRIMARY KEY,
    attempts integer NOT NULL,
    window_start timestamptz NOT NULL
);
CREATE INDEX auth_request_limits_window_start_idx ON "family-tree".auth_request_limits (window_start);

COMMIT;
