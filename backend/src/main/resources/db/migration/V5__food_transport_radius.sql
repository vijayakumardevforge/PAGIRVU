ALTER TABLE food_donation_details
    ADD COLUMN IF NOT EXISTS allow_cross_district BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE food_donation_details
    ADD COLUMN IF NOT EXISTS max_transport_distance_km INTEGER;
