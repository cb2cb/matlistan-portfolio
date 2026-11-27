# Loop 3 – ändringar (App Builder, 2026-11-26)

Inte commitat eller pushat. `node test.mjs` är grönt. I headless Chrome (390×844, låtsas-Supabase) är loop 2-skriptet (40 kontroller) och ett nytt loop 3-skript (21 kontroller) gröna, och inga JS-fel syns. Skripten (`run.mjs`, `run3.mjs`) och skärmbilderna (`l3-*.png`) ligger i App Builders scratchpad. `sw.js` är oförändrad: inga nya filer, och egna filer hämtas redan från nätet först.

## Per punkt

1. **Mina listor**
   - Listorna sparas i `localStorage` (`cache:lists`) och visas direkt, även utan nät. Vid nätfel visas cachen och toasten "Ingen anslutning just nu". Utan cache visas en tom "Mina listor" i stället för en evig laddningssymbol. När nätet kommer tillbaka (`online`) laddas sidan om.
   - **Logga ut** skickar först kön (`flush()`). Om något ändå inte går att skicka kommer en bekräftelse: "Några ändringar är inte sparade än. De försvinner om du loggar ut." med knapparna Avbryt och Logga ut (röd). Rutan är samma som vid Radera listan.
   - **Ingen automatisk "Matlista" efter Radera eller Lämna.** Flaggan `hadList` sätts när en lista öppnas, och då skapas ingen ny lista automatiskt längre. Flaggan rensas vid utloggning, precis som cachen.
2. **Ordlistan:** nya ord är timjan, rosmarin, oregano, curry, paprikapulver, spiskummin, kummin, kardemumma, gurkmeja, muskot, kryddpeppar, lagerblad, kryddnejlika, cayennepeppar, chiliflakes, garam masala och tahini (Skafferi). Mynta och salvia hamnar i Frukt & grönt, bredvid basilika och persilja. Ostarna ricotta, mascarpone, burrata, chèvre/chevre, getost, pecorino, gorgonzola, manchego, emmentaler och gruyère hamnar i Ost. **Rättat:** äggplanta (Frukt & grönt, grönsaksikon), tofu (Skafferi, valt för att en köttikon på tofu känns fel för vegetarianer) och pizzadeg (Bröd). Det finns 30 nya tester, bland annat att `ägg`, `paprika` och `chili` inte har ändrats.
3. **Tom första lista:** Kassen (liten) och "Vad ska ni handla?" visas med samma block som "Allt i korgen!". Fältet nederst får fokus direkt (`autoFocus` när listan är tom). Klassen `.empty` är borttagen.
4. **Ny vara:** raden scrollas in i bild (`block: 'nearest'`, `scroll-margin-bottom:100px` så att den hamnar ovanför fältet) och tonar in på 180 ms (`ease-out`, från `translateY(6px) scale(.98)`). Den tonar inte in när `prefers-reduced-motion` är på.
5. **Ensam i listan:** rubriken visar bara ett orange "+" (36 px). Med två eller fler medlemmar syns avatarerna och den vita "+" som förut. Rutan och knappens `aria-label` heter "Handla tillsammans". Dubblettbubblan säger exakt "Denna vara finns redan i listan" på båda ställena.
6. **Haptik:** en vibration på 10 ms vid avbockning (inte vid ångra) och mönstret `[12, 60, 12]` när den sista öppna varan bockas av. Mönstret kopplas till avbockningen, inte till skärmen, så det vibrerar inte när man öppnar en lista där allt redan är i korgen. Allt ligger i `try/catch` (`buzz()`), och det är testat att ett `vibrate` som kastar fel inte stoppar något.
7. **Vem lade till:** initialen är grå (`--muted`) med en tunn ring i linjefärg och har ingen bakgrund.

## Inte testat

- **Riktig vibration** på Android. Den är testad med ett låtsas-`navigator.vibrate`. iOS Safari saknar `vibrate`, så där händer inget.
- **Riktig Supabase och utgången token** när man loggar ut eller öppnar Mina listor offline.
- **Fokus och tangentbord på en riktig telefon.** `autoFocus` öppnar inte alltid tangentbordet på Android förrän man har tryckt på sidan.
- **Mjuk scroll med riktig touch** och med tangentbordet uppe.
- **Den raderade listan kan synas en kort stund** i cachen på Mina listor, tills `load()` har svarat.

## Förslag till lärdomar (app-builder/CLAUDE.md)

1. **"Bara första gången"-beteenden behöver en flagga, inte ett tillstånd.** "Noll listor" betyder både "ny användare" och "har just raderat allt". Spara en flagga när användaren först har haft något, och rensa den vid utloggning.
2. **Varje skärm som läser från nätet behöver en cache eller ett tomt läge vid fel.** Låt aldrig `null` betyda "laddar" när ett fel också kan lämna kvar `null`.
3. **Koppla haptik och firande till handlingen, inte till tillståndet.** En effekt på "allt klart" slår också till när en lista laddas. En kontroll i avbockningen gör det inte.
