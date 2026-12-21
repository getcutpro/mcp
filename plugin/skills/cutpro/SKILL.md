---
name: cutpro
description: Create anything with AI through CutPro, in any language: images, videos, voice-overs, songs, soundtracks, sound effects, talking avatars and 3D models with any top model (Veo, Kling, Seedance, Wan, Nano Banana, GPT Image, Suno, ElevenLabs, MiniMax, Rodin), plus upscaling, background removal and editing of images and videos; consistent AI characters swapped into any video; clips of long videos and live streams; scheduled posts; analytics of every post and account; and transcription. Use when the user wants to make, animate, edit, upscale or restyle an image or a video, an ad, a product photo, a UGC video, a thumbnail, a song, a jingle, a sound effect, a voice-over or narration, a talking avatar, a 3D asset, or an AI person; clip a YouTube, Twitch, Kick, TikTok or podcast video into shorts; follow a channel's lives; render, download or post to TikTok, Instagram, YouTube, Facebook, Threads, LinkedIn, Pinterest or Bluesky; connect a social account; see how posts and accounts perform, or why a post did badly; or turn audio and video into captions (SRT, VTT, text).
license: MIT
---

# CutPro

Every CutPro tool maps to one endpoint of the CutPro API and answers with the API's own JSON. In clients that show MCP Apps, generations, AI characters, clips and renders open in a CutPro player that follows the job until it is ready, so there is no need to poll or paste links when the player is on screen. Errors come back as `{ "code": "...", "extra": { ... } }`: switch on `code`, never on wording. Talk to the user in their language.

Some clients list only the most used tools. When a tool named in this guide is not in your list, `search_tools` with its name gives its arguments and the call tool that runs it (`call_read_tool`, `call_write_tool`, `call_destructive_tool` or `call_sensitive_tool`); pass the tool's name as `tool` and its arguments as `arguments`.

## Spend and publish only after the user agrees

Tools that spend credits or publish (`create_generation`, `create_persona`, `regenerate_persona`, `create_persona_video`, `create_submission`, `retry_submission`, `create_transcription`, `import_transcription`, `create_monitor`, `start_monitor`, `write_post_description`, `create_post`, `publish_post`, `retry_post_item`) are marked destructive. Before calling one, say what it will do and what it costs, and wait for a yes. The price is always free to read first: `quote_generation` for anything generated, `get_persona_catalog` and `quote_persona_swap` for AI characters, `analyze_video` for clipping. When the price is above the balance (`get_balance`), say so before the user agrees, not after.

## Generate anything with any model

1. Pick the model. `list_featured_models` lists a handful of strong models of every kind; `list_models` is the full catalog, narrowed with `kind` (`image`, `video`, `speech`, `music`, `audio`, `avatar`, `model3d`, `tool`, `videoedit`) and `q`. When the user names a model ("with Veo", "use Suno"), match it by `name` or `id`. For an image, a video or a voice with no model named, `presets` (`fast`, `balanced`, `best`) picks one: send `kind` and `preset` instead of `model`.
2. Build the request. The shared fields are `prompt`, `seconds`, `aspect_ratio` (`9:16` for TikTok, Reels and Shorts), `voice`, `seed`, and the files: `image_ids` or `image_urls`, `audio_ids` or `audio_urls`, `video_id`. A model's own fields (a song's lyrics or instrumental switch, a 3D model's texture, an image's quality) go in `options`, named as in its `parameters`.
3. `quote_generation` with that request gives the exact total in credits and the `warnings` (fields the model does not take). `INPUT_INVALID` lists in `extra.missing` the required fields still to send in `options`. Tell the user the model, what will be made and the total, and wait for a yes.
4. `create_generation` with the same request, `credits` set to that total and `wait: 60`. `PRICE_CHANGED` charges nothing and brings the new total in `extra.credits`: tell the user and ask again.
5. While `status` is `processing`, call `get_generation` with `wait: 60`. A failed generation gives its credits back on its own. A ready video has an `edit_id` once opened (`open_generation_edit`), so it can be posted or scheduled (see Publish and schedule).
6. Show the result. `outputs` lists every file with its `kind` (`image`, `video`, `audio`, `file`) and `url`; a 3D model or an archive is a `file`. A model that writes answers `text`. `download_generation` gives the full-quality file, but once taken the credits can no longer be asked back, so only call it when the user wants the file.

