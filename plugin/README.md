# CutPro for Claude

CutPro takes a long video from link to posted shorts without leaving Claude: it clips, edits, renders, transcribes and schedules.

- **Clips.** The best moments of a long video or a live stream as short captioned vertical clips, rendered and ready to post.
- **Posts and scheduling.** Any clip or video goes to TikTok, Instagram, YouTube, Facebook, Threads, LinkedIn, Pinterest or Bluesky, now or scheduled. Missing an account? Claude gives you the link to connect it and carries on.
- **Transcription.** Any audio or video into timed captions (SRT, VTT, text or JSON), ready to summarize or translate.
- **Editing.** Captions from speech, caption translation, silence cuts, auto reframe, templates and stock music and sound effects from the editor library, on any clip.
- **Analytics.** How every post and account performs on each network, and why a post did badly.

Ask in any language: "turn this video into shorts and schedule them", "transcribe this podcast and give me the SRT", "cut the silences of this clip", "which of my posts did best this month?".

This plugin connects Claude to the hosted CutPro server at `https://mcp.cut.pro` and adds a skill that teaches Claude the CutPro workflows. Claude always tells you the price and asks before starting a job or publishing.

## Install

```bash
claude plugin marketplace add getcutpro/mcp
claude plugin install cutpro@cutpro
```

The first time a CutPro tool runs, Claude opens cut.pro so you can sign in, pick the workspace Claude may use and approve the connection. No API key is needed, and you can disconnect at any time in CutPro under Settings, Connected apps.

## Links

- Documentation: https://cut.pro/docs/mcp
- Privacy policy for AI apps: https://cut.pro/ai-privacy
- Terms: https://cut.pro/terms
- Support: https://cut.pro/en/help
