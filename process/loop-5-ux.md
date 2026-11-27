# Loop 5 – UX-slutgranskning (Matlistan)

Underlag: `index.html` (660 rader), `loop-4-ux.md`, `loop-4-andringar.md`, `loop-5-observationer.md`, `manifest.webmanifest` och skärmbild 11.

**Slutbetyg: 9/10.** Appen är färdig att använda. Det som återstår är tre små brister (cirka 10 rader) och ett test på en riktig telefon. Fler designloopar behövs inte.

## Loop 4-förslagen: OK/inte OK

| # | Förslag | Status |
|---|---|---|
| 1 | Spärr mot dubbeltryck i `create` och `invite`, och "Bjud in" avstängd medan inbjudan skickas | **OK** (rad 255–263, 615–630). Dessutom svarar 23505 med "Hen är redan med i listan". |
| 2a | Pastellbricka med första bokstaven på listkorten | **OK** (rad 278). På skärmbild 11 ser de två "Veckohandling" olika ut (grön/orange), alltså fungerar det. |
| 2b | Avatarer bara när listan är delad | **OK** (rad 280) |
| 2c | Grönt "Klart", inget för tom lista | **OK** (rad 279) |
| 3a | "+ Ny lista" i grönt, 800 | **OK** (rad 282). Det enda som sticker ut på skärmen. |
| 3b | Kassen och "Vad ska ni handla?" när det inte finns några listor | **OK** (rad 274) |
| 4 | `.link` 44 px | **OK** (rad 109) |

## Sista brister (högst 3)

### 1. Androids bakåtgest stänger appen i stället för att gå till "Mina listor"
**Problem:** Navigeringen sker bara i state (`setListId`, rad 196 och 207) och lägger inget i historiken. I en installerad app på Android stänger bakåtsvepet då hela appen när man står i en lista, också när appen startar direkt i den senaste listan (`lastList`). Androidanvändare sveper bakåt hela tiden (Nielsen 3: kontroll och frihet). Bekräfta det först på telefonen (test 15). Fixa sedan.

| Före | Efter | Varför |
|---|---|---|
| Ingen historik (rad 206–207) | I `App`: `useEffect(() => { if (listId && !history.state?.l) history.pushState({ l: 1 }, ''); }, [listId]);` och `useEffect(() => { const p = () => setListId(null); addEventListener('popstate', p); return () => removeEventListener('popstate', p); }, []);` | Bakåt från en lista leder till Mina listor, och nästa bakåt stänger appen. Det är så alla appar fungerar. Cirka 3 rader, och inget nytt på skärmen. |
| `onBack=${() => open(null)}` (rad 212) | `onBack=${() => (history.state?.l ? history.back() : open(null))}` | Pilen och gesten gör samma sak, och historiken växer inte för varje tryck. `onDeleted` och "Listan finns inte längre" använder samma `onBack`. |
| Vaul-rutorna | Rör dem inte nu. Om test 15 visar att bakåt stänger appen när "Ändra vara" är öppen: samma `pushState`/`popstate` i `Sheet` (rad 579). | Bara om telefonen visar att det behövs. |

### 2. Utloggning utan nät gör ingenting synligt (fel 7 från testanvändarna)
**Problem:** `signOut` (rad 185) tömmer cachen och anropar sedan `sb.auth.signOut()`. Den förvalda inställningen (`scope: 'global'`) anropar servern. Misslyckas anropet behåller supabase-js troligen sessionen. Då står man kvar inloggad, men cachen är tömd. Det gäller också "Logga ut" i rutan "Några ändringar är inte sparade än".

| Före | Efter | Varför |
|---|---|---|
| `sb.auth.signOut();` | `sb.auth.signOut({ scope: 'local' });` | Loggar ut på den här telefonen utan att fråga servern. Det man trycker på händer direkt (Norman: återkoppling). Ett ord. |

