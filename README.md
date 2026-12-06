# BisCat Café

Ein liebevolles 3D-Katzencafé-Spiel für Kinder ab 4 Jahren. Läuft im Browser
(Safari auf iPad, iPhone und Mac), lässt sich zum Home-Bildschirm hinzufügen
und funktioniert danach auch offline.

**Spielen:** https://drg44drg.github.io/BisCatCafe/

## Erste spielbare Version
- Figurenwahl (10 Figuren, Farben zum Durchtippen, Name), ein Spielstand pro Kind
- Straße mit Altbauhäusern, Zebrastreifen mit Ampel, Autos und Fahrräder halten immer
- BisCat Café: Gast bestellt (Bild + Wort), Küche mit Drag-and-drop aufs Tablett,
  Münzen zählen (leicht) oder kleine Plus-Aufgaben (für Große)
- Katzen Biscat und Eva: Futter, Wasser, Ball, Mausangel, Kuscheln; 3 Glücksstufen
- Wörter mit farbigen Silben, beim Antippen vorgelesen

## Zweite Runde
- Leseecke im Café: 106 kurze Geschichten, Gedichte und Lieder (Katzen, Tiere,
  Fabeln, Lieder, Winter und Weihnachten), farbige Silben, jedes Wort antippbar,
  "Vorlesen" liest Zeile für Zeile. Quellen in `QUELLEN.md`.
- Alle 25 Katzen mit eigenem Fell; Biscat und Eva sind immer da, dazu 4 bis 5 weitere
- Stickeralbum: jede Katze, die überglücklich war, klebt dort; bis zu 3 Lieblingskatzen
  kommen bei jedem Besuch
- Zwei Gäste gleichzeitig; nach 1 bis 3 Gästen ist der Vorrat leer
- Lebensmittelladen mit Einkaufszettel und Kasse (fehlende Münzen werden geschenkt)
- Katzenladen: Leckerlis, Halsbänder, Körbchen, Katzenhöhle, Kratzbaum
- Sprachen Deutsch, Englisch, Polnisch (Flaggen auf dem Startbildschirm und im ⚙️-Menü);
  die Lesetexte sind vorerst deutsch

## Technik
Reines HTML/JavaScript mit [three.js](https://threejs.org) (MIT-Lizenz, liegt in
`js/vendor/`). Kein Build-Schritt nötig. Texte stehen in `js/i18n.js`, Speisekarte,
Katzen und Figuren in `js/data.js`. Bei jeder neuen Version `VERSION` in `sw.js` erhöhen.

## Vorlesestimme
Wörter und Geschichten werden mit fertigen Aufnahmen vorgelesen (`audio/`), erzeugt mit
Google Cloud Text-to-Speech, Stimme **Chirp 3 HD „Achernar“** in Deutsch, Englisch und
Polnisch (Tempo 0.9, 24 kbit/s). Aussprache: `Biscat` per Lautschrift in
`tools/stimme/erzeugen.mjs` (IPA), für Englisch/Polnisch zusätzlich `AUSSPRACHE` in `js/audio.js`.

**Neue oder geänderte Sätze nachvertonen** (immer gleich mit derselben Stimme, sonst
mischen sich Stimmen; Unbekanntes in einem Satz wird beim Vorlesen weggelassen):

    export GOOGLE_TTS_KEY=…   # Schlüssel von Lukas, NUR als Umgebungsvariable,
                              # nie ins Repo, in Dateien oder Notizen schreiben
    node tools/stimme/erzeugen.mjs --stimme Achernar --tempo 0.9

Das Programm sammelt alle Texte (`tools/stimme/sammeln.mjs`), erzeugt nur, was fehlt,
und räumt unbenutzte Dateien weg. Braucht ffmpeg. Kosten: Das ganze Spiel hat ca.
95.000 Zeichen; Chirp 3 HD ist bis 1 Mio. Zeichen im Monat kostenlos.
Hörproben: `--proben ORDNER --stimmen Achernar,Kore`.

Reserve ohne Konto: freie Piper-Stimmen über `tools/stimme/erzeugen_frei.py`
(siehe Kopf der Datei). Nicht mit Google-Aufnahmen mischen.
