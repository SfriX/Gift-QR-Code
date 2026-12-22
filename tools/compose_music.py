"""
Komposisi musik orisinal untuk mesin cerita "Paket Telat".

Semua nada di sini ditulis dan disintesis sendiri (tanpa sampel atau lagu orang lain),
kecuali melodi "Happy Birthday to You" yang sudah berstatus public domain.

Hasil:
  assets/music/main.mp3      lagu latar ceria, loop mulus (100 BPM, C mayor)
  assets/music/calm.mp3      versi tenang untuk sesi tarik napas (64 BPM)
  assets/music/birthday.mp3  "Happy Birthday" versi kotak musik (sekali putar)

Jalankan:  python3 tools/compose_music.py   (butuh numpy, scipy, ffmpeg)
"""
import os
import subprocess
import tempfile
import wave

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "music")
rng = np.random.default_rng(11)

NOTE = {n: i for i, n in enumerate(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"])}


def hz(name):
    """'A4' -> 440.0"""
    pitch, octave = name[:-1], int(name[-1])
    midi = 12 * (octave + 1) + NOTE[pitch]
    return 440.0 * 2 ** ((midi - 69) / 12)


def env(n, attack, decay_rate, release=0.03):
    t = np.arange(n) / SR
    e = np.exp(-t * decay_rate)
    a = max(1, int(attack * SR))
    e[:a] *= np.linspace(0, 1, a) ** 1.5
    r = max(1, int(release * SR))
    e[-r:] *= np.linspace(1, 0, r)
    return e


def tone(freq, dur, partials, attack, decay, release=0.05):
    n = int((dur + release) * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for mult, amp, extra_decay in partials:
        out += amp * np.sin(2 * np.pi * freq * mult * t) * np.exp(-t * extra_decay)
    return out * env(n, attack, decay, release)


# ---------- instrumen ----------
def pluck(f, dur, vel):        # petikan hangat, mirip ukulele/gitar nilon
    return vel * tone(f, dur, [(1, 1, 0), (2, .5, 2), (3, .28, 4), (4, .14, 6), (5, .07, 8)], .004, 3.2)


def musicbox(f, dur, vel):     # lonceng kotak musik
    return vel * tone(f, dur, [(1, 1, 0), (2, .32, 3), (3, .1, 6), (4.2, .05, 9)], .002, 2.6, .25)


def bass(f, dur, vel):
    return vel * tone(f, dur, [(1, 1, 0), (2, .25, 3)], .01, 2.2)


def epiano(f, dur, vel):       # piano elektrik lembut (attack pelan supaya tidak tajam)
    return vel * tone(f, dur, [(1, 1, 0), (2, .22, 1.5), (3, .05, 3)], .035, .9, .4)


def pad(f, dur, vel):          # bantalan hangat, attack & release panjang, tanpa detune
    n = int((dur + 1.5) * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) + .18 * np.sin(2 * np.pi * 2 * f * t)
    e = np.ones(n)
    a, r = int(1.6 * SR), int(1.5 * SR)
    e[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    e[-r:] = np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    return vel * x * e


def shaker(dur, vel):
    n = int(.07 * SR)
    sos = butter(2, [5500, 9500], btype="band", fs=SR, output="sos")
    x = sosfilt(sos, rng.standard_normal(n))
    return vel * x * env(n, .004, 55, .01)


# ---------- alat bantu mixing ----------
class Track:
    def __init__(self, seconds):
        self.buf = np.zeros(int(seconds * SR) + SR * 4)

    def add(self, start, audio, pan=0.0):
        i = int(start * SR)
        j = min(len(self.buf), i + len(audio))
        self.buf[i:j] += audio[: j - i]


def reverb(x, seconds=1.8, wet=.22):
    n = int(seconds * SR)
    ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * (6.9 / seconds))
    ir = sosfilt(butter(1, 4500, fs=SR, output="sos"), ir)
    ir /= np.sqrt(np.sum(ir ** 2))
    return (1 - wet) * x + wet * fftconvolve(x, ir)[: len(x)]


def lowpass(x, cutoff):
    return sosfilt(butter(2, cutoff, fs=SR, output="sos"), x)


def master(x, peak=.5):
    """Mastering bersih: buang sub-bass yang bikin speaker HP sember (<110 Hz),
    lalu normalisasi linear ke -6 dBFS. Tanpa saturasi/clipping."""
    x = sosfilt(butter(2, 110, btype="highpass", fs=SR, output="sos"), x)
    return x / np.max(np.abs(x)) * peak


def export(x, name, bitrate="128k"):
    os.makedirs(OUT, exist_ok=True)
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        path = tmp.name
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    dest = os.path.join(OUT, name)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", path, "-codec:a", "libmp3lame",
                    "-b:a", bitrate, "-ac", "1", dest], check=True)
    os.remove(path)
    print(f"{dest}: {len(x) / SR:.2f} s")


def seamless(render, loop_seconds):
    """Render dua putaran, ambil putaran kedua: ekor reverb putaran pertama ikut masuk,
    jadi sambungan loop tidak terdengar."""
    x = render(2)
    n = int(loop_seconds * SR)
    return x[n: 2 * n]


CHORDS = {
    "C": ["C4", "E4", "G4", "C5"], "G": ["B3", "D4", "G4", "B4"], "Am": ["A3", "C4", "E4", "A4"],
    "F": ["A3", "C4", "F4", "A4"], "G7": ["B3", "D4", "F4", "G4"],
}
ROOT = {"C": ("C2", "G2"), "G": ("G2", "D3"), "Am": ("A2", "E3"), "F": ("F2", "C3"), "G7": ("G2", "D3")}


# ---------- 1. lagu latar ceria ----------
def main_theme():
    bpm = 100
    beat = 60 / bpm
    bar = 4 * beat
    prog = ["C", "G", "Am", "F", "C", "G", "F", "G"] * 2
    melody_a = [
        [(0, "E5", 1), (1, "G5", 1), (2, "E5", .5), (2.5, "D5", .5), (3, "C5", 1)],
        [(0, "D5", 1), (1, "G4", .5), (1.5, "B4", .5), (2, "D5", 1.5)],
        [(0, "C5", 1), (1, "E5", 1), (2, "A5", 1), (3, "G5", 1)],
        [(0, "F5", 1.5), (1.5, "E5", .5), (2, "C5", 2)],
        [(0, "E5", .5), (.5, "G5", .5), (1, "C6", 1), (2, "B5", .5), (2.5, "G5", .5), (3, "E5", 1)],
        [(0, "D5", 1), (1, "E5", .5), (1.5, "D5", .5), (2, "B4", 2)],
        [(0, "A4", 1), (1, "C5", 1), (2, "F5", 1), (3, "E5", 1)],
        [(0, "D5", 2), (2, "G4", 1), (3, "B4", 1)],
    ]
    melody_b = melody_a[:7] + [[(0, "D5", 1), (1, "F5", 1), (2, "G5", 1), (3, "B5", 1)]]
    strum = [(0, 1), (1, .55), (1.5, .5), (2.5, .6), (3, .5), (3.5, .55)]
    loop_len = len(prog) * bar

    def render(loops):
        tr = Track(loop_len * loops)
        for lp in range(loops):
            for b, ch in enumerate(prog):
                t0 = lp * loop_len + b * bar
                for pos, vel in strum:
                    for k, note in enumerate(CHORDS[ch]):
                        tr.add(t0 + pos * beat + k * .012, pluck(hz(note), beat * .9, .16 * vel))
                r, f = ROOT[ch]
                tr.add(t0, bass(hz(r) * 2, beat * 1.8, .32))
                tr.add(t0 + 2 * beat, bass(hz(f) * 2, beat * 1.6, .26))
                for e in range(8):
                    tr.add(t0 + e * beat / 2, shaker(.07, .03 if e % 2 else .016))
                mel = (melody_a if b < 8 else melody_b)[b % 8]
                for pos, note, d in mel:
                    tr.add(t0 + pos * beat, musicbox(hz(note), d * beat, .34))
                    if b >= 8:  # putaran kedua: harmoni lembut satu oktaf di bawah
                        tr.add(t0 + pos * beat, musicbox(hz(note) / 2, d * beat, .12))
        return lowpass(reverb(tr.buf, 1.6, .2), 9000)

    return master(seamless(render, loop_len), .8)


# ---------- 2. versi tenang untuk tarik napas ----------
def calm_theme():
    bpm = 64
    beat = 60 / bpm
    bar = 4 * beat
    prog = [
        ["C3", "G3", "B3", "E4"], ["A2", "E3", "G3", "C4"],
        ["F2", "C3", "E3", "A3"], ["G2", "D3", "A3", "B3"],
    ] * 2
    loop_len = len(prog) * bar

    def render(loops):
        tr = Track(loop_len * loops)
        for lp in range(loops):
            for b, notes in enumerate(prog):
                t0 = lp * loop_len + b * bar
                for k, note in enumerate(notes[1:]):
                    tr.add(t0, pad(hz(note), bar - .6, .09))
                tr.add(t0, pad(hz(notes[0]) * 2, bar - .6, .1))
                order = [notes[0], notes[2], notes[3], notes[2]]
                for i, note in enumerate(order):
                    tr.add(t0 + i * beat, epiano(hz(note) * 2, beat * 1.8, .22 if i else .3))
        return lowpass(reverb(tr.buf, 2.6, .32), 2200)

    return master(seamless(render, loop_len), .7)


# ---------- 3. Happy Birthday kotak musik (public domain) ----------
def birthday():
    bpm = 116
    beat = 60 / bpm
    mel = [("G4", .75), ("G4", .25), ("A4", 1), ("G4", 1), ("C5", 1), ("B4", 2),
           ("G4", .75), ("G4", .25), ("A4", 1), ("G4", 1), ("D5", 1), ("C5", 2),
           ("G4", .75), ("G4", .25), ("G5", 1), ("E5", 1), ("C5", 1), ("B4", 1), ("A4", 2),
           ("F5", .75), ("F5", .25), ("E5", 1), ("C5", 1), ("D5", 1), ("C5", 3)]
    chords = [(1, "C"), (4, "G7"), (7, "G7"), (10, "C"), (13, "C"), (16, "F"), (19, "C"), (20.5, "G7"), (22, "C")]
    total = sum(d for _, d in mel) * beat
    tr = Track(total + 3)
    t = 0
    for note, d in mel:
        tr.add(t * beat, musicbox(hz(note) * 2, d * beat + .3, .5))
        t += d
    for pos, ch in chords:
        for k, note in enumerate(CHORDS[ch]):
            tr.add(pos * beat + k * .02, pluck(hz(note), beat * 1.4, .1))
    x = reverb(tr.buf, 1.8, .25)[: int((total + 2.2) * SR)]
    fade = int(1.2 * SR)
    x[-fade:] *= np.linspace(1, 0, fade)
    return master(x, .8)


if __name__ == "__main__":
    export(main_theme(), "main.mp3")
    export(calm_theme(), "calm.mp3")
    export(birthday(), "birthday.mp3")
