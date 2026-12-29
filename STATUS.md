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
- Ungeprüft: Casting aus installierter Web-App; Darstellung auf 4:3-TV.

## Offen
- Etappen: 2 Cast-Testversion, 3 Spiellogik + Tests, 4 Handy, 5 TV, 6 Cast vollständig, 7 Ansagen,
  8 Avatare, Ereignisse, Animationen.
- Für Etappe 2: Cast-Entwicklerkonto (5 USD), Seriennummer des Chromecasts, GitHub-Konto (HTTPS-Adresse).

## Nächster Schritt
- Etappe 2 läuft. GitHub-Konto vorhanden, Bau-Anleitung `.github/workflows/pages.yml` angelegt (noch nie gelaufen).
- Dann: `main` nachziehen, mit GitHub Desktop als `dart-app` veröffentlichen (nur mit Freigabe), Pages auf
  «GitHub Actions» stellen, danach Cast-Entwicklerkonto.
