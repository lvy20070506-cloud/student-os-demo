ALTER TABLE student_os.courses ADD COLUMN IF NOT EXISTS color_mode text NOT NULL DEFAULT 'custom' CHECK (color_mode IN ('custom','theme'));
NOTIFY pgrst, 'reload schema';
