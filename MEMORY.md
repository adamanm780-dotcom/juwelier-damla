# Juwelier Damla – bestätigte Designvorlieben

Stand: 6. September 2026. Diese direkte Rückmeldung des Nutzers hat Vorrang vor früheren Designannahmen.

- Die komplette Hauptseite vor dem Redesign `e71bfd4` gefiel dem Nutzer besser. Referenz: `b75f7fd`. Den ursprünglichen Video-Einstieg mit großem Logo, die separate Einleitung, das scrollgesteuerte Schmuckkästchen, die Bogenformen, Goldakzente und die bisherigen Abschnittslayouts erhalten. Nicht erneut durch einen geteilten Text/Bild-Hero mit flachen Karten ersetzen.
- Große, bildbetonte Scroll-Präsentationen sind ausdrücklich erwünscht. Die horizontale Verlobungsring-Sektion erhalten, statt alle drei Modelle in ein statisches Raster zu stellen.
- Die Faltbilder auf der Trauringseite sollen deutlich größer sein und die Bildschirmbreite nutzen. Besonders bei 3440 × 1440 prüfen. Ringe vollständig zeigen, Faltbewegung erhalten und auf dem Handy gut lesbar darstellen.
- Präzisierung: Die Trauringbilder müssen in jedem Bildschirmformat falten, ausdrücklich auch auf Handys und im Querformat. Hohe Karten erst vollständig durchscrollen lassen, bevor sie anhaften. Keine statische mobile Ersatzansicht.
- „Drei Schliffe“: Alle drei Ringe vollständig einpassen, ohne Abschneiden bei verschiedenen Seitenverhältnissen. Die dekorativen römischen Zahlen I/II/III hinter den Ringen entfernen. Text muss in Karten und Bedienelementen vollständig Platz finden, auch bei vergrößerter Schrift.
- In beiden Konfiguratoren soll die automatische Drehung während des Zoomens weiterlaufen. Mausrad, Touch-Zoom und Plus/Minus dürfen die gewählte Drehung nicht abschalten.
- Bei echten 3D-Ringen zählt die Materialqualität: warmes, überzeugendes Gold, weiche Studioreflexe und erkennbare Metalltiefe. Dunkles Braun mit harten weißen Flecken vermeiden. Die vorhandenen Blender-Geometrien weiterverwenden.
- Das Innenraumfoto mit den Stühlen darf nirgendwo auf der Website erscheinen. Ausgeschlossene Dateien: `assets/laden-innen-1.jpg`, `assets/editorial/interior.webp`, `assets/editorial/interior-640.webp`. Auch keine neuen Zuschnitte oder KI-Varianten dieses Motivs verwenden. Eine Sicherung liegt außerhalb des Projekts unter `.cache/damla-excluded-photos`.
- Gewünscht ist ein eigens gestaltetes Kontaktformular, passend zum Schmuckauftritt. Aktuell ist ausdrücklich noch keine Empfänger-E-Mail vorhanden; sie folgt später. Bis dahin bereitet das Formular den Text zum Kopieren vor und meldet keinen Versand. Später echte Zustellung anschließen und verifizieren.

## Projekt und Pflege

Aktives Projekt: `C:\Users\Adria\damla-pages`. Öffentlich: https://adamanm780-dotcom.github.io/juwelier-damla/ . Das andere Vercel-Projekt nicht bearbeiten.

Build-Reihenfolge: `python build-index.py`, `python build-subpages.py`, `python build-shop.py`, `python check.py`. Generierte HTML-Seiten nicht direkt bearbeiten. Die Hauptseite verwendet die ursprünglichen Inline-Stile plus `contact.css`; `site-design.css` gestaltet die Unterseiten. Das Kontaktformular liegt in `contact.body.html` und `assets/contact-form.js`.

`assets/katalog/` ist bestehende, unabhängige Arbeit; nicht beiläufig hinzufügen, verändern oder veröffentlichen. Für die private Sites-Vorschau existiert `.openai/hosting.json`; keine neue Site anlegen.

Die ältere projektübergreifende Memory liegt in `C:\Users\Adria\.claude\projects\C--Users-Adria\memory\project_juwelier_damla.md`. Dort ist als Instagram-Profil `https://www.instagram.com/juwelierdamla_wi/` hinterlegt; vor neuer Bildrecherche diese Quelle berücksichtigen.

## Ergänzung vom 22. September 2026

- Korrektur: Nur das echte Original-Logo verwenden. Das generierte `assets/logo-gold-clean.png` wurde abgelehnt, weil es das JD verändert. In Hero und Kontaktbereich die unveränderte Kontur von `assets/logo-mark.webp` per CSS-Alpha-Maske gold färben. Buchstaben, Schriftzug, Kreisbögen und Proportionen exakt erhalten; nicht generativ neu zeichnen. Keine hellen Freistellungsränder.
- In den drei Kollektionenkarten stehen die Trauringe groß in der Mitte, Schmuck links und Verlobungsringe rechts.

