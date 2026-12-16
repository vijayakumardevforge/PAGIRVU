ALTER TABLE ngo_profiles
    ADD COLUMN IF NOT EXISTS accepts_money_donations BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE ngo_profiles
SET accepts_money_donations = TRUE
WHERE id IN (SELECT ngo_id FROM ngo_payment_details);
