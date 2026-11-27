# Loop 4 – tio testanvändare (2026-11-26)

Underlag: `index.html`, `logic.js` (körd i node på ca 55 varunamn), `sw.js`, loop 3-filerna och huvudsessionens live-test. `node test.mjs` är grönt. Riktig touch, TalkBack, riktigt offline och riktig Supabase är inte testat, bara läst i koden.

| Person | Betyg 1 → 2 → 3 → 4 | Bäst | Värst | Förslag |
|---|---|---|---|---|
| 1 Sara | 7 → 7 → 7 → 7 | Realtid, listan syns direkt från cachen, tom lista ger "Vad ska ni handla?" med fokus i fältet. | Mejlinloggning oförändrad. Går man på "Skapa" två gånger blir det två listor med samma namn. | Spärra dubbelt skapande (se fel 1). |
| 2 Ahmed | 6 → 8 → 8 → 8 | Sortering, drag med autoscroll, ordlistan täcker hans varor. 40 varor går fort. | "Sortera efter kategori" skickar en förfrågan per flyttad vara (upp till ~40). Ångra lika många. | Inget. |
| 3 Margit | 5 → 7 → 7 → 7 | "Logga ut" frågar nu om något är osparat. Få knappar, stora mål. | Ett för långt tryck (över 0,3 s) på en rad räknas som drag/avbockning, med vibration. Dubbeltryck på "Skapa" ger två listor hon inte förstår. | Spärr mot dubbelt skapande. Inget mer. |
| 4 Linnea | 6 → 6 → 7 → 7 | Grå initial på raden visar vem som la till. Dubblettskydd i klient och databas, även när två lägger till samtidigt (23505 hanteras). | Två listor med samma namn ser likadana ut på "Mina listor" (huvudsessionens fynd). Samma initial hos två personer går inte att skilja åt. | Inget nytt. Löses av att dubbletterna inte uppstår. |
| 5 Jonas | 5 → 7 → 8 → 8 | Hela raden bockar av, stora mål, toast ovanför tangentbordet, haptik bara vid avbockning. | Ett andra tryck inom 350 ms ångrar avbockningen. Det är avsiktligt men en snabb dubbeltryckare får "ingenting hände". | Inget. |
| 6 Fatima | 3 → 4 → 6 → 6 | Rad = Ändra-knapp + checkbox, alla fält har `aria-label`. | Inget nytt för henne, och allt är oprövat med TalkBack. Flytta en vara utan drag går inte (bara sortera-knappen). | Prova med TalkBack innan mer byggs. |
| 7 Erik | 7 → 7 → 7 → 7 | Ingen lösenord, en mejlrad, första listan skapas själv. | Magisk länk. Länken öppnas i mejlappens webbläsare, inte i en installerad app, och sessionen följer inte med. React hämtas från esm.sh vid första start. | Inget. |
| 8 Noor | 5 → 7 → 7 → 8 | Alla kryddor och ostar från loop 3 blir rätt (`timjan`, `curry`, `ricotta`, `tahini`, `gurkmeja`). `äggplanta` är Frukt & grönt. | `ostkaka` blir Bröd (`kaka`), `tvättsvamp` blir Frukt & grönt (`svamp`), `lasagne` blir Övrigt, `krossade tomater` blir Frukt & grönt. Allt går att ändra med ett tryck. | Inget. Sällsynta varor. |
| 9 Oskar | 2 → 3 → 6 → 6 | "Mina listor" har cache och tomt läge i stället för evig spinner. Köade ändringar överlever omstart. | Ett hål kvar: `sw.js` förcachar inte React och Supabase från esm.sh, så kallstart utan nät kräver att appen öppnats minst två gånger online. Dessutom väntar nätet-först på timeout vid svag täckning. | Förcacha esm.sh-adresserna i `install` (se fel 3). |
| 10 Karin och Per | 7 → 8 → 8 → 8 | Avbockning, nya varor och Töm korgen syns hos båda direkt. Avbockning är idempotent, så två som trycker samtidigt krockar inte. | Töm korgen kan ta bort en vara Per just ångrat avbockningen på. Samma pos för två samtidiga nya varor kan ge olika ordning hos dem. | Inget. |

**Snittbetyg: 7,2** (7+8+7+7+8+6+7+8+6+8 = 72). Loop 3: 7,1. Loop 2: 6,4. Loop 1: 5,3. Ökningen är liten: loop 3 stängde offline-hålet i listvyn och ordlistan, men ingen av de sakerna som nu återstår har rörts.

