/* eslint-disable @next/next/no-html-link-for-pages -- Vinext native links work before hydration. */
import {APP_VERSION_LABEL} from "../app-version";
const releases=[
 {version:"V62.1.0",date:"27. Dezember 2026",current:true,lead:"Neue Oberfläche und verlässliche Anschlüsse.",tags:["Design","Anschlüsse","Offline"],changes:[
  ["Neue Oberfläche","Minimalistisch in Weiß und Schwarz, Gelb nur für die Auswahl, dazu ein Dark Mode nach Systemeinstellung."],
  ["Alle Verbindungen im Blick","Ergebnisse als Liste mit Zeiten, Umstiegen, Linien und Gleis. Früher und Später suchen direkt weiter."],
  ["Anschluss verpasst?","Verpasste Anschlüsse und Ausfälle werden gemeldet, die Suche startet auf Wunsch ab dort neu."],
  ["Verbindung beobachten","Änderungen an Zeit und Gleis melden, solange die App geöffnet ist."],
  ["Ohne Netz","Das letzte Ergebnis bleibt als Fahrplan ohne Echtzeit abrufbar."]
 ]},
 {version:"V62.0.3",date:"25. Oktober 2026",current:false,lead:"Radarzüge öffnen ihre Details aus jeder Planungsansicht.",tags:["Navigation","Zugdetails"],changes:[["Rückwechsel zum Zug","Ein Radarzug öffnet seine Fahrtinformationen auch dann, wenn zuvor der PC-Planer oder eine Verbindung angezeigt wurde."],["Beide Wechselrichtungen geprüft","Die Browser-Regressionen prüfen jetzt zusätzlich Verbindung → Zug und Planer → Zug, ohne den App-Zustand durch Neuladen zurückzusetzen."],["Korrekturen enthalten","Gemeinsamer Follow-Scrollbereich, saubere neue Suchen und stabile Panels bei Radar-Unterbrechungen bleiben erhalten."]]},
 {version:"V62.0.2",date:"25. Oktober 2026",current:false,lead:"Zugdetails bleiben bei Radar-Unterbrechungen sichtbar.",tags:["Stabilität","Zugverfolgung"],changes:[["Keine ungefragten Panelwechsel","Ein fehlender Radar-Eintrag oder ein Abruffehler schließt die ausgewählte Fahrt nicht mehr."],["Ehrlicher Datenstatus","Die Verfolgung pausiert ohne aktuelle Positionsgrundlage und setzt sich bei frischen Daten fort."],["Bewusst schließen und neu planen","Schließen und neue Verbindungssuchen räumen die alte Auswahl weiterhin auf."],["Regressionen","Fehlender Zug, API-Fehler, Wiederherstellung und Schließen werden zusätzlich im Browser geprüft. Die Überlappungskorrekturen aus V62.0.1 bleiben enthalten."]]},
 {version:"V62.0.1",date:"25. Oktober 2026",current:false,lead:"Zugverfolgung und neue Verbindungen bleiben sichtbar – auch auf kleinen Displays.",tags:["UI-Korrektur","Mobil","Reiseplanung"],changes:[["Ein gemeinsamer Scrollbereich","Follow-Informationen und Zugdetails überdecken sich nicht mehr. Details und Beenden bleiben im Zugpanel erreichbar."],["Sauberer Wechsel zur Verbindung","Eine neue Suche beendet die alte Radar-Auswahl; das alte Zugpanel verdeckt das Ergebnis nicht mehr."],["Regressionstests","Die beiden Abläufe werden im Browser auf Handy- und Desktopgrößen verpflichtend geprüft."],["PWA-Update","Eigener Cache für V62.0.1; die Aktualisierung erfolgt nach deiner Bestätigung."]]},
 {version:"V62.0.0",date:"23. Oktober 2026",current:false,lead:"Bahnhofstafeln mit Datenqualität, schnelle Störungs- und Gleisfilter und Pendeln in einem Tipp.",tags:["Bahnhof","Echtzeit","Pendeln","Glass UI"],changes:[["Verlässliche Bahnhofshalte","Zeit-, Verspätungs- und Gleiswechsel-Filter. Alte Anbieterprognosen werden nicht mehr als planmäßige Abfahrten ausgegeben."],["Soll und Prognose","Tafeln zeigen echte Sollzeiten getrennt und durchgestrichen, wenn eine gültige abweichende Prognose vorliegt."],["Sofort pendeln","Gespeicherte Strecken haben Jetzt prüfen: frischer Anbieterabruf mit eindeutiger Abfahrtszeit auch an Zeitumstellungstagen."],["Mobile Railglass","Verdichtete Bahninfos, große Touchflächen und nachvollziehbarer Quellenstatus."],["Versionswechsel","Eigenständiger V62-Cache und App-Version; V61.2.2 bleibt separat prüfbar."]]},
 {version:"V61.2.2",date:"Release Candidate · Basis für V62 · nicht auf Sites",current:false,lead:"Zugverfolgung übersichtlicher, sichtbares Railglass und eigenständige PWA-Version.",tags:["Zugverfolgung","Glass UI","Android","PWA"],changes:[["Zugverfolgung","Die Kartenansicht zeigt Strecke, Ankunfts-Countdown und Verspätung; eine kleine Geschwindigkeitsschätzung bleibt sichtbar, keine GPS-Behauptung."],["Android","Native Benachrichtigung mit Start/Ziel, Zeiten und Stopp-Aktion; gespeicherte Sitzung in Einstellungen als Fahrtkarte."],["Glass UI","Navigation, Panels und Pop-ups mit deutlicheren Glasflächen, Fahrplantabellen bleiben lesbar."],["Update-Erkennung","V61.2.2 und neuer Service-Worker-Cache verhindern, dass der vorherige V61.2.1-Stand als aktuelles Update gilt."]]},
 {version:"V61.2.1",date:"23. Oktober 2026 · Sites V69",current:false,lead:"Erdeborn-Tafel, ehrliche Buskennzeichnung und MIT-Lizenz für den Anwendungscode.",tags:["Bahnhofstafel","Sites"],changes:[["Erdeborn","Quellseitig gemeldete Busfahrten am exakt zugeordneten DB-Bahnhof bleiben sichtbar. Eine Liniennummer bestätigt keinen Ersatzverkehr."],["Lizenz","Eigener Anwendungscode unter MIT. Externe Datenrechte und Betreiberfreigaben bleiben gesondert zu prüfen."],["Stabilität","Alle Tafel-Detailabrufe teilen ein gemeinsames Limit."],["Android","Sitzungswiederherstellung, Stop und Berechtigungen werden separat geprüft. Keine vollständige Gerätefreigabe."]]},
 {version:"V61.2",date:"22. Oktober 2026",current:false,lead:"Gemeinsame Prüfung von Routenkonflikten und aktualisierte Zugverfolgung.",tags:["Routen","Bahnhofstafel"],changes:[["Routenkonflikte","Erkannte aktive Umleitungskonflikte werden in Reiseplaner, Tafeln, Fahrtverlauf und Export blockiert. Fehlende Hinweise sind keine Bestätigung des Betreibers."],["Bestehende Bedienung erhalten","Die mobilen Bahnhofspanels und die Update-Anzeige aus V61.1 bleiben erhalten."]]},
 {version:"V61.1",date:"16. Oktober 2026",current:false,lead:"Geöffnete Bahnhofshalte, Fahrtverläufe und Filter bleiben sichtbar.",tags:["Mobil","Sichtbarkeit","Bedienung"],changes:[["Inhalte direkt im Blick","Das Bahnhofspanel vergrößert sich beim Öffnen und zeigt Suche, Filter oder den Fahrtverlauf im sichtbaren Scrollbereich."],["Kleine Bildschirme","Kurze Querformat-Ansichten zeigen vorrangig die neuen Bedienelemente, ohne die gesamte Seite zu verschieben."],["Ruhige Updates","Neue Versionen stehen unter Mehr und Einstellungen · App bereit und verdecken keine Bedienelemente."]]},
 {version:"V61.0",date:"16. Oktober 2026",current:false,lead:"Bahnhofshalte auch ohne Kartenmarker finden, mit Suche und klaren Quellhinweisen.",tags:["Bahnhofshalte","Suche","Kartenradar","Plus"],changes:[["Weitere Bahnhofshalte","Gemeldete Zugfahrten auch außerhalb der Karte durchsuchen; Ankünfte und Abfahrten filtern."],["Keine erfundenen Positionen","Fahrten ohne Kartenmarker bleiben als Fahrplaninformation sichtbar, nicht als GPS-Punkt."],["Transparente Datenlage","Teilantworten, veraltete Daten und reine Fahrplanzeiten getrennt anzeigen."],["Plus-Details","Aufklappbare Vorschau mit klaren Symbolen und ruhigen Animationen; weiterhin nicht buchbar."]]},
 {version:"V60.2",date:"15. Oktober 2026",current:false,lead:"Eine übersichtliche Bahnhofstafel statt zweier ähnlicher Fahrtenansichten.",tags:["Einfacher","Bahnhofstafel","Fahrtverlauf"],changes:[["Eine gemeinsame Tafel","Der doppelte Fahrten-Tab entfällt. Alle Fahrten bleiben über Abfahrt und Ankunft erreichbar."],["Mehr Ruhe in der Liste","Schnellfilter sind unter Filter gebündelt; nur eine Fahrt öffnet sich gleichzeitig."],["Details am richtigen Ort","Der Fahrtverlauf zeigt Ankunft und Abfahrt getrennt. Die Karte öffnet sich erst mit Auf Karte."]]},
 {version:"V60.1",date:"15. Oktober 2026",current:false,lead:"Bahnhofstafeln erkennen mehr deutsche Bahnhofsnamen zuverlässig.",tags:["Live-Tafeln","Bahnhofssuche","Fehlerbehebung"],changes:[["Bessere Bahnhofserkennung","Abweichende Ortszusätze und Bahnhofskürzel korrekt zuordnen; Fern- und Regionalbahnhöfe getrennt halten."],["Geografische Ersatzsuche","Fehlende Suchtreffer mit Namens- und Koordinatenprüfung ergänzen. Keine Bushaltestellen als Bahn-Halte verwenden."],["Abgesicherte Fehlerbehandlung","Abgebrochene Anfragen nicht zwischenspeichern und Anfragelimits ohne weitere Wiederholungen respektieren."]]},
 {version:"V60.0",date:"14. Oktober 2026 · Release-Kandidat",current:false,lead:"Praktischere Zugverfolgung, ehrliche Umstiege, teilbare Fahrten und weniger störende Bedienhürden.",tags:["Umstiege","Zugverfolgung","Teilen","Mobil"],changes:[
  ["Besserer Zuglauf","Ankunft und Abfahrt an tatsächlich gemeldeten Halten, Datenstand, Aufenthalt und Filter für kommende Halte übersichtlich darstellen."],
  ["Ehrliche Umstiege","Rechnerischen Puffer aus Fahrzeiten und gemeldeten Fußwegen zeigen; fehlende Gehzeiten und unbekannte Anschlüsse offen benennen."],
  ["Nützliche Alternativen","Ausfälle ausblenden oder einblenden, Verbindungen nach Umstiegszeit und weiteren Fahrgastkriterien sortieren."],
  ["Zugfahrt teilen","Soll- und gegebenenfalls aktuelle Prognosezeiten als begrenzte Momentaufnahme teilen oder kopieren, ohne GPS-Behauptung."],
  ["Weniger Klicks","Lokaler Verlauf kürzlich genutzter Bahnhöfe, Tastaturhilfe und ruhige Animationen mit Barrierefreiheitsoptionen."],
  ["Verlässliche Daten","Stale-Gleise und ungültige Zeitstrings aus aktuellen Angaben heraushalten, unbelegte Auslastung und Scores entfernen."]
 ]},
 {version:"V58.0",date:"14. Oktober 2026 · Entwicklung",current:false,lead:"BahnConnections wird schneller verständlich: Railglass, praktische Schnellansichten und ehrliche Radar-Daten.",tags:["Railglass","Schnellfilter","Radar","Android"],changes:[
  ["Bahnhofstafel sofort filtern","Mit einem Tipp nur die nächste Stunde, verspätete oder ausgefallene Züge ansehen; Filter vollständig zurücksetzen."],
  ["Reisealternativen","Alternative Verbindungen sofort nach Ankunft, Reisezeit, Umstiegen oder Fußweg sortieren; bei Ausfall direkt darauf hinweisen."],
  ["Radar-Datenstatus","Geschätzte Positionen und Echtzeitquelle klar trennen. Ein Klick führt zur Methodik."],
  ["Ein Design statt Kartenstapel","Helle und dunkle Oberflächen mit ruhiger Navigation, konsequenten Schriften und reduzierten Materialeffekten."],
  ["Android-Barrieren beseitigen","Systemleisten und App-Hintergrund folgen der gewählten Darstellung; kleine Bildschirme und Zuginspektor verbessert."],
  ["Fehlersicherheit","Filter-, Status- und Darstellungstests ergänzen die bestehenden Chrome-, Render- und Cloudflare-Checks."]
 ]},
 {version:"V57.3",date:"14. Oktober 2026 · Beta",current:false,lead:"Meine Linien, eine ehrliche Datenqualität und Betriebslagen, die sich direkt teilen lassen.",tags:["Meine Linien","Echtzeitklarheit","Teilen","Mobile"],changes:[
  ["Meine Linien","Störungsmeldungen gezielt auf gemerkte Linien eingrenzen. Auswahl bleibt nur lokal auf deinem Gerät."],
  ["Datenqualität statt falschem Live","Echtzeitabdeckung, letzte Abfrage und Quellenhinweise auf der Bahnhof-Infoseite."],
  ["Station teilen","Bei unterstützten Bahnhöfen einen direkt öffnenden Link versenden oder kopieren."],
  ["Betriebslage teilen","Gefilterte Störungsmeldungen mit Abrufzeit und klarer Quelleneinschränkung übergeben."],
  ["Kategorien korrekt","Baustellen und bauarbeitsbedingte Zugausfälle sauber unterscheiden; Station-Status nicht aus veralteten Prognosen ableiten."],
  ["Mobil überarbeitet","Lesbare Filter, größere Touchflächen und klarere Zustandsmeldungen."]
 ]},
 {version:"V57.2",date:"14. Oktober 2026 · Beta",current:false,lead:"Linienbezogene Meldungen, bessere Filter und mehr Klarheit bei Betriebsstörungen.",tags:["Störungen","Datenqualität","Mobile"],changes:[
  ["Linienfokus","Gemeldete Linien einzeln auswählen. Allgemeine Bahnhofshinweise werden nicht fälschlich einer Linie zugeschrieben."],
  ["Chronologisch sortieren","Meldungen nach Uhrzeit oder Linie ordnen und zugleich Kategorien und Suchbegriffe verwenden."],
  ["Meldungen kopieren","Wichtige Details zu Störungen, Richtung und betroffenen Linien einfach übernehmen."],
  ["Zuverlässigere Ausfallmeldung","Teilausfälle und bauarbeitsbedingte Zugausfälle werden korrekt als Ausfälle eingeordnet."],
  ["Für kleine Displays","Tastaturfreundliche mobile Felder, bessere Touchflächen und Reduktion unnötiger Animationen."]
 ]},
 {version:"V57.1",date:"13. Oktober 2026 · Beta",current:false,lead:"Störungsmeldungen werden zuverlässig eingelesen und um weitere Bahnhofshinweise ergänzt.",tags:["Störungen","Fehlerkorrekturen"],changes:[
  ["Meldungen wieder sichtbar","Aktuelles Transitous-Datenformat und Hinweise am Bahnhofshalt korrekt verarbeitet."],
  ["Weitere Datenquellen","Deutsche Bahnhofsmeldungen werden durch VBB beziehungsweise DB transport.rest ergänzt. Unvollständige Quellen bleiben erkennbar."],
  ["Korrekte Zuordnung","Teilausfälle erscheinen unter Ausfälle; allgemeine Aufzugshinweise markieren nicht alle Linien als gestört."],
  ["Hinweise in allen Ansichten","Tafel und Reiseplanung zeigen zuvor verworfene Meldungen. Updatekennung und Cache sind auf V57.1 abgestimmt."]
 ]},
 {version:"V57.0",date:"13. Oktober 2026 · Beta",current:false,lead:"Dein Bahnhof, der ganze Zugverlauf und eine ruhigere mobile Ansicht.",tags:["Bahnhofsradar","Störungen","Mobile"],changes:[
  ["Nur passende Züge","Der Radar zeigt bestätigte Bahnhofshalte. Alle, Ankommend oder Abgehend direkt auswählen."],
  ["Vom Start bis zum Ziel","Vollständige Fahrt mit allen gemeldeten Halten, nächstem Halt und Zielankunft."],
  ["Klarere Kartenmarker","Kleine Bahnsymbole, passende Verkehrsmittelfarben und genau ein Richtungspfeil vor dem Zug."],
  ["Störungen übersichtlich","Nur betroffene Linien, kompakte Meldungen und längere Details zum Aufklappen. Suche und Kategorien bleiben direkt erreichbar."],
  ["Sauber schließen","X beendet Zugauswahl, Verfolgung und Kartenstrecke. Verbesserte Bahnhofserkennung und getrennte Planerfelder."]
 ]},
 {version:"V56.2",date:"12. Oktober 2026 · Beta",current:false,lead:"Bessere Störungsmeldungen und belastbarere Live-Tafeln.",tags:["Störungen","Echtzeit","Mobile"],changes:[
  ["Störungszentrale","Meldungen aus Ankünften und Abfahrten gemeinsam ansehen, nach Kategorie filtern oder nach Zuglinie und Ziel durchsuchen."],
  ["Automatisch aktuell","Bei geöffneter Ansicht werden Hinweise regelmäßig aktualisiert; bei Problemen bleibt der letzte erfolgreiche Stand sichtbar."],
  ["Zuverlässigere Bahnhofstafel","Echtzeit und Verspätungen ab +1 Minute korrekt einordnen, Fahrtverläufe sofort anzeigen und ungültige Quelldaten abfangen."],
  ["Weniger Wartezeiten","Fahrtdetails werden kontrolliert geladen und ausbleibende Netzantworten zeitlich begrenzt."],
  ["Mobile Bedienung","Überarbeitete englische Navigation und verbesserte Tastaturbedienung der Tafelfilter."]
 ]},
 {version:"V56.1",date:"12. Oktober 2026 · Beta",current:false,lead:"Züge leichter antippen, Meldungen klarer lesen.",tags:["Zugradar","Karte","Mobile"],changes:[
  ["Zugmarker öffnen","Größere Touchbereiche und einzelne Zuggruppen öffnen die Fahrt direkt. Mobile Zugdetails sind sofort ausgeklappt."],
  ["Kartenfilter","Zugarten und Status direkt filtern, Trefferzahl sehen und die Auswahl zurücksetzen."],
  ["Klarere Störungsmeldungen","Gemeldete Linie, Fahrtrichtung und verfügbare Fahrtstrecke bei Störungen anzeigen."],
  ["Mobile Reiseplanung","Standortauswahl am Startbahnhof und Wegdaten direkt am Bahnhof statt in einer überlagernden Karte."],
  ["Sprache und Bewegung","Deutsch oder Englisch für Hauptnavigation und Planer wählen. Dezente Animationen berücksichtigen reduzierte Bewegung."]
 ]},
 {version:"V56.0",date:"12. Oktober 2026 · Beta",current:false,lead:"Weniger Reibung, mehr Verlässlichkeit.",tags:["Bedienung","Daten","Reiseplanung"],changes:[
  ["Reise im Kalender","Google Kalender und Outlook mit vorausgefüllter Reise öffnen oder in andere Kalender importieren. Im Kalender mit Speichern bestätigen."],
  ["Besser vergleichen","Nach Ankunft, Dauer, Umstiegen und Fußweg sortieren. Bei Nachtfahrten bleibt der Folgetag erkennbar."],
  ["Störungen & Baustellen","Bahnhofsbezogene Meldungen direkt in einem eigenen Reiter. Meldungen und Quellenstatus werden getrennt ausgewiesen."],
  ["Tafelfilter neu gedacht","Verkehrsmittel und Status als klare Chips, kompakte Gleis- und Zeitfilter und ein sofort sichtbarer Ergebniszähler."],
  ["Reisen teilen","Start, Ziel, Abfahrtszeit und persönliche Filter über einen Link auf anderen Geräten wieder öffnen."],
  ["Korrekte Ankunftsprognosen","Abgelaufene Zeiten bestätigen keine Ankunft mehr. Die Geschwindigkeitsanzeige bleibt als Modellwert gekennzeichnet."],
  ["Anpassbarkeit","Verbesserte Darstellung, Einstellungen und Releasenotizen mit Rücksicht auf kleinere Bildschirme."]
 ]},
 {version:"V55.0",date:"12. Oktober 2026 · veröffentlichte Basis",current:false,lead:"Zugradar und Echtzeit im Mittelpunkt.",tags:["Zugradar","Prognose"],changes:[
  ["Zugverfolgung","Einzelne Züge auf der Karte verfolgen, mit geschätztem Fortschritt und Herkunftskennzeichnung."],
  ["Ankunft im Vergleich","Fahrplanzeit und prognostizierte Zeit mit Verspätung, Zugdetails und Halten."],
  ["Mobile Oberfläche","Kompakter Zug-Inspector, kleinere Standardtypografie und Optionen für die Schriftgröße."],
 ]},
 {version:"V51.0",date:"Vorherige Beta",current:false,lead:"Stabilere Bahnhofstafeln und ein ruhigerer Radar.",tags:["Performance"],changes:[
  ["Schnellerer Radar","Zugmarker werden aktualisiert statt laufend neu aufgebaut."],
  ["Teilantworten","Bahnhofstafeln können erste Daten vor der späteren Gegenprüfung darstellen."]
 ]},
 {version:"V50.2",date:"Vorherige Beta",current:false,lead:"Besseres Karten- und Linienverhalten.",tags:["Linien","Mobile"],changes:[
  ["Linienübersicht","Kompakte Ziele und nächste Abfahrten mit nachladbaren Streckengeometrien."],
  ["Darstellung","Überarbeitete Bahnhofspanels und responsives Layout."]
 ]}
];
export default function ChangelogPage(){
 return <main className="release-page"><div className="release-shell">
  <nav className="release-top" aria-label="Zurück zur App"><a href="/">← BahnConnections</a><span>Produktupdates</span></nav>
  <header className="release-hero"><div className="release-mark">B</div><p className="release-kicker">BAHNCONNECTIONS · CHANGELOG</p><h1>Was ist neu?</h1><p>Alle wichtigen Änderungen auf einen Blick. Übersichtlich, nachvollziehbar und ohne technische Überraschungen.</p><div className="release-version-meta"><span>Aktuelle Version: {APP_VERSION_LABEL}</span><span>Beta</span></div></header>
  <div className="release-timeline">{releases.map(item=><section className="release-entry" key={item.version} aria-labelledby={item.version.replace(".","-")}><div className="release-entry-rail"><i/></div><div className="release-entry-content"><div className="release-entry-title"><div><p className="release-date">{item.date}</p><h2 id={item.version.replace(".","-")}>{item.version}</h2></div>{item.current&&<span className="release-preview">Beta</span>}</div><p className="release-lead">{item.lead}</p><div className="release-tags">{item.tags.map(tag=><span key={tag}>{tag}</span>)}</div><div className="release-changes">{item.changes.map(([title,desc])=><article key={title}><span className="release-change-check" aria-hidden="true">✓</span><div><h3>{title}</h3><p>{desc}</p></div></article>)}</div></div></section>)}</div>
  <footer className="release-foot"><p>Kalendertermine im jeweiligen Kalender speichern. Prognosen und gespeicherte Reiseinformationen können sich ändern.</p><a href="/">Zur Bahnkarte ↗</a></footer>
 </div></main>;
}
