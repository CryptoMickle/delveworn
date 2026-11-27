"""Render the original Living Dungeon score. Requires Python, NumPy and ffmpeg.

Each bar below is written in scale degrees. A colon extends a note in eighth
notes; r is a rest. The runtime only downloads the current finished mix.
"""
from dataclasses import dataclass
from pathlib import Path
import subprocess
import sys

import numpy as np


RATE = 32_000
OUTPUT = Path(__file__).resolve().parents[1] / "public/living-dungeon/music"
DORIAN = (0, 2, 3, 5, 7, 9, 10)
MAJOR = (0, 2, 4, 5, 7, 9, 11)
MINOR = (0, 2, 3, 5, 7, 8, 10)
MIXOLYDIAN = (0, 2, 4, 5, 7, 9, 10)


@dataclass(frozen=True)
class Score:
    title: str
    bpm: int
    eighths: int
    tonic: int
    scale: tuple
    lead: str
    strings: str
    chords: tuple
    melody: tuple


SCORES = {
    "lantern": Score("Footfalls by Lanternlight", 84, 8, 62, DORIAN, "flute", "harp",
        (1, 4, 7, 1, 3, 4, 2, 5, 4, 7, 5, 1), (
        "r:2 2 5:2 4 2:2", "6:3 5 4:2 r:2", "3 4 2:2 1:3 2", "3:4 r:2 5 6",
        "7:3 5 3:2 2:2", "4:3 6 5:2 r:2", "4 6 8:3 7 6:2", "5:4 2:2 r:2",
        "6:2 4 3 2:2 4:2", "5:3 7 6:2 4:2", "2:3 5 4 2 r:2", "1:5 r:3",
    )),
    "hearth": Score("Kevin Counts the Copper", 99, 6, 59, MIXOLYDIAN, "lute", "harp",
        (1, 5, 4, 1, 6, 3, 4, 5, 1, 7, 4, 1), (
        "3 5 r 3 2 1", "2:2 5 7:2 r", "6 4 2 4:2 3", "1:3 r 2 3",
        "6:2 8 7 6 3", "5 3 r 2:2 3", "4:2 6 8 6 4", "2:3 5:2 r",
        "3 5 8 7:2 5", "4:2 2 4 6 5", "6:2 4 2:2 3", "1:4 r:2",
    )),
    "archive": Score("Ink Beneath the Stairs", 74, 8, 60, MINOR, "keys", "harp",
        (1, 6, 3, 5, 4, 1, 6, 5, 3, 4, 5, 1), (
        "r:2 5:3 2 3:2", "1:3 r 3:2 6:2", "5:4 3:2 2:2", "2:4 r:4",
        "4:3 6 8:2 7:2", "5:3 3 r:2 2:2", "3:2 6:3 5 3:2", "2:4 r:2 5:2",
        "7:2 5:3 3 r:2", "6:3 4 2:3 4", "5:2 2:3 3 2:2", "1:5 r:3",
    )),
    "iron": Score("The Counterweight", 102, 10, 57, DORIAN, "reed", "lute",
        (1, 7, 4, 5, 1, 3, 6, 5, 4, 2, 5, 1), (
        "1:3 r 5:2 4 2:3", "4:2 2:2 7:4 r:2", "6:3 5 4:2 2:2 4:2", "5:5 r:3 2:2",
        "1:2 3 4 5:3 8:3", "7:4 5:2 3:2 r:2", "6:3 8 7:2 6:2 4:2", "5:5 2:3 r:2",
        "4:2 6 8 6:3 4:3", "2:3 r 4:2 6 5:3", "2:2 5:3 4 2:2 r:2", "1:6 r:4",
    )),
    "river": Score("The Reeds Lean East", 96, 6, 62, MIXOLYDIAN, "flute", "lute",
        (1, 2, 4, 1, 7, 4, 2, 5, 6, 7, 4, 1), (
        "r 3 6 5:2 3", "4:3 2:2 r", "6:2 4 3 2 4", "5:4 r:2",
        "7:2 8 9:2 7", "6:3 4 5 6", "4 2 r 4 6 8", "7:2 5 2:2 r",
        "6:2 3 5 6 8", "7:3 4:2 2", "6 4 r 2:2 3", "1:4 r:2",
    )),
    "crown": Score("The Quiet Standard", 82, 6, 62, MAJOR, "viola", "harp",
        (1, 6, 4, 5, 3, 6, 2, 5, 4, 1, 5, 1), (
        "r 3 5:3 6", "8:2 6 3:3", "4:2 6 5:2 4", "2:4 r:2",
        "3 5 7 9:2 7", "8:3 6:2 3", "4:2 2 6:2 4", "5:3 2:2 r",
        "6:2 4 8:3", "5:2 3 2:2 3", "2:2 5 7:2 2", "1:4 r:2",
    )),
}


