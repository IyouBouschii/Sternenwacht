# Sternenwacht: Erwachen – Epischer Sci-Fi-Fantasy-Kampfsimulator

Ein eigenständiges Browser-Rollenspiel im modernen Sci-Fi-Fantasy-Stil von Destiny 2 mit dem interaktiven Prolog **„Erwachen“** auf einer verlassenen Raumstation, einem **umfassenden Herstellungssystem (Crafting)** vom Schiffsmodul bis zu **mythischen Waffen mit elementaren Besonderheiten**, der sozialen Hub-Welt **„Die Letzte Stadt“**, einem **unendlich skalierenden prozeduralen Universum** nach dem Vorbild von No Man's Sky, **über 100 verdien- und herstellbaren Waffen**, einer eigenen **lokalen Server-Registrierung und Dateispeicherung** für deinen Hetzner-Server sowie einem taktischen **rundenbasierten Kampfsimulator**.

---

### Nutzer-Abstimmung & Bestätigte Anforderungen

> [!IMPORTANT] Alle deine Ergänzungen sind nun vollständig integriert: lokales Konto- und Dateisystem für Hetzner, unendliche Universums-Stufen, über 100 Waffen mit der virtuellen Währung **Astral-Mark** sowie ein vollwertiges **Herstellungssystem** vom Prolog bis zu mythischen Elementarwaffen.

- **Entscheidung 1 (Lokale Konten & Hetzner-Dateispeicherung)**: Keine Google-Anmeldung. Spieler registrieren sich direkt im Spiel mit Benutzername, Hüter-Rufzeichen und Passwort. Alle Konten, Passwort-Hashes, Charakterprofile, Inventare, Rezepte, Ranglisten, Chat, Forum und der Spieler-Handelsplatz werden direkt auf deinem Node.js/Express-Server in strukturierten lokalen Datenbank-Dateien gespeichert.
- **Entscheidung 2 (Vollwertiges Herstellungssystem / Crafting)**:
  - **Im Prolog „Erwachen“**: Aus den zufällig auf der kaputten Raumstation gefundenen Rohstoffen stellt der Spieler an der Notfall-Werkbank gezielt die benötigten **Schiffsmodule** (Antriebs-Konverter, Rumpf-Panzerung, Navigations-Matrix, Fusions-Zünder) her, um das Raumschiff zu reparieren.
  - **Im Hauptspiel (Schmiede & Bord-Werkbank)**: Aus gesammelten Planeten-Rohstoffen fertigt der Spieler **Heiltränke und Schild-Zellen** (mehrere Stufen für den Einsatz im Kampf), **Raumschiff-Treibstoff**, **Rüstungen verschiedener Seltenheitsstufen** sowie **Waffen bis hin zu mythischen Waffen mit eigenständigen Besonderheiten und elementaren Fähigkeiten** (z. B. Kettenblitz-Übersprung, Solar-Brandnova, Leere-Lebensraub, Stasis-Einfrieren).
- **Entscheidung 3 (Unendliches Prozedurales Universum)**: Keine Stufenobergrenze (Stufe 1 bis ∞). Nach dem Vorbild von No Man's Sky generiert das System deterministisch Sternensysteme (verschiedene Sterntypen), Planeten, Biome, Schwerkraft, Atmosphäre, **verschiedene Lebensformen**, **Umweltkatastrophen** und unendlich skalierende Gefahrenzonen.
- **Entscheidung 4 (Über 100 Waffen, Taktisches Arsenal & Astral-Mark)**: Über 120 einzigartige Waffen über zwölf Gattungen und sechs Seltenheitsstufen (inklusive herstellbarer mythischer Unikate). Zu Beginn besitzt der Spieler nur eine einfache Notfall-Waffe und verdient alle weiteren Waffen durch **Astral-Mark** (aus Rohstoff-Verkauf, Monster-Beute und Quests), Beute-Drops oder eigene Herstellung. Im Kampf besteht freier Zugriff auf das mitgeführte Waffenarsenal ohne starre 3-Slot-Grenze.
- **Entscheidung 5 (Die Letzte Stadt & Rundenkampf)**: Klassenloses Skill-System über die **Klassenlehrer**, Marktplatz (NPC-Shop & Rohstoff-Ankauf), Spieler-Handelsplatz, Chat, Forum, Questsystem, globale Rangliste und illustrierte Sci-Fi-Kampfarena mit animiertem HUD und detaillierten Statistiken.

---

### 1. Überblick & Kernkonzept

