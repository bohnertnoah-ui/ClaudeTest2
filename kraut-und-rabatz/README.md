# Kraut & Rabatz

Ein Echtzeit-Kartenkampf in einer eskalierten Kleingartenanlage. Du setzt Karten mit Kaffee auf deine Rasenhälfte, deine Leute laufen von allein durch die Pforten, und wer dem Nachbarn die Türme und die Laube abräumt, gewinnt. Alle drei Dutzend Sekunden fährt die Gartenbahn mitten hindurch und nimmt mit, was im Weg steht.

Eigene Figuren, eigene Regeln, eigene Musik. Alles entsteht im Programm selbst: keine fremden Bilder, Modelle oder Töne.

## Spielen

Du brauchst [Node.js](https://nodejs.org) ab Version 18.

```bash
cd kraut-und-rabatz
```

```bash
npm install
```

```bash
npm start
```

Das baut das Spiel und startet einen kleinen Server. Im Terminal stehen dann zwei Adressen: eine für den Laptop und eine fürs **Handy im selben WLAN**. Über diese Adressen könnt ihr auch gegeneinander spielen: beide auf „Andere Kämpfe“, „Duell gegen Menschen“, dasselbe Wort eintippen.

Ohne Server geht es auch: `dist/kraut-und-rabatz.html` ist das ganze Spiel in einer einzigen Datei. Doppelklick genügt.

**Ins Internet stellen:** den Inhalt von `dist/` auf irgendeinen Webspace mit HTTPS laden. Dann lässt sich das Spiel auf dem Handy über „Zum Home-Bildschirm“ wie eine App installieren und läuft danach auch offline. Duelle übers Internet brauchen zusätzlich `server.mjs` auf einem Rechner, den beide erreichen.

## Steuerung

| | Handy | Laptop |
|---|---|---|
| Karte spielen | aufs Feld ziehen, oder antippen und dann aufs Feld tippen | ziehen, klicken oder Tasten `1` bis `4` und klicken |
| Vorsitz-Fähigkeit | runden Knopf antippen, wenn er leuchtet | Leertaste oder `L` |
| Sprüche | Sprechblase | `E` |
| Pause | oben rechts | `Esc` oder `P` |

## Was drin ist

- **97 Karten** in 7 Fraktionen: Truppen, Bauten und Aktionen, jede mit eigener Fähigkeit. Ab vier Karten einer Fraktion gibt es einen Bonus.
- **8 Vorsitzende** mit aufladbarer Fähigkeit, die auf dem Laubendach stehen
- **Dünger-Platz:** Eine Karte im Deck kommt bei jedem dritten Mal riesig
- **11 Anlagen** mit eigener Optik und eigenen Pforten
- **Rangliste** mit Ansehen und Aufstieg durch die Anlagen
- **Kampagne:** 36 Kämpfe in 6 Kapiteln mit Bossen
- **Boss der Woche, Letzte Hecke** (Wellen), **Flohmarkt** (Draft), **Chaosbeet**, **Doppelt gemoppelt**, **täglich wechselndes Ereignis**, **Übungsplatz**
- **Zu zweit an einem Gerät** und **Duell gegen Menschen**
- Pakete, 15 Kartenstufen, Tages- und Wochenaufgaben, 40-stufiger Blumenpfad, Urkunden, Tagespost, eigener Garten mit Beeten und Deko, Verein, Wochenmarkt
- Wiederholungen der letzten Kämpfe, fünf Decks, Deck-Codes zum Teilen

## Ehrlich gesagt

- Gegner in der Rangliste, Vereinsmitglieder und Kreisliga sind **computergesteuert**. Das Spiel sagt das auch selbst. Echte Menschen triffst du im Duell und zu zweit an einem Gerät.
- Die ersten Gegner sind absichtlich schwach, und nach Niederlagen werden sie etwas nachsichtiger.
- Es gibt **kein echtes Geld** im Spiel. Kronkorken und Goldzwerge gibt es nur fürs Spielen.
- Der Spielstand liegt im Browser. Wer Browserdaten löscht, löscht auch den Garten. Unter Einstellungen, „Spielstand mitnehmen“ gibt es einen Code zum Sichern und Umziehen.
- Vor einem Verkauf fehlen noch Impressum, Datenschutzerklärung, eine Markenprüfung des Namens und, für App Stores, eine Verpackung als App (zum Beispiel mit Capacitor).

## Für Entwickler

| Befehl | Zweck |
|---|---|
| `npm run build` | baut `dist/` |
| `npm test` | Karten, Determinismus, 120 ganze Kämpfe, Bot-Stärke, Modi, Duell mit 15 % Paketverlust |
| `npm run test:browser` | spielt ganze Kämpfe im echten Browser (braucht Playwright) |
| `node test/monkey.mjs` | klickt zufällig durch alle Menüs und meldet Fehler (braucht Playwright) |
| `npm run balance` | misst Kartenstärken und schreibt `src/sim/balance.js` |
| `npm run portraits` | rendert Karten- und Anlagenbilder neu (braucht Playwright) |
| `node tools/start.mjs` | misst, wie schwer die ersten Kämpfe sind |

`src/sim` ist die Spiellogik: 20 Schritte pro Sekunde, deterministisch, ohne Grafik. Deshalb funktionieren Wiederholungen und Duelle, bei denen nur die Züge übertragen werden. `src/render` zeichnet, `src/ui` ist die Oberfläche, `src/meta` der Spielstand, `src/net` das Duell. Eine neue Karte ist eine Zeile in `src/sim/cards.js`.
