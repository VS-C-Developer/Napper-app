# Napper - Baby Sleep Tracker Web App

Eine moderne Web-App zur Verfolgung von Baby-Schlafmustern, Fütterungen und anderen wichtigen Aktivitäten. Nachbau der beliebten Napper App mit allen Hauptfunktionen.

## Features

### Schlaf-Tracking
- Erfasse Nickerchen und Nachtschlaf
- Automatische Berechnung der Schlafdauer
- Personalisierte Schlafvorhersagen basierend auf Mustern
- Empfohlene Schlafzeiten basierend auf dem Alter des Babys

### Aktivitäts-Tracking
- **Fütterungen**: Stillen, Flasche oder feste Nahrung mit Zeiterfassung
- **Windelwechsel**: Nass, schmutzig oder beides
- **Medikamente**: Name und Dosierung
- **Notizen**: Freie Notizen zu beliebigen Ereignissen

### Statistiken & Analytics
- Tägliche, wöchentliche und monatliche Übersichten
- Durchschnittlicher Gesamtschlaf pro Tag
- Anzahl Nickerchen, Fütterungen und Windelwechsel
- Grafische Darstellung des Schlafverlaufs
- 24-Stunden Timeline-Ansicht

### Schlafgeräusche
Beruhigende Klänge zum Einschlafen:
- White Noise
- Regen
- Ozean
- Wald
- Herzschlag
- Schlaflied

Mit einstellbarer Lautstärke und einfacher Steuerung.

### Schlafplan
Altersgerechte Schlafempfehlungen:
- Empfohlener Gesamtschlaf
- Anzahl Nickerchen
- Optimale Wachphasen
- Beispiel-Tagesablauf
- Schlaf-Tipps

### Multi-Baby Support
- Mehrere Babies verwalten
- Einfach zwischen Profilen wechseln
- Getrennte Daten für jedes Baby

### Datenpersistenz
- Alle Daten werden lokal im Browser gespeichert (LocalStorage)
- Keine Anmeldung erforderlich
- Daten bleiben auf dem Gerät

## Installation & Deployment

### Lokale Entwicklung

1. Repository klonen:
```bash
git clone https://github.com/DEIN-USERNAME/Napper-app.git
cd Napper-app
```

2. Öffne `index.html` in deinem Browser
   - Einfach die Datei doppelklicken
   - Oder mit einem lokalen Server öffnen (empfohlen):
   ```bash
   # Mit Python 3
   python -m http.server 8000

   # Mit Node.js (npx)
   npx http-server
   ```

3. Öffne im Browser: `http://localhost:8000`

### GitHub Pages Deployment

1. Erstelle ein GitHub Repository

2. Pushe den Code:
```bash
git add .
git commit -m "Initial commit: Napper App"
git push origin main
```

3. Aktiviere GitHub Pages:
   - Gehe zu deinem Repository auf GitHub
   - Klicke auf "Settings"
   - Scrolle zu "Pages" in der Seitenleiste
   - Unter "Source" wähle "main" Branch
   - Klicke "Save"

4. Deine App ist jetzt verfügbar unter:
   `https://DEIN-USERNAME.github.io/Napper-app/`

## Verwendung

### Erstes Setup

1. **Baby hinzufügen**
   - Klicke auf das "+" Symbol oben rechts
   - Gib Name, Geburtsdatum und Geschlecht ein
   - Klicke "Baby hinzufügen"

2. **Baby auswählen**
   - Wähle das Baby aus dem Dropdown-Menü aus

### Aktivitäten erfassen

1. **Schnelle Aktionen**
   - Klicke auf einen der großen Buttons (Schlaf, Aufwachen, Füttern, etc.)
   - Gib die Details ein
   - Speichern

2. **Schlaf tracken**
   - Klicke "Schlaf beginnen" wenn das Baby einschläft
   - Klicke "Aufwachen" wenn das Baby aufwacht
   - Die Schlafdauer wird automatisch berechnet

### Statistiken ansehen

1. Wechsle zum Tab "Statistiken"
2. Wähle den Zeitraum (Heute, Diese Woche, Dieser Monat)
3. Sieh dir die Zusammenfassung und Grafiken an

### Schlafgeräusche nutzen

1. Wechsle zum Tab "Schlafgeräusche"
2. Klicke auf einen Sound
3. Stelle die Lautstärke ein
4. Klicke "Stoppen" um den Sound zu beenden

### Schlafplan anpassen

1. Wechsle zum Tab "Schlafplan"
2. Wähle das Alter deines Babys
3. Sieh dir die Empfehlungen und den Beispiel-Tagesplan an

## Technologie-Stack

- **HTML5**: Semantisches Markup
- **CSS3**: Modern CSS mit Custom Properties, Grid, Flexbox
- **JavaScript (ES6+)**: Vanilla JavaScript ohne Frameworks
- **Web Audio API**: Für Schlafgeräusche
- **LocalStorage**: Datenpersistenz
- **Canvas API**: Für Grafiken und Charts

## Browser-Kompatibilität

- Chrome/Edge: ✅ Vollständig unterstützt
- Firefox: ✅ Vollständig unterstützt
- Safari: ✅ Vollständig unterstützt
- Mobile Browser: ✅ Responsive Design

## Datenschutz

- Alle Daten bleiben auf deinem Gerät
- Keine Server-Kommunikation
- Keine Tracking-Tools
- Keine Cookies
- Open Source

## Features im Vergleich zur Original Napper App

### Implementiert ✅
- Schlaf-Tracking mit Dauer
- Fütterungs-Tracking
- Windel-Tracking
- Medikamenten-Tracking
- Notizen
- Statistiken & Grafiken
- Schlafvorhersagen
- Schlafgeräusche
- Altersbasierte Empfehlungen
- Multi-Baby Support
- 24h Timeline

### Nicht implementiert (Web-Einschränkungen)
- Push-Benachrichtigungen (Browser-abhängig)
- Cloud-Sync (keine Backend-Infrastruktur)
- Caregiver-Sharing (keine Multi-Device-Sync)
- Komplexe ML-Algorithmen für Vorhersagen

## Entwicklung

### Projektstruktur
```
Napper-app/
├── index.html       # Haupt-HTML-Datei
├── styles.css       # Alle Styles
├── app.js          # Gesamte App-Logik
└── README.md       # Diese Datei
```

### Code-Organisation

**app.js** ist in folgende Bereiche unterteilt:
- Baby Management
- Activity Tracking
- Statistics & Analytics
- Sound Generation
- UI Updates
- LocalStorage Handling

### Erweiterungen

Du kannst die App einfach erweitern:

1. **Neue Aktivitätstypen hinzufügen**
   - Ergänze in `openActivityModal()`
   - Füge Icon und Label hinzu

2. **Neue Statistiken**
   - Erweitere `updateStatistics()`
   - Füge neue Berechnungen hinzu

3. **Neue Sounds**
   - Ergänze in `playSound()`
   - Füge Sound-Generierung hinzu

4. **Export/Import**
   - JSON-Export der Daten
   - Import von Backup-Dateien

## Lizenz

MIT License - Frei verwendbar für private und kommerzielle Projekte

## Credits

Entwickelt als Nachbau der beliebten Napper Baby Sleep Tracker App.
Alle Funktionen wurden von Grund auf neu implementiert.

## Support

Bei Fragen oder Problemen, erstelle ein Issue im GitHub Repository.

---

**Viel Spaß beim Tracken und mehr Schlaf für die ganze Familie!** 😴👶
