# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Mainly the author: a personal project for keeping an ordered record of the albums they've listened to and a list of what to hear next. Friends use it too, and anyone else who keeps careful album rankings can sign up. Some visitors first see the product through a public share link (`/shared/:id`) without logging in, and some try it in guest mode before making an account.

The job: after listening to an album, decide exactly where it ranks against everything else heard so far, and keep track of what to listen to next.

## Product Purpose

LP Sortr ranks albums you've heard and keeps a shortlist of the ones you haven't. A user can keep any number of named ranking lists, each with its own shortlist. Shortlisted albums move into the ranking once they've been heard. It's working when the ranking stays a true, current order of the user's taste and adding a new album to it takes little effort.

## Positioning

Ordered ranks, not stars. Each album has one place in a single ordered list (#1 is your favourite), never a score out of five. Placing an album means deciding which albums it beats, which a rating app or a spreadsheet doesn't make you do.

## Operating Context

- Main loop: search for an album → add it to the shortlist or rank it straight away → drag it to its place (or choose its position in the rank dialog) → reorder over time.
- Search hits two sources at once and merges duplicates: the iTunes Search API (Apple Music covers) and MusicBrainz plus the Cover Art Archive. Both are rate-limited (iTunes about 20 requests/min, MusicBrainz about 1/s), so search is debounced and can return partial results while one source is still loading or has failed.
- Sharing: a public read-only link to all of a ranking or part of it (a rank range), viewable without an account. The link can be revoked.
- Guest mode ("Just try it out") stores data in `localStorage`. Creating an account moves those lists into it.

## Capabilities and Constraints

- Routes: Search (`/`), Ranking (`/ranking`), Shortlist (`/shortlist`), public shared ranking (`/shared/:id`), Login.
- Stack (existing): Vite, React, TypeScript, Tailwind CSS v4, @dnd-kit for drag reordering (pointer, touch and keyboard sensors), Supabase for auth and data with Row Level Security.
- **Free hosting only:** a static site on GitHub Pages plus the Supabase free tier. No custom server and no paid services or API keys.
- Auth is username and password. Usernames map to fake emails, so there's no email confirmation and no self-service password reset.
- **English UI only.** No localization planned.
- Album data (title, artist, year, track listing when available, cover) comes from third parties and can be missing or inconsistent.
- Not established: whether mobile or desktop is the main device. Treat both as first-class.

## Brand Commitments

- Name: **LP Sortr**. The 💿 emoji is the current favicon and README mark.
- Voice in the existing copy is plain, short and friendly ("Rank the albums you've heard. Shortlist the ones you haven't.", "#1 is your favourite."). It uses British spelling ("favourite").
- **Album covers lead:** cover art is the main visual content, and the interface must not compete with it.

## Evidence on Hand

- Real album metadata and covers, fetched live from iTunes and the Cover Art Archive.
- No testimonials, user counts, press or usage statistics. Don't invent any.

## Product Principles

1. **Order is the product.** Every surface serves keeping one honest, ordered list. Placing and reordering albums has to feel precise and cheap.
2. **Covers first, chrome second.** The albums are the content. UI recedes so the artwork can carry the page.
3. **Try before committing.** Guest mode, no email and no API keys keep the barrier to starting close to zero. Don't add friction to the first session.
4. **Built for one, open to others.** Optimise for the author's own repeated use, and keep shared links and sign-up good enough for friends and strangers who arrive through them.
5. **Degrade gracefully.** Third-party data and free-tier services fail or come back partial. Show what's there and say plainly what's missing.
