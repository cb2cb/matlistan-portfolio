# Loop 4 – ändringar (App Builder, 2026-11-26)

Inte commitat eller pushat. `node test.mjs` är grönt. I headless Chrome (390×844, låtsas-Supabase) är ett nytt loop 4-skript med 25 kontroller grönt, och inga JS-fel syns. Även loop 3-skriptet (`run3.mjs`) är fortfarande grönt. Skriptet (`run4.mjs`), den utökade låtsas-Supabase (`mock-sb.js`, nu med fördröjning, hängande skrivningar och 23505 på medlemmar) och skärmbilderna (`l4-*.png`) ligger i App Builders scratchpad. Kapplöpningstestet är också kört mot koden utan spärren och slog då larm, så det testar rätt sak.

## Per punkt

1. **Spärr mot dubbeltryck**
   - `Lists.create` har en `useRef`-spärr. Den släpps bara vid fel, eftersom man byter skärm när det lyckas. Samma spärr täcker den automatiska första listan, så två `load()` (start och `online`) ger en lista, inte två. Testat: tre snabba Skapa ger en lista, och två `online` under start ger en lista.
   - `ShareSheet.invite` har en `useRef`-spärr och "Bjud in" är avstängd medan inbjudan skickas. Spärren släpps i `finally`. Svarar servern 23505 (medlemmen finns redan) blir det "Hen är redan med i listan", inget fel och inget nytt mejl. Testat: två snabba tryck ger en insert och inget felmeddelande.
   - Smått: `autofocus` blev `autoFocus` (React ignorerade det), och `.link` (Logga ut, Radera listan) har `min-height:44px`.
2. **Kapplöpning**
   - `ListView` skickar sina ändringar via `write()`, som räknar dem: `ver` ökar när en ändring startar och när den svarar, och `inflight` räknar dem som inte har svarat. Ett svar från `load()` skriver bara över varorna om inget har hänt under tiden. Annars behålls de lokala varorna, och `load()` körs igen när den sista ändringen har svarat. En räknare (`seq`) gör att bara den senaste `load()` räknas. Listans namn och medlemmar uppdateras alltid.
   - **Töm korgen → Ångra** lägger bara tillbaka varor som inte redan står på listan, en i taget. En dubblett hos servern (23505) stoppar bara just den varan, och sedan körs `load()`. Testat: Laxfilé tillagd igen före Ångra står en gång, och Bananer kommer tillbaka.
   - `flush()` visar inte längre "Något gick fel" för en köad insert som ger 23505.
3. **Nätet**
   - `sw.js`: om egna filer inte har svarat på 4 s används cachen. Saknas filen i cachen väntar vi vidare på nätet. Testat: om servern aldrig svarar startar appen på 8,3 s (sidan och `logic.js` väntar 4 s var).
   - `sw.js` förcachar esm.sh-modulerna vid `install`. Den läser importmap ur `./` och följer modulernas `import "/…"` (cirka 70 filer). Ett fel där stoppar inte installationen. Testat: React, react-dom och Vaul ligger i cachen efter första besöket. Om servern är nere startar appen från cachen.
   - `runOp` räknar en förfrågan som inte har svarat efter 8 s som ett nätfel, så ändringen hamnar i kön. Därför fastnar inte heller `flush()`. Om den första förfrågan ändå kommer fram är det ofarligt att skicka igen: update och delete går att köra två gånger, och en dubbel insert ger 23505, som hoppas över. Testat: en hängande avbockning hamnar i kön efter 8 s och skickas när nätet kommer tillbaka.
   - `CACHE` heter nu `matlistan-v2`.
4. **Mina listor**
   - Varje kort har en pastellbricka med listans första bokstav. Färgen kommer från `CATS` i tur och ordning, och ingen ny CSS-klass behövs.
   - Avatarer visas bara när listan har fler än en medlem. En lista där allt är avbockat visar ett grönt "Klart", och en tom lista visar ingenting.
   - "+ Ny lista" är grön (`--green-dark`, 800).
   - `.lcard span` blev `.lcard>span`. Den gamla regeln gjorde avatarernas initialer grå i stället för vita.
   - Utan listor visas Kassen och "Vad ska ni handla?", med samma block som den tomma listan.

## Inte testat

- **Riktig Supabase.** Det gäller 23505 från `members` (primärnyckeln antas ge den koden), hur supabase-js beter sig när en förfrågan hänger, och om förfrågan faktiskt avbryts efter 8 s. Den gör inte det: vi slutar bara vänta.
- **Förcachen på riktig esm.sh med en riktig telefons User-Agent.** Svaren varierar med `Vary: User-Agent`. Det fungerade i headless Chrome, men en annan webbläsare kan få andra filer.
- **Svag täckning på riktigt.** Där tar kallstarten fortfarande upp till cirka 8 s, eftersom varje egen fil väntar 4 s.
- **Två personer samtidigt med riktig realtid.** Kapplöpningen är testad med fördröjda svar i låtsas-Supabase.
- **Dubbeltryck på Lämna och Radera listan.** Det har ingen spärr. Skadan är bara att `onDeleted` körs två gånger.
- **Fel 7 och 8** från testanvändarna (utloggning utan nät, titeln skrivs över medan man skriver) är inte åtgärdade.

## Förslag till lärdomar (app-builder/CLAUDE.md)

1. **Varje knapp som skickar något till servern behöver en spärr från början:** en `useRef`-flagga och `disabled`. Två tryck och Enter plus tryck är det vanligaste sättet att få dubbla rader.
2. **En hämtning får bara skriva över lokalt tillstånd om inget har ändrats medan den pågick.** Räkna egna ändringar (startade och obesvarade), jämför när svaret kommer och hämta igen när det har blivit lugnt.
3. **Ett nätanrop utan tidsstopp är ett nätfel som aldrig rapporteras.** Lägg ett tidsstopp (`Promise.race`) på varje skrivning och på nät-först i service workern, och gör omsändningen ofarlig (idempotent, eller hoppa över 23505).
