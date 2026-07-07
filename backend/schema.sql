-- Raw PostgreSQL DDL Schema for AI Crime Intelligence Platform

-- 1. Districts Table
CREATE TABLE districts (
    district_id SERIAL PRIMARY KEY,
    district_name VARCHAR(255) NOT NULL,
    state VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 2. Police Stations Table
CREATE TABLE police_stations (
    station_id SERIAL PRIMARY KEY,
    station_name VARCHAR(255) NOT NULL,
    district_id INTEGER NOT NULL REFERENCES districts(district_id) ON DELETE CASCADE,
    station_code VARCHAR(100) NOT NULL UNIQUE,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    contact_number VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_police_station_latitude CHECK (latitude >= -90.0 AND latitude <= 90.0),
    CONSTRAINT chk_police_station_longitude CHECK (longitude >= -180.0 AND longitude <= 180.0)
);

-- 3. Users Table (Officers, Admins, Analysts)
CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(100) NOT NULL DEFAULT 'Analyst',
    badge_number VARCHAR(100) UNIQUE,
    station_id INTEGER REFERENCES police_stations(station_id) ON DELETE SET NULL,
    phone VARCHAR(100),
    is_verified BOOLEAN DEFAULT FALSE NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 4. Crime Categories Table
CREATE TABLE crime_categories (
    category_id SERIAL PRIMARY KEY,
    category_name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 5. Crime Locations Table
CREATE TABLE crime_locations (
    location_id SERIAL PRIMARY KEY,
    address VARCHAR(255) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    district_id INTEGER NOT NULL REFERENCES districts(district_id) ON DELETE CASCADE,
    police_station_id INTEGER NOT NULL REFERENCES police_stations(station_id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_crime_location_latitude CHECK (latitude >= -90.0 AND latitude <= 90.0),
    CONSTRAINT chk_crime_location_longitude CHECK (longitude >= -180.0 AND longitude <= 180.0)
);

-- 6. FIR Table
CREATE TABLE firs (
    fir_id SERIAL PRIMARY KEY,
    fir_number VARCHAR(255) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    crime_datetime TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    report_datetime TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    status VARCHAR(100) NOT NULL,
    priority VARCHAR(100) NOT NULL,
    category_id INTEGER NOT NULL REFERENCES crime_categories(category_id) ON DELETE RESTRICT,
    location_id INTEGER NOT NULL REFERENCES crime_locations(location_id) ON DELETE RESTRICT,
    officer_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    station_id INTEGER NOT NULL REFERENCES police_stations(station_id) ON DELETE RESTRICT,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 7. Victims Table
CREATE TABLE victims (
    victim_id SERIAL PRIMARY KEY,
    fir_id INTEGER NOT NULL REFERENCES firs(fir_id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    gender VARCHAR(100),
    age INTEGER,
    phone VARCHAR(100),
    address TEXT,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_victim_age CHECK (age > 0)
);

-- 8. Suspects Table
CREATE TABLE suspects (
    suspect_id SERIAL PRIMARY KEY,
    fir_id INTEGER NOT NULL REFERENCES firs(fir_id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    alias VARCHAR(255),
    gender VARCHAR(100),
    age INTEGER,
    criminal_history TEXT,
    wanted_status VARCHAR(100) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_suspect_age CHECK (age > 0)
);

-- 9. Evidence Table
CREATE TABLE evidence (
    evidence_id SERIAL PRIMARY KEY,
    fir_id INTEGER NOT NULL REFERENCES firs(fir_id) ON DELETE CASCADE,
    type VARCHAR(255) NOT NULL,
    description TEXT,
    storage_location VARCHAR(255),
    chain_of_custody TEXT,
    status VARCHAR(100) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 10. Investigations Table
CREATE TABLE investigations (
    investigation_id SERIAL PRIMARY KEY,
    fir_id INTEGER NOT NULL REFERENCES firs(fir_id) ON DELETE CASCADE,
    lead_officer_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
    start_date TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    end_date TIMESTAMP WITHOUT TIME ZONE,
    status VARCHAR(100) NOT NULL,
    remarks TEXT,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 11. Vehicles Table
CREATE TABLE vehicles (
    vehicle_id SERIAL PRIMARY KEY,
    fir_id INTEGER NOT NULL REFERENCES firs(fir_id) ON DELETE CASCADE,
    registration_number VARCHAR(100) UNIQUE,
    vehicle_type VARCHAR(100) NOT NULL,
    brand VARCHAR(100),
    model VARCHAR(100),
    color VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 12. Weapons Table
CREATE TABLE weapons (
    weapon_id SERIAL PRIMARY KEY,
    fir_id INTEGER NOT NULL REFERENCES firs(fir_id) ON DELETE CASCADE,
    weapon_type VARCHAR(100) NOT NULL,
    serial_number VARCHAR(100),
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 13. Financial Transactions Table
CREATE TABLE financial_transactions (
    transaction_id SERIAL PRIMARY KEY,
    fir_id INTEGER NOT NULL REFERENCES firs(fir_id) ON DELETE CASCADE,
    transaction_type VARCHAR(100) NOT NULL,
    amount DOUBLE PRECISION NOT NULL,
    currency VARCHAR(50) DEFAULT 'INR' NOT NULL,
    transaction_date TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    bank_name VARCHAR(100),
    account_number VARCHAR(100),
    remarks TEXT,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT chk_transaction_amount CHECK (amount >= 0.0)
);

-- Indexes for performance tuning
CREATE INDEX idx_firs_fir_number ON firs(fir_number);
CREATE INDEX idx_firs_crime_datetime ON firs(crime_datetime);
CREATE INDEX idx_firs_status ON firs(status);
CREATE INDEX idx_firs_priority ON firs(priority);
CREATE INDEX idx_police_stations_district_id ON police_stations(district_id);
CREATE INDEX idx_firs_station_id ON firs(station_id);
CREATE INDEX idx_firs_category_id ON firs(category_id);
CREATE INDEX idx_investigations_lead_officer_id ON investigations(lead_officer_id);
CREATE INDEX idx_suspects_wanted_status ON suspects(wanted_status);
CREATE INDEX idx_vehicles_registration_number ON vehicles(registration_number);
CREATE INDEX idx_financial_transactions_transaction_date ON financial_transactions(transaction_date);
