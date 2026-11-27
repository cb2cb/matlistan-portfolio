# Loop 4 – UX-granskning (Matlistan)

Underlag: `index.html`, `loop-3-ux.md`, `loop-3-andringar.md`, `loop-4-observationer.md` och skärmbild 10.

**Betyg: 8,5/10.** Listvyn är färdig. "Mina listor" är den enda skärmen som ser ut som en inställningssida och inte som Kassen-appen. Den har dessutom en riktig bugg (dubbla listor). Rätta punkt 1–3, så är appen färdig. Punkt 4 är valfri.

## Loop 3-förslagen: OK/inte OK

| # | Förslag | Status |
|---|---|---|
| 1 | Tom första lista: Kassen, "Vad ska ni handla?" och fokus i fältet | **OK** (rad 421, 428) |
| 2 | Ny vara scrollas in och tonar in på 180 ms från 0,98, inte vid reduced-motion | **OK** (rad 65–67, 377–378) |
| 3 | Ensam: bara ett orange "+", rutan heter "Handla tillsammans" | **OK** (rad 52, 415–416) |
| 4 | Vibration vid avbockning och `[12,60,12]` vid sista varan, kopplat till handlingen | **OK** (rad 349, 353) |
| 5a | "Vem lade till" i grått med ring | **OK** (rad 76) |
| 5b | "Står redan på listan" | **Inte gjort, och det gör inget.** Texten är medvetet kvar som "Denna vara finns redan i listan" och är konsekvent på båda ställena. Släpp punkten. |

## Topp 4

### 1. Spärr mot dubbeltryck (bugg, skärmbild 10)
**Problem:** `create` (rad 251) har ingen spärr. Enter och tryck, eller två snabba tryck, ger två listor med samma namn som inte går att skilja åt. Samma sak gäller `invite` (rad 584): andra försöket blir ett felmeddelande eller ett dubbelt mejl. `AddBar` är redan skyddad, eftersom fältet töms direkt.

| Före | Efter | Varför |
|---|---|---|
| `const create = async (e) => { e?.preventDefault(); …` | `const busy = useRef(false);` och i `create`: `if (busy.current) return; busy.current = true;` Sätt `busy.current = false` i felgrenen. Lyckas det byter man skärm ändå. | Förebygger fel (Nielsen 5). En rad. Täcker också att `load()` kan köra `create()` två gånger (först vid start och sedan via `online`). |
| `invite` (rad 584) | Samma `useRef`-spärr, som släpps i `finally`. Knappen får `disabled` medan anropet pågår, som "Skicka länk" | Samma mönster som på välkomstsidan (konsekvens). |

### 2. Listkorten får färg, som resten av appen
**Problem:** Skärmbild 10 består av tre vita kort med grå text och samma orangea "C" på båda. Listvyn har pastellbrickor och Kassen. Den här skärmen har inget av det, så den känns som en annan app (smak 5). Ens egen avatar på varje kort säger ingenting när man är ensam. Det var samma problem som rubriken i listvyn hade i loop 3.

| Före | Efter | Varför |
|---|---|---|
| `<b>${l.name}</b>` först i kortet (rad 268) | En `.tile` före namnet med `background: Object.values(CATS)[i % 11].bg` och listans första bokstav (900, 20 px, `--ink`) | Samma pastellbricka som på varorna. Två listor ser olika ut direkt. Ingen ny färg och ingen ny CSS-klass. |
| Avatarer på alla kort (rad 269) | Visa bara `avs` när `l.members.length > 1` | Samma regel som i listvyn. Avatarerna syns bara när de berättar något: att listan är delad. |
| `0 kvar` | Är `kvar === 0` och listan har varor: `<span style="color:var(--green-dark);font-weight:800">Klart</span>`. Är listan tom: visa inget | Man ser vilka listor som är klara utan att räkna. Grönt betyder klart (smak 4). |

### 3. "+ Ny lista" i grönt och ett tomt läge som välkomnar
**Problem:** Det enda man kan göra här, utöver att öppna en lista, är grått (`color: var(--muted)`, rad 270) och ser avstängt ut (signifier, Norman). Har man raderat eller lämnat alla listor består skärmen bara av den grå knappen (smak 5).

| Före | Efter | Varför |
|---|---|---|
| `style=${{ justifyContent:'center', color:'var(--muted)' }}` | `color: 'var(--green-dark)', fontWeight: 800` | Grönt betyder lägg till (smak 4). Det blir skärmens enda sak som sticker ut. |
| `lists.length === 0` visar bara knappen | Visa först samma `.cheer` som listvyn: Kassen (small) och "Vad ska ni handla?" | Samma block och samma ord som den tomma listan. Ingen ny text. |

### 4. (Valfri) Logga ut får en träffyta på 44 px
`.link` (rad 109) är ungefär 42 px hög. Lägg till `min-height:44px`. Det gäller också "Radera listan".

## Behåll

1. **Listvyn som den är nu.** Den orange "+" när man är ensam, den gröna "+" nederst, bocken i 350 ms och vibrationen. Den är färdig. Rör den inte.
2. **"Vad ska ni handla?" och "Allt i korgen!" med Kassen.** De två ögonblicken ger appen dess personlighet. Återanvänd dem, som i punkt 3, i stället för att hitta på nya.
3. **Att man landar direkt i den senaste listan** (`lastList`). Mina listor är en sida man sällan besöker, och den ska få förbli liten.

## Bör inte göras

- **Färgväljare eller ikonväljare för listor.** Appen väljer färgen själv (smak 6).
- **Dra för att sortera listor, eller svep för att radera dem.** Det är för få listor för att det ska löna sig. Radering finns redan i "Handla tillsammans".
- **Datum, "senast ändrad" eller antal varor totalt på korten.** Mer text och ingen nytta. "Kvar" räcker.
- **Spärra dubbla listnamn med ett felmeddelande.** Spärren i punkt 1 och färgbrickan i punkt 2 räcker. Två egna listor med samma namn är användarens val.
- **Fler animationer** (korten som glider in och liknande). Skärmen besöks sällan och ska vara lugn.

## Är appen färdig?

**Ja, efter punkt 1–3.** Det är ungefär 15 rader. Fler UX-loopar behövs inte. Lägg loop 5 på ett test på en riktig Android-telefon (tangentbord, vibration och scroll), inte på mer design.
