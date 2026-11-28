# Neighborhood Needs Board

[![CI](https://github.com/Pixelprise543/neighborhood-needs-board/actions/workflows/ci.yml/badge.svg)](https://github.com/Pixelprise543/neighborhood-needs-board/actions/workflows/ci.yml)

A progressive web app (PWA) where neighbors post small local needs, like a ride to the pharmacy or help setting up a laptop, and nearby volunteers claim them. Built for the CSC Winter Sparkathon.

## What it does

- **Post a need** in plain language. AI (Groq) fills in the category, urgency and time window.
- **Browse needs near you**, filtered by distance, category and urgency.
- **Claim a need** to open a private chat and a map with the exact location, shown only to the two people involved.
- **Rate the help** when it's done.
- **Work offline**: needs posted without a connection are queued and sent when you're back online.

## Try it without an account

Run the app and choose **Try demo mode** on the sign-in page. Demo mode uses a sample profile and four sample needs, so you can explore the app without setting up Supabase.

## Run it locally

You need Node.js 20 or later.

```bash
cd neighborhood-needs
npm install
cp .env.example .env.local   # then fill in your Supabase and Groq values
npm run dev
```

The app runs at http://localhost:5173. For Supabase setup (schema, magic-link email and Google sign-in), see [neighborhood-needs/README.md](neighborhood-needs/README.md).

## Repository layout

| Path | Contents |
| --- | --- |
| `neighborhood-needs/` | The app: React 19, Vite, TypeScript, Tailwind CSS v4 |
| `neighborhood-needs/supabase/` | Database schema and Edge Functions |
| `.plans/` | Product spec |
| `.github/` | CI workflow, issue and pull request templates |

## Security note

`VITE_` environment variables are built into the browser bundle. The Groq key is called from the browser for hackathon speed, so anyone using a deployed copy can read it. Before a real launch, move the Groq calls behind a Supabase Edge Function.

## License

[MIT](LICENSE)
