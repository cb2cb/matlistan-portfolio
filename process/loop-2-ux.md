# Loop 2 – UX-granskning (Matlistan)

Grund: `index.html`, `logic.js`, `loop-1-andringar.md`, `loop-2-observationer.md`, skärmbild 7–8. Personan är densamma: i butiken, en hand på vagnen. Nu granskas också första mötet (välkomst → första listan → bjuda in).

## Loop 1-förslagen: OK/inte OK

| # | Förslag | Status |
|---|---|---|
| 1a | Varor behåller `pos` när de bockas ur / skrivs in igen | **OK** (`save(id, { done: false })`, `nextPos`) |
| 1b | Bocken syns ca 400 ms innan raden flyttar till korgen | **Inte OK.** `onToggle` sparar `done: true` direkt (rad 322), raden försvinner under tummen och bockens animation (rad 72–73) syns aldrig på öppna varor. Tas upp igen i punkt 3. |
| 2 | Sortering efter första varan + dölj knappen när den inte gör något | **OK** (`anchor = g[0].i`, `unsorted`) |
| 3a | Toasts nederst ovanför fältet | **OK** |
| 3b | Vickning + orange kant på dubbletten | **OK** |
| 3c | "Ångra"-knappen i toasten i appens orange | **Inte OK.** `toastOptions` sätter bara `style`, knappen är fortfarande Sonners svarta. Se punkt 5. |
| 4a | Autoscroll vid drag | **OK** (inte testat med riktig touch) |
| 4b | Engångstips "Håll inne …" | **OK** |
| 4c | Raden glider in på sin plats vid släpp (FLIP) | **Inte OK.** `setDrag(null)` tar bort både transform och `shift`-klassen samtidigt, så raden hoppar. Lågt prioriterat, se "Bör inte göras". |
| 5a | Banan- och morotsikon | **OK** (skärmbild 7). Ägg får fortfarande mjölkkartong, kaffe en glasburk. Godtagbart. |
| 5b | `--muted` mörkare (WCAG AA) | **OK** (`#736d62`, 4,86:1) |
| 5c | Rad som checkbox för skärmläsare/tangentbord | **Delvis.** Rollen finns, men raden innehåller en `<button>` (ikonen). En `checkbox` får inte ha interaktiva barn. Se punkt 5. |

## Topp 5 förbättringar

### 1. Hoppa över "Skapa er första lista" – man ska landa direkt i en lista
**Problem:** Efter inloggningen möts en ny användare av ett formulär som frågar efter ett namn (rad 201–204). Det är ett val hen inte behöver göra just nu, och tomt fält ger ändå "Matlista" (rad 192). Det är ett helt steg mellan "jag vill skriva mjölk" och att kunna skriva mjölk.
**Förslag:** Skapa listan "Matlista" automatiskt när användaren inte har någon lista och öppna den direkt. Namnet ändras genom att trycka på rubriken i listan (direkt hantering). Då försvinner namnfältet ur "Dela listan" (se punkt 2).

| Före | Efter | Varför |
|---|---|---|
| `Lists` rad 201–204: tomt läge med formulär "Skapa er första lista" | I `load()`: om `data.length === 0`, `insert({ name: 'Matlista' })` och `onOpen(id)` direkt | Inga val användaren inte behöver (smak 6). Från mejllänk till första varan på en skärm. |
| Listans namn ändras i ett fält överst i "Dela listan" (rad 500–501) | `<h1>` i `ListView` (rad 313) blir ett `<input>` som ser ut som rubriken (ingen ram, samma storlek), sparar på `blur`/Enter | Man trycker på det man vill ändra. En sak på ett ställe. |
| — | Rubriken får en svag streckad underlinje bara när den har fokus | Signifier bara när det behövs, ingen pennikon. |

### 2. Bjud in-flödet: en ruta, ett syfte, och tydligt kvitto för båda
**Problem:**
- "Dela listan" blandar tre saker: byta namn (fält överst utan etikett, ser ut som "skriv mejl här"), bjuda in, och radera listan. En ny användare skriver lätt in partnerns mejl i namnfältet.
- Knappen för att öppna rutan är en 32 px avatar med "+" (rad 48–49, 314–316), under 44 px och lätt att missa.
- Den inbjudna får samma mejl som vid inloggning och landar i listan utan att få veta varför. Ingen bekräftelse på att hen är med i något.
- Det inbjudna mejlet syns inte som "väntar" – inbjudaren vet inte om det kommit fram.

**Förslag:** Rutan handlar bara om personer. Större träffyta. Den inbjudna får ett välkomnande kvitto.

| Före | Efter | Varför |
|---|---|---|
| Namnfält överst i `ShareSheet` (rad 500–501) | Ta bort (flyttas till rubriken, punkt 1). Titeln blir "Handla tillsammans" | Ett syfte per ruta. Ingen förväxling av fält. |
| `.avs` knapp ca 32×32 px | `min-height:44px; padding:6px 0 6px 6px` på knappen, `.av.add` 34 px med orange bakgrund (`--brand`) när man är ensam i listan | Tummen träffar. När man är ensam är "bjud in" nästa naturliga steg, och det är då den får sticka ut. När ni är två blir den vit igen. |
| `App` tar bort `?list=` (rad 148) utan att säga något | Spara att man kom via inbjudan (`const invited = !!params.get('list')`), skicka till `ListView`, som efter `load()` visar `toast('Du är med i ' + list.name)` en gång | Den inbjudna förstår var hen är (Nielsen: synlig status). |
| Medlemmar visas med bara mejl (rad 502) | Medlem som aldrig loggat in visas med `opacity:.55` och texten "inbjuden" i grått efter mejlen | Inbjudaren ser att det gått iväg men inte är klart. Kräver en kolumn `joined_at` i `members` som sätts vid första `load` av den inbjudna. Om det är för stort: hoppa över den här raden. |
| Supabase-mallen "Magic Link" | Kontrollera att ämne/text fungerar för både inloggning och inbjudan, t.ex. "Din länk till Matlistan" / "Tryck för att öppna Matlistan." | Samma mejl går till båda. Inget får säga "logga in igen" till någon som aldrig varit med. |

