# Changelog

Every release of `@cutpro/mcp`. The tools themselves follow the [CutPro API](https://cut.pro/docs/reference) and change without a release: a new endpoint becomes a tool within ten minutes.

## 3.11.10 (2026-12-31)

- The README now points terminal and script users to the [`cutpro` command](https://github.com/getcutpro/cli), which has every route of the API.

## 3.11.9 (2026-12-31)

- The documentation links now point to their new addresses: [MCP setup](https://cut.pro/docs/mcp) and the [API reference](https://cut.pro/docs/reference).

## 3.11.8 (2026-12-31)

- Fixed the HTTP server logging an error as its own when a caller disconnects while still sending a request.
- Updated the `cutpro` skill so that, when a social account is missing, it first checks for disconnected accounts and reconnects the existing one, keeping its scheduled posts.

## 3.11.7 (2026-12-23)

- The hosted instance now traces every request for error monitoring (previously a 2% sample), except discovery and favicon requests. The self-run published package is unaffected, as it does not load the monitoring SDK.

## 3.11.6 (2026-12-23)

- The hosted instance now traces every request for error monitoring (previously a 2% sample), except discovery and favicon requests. The self-run published package is unaffected, as it does not load the monitoring SDK.

## 3.11.5 (2026-12-21)

- Claude apps no longer get the `transfer_credits` tool, to comply with Anthropic's directory policy on moving financial assets. Other clients are not affected by this change.

## 3.11.4 (2026-12-21)

- Every tool, including the search and call tools, now provides a readable title in its annotations.
- The cache hints for the resource and prompt lists are now marked private instead of public.

## 3.11.3 (2026-12-21)

- ChatGPT and Muse clients now also get the `edit_sequence` and `edit_quickstart` tools, which were previously hidden from them.

## 3.11.2 (2026-12-21)

- ChatGPT and Muse sessions no longer include the `edit_sequence` and `edit_quickstart` tools, which rely on a command language instead of exposing one tool per operation.

## 3.11.1 (2026-12-21)

- Bumps the CutPro plugin version from 1.4.0 to 1.5.0.

## 3.11.0 (2026-12-21)

- Claude apps (such as Claude, Claude Code and Cowork) no longer get the generation, model or AI character tools, or the prompts built on them, to follow the Anthropic Software Directory Policy; other clients keep them.
- The Claude plugin now covers clipping, editing, rendering, posting, analytics and transcription, with a new editing section in its skill.

## 3.11.0 (2026-12-21)

- Claude apps (Claude, Claude Code, Cowork) no longer get the generation, model and AI character tools, nor the prompts built on them, to follow the Anthropic Software Directory Policy. Every other client keeps them.
- The Claude plugin now covers clipping, editing, rendering, posting, analytics and transcription, with a new editing section in its skill.

## 3.10.1 (2026-12-21)

- The hosted MCP server now reports tracing spans for tool calls, prompt reads and resource reads, so its operators can monitor them.
- Nothing changes when you run the package yourself: it still never loads the Sentry SDK, and tool, prompt and resource behavior is unchanged.

## 3.10.0 (2026-12-21)

- By default, sessions now list only the 20 most used tools, plus `search_tools` and four call tools. `search_tools` finds any other tool with its arguments. The call tools are `call_read_tool`, `call_write_tool`, `call_destructive_tool` and `call_sensitive_tool`. This cuts the tool list from about 35 thousand tokens to about 6 thousand.
- Each call tool asks for approval like the tools it runs, so allowing reads never allows a delete, a charge or a post. Tools are now classed as read, write, destructive or sensitive, so deletes and overwrites are separate from creating.
- Choose which toolsets to list with `?toolsets=core,edits,posts` on the connector URL, or `CUTPRO_TOOLSETS` for the local server. `all` lists every tool.
- ChatGPT and Meta Muse, Claude Code and Cursor still get every tool listed as before, with no setup.
- 12 new tools, including editing tools (`edit_sequence`, `preview_edit`, `start_edit_job`) and edit version history. Tool results now carry no structured output except in the inline player, and long schemas are shorter.

## 3.9.0 (2026-12-21)

- Tool calls that return an image now send it to the model as a real image instead of base64 text. This saves a large number of tokens and lets the model see the picture.
- Tool results that include an image also carry their remaining fields as a separate text part.

## 3.8.0 (2026-12-17)

- Story analytics are no longer described as missing for Instagram. The cutpro skill now says a story stops counting once it expires after 24 hours.
- The `list_post_analytics` and `get_post_analytics` guidance now tells assistants to explain that story numbers end at expiry, so they don't guess.

## 3.7.0 (2026-12-17)

- Adds post and account analytics to the CutPro skill. It now covers every post on the connected accounts, whether made through CutPro or published directly on the network, plus account audiences, including Twitch and Kick channels.
- The skill now tells the assistant how to judge a post. It compares the post's numbers with the account's typical numbers, and it treats a metric the network did not report as missing, never zero.
- You can now ask how posts and accounts perform or why a post did badly. The skill covers sorting and filtering posts, growth over time, period summaries, and breakdowns by weekday, hour, network, format or video length.
- Read-only connections can now look at analytics too.

## 3.6.1 (2026-12-16)

- The README tool reference is regrouped by task (account, clipping, live clipping, editing, posting, transcription, AI characters, generate with AI). Tool descriptions are clearer, for example which video quality a request fetches and what a quote prices.
- If `SENTRY_DSN` is set, the server now reports errors and console error logs to Sentry. It is off by default and the SDK is not loaded without it, but `@sentry/node` is now a dependency.

## 3.6.0 (2026-12-07)

- The CutPro server no longer offers plan or credit pack purchase links to Muse, the Meta agent platform, so list_credit_offers and the sales guidance are not provided on that connection, as is already the case for ChatGPT and Codex.
- Muse connections remain fully usable for creating, editing and posting; only the in-chat selling of plans and credit packs is turned off for them.

## 3.5.1 (2026-12-07)

- The Claude plugin now presents CutPro as a tool for taking a long video or live stream to posted shorts: clipping, editing, rendering, transcribing and scheduling to TikTok, Instagram, YouTube and other networks.
- The AI features are now described as additions for your clips: thumbnails, B-roll, voice-overs, soundtracks, sound effects, 3D assets, upscaling, background removal and AI characters. The price is shown before anything is spent.
- The plugin listing has a new description, reordered keywords (now including Instagram, subtitles and B-roll) and a new icon.

## 3.5.0 (2026-12-07)

- The OAuth consent screen now recognizes many more apps and shows their proper names, including Claude Code, Codex, Gemini, Gemini CLI, Perplexity, Le Chat, Cursor, VS Code, GitHub Copilot, Windsurf, Zed and others.
- Apps running on your own device are matched by the name they register (for example "Claude Code (plugin)" shows as Claude Code), and websites are matched by the host their code returns to.
- A website that is not a known app is shown by the host its code goes to, instead of the name it registered.
- The consent details response now includes an `app` field with the recognized app's id, or `null` when the app is not recognized.

## 3.4.1 (2026-12-07)

- Meta's Muse agent directory (platform.muse.ai) is now a trusted brand host, so its consent screen shows the app's own name instead of the redirect host.
- The consent screen no longer shows a redirect destination when the authorization code stays on the same device (loopback or app-scheme redirects). For web redirects it still names the host the code is sent to.

## 3.4.0 (2026-12-07)

- Added support for Meta's Muse connector portal domain verification: set the new `MUSE_CHALLENGE` environment variable and the HTTP server answers `/.well-known/muse-challenge/<token>` with `muse-challenge=<token>`.
- The route is only registered when `MUSE_CHALLENGE` is set, so existing deployments behave the same.

## 3.3.1 (2026-12-07)

- Before sharing a checkout link for a plan, the assistant now says that it renews and charges automatically every month (or every year for the annual price) at the current price until you cancel in My account on cut.pro.
- Before sharing a checkout link for a credit pack, the assistant now says it is a single charge and its credits do not expire.

## 3.3.0 (2026-12-07)

- Added read-only connections: the OAuth server now offers a `cutpro.read` scope alongside `cutpro`, and the consent screen lets the user narrow a full-access request down to reading only.
- A read-only connection lists only the tools that change nothing, and tells the assistant to ask the user to reconnect with full access when they want to create, edit, delete, post or spend credits.
- Existing connections keep full access. Refreshing a token can never widen its scope, so a read-only connection cannot regain full access.
- The README tool tables now have an Access column that labels each tool `read`, `write` or `sensitive write`. A sensitive write spends or sells credits, or reaches outside CutPro.
- Tools that charge credits without an agreed price, such as transcription billed per minute, are now treated as spending credits, so clients ask before running them.

## 3.2.0 (2026-12-02)

- The OAuth consent screen now names the host the authorization code returns to, instead of the app's self-chosen name, unless the app returns to your own device (localhost or a custom app scheme) or to claude.ai or chatgpt.com.
- For apps that return to a custom scheme such as claude://, the consent screen now shows the scheme instead of a host.

## 3.1.2 (2026-11-20)

- `get_connection_link` now gives a link that opens the network's own sign-in and connects the account to your workspace directly, with no cut.pro sign-in first.
- Fixed tool schemas for nullable enum fields: `null` is no longer added to the enum twice when it is already listed, which could make some clients reject the schema.
- The posting example docs now use `POST /connections/link` with `{ "platform": "tiktok" }` to get a connection link, instead of the old `GET` form.

## 3.1.1 (2026-11-18)

- Rework clips without clipping again: get new AI title suggestions, make a copy to try another version, create the part that comes right after a clip, and rate clips so CutPro learns what you like.
- Find channels to monitor by name, or among the channels live right now.
- Every live stream now shows a summary of its clips and credits.
- Before posting, CutPro writes the caption for each network, shows how many more posts each account takes today and suggests a good time to post.
- Start a transcription from a video link, and correct the transcript afterwards.

## 3.1.0 (2026-11-18)

- New clip tools: `suggest_clip_titles` and `rename_clip` for titles, `duplicate_clip` for a second version, `create_next_part` for the part that follows a clip, and `rate_clip` to tell the AI what was good or bad.
- `create_submission` accepts `strategy_id` (from `list_strategies`) to change how clips are picked and sized. Its video input is now named `videoId` instead of `video_id`.
- Live monitoring is easier: `search_channels` finds a channel by name, `discover_lives` lists who is live now with the batch cost, and `create_monitor` accepts a `creator_id`. `get_broadcast` summarizes one broadcast.
- Posting gains `write_post_description` for a caption per network, `get_post_usage` for the posts each account still takes today, `get_best_post_time`, and `reschedule_post_items`.
- Transcription gains `import_transcription` to transcribe a public video link directly, and `update_transcription_cues` to save corrected text.

## 3.0.4 (2026-11-16)

- Updated the bundled MCP SDK packages (`@modelcontextprotocol/server`, `server-legacy` and `node`) to their latest 2.x releases.
- Updated the `express` and `zod` dependencies to newer minor versions.

## 3.0.3 (2026-11-01)

- The ChatGPT plugin listing (1.2.1) names no third-party model and no price, as the OpenAI directory asks.
- Generation and prompt rewriting are marked as reaching outside systems (`openWorldHint`).

## 3.0.2 (2026-11-01)

- The skill shared by every app no longer talks about buying; the server tells the agent how to offer credits and plans only where purchases are allowed.

## 3.0.1 (2026-11-01)

- The ChatGPT plugin package fits the directory limits: a 30-character subtitle in every language and the 5 positive and 3 negative review cases the first review asks for.

## 3.0.0 (2026-11-01)

- Generation of every kind: `list_models` and `list_featured_models` replace `list_generation_models`, and `create_generation` now runs voices, music (Suno, Eleven Music, MiniMax), sound effects, talking avatars, 3D models and image and video tools besides images and videos, with each model's own fields in `options`.
- `quote_generation` gives the exact total before anything runs and is marked read-only, so clients never ask to confirm it.
- The player plays voices and music, hands over 3D files and shows what a model wrote.
- New prompts: make music, voice-over, talking avatar, image edit and 3D model.
- `list_credit_offers` lists the plans and credit packs at the user's own price, each with a cut.pro checkout link already set to that choice and workspace, so the agent can offer a way out when the credits run short. Apps that do not allow purchases inside them never see it.
- The server now sends instructions to every client: when to use CutPro, in any language, replying in the user's language and reading the price before spending.
- Chat completions and embeddings are left out of the tools: they are for code, and they spend by the token with no price to confirm first.
- The README groups tools by product, as the API reference does.

## 2.4.0 (2026-10-13)

- Five ready-made prompts, offered by clients as shortcuts: generate a video, product ad, create a persona, clip a video and schedule the week, transcribe and summarize.
- `get_connection_link`: when an account is missing, the AI hands over a link that opens that network's sign-in in the right workspace, and carries on once it is connected.
- Plugin evals (`claude plugin eval`) check that Claude reads prices before spending, hands over the connection link and previews before clipping, run in CI against mocked tools.
- Listed on Smithery as `cutpro/mcp`; `glama.json` for the Glama listing; a Cursor button for the hosted server.

## 2.3.1 (2026-10-13)

- Security: the auto-update only accepts a plain `X.Y.Z` release number from npm before it reaches the `npx` command line.
- Security: the player only listens to messages from its host and loads media from the CutPro CDN alone.
- Security: request bodies are capped at 1 MB before authentication.
- CI actions are pinned by commit, the MCP Registry publisher is verified by checksum, and CodeQL scans every change.
- Code is formatted with Prettier, checked in CI.

## 2.3.0 (2026-10-13)

- Local installs update themselves: when npm has a newer release, the server hands the session to it, even from a pinned version or a stale `npx` cache. `CUTPRO_MCP_AUTO_UPDATE=0` opts out and keeps the update notice.
- The README tool list is generated from the live API spec, on every release and once a day.
- Releases are cut by CI: npm with provenance, GitHub release with notes and the ChatGPT plugin bundle, and the MCP Registry.
- `package.json` holds the only version; the server and `server.json` read it from there.

## 2.2.0 (2026-10-13)

- Speaks MCP [2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28): stateless requests, `server/discover`, cacheable `tools/list` and `resources/list`, `resultType` and server identity on every result. Clients on earlier revisions keep working on the same endpoint.
- Moves to the v2 TypeScript SDK (`@modelcontextprotocol/server`).
- [MCP Apps](https://modelcontextprotocol.io/extensions/apps/overview) player: generations, personas, clips and renders open inline and follow a job until it is ready, with buttons to open it in CutPro, animate an image or schedule a post.
- Calls that charge credits ask the user to confirm the price first, on clients that support elicitation.

## 2.1.0 (2026-10-13)

- Image and video generation with any model (Veo, Kling, Seedance, Wan, Nano Banana, GPT Image and more): list models and prices, upload a reference image, generate, follow, download and delete.
- Generated and persona videos carry an `edit_id`, so they can be posted or scheduled right away.
- The server advertises the CutPro logo (`serverInfo.icons`, `server.json`, `/favicon.ico`).
- The Claude plugin and the ChatGPT app now feature personas, generation, scheduling, account connection and transcription.

## 2.0.1 (2026-10-02)

- Nullable fields of the API are valid JSON Schema for MCP clients.
- Tools declare an output schema taken from the endpoint's own responses.

## 2.0.0 (2026-10-02)

- Every tool is generated from the live API spec at runtime, one per endpoint and named after its `operationId`, so the server can no longer drift from the API.
- Hosted Streamable HTTP endpoint at `https://mcp.cut.pro` with OAuth: users sign in on cut.pro and pick a workspace, no API key needed.
- Tools that need a file from disk are listed only by the local server.
