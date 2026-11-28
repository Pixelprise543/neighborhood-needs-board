# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary right now: CSC Winter Sparkathon judges, who open the app for a few minutes, mostly through demo mode, and judge it on first impression and on how clearly the demo flow shows the idea. The intended end users are neighbors asking for and offering small favors (rides, errands, tool lending), often on a phone.

## Product Purpose

Neighborhood Needs is a help board for one neighborhood. A neighbor posts a small need in plain words; the app sorts it by kind and urgency with an AI step; neighbors within a chosen radius (2 km by default, up to 10 km) see it and can offer to help; the poster accepts an offer and the two chat to sort out the details. Success for the hackathon: a judge understands the idea and completes the demo loop (browse, open a need, claim or post) without help.

## Positioning

Help stays local and private: neighbors see only an approximate area and distance, and the exact location is shared only with the participants of an accepted claim (gated by the database). Posting is plain language; the app does the sorting.

## Operating Context

- Demo mode (localStorage `nnb_demo_mode`) shows four sample needs around Central Square, Cambridge, MA, with fake claim and cancel; judges mostly see this.
- Real mode uses Supabase auth (email sign-in link only; Google sign-in was removed), Postgres, Realtime and Leaflet/OpenStreetMap maps.
- Posts written offline are queued in IndexedDB and sent on reconnect; other actions need a connection.
- A light/dark theme switch is part of the app (`nnb_theme`).

## Capabilities and Constraints

- Screens: landing and sign-in, feed (nearby / mine), post a need, need detail, claim detail with chat and rating, notifications, profile setup.
- Need kinds: ride, errand, childcare, tech help, tool lending, cooking, other. Urgency: low, medium, high, emergency.
- Stack: React 19, Vite, TypeScript, Tailwind CSS v4, Supabase, Groq (client-side in this demo build).
- The email sign-in link and Try the demo must keep working; a signed-in session persists on the device.

## Brand Commitments

Name: "Neighborhood Needs", with an "N" mark. No other logo or brand assets exist.

## Evidence on Hand

Only the demo data in `src/lib/demoData.ts` (sample names, places and needs). No real users, testimonials, ratings or usage figures exist; do not invent any.

## Product Principles

1. Addresses stay private: every screen that shows a person or a need shows area and distance only, and makes that visible and reassuring.
2. Posting takes under a minute: plain words in, the app sorts it.
3. Large, easy targets: big text and tap targets, for older or less confident neighbors.
4. Demo mode is always obvious, and a judge can always leave it.

## Accessibility & Inclusion

Large text and touch targets (44px or more) throughout; works with reduced motion; WCAG AA contrast in both themes.
