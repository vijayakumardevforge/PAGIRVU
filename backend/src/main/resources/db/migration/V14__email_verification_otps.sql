-- Support Email OTP verification during manual Email+Password registration
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS email_verification_otps (
    id UUID PRIMARY KEY,
    email VARCHAR(180) NOT NULL,
    otp_hash VARCHAR(128) NOT NULL,
    proof_token_hash VARCHAR(128),
    attempt_count INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    verified_at TIMESTAMP WITH TIME ZONE,
    used_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS uk_email_verif_otps_proof
    ON email_verification_otps (proof_token_hash);

CREATE INDEX IF NOT EXISTS idx_email_verif_otps_email_created
    ON email_verification_otps (email, created_at DESC);
