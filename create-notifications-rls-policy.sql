-- Create RLS policy for notifications table to allow inserts from server
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Policy for users to read their own notifications
CREATE POLICY "Users can read their own notifications" 
ON notifications FOR SELECT 
USING (auth.uid() = user_id);

-- Policy for users to update their own notifications (e.g., mark as read)
CREATE POLICY "Users can update their own notifications" 
ON notifications FOR UPDATE 
USING (auth.uid() = user_id);

-- Policy for users to delete their own notifications
CREATE POLICY "Users can delete their own notifications" 
ON notifications FOR DELETE 
USING (auth.uid() = user_id);

-- Policy to allow service role to insert notifications for any user
CREATE POLICY "Service role can insert notifications" 
ON notifications FOR INSERT 
WITH CHECK (true);

-- Grant permissions to authenticated users
GRANT SELECT, UPDATE, DELETE ON notifications TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE notifications_id_seq TO authenticated;
