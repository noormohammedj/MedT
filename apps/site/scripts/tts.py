"""Generate narration audio for the walkthrough video and the voice-assistant sample.

Uses Kokoro (open-weight TTS, Apache-2.0) through the `kokoro-onnx` package.
Model files: kokoro-v1.0.int8.onnx and voices-v1.0.bin from
https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0

Usage: python3 tts.py <model.onnx> <voices.bin> <out_dir>
Writes <out_dir>/<scene-id>.wav, <out_dir>/assistant.wav and durations.json.
"""
import json
import sys
from pathlib import Path

import soundfile as sf
from kokoro_onnx import Kokoro

model, voices, out = sys.argv[1], sys.argv[2], Path(sys.argv[3])
out.mkdir(parents=True, exist_ok=True)
src = Path(__file__).resolve().parent.parent / "media-src"
kokoro = Kokoro(model, voices)

walk = json.loads((src / "walkthrough.json").read_text())
durations = {}
for scene in walk["scenes"]:
    samples, rate = kokoro.create(scene["text"], voice=walk["voice"], speed=1.0, lang="en-us")
    sf.write(out / f"{scene['id']}.wav", samples, rate)
    durations[scene["id"]] = len(samples) / rate
    print(scene["id"], round(durations[scene["id"]], 2))

assistant = json.loads((src / "assistant-sample.json").read_text())
samples, rate = kokoro.create(assistant["text"], voice=assistant["voice"], speed=1.0, lang="en-gb")
sf.write(out / "assistant.wav", samples, rate)
durations["assistant"] = len(samples) / rate
(out / "durations.json").write_text(json.dumps(durations, indent=2))
