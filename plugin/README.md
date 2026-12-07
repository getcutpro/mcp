# CutPro for Claude

CutPro takes a long video from link to posted shorts without leaving Claude: it clips, edits, renders, transcribes and schedules.

- **Clips.** The best moments of a long video or a live stream as short captioned vertical clips, rendered and ready to post.
- **Posts and scheduling.** Any clip or video goes to TikTok, Instagram, YouTube, Facebook, Threads, LinkedIn, Pinterest or Bluesky, now or scheduled. Missing an account? Claude gives you the link to connect it and carries on.
- **Transcription.** Any audio or video into timed captions (SRT, VTT, text or JSON), ready to summarize or translate.
- **AI for your clips.** Thumbnails, B-roll, voice-overs, soundtracks, sound effects and 3D assets made with AI, plus upscaling, background removal and image and video edits. Claude tells you the exact price first.
- **AI characters.** Fictional people that stay the same in every photo and video, for UGC, ads and faceless channels.

Ask in any language: "turn this video into shorts and schedule them", "transcribe this podcast and give me the SRT", "make a thumbnail for this clip", "add a lo-fi soundtrack to my videos", "remove the background of this image".

This plugin connects Claude to the hosted CutPro server at `https://mcp.cut.pro` and adds a skill that teaches Claude the CutPro workflows. Claude always tells you the price and asks before generating, starting a job or publishing.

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