def pitch(score, degree):
    octave, offset = divmod(degree - 1, 7)
    return score.tonic + 12 * octave + score.scale[offset]


def voice(name, midi, held, variation):
    """Original instruments. No samples, noise loops, or borrowed recordings."""
    plucked = name in ("harp", "lute", "keys", "bass")
    release = {"harp": .44, "lute": .23, "keys": .73, "bass": .18}.get(name, .17)
    time = np.arange(round((held + release) * RATE)) / RATE
    f = 440 * 2 ** ((midi - 69) / 12)
    phase = 2 * np.pi * f * time
    color = np.zeros_like(time)
    if name in ("harp", "lute"):
        # Each partial of a plucked string decays independently and higher
        # partials are slightly sharp. Pick position changes its spectral notch.
        pick = (.18 if name == "harp" else .24) + .012 * variation
        damping = 1.05 if name == "harp" else 2.0
        for harmonic in range(1, 10):
            partial = harmonic * np.sqrt(1 + .000022 * harmonic ** 2)
            weight = np.sin(np.pi * pick * harmonic) / harmonic ** 1.27
            color += weight * np.exp(-(damping + .6 * harmonic) * time) * np.sin(partial * phase)
        if name == "lute":
            color += .18 * np.sin(phase * 1.0022) * np.exp(-3 * time)
        color /= np.sin(np.pi * pick)
    elif name == "keys":
        # The long fundamental and short mallet overtones leave space for rests.
        for ratio, level, decay in ((1, 1, 1.3), (2.001, .23, 2.5), (3.98, .22, 4.2), (5.44, .12, 8.5)):
            color += level * np.exp(-decay * time) * np.sin(phase * ratio)
    elif name == "bass":
        color = (.88 * np.sin(phase) + .50 * np.sin(2 * phase) * np.exp(-2.5 * time)
                 + .16 * np.sin(3 * phase) * np.exp(-3 * time)) * np.exp(-1.4 * time)
    else:
        depth = {"flute": .0016, "reed": .0019, "viola": .0033}[name]
        vibrato = np.clip((time - .09) * 4, 0, 1) * np.sin(2 * np.pi * (4.7 + .18 * variation) * time)
        # Integrate fractional frequency so a held note stays in tune.
        phase = 2 * np.pi * f * np.cumsum(1 + depth * vibrato - .003 * np.exp(-time / .023)) / RATE
        harmonics = {
            "flute": (1, .21, .13, .045, .025),
            "reed": (1, .20, .28, .065, .12, .034, .040),
            "viola": (.92, .50, .30, .21, .16, .105, .072, .057),
        }[name]
        for harmonic, level in enumerate(harmonics, 1):
            color += level * np.sin(harmonic * phase) * (.83 + .17 * np.exp(-time * harmonic))
        color *= 1 + .022 * np.sin(2 * np.pi * 4.7 * time)
    attack = .008 if plucked else (.08 if name == "viola" else .049)
    envelope = np.minimum(time / min(held * .45, attack), 1)
    envelope *= np.clip(1 - np.maximum(time - held, 0) / release, 0, 1) ** 2
    return envelope * color


