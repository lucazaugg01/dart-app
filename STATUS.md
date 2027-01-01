# Projektstand (31.12.2026)

## Architektur
- React + TypeScript + Vite. `src/core/` Spiellogik, `src/phone/` Handy-Oberfläche; TV, Cast, Ton folgen.
- `entwurf/`: alter statischer Entwurf, dient als Design-Vorlage.

## Implementiert
- Etappe 0: Projektordner, Git, Dokumente.
- Etappe 1: Grundgerüst mit 2 Spielern als Liste, zentrale Farben (dunkel/hell). Noch keine Spielregeln.

## Geänderte Dateien (Etappe 1)
- `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/`, `.claude/launch.json`

## Bekannte Fehler und Risiken
- Ungeprüft: Casting aus installierter Web-App. TV vermutlich 16:9, noch nicht nachgemessen.

## Offen
- Etappen: 2 Cast-Testversion, 3 Spiellogik + Tests, 4 Handy, 5 TV, 6 Cast vollständig, 7 Ansagen,
  8 Avatare, Ereignisse, Animationen.
- Für Etappe 2: Cast-Entwicklerkonto (5 USD), Seriennummer des Chromecasts, GitHub-Konto (HTTPS-Adresse).

## Cast (Etappe 2)
- Application ID CBFF89FC (unveröffentlicht, nur registriertes Testgerät).
- `receiver.html` + `src/tv/` = TV, `src/cast/` = Protokoll und Sender, Testfeld seit Etappe 4 ersetzt.
- Lokal geprüft: Bau, beide Seiten. Am 30.12.2026 mit Handy und Chromecast getestet: funktioniert schnell und einwandfrei.

## Spiellogik (Etappe 3)
- `src/core/darts.ts` (mögliche Würfe), `src/core/game.ts` (301/501, Bust, Legs, Sets, Rückgängig, Average).
- Stand = Einstellungen + Liste der Aufnahmen; alles andere wird berechnet.
- Anwurf wechselt nach jedem Leg. Tests: `npm test` (9 bestanden). 
- Offen: Cricket.

## Handy (Etappe 4)
- `src/phone/`: Spielstart, Eingabe, Finish-Frage, Rückgängig/Korrigieren, Sieger, Speichern.
- Offen: Checkout-Vorschlag, Statistik über mehrere Spiele, Hell/Dunkel-Schalter (folgt jetzt dem System).

## TV (Etappe 5)
- `src/tv/`: Scoreboard (Stil «Gerät», Oswald, Bühne, Checkout); Handy sendet den ganzen Stand (`src/cast/protocol.ts`). Blau/Orange, Farben in `theme.css`.
- Am Computer in 16:9 und 4:3 geprüft (`window.showBoard` im Entwicklungsmodus). Ungeprüft: echter Chromecast,
  Flüssigkeit der Animation dort.

## TV-Feedback (30.12.2026, Chromecast an 16:9-TV getestet, läuft)
- Punkte-Einblendung entfernen; keine dunklen Kästen hinter den Ziffern; Design weniger schlicht; andere Animation.
- Vorschau: `entwurf/tv-stile.html` (3 Stile: Formen, Comic, Arena; 3 Animationen: Rollen, Countdown, Aufprall).

- Runde 2: Zahlen gerade, Animation = Countdown ohne Pulsieren. Neue Stile in derselben Datei:
  Diagonal, Verlauf, Blöcke, Poster.

- Runde 3: Nutzer gefällt «Poster» sehr. Vorschau zeigt nun 4 Aufbauten (Klassik, Bühne, Formen, Nacht)
  und 3 Farbpaare (Blau/Orange, Grün/Senf, Violett/Beere).

- Runde 4: «2 Bühne, Blau/Orange» umgesetzt (Branch `tv-buehne`); Punkte-Einblendung und Klappzahlen entfernt.

- Runde 5: Creme war zu hell → dunkler Grund. Gleiten nur noch mit `transform`/`opacity` (flüssiger).
  Am Chromecast noch ungeprüft (Branch `tv-fluessig`).

- Runde 6: Oberfläche wirkte «nach KI» (Schrift, runde Karten, Symmetrie). Gewählt: Gerät im Braun-Stil,
  schmale hohe Zahlen, Hauptanzeige links/Gegner rechts, Anthrazit + Orange. Entwurf: `entwurf/tv-geraet.html`
  (Barlow Condensed, Bebas Neue, Oswald; Lampe, Signal, Skala).

- Runde 7 (Wunsch: bei Unklarheiten vor einem neuen Entwurf zuerst fragen): Oswald, keine obere Leiste,
  Rest des Werfers orange, gleitender Seitentausch, sich dehnende Skala, Checkout. In `entwurf/tv-geraet.html`.

- Runde 8: Bühnen-Animation (Seiten bleiben, Werfer breit), 3 Statistiken ohne «Höchste», Bust/Leg/Sieg an der
  Checkout-Stelle, Spielart nur auf dem Handy. Design unverändert, in `entwurf/tv-geraet.html`.

