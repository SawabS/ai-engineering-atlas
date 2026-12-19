"""
Builds src/styles/themes.css from scripts/themes/palettes.py and checks WCAG AA for every theme and mode.

  python3 scripts/themes/build.py            write the CSS and print the contrast report
  python3 scripts/themes/build.py --check    fail (exit 1) if the CSS on disk is stale or any pair fails

Text roles need 4.5:1 against every background they sit on (base, surface, elevated, inset; chapter tones
also on their own 16% tint; primary text also on hover);
the focus ring needs 3:1. A candidate that fails is skipped for the next one in palettes.py; when none
passes, the first is darkened or lightened in small steps and the CSS notes the original value.
"""
import colorsys, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from palettes import P

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'styles', 'themes.css')
THEMES = ['tokyo-night', 'winter-is-coming', 'github']
NAMES = {'tokyo-night': 'Tokyo Night', 'winter-is-coming': 'Winter is Coming', 'github': 'GitHub'}
SRC = {
    ('tokyo-night', 'dark'): 'tokyo-night-color-theme.json', ('tokyo-night', 'light'): 'tokyo-night-light-color-theme.json',
    ('winter-is-coming', 'dark'): 'WinterIsComing-dark-blue-color-theme.json', ('winter-is-coming', 'light'): 'WinterIsComing-light-color-theme.json',
    ('github', 'dark'): '@primer/primitives dark.css', ('github', 'light'): '@primer/primitives light.css',
}

def rgb(h):
    h = h.lstrip('#')[:6]
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
def hexs(c):
    return '#' + ''.join(f'{round(max(0, min(1, x)) * 255):02x}' for x in c)
def lum(h):
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = (f(x) for x in rgb(h))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
def cr(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)
def mix(a, b, t):
    """t of a over b"""
    return hexs(tuple(x * t + y * (1 - t) for x, y in zip(rgb(a), rgb(b))))

def nudge(h, bgs, need, dark):
    hh, l, s = colorsys.rgb_to_hls(*rgb(h))
    for _ in range(200):
        c = hexs(colorsys.hls_to_rgb(hh, l, s))
        if min(cr(c, b) for b in bgs) >= need:
            return c
        l = min(1, l + 0.005) if dark else max(0, l - 0.005)
    raise SystemExit(f'cannot reach {need}:1 for {h}')

def pick(cands, bgs, need, dark, log, role):
    for h, _ in cands:
        if min(cr(h, b) for b in bgs) >= need:
            return h, None
    h0 = cands[0][0]
    h = nudge(h0, bgs, need, dark)
    log.append(f'{role}: {h0} nudged to {h} for {need}:1')
    return h, h0

