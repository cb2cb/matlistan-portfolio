# Loop 5 – Ponytail-granskning (kod)

Granskat: `index.html`, `logic.js`, `sw.js`, `test.mjs` (och `schema.sql` som stöd). Inget är ändrat. `node test.mjs` går igenom.

**Vad appen gör:** En gemensam matlista för par och familjer. React i en enda HTML-fil, Supabase för inloggning, data och realtid, och en service worker (ett skript i webbläsaren som sparar filer så att appen startar utan nät). Ändringar som görs utan nät läggs i en kö i `localStorage` och skickas när nätet kommer tillbaka.

**Last jag antog:** några tiotal hushåll, 2–5 personer per lista, under 100 varor per lista. Det mesta som är "fel för många användare" spelar ingen roll här, och är inte med.

---

## Måste fixas

### 1. Service workern kan spara fel sida som appens startsida (`sw.js:45`)
- **Vad det är:** Vid varje sidbesök sparas sidan i cachen under namnet `./`, så att appen kan starta utan nät.
- **Problem:** Det gäller *alla* sidor, inte bara appen. `mockups.html`, `ikoner.html` och `mockups-figurer.html` ligger ute på matlistan.pages.dev (jag kollade: `/mockups` svarar). Öppnar du `/mockups` en gång ersätts appen i cachen av mockup-sidan. Nästa gång du startar appen utan nät, eller när servern är långsammare än 4 s, får du mockup-sidan.
- **Fix:** Spara som `./` bara när adressen är själva appen:
  `const key = req.mode === 'navigate' ? (url.pathname === '/' ? './' : null) : req;` och hoppa över `put` när `key` är `null`. Ungefär 1 rad ändrad, 0 rader netto.
- **Om vi låter bli:** Den som har tittat på mockuperna (troligen du själv) får fel sida i butiken utan täckning.

## Bör fixas

### 2. Granskningsfilerna ligger publikt på nätet (hela repot publiceras)
- **Vad det är:** Cloudflare Pages publicerar hela repot, inte bara appens filer.
- **Problem:** `https://matlistan.pages.dev/granskning/testanvandare.md` svarar 200. Det gäller alla loopfiler, skärmbilderna, `schema.sql`, `rls-test.sql` och mockuperna. Inget är hemligt (nyckeln i `index.html` är den publika), men skärmbilder och anteckningar ska inte vara öppna för alla. Det orsakar också fynd 1.
- **Fix:** Låt Cloudflare bara publicera appen. Byggkommando: `mkdir dist && cp index.html logic.js sw.js icons.svg manifest.webmanifest icon-192.png icon-512.png dist/`, utdatamapp `dist`. Ingen kod ändras.
- **Om vi låter bli:** Vem som helst kan läsa projektets anteckningar och se skärmbilderna.

### 3. En förfrågan som "ger upp" efter 8 s fortsätter ändå i bakgrunden (`index.html:157-161`)
- **Vad det är:** `runOp` låter varje ändring tävla mot en 8-sekunderstimer. Vinner timern räknas det som nätfel och ändringen köas.
- **Problem:** Den första förfrågan avbryts aldrig. Exempel med svag täckning: du bockar av Mjölk (hänger), ångrar direkt (köas efter). Kön skickar "av" och sedan "på". Sedan kommer den hängande "av"-förfrågan fram till sist. Mjölk står som avbockad hos servern fast du ser den som kvar. Timern på 8 s städas inte heller bort.
- **Fix:** Avbryt på riktigt: lägg `.abortSignal(AbortSignal.timeout(8000))` på de tre anropen och ta bort `Promise.race` och timern. Lägg till `|abort|timed? ?out` i regexen i `offline()` (rad 148) så att avbrottet räknas som nätfel. Sparar ca 1 rad. (Kolla felmeddelandet en gång i webbläsaren innan du litar på regexen.)
- **Om vi låter bli:** Ovanligt, men när det händer visar två telefoner olika saker tills nästa omladdning.

### 4. Utloggning utan nät rensar listan men loggar kanske inte ut (`index.html:183-186`)
- **Vad det är:** `signOut` tar bort sparade listor och kö, och anropar sedan `sb.auth.signOut()`.
- **Problem:** Resultatet av `sb.auth.signOut()` läses aldrig. I supabase-js v2 tas den lokala sessionen bort först när servern har svarat, utom vid vissa felkoder. Utan nät kan man därför bli kvar inloggad utan att något syns, medan listorna är rensade. (Jag har läst mig till det, inte kört det.)
- **Fix:** `sb.auth.signOut({ scope: 'local' })`, eller kontrollera `error` och visa `noNet()`. 1 rad.
- **Om vi låter bli:** "Logga ut" i butiken utan täckning gör ingenting synligt, och nästa person på telefonen är fortfarande inloggad som du.

