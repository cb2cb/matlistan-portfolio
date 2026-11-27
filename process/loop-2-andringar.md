# Loop 2 – ändringar (App Builder, 2026-11-26)

Inte commitat eller pushat. `node test.mjs` är grönt. Flödena är körda i headless Chrome i 390×844 med en låtsas-Supabase: 45 kontroller, alla OK, inga JS-fel. Skriptet och skärmbilderna (`l2-*.png`) ligger i App Builders scratchpad, inte i repot.

## Per punkt

1. **Skärmläsare och träffytor.** Raden har nu två syskon: en ikonknapp `Ändra X` (`.edit`) och ett `role="checkbox"`-element med `aria-checked` och varans namn (`.hit`). Det fyller resten av raden och har inga interaktiva barn. Fokusringen ritas runt hela raden (`.row:has(.hit:focus-visible)`). Alla fyra fälten och rubrikfältet har `aria-label`, och kategorierna har `aria-pressed`. Tillbaka-knappen, +-knappen i rubriken (`.avs`), Ändra-ikonen (56 px), "Töm korgen", "Sortera efter kategori" och `.link` är nu minst 44 px höga.
2. **Avbockning.** Vid tryck får raden direkt bocken och överstrykningen (befintlig `.done`-stil). Efter 350 ms sparas den och flyttar till "I korgen". Ett andra tryck inom 350 ms ångrar utan att något sparas. Ett långt tryck och mellanslag/Enter går samma väg.
3. **Vem lade till.** En liten rund initial (20 px, samma färg som avataren) står före bocken, men bara när listan har fler än en medlem och `added_by` är någon annan än jag. Den är `aria-hidden`. Nya varor får `added_by: me` direkt, och "Ångra" efter "Töm korgen" behåller `added_by`.
4. **Offline.**
   - Senaste läget (lista, varor och medlemmar) sparas i `localStorage` (`cache:<id>`) och visas direkt vid start.
   - Alla skrivningar av varor (uppdatera, lägga till, ta bort, töm korgen, ångra) går via `send()`. Vid nätfel köas ändringen i `localStorage.queue` och visas lokalt. `flush()` skickar kön i ordning.
   - `load()` kör först `flush()` och lägger sedan det som ligger kvar i kön ovanpå serverns data (`applyQ`), så att köade ändringar aldrig skrivs över.
   - Om en token inte kan förnyas utan nät används den sparade sessionen, så att man inte hamnar på välkomstsidan.
   - `sw.js`: egna filer hämtas från nätet först och från cachen som reserv. esm.sh och Google Fonts tas från cachen först. Supabase går aldrig via cachen. Den registreras i try/catch med `.catch`.
   - Utloggning rensar cachen, kön och `lastList`, så att nästa person på samma telefon inte ser listan.
5. **Första gången.** Om man inte har någon lista skapas "Matlista" och öppnas direkt. Rubriken är ett fält som ser ut som rubriken. Den får en streckad linje när den har fokus. Enter och blur sparar, och ett tomt namn återställs. "Dela listan" innehåller bara personer, inbjudan och "Radera listan"/"Lämna listan".
6. **Inbjuden.** Den som kommer in via `?list=` och finns bland medlemmarna får "Du är med i {namn}" en gång per sidladdning. **Fel som rättades på vägen:** listan från en inbjudningslänk sparades aldrig som `lastList`, så den inbjudna hamnade i "Mina listor" vid nästa start. Nu sparar en `useEffect` alltid det `listId` som är öppet.
7. **Välkomst.** Underrubriken tonar bort (opacity, platsen behålls) när man skriver. Knappen heter "Skicka länk". Efter skicket visas "Kolla mejlen", adressen i fetstil och "Syns den inte? Kolla skräpposten."
8. **Ångra och drag.** Knappen "Ångra" i toasts är orange via Sonners `classNames.actionButton`. När man släpper en rad glider den 200 ms till sin nya plats (`.settle`). Sedan byts ordningen i samma ritning som alla transformer tas bort, så inget hoppar (verifierat: inga transformer kvar efter glidet).
9. **Ordlistan.** 34 nya ord, alla med tester: hummus, tofu, pesto, pannkakor, smördeg, pommes frites (`frites`, felet kom från `te` och inte från `ris`), hamburgare, barnmat, välling, pizzadeg, lasagneplattor, ströbröd, leverpastej, kaviar, oliver, majs, salsa, tacoskal, nachos, wraps, skyr, havredryck, sojadryck, kombucha, plåster, tandtråd, falafel, pizza, pytt, marmelad, saffran och gnocchi. Gissningar som kan diskuteras: tofu och pizzadeg hamnar i Mejeri (kyldisken), pannkakor och smördeg i Fryst.

## Inte testat

- **Riktig Supabase offline:** att en utgången token faller tillbaka på den sparade sessionen, och att kön skickas med riktig RLS. Låtsas-Supabase ger alltid en giltig session.
- **TalkBack/VoiceOver** på riktig telefon. Strukturen är kontrollerad i DOM, men inte uppläst.
- **Service worker på iOS Safari** och på Cloudflare Pages (omdirigeringen `/index.html` → `/` hanteras genom att sidan cachas som `./`). Typsnittets CSS hämtas utan CORS och cachas därför inte, så utan nät används systemtypsnittet.
- **Kall start utan nät** fungerar bara om en lista har öppnats förut. "Mina listor" har ingen cache och visar laddningssymbolen.
- **Ordningen i kön** om två ändringar skickas exakt när nätet försvinner (shortcut-kommentar i koden).
- `added_by` kan skrivas av klienten. Vilken medlem som helst kan alltså sätta en annan medlems mejl. Det påverkar bara initialen.
- **Riktig touch** för glid vid släpp. Testat med mus via CDP.

## Förslag till lärdomar (app-builder/CLAUDE.md)

1. **Offline-kö:** låt alla skrivningar gå genom en `send(op)` som köar vid nätfel. Låt `load()` först skicka kön och sedan lägga det som är kvar ovanpå serverns svar. Då skriver omladdningen aldrig över det användaren gjort.
2. **`async`-funktion med `finally` som nollställer en delad promise:** lägg `await 0` först. Annars körs `finally` synkront innan variabeln har satts, och promisen fastnar för alltid.
3. **Spara "senast öppnad" med en effekt på state, inte i en klickhanterare.** Annars missas de vägar som inte går via klicket, som djuplänkar och inbjudningar.
