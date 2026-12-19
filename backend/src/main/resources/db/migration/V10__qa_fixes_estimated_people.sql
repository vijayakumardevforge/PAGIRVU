-- QA fixes: persist optional estimated_people on NGO food requirements
ALTER TABLE resource_requirements
    ADD COLUMN IF NOT EXISTS estimated_people INTEGER;
