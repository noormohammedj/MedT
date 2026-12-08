# MedT showcase site

An interactive product page for the MedT pilot app: features with real app screens, a narrated walkthrough video, value for patients and hospitals, a trip-estimate playground and the roadmap.

- **Stack:** React 19, Vite 8, TypeScript, Motion (animations), Lucide icons, Plus Jakarta Sans (self-hosted).
- **Shared logic:** imports `@medt/shared` so the trip estimate, currency conversion and the listing lifecycle use the same rules and demo data as the app.
- **Safety tone:** every hospital, price and review is fictional demo data and labelled as such; roadmap items are marked "not available yet"; no diagnosis or outcome claims.

## Run

```bash
npm install            # from the repo root
npm run dev -w @medt/site
npm run build -w @medt/site   # outputs apps/site/dist (relative paths, host anywhere)
```

## Regenerating media

Screens in `public/screens` are captured from the app's web build (`expo export --platform web`, then Playwright at 390x844 @2x, navigating in-app).

The walkthrough video and the voice-assistant sample are generated from `media-src/*.json`:

```bash
pip install kokoro-onnx soundfile
# model files: kokoro-v1.0.int8.onnx and voices-v1.0.bin from
# https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
python3 scripts/tts.py kokoro-v1.0.int8.onnx voices-v1.0.bin /tmp/vo
node scripts/make-walkthrough.mjs /tmp/vo   # needs ffmpeg and Playwright
```

This writes `public/media/walkthrough.mp4`, its poster, WebVTT captions, `assistant-sample.mp3` and `src/data/chapters.json`. Edit the narration in `media-src/walkthrough.json` and rerun to update the video, captions and chapter list together.
