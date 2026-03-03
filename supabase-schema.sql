-- ============================================
-- FairShare Database Schema
-- Run this in Supabase SQL Editor
-- ============================================

-- 1. Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  avatar_url TEXT DEFAULT '',
  default_currency TEXT NOT NULL DEFAULT 'INR',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Groups table
CREATE TABLE IF NOT EXISTS groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'other' CHECK (type IN ('home', 'trip', 'couple', 'other')),
  simplify_debts BOOLEAN NOT NULL DEFAULT true,
  category TEXT DEFAULT 'other',
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Group members table
CREATE TABLE IF NOT EXISTS group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL, -- can be a real user ID or a placeholder for non-app users
  name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  added_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Friends table
CREATE TABLE IF NOT EXISTS friends (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  friend_name TEXT NOT NULL,
  friend_email TEXT NOT NULL DEFAULT '',
  friend_user_id TEXT DEFAULT NULL, -- links to real user if they're on the platform
  balance DECIMAL(12,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR',
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Expenses table
CREATE TABLE IF NOT EXISTS expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  description TEXT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  category TEXT NOT NULL DEFAULT 'general',
  paid_by TEXT NOT NULL, -- user_id of who paid
  split_type TEXT NOT NULL DEFAULT 'equal' CHECK (split_type IN ('equal', 'exact', 'percentage', 'shares', 'lend')),
  group_id UUID REFERENCES groups(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT DEFAULT '',
  is_recurring BOOLEAN NOT NULL DEFAULT false,
  recurring_frequency TEXT CHECK (recurring_frequency IN ('weekly', 'monthly', 'yearly')),
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Expense splits table
CREATE TABLE IF NOT EXISTS expense_splits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id UUID NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  percentage DECIMAL(5,2) DEFAULT NULL,
  shares INTEGER DEFAULT NULL,
  is_payer BOOLEAN NOT NULL DEFAULT false
);

-- 7. Payments table
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_user_id TEXT NOT NULL,
  to_user_id TEXT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  group_id UUID REFERENCES groups(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  method TEXT DEFAULT 'cash',
  notes TEXT DEFAULT '',
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Activities table
CREATE TABLE IF NOT EXISTS activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL,
  description TEXT NOT NULL,
  amount DECIMAL(12,2) DEFAULT NULL,
  currency TEXT DEFAULT 'INR',
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  group_id UUID REFERENCES groups(id) ON DELETE SET NULL,
  related_id TEXT DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'expense',
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT false,
  related_id TEXT DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- Indexes for performance
-- ============================================
CREATE INDEX IF NOT EXISTS idx_group_members_group ON group_members(group_id);
CREATE INDEX IF NOT EXISTS idx_group_members_user ON group_members(user_id);
CREATE INDEX IF NOT EXISTS idx_friends_user ON friends(user_id);
CREATE INDEX IF NOT EXISTS idx_expenses_group ON expenses(group_id);
CREATE INDEX IF NOT EXISTS idx_expenses_created_by ON expenses(created_by);
CREATE INDEX IF NOT EXISTS idx_expense_splits_expense ON expense_splits(expense_id);
CREATE INDEX IF NOT EXISTS idx_payments_created_by ON payments(created_by);
CREATE INDEX IF NOT EXISTS idx_activities_user ON activities(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);

-- ============================================
-- Row Level Security (RLS)
-- ============================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE friends ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE expense_splits ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read/update their own profile
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Groups: users can manage groups they created or are members of
CREATE POLICY "Users can view groups they belong to" ON groups FOR SELECT
  USING (created_by = auth.uid() OR id IN (SELECT group_id FROM group_members WHERE added_by = auth.uid()));
CREATE POLICY "Users can create groups" ON groups FOR INSERT WITH CHECK (created_by = auth.uid());
CREATE POLICY "Users can update own groups" ON groups FOR UPDATE USING (created_by = auth.uid());
CREATE POLICY "Users can delete own groups" ON groups FOR DELETE USING (created_by = auth.uid());

-- Group members: tied to group access
CREATE POLICY "Users can view group members" ON group_members FOR SELECT
  USING (added_by = auth.uid());
CREATE POLICY "Users can add group members" ON group_members FOR INSERT WITH CHECK (added_by = auth.uid());
CREATE POLICY "Users can remove group members" ON group_members FOR DELETE USING (added_by = auth.uid());

-- Friends: users manage their own friends
CREATE POLICY "Users can view own friends" ON friends FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can add friends" ON friends FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update own friends" ON friends FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "Users can remove friends" ON friends FOR DELETE USING (user_id = auth.uid());

-- Expenses: users can manage expenses they created
CREATE POLICY "Users can view own expenses" ON expenses FOR SELECT USING (created_by = auth.uid());
CREATE POLICY "Users can create expenses" ON expenses FOR INSERT WITH CHECK (created_by = auth.uid());
CREATE POLICY "Users can update own expenses" ON expenses FOR UPDATE USING (created_by = auth.uid());
CREATE POLICY "Users can delete own expenses" ON expenses FOR DELETE USING (created_by = auth.uid());

-- Expense splits: tied to expense access
CREATE POLICY "Users can view own expense splits" ON expense_splits FOR SELECT
  USING (expense_id IN (SELECT id FROM expenses WHERE created_by = auth.uid()));
CREATE POLICY "Users can create expense splits" ON expense_splits FOR INSERT
  WITH CHECK (expense_id IN (SELECT id FROM expenses WHERE created_by = auth.uid()));
CREATE POLICY "Users can delete expense splits" ON expense_splits FOR DELETE
  USING (expense_id IN (SELECT id FROM expenses WHERE created_by = auth.uid()));

-- Payments: users manage their own payments
CREATE POLICY "Users can view own payments" ON payments FOR SELECT USING (created_by = auth.uid());
CREATE POLICY "Users can create payments" ON payments FOR INSERT WITH CHECK (created_by = auth.uid());
CREATE POLICY "Users can delete own payments" ON payments FOR DELETE USING (created_by = auth.uid());

-- Activities: users see their own activity
CREATE POLICY "Users can view own activities" ON activities FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can create activities" ON activities FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can delete activities" ON activities FOR DELETE USING (user_id = auth.uid());

-- Notifications: users manage their own notifications
CREATE POLICY "Users can view own notifications" ON notifications FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can create notifications" ON notifications FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update own notifications" ON notifications FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "Users can delete own notifications" ON notifications FOR DELETE USING (user_id = auth.uid());

-- ============================================
-- Auto-create profile on signup trigger
-- ============================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- Auto-update updated_at timestamp
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_groups_updated_at BEFORE UPDATE ON groups
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_expenses_updated_at BEFORE UPDATE ON expenses
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
