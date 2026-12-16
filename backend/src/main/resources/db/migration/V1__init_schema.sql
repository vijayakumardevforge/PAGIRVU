-- Pagirvu Initial Normalized Relational Schema (PostgreSQL 18 + Flyway)

CREATE TABLE users (
    id UUID PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(180) NOT NULL,
    phone_number VARCHAR(32) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL,
    account_status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_users_email UNIQUE (email)
);

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    token_hash VARCHAR(128) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_refresh_tokens_hash UNIQUE (token_hash),
    CONSTRAINT fk_refresh_tokens_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE districts (
    id UUID PRIMARY KEY,
    district_name VARCHAR(100) NOT NULL,
    district_code VARCHAR(16) NOT NULL,
    CONSTRAINT uk_districts_name UNIQUE (district_name),
    CONSTRAINT uk_districts_code UNIQUE (district_code)
);

CREATE TABLE provider_profiles (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    provider_name VARCHAR(200) NOT NULL,
    provider_classification VARCHAR(30) NOT NULL,
    is_individual_organizer BOOLEAN NOT NULL DEFAULT FALSE,
    offers_food BOOLEAN NOT NULL DEFAULT TRUE,
    offers_goods BOOLEAN NOT NULL DEFAULT FALSE,
    registration_number VARCHAR(100),
    contact_email VARCHAR(180),
    contact_phone VARCHAR(32),
    district_id UUID NOT NULL,
    address VARCHAR(500),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    description TEXT,
    verification_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    rejection_reason TEXT,
    reviewed_by UUID,
    reviewed_at TIMESTAMP WITH TIME ZONE,
    submitted_for_review_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_provider_profiles_user UNIQUE (user_id),
    CONSTRAINT fk_provider_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_provider_profiles_district FOREIGN KEY (district_id) REFERENCES districts (id),
    CONSTRAINT fk_provider_profiles_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL
);

CREATE TABLE event_provider_details (
    id UUID PRIMARY KEY,
    provider_id UUID NOT NULL,
    organizer_name VARCHAR(150) NOT NULL,
    email VARCHAR(180) NOT NULL,
    phone_number VARCHAR(32) NOT NULL,
    event_name VARCHAR(200) NOT NULL,
    event_date DATE NOT NULL,
    event_location VARCHAR(500) NOT NULL,
    district_id UUID NOT NULL,
    identity_declaration_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_event_provider_details_provider UNIQUE (provider_id),
    CONSTRAINT fk_event_details_provider FOREIGN KEY (provider_id) REFERENCES provider_profiles (id) ON DELETE CASCADE,
    CONSTRAINT fk_event_details_district FOREIGN KEY (district_id) REFERENCES districts (id)
);

CREATE TABLE ngo_profiles (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    trust_name VARCHAR(200) NOT NULL,
    contact_person VARCHAR(150) NOT NULL,
    contact_email VARCHAR(180) NOT NULL,
    contact_phone VARCHAR(32) NOT NULL,
    district_id UUID NOT NULL,
    address VARCHAR(500) NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    registration_details VARCHAR(255) NOT NULL,
    verification_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    rejection_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_ngo_profiles_user UNIQUE (user_id),
    CONSTRAINT fk_ngo_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_ngo_profiles_district FOREIGN KEY (district_id) REFERENCES districts (id)
);

CREATE TABLE ngo_payment_details (
    id UUID PRIMARY KEY,
    ngo_id UUID NOT NULL,
    bank_name VARCHAR(150) NOT NULL,
    branch_name VARCHAR(150) NOT NULL,
    account_holder_name VARCHAR(150) NOT NULL,
    account_number_encrypted TEXT NOT NULL,
    ifsc_code VARCHAR(20) NOT NULL,
    upi_id VARCHAR(150) NOT NULL,
    qr_image_reference VARCHAR(500),
    qr_original_filename VARCHAR(255),
    payment_instructions TEXT NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_ngo_payment_details_ngo UNIQUE (ngo_id),
    CONSTRAINT fk_ngo_payment_ngo FOREIGN KEY (ngo_id) REFERENCES ngo_profiles (id) ON DELETE CASCADE
);

CREATE TABLE verification_documents (
    id UUID PRIMARY KEY,
    provider_id UUID,
    ngo_id UUID,
    document_type VARCHAR(50) NOT NULL,
    custom_document_label VARCHAR(150),
    file_reference VARCHAR(500) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    content_type VARCHAR(100) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    verification_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    rejection_reason TEXT,
    reviewed_by UUID,
    uploaded_at TIMESTAMP WITH TIME ZONE NOT NULL,
    reviewed_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT fk_verif_docs_provider FOREIGN KEY (provider_id) REFERENCES provider_profiles (id) ON DELETE CASCADE,
    CONSTRAINT fk_verif_docs_ngo FOREIGN KEY (ngo_id) REFERENCES ngo_profiles (id) ON DELETE CASCADE,
    CONSTRAINT fk_verif_docs_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL
);

