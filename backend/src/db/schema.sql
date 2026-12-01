-- AVCA Box Cricket - PostgreSQL schema
-- Safe to run multiple times.

CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  full_name      VARCHAR(60)  NOT NULL,
  email          VARCHAR(120) NOT NULL UNIQUE,
  phone          VARCHAR(10)  NOT NULL UNIQUE,
  password_hash  VARCHAR(100) NOT NULL,
  role           VARCHAR(12)  NOT NULL DEFAULT 'player'
                 CHECK (role IN ('player', 'admin')),
  player_role    VARCHAR(20)  NOT NULL DEFAULT 'all_rounder'
                 CHECK (player_role IN ('batsman', 'bowler', 'all_rounder', 'wicket_keeper')),
  avatar_url     TEXT,
  session_version INTEGER    NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(12) NOT NULL DEFAULT 'player';
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS session_version INTEGER NOT NULL DEFAULT 0;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_role_check') THEN
    ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('player', 'admin'));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS bookings (
  id               SERIAL PRIMARY KEY,
  booking_code     VARCHAR(12)  NOT NULL UNIQUE,
  user_id          INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  booking_date     DATE         NOT NULL,
  start_minute     INTEGER      NOT NULL CHECK (start_minute >= 0 AND start_minute < 1440),
  paid_minutes     INTEGER      NOT NULL CHECK (paid_minutes > 0),
  bonus_minutes    INTEGER      NOT NULL DEFAULT 0 CHECK (bonus_minutes >= 0),
  end_minute       INTEGER      NOT NULL CHECK (end_minute > start_minute AND end_minute <= 1440),
  group_type       VARCHAR(20)  NOT NULL CHECK (group_type IN ('friends', 'family', 'corporate')),
  players_count    INTEGER      NOT NULL CHECK (players_count BETWEEN 2 AND 24),
  team_name        VARCHAR(40),
  hourly_rate      NUMERIC(10,2) NOT NULL,
  base_amount      NUMERIC(10,2) NOT NULL,
  discount_amount  NUMERIC(10,2) NOT NULL DEFAULT 0,
  total_amount     NUMERIC(10,2) NOT NULL,
  offers_applied   TEXT[]       NOT NULL DEFAULT '{}',
  status           VARCHAR(12)  NOT NULL DEFAULT 'confirmed'
                   CHECK (status IN ('confirmed', 'cancelled')),
  payment_status   VARCHAR(12)  NOT NULL DEFAULT 'verified'
                   CHECK (payment_status IN ('reported', 'verified', 'rejected')),
  payment_verified_at TIMESTAMPTZ,
  payment_verified_by INTEGER REFERENCES users(id),
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  cancelled_at     TIMESTAMPTZ
);

ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_status VARCHAR(12) NOT NULL DEFAULT 'verified';
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_verified_at TIMESTAMPTZ;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_verified_by INTEGER REFERENCES users(id);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'bookings_payment_status_check') THEN
    ALTER TABLE bookings ADD CONSTRAINT bookings_payment_status_check
      CHECK (payment_status IN ('reported', 'verified', 'rejected'));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  VARCHAR(64) NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  used_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_password_reset_user ON password_reset_tokens (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS venue_media (
  id            SERIAL PRIMARY KEY,
  url           TEXT NOT NULL,
  resource_type VARCHAR(8) NOT NULL CHECK (resource_type IN ('image', 'video')),
  title         VARCHAR(80) NOT NULL,
  is_published  BOOLEAN NOT NULL DEFAULT TRUE,
  created_by    INTEGER NOT NULL REFERENCES users(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bookings_date_status ON bookings (booking_date, status);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings (user_id, booking_date DESC);
CREATE INDEX IF NOT EXISTS idx_venue_media_published ON venue_media (is_published, created_at DESC);
