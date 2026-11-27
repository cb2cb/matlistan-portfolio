# Loop 5 – tio testanvändare (2026-11-26, sista loopen)

Underlag: `index.html`, `logic.js` (körd i node på ca 40 varunamn), `sw.js`, loop 4-filerna och loop 5-observationerna. `node test.mjs` är grönt. Ingen kod har ändrats sedan loop 4, så betygen ändras bara där loop 4-fixarna nu räknas. Riktig touch, TalkBack, riktigt offline och riktig Supabase är inte testat, bara läst i koden.

| Person | Betyg 1 → 2 → 3 → 4 → 5 | Bäst | Värst | Sista förslag |
|---|---|---|---|---|
| 1 Sara | 7 → 7 → 7 → 7 → 8 | Dubbelt "Skapa" ger en lista (spärr, rad 255–262). Realtid och cache. | Mejlinloggning oförändrad. | Inget. |
| 2 Ahmed | 6 → 8 → 8 → 8 → 8 | Sortering, drag, ordlistan täcker hans varor. | "Sortera efter kategori" skickar en förfrågan per flyttad vara. | Inget. |
| 3 Margit | 5 → 7 → 7 → 7 → 8 | Inga dubbellistor längre, "Logga ut" varnar om osparat. | För långt tryck räknas fortfarande som drag/avbockning. | Inget. |
| 4 Linnea | 6 → 6 → 7 → 7 → 8 | Dubblettskydd, initial per rad, bokstavsbricka och avatarer på korten. | Två personer med samma initial går inte att skilja åt. | Inget. |
| 5 Jonas | 5 → 7 → 8 → 8 → 8 | Hela raden bockar av, stora mål, ovanför tangentbordet. | Andra trycket inom 350 ms ångrar avbockningen. | Inget. |
| 6 Fatima | 3 → 4 → 6 → 6 → 6 | `aria-label` på alla fält, rad = knapp + checkbox. | Oprövat med TalkBack. Flytta utan drag går bara via sortera-knappen. | Prova med TalkBack. Bygg inget mer innan dess. |
| 7 Erik | 7 → 7 → 7 → 7 → 7 | Inget lösenord, första listan skapas själv. | Magisk länk går inte smidigt mellan mejlapp och installerad app. | Inget. |
| 8 Noor | 5 → 7 → 7 → 8 → 8 | Kryddor, ostar, "2 dl grädde" och "färsk koriander" rätt. | `blomkålsris` blir Skafferi (`ris`), `ostkaka` Bröd, `tvättsvamp` Frukt & grönt, `lasagne` Övrigt. | Inget. Allt ändras med ett tryck. |
| 9 Oskar | 2 → 3 → 6 → 6 → 7 | esm.sh förcachas, 4 s-reserv i `sw.js`, 8 s-tidsstopp köar ändringen. | Kallstart vid svag täckning tar upp till ca 8 s. Fortfarande oprövat på riktig telefon. | Inget. |
| 10 Karin och Per | 7 → 8 → 8 → 8 → 8 | Avbockning är idempotent, ändringar syns hos båda. | Töm korgen kan ta bort en vara Per just ångrat. | Inget. |

**Snittbetyg loop 5: 7,6** (8+8+8+8+8+6+7+8+7+8 = 76).
Utveckling: 5,3 → 6,4 → 7,1 → 7,2 → **7,6**. Största hoppen var loop 1→2 (+1,1) och 2→3 (+0,7). Loop 5 ger +0,4 för att loop 4-fixarna (dubbla listor, offline-start) nu räknas. Fatima (6) drar ner snittet. Utan henne är snittet 7,8. Siffran är en simulering från koden, inte mätning på riktiga människor.

## Kvarvarande problem (rangordnade)

1. **Skärmläsare oprövat** (Fatima) – **osäkerhet**, inte känd bugg. Det största glappet i betyget.
2. **Utloggning utan nät** (fel 1 nedan) – **bugg**, sällsynt.
3. **Hängande skrivning blockerar uppdatering** (fel 2) – **bugg**, bara vid svag täckning.
4. **Titeln skrivs över medan man skriver** (fel 3) – **bugg**, liten.
5. **Magisk länk mellan mejlapp och installerad app** (Erik, Sara) – **smak/begränsning** i inloggningssättet, ingen liten kodändring.
6. **Långtryck räknas som drag/avbockning** (Margit) – **smak**.
7. **Dubbeltryck inom 350 ms ångrar avbockning** (Jonas) – **smak**, avsiktligt.
8. **Sällsynta kategorifel**: `blomkålsris`, `ostkaka`, `tvättsvamp`, `lasagne`, `krossade tomater` – **smak**, lågt värde.
9. **En förfrågan per vara vid sortering/Ångra** (Ahmed) – **smak/prestanda**.
10. **Kallstart upp till ca 8 s vid svag täckning** (Oskar) – **smak**, medvetet val.

## Fel (riktiga buggar)

1. **`signOut`, rad 183–186:** rensar cache och kö innan `sb.auth.signOut()`. Går utloggningen inte igenom utan nät är cachen borta men man är kvar inloggad. Ej testat mot riktig supabase-js.
2. **`ListView.load`/`write`, rad 313–329:** en skrivning som hänger håller `inflight` över 0 i upp till 8 s. Under tiden sätts bara `stale`, så listan visar inget nytt från servern. Räknas som nätfel efter 8 s, så det går över.
3. **`ListView`, rad 308:** `useEffect` på `list.name` skriver över `title` när någon annan döper om listan medan man själv skriver.
4. **`ShareSheet.leave`, rad 603–608:** ingen spärr. Dubbeltryck kör `onDeleted` två gånger. Ofarligt i praktiken.
5. **`nextPos`, rad 336:** två samtidiga nya varor kan få samma `pos` och olika ordning hos de två.
6. **`clearBasket`, rad 400–414:** Ångra två gånger snabbt ger en andra toast. Varor som redan finns hoppas över, så det blir ingen dubblett, men servern kan ge 23505 som då bara laddar om.
7. **`logic.js`:** `blomkålsris` → Skafferi, `ostkaka` → Bröd, `tvättsvamp` → Frukt & grönt (`svamp` finns i både `gront` och `hushall`, första vinner), `lasagne` → Övrigt, `krossade tomater` och `sojabönor` → Frukt & grönt.

Loop 4:s fel 1 (dubbla listor), 2 (Bjud in), 3 (`sw.js`), 4 (hängande förfrågan), 5 (kapplöpning) och 6 (Ångra) är lösta i koden. Det som är kvar av dem är oprövat mot riktig server.