def render(score):
    eighth = 30 / score.bpm
    length = round(len(score.chords) * score.eighths * eighth * RATE)
    mix = np.zeros((length, 2))
    assert len(score.chords) == len(score.melody)

    def play(name, degree, start, duration, gain, pan):
        variant = int(round(start * 2)) % 4
        timbre = voice(name, pitch(score, degree), duration * eighth, variant)
        offset = round(start * eighth * RATE) % length
        stereo = timbre[:, None] * gain * np.array([np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)])
        # Wrap the last chord's release back to the opening of the loop.
        available = min(length - offset, len(stereo))
        mix[offset:offset + available] += stereo[:available]
        if available < len(stereo):
            mix[:len(stereo) - available] += stereo[available:]

    for bar, (chord, phrase) in enumerate(zip(score.chords, score.melody)):
        start = bar * score.eighths
        tick = 0
        for token in phrase.split():
            tone, _, count = token.partition(":")
            span = int(count or 1)
            if tone != "r":
                play(score.lead, int(tone), start + tick + .025, span * .85,
                     .36 if tick == 0 else .32, -.09)
            tick += span
        assert tick == score.eighths, (score.title, bar, tick)

        # Bass in a one-octave range, with a moving fifth on selected upbeats.
        root = chord - 14
        if pitch(score, root) < 40:
            root += 7
        play("bass", root, start, 2.9, .34, 0)
        if bar % 4 != 3:
            play("bass", root + 4, start + score.eighths // 2, 1.7, .16, .02)

        # Chord tones use nearby inversions so each part can move by a step.
        third = chord + 2
        fifth = chord + 4
        upper = tuple(degree - 7 if degree > 5 else degree for degree in (chord, third, fifth))
        if score.eighths == 10:
            patterns = ((0, 0), (2, 2), (4, 1), (7, 2), (8.5, 1))
        elif score.eighths == 8:
            patterns = ((.1, 0), (1.55, 2), (3, 1), (4.1, 0), (6, 2), (7, 1))
        else:
            patterns = ((.06, 0), (1, 2), (2.1, 1), (3.05, 0), (4.55, 2))
        for i, (at, index) in enumerate(patterns):
            if bar % 4 == 3 and at > score.eighths - 2:
                continue
            play(score.strings, upper[index], start + at, 2, .16 if i % 3 == 0 else .13, -.35)
        # A short answer in the other half of the stereo field, then room to breathe.
        if bar % 4 in (1, 3):
            answer = "flute" if score.lead in ("lute", "viola") else "keys"
            answer_degree = 1 + (fifth - 1) % 7
            play(answer, answer_degree, start + score.eighths - 2.6, 1.2, .12, .42)
            play(answer, 1 + (third - 1) % 7, start + score.eighths - 1.1, 1, .10, .42)
        if bar >= 4 and bar % 4 != 3:
            play("viola", upper[1] - 7, start + .12, score.eighths - .6, .095, .28)

    # A short stereo room belongs to the score itself; tails cross the loop seam.
    dry = mix.copy()
    for i, (delay, gain) in enumerate(((.047, .12), (.083, .09), (.127, .07), (.187, .051),
                                       (.233, .04), (.319, .027), (.421, .018))):
        reflection = dry[:, ::-1] if i % 2 == 0 else dry
        mix += gain * np.roll(reflection, round(delay * RATE), axis=0)
    mix -= mix.mean(axis=0)
    target = min(.132 / np.sqrt(np.mean(mix * mix)), .74 / np.max(np.abs(mix)))
    return np.asarray(mix * target, dtype="<f4")


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for key in sys.argv[1:] or SCORES:
        score = SCORES[key]
        audio = render(score)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "2",
                        "-i", "pipe:0", "-c:a", "libmp3lame", "-q:a", "5", "-write_xing", "1",
                        "-metadata", f"title={score.title}", str(OUTPUT / f"{key}.mp3")],
                       input=audio.tobytes(), check=True)
        print(f"{key}: {len(audio) / RATE:.1f}s, {(OUTPUT / f'{key}.mp3').stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
