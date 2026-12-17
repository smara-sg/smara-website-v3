# Retained media assets

## Lilian voice

- File: `public/lilian-meditation-practice.mp3`
- Original recording: Lilian Ong’s approximately three-minute meditation practice.
- Retained unchanged for a future video. Removed from the About profile’s visible controls. Used in the Tropical Mandala AR experience: voice loops with five seconds of silence, independent of the continuously looping video/music. The voice feeds both the live monitor and recording mix; recorded previews pause the live narration.

## Hidden voice filters (December 2026)

- Rainforest Mandala: `public/hiddenpage/media/rainforest-mandala.mp4`, sourced from `SMARA mandala animation 004A (rainforest)-voice.mp4`.
- Beach Doorway: `public/hiddenpage/media/beach-doorway.mp4`, sourced from `SMARA mandala animation 005A (beach doorway)-voice.mp4`.
- Both retain 720×1280, 30 fps and the full source audio track. Video is H.264 with a front-loaded MP4 index for progressive playback; audio is copied without re-encoding.
- These clips already contain narration. No additional Lilian voice track is layered over them; embedded audio feeds playback and recording at its supplied mix level.
- Both camera URLs, share/QR URLs and raw videos remain under the owner-protected `/hiddenpage/` route.

## Mountain Mist and Sun and Sea

- Mountain Mist: `public/hiddenpage/media/mountain-mist.mp4`, sourced from `SMARA mandala animation 006 (mountain mist)-voice.mp4`.
- Sun and Sea: `public/hiddenpage/media/sun-and-sea.mp4`, sourced from `SMARA mandala animation 007 (sun and sea)-voice.mp4`.
- Both use the same camera and capture pipeline as the other hidden filters. They retain the full source audio mix, without an additional narration layer, and loop during playback.
- Optimized H.264 MP4s retain 720×1280 at 30 fps with copied AAC audio and fast-start indexes. Video links remain under the protected `/hiddenpage/` route.

## Waterfall Peace, Dancing Lights and Snow Cones

Added as owner-only AR samples with embedded audio and branding, using the existing permission, cutout, recording, sharing and JPEG QR workflow. H.264 fast-start MP4s retain each source resolution/frame rate; AAC audio is copied unchanged. Playback repeats the full clip. The original source files remain untouched.
