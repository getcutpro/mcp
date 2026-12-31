---
name: cutpro
description: Clip long videos and live streams into captioned shorts with CutPro, edit and render them, schedule posts, read the analytics of every post and account, and transcribe audio and video, in any language. Use when the user wants to clip a YouTube, Twitch, Kick, TikTok or podcast video into shorts; follow a channel's lives; add captions, translate them, cut silences, reframe or apply a template to a clip; render, download or post to TikTok, Instagram, YouTube, Facebook, Threads, LinkedIn, Pinterest or Bluesky; connect a social account; see how posts and accounts perform, or why a post did badly; or turn audio and video into captions (SRT, VTT, text).
license: MIT
---

# CutPro

Every CutPro tool maps to one endpoint of the CutPro API and answers with the API's own JSON. In clients that show MCP Apps, clips and renders open in a CutPro player that follows the job until it is ready, so there is no need to poll or paste links when the player is on screen. Errors come back as `{ "code": "...", "extra": { ... } }`: switch on `code`, never on wording. Talk to the user in their language.

Some clients list only the most used tools. When a tool named in this guide is not in your list, `search_tools` with its name gives its arguments and the call tool that runs it (`call_read_tool`, `call_write_tool`, `call_destructive_tool` or `call_sensitive_tool`); pass the tool's name as `tool` and its arguments as `arguments`.

## Spend and publish only after the user agrees

Tools that spend credits or publish (`create_submission`, `retry_submission`, `create_transcription`, `import_transcription`, `create_monitor`, `start_monitor`, `write_post_description`, `create_post`, `publish_post`, `retry_post_item`) are marked destructive. Before calling one, say what it will do and what it costs, and wait for a yes. The price is always free to read first: `analyze_video` for clipping, and a paid editing job answers `quote` before it runs. When the price is above the balance (`get_balance`), say so before the user agrees, not after.

## Clip a video

1. `analyze_video` with the public URL. Show the title, duration and `credits_cost`. When `credits_unlimited` is true the job is not billed.
2. After the user agrees, `create_submission` with the `id` from step 1 as `videoId`. Pass `template_id` (from `list_templates`) to style every clip, `strategy_id` (from `list_strategies`) to change how clips are picked and sized, and `translate_to` to translate the captions.
3. Poll `get_submission` about every 10 seconds until `status` is `completed` or `failed`. A set `waiting_reason` is not an error: the source is a premiere, a live still on air, or a recording the platform is still publishing, and the job resumes on its own. Tell the user instead of polling for hours.
4. `list_clips` returns the clips best rated first. Present titles, `rating` and the start and end times.
5. `render_clip` makes the final MP4. Poll `get_render` until `completed`, then `download_render` gives a signed link to hand to the user.

A failed submission runs again with `retry_submission`, with the same settings.

A clip can be reworked without clipping again, all free: `suggest_clip_titles` then `rename_clip` for a new title, `duplicate_clip` for a second version, `create_next_part` for the part right after it (its `edit_id` renders with `create_render`), and `rate_clip` to tell the AI what was good or bad.

## Edit a clip

Every clip has an `edit_id`, and editing it changes what `render_clip` and `create_render` make.

1. `edit_quickstart` is the editing manual: read it once before the first edit of the session.
2. `start_edit_job` runs one job on the whole sequence: `captions` from speech, `translation` of the captions, `silences` cut, auto `reframe` or a `template`. A job that costs credits first answers `quote` with the price: tell the user, wait for a yes, then call it again with that `credits`. Follow it with `get_edit_job`, then call `start_edit_job` again to apply the result at no new cost.
3. `edit_sequence` runs edit commands in order, all or nothing. `search_edit_library` finds stock music, sound effects, images, fonts and ready-made scenes for its add commands. `preview_edit` shows how it looks, and `list_edit_versions` with `restore_edit_version` takes a change back.

## Follow a channel's lives

1. `create_monitor` with the channel URL and `type: "live"`. Without the URL, `search_channels` finds the channel by name and `discover_lives` lists who is live now, with what a batch costs; pass their `creator_id` instead. CutPro clips each broadcast while it airs, a batch every 10 minutes, charged per batch that produced clips.
2. `list_broadcasts` shows the channel's broadcasts; `ended_at: null` means it is on air. `get_broadcast` sums one up: clips, ratings, credits charged and when the next clips land.
3. `list_broadcast_clips` lists the clips of one broadcast, and `render_broadcast_clip` renders one.
4. `stop_monitor` stops it. Monitoring has to stay on for at least 10 minutes first; earlier, `extra.remaining_seconds` says how long to wait.

