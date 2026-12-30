#!/usr/bin/env python3
"""Compõe e grava a trilha e os efeitos do jogo em public/data/audio.
Músicas originais do projeto, escritas aqui em notas. Precisa de: apt install fluidsynth fluid-soundfont-gm, e ffmpeg.
Uso: python3 tools/build-audio.py [pasta temporária]"""
import json, os, struct, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
SF = '/usr/share/sounds/sf2/FluidR3_GM.sf2'; OUT = 'public/data/audio'; TMP = sys.argv[1] if len(sys.argv) > 1 else '/tmp/wd-audio'
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def n(x):  # 'Bb3' -> número MIDI
    v = NOTE[x[0]]; i = 1
    while x[i] in '#b': v += 1 if x[i] == '#' else -1; i += 1
    return v + 12 * (int(x[i:]) + 1)
def var(v):
    b = [v & 127]; v >>= 7
    while v: b.insert(0, (v & 127) | 128); v >>= 7
    return bytes(b)
class Song:
    def __init__(s, bpm): s.bpm, s.ev, s.ch, s.end = bpm, [], {}, 0
    def inst(s, name, prog, vol=90, pan=64, rev=70, drum=False):
        c = 9 if drum else [i for i in range(16) if i != 9][len([k for k in s.ch.values() if k != 9])]; s.ch[name] = c
        s.ev += [(0, 0, bytes([0xC0 | c, prog])), (0, 0, bytes([0xB0 | c, 7, vol])), (0, 0, bytes([0xB0 | c, 10, pan])), (0, 0, bytes([0xB0 | c, 91, rev]))]
    def play(s, name, t, d, note, vel=70):
        c = s.ch[name]; k = note if isinstance(note, int) else n(note)
        s.ev += [(int(t * 480), 2, bytes([0x90 | c, k, max(1, min(127, int(vel)))])), (int((t + d) * 480), 1, bytes([0x80 | c, k, 0]))]; s.end = max(s.end, t + d)
    def swell(s, name, t, d, a, b):  # cresce ou diminui pela expressão
        c = s.ch[name]
        for i in range(17): s.ev.append((int((t + d * i / 16) * 480), 0, bytes([0xB0 | c, 11, int(a + (b - a) * i / 16)])))
    def line(s, name, t, txt, vel=70, leg=1.0):  # 'D4:2 E4:1 -:1'
        for w in txt.split():
            a, d = w.split(':'); d = float(d)
            if a != '-': s.play(name, t, d * leg, a, vel)
            t += d
        return t
    def write(s, path):
        b = b'\0\xff\x51\x03' + struct.pack('>I', int(6e7 / s.bpm))[1:]; last = 0
        for t, _, e in sorted(s.ev, key=lambda x: (x[0], x[1])): b += var(t - last) + e; last = t
        b += b'\0\xff\x2f\0'; open(path, 'wb').write(b'MThd' + struct.pack('>IHHH', 6, 0, 1, 480) + b'MTrk' + struct.pack('>I', len(b)) + b)
def pad(s, name, t, d, chord, vel): [s.play(name, t, d * 1.02, x, vel) for x in chord.split()]

def mapas():  # calma, abertura e tempos de paz: cordas, harpa, trompa e oboé em ré menor
    s = Song(66); s.inst('cordas', 48, 84, 52); s.inst('baixo', 43, 88, 76); s.inst('harpa', 46, 78, 88); s.inst('trompa', 60, 74, 40, 90); s.inst('oboe', 68, 66, 78, 90)
    H = [('D2', 'D3 A3 D4 F4'), ('Bb1', 'D3 Bb3 D4 F4'), ('F2', 'C3 A3 C4 F4'), ('C2', 'C3 G3 C4 E4'), ('G2', 'D3 Bb3 D4 G4'), ('D2', 'D3 A3 D4 F4'), ('A1', 'C#3 A3 E4 G4'), ('D2', 'D3 A3 D4 F4')]
    A = 'A4:3 G4:1 F4:2 E4:1 D4:1 C5:3 A4:1 G4:4 Bb4:3 A4:1 F4:2 D4:2 E4:2 G4:1 E4:1 D4:4'
    B = 'D5:3 C5:1 Bb4:2 A4:1 Bb4:1 C5:2 F4:2 E4:3 G4:1 Bb4:2 D5:2 A4:3 F4:1 E4:2 C#4:2 D4:4'
    t = 0
    for vez in range(3):
        for i, (b, c) in enumerate(H):
            v = 44 + 8 * vez if vez < 2 else 48; pad(s, 'cordas', t, 4, c, v); s.play('baixo', t, 4, b, 52 + 6 * vez)
            for k, x in enumerate((c.split() + c.split()[2:0:-1] + [c.split()[1], c.split()[2]])[:8]): s.play('harpa', t + k * .5, 1.5, n(x) + (12 if vez == 1 and k in (2, 3) else 0), 46 + (8 if k == 0 else 0))
            s.swell('cordas', t, 2, 84, 104); s.swell('cordas', t + 2, 2, 104, 84); t += 4
        s.line(['trompa', 'oboe', 'trompa'][vez], t - 32, A if vez != 1 else B, [58, 60, 62][vez], .97)
        if vez == 2: s.line('oboe', t - 32, 'F5:3 E5:1 D5:4 A4:3 C5:1 C5:4 D5:3 C5:1 A4:4 G4:2 C#5:2 D5:4', 44, .97)
    pad(s, 'cordas', t, 6, 'D3 A3 D4 F4', 42); s.play('baixo', t, 6, 'D2', 48); s.swell('cordas', t, 6, 96, 20); s.play('harpa', t, 4, 'D5', 40); return s
