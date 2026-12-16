-- Extend schema for full-project workflows: NGO resource requirements, handover batch fields,
-- request negotiation, beneficiary distribution records, direct money tracking, and contact submissions.

CREATE TABLE resource_requirements (
    id UUID PRIMARY KEY,
    ngo_id UUID NOT NULL,
    donation_type VARCHAR(20) NOT NULL,
    title VARCHAR(200) NOT NULL,
    meal_category VARCHAR(30),
    goods_category VARCHAR(50),
    description TEXT,
    required_quantity INTEGER NOT NULL,
    quantity_unit VARCHAR(30) NOT NULL,
    required_date DATE NOT NULL,
    location VARCHAR(500) NOT NULL,
    notes TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_requirements_ngo FOREIGN KEY (ngo_id) REFERENCES ngo_profiles (id) ON DELETE CASCADE,
    CONSTRAINT chk_requirement_qty_positive CHECK (required_quantity > 0)
);

ALTER TABLE donation_requests ADD COLUMN IF NOT EXISTS initiated_by VARCHAR(20) NOT NULL DEFAULT 'NGO';
ALTER TABLE donation_requests ADD COLUMN IF NOT EXISTS revised_quantity INTEGER;
ALTER TABLE donation_requests ADD COLUMN IF NOT EXISTS requirement_id UUID;
ALTER TABLE donation_requests ADD CONSTRAINT fk_requests_requirement
    FOREIGN KEY (requirement_id) REFERENCES resource_requirements (id) ON DELETE SET NULL;

ALTER TABLE deliveries DROP CONSTRAINT IF EXISTS uk_deliveries_request;
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS batch_label VARCHAR(120);
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS quantity_sent INTEGER;
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS quantity_received INTEGER;
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS condition_note TEXT;
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS discrepancy_flagged BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE deliveries ADD COLUMN IF NOT EXISTS discrepancy_resolution_note TEXT;

CREATE TABLE distribution_records (
    id UUID PRIMARY KEY,
    delivery_id UUID NOT NULL,
    ngo_id UUID NOT NULL,
    donation_type VARCHAR(20) NOT NULL,
    distributed_quantity INTEGER NOT NULL,
    distribution_date DATE NOT NULL,
    beneficiary_summary VARCHAR(255) NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_dist_delivery FOREIGN KEY (delivery_id) REFERENCES deliveries (id) ON DELETE CASCADE,
    CONSTRAINT fk_dist_ngo FOREIGN KEY (ngo_id) REFERENCES ngo_profiles (id) ON DELETE CASCADE,
    CONSTRAINT chk_dist_qty_positive CHECK (distributed_quantity > 0)
);

CREATE TABLE money_donations (
    id UUID PRIMARY KEY,
    donor_provider_id UUID NOT NULL,
    ngo_id UUID NOT NULL,
    reported_amount NUMERIC(12, 2) NOT NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    contribution_date DATE NOT NULL,
    reference_note VARCHAR(200) NOT NULL,
    donor_note TEXT,
    confirmation_status VARCHAR(30) NOT NULL DEFAULT 'REPORTED',
    confirmed_amount NUMERIC(12, 2),
    ngo_note TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    confirmed_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT fk_money_provider FOREIGN KEY (donor_provider_id) REFERENCES provider_profiles (id) ON DELETE CASCADE,
    CONSTRAINT fk_money_ngo FOREIGN KEY (ngo_id) REFERENCES ngo_profiles (id) ON DELETE CASCADE,
    CONSTRAINT chk_money_amount_positive CHECK (reported_amount > 0)
);

CREATE TABLE contact_messages (
    id UUID PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(180) NOT NULL,
    organisation_name VARCHAR(200),
    subject VARCHAR(250) NOT NULL,
    message TEXT NOT NULL,
    submitted_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_requirements_ngo ON resource_requirements (ngo_id);
CREATE INDEX idx_requirements_type_status ON resource_requirements (donation_type, status);
CREATE INDEX idx_distributions_delivery ON distribution_records (delivery_id);
CREATE INDEX idx_money_provider ON money_donations (donor_provider_id);
CREATE INDEX idx_money_ngo ON money_donations (ngo_id);
CREATE INDEX idx_deliveries_req ON deliveries (donation_request_id);
