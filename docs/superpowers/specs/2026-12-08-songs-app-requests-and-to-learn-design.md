# Jim & Rob Songs app: live requests and To Learn list

Date: 2026-12-08 · Status: draft for Jim's approval

## Why

Jim uses the Jim & Rob Songs app (offline song list + lyrics, installed on his phone) on the music stand at gigs. Song requests from jimandrobacoustic.com currently reach him only through Gmail and a Google Doc that updates at 9 AM and an hour before each show, so requests made during the set are missed. Separately, he wants an easy way to hear songs he still has to learn.

## Goals

1. **Live request queue.** A request sent from the website shows up in the app within seconds, during the gig.
2. **One-tap access.** A Requests button with a count badge is on every screen (song list and lyrics view). Tapping it opens the queue; one tap closes it and returns to exactly where he was.
3. **Clear requests.** Each request can be marked Played or dismissed. Tapping a request whose song is in the app opens its lyrics.
4. **To Learn list.** Any song can be flagged "to learn" (or added new with the flag). One button plays all to-learn songs back to back from YouTube.

## Non-goals

- Rob. Only Jim's phone runs the app; no sharing or syncing between phones.
- Notifications while the app is closed (web push). Possible later.
- Changing the Gmail / Google Doc request flow. It keeps working as is.
- Native app store build or Expo. It stays the existing plain web app (PWA).

## Anti-goals (fail even if it "works")

- Losing any of Jim's saved lyrics or edits during the move.
- A sound at a gig. Alerts are a badge plus a silent vibration only.
- Breaking the app offline. Lyrics must still work with no signal; requests just pause.
- Anyone on the internet being able to read the request list (requests can include names).

## Constraints

- Existing app: single `index.html` + `sw.js` + manifest, data in IndexedDB on the phone. Source: private GitHub repo `2ri4carlsonj/jim-rob-songs-app` (one commit, "Add files via upload"; local copy in `Downloads\03 Music - Jim & Rob\Songs App`). Live at https://jim-rob-songs-app.2ri4carlsonj.workers.dev/ (Cloudflare Workers static assets); the live page is identical to the repo copy as of Dec 8, 2026. The repo has no wrangler config, so it is probably deployed by Cloudflare's GitHub build; confirm in the Cloudflare dashboard.
- Phone data is tied to that address, so the app must stay at it. Updates go out in place; no export/import needed.
- Website (`jimandrob-site`) request form posts to Formspree (`xnpngylq`); the `show` field reads `YYYY-MM-DD | Venue, Town` or `Any show`.
- Free tiers only. Jim already uses Cloudflare (Pages) for jimcarlsonpiano.com.
- Vibration works on Android, not iPhone (badge still works on both).

## Approaches considered

1. **Cloudflare inbox (chosen).** The app's existing Worker gains a small request inbox; the site sends to it as well as Formspree; the app checks it every ~15 s while open. Live, free, and on the Worker that already serves the app.
2. Home PC as the inbox. Most local-first, but the phone can't reach it from a venue without exposing the home network. Rejected.
3. App reads the "Tonight's requests" Google Doc. Nothing new to run, but only refreshes twice a day and the doc would have to be public. Rejected: misses in-set requests.

## Design

**Request inbox (the app's existing Worker + storage).** Same address as the app, so the app reads it without cross-site setup; only the website's POST needs CORS for jimandrobacoustic.com.
- `POST /requests`: public, called by the website's request form. Validates fields and lengths, drops honeypot hits, light rate limit. Stores song, name, note, show, received time, id.
- `GET /requests?since=…`: requires a secret token; returns recent requests (last ~7 days).
- No server-side "played" state: Played/dismissed is kept on the phone.

**Website.** The request form keeps posting to Formspree and also sends the same fields to the inbox. If the inbox is down, the Formspree path still delivers.

**App hosting.** Stays at https://jim-rob-songs-app.2ri4carlsonj.workers.dev/, updated in place from the `jim-rob-songs-app` repo. Add a wrangler config for the Worker script, static assets and storage binding. Bump the service worker cache on each release so the phone picks up the new version.

**Before release.** Jim exports a backup (⋯ → Export backup file) as a safety net. The update must never clear or rewrite existing songs; new fields default to empty.

**Requests in the app.**
- A Requests button with a count badge in the top bar of both the list and lyrics views.
- When open, the app checks the inbox about every 15 s. A new request bumps the badge and vibrates once (short). Offline: a small "offline" mark on the button, no errors.
- The queue opens as a sheet over the current screen. It shows tonight's requests (show date = today, plus "Any show" received today), oldest first; a collapsed "Other shows" section holds the rest. Each row: song, who asked, note, time, **Played** and dismiss. If the title matches a song in the app, tapping it opens that song's lyrics.
- The secret token is entered once in the ⋯ menu and stored on the phone.

**To Learn.**
- New "To Learn" checkbox in the song editor, and a "To Learn" filter chip on the list.
- "Play To Learn" button (on that filtered list) plays the songs back to back in a YouTube player inside the app.
- The app finds each song's video with a free YouTube Data API key (restricted to the app's address), saves the video id on the song so it only looks once, and lets Jim swap a wrong video by pasting a YouTube link in the editor.
- Backup export/import includes the new fields.

## Left to the builder

- Storage choice behind the Worker (KV vs D1), exact polling interval, rate-limit numbers.
- How the site sends the second copy (fetch on submit vs. Worker forwarding to Formspree), as long as Formspree delivery doesn't depend on the Worker.
- Title matching rules for "tap to open lyrics."
- Exact placement and styling of the Requests button, matching the app's current look.

## Jim does

- Export a backup from the app before the update.
- Sign in to Cloudflare once so the request storage can be created on the existing Worker.
- Create a free YouTube API key (walked through step by step).
