-- Message O'Clock: Tables with suffix _message_o_clock

-- Users table for ranking (토스 userKey 기준)
CREATE TABLE IF NOT EXISTS users_message_o_clock (
  user_key BIGINT PRIMARY KEY,
  display_name TEXT NOT NULL DEFAULT '익명',
  message_count INT NOT NULL DEFAULT 0,
  hour_slots INT[] DEFAULT '{}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Messages table: one message per hour slot per day (선착순 1명)
CREATE TABLE IF NOT EXISTS messages_message_o_clock (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hour_slot SMALLINT NOT NULL CHECK (hour_slot >= 0 AND hour_slot <= 23),
  slot_date DATE NOT NULL,
  message TEXT NOT NULL,
  user_key BIGINT NOT NULL REFERENCES users_message_o_clock(user_key) ON DELETE CASCADE,
  user_display_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(slot_date, hour_slot)
);

-- Index for listing messages by date
CREATE INDEX IF NOT EXISTS idx_messages_message_o_clock_slot_date 
  ON messages_message_o_clock(slot_date DESC, hour_slot);

-- Index for user ranking
CREATE INDEX IF NOT EXISTS idx_users_message_o_clock_message_count 
  ON users_message_o_clock(message_count DESC);

-- Atomic increment of user stats (for submit-message)
CREATE OR REPLACE FUNCTION increment_user_stats_message_o_clock(p_user_key BIGINT, p_hour SMALLINT)
RETURNS void AS $$
BEGIN
  INSERT INTO users_message_o_clock (user_key, display_name, message_count, hour_slots)
  VALUES (p_user_key, '익명', 0, '{}')
  ON CONFLICT (user_key) DO NOTHING;
  
  UPDATE users_message_o_clock
  SET message_count = message_count + 1,
      hour_slots = array_append(COALESCE(hour_slots, '{}'), p_hour),
      updated_at = NOW()
  WHERE user_key = p_user_key;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RLS: allow public read for messages and users (for ranking)
ALTER TABLE messages_message_o_clock ENABLE ROW LEVEL SECURITY;
ALTER TABLE users_message_o_clock ENABLE ROW LEVEL SECURITY;

-- Anyone can read messages
CREATE POLICY "messages_read_public" ON messages_message_o_clock
  FOR SELECT USING (true);

-- Anyone can read users (for ranking)
CREATE POLICY "users_read_public" ON users_message_o_clock
  FOR SELECT USING (true);

-- INSERT/UPDATE/DELETE: No policy for anon = only service_role (Edge Functions) can write