CREATE TABLE donations (
    id UUID PRIMARY KEY,
    provider_id UUID NOT NULL,
    target_ngo_id UUID,
    donation_type VARCHAR(20) NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    district_id UUID NOT NULL,
    pickup_address VARCHAR(500) NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    donation_status VARCHAR(30) NOT NULL,
    available_until TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_donations_provider FOREIGN KEY (provider_id) REFERENCES provider_profiles (id) ON DELETE CASCADE,
    CONSTRAINT fk_donations_target_ngo FOREIGN KEY (target_ngo_id) REFERENCES ngo_profiles (id) ON DELETE SET NULL,
    CONSTRAINT fk_donations_district FOREIGN KEY (district_id) REFERENCES districts (id)
);

CREATE TABLE food_donation_details (
    id UUID PRIMARY KEY,
    donation_id UUID NOT NULL,
    food_type VARCHAR(30) NOT NULL,
    meal_category VARCHAR(30) NOT NULL,
    preparation_packaging_description TEXT NOT NULL,
    serving_method VARCHAR(30) NOT NULL,
    other_serving_description TEXT,
    servings_count INTEGER NOT NULL,
    remaining_servings INTEGER NOT NULL,
    preparation_datetime TIMESTAMP WITH TIME ZONE NOT NULL,
    best_before_datetime TIMESTAMP WITH TIME ZONE NOT NULL,
    storage_instructions TEXT,
    food_safety_information TEXT,
    unserved_human_consumable_confirmed BOOLEAN NOT NULL DEFAULT TRUE,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT uk_food_details_donation UNIQUE (donation_id),
    CONSTRAINT fk_food_details_donation FOREIGN KEY (donation_id) REFERENCES donations (id) ON DELETE CASCADE,
    CONSTRAINT chk_food_servings_positive CHECK (servings_count > 0 AND remaining_servings >= 0)
);

CREATE TABLE goods_donation_details (
    id UUID PRIMARY KEY,
    donation_id UUID NOT NULL,
    category VARCHAR(50) NOT NULL,
    item_condition VARCHAR(30) NOT NULL,
    total_quantity INTEGER NOT NULL,
    remaining_quantity INTEGER NOT NULL,
    quantity_unit VARCHAR(30) NOT NULL,
    availability_date DATE NOT NULL,
    version BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT uk_goods_details_donation UNIQUE (donation_id),
    CONSTRAINT fk_goods_details_donation FOREIGN KEY (donation_id) REFERENCES donations (id) ON DELETE CASCADE,
    CONSTRAINT chk_goods_qty_positive CHECK (total_quantity > 0 AND remaining_quantity >= 0)
);

CREATE TABLE donation_requests (
    id UUID PRIMARY KEY,
    donation_id UUID NOT NULL,
    ngo_id UUID NOT NULL,
    requested_quantity INTEGER NOT NULL,
    request_message TEXT,
    request_status VARCHAR(30) NOT NULL,
    requested_at TIMESTAMP WITH TIME ZONE NOT NULL,
    responded_at TIMESTAMP WITH TIME ZONE,
    response_message TEXT,
    CONSTRAINT fk_requests_donation FOREIGN KEY (donation_id) REFERENCES donations (id) ON DELETE CASCADE,
    CONSTRAINT fk_requests_ngo FOREIGN KEY (ngo_id) REFERENCES ngo_profiles (id) ON DELETE CASCADE,
    CONSTRAINT chk_request_qty_positive CHECK (requested_quantity > 0)
);

CREATE TABLE deliveries (
    id UUID PRIMARY KEY,
    donation_request_id UUID NOT NULL,
    pickup_contact VARCHAR(150) NOT NULL,
    pickup_scheduled_at TIMESTAMP WITH TIME ZONE,
    actual_pickup_at TIMESTAMP WITH TIME ZONE,
    delivery_completed_at TIMESTAMP WITH TIME ZONE,
    delivery_status VARCHAR(30) NOT NULL,
    delivery_notes TEXT,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_deliveries_request UNIQUE (donation_request_id),
    CONSTRAINT fk_deliveries_request FOREIGN KEY (donation_request_id) REFERENCES donation_requests (id) ON DELETE CASCADE
);

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY,
    actor_user_id UUID,
    action VARCHAR(100) NOT NULL,
    target_entity VARCHAR(100) NOT NULL,
    target_id VARCHAR(100),
    description TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_audit_logs_actor FOREIGN KEY (actor_user_id) REFERENCES users (id) ON DELETE SET NULL
);

CREATE INDEX idx_users_role ON users (role);
CREATE INDEX idx_refresh_tokens_user ON refresh_tokens (user_id);
CREATE INDEX idx_provider_profiles_district ON provider_profiles (district_id);
CREATE INDEX idx_provider_profiles_verif ON provider_profiles (verification_status);
CREATE INDEX idx_ngo_profiles_district ON ngo_profiles (district_id);
CREATE INDEX idx_verif_docs_provider ON verification_documents (provider_id);
CREATE INDEX idx_verif_docs_ngo ON verification_documents (ngo_id);
CREATE INDEX idx_donations_type_status ON donations (donation_type, donation_status);
CREATE INDEX idx_donations_district ON donations (district_id);
CREATE INDEX idx_donations_provider ON donations (provider_id);
CREATE INDEX idx_donations_target_ngo ON donations (target_ngo_id);
CREATE INDEX idx_requests_donation_ngo ON donation_requests (donation_id, ngo_id, request_status);
CREATE INDEX idx_requests_ngo ON donation_requests (ngo_id);
CREATE INDEX idx_audit_logs_created ON audit_logs (created_at);
