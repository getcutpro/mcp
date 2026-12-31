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

Working in a terminal or a script? The [`cutpro` command](https://github.com/getcutpro/cli) has every route of the API.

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

Your assistant loads only what it needs. By default it sees the 20 most used tools plus `search_tools`, which finds any other tool with its arguments, and four call tools that run it: one for reading, one for adding to your library, one for deleting or overwriting, and one for spending credits or posting. Each asks for your approval like the tool it runs, so allowing reads never allows a charge or a post. That is about 6 thousand tokens instead of the full list's 35 thousand.

- **Pick toolsets** with the URL, like `https://mcp.cut.pro/?toolsets=core,edits,posts` (or `CUTPRO_TOOLSETS=core,edits` for the local server). Toolset names are in parentheses in the list below; `all` lists every tool.
- **ChatGPT** always gets every tool as its own tool, as its app rules ask. **Claude Code** and **Cursor** get every tool too, because they load tool definitions only when needed.

<details>
<summary>See all tools</summary>

<!-- tools:start -->

196 tools and 10 prompts, generated from the live API spec and the server. 20 of them are listed by default; the rest are found with `search_tools` and run through the call tool of their access, or listed by naming their toolset (in parentheses below).

Access: a `read` tool changes nothing; a `write` changes only the user's own CutPro library; a `destructive` one deletes or overwrites in it; a `sensitive` one spends credits, sells credits or reaches outside CutPro (posting to a social network, downloading a public video, following a channel). A connection made read-only lists only the `read` tools.

#### Finding and running every tool

| Tool                    | What it does                                                    |
| ----------------------- | --------------------------------------------------------------- |
| `search_tools`          | Find any CutPro tool and its arguments                          |
| `call_read_tool`        | Run a CutPro tool that only reads                               |
| `call_write_tool`       | Run a CutPro tool that adds to the library                      |
| `call_destructive_tool` | Run a CutPro tool that deletes or overwrites                    |
| `call_sensitive_tool`   | Run a CutPro tool that spends credits or reaches outside CutPro |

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

#### Workspaces (`workspaces`)

| Tool               | What it does       | Access      | Notes |
| ------------------ | ------------------ | ----------- | ----- |
| `get_workspace`    | Get the workspace  | read        |       |
| `list_workspaces`  | List workspaces    | read        |       |
| `create_workspace` | Create a workspace | write       |       |
| `rename_workspace` | Rename a workspace | destructive |       |

#### Balance (`balance`)

| Tool                  | What it does      | Access    | Notes                      |
| --------------------- | ----------------- | --------- | -------------------------- |
| `get_balance`         | Get balance       | read      | listed by default          |
| `get_balance_history` | List transactions | read      |                            |
| `list_credit_offers`  | List offers       | read      | listed by default          |
| `transfer_credits`    | Transfer credits  | sensitive | spends credits, asks first |
| `get_auto_topup`      | Get auto top-up   | read      |                            |
| `get_purchase`        | Get a purchase    | read      |                            |

#### Videos (`videos`)

| Tool                              | What it does                | Access      | Notes             |
| --------------------------------- | --------------------------- | ----------- | ----------------- |
| `create_video_upload`             | Start an upload             | write       | local server only |
| `complete_video_multipart_upload` | Complete a multipart upload | write       | local server only |
| `abort_video_multipart_upload`    | Abort a multipart upload    | write       | local server only |
| `complete_video_upload`           | Complete an upload          | write       | local server only |
| `list_videos`                     | List videos                 | read        | listed by default |
| `delete_videos`                   | Delete videos               | destructive |                   |
| `delete_video`                    | Delete a video              | destructive |                   |
| `get_video`                       | Get a video                 | read        |                   |
| `download_video_subtitles`        | Download a video transcript | read        |                   |
| `request_video_quality`           | Request higher quality      | sensitive   |                   |
| `get_video_quality`               | Get quality status          | read        |                   |

#### Submissions (`submissions`)

| Tool                 | What it does        | Access      | Notes             |
| -------------------- | ------------------- | ----------- | ----------------- |
| `analyze_video`      | Analyze a video     | read        | listed by default |
| `create_submission`  | Create a submission | sensitive   | listed by default |
| `list_submissions`   | List submissions    | read        |                   |
| `get_submission`     | Get a submission    | read        | listed by default |
| `delete_submission`  | Delete a submission | destructive |                   |
| `delete_submissions` | Delete submissions  | destructive |                   |
| `retry_submission`   | Retry a submission  | sensitive   |                   |

#### Clips (`clips`)

| Tool                      | What it does               | Access      | Notes                                      |
| ------------------------- | -------------------------- | ----------- | ------------------------------------------ |
| `apply_template`          | Apply a template to clips  | destructive |                                            |
| `get_template_job`        | Get clip template progress | read        |                                            |
| `list_clips`              | List clips                 | read        | listed by default, opens the CutPro player |
| `get_clip`                | Get a clip                 | read        | opens the CutPro player                    |
| `delete_clip`             | Delete a clip              | destructive |                                            |
| `delete_clips`            | Delete clips               | destructive |                                            |
| `download_clip_subtitles` | Download captions          | read        |                                            |
| `list_clip_ids`           | List clip IDs              | read        |                                            |
| `duplicate_clip`          | Duplicate a clip           | write       |                                            |
| `rate_clip`               | Rate a clip                | write       |                                            |
| `suggest_clip_titles`     | Suggest titles             | write       |                                            |
| `rename_clip`             | Rename a clip              | destructive |                                            |
| `get_next_part`           | Check the next part        | read        |                                            |
| `create_next_part`        | Create the next part       | write       |                                            |
| `render_clip`             | Render a clip              | write       | listed by default, opens the CutPro player |

#### Monitors (`monitors`)

| Tool                         | What it does                        | Access      | Notes |
| ---------------------------- | ----------------------------------- | ----------- | ----- |
| `list_monitors`              | List monitors                       | read        |       |
| `create_monitor`             | Create a monitor                    | sensitive   |       |
| `search_channels`            | Search channels                     | read        |       |
| `discover_lives`             | Discover live channels              | read        |       |
| `get_monitor`                | Get a monitor                       | read        |       |
| `update_monitor`             | Update a monitor                    | sensitive   |       |
| `delete_monitor`             | Delete a monitor                    | destructive |       |
| `delete_monitors`            | Delete monitors                     | destructive |       |
| `start_monitor`              | Start monitoring                    | sensitive   |       |
| `stop_monitor`               | Stop monitoring                     | sensitive   |       |
| `list_broadcasts`            | List broadcasts                     | read        |       |
| `get_broadcast`              | Get a broadcast                     | read        |       |
| `list_broadcast_clip_ids`    | List broadcast clip IDs             | read        |       |
| `list_broadcast_clips`       | List broadcast clips                | read        |       |
| `apply_broadcast_template`   | Apply a template to broadcast clips | destructive |       |
| `get_broadcast_template_job` | Get broadcast template progress     | read        |       |
| `get_broadcast_clip`         | Get a broadcast clip                | read        |       |
| `delete_broadcast_clip`      | Delete a broadcast clip             | destructive |       |
| `delete_broadcast_clips`     | Delete broadcast clips              | destructive |       |
| `render_broadcast_clip`      | Render a broadcast clip             | write       |       |

#### Strategies (`strategies`)

| Tool                | What it does      | Access      | Notes |
| ------------------- | ----------------- | ----------- | ----- |
| `list_strategies`   | List strategies   | read        |       |
| `create_strategy`   | Create a strategy | write       |       |
| `get_strategy`      | Get a strategy    | read        |       |
| `update_strategy`   | Update a strategy | destructive |       |
| `delete_strategy`   | Delete a strategy | destructive |       |
| `delete_strategies` | Delete strategies | destructive |       |

#### Templates (`templates`)

| Tool               | What it does      | Access      | Notes             |
| ------------------ | ----------------- | ----------- | ----------------- |
| `list_templates`   | List templates    | read        | listed by default |
| `create_template`  | Create a template | write       |                   |
| `get_template`     | Get a template    | read        |                   |
| `update_template`  | Update a template | destructive |                   |
| `delete_template`  | Delete a template | destructive |                   |
| `delete_templates` | Delete templates  | destructive |                   |

#### Edits (`edits`)

| Tool                   | What it does                      | Access      | Notes                      |
| ---------------------- | --------------------------------- | ----------- | -------------------------- |
| `edit_quickstart`      | Editing manual                    | read        |                            |
| `search_edit_library`  | Search the editor's libraries     | read        |                            |
| `describe_edit`        | Describe a sequence               | read        |                            |
| `get_edit_element`     | Get one element                   | read        |                            |
| `analyze_edit`         | Analyze a sequence                | read        |                            |
| `edit_sequence`        | Edit a sequence by commands       | destructive |                            |
| `preview_edit`         | Preview a sequence                | read        |                            |
| `start_edit_job`       | Start an editing job              | sensitive   | spends credits, asks first |
| `get_edit_job`         | Get an editing job                | read        |                            |
| `list_edit_sequences`  | List an edit's sequences          | read        |                            |
| `get_edit_sequence`    | Get a sequence                    | read        |                            |
| `apply_edit_ops`       | Edit a sequence                   | destructive |                            |
| `list_edit_versions`   | List a sequence's versions        | read        |                            |
| `get_edit_version`     | Get a sequence as it was          | read        |                            |
| `restore_edit_version` | Restore a version                 | destructive |                            |
| `list_edit_comments`   | List a sequence's comments        | read        |                            |
| `create_edit_comment`  | Comment on a sequence             | write       |                            |
| `get_edit_comment`     | Get a comment                     | read        |                            |
| `update_edit_comment`  | Edit, resolve or reopen a comment | destructive |                            |
| `delete_edit_comment`  | Delete a comment                  | destructive |                            |
| `delete_edit_comments` | Delete comments                   | destructive |                            |

#### Renders (`renders`)

| Tool                   | What it does           | Access      | Notes                                      |
| ---------------------- | ---------------------- | ----------- | ------------------------------------------ |
| `get_render_limits`    | Get render limits      | read        |                                            |
| `create_render`        | Render an edit         | write       |                                            |
| `list_renders`         | List renders           | read        |                                            |
| `create_bulk_download` | Create a bulk download | write       |                                            |
| `get_bulk_download`    | Get a bulk download    | read        |                                            |
| `get_render`           | Get a render           | read        | listed by default, opens the CutPro player |
| `delete_render`        | Delete a render        | destructive |                                            |
| `delete_renders`       | Delete renders         | destructive |                                            |
| `download_render`      | Download a render      | read        | listed by default, opens the CutPro player |

#### Connections (`connections`)

| Tool                          | What it does            | Access      | Notes             |
| ----------------------------- | ----------------------- | ----------- | ----------------- |
| `list_connections`            | List connections        | read        | listed by default |
| `delete_connections`          | Disconnect connections  | destructive |                   |
| `delete_connection`           | Disconnect a connection | destructive |                   |
| `get_connection`              | Get a connection        | read        |                   |
| `get_connection_link`         | Create a connect link   | read        | listed by default |
| `create_telegram_code`        | Create a Telegram code  | write       |                   |
| `confirm_telegram_connection` | Confirm a Telegram chat | write       |                   |

#### Posts (`posts`)

| Tool                       | What it does             | Access      | Notes                      |
| -------------------------- | ------------------------ | ----------- | -------------------------- |
| `create_post`              | Create a post            | sensitive   |                            |
| `list_posts`               | List posts               | read        | listed by default          |
| `write_post_description`   | Write a description      | sensitive   | spends credits, asks first |
| `list_description_presets` | List description styles  | read        |                            |
| `save_description_presets` | Save description styles  | destructive |                            |
| `list_used_hashtags`       | List used hashtags       | read        |                            |
| `get_post_usage`           | Get posting usage        | read        |                            |
| `get_post_availability`    | Get posting availability | read        |                            |
| `get_best_post_time`       | Get best times           | read        |                            |
| `get_post`                 | Get a post               | read        |                            |
| `cancel_post`              | Cancel a post            | sensitive   |                            |
| `update_post`              | Update a post            | sensitive   |                            |
| `cancel_posts`             | Cancel posts             | sensitive   |                            |
| `reschedule_post_items`    | Reschedule items         | sensitive   |                            |
| `publish_post`             | Publish a post           | sensitive   |                            |
| `retry_post_item`          | Retry an item            | sensitive   |                            |
| `delete_post_items`        | Delete post items        | sensitive   |                            |
| `delete_post_item`         | Delete a post item       | sensitive   |                            |

#### Analytics (`analytics`)

| Tool                        | What it does              | Access    | Notes |
| --------------------------- | ------------------------- | --------- | ----- |
| `list_post_analytics`       | List post analytics       | read      |       |
| `get_post_analytics`        | Get post analytics        | read      |       |
| `refresh_post_analytics`    | Refresh post analytics    | sensitive |       |
| `list_account_analytics`    | List account analytics    | read      |       |
| `get_account_analytics`     | Get account analytics     | read      |       |
| `refresh_account_analytics` | Refresh account analytics | sensitive |       |
| `get_analytics_summary`     | Get analytics summary     | read      |       |
| `get_analytics_breakdown`   | Get analytics breakdown   | read      |       |

#### Transcriptions (`transcriptions`)

| Tool                          | What it does                  | Access      | Notes                      |
| ----------------------------- | ----------------------------- | ----------- | -------------------------- |
| `create_transcription_upload` | Start an upload               | write       | local server only          |
| `create_transcription`        | Create a transcription        | sensitive   | spends credits, asks first |
| `list_transcriptions`         | List transcriptions           | read        |                            |
| `import_transcription`        | Transcribe a link             | sensitive   |                            |
| `get_transcription`           | Get a transcription           | read        |                            |
| `delete_transcription`        | Delete a transcription        | destructive |                            |
| `get_transcription_cues`      | Get the transcript            | read        |                            |
| `update_transcription_cues`   | Update the transcript         | destructive |                            |
| `download_transcription`      | Download a transcription file | read        |                            |
| `delete_transcriptions`       | Delete transcriptions         | destructive |                            |

#### Personas (`personas`)

| Tool                             | What it does              | Access      | Notes                                               |
| -------------------------------- | ------------------------- | ----------- | --------------------------------------------------- |
| `get_persona_catalog`            | Get the catalog           | read        |                                                     |
| `list_persona_presets`           | List presets              | read        |                                                     |
| `create_persona_from_preset`     | Use a preset              | write       | opens the CutPro player                             |
| `favorite_persona_preset`        | Favorite a preset         | destructive |                                                     |
| `list_personas`                  | List personas             | read        | opens the CutPro player                             |
| `create_persona`                 | Create a persona          | sensitive   | spends credits, asks first, opens the CutPro player |
| `upload_persona_face`            | Upload a reference photo  | write       | local server only                                   |
| `quote_persona_swap`             | Quote a swap video        | read        |                                                     |
| `create_persona_source_upload`   | Upload a source video     | write       | local server only                                   |
| `complete_persona_source_upload` | Complete a source upload  | write       | local server only                                   |
| `get_persona`                    | Get a persona             | read        | opens the CutPro player                             |
| `delete_persona`                 | Delete a persona          | destructive |                                                     |
| `regenerate_persona`             | Regenerate a persona      | sensitive   | spends credits, asks first, opens the CutPro player |
| `restore_persona_version`        | Restore a persona version | write       |                                                     |
| `rate_persona_version`           | Rate a persona photo      | write       |                                                     |
| `rate_persona_video`             | Rate a persona video      | destructive |                                                     |
| `save_persona`                   | Save a persona            | write       |                                                     |
| `delete_personas`                | Delete personas           | destructive |                                                     |
| `create_persona_video`           | Create a persona video    | sensitive   | spends credits, asks first, opens the CutPro player |
| `list_persona_videos`            | List persona videos       | destructive | opens the CutPro player                             |
| `get_persona_video`              | Get a persona video       | destructive | opens the CutPro player                             |
| `delete_persona_video`           | Delete a persona video    | destructive |                                                     |
| `delete_persona_videos`          | Delete persona videos     | destructive |                                                     |
| `read_persona_shot_product`      | Read a product page       | sensitive   |                                                     |
| `upload_persona_shot_photo`      | Upload a product photo    | write       | local server only                                   |
| `create_persona_shot`            | Create a persona photo    | sensitive   | spends credits, asks first                          |
| `list_persona_shots`             | List persona photos       | read        |                                                     |
| `get_persona_shot`               | Get a persona photo       | read        |                                                     |

#### Models (`models`)

| Tool                   | What it does         | Access | Notes             |
| ---------------------- | -------------------- | ------ | ----------------- |
| `list_models`          | List models          | read   | listed by default |
| `list_featured_models` | List featured models | read   | listed by default |

#### Generations (`generations`)

| Tool                            | What it does             | Access      | Notes                                                                  |
| ------------------------------- | ------------------------ | ----------- | ---------------------------------------------------------------------- |
| `get_generation_webhook_secret` | Get the webhook secret   | read        |                                                                        |
| `upload_generation_image`       | Upload an image          | write       | local server only                                                      |
| `delete_generation_image`       | Delete an uploaded image | destructive |                                                                        |
| `list_generation_media`         | List media               | read        |                                                                        |
| `upload_generation_media`       | Upload media             | write       | local server only                                                      |
| `delete_generation_media_files` | Delete media files       | destructive |                                                                        |
| `delete_generation_media`       | Delete media             | destructive |                                                                        |
| `quote_generation`              | Quote a generation       | read        | listed by default                                                      |
| `create_generation`             | Create a generation      | sensitive   | listed by default, spends credits, asks first, opens the CutPro player |
| `list_generations`              | List generations         | read        | listed by default, opens the CutPro player                             |
| `get_generation`                | Get a generation         | read        | listed by default, opens the CutPro player                             |
| `delete_generation`             | Delete a generation      | destructive |                                                                        |
| `open_generation_edit`          | Create an edit           | write       |                                                                        |
| `improve_generation_prompt`     | Improve a prompt         | sensitive   |                                                                        |
| `rate_generation`               | Rate a generation        | destructive |                                                                        |
| `request_generation_refund`     | Request a refund         | write       |                                                                        |
| `download_generation`           | Download a generation    | destructive |                                                                        |
| `delete_generations`            | Delete generations       | destructive |                                                                        |

<!-- tools:end -->

</details>

<details>
<summary>Configuration and self-hosting</summary>

| Variable                 | Description                                                                                                          |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `CUTPRO_API_KEY`         | Your CutPro API key. Required for the local (stdio) server.                                                          |
| `CUTPRO_WORKSPACE_ID`    | Selects the workspace for multi-workspace keys.                                                                      |
| `CUTPRO_API_URL`         | Override the API base URL. Defaults to `https://api.cut.pro/api/v1`.                                                 |
| `CUTPRO_MCP_AUTO_UPDATE` | `0` keeps the installed version instead of switching to the newest release.                                          |
| `CUTPRO_TOOLSETS`        | Toolsets to list, like `core,edits`. `all` lists every tool. Defaults to `core`, or `all` in Claude Code and Cursor. |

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
