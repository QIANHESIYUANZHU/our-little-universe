"""Synthesize the original loop used by 月亮邮局. Requires only NumPy and the standard library."""

from pathlib import Path
import math
import wave
import numpy as np

SR = 44100
BPM = 90
BEAT = 60 / BPM
BAR = 3 * BEAT
BARS = 20
LENGTH = int(round(BAR * BARS * SR))
TARGET = Path(__file__).resolve().parents[1] / "assets" / "audio" / "moon-post.wav"


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def pan_gains(pan):
    angle = (np.clip(pan, -1, 1) + 1) * math.pi / 4
    return math.cos(angle), math.sin(angle)


class Mix:
    def __init__(self):
        self.dry = np.zeros((LENGTH + SR * 6, 2), dtype=np.float64)

    def add(self, start, mono, pan, gain=1.0):
        i = int(round(start * SR))
        if i < 0 or i + len(mono) > len(self.dry):
            raise ValueError("note extends past the tail buffer")
        left, right = pan_gains(pan)
        self.dry[i:i + len(mono), 0] += mono * gain * left
        self.dry[i:i + len(mono), 1] += mono * gain * right


# 20 bars of 3/4, in F major. The last suspended chord turns back into bar one.
# Each voicing rises from its warm bass note into the bell register.
F_MAJ9 = [53, 60, 64, 67, 69, 72]
D_MIN9 = [50, 57, 60, 64, 65, 69]
BB_MAJ9 = [58, 65, 69, 72, 74, 77]
C_9SUS = [60, 67, 70, 74, 77, 79]
A_MIN7 = [57, 64, 67, 72, 76, 79]
BB_MAJ7 = [58, 65, 69, 74, 77, 81]
C_ADD9 = [60, 64, 67, 72, 74, 79]
G_MIN9 = [55, 62, 65, 69, 70, 74]

PROGRESSION = [
    F_MAJ9, D_MIN9, BB_MAJ9, C_9SUS,
    F_MAJ9, A_MIN7, BB_MAJ7, C_ADD9, D_MIN9, BB_MAJ9, G_MIN9, C_9SUS,
    BB_MAJ9, A_MIN7, G_MIN9, C_9SUS,
    F_MAJ9, A_MIN7, BB_MAJ9, C_9SUS,
]

# (bar, beat, MIDI note, beats held, velocity). Space and short echoes are intentional.
MELODY = [
    (1, 1.5, 81, .5, .49), (1, 2, 84, 1, .57),
    (2, 0, 86, 1, .63), (2, 1, 84, .5, .54), (2, 1.5, 81, .5, .49), (2, 2, 77, 1, .59),
    (3, 0, 79, 1, .63), (3, 1, 82, .5, .56), (3, 1.5, 81, .5, .52), (3, 2, 79, 1, .57),

    (4, 0, 81, 1, .71), (4, 1, 84, .5, .60), (4, 1.5, 86, .5, .62), (4, 2, 84, 1, .66),
    (5, 0, 84, 1, .64), (5, 1, 81, 1, .57), (5, 2, 79, 1, .62),
    (6, 0, 77, 1, .62), (6, 1, 81, .5, .56), (6, 1.5, 82, .5, .58), (6, 2, 86, 1, .68),
    (7, 0, 84, 1.5, .72), (7, 1.5, 79, .5, .54), (7, 2, 76, 1, .56),
    (8, 0, 89, 1, .67), (8, 1, 88, .5, .57), (8, 1.5, 86, .5, .56), (8, 2, 81, 1, .62),
    (9, 0, 82, 1, .66), (9, 1, 86, 1, .60), (9, 2, 89, 1, .64),
    (10, 0, 86, 1.5, .67), (10, 1.5, 84, .5, .54), (10, 2, 82, 1, .59),
    (11, 0, 82, .5, .56), (11, .5, 86, .5, .58), (11, 1, 84, .5, .54), (11, 1.5, 82, .5, .52), (11, 2, 79, 1, .58),

    (12, 0, 77, 1, .66), (12, 1, 81, .5, .56), (12, 1.5, 84, .5, .58), (12, 2, 86, 1, .65),
    (13, 0, 88, 1.5, .66), (13, 1.5, 86, .5, .54), (13, 2, 84, 1, .60),
    (14, 0, 82, 1, .61), (14, 1, 86, .5, .60), (14, 1.5, 89, .5, .62), (14, 2, 86, 1, .64),
    (15, 0, 84, .5, .59), (15, .5, 82, .5, .54), (15, 1, 81, 1, .61), (15, 2, 79, 1, .59),

    (16, 0, 81, 1, .70), (16, 1, 84, .5, .59), (16, 1.5, 86, .5, .61), (16, 2, 84, 1, .64),
    (17, 0, 84, 1, .62), (17, 1, 81, 1, .56), (17, 2, 79, 1, .59),
    (18, 0, 77, 1, .59), (18, 1, 81, .5, .56), (18, 1.5, 82, .5, .57), (18, 2, 86, 1, .65),
    (19, 0, 84, 1, .66), (19, 1, 82, .5, .55), (19, 1.5, 81, .5, .53), (19, 2, 79, 1, .57),
]


