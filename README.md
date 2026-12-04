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

## Technik
Reines HTML/JavaScript mit [three.js](https://threejs.org) (MIT-Lizenz, liegt in
`js/vendor/`). Kein Build-Schritt nötig. Texte stehen in `js/i18n.js`, Speisekarte,
Katzen und Figuren in `js/data.js`. Bei jeder neuen Version `VERSION` in `sw.js` erhöhen.