## Gemensamma problem (rangordnade)

1. **Dubbeltryck ger dubbla listor** (Sara, Margit, Linnea): "Skapa" saknar spärr medan anropet pågår. Huvudsessionens test visade två "Veckohandling". Samma mönster, men ofarligare, i "Bjud in".
2. **Offline-start är skör** (Oskar, Sara): ingen förcache av esm.sh i `sw.js`, och inget tidsstopp på nät-först vid svag täckning. En förfrågan som hänger sig köas inte, så en ändring kan försvinna om appen stängs under tiden.
3. **Skärmläsare oprövat** (Fatima): strukturen är rätt men ingen har provat.
4. **Länken i mejlet** (Erik, Sara): inloggning via magisk länk fungerar inte smidigt mellan mejlapp och installerad app. Ingen kodändring är liten nog här.
5. **Sällsynta kategorifel** (Noor): `ostkaka`, `tvättsvamp`, `lasagne`. Lågt värde att jaga.

## Fel (riktiga buggar)

1. **`Lists.create`, rad 251–257:** ingen spärr mot dubbelt anrop. Två Enter eller två tryck på "Skapa" innan svaret kommit ger två `insert` och två listor med samma namn. Samma sak om `load()` (rad 245–249, som anropar `create()` när det inte finns några listor) körs både vid montering och av `online`-händelsen. Lösning: en `useRef`-flagga `busy` i `create`, släpp den i `finally`.
2. **`ShareSheet.invite`, rad 584–593:** ingen spärr. Andra trycket på "Bjud in" får 23505 från `members` (primärnyckel) och visar "Något gick fel" fast inbjudan gick bra, och mejlet skickas inte om. `leave` (rad 594–599) saknar också spärr, men andra raderingen ger inget fel, så skadan är bara att `onDeleted` körs två gånger.
3. **`sw.js`, rad 8:** `install` förcachar bara egna filer. esm.sh-modulerna cachas först när appen laddas igen med service workern aktiv, så en användare som öppnat appen en gång online får en tom sida offline. Nät-först (rad 25) har inget tidsstopp, så vid svag täckning väntar kallstarten på nätets egen timeout.
4. **`send`/`flush`, rad 161–178:** en förfrågan som hänger (svag täckning, `navigator.onLine` är true) hamnar aldrig i kön, och `flushing` blir kvar för evigt om `runOp` aldrig svarar. Då väntar `load()` (rad 299) på `await flush()` och listan uppdateras aldrig. Två ändringar av samma vara kan komma i fel ordning (kommentaren på rad 160 nämner det).
5. **`ListView.load`, rad 298–312:** flera triggers (montering, `visibilitychange`, `online`, medlemsändring, efter inbjudan) kan köra samtidigt. Ett svar som hämtades innan en lokal ändring nådde servern skriver över den lokala ändringen (`setItems(applyQ(...))`). Varan blinkar tillbaka tills realtidshändelsen kommer, och försvinner tills nästa `load` om realtid inte är uppkopplad.
6. **`clearBasket`, rad 397–407:** Ångra gör en enda `insert` av alla varor. Om någon sedan lagt till en av dem på nytt (samma namn) avvisas hela satsen (23505) och inga av dem kommer tillbaka. Trycker man dessutom "Töm korgen" två gånger snabbt blir det två Ångra-toasts, och den andra ger 23505.
7. **`signOut`, rad 180–183:** rensar cachen och kön innan `sb.auth.signOut()`. Utan nät returnerar supabase-js (så vitt jag vet, ej testat) ett fel utan att ta bort sessionen: cachen är borta men man är kvar inloggad och inget händer.
8. **`ListView`, rad 296:** när någon annan döper om listan skriver `setList(n)` över titeln medan man själv skriver i titelfältet.
9. **Mindre:** `nextPos()` (rad 336) ger samma `pos` för två samtidiga nya varor. `Lists`, rad 262, har `autofocus` med litet f, som React ignorerar. `sortCats` (rad 390–396) skickar en förfrågan per vara. En köad insert som ger 23505 vid `flush` visar "Något gick fel" i stället för "finns redan" (rad 175).
10. **Kategorier (`logic.js`):** `ostkaka` → Bröd (`kaka`), `tvättsvamp` → Frukt & grönt (`svamp` finns i både `gront` och `hushall`, första vinner), `lasagne` → Övrigt, `krossade tomater` → Frukt & grönt. `ägg`, `äggnudlar`, `timjan`, `ricotta`, `tahini`, `färsk koriander` och `2 dl grädde` blir rätt.
