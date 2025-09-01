-- This script will set an existing user as an admin
-- Replace 'user-email@example.com' with the email of the user you want to make an admin

UPDATE users
SET is_admin = true
WHERE email = 'user-email@example.com';

-- Verify the update
SELECT id, email, name, is_admin
FROM users
WHERE email = 'user-email@example.com';

-- If you need to create a new admin user, you'll need to:
-- 1. Create the user through the Supabase Auth UI or API
-- 2. Then run this script to set them as an admin
