# Loop 1 – UX-granskning (Matlistan)

Grund: koden i `index.html` och `logic.js`, `loop-1-observationer.md` och skärmbilderna 1–6. Personan är någon i butiken med vagnen i ena handen, mobilen i den andra, som snabbt vill bocka av och hitta nästa vara.

## Topp 5 förbättringar

### 1. Varor ska behålla sin plats när de kommer tillbaka (listan lär sig butiken)
**Problem:** Om man bockar ur en vara i korgen eller skriver in en vara som redan ligger i korgen hamnar den **sist** (`pos: open.at(-1).pos + 1`). Ordningen man byggt upp försvinner, och nästa vecka är listan i oordning igen. Ett feltryck i butiken skickar dessutom varan längst ner.
**Förslag:** Rör inte `pos` när `done` ändras. Varan går tillbaka till sin gamla plats. Då "minns" listan var mjölken står, vilket är det bästa sättet att få listan att följa butiken.

| Före | Efter | Varför |
|---|---|---|
| `index.html` rad 260: `save(dup.id, { done: false, pos: … + 1 })` | `save(dup.id, { done: false })` | Gammal vara hamnar där den stod förra veckan. Ingen ny sortering behövs. |
| `index.html` rad 304: `onToggle=${() => save(it.id, { done: false, pos: … })}` | `onToggle=${() => save(it.id, { done: false })}` | Ångra ett feltryck = varan står kvar på samma plats (Norman: ångra ska vara gratis). |
| Raden försvinner direkt till "I korgen" när man trycker (rad 300) | Låt bocken och överstrykningen synas ca 400 ms, sedan glider raden bort | Direkt återkoppling: man ser *vad* man bockade av innan det flyttar sig under tummen. |

### 2. "Sortera efter kategori" ska följa användarens egen ordning
**Problem:** `sortByCategory` placerar varje grupp vid **medianen**. Med Bananer, Mjölk, Äpplen … hamnar Mjölk först fast användaren började med frukt (skärmbild 5). Det känns som att appen vet bättre, vilket är precis det antagande Christian inte vill ha. Knappen syns dessutom kvar fast listan redan är sorterad.
**Förslag:** Gruppen hamnar där dess **första** vara står. Dölj knappen när en sortering inte skulle ändra något.

| Före | Efter | Varför |
|---|---|---|
| `logic.js` rad 63: `anchor = g[Math.floor((g.length - 1) / 2)].i` | `anchor = g[0].i` | Användarens första val styr. Bananer, Äpplen, Morötter, Mjölk, Prästost, Olivolja. Uppdatera kommentaren rad 53–55 och lägg till fallet i `test.mjs`. |
| `index.html` rad 297: knappen syns när `open.length >= 4` | Visa bara om `sortByCategory(open)` ger en annan ordning än `open` | Rams: en knapp som inte gör något ska inte synas. Färre saker på skärmen. |

### 3. Dubblettbubblan ska synas där blicken redan är
**Problem:** Sonner ligger överst (`position="top-center"`) och täcker rubriken och sorteringsknappen (skärmbild 3, 5, 6). Användaren tittar på fältet längst ner när hen skriver. Raden som redan finns markeras knappt: `flash` håller en ljus persika (`#ffe7c2`) mot vitt, det syns inte.
**Förslag:** Alla toasts nederst, precis ovanför fältet. Den befintliga raden får en kort vickning och en orange kant, så man ser *vilken* vara det gäller.

| Före | Efter | Varför |
|---|---|---|
| `index.html` rad 468: `position="top-center"` | `position="bottom-center" offset={84}` (ovanför fältet) | Bubblan syns där man tittar och i tummens zon, där "Ångra" går att nå. Täcker inte rubriken. |
| `index.html` rad 64–65: `@keyframes flash{0%,40%{background:#ffe7c2}}` | `.row.flash{box-shadow:inset 0 0 0 3px var(--brand);animation:wiggle 360ms var(--ease-out)}` med `@keyframes wiggle{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}`, behåll klassen i ca 1,2 s | Lekfullt och har ett syfte: "här är den". En vickning, inte en loop. |
| Sonners svarta "Ångra"-knapp | `toastOptions.classNames.actionButton` i appens orange (`--brand`) | Enhetligt med resten. Svart sticker ut mer än appens enda viktiga knapp. |

