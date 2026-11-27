# Loop 3 – tio testanvändare (2026-11-26)

Underlag: `index.html`, `logic.js` (körd i node på ca 100 varor), `sw.js`, loop-2-betygen, ändringslistan och live-testet. Riktig touch, TalkBack och riktigt offline är inte testat, bara läst i koden. `node test.mjs` är grönt.

| Person | Betyg 1 → 2 → 3 | Bäst | Värst | Förslag |
|---|---|---|---|---|
| 1 Sara | 7 → 7 → 7 | Realtid, och listan syns direkt vid start från cachen. En liten initial visar vad sambon lagt till. | Inloggning via mejl är oförändrad. Initialen är bara en bokstav. | Inget. |
| 2 Ahmed | 6 → 8 → 8 | Sortering, autoscroll vid drag och alla hans luckor i ordlistan är fyllda (hummus, pesto, hamburgare, barnmat, pizza). | Långa listor har fortfarande ingen sökning eller grupprubriker. Det är sorteringen som får göra jobbet. | Inget. |
| 3 Margit | 5 → 7 → 7 | "Töm korgen" och Tillbaka är nu 44 px. Ångra efter tömning. Få knappar. | Tipset "Håll inne en vara" dyker upp direkt vid tredje varan. "Logga ut" saknar bekräftelse, och rensar dessutom osparade offline-ändringar. | Ingen ny funktion. Ge "Logga ut" en bekräftelse (finns redan som mönster i Dela listan) eller flytta den. |
| 4 Linnea | 6 → 6 → 7 | Initialen på raden visar äntligen vem som lagt till vad. Dubblettskydd i klient och databas. | Initialen är en färgad bokstav, och två med samma bokstav och färg går inte att skilja. `Äpple`/`Äpplen` och `Mjölk`/`Mjölk 1 l` fångas inte som dubbletter. | Inget nytt. Initialerna räcker för tre personer. |
| 5 Jonas | 5 → 7 → 8 | Hela raden utom ikonen bockar av. Ikonen är 56 px. Toast och fält ligger ovanför tangentbordet. Avbockning syns direkt. | Ikonrutan till vänster öppnar redigering, inte avbockning. Tummen träffar den av misstag. | Inget. Det är en avvägning. |
| 6 Fatima | 3 → 4 → 6 | Raden är nu två syskon (Ändra-knapp och checkbox), alla fält har `aria-label`, kategorierna `aria-pressed`. Toasts läses upp. | Det går inte att flytta en vara utan drag, och initialen (vem lade till) är `aria-hidden`. Allt oprövat med riktig TalkBack. | Testa med TalkBack innan mer byggs. Sorteringsknappen är redan alternativet till drag. |
| 7 Erik | 7 → 7 → 7 | Inget lösenord, en mejlrad, första listan skapas av sig själv. | Magisk länk, och React från esm.sh vid första start. Mejllänken kan öppnas i mejlappens webbläsare i stället för där appen ligger. | Inget. |
| 8 Noor | 5 → 7 → 7 | Sammansättningar blir rätt (`laxfilé`, `tomatsoppa`, `pannkakor`, `pommes frites`, `smördeg`). `2 dl grädde` och `färsk koriander` blir rätt. | Kryddor och färskvaror som inte finns i ordlistan blir Övrigt: `timjan`, `rosmarin`, `curry`, `kardemumma`, `gurkmeja`, `oregano`, `mynta`, `tahini`, `ricotta`, `mascarpone`. `äggplanta` blir Mejeri (`ägg`). | Lägg till ett tjugotal kryddor och ostar i WORDS (`logic.js`). Ingen UI. |
| 9 Oskar | 2 → 3 → 6 | Avbockningar och nya varor köas och skickas när nätet kommer tillbaka. Listan syns från cachen och appen startar utan nät via service worker. | Tillbaka-knappen (och en radering/lämnad lista) leder till "Mina listor", som inte har någon cache och visar laddningssymbolen för alltid utan nät. Efter det är `lastList` borta, så nästa kallstart utan nät hamnar där. | Låt `Lists` visa ett besked vid nätfel i stället för spinner. Inget mer. |
| 10 Karin och Per | 7 → 8 → 8 | Avbockningar, nya varor och Töm korgen syns hos båda direkt. | Töm korgen tar bort det den andra just bockat av. Samtidig redigering: sista skrivningen vinner. | Inget. |

**Snittbetyg: 7,1** (7+8+7+7+8+6+7+7+6+8 = 71). Loop 2: 6,4. Loop 1: 5,3.

## Gemensamma problem (rangordnade)

1. **Offline är bra men har ett hål** (Oskar, Sara): "Mina listor" saknar cache och nätfelshantering, så Tillbaka utan nät ger en evig spinner. Allt annat offline är på plats, men det är oprövat med riktig Supabase och utgången token.
2. **Ordlistan har luckor i kryddor och ostar** (Noor, Ahmed): grundvarorna är täckta, men `timjan`, `curry`, `ricotta`, `tahini` osv. blir Övrigt och grupperas aldrig av sorteringen.
3. **Skärmläsare är strukturellt rätt men ofunnet** (Fatima): ingen har provat med TalkBack. Drag har inget alternativ per vara, bara sorteringsknappen.
4. **Små osäkerheter kring "Logga ut" och dragtipset** (Margit, Jonas): Logga ut utan bekräftelse (och med tyst förlust av kön), tipset visas innan man hunnit göra något.
5. **Dubbletter på nästan-lika namn** (Linnea): `Äpple`/`Äpplen`, `Mjölk`/`Mjölk 1 l`. Medvetet enkelt, men det syns hos den som delar med flera.

## Fel (riktiga buggar)

1. **`Lists`, `index.html` rad 238–240 och 248:** `load()` anropar `fail(error)` vid nätfel men sätter aldrig `lists`, så `if (!lists)` ger laddningssymbol för alltid. Nås via Tillbaka i en lista.
2. **`signOut`, rad 176–179:** rensar `queue`, så osparade offline-ändringar försvinner tyst vid utloggning, utan bekräftelse.
3. **`Lists.load` + `ShareSheet.leave`, rad 239 och 576:** efter "Radera listan" eller "Lämna listan" har man noll listor, och `load()` skapar då tyst en ny "Matlista" (`create()`). Man tvingas alltid ha en lista.
4. **`logic.js` WORDS, `ägg` (mejeri):** `äggplanta` blir Mejeri. Samma delsträngsproblem som tidigare, nu bara i en sällsynt vara. `tofu` och `pizzadeg` i Mejeri är avsiktliga (kyldisk) och inget fel.
5. **Mindre:** `nextPos()` (rad 318) ger samma `pos` om två personer lägger till samtidigt, så ordningen är då osäker. Dragtipset (rad 319–323) visas när listan får 3 varor, innan någon hunnit trycka på något.