- **Was das Spiel bietet**:
  1. **Eigene Registrierung & Profilverwaltung**: Kontoerstellung mit Benutzername, Passwort und Hüter-Rufzeichen sowie detaillierten Kampf-, Crafting- und Erkundungsstatistiken.
  2. **Prolog „Erwachen“**: Der Spieler erwacht desorientiert auf der beschädigten Orbitalstation *Aegis-7*, begleitet vom Geist **William**. Durch das Erkunden zufällig bestückter Stations-Sektoren werden Rohstoffe gesammelt, defekte Drohnen bekämpft und über das **Herstellungssystem** die einzelnen Schiffsmodule gebaut, um das Raumschiff zu reparieren.
  3. **Herstellungssystem (Werkbank & Mythische Schmiede)**:
     - **Verbrauchsgüter**: Heiltränke (Leicht, Stark, Äther-Elixier), Schild-Booster, Status-Gegengifte und Raumschiff-Treibstoff.
     - **Schiffs- & Ausrüstungsbau**: Modul-Bau für den Prolog, Rüstungen (Helm, Brust, Arme, Beine, Artefakt) in Stufen von Gewöhnlich bis Legendär/Mythisch.
     - **Mythische Waffenschmiede**: Seltene Baupläne kombinieren exotische Planeten-Rohstoffe zu mythischen Waffen mit einzigartigen passiven und aktiven **Elementar-Besonderheiten** (Solar, Arkus, Leere, Stasis).
  4. **Die Letzte Stadt (Zentraler Hub)**: Klassenlehrer-Akademie, Marktplatz (Waffen, Rüstungen, Baupläne, Rohstoff-Verkauf für Astral-Mark), Spieler-Handelsplatz, Chat, Forum, Quest-Terminal und globale Rangliste.
  5. **Unendliches Prozedurales Universum & Rundenkampf**: Unbegrenzt skalierende Sternensysteme (Stufe 1 bis ∞), Lebensformen, Umweltkatastrophen und taktischer Kampfsimulator mit Waffentechniken pro Waffe, Skills und Heiltränken aus eigener Herstellung.

---

### 2. Benutzererfahrung & Visuelles Design

- **Nutzerfluss vom Start bis ins Endgame**:
  ```
  [Titelbildschirm & Lokale Registrierung / Anmeldung]
          │
          ▼ (Neuer Charakter)
  [Prolog: Erwachen auf Station Aegis-7]
    • Geist William begleitet den Spieler durch zerstörte Sektoren
    • Zufällige Rohstoffe bergen & Drohnen im Rundenkampf besiegen
    • Schiffsmodule im Herstellungssystem bauen -> Raumschiff reparieren
          │
          ▼ (Flug zur Letzten Stadt)
  [Die Letzte Stadt – Zentraler Hub]
    ├─► Werkbank & Mythische Schmiede (Heiltränke, Treibstoff, Rüstungen, Mythische Waffen)
    ├─► Klassenlehrer (Skills & Waffentechniken erlernen)
    ├─► Marktplatz & Handelsplatz (100+ Waffen kaufen, Rohstoffe verkaufen, Spieler-Handel)
    ├─► Chat, Forum, Quests & Rangliste
    └─► Sternenkarte ──► [Unendliches Universum (Stufe 1 bis ∞)]
                            • Sternsysteme & Planeten wählen (Treibstoffverbrauch)
                            • Lebensformen, Katastrophen & seltene Rohstoffe
                            • Kampfsimulator (Arsenal, Waffentechniken, Skills, Heiltränke)
  ```

- **Visuelle Identität & Thema (Destiny-2-inspiriertes Sci-Fi-Fantasy)**:
  - *Ästhetische Ausrichtung*: Monumentale Raumfahrt-Mythologie mit tiefem Weltraum-Obsidian, klaren geometrischen Haarlinien und gezielten Licht-Gold- sowie Elementar-Akzenten.
  - *Farbpalette (60-30-10-Verteilung)*:
    - 60 % tiefer Obsidian-Schiefer (`#0B0E14` / `#111622`).
    - 30 % strukturierte Metall- und HUD-Flächen (`#181F2E` / `#222B3E`) mit feinen `1px`-Haarlinien.
    - 10 % Licht-Gold (`#E2B659`) und Astral-Weiß (`#F4F6FA`) für primäre Aktionen und Fokus-Zustände.
  - *Typografie*: `Cinzel` für epische Titel und Planeten-/Bossnamen, `Plus Jakarta Sans` für UI-Texte und `JetBrains Mono` (`tabular-nums`) für Schadenszahlen, Astral-Mark, Rohstoffmengen und Statistiken.
  - *Illustrierte Schauplätze & Audio*: Eigens generierte Sci-Fi-Fantasy-Szenen (Raumstation, Letzte Stadt, Kampfarena, Geist William, Sternenkarte, Schmiede) sowie prozedurale Web-Audio-Effekte mit Stummschalter.

---

### 3. Wichtige Produktentscheidungen & Abwägungen

- **Entscheidung 1: Eigenständiger Express-Server mit lokaler Datei-Datenbank**
  - *Gewählter Ansatz*: Ein Node.js/Express-Backend speichert Benutzerkonten, Profile, Inventare, Rezepte, Rangliste, Chat, Forum und Handelsplatz atomar in lokalen Datenbank-Dateien auf dem Server (direkt auf jedem Hetzner-Server lauffähig).
  - *Warum*: Keine Abhängigkeit von Google-Konten oder externer Cloud; volle Kontrolle über Server-Dateien.

