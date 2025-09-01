# Plan Dropper

A simple app to share your plans with the world.

## Project Structure

- `/app`: Next.js App Router files
- `/components`: React components
- `/lib`: Utility functions and types
- `/public`: Static assets

## Supabase Edge Functions

This project requires Supabase Edge Functions that need to be deployed separately to Supabase. These functions are not included in the Vercel deployment.

### Function: check-username

\`\`\`typescript
// check-username/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  try {
    const { username } = await req.json()

    if (!username) {
      return new Response(JSON.stringify({ error: "Username is required" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      })
    }

    // Create a Supabase client with the service role key
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || ""
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || ""
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Check if username exists in user metadata
    const { data, error } = await supabase
      .from("auth.users")
      .select("id")
      .eq("raw_user_meta_data->>username", username.toLowerCase())
      .maybeSingle()

    if (error) {
      console.error("Error checking username:", error)
      return new Response(JSON.stringify({ error: "Failed to check username" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      })
    }

    return new Response(JSON.stringify({ exists: !!data }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    })
  } catch (error) {
    console.error("Error:", error)
    return new Response(JSON.stringify({ error: "Internal Server Error" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    })
  }
})
\`\`\`

### Function: get-user-by-username

\`\`\`typescript
// get-user-by-username/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  try {
    const { username } = await req.json()

    if (!username) {
      return new Response(JSON.stringify({ error: "Username is required" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      })
    }

    // Create a Supabase client with the service role key
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || ""
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || ""
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Get user by username from user metadata
    const { data, error } = await supabase
      .from("auth.users")
      .select("email")
      .eq("raw_user_meta_data->username", username.toLowerCase())
      .maybeSingle()

    if (error) {
      console.error("Error getting user by username:", error)
      return new Response(JSON.stringify({ error: "Failed to get user by username" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      })
    }

    if (!data) {
      return new Response(JSON.stringify({ error: "User not found" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 404,
      })
    }

    return new Response(JSON.stringify({ email: data.email }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    })
  } catch (error) {
    console.error("Error:", error)
    return new Response(JSON.stringify({ error: "Internal Server Error" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    })
  }
})
\`\`\`

### Deployment

To deploy these functions to Supabase:

1. Create the function files in your Supabase project
2. Copy the code above into the respective files
3. Deploy the functions using the Supabase CLI:

\`\`\`bash
supabase functions deploy check-username
supabase functions deploy get-user-by-username
\`\`\`

## Environment Variables

The following environment variables are required:

- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anonymous key
- `SUPABASE_URL`: Your Supabase project URL (server-side)
- `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase service role key (server-side)