- Freigegebener Geräte-Entwurf in `src/tv/` umgesetzt (Branch `tv-geraet`), Checkout in `src/core/darts.ts`.
  11 Tests. Am Chromecast getestet: sieht richtig aus.

## Später nochmals angehen
- TV-Design: Nutzer ist noch nicht ganz überzeugt. Entwürfe in `entwurf/`; bei Unklarheiten vorher fragen.

## Ansagen (Etappe 7)
- `src/audio/announcer.ts`, Dateien in `public/sounds/george/` (Kokoro, Apache 2.0), Erzeugung: `tools/make-voices.mjs`.
- Platzhalter: Nutzer will eine lebendigere Stimme im WM-Stil. MyDartTraining-Audio nur mit Erlaubnis
  (Anfrage-Entwurf geliefert); sonst eigene Aufnahmen oder KI-Dienst. Keine echten Ansager nachahmen.
- 13 Tests. Chromecast-Test: nur erste Ansage, spät, Anzeige ruckelig.

- Fix (Branch `ton-fix`): ein Web-Audio-Kanal statt neuer Audio-Player, Dateien vorab geladen. Am TV ungeprüft.

## Ton auf Eis (Entscheid des Nutzers)
- `SOUND_ON = false` in `src/audio/announcer.ts`. Test mit Fix: Ansagen besser, Anzeige stockte noch mehr.
- Am TV geprüft (30.12.2026): ohne Ton läuft die Anzeige gut. Vor erneutem Einschalten das Ruckeln mit Ton lösen.

## Avatare (Etappe 8, begonnen)
- Wunsch: Menschen, Comic mit Umriss, 10 Figuren, je 3 Gesichter (normal, Freude, Ärger).
- SVG-Entwurf `entwurf/avatare.html` abgelehnt (zu flach, langweilig). Bilder kommen aus Adobe Firefly.

## Audit (31.12.2026, Branch `audit-fixes`)
- Behoben: übliche Checkout-Vorschläge (`src/core/darts.ts`), Sieg-Knöpfe 1 Sekunde gesperrt gegen Doppeltipp
  (`src/phone/Game.tsx`), kein Checkout-Flackern beim Herunterzählen (`src/tv/Scoreboard.tsx`).
  Am Computer geprüft, am Chromecast noch nicht.
- Offen, mittel: «Miss» trägt sofort 0 ein (Doppeltipp); nach Sendefehler kein neuer Versuch (`src/cast/useCast.ts`).
- Offen, klein: App wird weiss, wenn Speichern scheitert; sehr breite Namen am TV bei 9 Sets/Legs;
  Beschriftung «Legs pro Set»; Teile dieser Datei und von `ANFORDERUNGEN.md` veraltet.
- Zu entscheiden: Anwurf pro Set wechseln wie bei Turnieren?

## Oche-Design (Branch `claude/oche-design-2f7cb4`)
- Vorlage: `entwurf/oche.html`, TV-Design «Neu». Raumcode und oche.app darin sind nur Platzhalter.
- Etappen: 1 Spiellogik, 2 TV, 3 Handy, 4 Test am Gerät. Zuerst X01 mit 2 Spielern.
- Etappe 1 fertig: Out, Eingabeart und Farbe pro Spieler (`src/core/players.ts`), Aufnahme Dart für Dart
  (`throwDart`, `endVisit` in `src/core/game.ts`), alte Spielstände werden übernommen (`src/core/restore.ts`).
  21 Tests, Build und Handy-Ablauf im Browser geprüft. Noch keine neue Oberfläche dafür.
- Entscheid Double Out: Knopf «Bust» und bei jedem Finish die Nachfrage mit «Kein Doppel, also Bust».
- Etappe 2 fertig: TV neu in `src/tv/` (`Scoreboard.tsx`, `Disc.tsx`, `useBoardView.ts` = Ablauf der Animation),
  Schrift in `src/fonts/`, Farben in `src/theme.css`. Spiel für 1 bis 4 Spieler, Game Shot, 180, Match-Ende, Warteschirm.
  25 Tests. Im Browser in 1920×1080, 3840×2160 und 1024×768 geprüft. Am 31.12.2026
  veröffentlicht und am Chromecast getestet: läuft flüssig (zu Lesbarkeit und Farben noch keine Rückmeldung).
- Für den Chromecast: 1rem = 1 % Bildbreite statt `cqw`, eine gemeinsame Dartscheibe als Bild, nur `transform`/`opacity`.
  Ruckelt es: zuerst die Übergänge bei `.stats` in `tv.css` weglassen, danach die Skalierung von `.big`.
- Ansage 180 nach Rückmeldung von 4 auf 1,5 Sekunden gekürzt, Game Shot bleibt bei 4 (`useBoardView.ts`).
- Aufräumen nach dem Gerätetest: Paket `@fontsource/oswald` wird nicht mehr gebraucht.