Results chain: a ready image's `output.image_id` animates into a video (`kind: "video"`, `mode: "image"`), a voice's `output.audio_id` makes a talking avatar speak, and a video's `output.video_id` can be upscaled or edited (`mode: "edit"`). Pictures, videos and sounds from the user's disk go up with `upload_generation_media` (local server only); public links go straight in `image_urls` and `audio_urls`. Check `refuses`: some models turn down real faces, minors or public figures.

## AI characters

An AI character (a persona in the API) is a realistic AI person that stays the same across photos and videos, for UGC, ads and faceless channels.

1. `get_persona_catalog` has every trait, the defaults and the prices. `list_persona_presets` offers ready-made characters, and `create_persona_from_preset` starts from one.
2. `create_persona` with the traits the user describes (`chips`). A persona of the user's own face needs `upload_persona_face` first (local server only, and only their own face, as an adult).
3. Poll `get_persona` until the photo is ready and show it. `regenerate_persona` makes a new photo or applies a one-line edit (`note`); every photo is kept in `versions`.
4. `save_persona` keeps it, with a name.
5. To put the persona in a video, the video has to be in the library: `create_persona_source_upload` and `complete_persona_source_upload` (local server only), or a `media_id` already there. `quote_persona_swap` gives the price, and `create_persona_video` with that price replaces the main person while the scene, camera, motion and sound stay. Poll `get_persona_video` until `download_url` is set.

## Clip a video

1. `analyze_video` with the public URL. Show the title, duration and `credits_cost`. When `credits_unlimited` is true the job is not billed.
2. After the user agrees, `create_submission` with the `id` from step 1 as `videoId`. Pass `template_id` (from `list_templates`) to style every clip, `strategy_id` (from `list_strategies`) to change how clips are picked and sized, and `translate_to` to translate the captions.
3. Poll `get_submission` about every 10 seconds until `status` is `completed` or `failed`. A set `waiting_reason` is not an error: the source is a premiere, a live still on air, or a recording the platform is still publishing, and the job resumes on its own. Tell the user instead of polling for hours.
4. `list_clips` returns the clips best rated first. Present titles, `rating` and the start and end times.
5. `render_clip` makes the final MP4. Poll `get_render` until `completed`, then `download_render` gives a signed link to hand to the user.

A failed submission runs again with `retry_submission`, with the same settings.

A clip can be reworked without clipping again, all free: `suggest_clip_titles` then `rename_clip` for a new title, `duplicate_clip` for a second version, `create_next_part` for the part right after it (its `edit_id` renders with `create_render`), and `rate_clip` to tell the AI what was good or bad.

## Follow a channel's lives

1. `create_monitor` with the channel URL and `type: "live"`. Without the URL, `search_channels` finds the channel by name and `discover_lives` lists who is live now, with what a batch costs; pass their `creator_id` instead. CutPro clips each broadcast while it airs, a batch every 10 minutes, charged per batch that produced clips.
2. `list_broadcasts` shows the channel's broadcasts; `ended_at: null` means it is on air. `get_broadcast` sums one up: clips, ratings, credits charged and when the next clips land.
3. `list_broadcast_clips` lists the clips of one broadcast, and `render_broadcast_clip` renders one.
4. `stop_monitor` stops it. Monitoring has to stay on for at least 10 minutes first; earlier, `extra.remaining_seconds` says how long to wait.

A `type: "video"` monitor clips each new upload instead, and those clips arrive as regular submissions in `list_videos`.

## Publish and schedule

Anything with an `edit_id` can be posted: a rendered clip, a broadcast clip, a generated video or a persona video.

1. `list_connections` shows the social accounts connected to the workspace. When the account the user wants is missing, call `get_connection_link` with that network and give the user the link: it opens that network's sign-in and connects the account to this workspace in one click, with no cut.pro sign-in. Then call `list_connections` again and carry on: the user never has to start over.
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
- `TOO_MANY_RUNNING`: the workspace already has the most generations running at once. Wait for one to finish.
- `RATE_LIMIT_EXCEEDED`: wait `extra.retry_after` seconds before calling again.
- `409` codes such as `VIDEO_ALREADY_PROCESSING` or `RENDER_ALREADY_IN_PROGRESS`: the work is already running, so poll it instead of starting it again.
- `410` codes such as `SUBMISSION_EXPIRED` or `RECORDING_EXPIRED`: the material is gone. Offer to submit the video again; an existing `edit_id` still renders with `create_render`.
