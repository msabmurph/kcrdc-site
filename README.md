# KCRDC.com

A simple static site. Cloudflare builds it from GitHub. No coding needed to run it.

## Setup, step by step (no software to download)
1. Go to github.com and sign up (free). Verify your email.
2. Click the + at the top right > New repository. Name it `kcrdc-site`. Keep it Public. Click Create repository.
3. Unzip kcrdc-site.zip on your computer. Open the folder. Select EVERYTHING inside it and drag it into the GitHub page ("uploading an existing file"). Wait for the upload bar, then click Commit changes.
4. Add the calendar robot: in the repo click Add file > Create new file. In the name box type exactly `.github/workflows/calendar.yml` (typing the slashes makes the folders). Open the separate calendar.yml file you were given, copy ALL of it, paste it in, click Commit changes.
5. Cloudflare dashboard > Workers & Pages > Create > Pages > Connect to Git > allow GitHub access > pick `kcrdc-site`.
6. Build command: `node build.js`  |  Output directory: `dist`  |  Environment variable: `NODE_VERSION` = `22`. Save and Deploy.
7. You get a free `*.pages.dev` link. Test everything there first. Do NOT attach kcrdc.com yet.
8. In GitHub click the Actions tab > Sync calendar > Run workflow. This pulls in your calendar and YouTube playlist.

## What updates itself
- Shows: your public Google Calendar is checked every hour. Past shows disappear on their own.
- Interviews: every video in your Outlaws & Overshares Interviews playlist shows up on the site.
- Festivals: the festival hub at /festivals/ pulls fresh lineups from Supabase every hour (data/festivals.json).

## What you edit (click a file in GitHub, then the pencil icon, then Commit)
- `site.json`: links, merch wording, nonprofit line. Empty values stay hidden.
- Extra interview details (artist name, pull quote, links): copy `content/interviews/_TEMPLATE.md.txt`, rename it `artist-name.md`, and use the same YouTube link as the video.
- Merch photos: `content/merch.json` plus files in `public/img/`.
- Old URLs to redirect: `public/_redirects`.

## Calendar tips
- Put the official ticket link in the event description. The first link becomes "Details & tickets".
- Repeating events are not expanded yet. Enter shows as single events.

## If something breaks
Sync problems keep the last good data and GitHub emails you. A failed build leaves the old site live.