def music_box(midi, beats, velocity):
    f = hz(midi)
    tau0 = .98 * (880 / f) ** .28
    seconds = max(1.3, beats * BEAT + 1.05)
    t = np.arange(int(seconds * SR)) / SR
    # A celesta-like, slightly inharmonic series; upper partials die first.
    partials = [(1.0, 1.0, .62), (2.0, .215, .31), (3.01, .067, .19),
                (4.19, .036, .13), (5.47, .016, .085), (2.004, .085, .27)]
    tone = np.zeros_like(t)
    for ratio, strength, decay_scale in partials:
        env = np.exp(-t / (tau0 * decay_scale))
        tone += strength * env * np.sin(2 * math.pi * f * ratio * t)
    attack = 1 - np.exp(-t / .0035)
    return .24 * velocity * tone * attack


def felt_key(midi, velocity):
    f = hz(midi)
    tau = float(np.clip(1.12 * (220 / f) ** .3, .60, 1.45))
    t = np.arange(int(tau * 6 * SR)) / SR
    tone = np.zeros_like(t)
    amp = 1.0
    for h in range(1, 7):
        # Rolled-off upper harmonics and slightly stretched partials: felt, not steel.
        inharmonicity = math.sqrt(1 + .00022 * h * h)
        tau_h = tau / (1 + .43 * (h - 1))
        amp = (1 / h ** 2.15) if h > 1 else 1.0
        tone += amp * np.exp(-t / tau_h) * np.sin(2 * math.pi * f * h * inharmonicity * t)
        if h > 1:
            tone += .38 * amp * np.exp(-t / tau_h) * np.sin(2 * math.pi * f * h * .998 * t + .3)
    env = (1 - np.exp(-t / .009)) * np.exp(-t / (tau * 4.2))
    return .175 * velocity * tone * env


def warm_strings(midi, phase):
    f = hz(midi)
    seconds = BAR + 1.05
    t = np.arange(int(seconds * SR)) / SR
    attack, release = .50, 1.05
    rise = np.sin(.5 * math.pi * np.clip(t / attack, 0, 1)) ** 2
    fall = np.cos(.5 * math.pi * np.clip((t - (seconds - release)) / release, 0, 1)) ** 2
    swell = 1 + .055 * np.sin(2 * math.pi * .19 * t + phase)
    env = rise * fall * swell
    tone = np.zeros_like(t)
    for h, level in enumerate([1, .36, .16, .075, .037, .018], start=1):
        for cents, pan in [(-3.5, -.30), (3.2, .30)]:
            detune = 2 ** (cents / 1200)
            tone += level * .5 * np.sin(2 * math.pi * f * h * detune * t + phase * h + pan)
    return .039 * tone * env


def ambience(dry):
    rng = np.random.default_rng(1122)
    seconds = 2.55
    t = np.arange(int(seconds * SR)) / SR
    ir_channels = []
    for channel in range(2):
        noise = rng.standard_normal(len(t))
        spectrum = np.fft.rfft(noise)
        freqs = np.fft.rfftfreq(len(t), 1 / SR)
        # Darken the diffuse tail and leave the low end clear for the felt keys.
        shape = (1 / np.sqrt(1 + (freqs / 3800) ** 4)) * (freqs / np.sqrt(freqs ** 2 + 190 ** 2))
        noise = np.fft.irfft(spectrum * shape, len(t))
        noise *= np.exp(-t / .49)
        noise *= np.clip(t / .014, 0, 1)
        noise /= np.sqrt(np.sum(noise ** 2))
        ir_channels.append(noise)
    left, right = ir_channels
    ir = np.stack([.84 * left + .16 * right, .84 * right + .16 * left], axis=1)
    predelay = int(.019 * SR)
    dry_power = np.mean(dry ** 2)
    nfft = len(dry) + len(ir) + predelay - 1
    wet = np.zeros((nfft, 2))
    for channel in range(2):
        response = np.fft.rfft(dry[:, channel], nfft) * np.fft.rfft(ir[:, channel], nfft)
        wet[predelay:, channel] = np.fft.irfft(response, nfft)[:nfft - predelay]
    # The normalized impulse keeps the dry balance predictable.
    wet_gain = .29 * math.sqrt(dry_power / max(np.mean(wet[:len(dry)] ** 2), 1e-12))
    return np.pad(dry, ((0, len(wet) - len(dry)), (0, 0))) + wet * wet_gain