- **Entscheidung 2: Durchgängige Verzahnung von Erkundung, Rohstoffen und Herstellung**
  - *Gewählter Ansatz*: Jede gefundene Ressource besitzt sowohl einen wirtschaftlichen Wert (Verkauf für Astral-Mark auf dem Markt/Handelsplatz) als auch einen direkten Nutzen in der Schmiede (Prolog-Schiffsmodule, Treibstoff, Heiltränke, Rüstungs-Upgrades und mythische Elementar-Waffen).
  - *Warum*: Schafft einen echten spielerischen Kreislauf zwischen Erkundung, Kampf, Handwerk und Wirtschaft.

- **Entscheidung 3: Unendliche Universums-Tiefe & 120+ Waffen**
  - *Gewählter Ansatz*: Deterministischer Prozedural-Generator für unbegrenzte Stufen (1 bis ∞) samt Lebensformen und Umweltkatastrophen, kombiniert mit einem Katalog aus über 100 Waffen inklusive herstellbarer mythischer Waffen mit besonderen Elementar-Fähigkeiten.
  - *Warum*: Sichert langfristige Progression und echte Taktikvielfalt ohne künstliche Stufen- oder Slot-Grenzen.

---

### 4. Technische Architektur & Datenstrategie *(Technische Referenz)*

- **Systemarchitektur**:
  ```
  ┌─────────────────────────────────────────────────────────────────────┐
  │                 Browser-Client (React + Tailwind CSS)               │
  │  • Titelbildschirm & Lokale Registrierung / Anmeldung               │
  │  • Prolog „Erwachen“ (Station Aegis-7, Geist William, Modul-Bau)    │
  │  • Letzte Stadt (Schmiede, Lehrer, Markt, Handel, Chat, Forum)      │
  │  • Unendliche Sternenkarte & Illustrierter Runden-Kampfsimulator    │
  └───────────────────────────────┬─────────────────────────────────────┘
                                  │ REST-API (/api/*) + Session-Cookie
                                  ▼
  ┌─────────────────────────────────────────────────────────────────────┐
  │          Node.js / Express Server (Hetzner-ready, Port 3000)        │
  │  • Auth-Dienst (scrypt-Passwort-Hashing & signierte Session-Cookies)│
  │  • Spiel-, Crafting- & Wirtschafts-Endpunkte (Profil, Markt, Handel)│
  │  • Sozial-Endpunkte (Chat, Forum, Globale Rangliste)                │
  └───────────────────────────────┬─────────────────────────────────────┘
                                  │ Atomare Schreib-Queue
                                  ▼
  ┌─────────────────────────────────────────────────────────────────────┐
  │               Lokale Server-Datenbank (Dateisystem)                 │
  │  • Konten-Datei (Benutzername, Passwort-Hash, Salt, Spieler-ID)     │
  │  • Profile-Datei (Arsenal, Tränke, Rohstoffe, Rezepte, Stats)       │
  │  • Markt-, Chat-, Forum- & Ranglisten-Dateien                       │
  └─────────────────────────────────────────────────────────────────────┘
  ```

- **Sicherheitsmaßnahmen (Serverseitig)**:
  - Passwörter werden mit individuellem Zufalls-Salt per `scrypt` auf dem Server gehasht und per konstantem Zeitvergleich geprüft.
  - Sitzungen nutzen kryptografisch signierte `HttpOnly`-Cookies samt Herkunftsprüfung bei schreibenden Anfragen; geheime Schlüssel bleiben ausschließlich auf dem Server.
  - Alle Benutzereingaben, Crafting-Anforderungen, Markt-Transaktionen und Spielstand-Mutationen werden am Server auf Typ, Grenzwerte und Eigentümerschaft geprüft.

- **Datenmodell & Kernabläufe**:
  - **Konto & Profil**: Benutzername, Rufzeichen, Astral-Mark, Treibstoff, Heiltränke/Verbrauchsgüter, Licht-Level, Level, EP, Prolog-Status (gebaute Schiffsmodule), ausgerüstete Rüstung, freigeschaltete Waffen (120+ Katalog inklusive mythischer Unikate), Rohstoffe, gelernte Rezepte & Skills, Quests und Statistiken.
  - **Herstellungssystem**: Rezepte prüfen benötigte Rohstoffe, Crafting-Stufe/Freischaltung und erzeugen verifizierte Schiffsmodule, Tränke, Treibstoff, Rüstungen oder mythische Waffen mit einzigartigen Elementar-Effekten.
  - **Prozedurales Universum & Kampf**: Koordinaten + beliebige Tiefenstufe (1 bis ∞) erzeugen Sternsystem, Planet, Lebensform-Fraktion, Umweltkatastrophe und Gegner; Rundenkämpfe berechnen Waffentechniken, mythische Waffen-Effekte, Elementar-Skills, eingesetzte Heiltränke und Beute-Drops.