### 3. Grön text klarar inte kontrastkravet
**Problem:** `--green-dark` (#46a302) på vitt ger 3,2:1. "Klart" (15 px) och "+ Ny lista" behöver 4,5:1 (WCAG AA). Knapparna påverkas inte, eftersom där är grönt bakgrund och skugga.

| Före | Efter | Varför |
|---|---|---|
| `color: 'var(--green-dark)'` (rad 279 och 282) | `color: '#367d00'` (5,1:1) | Samma gröna betydelse, och texten går att läsa i solljus i butiken. Rör inte `--green-dark`, eftersom den ger knapparna deras skugga. |

**Medvetet kvar (inte brister):** fel 8 (titeln skrivs över om partnern byter namn medan man skriver) är så ovanligt att det inte är värt en rad. Dubbeltryck på Lämna/Radera gör ingen skada.

## Testlista för Android-telefonen

Gör testerna i den här ordningen. Bocka av eller skriv vad som hände.

**Installera som app**
1. Öppna matlistan.pages.dev i Chrome → meny → "Installera app" (eller "Lägg till på startskärmen").
2. Ikonen på hemskärmen: är Kassen hel, eller är kanterna avklippta? Manifestet säger `"any maskable"` om samma bild, och Android beskär den till en cirkel.
3. Öppna från ikonen: inget adressfält, och statusfältet har samma krämfärg som appen.

**Inloggning**
4. Begär en länk i den installerade appen och tryck på den i Gmail. Öppnas den i appen eller i Chrome? Är du inloggad när du sedan öppnar appen från ikonen?
5. Bjud in partnern. Hamnar hen direkt i listan och ser "Du är med i …"?

**Tangentbord**
6. Lägg till fem varor i rad med tangentbordets bock. Ligger fältet hela tiden ovanför tangentbordet, och stannar tangentbordet uppe mellan varorna?
7. Syns toasten (till exempel "Denna vara finns redan i listan") ovanför fältet när tangentbordet är uppe?
8. Skriv i "Bjud in"-fältet i rutan "Handla tillsammans". Syns knappen "Bjud in" ovanför tangentbordet?

**Touch och drag**
9. Scrolla en lång lista snabbt med tummen. Bockas något av, eller börjar ett drag av misstag?
10. Tryck på en vara, och tryck igen direkt: avbockningen ångras.
11. Håll inne en vara: efter ungefär 0,3 s vibrerar telefonen och raden lyfts. Dra den till listans botten. Scrollar sidan av sig själv? Kommer det upp någon textmarkering eller meny?
12. Håll inne och släpp utan att röra fingret: varan bockas av en gång, inte två gånger.
13. Dra ned rutan "Ändra vara" med fingret. Stängs den mjukt?

**Vibration**
14. Bocka av en vara: en kort vibration. Bocka av den sista varan: en dubbel vibration och "Allt i korgen!". Testa också med ljudlöst läge och med batterisparläget på (där kan vibrationen vara avstängd, och det är okej).

**Bakåt (brist 1)**
15. Stå i en lista och svep bakåt. Stängs appen? Gör samma sak med rutan "Ändra vara" öppen.

**Nät och två telefoner**
16. Slå på flygplansläget. Lägg till två varor och bocka av en. Stäng appen helt och öppna den igen: allt syns. Slå av flygplansläget: ändringarna kommer fram till partnerns telefon.
17. Båda telefonerna i samma lista: den ena lägger till, den andra bockar av. Syns det hos den andra inom några sekunder?
18. Logga ut i flygplansläget (brist 2). Hamnar du på välkomstsidan?

**Stor text**
19. Ställ in största teckenstorleken i Inställningar → Skärm. Får långa varunamn och listnamn plats, och ligger "+" kvar bredvid fältet?

## Behåll

1. **Listvyn och Mina listor som de är.** Färg, Kassen, den gröna "+" och vibrationen bildar en helhet. Ändra ingen design efter det här.
2. **Kön och tidsstoppet.** Det är det som gör att appen fungerar i en butik med dålig täckning. Det syns inte, men det är appens viktigaste egenskap.

## Bör inte göras

- **Nya funktioner före telefontestet** (mängder, priser, recept, flera färger). Använd appen en vecka på riktigt först.
- **Egen bakåtknapp eller flikrad för Android.** Systemets bakåtgest räcker när brist 1 är fixad.
- **Byta ut `--green-dark` i hela appen** för kontrastens skull. Knapparnas tryckkänsla kommer från den.
- **En banner med "Installera appen".** Chrome erbjuder installationen själv, och en banner blir bara en sak till som sticker ut.