def comercio():  # paz, mais clara: valsa lenta de câmara em fá maior
    s = Song(92); s.inst('violinos', 48, 76, 48); s.inst('celo', 42, 82, 80); s.inst('piano', 0, 74, 64, 60); s.inst('flauta', 73, 64, 82, 90); s.inst('clarinete', 71, 68, 44, 80)
    H = [('F2', 'A3 C4 F4'), ('D2', 'A3 D4 F4'), ('G2', 'Bb3 D4 G4'), ('C2', 'Bb3 C4 E4'), ('F2', 'A3 C4 F4'), ('Bb1', 'Bb3 D4 F4'), ('C2', 'G3 C4 E4'), ('F2', 'A3 C4 F4'), ('D2', 'A3 D4 F4'), ('A1', 'A3 C4 E4'), ('Bb1', 'Bb3 D4 F4'), ('F2', 'A3 C4 F4'), ('G2', 'Bb3 D4 G4'), ('D2', 'A3 D4 F4'), ('C2', 'Bb3 C4 E4'), ('F2', 'A3 C4 F4')]
    M = 'C5:2 A4:1 D5:2 A4:1 Bb4:1 A4:1 G4:1 E4:3 F4:1 A4:1 C5:1 D5:2 Bb4:1 G4:2 E4:1 F4:3 F5:2 D5:1 E5:2 C5:1 D5:1 C5:1 Bb4:1 A4:3 Bb4:1 D5:1 G5:1 F5:2 D5:1 E5:1 D5:1 C5:1 F4:3'
    t = 0
    for vez in range(3):
        for b, c in H:
            s.play('celo', t, 2.9, n(b) + 12, 54); s.play('piano', t, 1, n(b) + 12, 48)
            for k in (1, 2): [s.play('piano', t + k, .8, x, 36) for x in c.split()]
            if vez: pad(s, 'violinos', t, 3, c, 34 + 6 * vez)
            t += 3
        s.line(['clarinete', 'flauta', 'flauta'][vez], t - 48, M, [58, 56, 60][vez], .96)
        if vez == 2: s.line('clarinete', t - 48, 'A4:3 F4:3 D4:3 C4:3 A4:3 F4:3 E4:3 C4:3 A4:3 G4:3 F4:3 F4:3 D4:3 A4:3 G4:3 A4:3', 44, .98)
    pad(s, 'violinos', t, 6, 'A3 C4 F4', 38); s.play('celo', t, 6, 'F2', 48); s.swell('violinos', t, 6, 100, 20); s.play('piano', t, 5, 'F5', 34); return s
