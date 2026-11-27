# Loop 3 – UX-granskning (Matlistan)

Grund: `index.html`, `logic.js`, `sw.js`, `loop-2-andringar.md`, `loop-3-observationer.md`, skärmbild 9. Fokus: känns appen färdig, lekfull och skoj, och finns det något att ta bort?

**Betyg: 7,5/10.** Grunden är färdig och lugn (skärmbild 9 ser ut som en riktig app). Det som saknas är glädjen i de första 30 sekunderna och en känsla av att något händer när man lägger till.

## Loop 2-förslagen: OK/inte OK

| # | Förslag | Status |
|---|---|---|
| 1 | Skapa "Matlista" automatiskt, rubriken går att ändra direkt | **OK** (`Lists.load` → `create()`, `.title` med streckad linje vid fokus) |
| 2a | Namnfältet bort ur dela-rutan | **OK** |
| 2b | Avatarknappen minst 44 px | **OK** (`.avs min-height:44px`) |
| 2c | "+" orange när man är ensam | **Inte OK.** `.av.add` är alltid vit (rad 51). Tas upp igen i punkt 3. |
| 2d | "Du är med i …" för den inbjudna | **OK** (rad 293) |
| 2e | "inbjuden"-status | Hoppades över (var valfri). Bra beslut. |
| 3 | Avbockning visas 350 ms, tryck igen ångrar | **OK** (`check`, `leaving`) |
| 4 | Välkomst: text tonar bort, "Skicka länk", adressen + skräppost | **OK** |
| 5a | Träffytor 44 px, orange Ångra, giltig ARIA | **OK** |
| 5b | "Står redan på listan" | **Inte OK.** Rad 343 och 407 säger fortfarande "Denna vara finns redan i listan". |

## Topp 5 förbättringar

### 1. Första skärmen efter inloggning ska välkomna, inte vara grå
**Problem:** Nu landar en ny användare direkt i en tom lista (bra), men det hon ser är en grå rad: "Skriv din första vara här nere." (rad 84, 397). Det är det första intrycket av hela appen och bryter mot smak 5. Tangentbordet öppnas inte heller, så man måste hitta fältet själv.

| Före | Efter | Varför |
|---|---|---|
| `<div class="empty">Skriv din första vara här nere.</div>` | `<div class="cheer"><${Use} id="logo" cls="logo small" /><h1 style=${{fontSize:24}}>Vad ska ni handla?</h1></div>` | Samma Kassen som "Allt i korgen!". Appen hälsar. Ingen ny CSS. |
| `.empty{…color:var(--muted)}` | Ta bort klassen om den inte används någon annanstans | Rams. |
| `AddBar` utan fokus | `AddBar` får `autoFocus=${!items.length}` och sätter `autofocus` på fältet | Tangentbordet är uppe när listan är tom. Pekar bättre än "här nere". |

### 2. Ny vara: visa var den hamnade
**Problem:** Det man gör flest gånger efter avbockning är att lägga till. Raden läggs sist bland de öppna varorna. Med 8–10 varor hamnar den under fältet eller utanför skärmen, och man vet inte om det gick. Ingen återkoppling (Norman).

| Före | Efter | Varför |
|---|---|---|
| `add()` rad 354: `setItems(...)` och inget mer | Efter `setItems`: `setFresh(it.id); requestAnimationFrame(() => document.getElementById('row-' + it.id)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))` | Man ser varan landa. Samma mönster som `showDup`. |
| `.row` | `.row{scroll-margin-bottom:100px}` | Raden stannar ovanför fältet, inte bakom det. |
| — | `.row.fresh{animation:in 180ms var(--ease-out)}` `@keyframes in{from{opacity:0;transform:translateY(6px) scale(.98)}}`. `fresh` skickas som `flash` (rad 398, 506), nollställs efter 300 ms | Kort och från 0,98, inte 0. Lekfullt utan att störa när man skriver tio varor i rad. |

### 3. Bjud in när man är ensam (från loop 2, inte gjort)
**Problem:** Appen heter "handla tillsammans", men när man är ensam är vägen dit en vit 32 px "+" bredvid ens egen initial (skärmbild 9). Ens egen avatar säger ingenting när man är ensam.

| Före | Efter | Varför |
|---|---|---|
| Rad 392: egen avatar + vit "+" | `members.length > 1` → avatarerna + vit "+" som nu. Ensam → bara "+" med klassen `solo` | Mindre i rubriken när det inte tillför något (Rams). |
| — | `.av.add.solo{background:var(--brand);color:#fff;box-shadow:none;width:36px;height:36px}` | Det enda som är orange i listvyn. Den gröna + nederst är fortfarande det som sticker ut mest. |
| Rutans titel "Dela listan" (rad 576) | "Handla tillsammans" | Samma ord som på välkomstsidan. Vardagsord. |

### 4. Lite mer glädje i händerna (Android)
**Problem:** Avbockningen syns nu, men den känns inte. "Allt i korgen!" är appens bästa ögonblick men kommer utan någon känsla.

| Före | Efter | Varför |
|---|---|---|
| `check()` rad 331 | Lägg till `navigator.vibrate?.(8)` när en vara bockas av (inte vid ångra) | Ett mycket kort tryck i handen, som en riktig bock. Samma API som drag använder redan (rad 447). |
| "Allt i korgen!" (rad 399) visas bara | `navigator.vibrate?.([12, 60, 12])` en gång när `open.length` blir 0 och `done.length > 0`, och `.cheer` får `animation:in 300ms var(--ease-out)` (samma keyframe som punkt 2) | Det sällsynta ögonblicket får glädje (Emil). Ingen konfetti behövs. |

### 5. Mindre brus på raderna
**Problem:** Initialen för "vem lade till" (rad 72, 426) är en färgad prick på 20 px. När partnern lagt till hälften av varorna får hälften av raderna en till färg, bredvid den färgade brickan och bocken. Det är tre färgade saker på en rad, och det drar blicken från namnet.

| Före | Efter | Varför |
|---|---|---|
| `.by{…color:#fff; background: avColor}` | `.by{…color:var(--muted);box-shadow:inset 0 0 0 1.5px var(--line);background:none}` och ta bort `style` på rad 426 | Initialen räcker för att se vem. Färgen ligger kvar i brickan och den gröna bocken. |
| "Denna vara finns redan i listan" (rad 343, 407) | "Står redan på listan" | Kortare (från loop 2). |

## Behåll

1. **Raderna och fältet nederst** (skärmbild 9). Vita kort, pastellbrickor, stor text, grön + i tummens zon. Rör inte.
2. **Bocken i 350 ms och tryck igen för att ångra.** Exakt rätt mängd återkoppling för det man gör hundra gånger.
3. **Att man landar direkt i "Matlista".** Från mejllänk till första varan utan ett enda val.

## Bör inte göras

- **Konfetti, ljud eller animerade siffror.** Kassen och en vibration räcker. Mer blir barnsligt och tröttsamt.
- **Svep för att radera.** Radering finns redan i Ändra-rutan. Två sätt för samma sak.
- **Fler ikoner (kaffe, olja, ägg) nu.** Burken fungerar. Lägg tiden på punkt 1–2.
- **Tofu och pizzadeg** kan flyttas till Frukt & grönt respektive Bröd om testanvändarna klagar, annars inte. Kategorin går redan att ändra med ett tryck.
- **"Inbjuden"-status och mörkt läge.** Mer kod och fler lägen, nästan ingen nytta för målgruppen.
- **Animera rader som flyttar till korgen.** Bocken räcker. Det som görs ofta ska knappt röra sig.
