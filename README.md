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
Wörter und Geschichten werden mit fertigen Aufnahmen freier KI-Stimmen vorgelesen
(`audio/`, erzeugt mit Piper, Lizenzen in `QUELLEN.md`). Was es nicht als Aufnahme
gibt (z. B. selbst getippte Namen), liest die Gerätestimme. Aussprache-Korrekturen
stehen in `js/audio.js` (`AUSSPRACHE`).
Nach Textänderungen fehlende Aufnahmen kostenlos nachträglich erzeugen
(braucht `pip install piper-tts` und ffmpeg):

    node tools/stimme/sammeln.mjs --json /tmp/phrasen.json
    python3 tools/stimme/erzeugen_frei.py /tmp/phrasen.json --tempo 1.2 --satzpause 0.45 --warm

Ohne neue Aufnahmen funktioniert alles trotzdem, neue Texte liest dann die Gerätestimme.
(`tools/stimme/erzeugen.mjs` wäre die Variante mit Google-Stimmen, braucht ein Google-Konto.)