## Ergänzung vom 29. September 2026 – fotorealistische 3D-Ringe

Auftrag: 3D-Ringe in den Konfiguratoren „ultra realistisch“. Beide Konfiguratoren nutzen jetzt dasselbe System:
- `assets/ring-studio.js`: prozedurales Fotostudio auf der GPU (Softboxen + weiche Abschatter, `METAL_STUDIO`), eigenes kontrastreiches `DIAMOND_STUDIO` (an die Kamera gekoppelt wie ein Drehteller, Objektiv-Abschatter vorne) und die Kamera-Tonkurve `applyCameraResponse`. Die Blender-HDRs `models/wedding-studio*.hdr` werden nicht mehr geladen.
- `assets/ring-optics.js`: gemessene Legierungsfarben (F0) je Metall und Feingehalt, F82-Kantenfresnel (Weißmetalle dunkler am Rand), analytische Zweitreflexion in der Ringbohrung (nur innerhalb des Bohrungszylinders).
- `assets/contact-shadow.js`: zweistufige Kontaktschatten (scharfe Auflagelinie + weicher Schatten), beim Schwenken nur jedes 4. Bild neu.
- Diamant-Shader (`jewelry-studio.js`): ein Strahlengang, Dispersion nur beim Austritt, 2-fach-Supersampling; kein RGB-Rauschen.
- Einpassung (`wedding-viewer.js` `fit`/`fitDistanceFor`): exakt über alle Ringpunkte inkl. Schwenkbewegung, pro Ansicht; nichts wird abgeschnitten (geprüft: 6 Viewports × 4 Ansichten × Ruhe/Schwenk-Extreme).
- Materialzonen werden pro Viereck bestimmt (sonst Sägezahn an Kanten), Texturwiederholungen ganzzahlig (sonst Naht).
- Farbreferenz seit 29.09. auf Nutzerwunsch: der Schwarz-Konfigurator (konfigurator.schwarz-trauringe.de) – „dort wirkt das Gold kräftiger“. Gelbgold 585 Standardansicht ≈ Farbton 41–42°, Sättigung ≈ 0,47, dunkle Pixel (L<0,30) ≈ 2 %, keine ausgebrannten Stellen. Stellgrößen: F0-Tabelle, `OPTICS.chromaLift` (nur farbige Legierungen), `CAMERA` in `ring-studio.js`. Nicht zurück zum blassen Honig-/Cremeton und nicht Richtung Braun.
- Gravur (`assets/engraving.js`): Schrift/Motiv wird zu echtem Relief (Normal-, Rauheits-, Verschattungskarte) im Metall des Rings; Laser = matter, dunklerer Rillengrund, Diamant = glänzende V-Schnitte. Skriptschriften fallen auf System-Skriptschriften zurück (`SCRIPT_FALLBACK` in `wedding-catalog.js`).
- Verlobungsring steht auf der Studiofläche (Kontaktschatten), rendert nur bei Bedarf. Beide Viewer bauen Studio und Ringe nach einem WebGL-Kontextverlust neu auf; der Drehen-Knopf zeigt den echten Zustand (reduzierte Bewegung startet pausiert).
- Verlobungsring-Konfigurator (seit 30.09.2026, vollständiges Optionsset nach Marktvergleich): Module `engagement-state.js` (Katalog, Regeln, Migration alter `style`-Links, Entwurfsnummer Crockford-Base32 unter `#c=`), `engagement-stones.js` (Formen, Optik, Bibliotheken), `engagement-basket.js` (Krappenkörbchen im Browser: 4/6/Doppel, rund/Kralle, niedrig, V-Krappen), `engagement-head.js` (Anordnung, Fassart, Halos, verdeckter Halo, Überraschungsstein, Trilogie/Toi et Moi), `engagement-shank.js` (prozedurale Schiene: 6 Formen, 3 Profile, Pavé/French/Kanal, Perlrand, Oberflächen aus wedding-finishes). Steine aus `tools/build-engagement-shapes.py` (Blender 5.1) -> `models/engagement-shapes.glb` mit `girdle`-Extras; Körbchen kommen NICHT mehr aus GLBs. Private Anfrage-Angaben (Budget, Termin, Sonderwunsch) nie in Links. Keine eigene Mailadresse: E-Mail-Button öffnet nur mailto ohne Empfänger. QA: `.cache/damla-ring-qa/er3.py` (Render-Fälle) und `erui2.py` (Bedientests).
- Achtung Build: `trauringe.html`, `verlobungsringe.html`, `reparaturen.html` haben Template-Drift aus der Logo-Session (index.html-Styles). Ein kompletter `build-subpages.py`-Lauf ändert diese Seiten mit; vorher prüfen.

