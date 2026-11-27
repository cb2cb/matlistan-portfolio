# Matlistan – en gemensam matlista för par och familjer

<p>
<img src="docs/skarmbilder-loopar/9-loop2-lista.jpg" width="420" alt="En lista med varor och ikoner per kategori">
<img src="docs/skarmbilder-loopar/6-dela.jpg" width="420" alt="Dela listan via mejl">
</p>

**Live:** https://matlistan.pages.dev

En delad inköpslista där det någon skriver syns direkt hos de andra. Varorna sorteras efter kategori, så att man går rakt genom butiken, och det fungerar även i källarbutiken utan nät.

*English summary at the bottom.*

---

## Problemet

Par och familjer handlar ofta med listor i sms, där varor dubbleras, glöms eller köps två gånger. Matlistan löser fyra saker: **realtidssynk**, **inga dubbletter**, **ordning efter butiken** och att det **fungerar utan nät**.

## Vad appen gör

- Flera listor som man delar genom att bjuda in via mejl. Den man bjuder in behöver inget konto i förväg.
- Kategorin gissas från det man skriver ("2 dl grädde" blir mejeri) och visas med en tecknad ikon.
- Stoppar dubbletter, även med olika stavning av stora och små bokstäver.
- Lägg i korgen, ångra och töm korgen.
- Dra för att ändra ordning. Två personer som drar samtidigt krockar inte.
- Startar och visar listan utan nät (service worker).

---

## Teknik

| Del | Teknik |
|---|---|
| App | React (via esm.sh, `htm` i stället för JSX, inget byggsteg), Sonner (notiser), Vaul (bottenark) |
| Backend | Supabase: Postgres, realtid, magisk inloggningslänk |
| Säkerhet | Row Level Security per lista och medlem, med ett eget säkerhetstest ([`rls-test.sql`](rls-test.sql)) som provar att en utomstående inte kommer åt listan |
| Logik | [`logic.js`](logic.js): kategorigissning, ikonval, dubbletter och sortering, med enhetstester ([`test.mjs`](test.mjs)) |
| Offline | [`sw.js`](sw.js): egna filer hämtas från nätet först, bibliotek och typsnitt från cachen först, och Supabase cachas aldrig |
| Drift | Cloudflare Pages |

**Ordningen utan krockar:** varje rad har en `pos` som är ett bråktal. När man drar en vara får den ett värde mitt emellan grannarna, och bara den raden ändras. Två personer som sorterar samtidigt skriver därför aldrig över varandra.

---

## Så byggdes den: AI-agenter i loopar

Appen byggdes med ett agentflöde som jag designade i Claude Code:

1. **App Builder** bygger enligt mockuper ([`mockups.html`](mockups.html)).
2. **UX-agenten** granskar varje version.
3. **Tio simulerade testpersoner** ([`process/testanvandare.md`](process/testanvandare.md)) går igenom hela flödet och betygsätter. Bland dem finns en pensionär som är ovan vid appar, en person med skärmläsare och en pappa med en lista på 40 varor.
4. App Builder genomför de viktigaste förslagen, och loopen börjar om.

**Resultat över fem loopar:** snittbetyget gick från 5,3 till 6,4, 7,1, 7,2 och sedan 7,6. UX-agenten gav 9/10 i den sista loopen. Varje loop finns dokumenterad i [`process/`](process/).

> Ärligt förbehåll: testpersonerna är AI-simuleringar som bedömer koden, inte riktiga användare. Det som återstår att testa är riktig touch på Android, TalkBack och offline på telefon.

## Kör lokalt

```bash
node test.mjs                 # enhetstester för logiken
python -m http.server 8000    # öppna http://localhost:8000
```

Appen behöver ett Supabase-projekt: kör `schema.sql` och fyll i projektets URL och publika nyckel i `index.html`.

---

## Om projektet

Byggt av **Christian Bergman** 2026. Byggt med AI-agenter i Claude Code som jag har satt upp och styrt. Idén, kraven, designvalen, granskningen och driften har jag gjort själv.

## English summary

A shared grocery list for couples and families: real-time sync, invite by email, automatic category guessing with illustrated icons, duplicate prevention, conflict-free drag-to-reorder (fractional positions) and offline start via a service worker. React (no build step), Supabase (Postgres, realtime, Row Level Security with its own security test), deployed on Cloudflare Pages.
It was built through an **agent loop I designed in Claude Code**: a builder agent, a UX-review agent and ten simulated test users across five iterations (average rating 5.3 → 7.6). The test users are AI simulations, not real people.