def guerra():  # guerra: marcha em dó menor, cordas graves insistentes, tímpanos, caixa e metais
    s = Song(104); s.inst('graves', 48, 98, 70, 50); s.inst('celos', 42, 92, 84, 50); s.inst('tampa', 47, 100, 60, 70); s.inst('metais', 61, 78, 52, 80); s.inst('trompa', 60, 86, 40, 90); s.inst('altas', 48, 74, 44, 80); s.inst('caixa', 48, 84, 64, 70, True)
    H = [('C2', 'C4 Eb4 G4'), ('Ab1', 'C4 Eb4 Ab4'), ('F2', 'C4 F4 Ab4'), ('G1', 'B3 D4 G4'), ('C2', 'C4 Eb4 G4'), ('Eb2', 'Bb3 Eb4 G4'), ('F2', 'C4 F4 Ab4'), ('G1', 'B3 F4 G4')]
    M = 'C4:3 D4:1 Eb4:2 C4:2 Ab4:3 G4:1 F4:2 D4:2 Eb4:2 G4:2 Bb4:3 G4:1 Ab4:2 F4:2 G4:4'; t = 0
    for vez in range(4):
        for i, (b, c) in enumerate(H):
            r = n(b) + 12
            for k in range(8): s.play('graves', t + k * .5, .35, r + (0, 0, 7, 0, 0, 0, 3 if i in (0, 4) else 7, 0)[k], 66 + (22 if k in (0, 3, 6) else 0)); k % 2 == 0 and s.play('celos', t + k * .5, .4, r, 70)
            for k, v in ((0, 92), (1.5, 62), (3, 74)): s.play('tampa', t + k, .5, r if r > 40 else r + 12, v + 4 * vez)
            if vez:
                for k, v in ((0, 58), (.75, 34), (1, 50), (1.5, 36), (1.75, 36), (2, 58), (2.75, 34), (3, 50), (3.25, 34), (3.5, 42), (3.75, 46)): s.play('caixa', t + k, .1, 38, v + (6 if vez == 3 else 0))
            if vez in (1, 3): pad(s, 'altas', t, 4, c, 52 + 5 * vez)
            if vez == 3 and i % 2 == 0: [s.play('metais', t + a, .4, x, 74) for a in (0, 1.5) for x in c.split()]; s.play('caixa', t, 2, 49, 60)
            t += 4
        if vez: s.line('trompa', t - 32, M, 66 + 6 * vez, .94)
        if vez == 2: s.line('altas', t - 32, 'G5:4 Ab5:4 F5:4 D5:4 Eb5:4 G5:4 Ab5:4 G5:4', 56, 1)
    [s.play('metais', t, 2.5, x, 80) for x in ('C3', 'G3', 'C4', 'Eb4', 'G4')]; s.play('tampa', t, 2, 'C2', 108); s.play('graves', t, 3, 'C2', 90); s.play('caixa', t, 2, 49, 74); return s

def fx():  # efeitos: nome -> música curta
    E = {}
    def new(name, bpm=120): s = E[name] = Song(bpm); return s
    s = new('mes'); s.inst('a', 115, 80); s.play('a', 0, .2, 72, 46); s.inst('b', 116, 60); s.play('b', .02, .2, 60, 30)
    s = new('toque'); s.inst('a', 115, 60, rev=20); s.play('a', 0, .1, 84, 34)
    s = new('aviso'); s.inst('a', 14, 70, rev=100); s.play('a', 0, 2, 'D5', 56); s.play('a', .35, 2, 'A5', 48)
    s = new('moeda'); s.inst('a', 9, 80); s.inst('b', 112, 60); [s.play('a', i * .12, .4, x, 60 - 6 * i) for i, x in enumerate(('E6', 'B6', 'G#6'))]; s.play('b', 0, .3, 96, 40)
    s = new('obra'); s.inst('a', 115, 90); [s.play('a', i * .4, .2, 55, 80 - 10 * i) for i in range(3)]; s.inst('b', 14, 40); s.play('b', .8, 1, 'G4', 40)
    s = new('acordo', 100); s.inst('h', 46, 86, rev=90); s.inst('c', 48, 70, rev=90); [s.play('h', i * .16, 2, x, 62) for i, x in enumerate(('F4', 'A4', 'C5', 'F5'))]; pad(s, 'c', .2, 2, 'F3 C4 A4', 50); s.swell('c', .2, 2.4, 100, 10)
    s = new('guerra', 100); s.inst('t', 47, 118); s.inst('m', 61, 100); s.inst('g', 48, 96); [s.play('t', i * .125, .12, 'C2', 40 + 6 * i) for i in range(12)]; s.play('t', 1.5, 2, 'C2', 122); [s.play('m', 1.5, 1.8, x, 92) for x in ('C3', 'G3', 'C4', 'Eb4')]; pad(s, 'g', 1.5, 2.2, 'C2 C3 G3', 86)
    s = new('avanco', 100); s.inst('d', 0, 100, drum=True); [s.play('d', x, .1, 38, v) for x, v in ((0, 74), (.25, 42), (.38, 48), (.5, 70), (.75, 44), (1, 84))]; s.inst('t', 47, 100); s.play('t', 1, 1, 'G2', 90)
    s = new('conquista', 104); s.inst('m', 56, 92, rev=90); s.inst('h', 60, 96, rev=90); s.inst('t', 47, 110); s.line('m', 0, 'G4:.33 G4:.33 G4:.34 C5:1 G4:.5 C5:.5 E5:2.4', 88, .92); s.line('h', 0, 'E4:1 G4:1 E4:1 C5:2.4', 80, .95); s.play('h', 3, 2.4, 'G4', 76); s.play('t', 1, 1, 'C3', 92); s.play('t', 3, 2, 'C3', 104)
    s = new('perda', 80); s.inst('c', 48, 96, rev=100); s.inst('h', 60, 80, rev=90); s.line('c', 0, 'Eb3:1 D3:1 C3:2.5', 74); s.line('c', 0, 'C3:1 G2:1 G2:2.5', 70); s.line('h', 0, 'G3:1 F3:1 Eb3:2.5', 60)
    s = new('vitoria', 96); s.inst('m', 61, 104, rev=100); s.inst('t', 47, 116); s.inst('c', 48, 90, rev=100); s.inst('p', 14, 70); s.line('m', 0, 'C4:.5 E4:.5 G4:1 G4:.5 A4:.5 B4:1 C5:4', 98, .95); s.line('m', 0, 'E3:1 C4:1 D4:1 G4:1 E4:4', 86, .97); pad(s, 'c', 0, 2, 'C3 G3 E4', 70); pad(s, 'c', 2, 2, 'G2 G3 D4', 74); pad(s, 'c', 4, 4, 'C3 G3 C4 E4', 84); [s.play('t', 3 + i * .125, .12, 'G2', 60 + 6 * i) for i in range(8)]; s.play('t', 4, 3, 'C3', 116); s.play('p', 4, 4, 'C5', 70)
    return E
