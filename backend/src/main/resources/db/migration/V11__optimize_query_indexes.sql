-- Normalize user emails safely to lowercase so exact lookups use the uk_users_email B-tree index.
UPDATE users u
SET email = LOWER(TRIM(email))
WHERE email <> LOWER(TRIM(email))
  AND NOT EXISTS (
      SELECT 1
      FROM users u2
      WHERE u2.id <> u.id
        AND LOWER(TRIM(u2.email)) = LOWER(TRIM(u.email))
  );

-- Performance indexes for frequently queried foreign keys, verification queues, public summary, and sync queries.
CREATE INDEX IF NOT EXISTS idx_ngo_profiles_verif ON ngo_profiles (verification_status);
CREATE INDEX IF NOT EXISTS idx_verif_docs_status_uploaded ON verification_documents (verification_status, uploaded_at);
CREATE INDEX IF NOT EXISTS idx_donations_provider_created ON donations (provider_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_requests_ngo_requested ON donation_requests (ngo_id, requested_at DESC);
CREATE INDEX IF NOT EXISTS idx_distributions_ngo_created ON distribution_records (ngo_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_money_status ON money_donations (confirmation_status);
CREATE INDEX IF NOT EXISTS idx_deliveries_req_updated ON deliveries (donation_request_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_created ON audit_logs (actor_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_target_created ON audit_logs (target_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_active ON refresh_tokens (user_id, revoked);