### 5. Kön och `applyQ` saknar test, fast det är där data kan försvinna (`index.html:153-191`)
- **Vad det är:** Kön lägger dina offline-ändringar ovanpå det servern skickar (`applyQ`) och skickar dem i ordning (`flush`).
- **Problem:** Det är den riskablaste logiken i appen, och den kan inte testas eftersom den ligger inne i `index.html`. Går `applyQ` sönder kan köade ändringar skrivas över av serverns svar utan att någon märker det.
- **Fix:** Flytta `applyQ` till `logic.js` och låt den ta kön som argument: `applyQ(items, listId, q)`. Lägg till 3–4 `assert` i `test.mjs` (insert, delete, update, och insert för en annan lista). Ca +6 rader test, 0 i appen.
- **Om vi låter bli:** Nästa ändring i kön testas bara för hand, i butiken.

### 6. Förcachningen av ~70 esm.sh-moduler kan bytas mot en enklare variant (`sw.js:7-22`, `27`)
- **Vad det är:** Vid installationen hämtar service workern sidan igen, letar fram esm.sh-adresserna i importmappen och följer sedan varje `import "/…"` med en regex, i flera led.
- **Problem:** Det är 16 rader som gissar vad webbläsaren kommer att ladda. Webbläsaren vet det redan: allt som sidan faktiskt laddade står i `performance.getEntriesByType('resource')`. Regexen kan också missa en import med en annan form, och då startar appen inte utan nät.
- **Fix:** Ta bort `crawl` och `precacheCdn`. Skriv i stället i `index.html`, efter registreringen:
  `navigator.serviceWorker?.ready.then(() => caches.open('matlistan-v2').then((c) => c.addAll(performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.startsWith('https://esm.sh/')))).catch(() => {}));`
  Filerna kommer från webbläsarens egen cache, så inget laddas ner två gånger. Samma funktion: appen startar utan nät efter första besöket. **Sparar ca 14 rader i sw.js, +2 i index.html.**
- **Om vi låter bli:** Fungerar idag, men är den svåraste koden att förstå och felsöka i hela appen.

### 7. Kapplöpningsskyddet `ver`/`inflight`/`stale` kan ersättas av kön (`index.html:310-317`, `333-335`)
- **Vad det är:** Fyra räknare ser till att ett gammalt svar från `load()` inte skriver över en ändring som just gjordes.
- **Problem:** Det finns redan en mekanism för exakt det: `applyQ` lägger köade ändringar ovanpå serverns svar. Det som saknas är bara att ändringar *på väg* inte står i kön. Två system löser alltså samma problem.
- **Fix:** Låt `send` alltid lägga ändringen i kön först och ta bort den när servern har svarat (eller låt `flush` göra allt). Då täcker `applyQ` även pågående ändringar, och `write`, `ver`, `inflight` och `stale` kan tas bort. `seq` behålls. Kräver att `flush` lämnar tillbaka felet till den som skickade (behövs för dubblett-blinket i `add` och för att få tillbaka texten i fältet). **Sparar ca 8 rader netto.** Gör den efter fynd 5, så att testet finns först.
- **Om vi låter bli:** Inget fel idag, men två system som måste ändras tillsammans.

### 8. Tre nästan likadana block (`index.html:209, 267, 439`; `274, 451, 453`; `284-287, 645-648`)
- **Vad det är:** Laddningsskärmen finns tre gånger, "Vad ska ni handla?"/"Allt i korgen!"-bilden tre gånger och bekräftelserutan två gånger.
- **Problem:** Ändrar man en måste man komma ihåg de andra.
- **Fix:** Tre små komponenter: `Loader`, `Cheer({ text })` och `Confirm({ text, ok, onOk, onCancel })`. **Sparar ca 6 rader.**
- **Om vi låter bli:** Kopiorna glider isär vid nästa designändring.

### 9. Dubbelspärren i inbjudan (`index.html:614-616, 620, 622, 630`)
- **Vad det är:** Inbjudan har både en ref (`busy`) och ett state (`sending`) mot dubbeltryck.
- **Problem:** `disabled=${sending}` räcker. React 18 ritar om direkt efter ett klick, så ett andra tryck träffar en avstängd knapp, och Enter i fältet skickar inte formuläret när knappen är avstängd. (Spärren i `Lists.create` ska vara kvar. Den skyddar också mot att `load()` skapar två listor.)
- **Fix:** Ta bort `busy` och de två raderna som läser och sätter den. **Sparar ca 3 rader.**
- **Om vi låter bli:** Ingen skada, bara en sak extra att läsa.

