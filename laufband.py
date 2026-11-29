# -*- coding: utf-8 -*-
"""Laufband der Startseite: eine feine Goldkette, an der je Begriff ein
gezeichneter Anhaenger haengt. Wird von build-index.py eingesetzt.

Alles ist Vektor und wird hier berechnet (keine Bilder, keine Bibliothek):
- Kette: Glieder entlang eines Durchhangs, abwechselnd von vorn (Oval) und
  von der Kante (Strich), als zwei Pfade je Kachel.
- MOTIVE: ein Anhaenger je Begriff, Oese immer oben mittig bei (40, 6).
"""
import math
import re

B, H, OBEN, DURCHHANG = 400, 112, 12, 62


def _kette():
    def punkt(t):
        return B * t, OBEN + DURCHHANG * 4 * t * (1 - t)

    stuetz = [punkt(i / 4000.0) for i in range(4001)]
    weg = [0.0]
    for a, b in zip(stuetz, stuetz[1:]):
        weg.append(weg[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    n = int(round(weg[-1] / 7.4 / 2)) * 2  # gerade Zahl: nahtlos kachelbar
    ovale, kanten, j = [], [], 0
    for i in range(n):
        ziel = (i + 0.5) * weg[-1] / n
        while weg[j + 1] < ziel:
            j += 1
        (x0, y0), (x1, y1) = stuetz[j], stuetz[j + 1]
        w = math.atan2(y1 - y0, x1 - x0)
        c, s = math.cos(w), math.sin(w)
        rx = 5.4 if i % 2 == 0 else 4.2
        ax, ay, bx, by = x0 - rx * c, y0 - rx * s, x0 + rx * c, y0 + rx * s
        if i % 2 == 0:
            g = math.degrees(w)
            ovale.append('M%.1f %.1fA%.1f 3.1 %.1f 1 1 %.1f %.1fA%.1f 3.1 %.1f 1 1 %.1f %.1fZ'
                         % (ax, ay, rx, g, bx, by, rx, g, ax, ay))
        else:
            kanten.append('M%.1f %.1fL%.1f %.1f' % (ax, ay, bx, by))
    return ''.join(ovale), ''.join(kanten)


_OESE = '<circle class="jk-m" cx="40" cy="6" r="4.6"/>'


def _brillant(cx, cy, r):
    """Rundschliff in Draufsicht: Tafel, Sternfacetten, Rundiste."""
    def p(rad, k, d=0.0):
        w = 2 * math.pi * (k + d) / 8
        return cx + rad * math.cos(w), cy + rad * math.sin(w)

    tafel = [p(r * 0.52, k, 0.5) for k in range(8)]
    rand = [p(r, k) for k in range(8)]
    d = 'M' + 'L'.join('%.1f %.1f' % q for q in tafel) + 'Z'
    for k in range(8):
        d += 'M%.1f %.1fL%.1f %.1fL%.1f %.1f' % (tafel[k - 1] + rand[k] + tafel[k])
    return ('<circle class="jk-s" cx="%s" cy="%s" r="%s"/><path class="jk-f" d="%s"/>'
            % (cx, cy, r, d))


def _tennis():
    out = ''
    for k in range(18):
        w = 2 * math.pi * k / 18
        out += ('<circle class="jk-s" cx="%.1f" cy="%.1f" r="3.5"/>'
                % (40 + 23 * math.cos(w), 39 + 23 * math.sin(w)))
    return out


MOTIVE = {
    'trauringe':
        '<path class="jk-d" d="M40 10.6V19"/>'
        '<circle class="jk-m" cx="29" cy="42" r="21"/><circle class="jk-d" cx="29" cy="42" r="16.6"/>'
        '<circle class="jk-m" cx="51" cy="46" r="21"/><circle class="jk-d" cx="51" cy="46" r="16.6"/>',
    'verlobung':
        '<circle class="jk-m" cx="40" cy="58" r="20"/><circle class="jk-d" cx="40" cy="58" r="16.6"/>'
        '<path class="jk-m" d="M30.5 26.5 35 39M49.5 26.5 45 39"/>' + _brillant(40, 24, 11.5),
    'ketten':
        '<path class="jk-d" d="M40 10.6V16"/>'
        '<path class="jk-s" d="M40 16C49 31 58 40 58 53a18 18 0 0 1-36 0C22 40 31 31 40 16Z"/>'
        '<path class="jk-f" d="M40 16 33 47h14ZM33 47 22 53M47 47l11 6M33 47l-4 20M47 47l4 20'
        'M33 47l7 24 7-24M30.5 31.5 33 47M49.5 31.5 47 47"/>',
    'ohrringe':
        '<path class="jk-d" d="M40 10.6 22 16M40 10.6 58 16"/>'
        '<circle class="jk-s" cx="22" cy="20" r="4.4"/><circle class="jk-s" cx="58" cy="20" r="4.4"/>'
        '<ellipse class="jk-m" cx="22" cy="50" rx="15" ry="25"/><ellipse class="jk-d" cx="22" cy="51" rx="11.5" ry="21"/>'
        '<ellipse class="jk-m" cx="58" cy="50" rx="15" ry="25"/><ellipse class="jk-d" cx="58" cy="51" rx="11.5" ry="21"/>',
    'armband':
        '<path class="jk-d" d="M40 10.6V12.5"/>' + _tennis(),
    'beratung':
        '<path class="jk-d" d="M40 10.6V15"/><circle class="jk-s" cx="40" cy="35" r="20"/>'
        '<circle class="jk-d" cx="40" cy="35" r="15.8"/><path class="jk-f" d="M30 31a11 11 0 0 1 8-6.6"/>'
        '<path class="jk-m" d="M37 55.4h6L45 79q-5 4-10 0Z"/>',
    'haus':
        '<path class="jk-m" d="M22 25Q32 25 40 13Q48 25 58 25V73H22Z"/>'
        '<path class="jk-d" d="M26 29Q34 28.5 40 19.5Q46 28.5 54 29V69H26Z"/>'
        '<text class="jk-t" x="40" y="62">3</text>',
    # Die Lilie stammt aus dem Wiesbadener Stadtwappen.
    'lilie':
        '<path class="jk-m" d="M40 11C33 22 30 30 33 40Q35 47 38 53H42Q45 47 47 40C50 30 47 22 40 11Z"/>'
        '<path class="jk-m" d="M37 52C33 35 20 28 15 40C12 49 21 55 25 47'
        'M43 52C47 35 60 28 65 40C68 49 59 55 55 47"/>'
        '<rect class="jk-m" x="30" y="52" width="20" height="5" rx="2"/>'
        '<path class="jk-m" d="M38 57C37 66 31 72 26 70M42 57C43 66 49 72 54 70M40 57V78"/>',
    'uhr':
        '<path class="jk-d" d="M40 10.6V18"/><circle class="jk-m" cx="40" cy="43" r="25"/>'
        '<circle class="jk-d" cx="40" cy="43" r="21"/>'
        '<path class="jk-d" d="M40 25v4M40 57v4M22 43h4M54 43h4"/><path class="jk-m" d="M40 30v13l-9 6"/>',
    'stern':
        '<path class="jk-s" d="M40 12 47.6 32.5 69.5 33.4 52.4 47 58.2 68 40 56 21.8 68 27.6 47 10.5 33.4 32.4 32.5Z"/>'
        '<path class="jk-f" d="M40 12V56M69.5 33.4 40 43M58.2 68 40 43M21.8 68 40 43M10.5 33.4 40 43'
        'M47.6 32.5 40 43M52.4 47 40 43M27.6 47 40 43M32.4 32.5 40 43"/>',
    'stimmen':
        '<path class="jk-d" d="M40 10.6V18"/><circle class="jk-m" cx="40" cy="43" r="25"/>'
        '<circle class="jk-d" cx="40" cy="43" r="21"/>'
        '<path class="jk-m" d="M36 34q-8 2-8 12h8v-7h-4M52 34q-8 2-8 12h8v-7h-4"/>',
}

BAND_OBEN = [('trauringe', 'Trauringe', 'trauringe.html'),
             ('verlobung', 'Verlobungsringe', 'verlobungsringe.html'),
             ('ketten', 'Ketten', '#collections'),
             ('ohrringe', 'Ohrringe', '#collections'),
             ('armband', 'Armbänder', '#collections'),
             ('beratung', 'Persönliche Beratung', '#anfrage')]
BAND_UNTEN = [('haus', 'Wellritzstraße 3', None),
              ('lilie', 'Wiesbaden', None),
              ('uhr', 'Mo – Sa geöffnet', None),
              ('stern', '4,6 von 5 Sternen', None),
              ('stimmen', '145 Google-Rezensionen', None)]
# Vier gleiche Saetze, verschoben wird um genau einen: so bleibt das Band
# auch bei 3440 px Breite ueberall gefuellt.
SAETZE = 4


def defs():
    ovale, kanten = _kette()
    symbole = ''.join('<symbol id="jk-%s" viewBox="0 0 80 86">%s%s</symbol>' % (k, _OESE, v)
                      for k, v in MOTIVE.items())
    return ('<svg class="jk-defs" width="0" height="0" aria-hidden="true" focusable="false">'
            '<defs><linearGradient id="jkGold" gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="70" y2="86">'
            '<stop offset="0" stop-color="#E3C78A"/><stop offset=".38" stop-color="#BE9345"/>'
            '<stop offset=".6" stop-color="#936C2B"/><stop offset="1" stop-color="#D2AC62"/></linearGradient>'
            '<linearGradient id="jkStein" x1="0" y1="0" x2="1" y2="1">'
            '<stop offset="0" stop-color="#FFFDF8"/><stop offset=".55" stop-color="#F1E6CE"/>'
            '<stop offset="1" stop-color="#FFF9EC"/></linearGradient></defs>'
            '<symbol id="jk-kette" viewBox="0 0 %d %d" preserveAspectRatio="none" overflow="visible">'
            '<path class="jk-k" d="%s"/><path class="jk-e" d="%s"/></symbol>%s</svg>'
            % (B, H, ovale, kanten, symbole))


def band(eintraege, name, sekunden):
    def satz(nr):
        out = []
        for motiv, text, ziel in eintraege:
            innen = ('<svg class="jk-kette" aria-hidden="true"><use href="#jk-kette"/></svg>'
                     '<svg class="jk-motiv" aria-hidden="true"><use href="#jk-%s"/></svg>'
                     '<span class="jk-wort">%s</span>' % (motiv, text))
            if ziel:
                tab = '' if nr == 0 else ' tabindex="-1"'
                out.append('<li><a class="jk-glied" href="%s"%s>%s</a></li>' % (ziel, tab, innen))
            else:
                out.append('<li><span class="jk-glied">%s</span></li>' % innen)
        return '<ul class="jk-satz"%s>%s</ul>' % ('' if nr == 0 else ' aria-hidden="true"', ''.join(out))

    links = any(z for _, _, z in eintraege)
    tag = 'nav' if links else 'div'
    return ('<%s class="jk-band" aria-label="%s"%s style="--jk-dauer:%ds"><div class="jk-lauf">%s</div></%s>'
            % (tag, name, '' if links else ' role="group"', sekunden,
               '\n      '.join(satz(i) for i in range(SAETZE)), tag))


CSS = """
    /* ═══════════════════════════════════════════
       LAUFBAND: Goldkette mit Anhaengern (laufband.py)
    ═══════════════════════════════════════════ */
    .jk-defs { position: absolute; }
    .jk-band {
      --jk-b: clamp(250px, 24vw, 400px);
      overflow: hidden;
      padding: clamp(20px, 2.4vw, 34px) 0 clamp(24px, 2.8vw, 40px);
      background: linear-gradient(180deg, rgba(255,254,251,0.35), rgba(250,245,234,0.9) 55%, rgba(255,254,251,0.35));
    }
    .jk-lauf { display: flex; width: max-content; animation: jk-lauf var(--jk-dauer, 60s) linear infinite; }
    .jk-satz { display: flex; flex: none; margin: 0; padding: 0; list-style: none; }
    .jk-glied {
      position: relative;
      display: block;
      width: var(--jk-b);
      padding-top: calc(var(--jk-b) * 0.43);
      color: var(--ink);
      text-align: center;
      text-decoration: none;
    }
    .jk-kette {
      position: absolute; left: 0; top: 0;
      width: 100%; height: calc(var(--jk-b) * 0.28);
      overflow: visible;
    }
    /* Die Oese greift ins tiefste Kettenglied: (12 + 62) / 400 der Breite. */
    .jk-motiv {
      position: absolute;
      left: 50%;
      top: calc(var(--jk-b) * 0.174);
      width: calc(var(--jk-b) * 0.235);
      height: calc(var(--jk-b) * 0.2526);
      margin-left: calc(var(--jk-b) * -0.1175);
      overflow: visible;
      transform-origin: 50% 6%;
      animation: jk-pendel 4.6s ease-in-out infinite alternate;
    }
    .jk-satz li:nth-child(2n) .jk-motiv { animation-duration: 5.4s; animation-delay: -2.1s; }
    .jk-satz li:nth-child(3n) .jk-motiv { animation-duration: 6.1s; animation-delay: -3.7s; }
    .jk-wort {
      display: block;
      padding: 0.5em 0.4em 0.2em;
      font-family: var(--font-serif);
      font-style: italic;
      font-weight: 400;
      font-size: clamp(1.25rem, 1.75vw, 1.75rem);
      line-height: 1.15;
      white-space: nowrap;
      transition: color 0.35s ease;
    }
    a.jk-glied:hover .jk-wort, a.jk-glied:focus-visible .jk-wort { color: var(--gold-dark); }
    a.jk-glied:focus-visible { outline: 1px solid var(--gold-dark); outline-offset: -4px; }
    .jk-k, .jk-e, .jk-m, .jk-d, .jk-f, .jk-s {
      fill: none; stroke: url(#jkGold); stroke-linejoin: round; stroke-linecap: round;
    }
    .jk-k { stroke: #B58B40; stroke-width: 1.5; }
    .jk-e { stroke: #8F6B2E; stroke-width: 2.3; }
    .jk-m { stroke-width: 2.3; }
    .jk-d { stroke-width: 1; }
    .jk-s { fill: url(#jkStein); stroke-width: 1.7; }
    .jk-f { stroke-width: 0.8; opacity: 0.85; }
    .jk-t { fill: #A07838; font: italic 500 40px 'Cormorant Garamond', Georgia, serif; text-anchor: middle; }
    @media (hover: hover) { .jk-band:hover .jk-lauf { animation-play-state: paused; } }
    .jk-band:focus-within .jk-lauf { animation-play-state: paused; }
    @keyframes jk-lauf { to { transform: translate3d(-25%, 0, 0); } }
    @keyframes jk-pendel { from { transform: rotate(-3.2deg); } to { transform: rotate(3.2deg); } }
    @media (prefers-reduced-motion: reduce) {
      .jk-band { overflow-x: auto; }
      .jk-lauf, .jk-motiv { animation: none !important; }
    }
"""


def einsetzen(src):
    """Ersetzt beide alten Laufbaender samt Stilblock in index.html."""
    band_re = re.compile(r'<div class="marquee" aria-hidden="true">.*?</div>\s*</div>', re.S)
    neu = [defs() + '\n  ' + band(BAND_OBEN, 'Sortiment', 64),
           band(BAND_UNTEN, 'Auf einen Blick', 58)]
    assert len(band_re.findall(src)) == 2, 'Laufbaender nicht gefunden'
    it = iter(neu)
    src = band_re.sub(lambda m: next(it), src)
    css_re = re.compile(r'\n    /\* ═+\s+MARQUEE-BAND.*?@keyframes marquee \{.*?\n    \}\n', re.S)
    assert len(css_re.findall(src)) == 1, 'Laufband-CSS nicht gefunden'
    src = css_re.sub(lambda m: '\n' + CSS, src)
    rest = re.compile(r'[ ]*\.marquee__track \{ animation: none; \}\r?\n')
    assert len(rest.findall(src)) == 1, 'Laufband-Rest nicht gefunden'
    return rest.sub('', src)
