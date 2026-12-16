-- Store private uploaded verification documents and NGO UPI QR images in PostgreSQL BYTEA
-- so files survive ephemeral container restarts / redeploys while keeping disk fallback.

CREATE TABLE IF NOT EXISTS stored_private_files (
    file_reference VARCHAR(500) PRIMARY KEY,
    content_type VARCHAR(100) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    file_data BYTEA NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);