A `type: "video"` monitor clips each new upload instead, and those clips arrive as regular submissions in `list_videos`.

## Publish and schedule

Anything with an `edit_id` can be posted: a rendered clip or a broadcast clip.

1. `list_connections` shows the social accounts connected to the workspace. When the account the user wants is missing, look for it first with `status: "disconnected"`: an account that dropped is listed there, and passing its `id` as `connection_id` to `get_connection_link` reconnects that same account and keeps its scheduled posts. When it was never connected, call `get_connection_link` with the network and give the user the link: it opens that network's sign-in and connects the account to this workspace in one click, with no cut.pro sign-in. Then call `list_connections` again and carry on: the user never has to start over.
2. Before posting, `write_post_description` writes the caption for each network from the clip (it usually costs 0 or 1 credit, so mention it), `get_post_usage` says how many posts each account still takes today, and `get_best_post_time` suggests when to post.
3. `create_post` with the `edit_id`s and the chosen `connection_id`s, and per-network `metadata` (title, caption). Pass `scheduled_at` (ISO 8601, in the future, in the user's time zone converted to UTC) to schedule it; leave it out to publish now. Publishing is public and cannot be taken back, so confirm the caption, the accounts and the time first.
4. `list_posts` shows what is scheduled and what went out. `update_post` changes the items still waiting, `reschedule_post_items` moves some of them, and `cancel_post` cancels it before it goes out.
5. Poll `get_post`. A failed item is retried with `retry_post_item` without touching the ones already published.

## See how posts and accounts perform

Covers every post of the connected accounts on every network (videos, photos, carousels, stories and text posts), the ones made through CutPro and the ones published on the network directly, plus the audience of every account, Twitch and Kick channels included.

1. `list_post_analytics` lists the posts with their current numbers, sorted by any metric (`sort=views`, `sort=shares`), filtered by account, network, `format`, origin or publish date. A post made through CutPro has the post item's `id` from `get_post`; `external_id` finds a post by the network's own ID.
2. `get_post_analytics` adds a video's watch time, retention and traffic sources, and `growth`, the totals hour by hour in the first two days and day by day after. To judge one post, compare it with the account's `typical` from `get_account_analytics`: a post far below the median views of its account did badly, one near it is normal.
3. `get_analytics_summary` sums what the accounts gained in a period next to the period before, with the posts that grew the most. `get_analytics_breakdown` groups posts by weekday, hour, network, format or video length, to say what works.
4. A metric left out was not reported by the network, never zero: each network has its own set (TikTok gives no reach or saves, Telegram, Discord and Slack none), and a story stops counting when it expires after 24 hours. Say so instead of guessing. `collected_at` says how fresh the numbers are; `refresh_post_analytics` and `refresh_account_analytics` read them again when the user needs them newer (once every 15 minutes).

## Transcribe

Turns the speech of any video or audio into timed captions, with optional speaker labels, without clipping or rendering anything.

1. A file from the user's disk goes up with `create_transcription_upload` (local server only); a video already in the library is used by its `media_id`. A public video link skips this: `import_transcription` downloads and transcribes it, then go to step 2's polling.
2. `create_transcription`, then poll `get_transcription` until it is ready.
3. `get_transcription_cues` gives the timed text as JSON, good for summarizing, quoting or translating it in the chat. `download_transcription` gives an SRT, VTT or TXT file to hand over. When the user fixes a misheard word, `update_transcription_cues` saves the corrected text of every cue, in the same order.

## When something fails

- `INSUFFICIENT_CREDITS`: tell the user the job needs `extra.credits_needed` credits and hand over `extra.top_up_url`, the cut.pro page for this workspace.
- `RATE_LIMIT_EXCEEDED`: wait `extra.retry_after` seconds before calling again.
- `409` codes such as `VIDEO_ALREADY_PROCESSING` or `RENDER_ALREADY_IN_PROGRESS`: the work is already running, so poll it instead of starting it again.
- `410` codes such as `SUBMISSION_EXPIRED` or `RECORDING_EXPIRED`: the material is gone. Offer to submit the video again; an existing `edit_id` still renders with `create_render`.