### 3. Avbockning ska kännas (från loop 1, inte genomfört)
**Problem:** Det man gör flest gånger i appen har ingen synlig återkoppling. Raden försvinner direkt och nästa rad hoppar upp under tummen, så ett andra tryck kan bocka av fel vara. Den fina gröna bocken (rad 70–73) syns bara i korgen.
**Förslag:** Visa bocken och överstrykningen i ca 350 ms, sedan flyttas raden.

| Före | Efter | Varför |
|---|---|---|
| `onToggle=${(it) => save(it.id, { done: true })}` (rad 322) | `const [leaving, setLeaving] = useState(new Set())`; vid tryck: lägg till id → raden får klassen `done`; `setTimeout(() => { save(it.id, { done: true }); ta bort id }, 350)` | Direkt återkoppling (Norman). Man ser *vad* man bockade av. |
| `Row` får `it.done` | `Row` får `it.done || leaving.has(it.id)` | Återanvänder befintlig `.done`-stil, ingen ny CSS för bocken. |
| — | Tryck igen inom 350 ms = avbryt (ta bort id, ingen sparning) | Ångra ett feltryck utan toast. |

Ingen extra animation när raden försvinner. Bocken räcker.

### 4. Välkomstsidan: följ smak 10 fullt ut
**Problem:** Texten "En lista. Ni båda skriver." står kvar när man skriver (smak 10 säger att den ska försvinna). "Skicka inloggningslänk" är tekniskt. Efter att man skickat syns inte vilken adress det gick till, och Gmail-SMTP hamnar ofta i skräpposten – det är det vanligaste stoppet för magiska länkar.

| Före | Efter | Varför |
|---|---|---|
| `<p class="soft">En lista. Ni båda skriver.</p>` (rad 175) syns alltid | `style=${{ opacity: email ? 0 : 1, transition: 'opacity 200ms var(--ease-out)' }}` (behåll platsen så inget hoppar) | Lugnt och fokuserat när man skriver. |
| Knapp "Skicka inloggningslänk" | "Skicka länk" | Vardagsord, kortare. |
| `Kolla mejlen och tryck på länken.` | `Kolla mejlen för ${email}.` på en rad, under den i `.soft`: `Syns den inte? Titta i skräpposten.` | Användaren ser stavfel i adressen direkt (förebygga fel) och vet var länken kan ha hamnat. "Annan mejl" finns redan som väg tillbaka. |

### 5. Träffytor, Ångra-knappen och skärmläsare
**Problem:** Flera saker man trycker på är mindre än 44 px: "Töm korgen" (14 px text utan padding, rad 77), "Logga ut", avatarknappen (punkt 2). Sonners svarta "Ångra" sticker ut mer än appens viktiga knappar. Ikonknappen ligger inuti en `role="checkbox"`.

| Före | Efter | Varför |
|---|---|---|
| `.basket button{…font-size:14px}` | Lägg till `padding:12px 0 12px 16px;margin:-12px 0` | 44 px träffyta, samma utseende. "Töm korgen" görs efter varje handling. |
| `.link{padding:8px}` | `padding:12px` | "Logga ut" och "Annan mejl" når 44 px. |
| `toastOptions={{ style: … }}` | Lägg till `classNames: { actionButton: 'toast-act' }` och `.toast-act{background:var(--brand)!important;color:#fff!important;border-radius:10px!important;font-weight:800}` | Enhetligt. Orange = appens handling. |
| `role="checkbox"` på hela raden med `<button>` inuti (rad 343–347) | Flytta `role="checkbox" aria-checked aria-label tabIndex` till `.chk`-spanen och ta bort dem från raden (raden behåller `onClick`) | Giltig ARIA: checkbox och "Ändra"-knapp blir två syskon som skärmläsaren kan nå var för sig. |
| Toasten "Denna vara finns redan i listan" | "Står redan på listan" | Kortare, vardagsspråk. |

## Behåll

1. **Raderna i skärmbild 7.** Vita kort, pastellbricka, stor text, tom ring till höger. Ser färdigt och lugnt ut. Banan och morot gör det tecknat och rätt.
2. **Fältet nederst med grön + och toasts precis ovanför.** Allt viktigt sker i tummens zon.
3. **"Allt i korgen!" med Kassen.** Den enda glädjeanimationen, på det sällsynta ögonblicket. Rätt användning av one-standout.

## Bör inte göras

- **FLIP-animation vid släpp av drag.** Kvarstår från loop 1 men är finlir. Vänta tills drag är testat på riktig Android – om det känns ryckigt där, gör det då.
- **Dela-knapp via SMS/WhatsApp (Web Share) bredvid "Bjud in".** Två sätt att göra samma sak. Medlemskap går på mejl, så en länk utan mejl ger ändå ingen åtkomst.
- **Pennikon vid rubriken** för att visa att den går att ändra. Fokuslinjen räcker, och namnbyte görs sällan.
- **Introduktionsbilder/onboarding-karuseller** på välkomstsidan. Två rader och en knapp är rätt.
- **Fler varuikoner** (ägg, kaffe). Godtagbart som det är. Lägg tid på flödet först.
- **Bekräftelse vid "Töm korgen".** Ångra-toasten finns och räcker.
