# Media index

Clips were captured on 13 December 2026 using real Playwright browser interactions with the local CPU model. The working tree was based on proof commit `368e3a0`. The recorded workspace is included in app milestone `899222c`. The output is synthetic. Both clips are silent, 30 fps, H.264 MP4. Durations were measured with ffprobe. The video shows the original and actual output, comparison, and metadata controls. It does not establish editing resistance or demonstrate a physical phone.

| Asset | Measured duration | Visible milestone | Suggested on-screen caption |
| --- | --- | --- | --- |
| [Desktop workflow](../../media/development/edited/desktop-workspace.mp4) | 12.133 s | Live upload, DiffVax, split comparison, enlarged differences and metadata inventory | Inspect the actual DiffVax output |
| [Mobile workflow](../../media/development/edited/mobile-workspace.mp4) | 12.133 s | Same workflow in a portrait browser viewport | Preview and compare in the mobile layout |

Use the [desktop captions](../../media/captions/desktop-workspace.srt), [mobile captions](../../media/captions/mobile-workspace.srt), and corresponding [owner voiceover cues](VOICEOVER_SCRIPT.md). Original WebM captures are under `media/development/raw/` locally and excluded from Git. Run `node tools/record.mjs` while VEIL is running on port 4187 to recreate the browser capture. Earlier setup and first-inference milestones are represented by the journal and proof, without video footage.

Screenshots are in [media/screenshots](../../media/screenshots/). The screenshot names identify the desktop and mobile states.

[Protection Lab clip](../../media/development/edited/protection-lab.mp4) runs 11.367 seconds, measured with ffprobe. It was captured on 13 December from app milestone `899222c`. It shows both cobalt blue mugs and the raw editor report. Suggested caption is “The requested edit still worked on both inputs.” Suggested owner voiceover is “The images differed, but in both cases the editor made the mug blue.” [SRT captions](../../media/captions/protection-lab.srt) were timed against the recording. Reproduce with `node tools/record.mjs --lab`.
