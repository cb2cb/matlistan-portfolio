# Loop 1 – vad huvudsessionen såg i live-testet (2026-11-26)

Testat på https://matlistan.pages.dev, inloggad med magisk länk (fungerar).
Skärmbilder: `docs/skarmbilder-loopar/1–6`. Skärmbilderna är tagna i ett brett fönster; appen är byggd för mobil (max 520 px).

Fungerar: inloggning, skapa lista, lägga till med Enter, dubblettbubblan, avbockning flyttar till "I korgen", Sonner-toast med "Ångra", Vaul-rutan "Dela listan".

Fel och skav:
1. **Sorteringen:** ordningen var Bananer, Mjölk, Äpplen, Prästost, Olivolja, Morötter. Efter "Sortera efter kategori" kom Mjölk först, före frukten, fast användaren började med frukt. Orsak: `sortByCategory` i `logic.js` använder medianplatsen. Gruppen borde troligen hamna där dess första vara står.
2. **Ikoner:** Morötter och Bananer får äpplet (Frukt & grönt). Det ser fel ut. Fundera på några fler vanliga varuikoner (banan, morot, ägg, kyckling) eller en neutralare grönsaksikon.
3. Bubblan "Denna vara finns redan i listan" täcker rubriken och sorteringsknappen en stund. Det är okej, men raden som redan finns syns inte tydligt markerad (flash-animationen syns knappt).
4. Inte testat: dra för att ändra ordning (kräver touch), två personer samtidigt, offline.
