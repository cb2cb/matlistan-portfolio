# Loop 2 – tio testanvändare (2026-11-26)

Underlag: `index.html`, `logic.js` (körd i node på ca 75 varor), loop-1-betygen, ändringslistan och live-testet. Drag med riktig touch, skärmläsare och riktigt offline är inte testat, bara läst i koden.

| Person | Betyg 1 → 2 | Bäst | Värst | Förslag |
|---|---|---|---|---|
| 1 Sara | 7 → 7 | Realtid funkar nu även för radering (live-testat). Delning med en mejl. | Inloggningen via mejl är oförändrad. Ingen ser vem som lade till vad. | Inget nytt. |
| 2 Ahmed | 6 → 8 | Sorteringen ger rätt ordning, knappen försvinner när den inte behövs, listan autoscrollar vid drag. | Svenska varor som inte finns i ordlistan blir Övrigt (`hummus`, `tofu`, `pesto`, `hamburgare`, `barnmat`, `pizzadeg`, `lasagneplattor`) och grupperas aldrig. `pommes frites` blir skafferi (`ris` i "frites"). | Lägg till ett tiotal ord i WORDS. Inget gränssnitt. |
| 3 Margit | 5 → 7 | Töm korgen har Ångra. Mörkare grå text. Få knappar. | "Töm korgen" är fortfarande en 14 px-text utan padding (liten träffyta). "Logga ut" ligger kvar utan bekräftelse. | Ge "Töm korgen" padding (`.basket button`). Rör inte Logga ut. |
| 4 Linnea | 6 → 6 | Dubblettskydd i klient och databas. | Oförändrat: `added_by` sparas men visas inte, och avatarer är en bokstav. Dubbletter som `Äpple` och `Äpplen` eller `Mjölk` och `Mjölk 1 l` fångas inte. | Visa `added_by` som liten text på raden. Det är den enda ändringen som verkligen skulle flytta betyget. |
| 5 Jonas | 5 → 7 | Långt tryck utan rörelse bockar nu av. Toast och fält ligger ovanför tangentbordet. | Ikonrutan (40 px) till vänster öppnar redigering i stället för att bocka av, så tummen träffar fel. Tillbaka-knappen sitter högst upp. | Ingen ändring. Det är en avvägning, inte ett fel. |
| 6 Fatima | 3 → 4 | Raden har `role=checkbox`, fokus och Enter/mellanslag. Mörkare text. | "Ändra"-knappen ligger inuti `role=checkbox`. Barn i en checkbox är presentationella, så TalkBack når den troligen inte: man kan inte byta kategori eller ta bort en vara. Fälten saknar fortfarande etikett, kategorierna saknar `aria-pressed`, och det går inte att flytta varor utan drag. | Lägg `aria-label` på de fyra fälten, `aria-pressed` på kategorierna, och lägg Ändra-knappen utanför checkbox-elementet. |
| 7 Erik | 7 → 7 | Snabb start, inget lösenord. | Magisk länk och React från esm.sh vid kallstart. | Inget. |
| 8 Noor | 5 → 7 | `laxfilé`, `köttbullar`, `tomatsoppa`, `chilisås`, `potatismos`, `lökpulver`, `kokosmjölk`, `disksvamp`, `ostron` blir rätt. | `pannkakor` blir snacks (`kakor`), `smördeg` blir mejeri (`smör`), `pommes frites` skafferi, `hummus`, `tofu`, `pesto` Övrigt. Kaffe får en glasburk, vilket är okej. | Lägg till `pannkak`, `smördeg`, `hummus`, `tofu`, `pesto`. |
| 9 Oskar | 2 → 3 | Appen kastar inte längre ut en ur listan vid nätfel, och en vara som inte sparas kommer tillbaka i fältet. Toast "Ingen anslutning". | Avbockningar offline syns lokalt men sparas inte, och när nätet kommer tillbaka kör `online` `load()` som skriver över dem med serverns läge, utan besked. Kall start utan nät ger bara laddningssymbolen (ingen service worker). | Ingen kö offline. Räcker att säga ärligt att appen kräver nät. Kan lösas senare med service worker. |
| 10 Karin och Per | 7 → 8 | Avbockningar, nya varor och Töm korgen syns hos båda direkt (live-testat med två flikar). | Töm korgen tar även bort det den andra just bockat av. Samtidig redigering av samma vara: sista skrivningen vinner. | Inget. |

**Snittbetyg: 6,4** (7+8+7+6+7+4+7+7+3+8 = 64). Loop 1: 5,3.

## Gemensamma problem (rangordnade)

1. **Skärmläsare och etiketter** (Fatima, delvis Margit): raden är checkbox med knapp inuti, fälten saknar `aria-label`, kategorier saknar vald-status. Billigast att åtgärda och störst betygsskillnad för en person.
2. **Vem lade till vad** (Linnea, Sara, Karin och Per): `added_by` finns i databasen men syns inte. Den enda funktionen som ett delat lista-läge kräver och som saknas.
3. **Offline** (Oskar, Sara på bussen): osparade avbockningar skrivs över tyst och kall start utan nät fungerar inte. Gäller en person tydligt, men Sara får samma sak i tunnlar.
4. **Ordlistan har luckor** (Noor, Ahmed): sammansättningar är nu rätt, men vanliga varor utan träff (`hummus`, `tofu`, `pesto`, `hamburgare`, `barnmat`) blir Övrigt, och `pannkakor`/`smördeg`/`pommes frites` hamnar fel på delsträng.
5. **Små träffytor** (Margit, Jonas): "Töm korgen" och ikonrutan som öppnar redigering i stället för att bocka av.

## Fel (riktiga buggar)

1. **`Row`, `index.html` rad 343–346:** `<button aria-label="Ändra …">` ligger inuti `role="checkbox"`. Barn i en checkbox är presentationella, så skärmläsare når troligen inte knappen. Verifiera med TalkBack.
2. **`save`, rad 248, och `online`-lyssnaren, rad 240:** vid nätfel behålls den lokala ändringen, men nästa `load()` ersätter `items` med serverns data. Offline-avbockningar försvinner tyst. Dessutom anropas `load()` två gånger vid fel (felgrenen plus `online`), vilket ger dubbla toasts.
3. **`logic.js` WORDS, `kakor` (snacks) och `smör` (mejeri) matchar som delsträng:** `pannkakor` blir snacks, `smördeg` blir mejeri. `ris` i `frites` ger `pommes frites` skafferi, eftersom `ris` slutar senare än `pommes`.
4. **`EditSheet`, rad 465, och fälten rad 177, 199, 437, 504:** `aria-pressed` och `aria-label` saknas.
5. **Mindre:** `sortByCategory` flyttar enskilda Övrigt-varor eftersom varje blir en egen grupp. Det är ofarligt, men sortering kan därför ändra ordningen bland "okända" varor. `useEffect` för dragTip (rad 259–263) visar tipset direkt vid första öppning med 3 varor, innan man hunnit göra något.