## Ergänzung vom 29. November 2026 – Fotomodus (Pathtracer)

- `assets/ring-photo.js` + `assets/ring-bvh.js` (Worker): Steht die Ansicht still, rendert ein progressiver Pathtracer (WebGL2, eigener Code, keine Bibliothek) das Bild und blendet es über die Live-Ansicht. Beide Konfiguratoren nutzen ihn; während Drehung/Bedienung läuft weiter die bisherige Live-Ansicht. Der Trauring-Konfigurator startet deshalb ruhend (Drehen per Knopf), wenn der Fotomodus verfügbar ist.
- GPU-Schutz ist Pflicht: jede Teilberechnung wartet auf `fenceSync`; ohne das läuft die Warteschlange voll und der WebGL-Kontext geht verloren. Nach einem Kontextverlust bleibt der Fotomodus für den Besuch aus (`sessionStorage damla-photo-off`).
- Falle: `intersect()` darf im Shader nur EINE Aufrufstelle haben. Mit einer zweiten Schleife im Stein übersetzte ANGLE/D3D falsch (Diamanten innen schwarz); der Weg im Stein ist deshalb ein Zustand der Hauptschleife.
- `assets/brilliant.js`: Brillant und Oval aus echten Schliffproportionen (Tafel 57 %, Krone 34,5°, Pavillon 40,75°). `DIAMOND_STUDIO` = heller Dom mit dunklem Objektiv; die alte dunkle Kammer machte die Steine schwarz-weiß.
- Rotgold-F0 kupfriger (nicht lachsrosa), Halo mit Metallplatte statt schwebender Steine, schlankere Zarge.
- Versions-Kaskade: alle Konfigurator-Module tragen `?v=20261129-photo1`; bei Änderungen gemeinsam hochsetzen (`ring-photo.js` verweist auch auf `ring-bvh.js`).

## Ergänzung vom 29. November 2026 (2) – Look der Schwarz-Referenz

Nutzerauftrag: Ringe „genauso realistisch wie konfigurator.schwarz-trauringe.de“. Nur Look nachgebildet, keine Assets oder Marken übernommen.
- `tentLight` in `ring-studio.js` (`METAL_STUDIO.tent`): große Verlaufsflächen mit feinen dunklen Nähten; ersetzt die Streifenlichter. Die ältere Regel „keine harte Horizontlinie“ gilt damit nicht mehr.
- `ALLOY_GRADE` in `ring-optics.js`: Legierungston je Helligkeit, an Referenzpixeln gemessen (Lichter creme, Mitten Legierung, Tiefen warm-braun). Prüfen mit `.cache/damla-ring-qa/tone.py`.
- Trauring-Pose: Ringe eng beieinander, rechter Ring fast frontal, Stein mittig (`poseFor`, `SPIN`); beide schwenken gleichsinnig, damit sie sich nie durchdringen. Bündige Steinfassung (`flushRim`), Feingehaltsstempel innen (`fineness`), kühler Schatten nach vorn, weißer Bühnenhintergrund.

