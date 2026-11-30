-- AVCA Box Cricket - PostgreSQL schema
-- Safe to run multiple times.

CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  full_name      VARCHAR(60)  NOT NULL,
  email          VARCHAR(120) NOT NULL UNIQUE,
  phone          VARCHAR(10)  NOT NULL UNIQUE,
  password_hash  VARCHAR(100) NOT NULL,
  player_role    VARCHAR(20)  NOT NULL DEFAULT 'all_rounder'
                 CHECK (player_role IN ('batsman', 'bowler', 'all_rounder', 'wicket_keeper')),
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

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
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  cancelled_at     TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_bookings_date_status ON bookings (booking_date, status);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings (user_id, booking_date DESC);