def main():
    mix = Mix()
    arp_shape = [0, 1, 2, 3, 4, 3]
    arp_dynamics = [.90, .57, .66, .58, .75, .55]
    for bar, chord in enumerate(PROGRESSION):
        for step, (idx, vel) in enumerate(zip(arp_shape, arp_dynamics)):
            beat = step * .5
            m = chord[idx]
            # A tiny, deterministic timing variation removes the drum-machine feel.
            humanize = .008 * math.sin(bar * 1.71 + step * .92)
            if bar in (12, 13, 14, 15) and step in (4, 5) and idx == 3:
                idx = 4 if step == 4 else 3
            m = chord[idx]
            pan = -.16 + .065 * idx + .025 * math.sin(bar + step)
            start = bar * BAR + beat * BEAT + humanize
            mix.add(start, felt_key(m, vel), pan)
        for k, note in enumerate(chord[1:5]):
            phase = bar * .71 + k * 1.13
            for channel_pan, voice_pan in [(-.42, -.28), (.42, .28)]:
                ch = 0 if voice_pan < 0 else 1
                tone = warm_strings(note, phase + (0 if ch == 0 else .7))
                # Strings fade in behind the plucks and sit low in the mix.
                start = max(0, bar * BAR - .12)
                i = int(start * SR)
                left, right = pan_gains(channel_pan)
                gain = left if ch == 0 else right
                mix.dry[i:i + len(tone), ch] += tone * gain

    for bar, beat, note, held, velocity in MELODY:
        start = bar * BAR + beat * BEAT + .006 * math.sin(note + bar * .39)
        pan = .11 + .004 * (note - 84) + .025 * math.sin(bar * .9 + beat)
        mix.add(start, music_box(note, held, velocity), pan)

    dry_rms = math.sqrt(np.mean(mix.dry[:LENGTH] ** 2))
    finished = ambience(mix.dry)
    result = finished[:LENGTH].copy()
    tail = finished[LENGTH:]
    result[:len(tail)] += tail
    result -= np.mean(result, axis=0, keepdims=True)
    peak = np.max(np.abs(result))
    rms = np.sqrt(np.mean(result ** 2))
    print(f"pre-master dry RMS: {20 * math.log10(dry_rms):.2f} dBFS")
    print(f"pre-master peak: {peak:.4f}, RMS: {20 * math.log10(rms):.2f} dBFS")
    gain = min(.86 / peak, 10 ** (-19.3 / 20) / rms)
    result *= gain
    final_rms = np.sqrt(np.mean(result ** 2))
    final_peak = np.max(np.abs(result))
    seam = np.max(np.abs(result[0] - result[-1]))
    typical_step = np.sqrt(np.mean(np.diff(result, axis=0) ** 2))
    print(f"master: {LENGTH / SR:.2f}s, {BARS} bars at {BPM} BPM")
    print(f"final peak: {20 * math.log10(final_peak):.2f} dBFS, RMS: {20 * math.log10(final_rms):.2f} dBFS")
    print(f"loop seam step: {seam:.5f}, typical sample step: {typical_step:.5f}")
    rng = np.random.default_rng(1221)
    pcm = result + (rng.random(result.shape) - rng.random(result.shape)) / 32768
    samples = np.round(np.clip(pcm, -1, 1) * 32767).astype("<i2")
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(TARGET), "wb") as out:
        out.setnchannels(2)
        out.setsampwidth(2)
        out.setframerate(SR)
        out.writeframes(samples.tobytes())
    print(f"wrote {TARGET} ({TARGET.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