## Shop-Vitrine (25.10.2026)
- `shop.html#vitrine`: 19 echte Ringe aus dem Laden, Daten in `vitrine.json` (aus Etiketten-Fotos, Paket `Ringe_ImageGen_57_Bilder.zip`), Bilder `assets/vitrine/ring-NN-{a,b,c}[-s].webp` (a=frontal, b=links, c=rechts), Logik `assets/vitrine.js`.
- Unsichere Werte (Ring 1 + 18 Mittelstein) bleiben weg; Handschriftlicher Preis geht IMMER vor Etikettpreis (User 25.10.). Nr. 10 = 2850, Nr. 19 = 2900 (Foto Z1-089, im ZIP falsch Ring 17 zugeordnet). Nr. 4/6/7 = Aufdruck 3408/3645/3786 € (vom User bestätigt). Ohne Preis: 11, 12.
- Steinart bewusst neutral („Mittelstein"): Etiketten tragen LG-/LAB-/CVD-Hinweise → vermutlich Labordiamanten, vom Haus nicht bestätigt. Vor „Diamant"-Wording Kennzeichnung klären.

## Verlobungsring-Slider und Laufband (29.11.2026)
- Nutzer: NUR die drei Bilder im Slider „Ein Blick in unsere Auswahl“ (`verlobungsringe.html`) sollten neu sein, und zwar schön generiert. Rohe Handyfotos aus dem Laden gefielen ihm nicht und sind wieder raus; alle anderen Seiten behalten die Bildserie V2.
- Neue Motive `assets/verlobung-serie/` (GPT Image 2.6, Vorlagen: echte Vitrine-Ringe v06, v10, v17): champagnerfarbene Seide, warmes Abendlicht, Filmkorn. Texte behaupten nicht, dass es Ladenfotos sind.
- Laufband = Goldkette mit gezeichneten Anhängern, erzeugt von `laufband.py` (in `build-index.py` eingebunden). Vier Sätze, damit 3440 px gefüllt sind.

## Mehr Auswahl im Trauring-Konfigurator (29.11.2026)
- Auftrag: alle Auswahlmöglichkeiten, die der Schwarz-Konfigurator zusätzlich hat. Neu: bis zu 4 Ringe je Entwurf (umbenennen, verschieben, entfernen), Ringarten `profile`/`engagement`/`memoire` (`assets/wedding-types.js`), 14 Verlobungsring- und 4 Memoire-Vorlagen, Versatz entlang der Welle, Zeichenfläche für freie Steine, Art der Steine (natürlich/farbig/Lab Grown), Maße und Fugenposition je Ring beim Ringpaar, Aufteilung nach ein-/zwei-/dreifarbig.
- Memoire: Breite 2/2,5/3 mm mit fester Höhe 1,6/1,8/2,0; Steinabstände `MEMOIRE.space` ergeben die Steinzahlen der Vorlage (47/35/22 …). Ringpaar = die ersten beiden Trauringe; andere Ringe werden immer einzeln bearbeitet.
- Vorlagenbilder `assets/ring-vorlagen/*.webp` sind mit dem eigenen Fotomodus gerendert (`.cache/damla-ring-qa/opt_thumbs.py`), keine fremden Bilder.
- Preise kommen aus `wedding-prices.js` (andere Arbeit); die neuen Ringe treffen die Vergleichspreise auf 0,2 %.
- Der BVH-Worker wird neu gestartet, wenn ein veralteter Aufbau noch läuft; schlanke Zusatzringe werden gröber geschnitten (`fineness`).

## Goldpreis-Automatik (30.11.2026)
- `tools/goldpreis.py` (in beiden Repos gleich) + `assets/metall-kurse.json` (einzige Quelle) -> erzeugt `assets/metal-rates.js`. `basis` = Kurse, zu denen die Preislisten gemessen wurden; nie einzeln ändern, nur zusammen mit neuen Preislisten.
- Website-Workflow „Goldpreis pruefen“ (Mo–Fr): zwei Quellen (gold-api.com, Swissquote) müssen übereinstimmen; Anpassung erst ab 5 % Gold bzw. 10 % Platin/Palladium/Silber gegenüber dem letzten Stand; Sprünge über 20 % werden gestoppt (von Hand mit „bestaetigt“ starten). Der Shop-Workflow übernimmt den Stand der Website.
- Konfigurator: `metalShift()` in `wedding-prices.js`. Nur der Metallanteil bewegt sich (585 Gold +10 % = rund +6,7 % Ringpreis), danach Hausrabatt und ganze Euro.
- Einzelstücke im Shop: Schildpreis in `storefront-data.json` bleibt unverändert, beim Bauen kommt nur die Goldwertänderung (Gewicht × Feingehalt × Kursänderung × 1,19) dazu.
- `shop.html`/`shop-produkt.html` der Website sind ein Entwurf und werden von der Automatik NICHT neu gebaut.

## Feinschliff nach Nutzervergleich (30.11.2026)
- Anlass: Screenshot des Schwarz-Konfigurators (Platin/Rotgold mit Perlfuge, Gelbgold schrägmatt), „da sieht es immer nochmal einen Ticken besser aus“.
- Mattierung = feine Haarlinien über weich sichtbarem Studiolicht (`streaks`, 3-mm-Kachel, zweite Lage im Foto), Helligkeit über `envMapIntensity` (.8/.84). three wendet das bei `scene.environment` NICHT selbst an: Live-Ansicht über `uMatte`, Foto über `D.w`. Zielwerte Gelbgold 585 schrägmatt: Mitte ≈ 220/195/135.
- Perlfuge = echte Perlen (`beads`) in flacher Rinne. Innen/außen-Teilung sitzt an der Innenkante. Stempel nennt alle Legierungen. Wellen-/Diagonalgrenzen werden ins Netz geschnitten (`splitTriangles`). Rotgold pastelliger (ersetzt „kupfriger“ vom 29.11.).
- Foto: ab der fünften Metallreflexion weiches Studiolicht statt Schwarz (sonst gezahnte schwarze Bohrung bei flachen Profilen).
