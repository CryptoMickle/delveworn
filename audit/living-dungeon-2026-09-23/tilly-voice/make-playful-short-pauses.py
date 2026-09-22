"""Shorten quiet gaps in the audition without speeding up its spoken words."""
from array import array
import json
from pathlib import Path
import re
import subprocess
import tempfile
import wave

folder = Path(__file__).resolve().parent
repo = folder.parents[2]
source = repo / "audit/living-dungeon-2026-09-22/tilly-voice/marin-variants/tilly-marin-playful.mp3"
output = folder / "tilly-marin-playful-short-pauses.mp3"
pitch_and_tempo = "asetrate=25427,aresample=24000,atempo=1.0193888386"

with tempfile.TemporaryDirectory(prefix="tilly-pauses-") as temporary:
    rendered = Path(temporary) / "rendered.wav"
    tightened = Path(temporary) / "tightened.wav"
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin", "-i", str(source), "-af", pitch_and_tempo, "-c:a", "pcm_s16le", str(rendered)], check=True)
    detection = subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", "-i", str(rendered), "-af", "silencedetect=noise=-42dB:d=0.10", "-f", "null", "-"], capture_output=True, text=True, check=True)
    with wave.open(str(rendered), "rb") as wav:
        parameters = wav.getparams()
        frames = wav.readframes(parameters.nframes)
    assert parameters.nchannels == 1 and parameters.sampwidth == 2
    rate = parameters.framerate
    duration = parameters.nframes / rate
    starts = [float(value) for value in re.findall(r"silence_start: ([0-9.]+)", detection.stderr)]
    ends = [float(value) for value in re.findall(r"silence_end: ([0-9.]+)", detection.stderr)]
    assert len(starts) == len(ends)
    edits = []
    cuts = []
    for start, end in zip(starts, ends):
        length = end - start
        boundary = start < 0.05 or end >= duration - 0.02
        target = 0.10 if boundary else 0.18 if length >= 0.30 else 0.08
        if length <= target + 0.025:
            continue
        # Retain both quiet edges to protect word endings and following consonants.
        left = round((start + target / 2) * rate)
        right = round((end - target / 2) * rate)
        cuts.append((left, right))
        edits.append({"start": start, "end": end, "keptSeconds": target})
    pieces = []
    cursor = 0
    for left, right in cuts:
        pieces.append(frames[cursor * 2:left * 2])
        cursor = right
    pieces.append(frames[cursor * 2:])
    # A two-millisecond fade at each quiet splice prevents a discontinuity click.
    fade = round(rate * 0.002)
    for index, piece in enumerate(pieces):
        samples = array("h", piece)
        for step in range(min(fade, len(samples))):
            if index > 0:
                samples[step] = round(samples[step] * step / fade)
            if index < len(pieces) - 1:
                samples[-1-step] = round(samples[-1-step] * step / fade)
        pieces[index] = samples.tobytes()
    shortened = b"".join(pieces)
    with wave.open(str(tightened), "wb") as wav:
        wav.setparams(parameters)
        wav.writeframes(shortened)
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin", "-n", "-i", str(tightened), "-c:a", "libmp3lame", "-b:a", "128k", "-map_metadata", "-1", str(output)], check=True)
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin", "-i", str(output), "-f", "null", "-"], check=True)
    metadata = {
        "source": str(source.relative_to(repo)), "output": output.name,
        "request": "Shorter pauses mid-sentence and between sentences",
        "pitchAndTempoFilter": pitch_and_tempo,
        "speechTempoMultiplier": 1.08, "pitchSemitonesApprox": 1,
        "silenceThresholdDb": -42, "edits": edits,
        "beforeSeconds": duration, "afterSeconds": len(shortened) / 2 / rate,
        "completeDecodePassed": True, "productionChanged": False,
    }
    (folder / "playful-short-pauses.json").write_text(json.dumps(metadata, indent=2) + "\n")
    print(json.dumps(metadata))