## Bra att ha

### 10. Små rader som kan bort (`index.html:207, 423, 501`)
- **Vad det är:** `const open = setListId;` är bara ett annat namn. `clearBasket` kopierar varje vara fält för fält, fast varorna redan har exakt de fälten. `DragList` anropar `navigator.vibrate` direkt, fast `buzz()` finns.
- **Fix:** Använd `setListId` direkt, skriv `const gone = done;` och `buzz(12)`. **Sparar ca 2 rader.**
- **Om vi låter bli:** Inget går sönder.

### 11. Fast siffra för antalet kategorier (`index.html:278`)
- **Vad det är:** Bokstavsbrickan på "Mina listor" väljer färg med `Object.values(CATS)[i % 11]`.
- **Problem:** 11 är antalet kategorier idag. Tar man bort en blir brickan `undefined` (ingen färg).
- **Fix:** `const bgs = Object.values(CATS); … bgs[i % bgs.length].bg`. 0 rader.
- **Om vi låter bli:** Ett fel som väntar på nästa kategoriändring.

### 12. Döda ord i `logic.js` (`logic.js:21, 27, 55`)
- **Vad det är:** Ordlistan som gissar kategori.
- **Problem:** `lök` står två gånger i `gront`. `bönor` står i både `gront` och `skafferi`, men vid lika vinner den som kommer först, så skafferi-ordet används aldrig. `\bfrysta` i regexen behövs inte, eftersom `\bfryst` redan träffar "frysta".
- **Fix:** Stryk dubbletterna och bestäm var `bönor` ska höra hemma (konserverade bönor är oftast skafferi). Regexen blir `/\bfryst/`. 0 rader.
- **Om vi låter bli:** Den som lägger till ord tror att `bönor` blir skafferi.

### 13. Testtabellerna kan slås ihop (`test.mjs:12-34`)
- **Vad det är:** Tre `for`-loopar, en per förbättringsloop, som gör exakt samma sak.
- **Fix:** En tabell och en loop. Loopnumren kan stå som kommentarer. **Sparar ca 4 rader.**
- **Om vi låter bli:** Varje ny loop lägger till en loop till.

### 14. Saker som bara växer (`index.html:307`, `sw.js:4`)
- **Vad det är:** `cache:<listans id>` i `localStorage`, och cachen `matlistan-v2`.
- **Problem:** Raderar eller lämnar man en lista blir dess `cache:`-post kvar tills man loggar ut. Byter man version i importmappen ligger de gamla esm.sh-filerna kvar i cachen för alltid, eftersom namnet `matlistan-v2` aldrig byts.
- **Fix:** `localStorage.removeItem('cache:' + list.id)` i `leave`. Byt till `matlistan-v3` varje gång importmappen ändras (skriv det som en kommentar vid importmappen). 2 rader.
- **Om vi låter bli:** Några hundra kB extra per år. Ingen märker det.

Utelämnat: 3 småsaker (ett ohanterat avslag i service workerns 4-sekundersgren, att `iconFor` söker igenom hela ordlistan vid varje omritning under drag, att `pos` blir för exakt efter ~50 drag till exakt samma lucka). Inget av det märks vid den här lasten.

### Behåll (ser stort ut men gör nytta)
- 4-sekundersgränsen i `sw.js:46-48`: det är den som gör att appen startar med svag täckning.
- `seq` i `load()`, spärren i `Lists.create`, `hadList` och offline-fallbacken för sessionen (rad 199): varje del har ett konkret fall den skyddar mot.
- Sonner och Vaul: Vaul ger dra-för-att-stänga på rutorna. Att byta mot `<dialog>` gör den funktionen sämre.

---

**Omdöme:** I stort sett frisk kod. Fixa först fynd 1 (fel startsida offline) och fynd 2 (publika filer). Det är samma ändring hos Cloudflare plus en rad i `sw.js`.

**Smalare kod:** −40 rader möjligt (fynd 6–10 och 13), −0 beroenden. Plus ca +6 rader test (fynd 5).

**Inte kontrollerat:** Jag har inte kört appen, offlineläget eller service workern i en webbläsare. Fynd 3 och 4 bygger på hur supabase-js fungerar enligt min läsning. Utanför uppdraget, men värt att veta: i `schema.sql` får varje medlem ta bort *vilken* medlem som helst, även den som äger listan (`members_delete`). Gör någon det via API:t ser ägaren listan men inga varor. Realtidsprenumerationen på DELETE är ofiltrerad (rad 345), så varje klient får id:n på raderade varor från alla listor. Det är bara id:n och spelar ingen roll vid den här lasten.
