# Quellen der Leseecke

Die Texte stehen in `js/geschichten.js`. Es gibt drei Arten:

1. **Selbst geschrieben** für dieses Spiel (alle Texte ohne Quellenangabe, z. B.
   die Katzengeschichten, Tiergeschichten und eigene Wintertexte). Sie gehören zum Spiel.
2. **Fabeln und Märchen, in eigenen Worten neu erzählt.** Die Handlungen sind
   jahrhundertealt und frei (Äsop, um 600 v. Chr.; Brüder Grimm, gest. 1859 und 1863).
   Der Wortlaut ist neu geschrieben, es wurde keine moderne Übersetzung oder
   Bearbeitung übernommen.
3. **Bekannte Gedichte und Lieder im Originalwortlaut, gemeinfrei.** Nur Texte,
   deren Verfasser vor über 70 Jahren gestorben ist (§ 64 UrhG), oder überliefertes
   Volksgut ohne bekannten Verfasser. Teilweise nur die erste Strophe.

| Text | Verfasser | gestorben |
|---|---|---|
| A, B, C, die Katze lief im Schnee | Volkslied | – |
| Alle meine Entchen | Volkslied | – |
| Kommt ein Vogel geflogen | Volkslied | – |
| Backe, backe Kuchen | Volkslied | – |
| Schlaf, Kindlein, schlaf | Volkslied | – |
| Lasst uns froh und munter sein | Volkslied | – |
| Es war eine Mutter | Volksreim | – |
| Advent, Advent | Volksreim | – |
| Ene, mene, muh | Abzählreim | – |
| Summ, summ, summ | August Heinrich Hoffmann von Fallersleben | 1874 |
| Alle Vögel sind schon da | August Heinrich Hoffmann von Fallersleben | 1874 |
| Kuckuck, Kuckuck | August Heinrich Hoffmann von Fallersleben | 1874 |
| Ein Männlein steht im Walde | August Heinrich Hoffmann von Fallersleben | 1874 |
| Der Kuckuck und der Esel | August Heinrich Hoffmann von Fallersleben | 1874 |
| Wer hat die schönsten Schäfchen? | August Heinrich Hoffmann von Fallersleben | 1874 |
| Winter ade | August Heinrich Hoffmann von Fallersleben | 1874 |
| Hänschen klein | Franz Wiedemann | 1882 |
| Weißt du, wie viel Sternlein stehen | Wilhelm Hey | 1854 |
| Alle Jahre wieder | Wilhelm Hey | 1854 |
| Der Mond ist aufgegangen | Matthias Claudius | 1815 |
| Die drei Spatzen | Christian Morgenstern | 1914 |
| Das ästhetische Wiesel | Christian Morgenstern | 1914 |
| Die Ameisen | Joachim Ringelnatz | 1934 |
| Leise rieselt der Schnee | Eduard Ebel | 1929 |
| O Tannenbaum | Ernst Anschütz | 1861 |
| Kling, Glöckchen | Karl Enslin | 1875 |
| Schneeflöckchen, Weißröckchen | Hedwig Haberkern | 1902 |
| Morgen, Kinder, wird's was geben | Karl Friedrich Splittegarb | 1802 |
| Stille Nacht | Joseph Mohr | 1848 |

Hinweis: Gemeinfrei ist jeweils der Text. Bekannte Melodien spielen im Spiel
keine Rolle, es wird nur gesprochen. Vor einem Verkauf die Liste noch einmal
gegenprüfen lassen. Neue Texte nur aufnehmen, wenn die Lizenzlage so klar ist.

## Vorlesestimmen (Ordner `audio/`)
Erzeugt mit Google Cloud Text-to-Speech, Stimme Chirp 3 HD „Achernar“ (de-DE, en-GB, pl-PL),
über `tools/stimme/erzeugen.mjs` mit dem Google-Cloud-Konto der Familie. Nach Googles
Bedingungen dürfen die erzeugten Aufnahmen frei genutzt werden, nur nicht zum Trainieren
anderer Sprach-KIs. Vor einem Verkauf die aktuellen Google-Cloud-Bedingungen noch einmal prüfen.

## Melodien im Musikraum (js/musik.js)

Alle Melodien sind traditionell und gemeinfrei; die Töne werden im Spiel selbst erzeugt (keine Aufnahmen).

- „Alle meine Entchen“: deutsches Volkslied, Melodie traditionell (19. Jh.), gemeinfrei.
- „Hänschen klein“: deutsches Volkslied, Melodie traditionell, Text Franz Wiedemann (1821–1882), gemeinfrei.
- „Morgen kommt der Weihnachtsmann“: Melodie „Ah! vous dirai-je, maman“ (Frankreich, 18. Jh.), Text August Heinrich Hoffmann von Fallersleben (1835), gemeinfrei. Gleiche Melodie wie „Twinkle, Twinkle, Little Star“.

## Nachfahren: Zahlen, Buchstaben, Schwünge (js/nachfahren.js, js/schrift.js)

- Strichfolge, Startpunkte und Schreibrichtung folgen den Richtformen der bayerischen Grundschule
  (ISB, Ergänzende Informationen zum LehrplanPLUS „Druckschrift und Ziffern“). Übernommen ist nur die Abfolge
  der Striche; alle Formen sind von uns selbst als Koordinaten gezeichnet. Das PDF liegt nicht im Repo.
- Reihenfolge der Buchstaben in sechs Gruppen nach der in Bayern üblichen Lernfolge; eigene Darstellung,
  keine Bilder, Namen oder Vorlagen eines Verlags.
- Schwungübungen (Welle, Zickzack, Girlande, Arkade, Treppe, Schlaufen, Schnecke): selbst gezeichnet.

## Museum (Version 6.7)
- Alle Ausstellungsstücke (Dino-Skelett, Pyramide, Sarkophag, Rüstung, Dampflok, Rakete, Flugzeug, Zahnrad-Maschine) sind im Spiel selbst aus einfachen 3D-Formen gebaut.
- Gemäldegalerie: vorerst sechs selbst gemalte Bilder (im Code gezeichnet) und die eigenen Bilder der Kinder aus dem Malraum.
- Gemeinfreie Gemälde kommen nur dazu, wenn die Bilddatei aus einer Quelle mit ausdrücklicher PD/CC0-Freigabe stammt (z. B. Open-Access-Programm eines Museums mit CC0) und der Maler vor mehr als 70 Jahren gestorben ist. Jede Datei wird dann hier mit Werk, Maler, Todesjahr, Quelle und Lizenz eingetragen.
