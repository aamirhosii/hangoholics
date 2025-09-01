# Local Development Setup

## Environment Variables Setup

1. Copy the example environment file:
   \`\`\`bash
   cp .env.local.example .env.local
   \`\`\`

2. Fill in your actual values in `.env.local`:

### Required Supabase Variables
- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anonymous key
- `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase service role key (for admin operations)

### Server-Side Only Variables
- `GOOGLE_MAPS_API_KEY`: Your Google Maps API key (kept server-side for security)
- `MAPS_API_KEY`: Alternative name for Google Maps API key

### Optional Variables
- `NEXT_PUBLIC_SITE_URL`: Set to `http://localhost:3000` for local development

## Getting Supabase Credentials

1. Go to your [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Go to Settings > API
4. Copy the following:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - anon/public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - service_role key → `SUPABASE_SERVICE_ROLE_KEY`

## Getting Google Maps API Key

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Create or select a project
3. Enable the Maps JavaScript API and Places API
4. Create an API key with appropriate restrictions
5. Add it to your `.env.local` as `GOOGLE_MAPS_API_KEY`

## Running Locally

1. Install dependencies:
   \`\`\`bash
   npm install
   \`\`\`

2. Set up your environment variables (see above)

3. Run the development server:
   \`\`\`bash
   npm run dev
   \`\`\`

4. Open [http://localhost:3000](http://localhost:3000) in your browser

## Database Setup

If you need to set up the database tables, you can run the SQL files in order:
1. `setup.sql`
2. `create-chat-tables.sql`
3. `create-event-tables.sql`
4. And so on...

## Troubleshooting

- Make sure your `.env.local` file is in the root directory
- Restart your development server after changing environment variables
- Check that all required Supabase variables are set correctly
\`\`\`

Now, let's ensure our Google Maps components use the server-side API key approach:
