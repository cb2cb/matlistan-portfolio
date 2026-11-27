# Loop 1 – ändringar (App Builder, 2026-11-26)

Inte commitat eller pushat. `node test.mjs` är grönt. Flödena nedan är körda i headless Chrome i 390×844 med en låtsas-Supabase (19 kontroller, alla OK). Skärmbilder och skriptet ligger i App Builders scratchpad, inte i repot.

## Per punkt

1. **Sortering.** `sortByCategory` lägger gruppen där dess första vara står (`anchor = g[0].i`). Knappen "Sortera efter kategori" syns bara när en sortering skulle ändra något (`unsorted` i `ListView`). Sorteringen byter nu bara plats på de `pos` som redan finns bland de öppna varorna, i stället för att skriva 1, 2, 3 … Då krockar de inte med varor i korgen. Test: fallet från live-testet (Bananer, Mjölk, Äpplen … → frukt först) och att en sorterad lista inte ändras.
2. **Varor behåller sin plats.** Att bocka ur eller skriva in en vara som ligger i korgen ändrar bara `done`, inte `pos`. Nya varor får `pos` efter alla varor, även de i korgen (`nextPos`), så att en ny vara aldrig delar plats med en gammal.
3. **Kategorier och ikoner.** Nya ord, så att sista ledet vinner: `filé laxfilé köttbullar fiskbullar ostron` → Kött & fisk, `soppa sås mos pulver kokosmjölk` → Skafferi, `disksvamp filter kaffefilter` → Hushåll. Frukt-orden är uppdelade i `frukt`, `banan` och `gront`, som alla hör till kategorin "Frukt & grönt". Den nya `iconFor(name, cat)` i `logic.js` väljer `i-banan`, `i-gront` (morot) eller kategorins ikon. Två nya ikoner i `icons.svg` i samma stil som de andra (toning, mjuk kontur, skugga, glans). 16 nya kategoritester och 7 ikontester.
4. **Toasts nederst.** Sonner ligger med `bottom-center` och `offset`/`mobileOffset` = `calc(84px + safe-area)`, alltså ovanför fältet. Viewporten har `interactive-widget=resizes-content`, så sidan krymper när tangentbordet kommer upp i Android Chrome. Både fältet och toasten hamnar då ovanför tangentbordet. Raden som redan finns vickar till (360 ms) och har en orange kant i 1 s.
5. **Drag.** Ett långt tryck utan rörelse bockar av varan. En `pointercancel` gör det inte. När raden hålls inom 80 px från överkanten eller från fältet scrollar listan själv med 8 px per bildruta, och `dy` räknar med scrollningen. `onMove` anropas inte längre inifrån en `setDrag`-uppdaterare. Engångstips "Håll inne en vara för att flytta den" visas när listan har minst 3 varor kvar att handla (`localStorage.dragTip`, med try/catch).
6. **Töm korgen.** Toasten "Korgen tömd" har knappen "Ångra". Ångra lägger tillbaka varorna med samma id, list_id, namn, kategori och pos, och med `done: true`.
7. **Nätfel.** `load()` skiljer ett fel från en lista som saknas. Vid fel stannar man i listan och får toasten "Ingen anslutning just nu" (samma id, så den visas bara en gång). `fail()` visar samma toast när felet beror på nätet. Listan laddas om när nätet kommer tillbaka (`online`). Om en ny vara inte kunde sparas kommer texten tillbaka i fältet.
8. **Realtid.** Varor prenumererar på INSERT och UPDATE med filtret `list_id`, och på DELETE utan filter. Raderingar tas bort på `old.id`. Id:n som inte finns i listan påverkar inget.
9. **Tillgänglighet.** Raden har `role="checkbox"`, `aria-checked`, `aria-label` = varans namn och `tabIndex=0`. Enter och mellanslag bockar av, och raden får en orange fokusring. Den inre bocken är `aria-hidden`. `--muted` är nu `#736d62`, som ger 4,86:1 mot `#fff8ec` och 5,13:1 mot vitt (förut 3,52:1).

## Inte testat

- **Riktig touch på Android.** Långt tryck, autoscroll och `touchmove`-blockeringen är bara testade med mus via CDP.
- **`interactive-widget=resizes-content`** med riktigt tangentbord. iOS Safari bryr sig inte om inställningen.
- **Realtid med två fönster och riktig Supabase**, särskilt att DELETE utan filter kommer fram och att `old.id` finns med (tabellen har `replica identity full`).
- **Ångra efter Töm korgen när någon annan har lagt till en vara med samma namn under tiden.** Då stoppar det unika indexet hela inserten. Användaren får ett fel och listan laddas om.
- **Kall start utan nät.** Det finns fortfarande ingen service worker. Om första laddningen misslyckas visas laddningssymbolen och toasten, och listan laddas om när nätet kommer tillbaka.
- **Medlemmar som tas bort** syns inte i realtid. `members` har samma filterproblem för DELETE, och det ingick inte i uppdraget.

## Förslag till lärdomar (app-builder/CLAUDE.md)

1. **Supabase Realtime:** DELETE-händelser går inte att filtrera på kolumner. Prenumerera på DELETE utan filter och ta bort på `old.id`. Lägg filtret bara på INSERT och UPDATE.
2. **Nätfel är inte "saknas":** kontrollera `error` innan `data` tolkas som tomt. Kasta aldrig ut användaren och släng aldrig det hen skrivit (lägg tillbaka texten i fältet).
3. **Testa utan inloggning:** byt `@supabase/supabase-js` i import map mot en låtsasmodul och kör flödena i headless Chrome via CDP med Nodes inbyggda WebSocket. Det räcker för att testa drag, toasts och ångra i mobilstorlek utan att installera något.
