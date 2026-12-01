# UFC-335
Austin & Chantra House Party

## Run locally

Open `index.html` in a browser. Edit the `party` details near the top of `app.js` before sharing the invite. Replace `OIP.webp` (or update the image source in `index.html`) to change the intro splash image.

## RSVP backend

The RSVP form calls the Vercel function in `api/rsvps.js`, which reads from and writes to the Supabase `public.rsvps` table. The schema and row-level security policies are in `supabase/migrations/`.

Set these Vercel environment variables for Production, Preview, and Development:

- `SUPABASE_URL`: the Supabase project URL.
- `SUPABASE_PUBLISHABLE_KEY`: the project's publishable API key.

The function uses the publishable key, not a secret or service-role key, so Supabase row-level security remains active. The current policies let anyone submit an RSVP and read the complete guest list, so names, responses, and crew sizes are public.

After changing the database schema, link the Supabase CLI to the project and apply migrations with `npx supabase db push --remote`. Vercel hosts the static site and the `/api/rsvps` function; the function connects to Supabase using the environment variables above.