def build(theme, mode, report):
    p = P[theme, mode]
    dark = mode == 'dark'
    T, notes, log = {}, {}, []
    for k in ['bg-base', 'bg-surface', 'bg-elevated', 'bg-inset', 'bg-hover', 'code-bg', 'border-subtle', 'border-strong', 'accent-emphasis', 'text-on-accent']:
        T[k] = p[k][0][0]
    bgs = [T['bg-base'], T['bg-surface'], T['bg-elevated'], T['bg-inset']]
    for k in ['text-primary', 'text-secondary', 'text-muted', 'accent-primary', 'accent-secondary', 'link',
              'status-success', 'status-warning', 'status-danger', 'status-info']:
        T[k], notes[k] = pick(p[k], bgs, 4.5, dark, log, k)
    T['code-text'], notes['code-text'] = pick(p['code-text'], [T['code-bg'], T['bg-surface']], 4.5, dark, log, 'code-text')
    T['focus-ring'], notes['focus-ring'] = pick(p['focus-ring'], bgs, 3.0, dark, log, 'focus-ring')
    # filled accent: white text needs 4.5:1 on it
    if cr(T['text-on-accent'], T['accent-emphasis']) < 4.5:
        e0 = T['accent-emphasis']
        T['accent-emphasis'] = nudge(e0, [T['text-on-accent']], 4.5, False)
        notes['accent-emphasis'] = e0
        log.append(f'accent-emphasis: {e0} nudged to {T["accent-emphasis"]} for white text')
    # chapters: the fill as given; the text tone must read on every background and on the chapter's own tint
    fills = [h for h, _ in p['chapters']]
    texts = p.get('chapter-text') or [[c] for c in p['chapters']]
    for i, f in enumerate(fills):
        T[f'k{i + 1}'] = f
        tb = bgs + [mix(f, T['bg-surface'], 0.16), mix(f, T['bg-base'], 0.16)]
        T[f't{i + 1}'], notes[f't{i + 1}'] = pick(texts[i], tb, 4.5, dark, log, f't{i + 1}')
    # the report: every text role against every background, smallest ratio first
    rows = []
    for k in ['text-primary', 'text-secondary', 'text-muted', 'accent-primary', 'accent-secondary', 'link', 'status-success',
              'status-warning', 'status-danger', 'status-info'] + [f't{i}' for i in range(1, 10)]:
        rows.append((min(cr(T[k], b) for b in bgs), k))
    rows.append((cr(T['text-primary'], T['bg-hover']), 'text-primary on bg-hover'))
    rows.append((cr(T['code-text'], T['code-bg']), 'code-text on code-bg'))
    rows.append((cr(T['text-on-accent'], T['accent-emphasis']), 'text-on-accent on accent-emphasis'))
    rows.append((min(cr(T['focus-ring'], b) for b in bgs), 'focus-ring (3:1)'))
    report.append((theme, mode, sorted(rows)[:4], log))
    for r, k in rows:
        need = 3.0 if 'focus' in k else 4.5
        if r < need:
            raise SystemExit(f'{theme}/{mode} {k} {r:.2f} < {need}')
    return T, notes

ORDER = ['bg-base', 'bg-surface', 'bg-elevated', 'bg-inset', 'bg-hover', 'code-bg', 'border-subtle', 'border-strong',
         'text-primary', 'text-secondary', 'text-muted', 'text-on-accent', 'accent-primary', 'accent-emphasis', 'accent-secondary',
         'link', 'focus-ring', 'code-text', 'status-success', 'status-warning', 'status-danger', 'status-info']

def css():
    report, out = [], []
    out.append('/* GENERATED by scripts/themes/build.py from scripts/themes/palettes.py. Do not edit by hand. */')
    out.append('/* Semantic colour tokens for 3 themes x 2 modes, on <html data-theme="..." data-mode="...">.')
    out.append('   Every value is an exact hex from the official theme files; a "was" comment marks the few nudged for WCAG AA. */')
    for th in THEMES:
        for mode in ['dark', 'light']:
            T, notes = build(th, mode, report)
            sel = f':root[data-theme="{th}"][data-mode="{mode}"]'
            if th == 'tokyo-night' and mode == 'dark':
                sel = ':root,' + sel  # the default before the head script runs
            out.append(f'/* {NAMES[th]} {mode.title()}: {SRC[th, mode]} */')
            out.append(sel + '{')
            out.append(f'  color-scheme:{mode};')
            line = []
            for k in ORDER + [f'k{i}' for i in range(1, 10)] + [f't{i}' for i in range(1, 10)]:
                v = T[k]
                line.append(f'--{k}:{v};' + (f'/* was {notes[k]} */' if notes.get(k) else ''))
            for i in range(0, len(line), 4):
                out.append('  ' + ''.join(line[i:i + 4]))
            out.append('}')
    return '\n'.join(out) + '\n', report

if __name__ == '__main__':
    text, report = css()
    for th, mode, worst, log in report:
        print(f'{th:17} {mode:5}  lowest: ' + ', '.join(f'{k} {r:.2f}' for r, k in worst))
        for l in log:
            print('    ' + l)
    if '--check' in sys.argv:
        if open(OUT).read() != text:
            raise SystemExit('src/styles/themes.css is stale: run python3 scripts/themes/build.py')
        print('themes.css is current')
    else:
        open(OUT, 'w').write(text)
        print('wrote', os.path.relpath(OUT))
