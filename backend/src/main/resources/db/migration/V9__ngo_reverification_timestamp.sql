ALTER TABLE ngo_profiles
    ADD COLUMN IF NOT EXISTS submitted_for_review_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE ngo_profiles
    ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP WITH TIME ZONE;

UPDATE ngo_profiles
SET submitted_for_review_at = COALESCE(
        (SELECT MAX(d.uploaded_at) FROM verification_documents d WHERE d.ngo_id = ngo_profiles.id),
        ngo_profiles.created_at
    ),
    reviewed_at = CASE
        WHEN ngo_profiles.verification_status IN ('VERIFIED', 'REJECTED') THEN ngo_profiles.updated_at
        ELSE NULL
    END
WHERE ngo_profiles.submitted_for_review_at IS NULL
  AND (
      ngo_profiles.verification_status IN ('VERIFIED', 'UNDER_REVIEW', 'REJECTED')
      OR EXISTS (SELECT 1 FROM verification_documents d WHERE d.ngo_id = ngo_profiles.id)
  );
