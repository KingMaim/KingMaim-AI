# KingMaim AI

A dark, gold-accented AI chat workspace built with Next.js, Puter.js, and Supabase.

## Starter features

- Chat interface powered by Puter.js
- Default AI model: `perplexity/sonar-pro`
- Supabase email/password sign-in and account creation
- Private conversation history for signed-in users
- Responsive desktop and mobile layout
- No Perplexity API key is required; Puter.js handles the AI connection

## Requirements

- Node.js 20.9 or newer
- A Supabase project
- A Puter account for AI access

## Run locally

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local` and enter your Supabase project URL and anon/publishable key.
3. In Supabase, open **SQL Editor**, paste the contents of `supabase/schema.sql`, and run it.
4. In Supabase Authentication settings, configure your allowed site URL and email confirmation preferences.
5. Start the app: `npm run dev`
6. Open http://localhost:3000.

## Notes

- Puter.js runs in the browser. The first AI request may ask the user to authenticate with Puter.
- Puter uses a user-pays model. Users may be asked to sign in to Puter and usage may be subject to Puter's policies and limits.
- Supabase conversation history is available after the user signs into KingMaim AI.
- Never put a Supabase service-role key in a `NEXT_PUBLIC_*` variable or browser code.

## Next milestones

- Verify the app with a production build
- Add conversation rename/delete controls
- Add model selection and streaming responses
- Add admin authorization, audit logging, and activity monitoring
- Deploy the app and configure production auth redirect URLs