- Etappe 3 fertig: Handy neu in `src/phone/` (`Setup.tsx` Start und Spieler-Blatt, `Game.tsx` Eingabe, `ui.tsx` Bausteine).
  1 bis 4 Spieler, Farbstil, Gesamtscore oder einzelne Darts, Einstellungen werden gespeichert (`dart.config`).
  Doppeltipps auf Aufnahme, Nachfrage und Sieg-Knöpfe sind abgefangen. 27 Tests. Im Browser bei 360, 390 und 430 px
  Breite geprüft (auch 360×640), **auf dem Handy noch nicht**.
- Geändert gegenüber früher: immer dunkles Design; «Zurück» löscht die Aufnahme, ohne die alte Zahl wieder einzusetzen.
- Rückmeldung Gerätetest umgesetzt und veröffentlicht: 12 statt 8 Farben; Menü → «Einstellungen» ändert Name, Farbe,
  Out, Eingabe, Legs und Sets im laufenden Spiel (`changeConfig` in `src/core/game.ts`). Jede Aufnahme merkt sich ihr Out,
  darum bleibt der Stand gleich. Startpunkte und Anzahl Spieler nur mit neuem Spiel. 30 Tests, im Browser geprüft.
- Zweite Rückmeldung umgesetzt und veröffentlicht (Commit `3fba63a`): «Einfarbig» mit allen Farben; Ausbullen vor dem Spiel
  (`first` in `Match`, heute `chooseOrder`; danach wechselt der Anwurf wie bisher). 32 Tests, im Browser geprüft.
- Neue Farben waren am TV grau: Dort lief noch die alte Seite, sie bleibt offen, bis man die Verbindung trennt. Darum meldet
  der TV jetzt seine Version (Prüfsumme aus `vite.config.ts`), das Handy zeigt bei Unterschied «TV trennen» (`useCast.ts`).
  Nur mit nachgestelltem Chromecast geprüft, **am echten Gerät noch nicht**.
- Dritte Rückmeldung umgesetzt und veröffentlicht (Commit `8257ed3`): Beim Ausbullen tippt man ab drei Spielern die ganze Reihenfolge an
  (`chooseOrder` stellt die Spielerliste um). Vor dem Ausbullen läuft am TV ein Zeichentrick (Vorlage des Nutzers,
  `src/tv/BullOff.tsx`), gut 5 Sekunden, ohne Ton, bei jedem neuen Spiel ab zwei Spielern. 34 Tests, im Browser geprüft.
  Auf dem alten Chromecast läuft er flüssig (vom Nutzer bestätigt).
- Noch nicht in der App: 701 (im Entwurf gestaltet).

## Cricket (Branch `claude/naechste-etappe-0fd15d`)
- Mit dem Nutzer abgemacht: 15 bis 20 und Bull, Punkte für den Werfer, solange ein Gegner das Feld offen hat, Sieg mit allem
  geschlossen und mindestens gleich vielen Punkten, keine Rundengrenze, jeden Dart einzeln eingeben. Kein Single/Double Out.
- Etappen: 1 Spiellogik, 2 Handy, 3 TV (mit Ansage «Nine Marks»), 4 veröffentlichen und am Gerät testen.
- Etappe 1 fertig: Regeln in `src/core/cricket.ts`, eingebaut in `src/core/game.ts` (`mode: 'cricket'` in den Einstellungen,
  fehlt bei X01), Laden in `src/core/restore.ts`. Statistik zählt Treffer statt Punkte. 48 Tests, Build gut.
- Etappe 2 fertig: Auswahl «Spiel» zuoberst beim Start (301, 501, Cricket), Eingabe in `src/phone/Game.tsx` (`DartInput`),
  Zeichen `MarkIcon`. Wer alles geschlossen hat, aber zurückliegt, sieht die fehlenden Punkte. Im Browser bei
  390×844 und 360×640 durchgespielt (2 und 4 Spieler), auch 501. **Auf dem Handy noch nicht.**
- Offen zu Etappe 2: Auf dem Handy sieht man von den Gegnern nur die Punkte, nicht ihre Felder (zeigt später der TV).
- Etappe 3 fertig: Tafel in `src/tv/Scoreboard.tsx` (`CricketPlay`), Zeichen neu gemeinsam in `src/MarkIcon.tsx`, Ansage
  «Nine Marks» 1,5 s in `useBoardView.ts` (statt 180, auch wenn es 180 Punkte gibt), Match-Ende mit MPR und meisten Treffern.
  49 Tests, im Browser bei 1920×1080 mit 1 bis 4 Spielern geprüft. **Am Chromecast noch nicht.**
- Falls der Ton je wieder an ist: `clipFor` kennt Cricket noch nicht (würde Punkte ansagen).

## Nächster Schritt
- Cricket Etappe 4: committen, veröffentlichen (Online-Stand davor: `8257ed3`), mit Handy und Chromecast testen.
- Avatare (Testfigur aus Firefly) sind zurückgestellt.
