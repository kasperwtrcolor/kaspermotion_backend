# KasperMotion X Bot Backend

This repo is the backend for `@kaspermotion`.

What it does now:
- polls mentions on X
- parses `url` and `thread` commands
- creates jobs in Firestore
- calls your current KasperMotion app's `/api/generate-scenes`
- saves a public record into the same `savedVideos` collection your app already uses
- replies on X with `https://your-app/share/:id`

What it does **not** do yet:
- render a raw MP4 file server-side
- upload MP4s to Cloud Storage/S3
- use X webhooks instead of polling

## Supported commands

Tag the bot with a URL:

```text
@kaspermotion https://example.com
```

Or from inside a thread:

```text
@kaspermotion make a video from this thread
```

## Environment variables

Copy `.env.example` to `.env`.

### X credentials
Use the **bot account** credentials for `@kaspermotion`.

You need an X app configured for OAuth 2.0 user context with these scopes:
- `tweet.read`
- `users.read`
- `tweet.write`
- `offline.access`

Put these in `.env`:
- `X_CLIENT_ID`
- `X_CLIENT_SECRET`
- `X_ACCESS_TOKEN`
- `X_REFRESH_TOKEN`
- `X_BOT_USERNAME`
- optionally `X_BOT_USER_ID`

### Firebase Admin credentials
Use the same Firebase project as your frontend (`kaspermotion`).

Put the service-account values in `.env`:
- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`

### Current build link
Set this to your current Vercel app URL:

```env
KASPERMOTION_APP_BASE_URL=https://your-kaspermotion-app.vercel.app
```

The bot backend will call:
- `POST {KASPERMOTION_APP_BASE_URL}/api/generate-scenes`
- and will return share links like:
- `{KASPERMOTION_APP_BASE_URL}/share/{videoId}`

## Local development

```bash
npm install
npm run dev
```

## Deploy on Render

Create a new Web Service from this repo.

Build command:

```bash
npm install && npm run build
```

Start command:

```bash
npm start
```

Use a Starter or higher plan. Free/background-sleeping services are a bad fit for a poller.

## Firestore collections created

- `botJobs`
- `botState`
- `processedMentions`
- existing: `savedVideos`

## How it links to your current app

No frontend rewrite is required for V1.

The backend writes directly into the same `savedVideos` collection structure that your current app already reads in `src/lib/firestore.ts`, and your current app already serves public share pages at `/share/:id`.

That means the integration path is:

1. X mention arrives
2. backend creates scenes via your existing `/api/generate-scenes`
3. backend writes a `savedVideos/{id}` doc
4. your current app automatically renders it on `/share/:id`
5. bot replies with that link

## Important limitation

This version returns a **public watch link**, not a raw `.mp4` file.

Your current build exports video client-side in the browser via `renderMediaOnWeb`, so there is no server-side MP4 renderer to call yet. If you want raw MP4 links next, move the Remotion composition into a shared package and add a server-side render endpoint.
