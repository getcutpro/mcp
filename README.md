<div align="center">

<img src="https://raw.githubusercontent.com/getcutpro/mcp/main/plugin/assets/logo.png" width="64" alt="CutPro">

# CutPro MCP

**Make videos, images, music and voices with the best AI models, clip long videos into shorts and post them everywhere. All from your chat.**

[![npm](https://img.shields.io/npm/v/@cutpro/mcp?style=flat-square&color=7C3AED&label=npm)](https://www.npmjs.com/package/@cutpro/mcp)
[![downloads](https://img.shields.io/npm/dm/@cutpro/mcp?style=flat-square&color=7C3AED)](https://www.npmjs.com/package/@cutpro/mcp)
[![MCP Registry](https://img.shields.io/badge/MCP_Registry-cutpro-7C3AED?style=flat-square)](https://registry.modelcontextprotocol.io)
[![License: MIT](https://img.shields.io/badge/license-MIT-7C3AED?style=flat-square)](LICENSE)

[Quick start](#quick-start) · [Examples](examples) · [Tools](#tools) · [Docs](https://cut.pro/docs/mcp)

<img src="https://raw.githubusercontent.com/getcutpro/mcp/main/assets/demo.gif" width="720" alt="Asking for a video in chat: CutPro quotes 48 credits, waits for a yes and returns the generated video">

</div>

## What it does

- 🎬 **Generate** videos, images, music, voices, talking avatars and 3D with Veo, Kling, Seedance, Nano Banana, GPT Image, Suno and more
- ✂️ **Clip** long videos and live streams into captioned shorts
- 📲 **Post** to TikTok, Instagram, YouTube, Facebook, Threads, LinkedIn, Pinterest and Bluesky, through each official API
- 🧑 **Create AI characters** that look the same in every photo and video
- 📝 **Transcribe** any audio or video into SRT, VTT, text or JSON

Every paid call shows the exact price first and waits for your yes.

## Quick start

**ChatGPT, Claude.ai and other web clients:** add a custom connector with this URL and sign in. No API key needed.

```
https://mcp.cut.pro
```

**Claude Code:**

```bash
claude mcp add cutpro --env CUTPRO_API_KEY=<your-api-key> -- npx -y @cutpro/mcp@latest
```

Get a key at [cut.pro/studio/me/api-keys](https://cut.pro/studio/me/api-keys). One click for other clients, then add the key to the server's `env`:

[<img src="https://img.shields.io/badge/VS_Code-Install-0098FF?style=flat-square&logo=visualstudiocode&logoColor=white" alt="Install in VS Code">](https://insiders.vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522cutpro%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522%2540cutpro%252Fmcp%2540latest%2522%255D%257D)
[<img src="https://img.shields.io/badge/Cursor-Install-000000?style=flat-square&logo=cursor&logoColor=white" alt="Install in Cursor">](https://cursor.com/en/install-mcp?name=cutpro&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBjdXRwcm8vbWNwQGxhdGVzdCJdfQ)
[<img src="https://img.shields.io/badge/LM_Studio-Install-4A26C9?style=flat-square" alt="Install in LM Studio">](https://lmstudio.ai/install-mcp?name=cutpro&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBjdXRwcm8vbWNwQGxhdGVzdCJdfQ)
[<img src="https://img.shields.io/badge/Goose-Install-1A1A1A?style=flat-square" alt="Install in Goose">](goose://extension?cmd=npx&arg=-y&arg=%40cutpro%2Fmcp%40latest&id=cutpro&name=CutPro&description=AI%20video%20clipping%20via%20the%20CutPro%20API)

<details>
<summary>Claude Desktop, Cursor, Windsurf, Cline, Gemini CLI, Codex</summary>

Most clients take this JSON (Claude Desktop: Settings, Developer, Edit Config):

```json
{
	"mcpServers": {
		"cutpro": {
			"command": "npx",
			"args": ["-y", "@cutpro/mcp@latest"],
			"env": { "CUTPRO_API_KEY": "<your-api-key>" }
		}
	}
}
```

Gemini CLI:

```bash
gemini mcp add cutpro npx -y @cutpro/mcp@latest -e CUTPRO_API_KEY=<your-api-key>
```

Codex, in `~/.codex/config.toml`:

```toml
[mcp_servers.cutpro]
command = "npx"
args = ["-y", "@cutpro/mcp@latest"]
env = { "CUTPRO_API_KEY" = "<your-api-key>" }
```

Claude Code plugin, with a skill that teaches the CutPro workflows:

```bash
claude plugin marketplace add getcutpro/mcp
claude plugin install cutpro@cutpro
```

</details>

## Try asking

> Make a 9:16 ad of my sneakers with Veo and schedule it on TikTok for Friday 6 pm

> Clip yesterday's podcast into 5 shorts with captions

> Make this photo of me say the script below in Spanish

Any language works. Prefer code? [examples/](examples) has the same flows as plain Node.js scripts.

## Tools

One tool per [CutPro API](https://cut.pro/docs/reference) endpoint, built from the live spec: a new endpoint becomes a tool within ten minutes, with no release. Clients with [MCP Apps](https://modelcontextprotocol.io/extensions/apps/overview) show results in an inline player.

<details>
<summary>See all tools</summary>

<!-- tools:start -->

135 tools and 10 prompts, generated from the live API spec and the server.

Access: a `read` tool changes nothing; a `write` changes only the user's own CutPro library; a `sensitive write` spends credits, sells credits or reaches outside CutPro (posting to a social network, downloading a public video, following a channel). A connection made read-only lists only the `read` tools.

#### Prompts

Ready-made requests your client offers as shortcuts (the `/` menu in Claude).

| Prompt              | What it does                                                                                   |
| ------------------- | ---------------------------------------------------------------------------------------------- |
| `generate_video`    | Turn an idea into a video with Veo, Kling, Seedance, Wan or any other model.                   |
| `product_ad`        | An ad image of your product, animated into a vertical video ready to post.                     |
| `make_music`        | A song with lyrics, or an instrumental for a video, with Suno, Eleven Music, MiniMax and more. |
| `voiceover`         | A natural voice reading your script, in any language, ready to put in a video.                 |
| `talking_avatar`    | A person in a photo speaking your script with a natural voice, in any language.                |
| `edit_image`        | Upscale, remove the background, erase objects or change anything in a photo.                   |
| `make_3d`           | A 3D model (GLB) from a photo or a description, for games, AR or product pages.                |
| `create_persona`    | A realistic person that stays the same in every photo and video.                               |
| `clip_and_schedule` | The best moments of a long video, rendered and scheduled one per day.                          |
| `transcribe`        | Timed captions of a video or audio, plus a short summary.                                      |

#### Account: workspace

| Tool               | What it does          | Access | Notes |
| ------------------ | --------------------- | ------ | ----- |
| `get_workspace`    | Get current workspace | read   |       |
| `list_workspaces`  | List workspaces       | read   |       |
| `create_workspace` | Create a workspace    | write  |       |
| `rename_workspace` | Rename a workspace    | write  |       |

#### Account: credits

| Tool                  | What it does                | Access | Notes |
| --------------------- | --------------------------- | ------ | ----- |
| `get_balance`         | Get balance                 | read   |       |
| `get_balance_history` | Get credit history          | read   |       |
| `list_credit_offers`  | List plans and credit packs | read   |       |

#### Clipping: source videos

| Tool                              | What it does                      | Access          | Notes             |
| --------------------------------- | --------------------------------- | --------------- | ----------------- |
| `create_video_upload`             | Start an upload                   | write           | local server only |
| `complete_video_multipart_upload` | Finalize a multipart upload       | write           | local server only |
| `abort_video_multipart_upload`    | Discard a multipart upload        | write           | local server only |
| `complete_video_upload`           | Complete an upload                | write           | local server only |
| `list_videos`                     | List videos                       | read            |                   |
| `delete_video`                    | Delete a video                    | write           |                   |
| `get_video`                       | Get a video                       | read            |                   |
| `download_video_subtitles`        | Download a video's captions       | read            |                   |
| `request_video_quality`           | Fetch the video above 1080p       | sensitive write |                   |
| `get_video_quality`               | Progress of the video above 1080p | read            |                   |

#### Clipping: clip a video

| Tool                | What it does                | Access          | Notes |
| ------------------- | --------------------------- | --------------- | ----- |
| `analyze_video`     | Analyze a video             | read            |       |
| `create_submission` | Submit a video for clipping | sensitive write |       |
| `list_submissions`  | List submissions            | read            |       |
| `get_submission`    | Get submission              | read            |       |
| `delete_submission` | Delete submission           | write           |       |
| `retry_submission`  | Retry a failed submission   | sensitive write |       |

#### Clipping: clips

| Tool                      | What it does                              | Access | Notes                   |
| ------------------------- | ----------------------------------------- | ------ | ----------------------- |
| `apply_template`          | Apply template to clips                   | write  |                         |
| `get_template_job`        | Progress of a submission's template batch | read   |                         |
| `list_clips`              | List generated clips                      | read   | opens the CutPro player |
| `delete_clip`             | Delete a clip                             | write  |                         |
| `download_clip_subtitles` | Download a clip's captions                | read   |                         |
| `list_clip_ids`           | List clip IDs of a submission             | read   |                         |
| `duplicate_clip`          | Duplicate a clip                          | write  |                         |
| `rate_clip`               | Rate a clip                               | write  |                         |
| `suggest_clip_titles`     | Suggest new titles for a clip             | write  |                         |
| `rename_clip`             | Rename a clip                             | write  |                         |
| `get_next_part`           | Whether a clip can get a next part        | read   |                         |
| `create_next_part`        | Make the next part of a clip              | write  |                         |
| `render_clip`             | Render a clip                             | write  | opens the CutPro player |

#### Live clipping: monitored channels

| Tool                         | What it does                             | Access          | Notes |
| ---------------------------- | ---------------------------------------- | --------------- | ----- |
| `list_monitors`              | List monitored channels                  | read            |       |
| `create_monitor`             | Monitor a channel                        | sensitive write |       |
| `search_channels`            | Search channels to monitor               | read            |       |
| `discover_lives`             | Channels live right now                  | read            |       |
| `get_monitor`                | Get a monitored channel                  | read            |       |
| `update_monitor`             | Update a monitor                         | sensitive write |       |
| `delete_monitor`             | Stop watching a channel                  | write           |       |
| `start_monitor`              | Start monitoring                         | sensitive write |       |
| `stop_monitor`               | Stop monitoring                          | sensitive write |       |
| `list_broadcasts`            | List broadcasts of a live monitor        | read            |       |
| `get_broadcast`              | Get a broadcast                          | read            |       |
| `list_broadcast_clip_ids`    | List clip IDs of a broadcast             | read            |       |
| `list_broadcast_clips`       | List clips of a broadcast                | read            |       |
| `apply_broadcast_template`   | Apply template to broadcast clips        | write           |       |
| `get_broadcast_template_job` | Progress of a broadcast's template batch | read            |       |
| `delete_broadcast_clip`      | Delete a broadcast clip                  | write           |       |
| `delete_broadcast_clips`     | Delete several broadcast clips           | write           |       |
| `render_broadcast_clip`      | Render a broadcast clip                  | write           |       |

#### Clipping: strategies

| Tool              | What it does               | Access | Notes |
| ----------------- | -------------------------- | ------ | ----- |
| `list_strategies` | List clipping strategies   | read   |       |
| `create_strategy` | Create a clipping strategy | write  |       |
| `update_strategy` | Update a clipping strategy | write  |       |
| `delete_strategy` | Delete a clipping strategy | write  |       |

#### Editing: templates

| Tool             | What it does   | Access | Notes |
| ---------------- | -------------- | ------ | ----- |
| `list_templates` | List templates | read   |       |

#### Editing: export to MP4

| Tool                   | What it does              | Access | Notes                   |
| ---------------------- | ------------------------- | ------ | ----------------------- |
| `get_render_limits`    | Get render quota          | read   |                         |
| `create_render`        | Render an edit            | write  |                         |
| `list_renders`         | List renders              | read   |                         |
| `create_bulk_download` | Start a bulk download     | write  |                         |
| `get_bulk_download`    | Get bulk download status  | read   |                         |
| `get_render`           | Get render status         | read   | opens the CutPro player |
| `delete_render`        | Cancel or delete a render | write  |                         |
| `download_render`      | Get render download URL   | read   | opens the CutPro player |

#### Posting: connected accounts

| Tool                  | What it does                       | Access | Notes |
| --------------------- | ---------------------------------- | ------ | ----- |
| `list_connections`    | List connections                   | read   |       |
| `get_connection_link` | Get the link to connect an account | read   |       |
| `get_connection`      | Get a connection                   | read   |       |

#### Posting: social media posts

| Tool                       | What it does                       | Access          | Notes                      |
| -------------------------- | ---------------------------------- | --------------- | -------------------------- |
| `create_post`              | Create a post                      | sensitive write |                            |
| `list_posts`               | List posts                         | read            |                            |
| `write_post_description`   | Write the post description with AI | sensitive write | spends credits, asks first |
| `list_description_presets` | List saved description styles      | read            |                            |
| `save_description_presets` | Replace saved description styles   | write           |                            |
| `list_used_hashtags`       | Hashtags you already posted with   | read            |                            |
| `get_post_usage`           | Posts left today per account       | read            |                            |
| `get_post_availability`    | Posts per day per account          | read            |                            |
| `get_best_post_time`       | Best time to post per account      | read            |                            |
| `get_post`                 | Get a post                         | read            |                            |
| `cancel_post`              | Cancel a post                      | sensitive write |                            |
| `update_post`              | Update a post                      | sensitive write |                            |
| `reschedule_post_items`    | Move items to a new time           | sensitive write |                            |
| `publish_post`             | Trigger publish                    | sensitive write |                            |
| `retry_post_item`          | Retry a failed item                | sensitive write |                            |
| `delete_post_item`         | Delete a post item                 | sensitive write |                            |

#### Transcription

| Tool                          | What it does                               | Access          | Notes                      |
| ----------------------------- | ------------------------------------------ | --------------- | -------------------------- |
| `create_transcription_upload` | Start an upload                            | write           | local server only          |
| `create_transcription`        | Transcribe a media file                    | sensitive write | spends credits, asks first |
| `list_transcriptions`         | List transcriptions                        | read            |                            |
| `import_transcription`        | Transcribe a video from a link             | sensitive write |                            |
| `get_transcription`           | Get transcription status                   | read            |                            |
| `delete_transcription`        | Delete a transcription                     | write           |                            |
| `get_transcription_cues`      | Get the transcript as JSON                 | read            |                            |
| `update_transcription_cues`   | Correct the transcript text                | write           |                            |
| `download_transcription`      | Download the transcript as a subtitle file | read            |                            |

#### AI characters

| Tool                             | What it does                                 | Access          | Notes                                               |
| -------------------------------- | -------------------------------------------- | --------------- | --------------------------------------------------- |
| `get_persona_catalog`            | Get traits, prices and limits                | read            |                                                     |
| `list_persona_presets`           | List ready-made characters                   | read            |                                                     |
| `create_persona_from_preset`     | Create a persona from a ready-made character | write           | opens the CutPro player                             |
| `favorite_persona_preset`        | Star a ready-made character                  | write           |                                                     |
| `list_personas`                  | List personas                                | read            | opens the CutPro player                             |
| `create_persona`                 | Create a persona                             | sensitive write | spends credits, asks first, opens the CutPro player |
| `upload_persona_face`            | Upload a reference photo                     | write           | local server only                                   |
| `quote_persona_swap`             | Price a swap video                           | read            |                                                     |
| `create_persona_source_upload`   | Upload a source video                        | write           | local server only                                   |
| `complete_persona_source_upload` | Complete a source video upload               | write           | local server only                                   |
| `get_persona`                    | Get a persona                                | read            | opens the CutPro player                             |
| `delete_persona`                 | Delete a persona                             | write           |                                                     |
| `regenerate_persona`             | Regenerate or edit the persona photo         | sensitive write | spends credits, asks first, opens the CutPro player |
| `restore_persona_version`        | Restore a persona version                    | write           |                                                     |
| `rate_persona_version`           | Rate a persona photo                         | write           |                                                     |
| `rate_persona_video`             | Rate a persona video                         | write           |                                                     |
| `save_persona`                   | Save or rename a persona                     | write           |                                                     |
| `create_persona_video`           | Create a persona video                       | sensitive write | spends credits, asks first, opens the CutPro player |
| `list_persona_videos`            | List a persona's videos                      | write           | opens the CutPro player                             |
| `get_persona_video`              | Get a persona video                          | write           | opens the CutPro player                             |
| `read_persona_shot_product`      | Read a product from its page link            | sensitive write |                                                     |
| `upload_persona_shot_photo`      | Upload a product photo                       | write           | local server only                                   |
| `create_persona_shot`            | Create a persona photo                       | sensitive write | spends credits, asks first                          |
| `list_persona_shots`             | List a persona's photos                      | read            |                                                     |
| `get_persona_shot`               | Get a persona photo                          | read            |                                                     |

#### Generate with AI: models

| Tool                   | What it does                        | Access | Notes |
| ---------------------- | ----------------------------------- | ------ | ----- |
| `list_models`          | List every AI model                 | read   |       |
| `list_featured_models` | List the models worth starting with | read   |       |

#### Generate with AI: images, videos, sound and 3D

| Tool                            | What it does                                      | Access          | Notes                                               |
| ------------------------------- | ------------------------------------------------- | --------------- | --------------------------------------------------- |
| `get_generation_webhook_secret` | Get the secret that signs generation webhooks     | read            |                                                     |
| `upload_generation_image`       | Upload a reference image                          | write           | local server only                                   |
| `upload_generation_media`       | Upload an image, video or sound to generate from  | write           | local server only                                   |
| `quote_generation`              | Price a generation without generating             | read            |                                                     |
| `create_generation`             | Generate an image, a video, a sound or a 3D model | sensitive write | spends credits, asks first, opens the CutPro player |
| `list_generations`              | List generations                                  | read            | opens the CutPro player                             |
| `get_generation`                | Get a generation                                  | read            | opens the CutPro player                             |
| `delete_generation`             | Delete a generation                               | write           |                                                     |
| `open_generation_edit`          | Open a generated or persona video to edit or post | write           |                                                     |
| `improve_generation_prompt`     | Rewrite a short request in more detail            | sensitive write |                                                     |
| `rate_generation`               | Rate a generation                                 | write           |                                                     |
| `request_generation_refund`     | Ask for the credits of a generation back          | write           |                                                     |
| `download_generation`           | Get the download link of a generation             | write           |                                                     |

<!-- tools:end -->

</details>

<details>
<summary>Configuration and self-hosting</summary>

| Variable                 | Description                                                                 |
| ------------------------ | --------------------------------------------------------------------------- |
| `CUTPRO_API_KEY`         | Your CutPro API key. Required for the local (stdio) server.                 |
| `CUTPRO_WORKSPACE_ID`    | Selects the workspace for multi-workspace keys.                             |
| `CUTPRO_API_URL`         | Override the API base URL. Defaults to `https://api.cut.pro/api/v1`.        |
| `CUTPRO_MCP_AUTO_UPDATE` | `0` keeps the installed version instead of switching to the newest release. |

The local server checks npm on start and hands the session to a newer release, even from a stale `npx` cache. The hosted one is always current.

To host the remote yourself (Streamable HTTP with OAuth 2.1, DCR and CIMD):

| Variable                      | Description                                                                                              |
| ----------------------------- | -------------------------------------------------------------------------------------------------------- |
| `MCP_TRANSPORT=http` / `PORT` | Serve Streamable HTTP at the root instead of stdio.                                                      |
| `MCP_OAUTH=1`                 | Enable OAuth (discovery, DCR, PKCE) for browser clients.                                                 |
| `MCP_PUBLIC_URL`              | Public endpoint, e.g. `https://mcp.cut.pro`. Its origin becomes the OAuth issuer.                        |
| `MCP_REDIS_URL`               | Keep OAuth state in Redis so it survives restarts. Without it, state lives in memory.                    |
| `CUTPRO_APP_URL`              | Where the consent screen lives. Defaults to `https://cut.pro`.                                           |
| `OPENAI_APPS_CHALLENGE`       | Domain verification token from the OpenAI plugin portal, served at `/.well-known/openai-apps-challenge`. |

```bash
MCP_TRANSPORT=http PORT=8787 MCP_OAUTH=1 MCP_PUBLIC_URL=https://mcp.cut.pro npx -y @cutpro/mcp@latest
```

</details>

---

[Docs](https://cut.pro/docs/mcp) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · MIT License