def run(*a): subprocess.run(a, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
def wav(name, s): s.write(f'{TMP}/{name}.mid'); run('fluidsynth', '-ni', '-g', '0.6', '-r', '44100', '-F', f'{TMP}/{name}.wav', SF, f'{TMP}/{name}.mid'); return f'{TMP}/{name}.wav'
def main():
    os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)
    def track(a):
        name, s = a; w = wav(name, s); sec = s.end * 60 / s.bpm + 2.5
        run('ffmpeg', '-y', '-i', w, '-af', f'loudnorm=I=-19:TP=-2:LRA=11,atrim=0:{sec:.2f},afade=t=out:st={sec - 2:.2f}:d=2', '-ar', '44100', '-codec:a', 'libmp3lame', '-b:a', '96k', f'{OUT}/{name}.mp3')
    E = fx(); LV = {'toque': -34, 'mes': -32, 'moeda': -27, 'obra': -27, 'aviso': -26, 'acordo': -25, 'avanco': -24}
    with ThreadPoolExecutor(4) as x:
        list(x.map(track, [('mapas', mapas()), ('comercio', comercio()), ('guerra', guerra())])); ws = list(x.map(lambda k: wav('fx-' + k, E[k]), E))
    ix, t, parts = {}, 0.1, []
    for k, w in zip(E, ws):
        d = round(E[k].end * 60 / E[k].bpm + (.4 if k in ('toque', 'mes', 'moeda', 'obra', 'avanco') else 1.4), 2); m = subprocess.run(['ffmpeg', '-i', w, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
        peak = float(m.split('max_volume: ')[1].split(' dB')[0]); goal = {-34: -20, -32: -18}.get(LV.get(k, -22), -9 if k in LV else -3)
        parts.append((w, d, goal - peak)); ix[k] = [round(t, 2), d]; t += d + .15
    a = ['ffmpeg', '-y']; [a.extend(['-i', w]) for w, _, _ in parts]
    f = 'anullsrc=r=44100:cl=stereo:d=0.1[z];' + ''.join(f'[{i}:a]volume={g:.1f}dB,apad,atrim=0:{d},afade=t=out:st={d - .25:.2f}:d=0.25,asetpts=N/SR/TB,apad=pad_dur=0.15[p{i}];' for i, (_, d, g) in enumerate(parts)) + '[z]' + ''.join(f'[p{i}]' for i in range(len(parts))) + f'concat=n={len(parts) + 1}:v=0:a=1[o]'
    run(*a, '-filter_complex', f, '-map', '[o]', '-ar', '44100', '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '80k', f'{OUT}/efeitos.mp3'); json.dump(ix, open('src/data/efeitos.json', 'w'))
main()
