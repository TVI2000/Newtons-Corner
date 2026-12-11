# Newton's Corner

Een website met natuurkundespellen, gemaakt voor ons profielwerkstuk. Spellen kunnen gewone browsergames zijn of Unity-spellen (WebGL). De site staat gratis op GitHub Pages. Nieuwe spellen voeg je toe op de pagina **Beheer** van de site zelf.

## De site online zetten (eenmalig, ongeveer 10 minuten)

### 1. Maak een GitHub-account
Ga naar [github.com](https://github.com) en maak een gratis account. Je gebruikersnaam komt in de link van je site, dus kies hem met zorg.

### 2. Maak een repository
1. Klik rechtsboven op **+** en dan op **New repository**.
2. Noem hem `newtons-corner`.
3. Kies **Public**. Met een gratis account werkt GitHub Pages alleen met openbare repositories.
4. Klik op **Create repository**.

### 3. Zet de bestanden erin
1. Pak de zip uit die je van ons kreeg. Je krijgt een map `newtons-corner`.
2. Klik in je nieuwe repository op de link **uploading an existing file**.
3. Open de map `newtons-corner` op je computer, selecteer **alles wat erin staat** (dus niet de map zelf) en sleep het naar GitHub. De map `assets` en de map `games` moeten mee.
4. Klik onderaan op **Commit changes**.

Controle: in je repository moet `index.html` meteen bovenaan staan, niet in een submap.

### 4. Zet GitHub Pages aan
1. Ga in je repository naar **Settings → Pages**.
2. Kies bij **Source**: **Deploy from a branch**.
3. Kies bij **Branch**: `main` en `/ (root)`. Klik op **Save**.
4. Wacht één à twee minuten en ververs de pagina. Bovenaan verschijnt de link van je site, bijvoorbeeld `https://jouwnaam.github.io/newtons-corner/`.

### 5. Maak een sleutel voor de beheerpagina
1. Ga naar **Settings** van je account (rechtsboven je profielfoto) → **Developer settings → Personal access tokens → Fine-grained tokens**.
2. Klik op **Generate new token**. Geef hem een naam en kies hoe lang hij geldig is.
3. Kies bij **Repository access**: **Only select repositories** en selecteer `newtons-corner`.
4. Zet bij **Permissions → Repository permissions** de optie **Contents** op **Read and write**.
5. Klik op **Generate token** en kopieer de sleutel. Je ziet hem maar één keer.

### 6. Verbind de beheerpagina
1. Open `https://jouwnaam.github.io/newtons-corner/beheer.html`.
2. Je gebruikersnaam en de repository zijn meestal al ingevuld. Plak je sleutel en klik op **Verbinden en testen**.
3. Vul bij **Site** jullie namen en school in.

Klaar! Elke teamgenoot kan zo een eigen sleutel maken. Geef ze dan toegang tot de repository via **Settings → Collaborators**.

## Een spel toevoegen
1. Ga naar **Beheer → Spel toevoegen**.
2. Sleep de zip van je spel in het vak. In de zip moet een `index.html` staan. Andere bestanden (scripts, plaatjes, geluid) mogen in mappen staan, zolang de verwijzingen in je spel relatief zijn, zoals `js/spel.js` en niet `/js/spel.js`.
3. Vul de titel en de korte zin in. De rest is niet verplicht, maar maakt de pagina van je spel wel mooier.
4. Klik op **Proefspelen** om te testen en daarna op **Publiceren**.

Na ongeveer een minuut staat het spel op de site. De beheerpagina laat zien wanneer het zover is.

Grenzen: maximaal 600 bestanden, 100 MB in totaal en 50 MB per bestand.

### Een Unity-spel (zoals Newton's Ball)
1. Kies in Unity bij **File → Build Settings** het platform **WebGL**.
2. Zet bij **Player Settings → Publishing Settings** de **Compression Format** op **Gzip** en vink **Decompression Fallback** aan. GitHub Pages kan geen Brotli-bestanden (`.br`) goed doorgeven, en zonder Decompression Fallback laadt een Gzip-build niet.
3. Bouw het spel en zip de hele buildmap, met `index.html`, `Build` en `TemplateData`.
4. Upload de zip op de beheerpagina. Proefspelen werkt niet bij Unity-spellen, maar na het publiceren speel je het gewoon op de site.

### Aankondigen wat eraan komt
Bij **Beheer → Site** kun je onder **Binnenkort op de site** spellen aankondigen, bijvoorbeeld `Newton's Ball: Ons spel over krachten en vectoren.` Zodra je een spel met dezelfde titel publiceert, verdwijnt de aankondiging vanzelf.

## Een eigen domeinnaam (optioneel)
Koop een domeinnaam, bijvoorbeeld `newtonscorner.nl`, en vul hem in bij **Settings → Pages → Custom domain**. GitHub legt uit welke instellingen je bij je domeinaanbieder moet doen.

## Zelf de site aanpassen
Alle teksten staan in de HTML-bestanden (`index.html`, `spellen.html`, `over.html`). De vormgeving staat in `assets/site.css`. Je kunt bestanden op GitHub zelf bewerken met het potloodje. Na het opslaan staat de nieuwe versie binnen een minuut online.

## Wat staat waar
| Bestand of map | Wat het is |
| --- | --- |
| `index.html` | Voorpagina |
| `spellen.html` | Overzicht van alle spellen |
| `spel.html` | Pagina waarop je een spel speelt |
| `over.html` | Over het profielwerkstuk en voor docenten |
| `beheer.html` | Spellen toevoegen en beheren |
| `games/games.json` | De lijst met spellen (wordt bijgewerkt door de beheerpagina) |
| `games/<naam>/` | De bestanden van elk spel |
| `site.json` | Onderzoeksvraag, school en team |
| `assets/` | Vormgeving en scripts |
