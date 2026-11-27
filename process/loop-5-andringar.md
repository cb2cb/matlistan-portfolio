# Loop 5 – ändringar (App Builder, 2026-11-26, sista loopen)

Inte commitat eller pushat. `node test.mjs` är grönt (nu även offline-kön). I headless Chrome (390×844, låtsas-Supabase) är `run.mjs`, `run3.mjs`, `run4.mjs` och det nya `run5.mjs` (13 kontroller) gröna, och inga JS-fel syns. `run4b.mjs` var ett felsökningsskript från loop 4: det rensar `lastList` och väntar sedan på en lista som aldrig öppnas, så det fallerar av sig självt och räknas inte. Skripten och låtsas-Supabase (`mock-sb.js`, nu med `abortSignal` och `signOut` som svarar) ligger i App Builders scratchpad.

**Rader:** `index.html` 660 → 675 (+15). `sw.js` 52 → 34 (−18). `logic.js` 88 → 94, `test.mjs` 63 → 72 (nytt test för kön).
Förenklingarna tog bort ungefär 25 rader i `index.html`. De nya funktionerna i punkt 4 (bakåt, utloggning utan nät, rubriken) lade till ungefär 40, därför blev filen ändå lite längre.

## Per punkt

1. **Bara appens filer är publika.** Ny fil `_redirects` (Cloudflare Pages läser den själv, inget behöver ändras i dashboarden). `/granskning/*`, `/CLAUDE.md`, `/schema.sql`, `/rls-test.sql`, `/test.mjs` och mockup- och ikonsidorna skickas till `/` med 302. Mockup- och ikonsidorna står både med och utan `.html`, eftersom Pages också svarar på `/mockups`. Enligt Cloudflares dokumentation gäller en regel i `_redirects` även när det finns en fil med samma namn, och själva `_redirects` publiceras inte.
2. **sw.js.** Bara själva appen (`/`) sparas som startsida. Andra sidor på samma adress går fortfarande via nätet men sparas inte. `crawl` och `precacheCdn` är borttagna. I stället sparar `index.html` de esm.sh-filer som sidan faktiskt laddade (`performance.getEntriesByType('resource')`) när service workern är klar. Cachen heter `matlistan-v3`. Namnet står i både `sw.js` och `index.html`, och en kommentar vid importmap säger att båda ska bytas.
3. **Förenklingar (funktionen är densamma).** `applyQ` ligger nu i `logic.js` och tar kön som argument. `Loader`, `Cheer` och `Confirm` ersätter 3 + 3 + 2 kopior. `busy`-refen i inbjudan är borta (knappen är avstängd, och två riktiga klick direkt efter varandra ger en insert, testat). `open`-aliaset är borta, `clearBasket` använder `done` direkt, `buzz(12)` i drag, `bgs.length` i stället för `11`, `\bfrysta` och det döda `bönor` i skafferi är borta, och testtabellerna är en enda tabell. `cache:<id>` raderas när man lämnar eller raderar en lista.
   - **Avbrott på riktigt:** `runOp` använder `.abortSignal(AbortSignal.timeout(8000))` i stället för `Promise.race`. Felet från postgrest-js blir `TimeoutError: signal timed out` (kontrollerat i källkoden på esm.sh), och regexen i `offline()` räknar `abort` och `timeout` som nätfel. Testat: den hängande förfrågan avbryts (en gång), ändringen köas och skickas när nätet är tillbaka.
   - **Inte gjort: fynd 7** (kön ersätter `ver`/`inflight`/`stale`). Då skickas alla ändringar en i taget genom kön, så "Sortera efter kategori" blir långsammare, och felen måste skickas tillbaka till den som skickade. Det är inte samma funktion, och skyddet fungerar idag.
4. **De sista bristerna.**
   - **Bakåt på Android:** en öppen lista lägger ett steg i historiken (`pushState`). Bakåt (`popstate`) går till Mina listor. Pilen anropar `history.back()`, så historiken växer inte. Testat: start direkt i senaste listan och bakåt ger Mina listor, och två varv med pilen ger samma `history.length`.
   - **Utloggning utan nät:** jag läste källkoden till supabase-js 2.45.4. Den frågar servern även med `scope: 'local'` och behåller sessionen om servern inte svarar. Därför: `signOut({ scope: 'local' })`, och om det ger fel tar vi bort sessionen ur `localStorage` själva och laddar om sidan (det fungerar utan nät via service workern). Cache och kö rensas efter anropet, inte före. Testat: utan nät försvinner token och sparade listor och sidan startar om. Med nät sker ingen omstart.
   - **Rubriken:** byter någon annan namn medan man skriver, behålls ens egen text. Har man bara satt markören i rubriken utan att ändra något, visas det nya namnet, och blur skriver inte tillbaka det gamla (det felet fanns i min första version och hittades i granskningen). Testat i alla tre fallen.
   - **Kontrast:** "Klart" och "+ Ny lista" har `#367d00` (5,1:1). `--green-dark` är orörd.
5. **Test för offline-kön** i `test.mjs`: insert (bara för rätt lista, ingen dubblett), delete, två update i rad (den sista vinner), tom kö, och att serverns lista inte ändras.

## Inte testat

- **`_redirects` på riktiga Cloudflare.** Det syns först efter push. Kolla då att `https://matlistan.pages.dev/granskning/testanvandare.md` och `/mockups` går till appen.
- **Riktig supabase-js och riktig Supabase.** Avbrottet och utloggningen utan nät är testade mot låtsas-Supabase, som efterliknar felformatet från källkoden.
- **Bakåtgesten på en riktig Android** (test 15 i UX-filen) och bakåt när rutan "Ändra vara" är öppen (då stängs listan, inte rutan).
- **Förcachen från `performance`** i en riktig mobil webbläsare. Den fungerade i headless Chrome (72 moduler). Om en fil inte går att hämta sparas ingenting den gången (`addAll` är allt eller inget), men det försöks igen vid nästa start.
- **Utloggning vid svag täckning** (servern svarar inte alls): `signOut` har inget tidsstopp, så "Logga ut" kan dröja tills webbläsaren ger upp.

## Förslag till lärdomar (app-builder/CLAUDE.md)

1. **Läs bibliotekets källkod innan du litar på en inställning.** `signOut({ scope: 'local' })` låter som "bara här", men supabase-js frågar ändå servern och loggar inte ut utan nät. En `curl` mot esm.sh och en `grep` tog två minuter.
2. **Ett statiskt webbhotell publicerar hela repot.** Lägg `_redirects` (Cloudflare Pages) eller en egen utdatamapp från början, så att anteckningar, mockuper och sql inte blir publika.
3. **En `setState(fn)` kör sin funktion senare.** Läs refar och `document.activeElement` innan anropet, inte inne i funktionen. Annars jämför den med värden som redan har ändrats.
