-- Function to find or create a conversation between two users
CREATE OR REPLACE FUNCTION find_or_create_conversation(
  user1_id UUID,
  user2_id UUID
) 
RETURNS UUID
LANGUAGE plpgsql
AS $$
DECLARE
  existing_conversation_id UUID;
  new_conversation_id UUID;
BEGIN
  -- Check if a conversation already exists between these users
  SELECT id INTO existing_conversation_id
  FROM conversations
  WHERE (user1_id = $1 AND user2_id = $2) OR (user1_id = $2 AND user2_id = $1)
  LIMIT 1;
  
  -- If conversation exists, return its ID
  IF existing_conversation_id IS NOT NULL THEN
    RETURN existing_conversation_id;
  END IF;
  
  -- Otherwise, create a new conversation
  INSERT INTO conversations (user1_id, user2_id, created_at, updated_at)
  VALUES ($1, $2, NOW(), NOW())
  RETURNING id INTO new_conversation_id;
  
  RETURN new_conversation_id;
END;
$$;