### 4. Att dra för att flytta måste gå i en lång lista, och märkas
**Problem:** Under drag blockeras all scroll (rad 334–336) och listan scrollar inte själv vid kanten. På en mobil med 15+ varor går det inte att flytta en vara från botten till toppen. En ny användare vet heller inte att man kan hålla inne (Krug).
**Förslag:** Låt listan scrolla när den lyfta raden närmar sig överkant eller fältet nederst. Visa en engångstips-toast.

| Före | Efter | Varför |
|---|---|---|
| `DragList` (rad 330–384): ingen autoscroll, `dy` räknas bara från fingret | I `moveEv`: om `e.clientY` är inom ca 80 px från toppen eller från `.addbar`, kör `window.scrollBy(0, ±8)` i en `requestAnimationFrame`-loop och lägg scroll-skillnaden till `dy` | Direkt hantering ska fungera på hela listan, inte bara det som syns. |
| Inget tips | Första gången listan har 3 varor: `toast('Håll inne en vara för att flytta den')`, spara i `localStorage` att det är visat | En rad, en gång. Inga handtag eller extra symboler på varje rad. |
| Raden "hoppar" till sin plats vid släpp | Låt den lyfta raden glida in på sin nya plats (FLIP, 200 ms, `--ease-out`) | Inget får flimra under drag (Christians smak punkt 7). |

### 5. Rätt bild på vanliga varor, och läsbar grå text
**Problem:** Morötter och Bananer får ett äpple (skärmbild 4–5), ägg får en mjölkkartong. Det ser fel ut och gör appen mindre tecknad-rolig. Den gråa texten (`--muted #8a8478` på `#fff8ec`) har kontrast ca 3,5:1, under WCAG AA för liten text ("I korgen", "Töm korgen", "Logga ut").
**Förslag:** Byt kategoriikonen mot en neutral grönsakskorg och lägg till ett fåtal ikoner för de vanligaste varorna. Mörka grått.

| Före | Efter | Varför |
|---|---|---|
| `icons.svg` `i-frukt` = äpple | Äpple + morot + blad i samma ikon | Fungerar för både frukt och grönt. Inga fler kategorier. |
| Bara en ikon per kategori (`Tile`, rad 136) | Liten tabell i `logic.js`: `ITEM_ICONS = { banan, morot, agg, kyckling, potatis, tomat }` → `i-banan` osv. `Tile` använder varuikonen om den finns, annars kategorins | 6–8 ikoner täcker många rader. Fler blir underhåll utan nytta. |
| `--muted:#8a8478` | `--muted:#6e685d` (ca 5:1) | WCAG AA. Ser likadant ut för ögat. |
| `.row` är en `div` med `onClick`, `.chk` saknar namn | Ge `.chk` `aria-label=${it.name}` och raden `role="button" tabIndex="0"` med Enter/mellanslag | Skärmläsare och tangentbord kan bocka av. |

## Behåll

1. **Kassen och pastellbrickorna.** Loggan, Nunito och de mjuka "tryckbara" knapparna med skugga ger precis den tecknade, glada känslan. Välkomst- och tomma lägen är korta och varma (skärmbild 1–2).
2. **Fältet nederst med grön +.** Rätt för tummen, Enter lägger till, fältet töms. Rör inte.
3. **Tryck på raden = bocka av, tryck på bilden = ändra.** Få knappar, stor träffyta (56 px). Vaul-rutorna för "Ändra vara" och "Dela listan" går att dra ner och är rätt byggda.

## Bör inte göras

- **Handtag (≡) på varje rad** för att visa att man kan dra. Fler symboler, mindre lugn. Engångstipset räcker.
- **Rubriker per kategori** eller automatisk sortering när en vara läggs till. Det är ett stort antagande om butiken och tar bort användarens egen ordning.
- **Bekräftelseruta vid avbockning eller "Töm korgen".** Det går fort att ångra (punkt 1). En toast med "Ångra" på "Töm korgen" räcker om det behövs.
- **En ikon för varje vara.** Bara de vanligaste. Resten får kategorins ikon.
- **Mer animation** (studsande rader, konfetti vid varje bock). Avbockning görs hundra gånger, den ska vara snabb. Glädjen sparas till "Allt i korgen!".
