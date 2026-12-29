# Projektstand (29.12.2026)

## Architektur
- React + TypeScript + Vite. `src/core/` Spiellogik, `src/phone/` Handy-Oberfläche; TV, Cast, Ton folgen.
- `entwurf/`: alter statischer Entwurf, dient als Design-Vorlage.

## Implementiert
- Etappe 0: Projektordner, Git, Dokumente.
- Etappe 1: Grundgerüst mit 2 Spielern als Liste, zentrale Farben (dunkel/hell). Noch keine Spielregeln.

## Geänderte Dateien (Etappe 1)
- `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/`, `.claude/launch.json`

## Bekannte Fehler und Risiken
- Eingabe nimmt unmögliche Aufnahmen an (z. B. 179).
- Ungeprüft: Casting aus installierter Web-App. TV vermutlich 16:9, noch nicht nachgemessen.

## Offen
- Etappen: 2 Cast-Testversion, 3 Spiellogik + Tests, 4 Handy, 5 TV, 6 Cast vollständig, 7 Ansagen,
  8 Avatare, Ereignisse, Animationen.
- Für Etappe 2: Cast-Entwicklerkonto (5 USD), Seriennummer des Chromecasts, GitHub-Konto (HTTPS-Adresse).

## Cast (Etappe 2)
- Application ID CBFF89FC (unveröffentlicht, nur registriertes Testgerät).
- `receiver.html` + `src/tv/` = TV, `src/cast/` = Protokoll und Sender, `src/phone/CastTest.tsx` = Testfeld.
- Lokal geprüft: Bau, beide Seiten. Am 30.12.2026 mit Handy und Chromecast getestet: funktioniert schnell und einwandfrei.

## Spiellogik (Etappe 3)
- `src/core/darts.ts` (mögliche Würfe), `src/core/game.ts` (301/501, Bust, Legs, Sets, Rückgängig, Average).
- Stand = Einstellungen + Liste der Aufnahmen; alles andere wird berechnet.
- Anwurf wechselt nach jedem Leg. Tests: `npm test` (9 bestanden). Noch nicht in der Oberfläche.
- Offen: Cricket, Speichern.

## Nächster Schritt
- Etappe 4: Handy-Oberfläche mit der Spiellogik verbinden. Freigabe offen.
