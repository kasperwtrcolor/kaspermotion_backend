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
