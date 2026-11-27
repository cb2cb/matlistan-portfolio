// Ren logik utan DOM: kategorier, dubbletter och sortering. Testas med `node test.mjs`.

export const CATS = {
  frukt:    { name: 'Frukt & grönt', bg: '#e8f6df' },
  brod:     { name: 'Bröd',          bg: '#fdebd3' },
  mejeri:   { name: 'Mejeri',        bg: '#e5effb' },
  ost:      { name: 'Ost',           bg: '#fff3cf' },
  kott:     { name: 'Kött & fisk',   bg: '#fbe3e3' },
  fryst:    { name: 'Fryst',         bg: '#e2f4fb' },
  skafferi: { name: 'Skafferi',      bg: '#f5eedd' },
  snacks:   { name: 'Snacks',        bg: '#efe6ff' },
  dryck:    { name: 'Dryck',         bg: '#fff0de' },
  hushall:  { name: 'Hushåll',       bg: '#eef1f5' },
  ovrigt:   { name: 'Övrigt',        bg: '#f8ecdc' },
};

const WORDS = {
  // frukt, banan och gront hör alla till kategorin "Frukt & grönt" men får egna ikoner.
  frukt: 'äpple äpplen päron apelsin apelsiner clementin mandarin citron lime grapefrukt kiwi mango ananas melon vattenmelon druvor druva jordgubb jordgubbar hallon blåbär lingon björnbär plommon persika nektarin avokado frukt',
  banan: 'banan bananer',
  gront: 'tomat tomater gurka sallad isberg ruccola spenat grönkål kål vitkål rödkål blomkål broccoli morot morötter palsternacka rotselleri selleri purjo lök rödlök gul lök vitlök schalotten potatis sötpotatis paprika chili zucchini aubergine squash pumpa majskolv sparris svamp champinjoner kantareller ingefära örter basilika persilja dill koriander gräslök rädisor rödbetor bönor ärtor sugarsnaps grönsaker äggplanta mynta salvia',
  brod: 'pizzadeg bröd limpa surdeg baguette fralla frallor bullar bulle knäckebröd tunnbröd rostbröd toast tortilla tortillas pitabröd pita hamburgerbröd korvbröd kaka croissant scones skorpor kanelbullar wraps',
  mejeri: 'mjölk filmjölk fil yoghurt kvarg grädde vispgrädde matlagningsgrädde gräddfil crème fraiche smör margarin bregott keso kesella ägg havremjölk sojamjölk mellanmjölk lättmjölk skyr havredryck sojadryck',
  ost: 'ost prästost herrgård grevé cheddar mozzarella parmesan fetaost feta halloumi brie gouda färskost philadelphia västerbotten ricotta mascarpone burrata chèvre chevre getost pecorino gorgonzola manchego emmentaler gruyère',
  kott: 'kött köttfärs färs fläskfärs nötfärs kyckling kycklingfilé kycklinglår fläsk fläskfilé karré bacon skinka korv falukorv prinskorv chorizo salami pålägg biff entrecote oxfilé lamm fisk lax torsk sej räkor tonfisk sill makrill kräftor musslor kalkon filé laxfilé köttbullar fiskbullar ostron hamburgare leverpastej kaviar',
  fryst: 'fryst frysta glass glasspinnar fryspizza pommes frysgrönsaker isbitar fiskpinnar pizza pannkakor pannkaka smördeg frites falafel pytt',
  skafferi: 'pasta spaghetti makaroner ris nudlar couscous bulgur quinoa mjöl vetemjöl socker strösocker florsocker salt peppar krydda kryddor olja olivolja rapsolja vinäger balsamico ketchup senap majonnäs soja sojasås buljong fond krossade tomatpuré konserv kikärtor linser havregryn müsli flingor cornflakes gryn honung sylt nutella jordnötssmör kaffe te kakao bakpulver jäst vaniljsocker kanel russin nötter mandlar soppa sås mos pulver kokosmjölk pesto barnmat välling lasagneplattor ströbröd marmelad oliver majs salsa tacoskal saffran gnocchi tofu tahini timjan rosmarin oregano curry paprikapulver spiskummin kummin kardemumma gurkmeja muskot kryddpeppar lagerblad kryddnejlika cayennepeppar chiliflakes garam masala',
  snacks: 'chips ostbågar popcorn godis choklad lösgodis kex kakor dip nötmix snacks cashew jordnötter tuggummi hummus nachos',
  dryck: 'juice läsk cola fanta sprite vatten kolsyrat mineralvatten öl vin cider saft smoothie energidryck lättöl kombucha',
  hushall: 'toapapper toalettpapper hushållspapper diskmedel tvättmedel sköljmedel soppåsar påsar folie bakplåtspapper plastfolie servetter tändstickor batterier glödlampa disktabletter maskindisk diskborste svamp tvål handtvål schampo balsam tandkräm tandborste deodorant bindor tamponger blöjor våtservetter rengöring disksvamp filter kaffefilter plåster tandtråd',
};

const CAT_OF = { banan: 'frukt', gront: 'frukt' };
const INDEX = [];
for (const [key, list] of Object.entries(WORDS))
  for (const w of list.split(' ')) INDEX.push([w, CAT_OF[key] || key, key]);

export const norm = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ');

// Svenska sammansättningar: sista ledet avgör ("jordgubbsyoghurt" = mejeri).
// Därför vinner det ord som slutar sist i namnet, och vid lika det längsta.
function match(name) {
  const n = norm(name || '');
  let best = null;
  for (const [w, cat, key] of INDEX) {
    const i = n.lastIndexOf(w);
    if (i < 0) continue;
    const end = i + w.length;
    if (!best || end > best.end || (end === best.end && w.length > best.len)) best = { end, len: w.length, cat, key };
  }
  return best;
}

export function guessCategory(name) {
  if (/\bfryst|\bfrysta/.test(norm(name))) return 'fryst';
  return match(name)?.cat || 'ovrigt';
}

export const findDuplicate = (items, name) => items.find((it) => norm(it.name) === norm(name));

// Grupperar varor av samma kategori.
// Varje kategori hamnar där dess första vara står, så användarens egen ordning styr. "Övrigt" grupperas aldrig: de står kvar där de står.
export function sortByCategory(items) {
  const groups = new Map();
  items.forEach((it, i) => {
    const key = it.category === 'ovrigt' ? 'ovrigt:' + it.id : it.category;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ it, i });
  });
  const anchor = (g) => g[0].i;
  return [...groups.values()]
    .sort((a, b) => anchor(a) - anchor(b))
    .flatMap((g) => g.map((x) => x.it));
}

// Ny position mellan två grannar (bråktal), så att bara den flyttade raden ändras.
export function posBetween(before, after) {
  if (before == null && after == null) return 1;
  if (before == null) return after - 1;
  if (after == null) return before + 1;
  return (before + after) / 2;
}

// Lägger köade offline-ändringar (q) ovanpå serverns varor, så att en hämtning inte skriver över dem.
export const applyQ = (items, listId, q) => q.reduce((cur, op) =>
  op.t === 'insert' ? [...cur, ...op.rows.filter((r) => r.list_id === listId && !cur.some((x) => x.id === r.id))]
  : op.t === 'delete' ? cur.filter((x) => !op.ids.includes(x.id))
  : cur.map((x) => (x.id === op.id ? { ...x, ...op.p } : x)), items);

// Lägger en ändring i offline-kön. Ändringar av en vara som bara finns i kön (ny vara) läggs in i själva tillägget,
// och flera antalsändringar av samma vara blir en, så att base (antalet innan man ändrade) blir kvar till krockkontrollen.
export function enqueue(q, op) {
  if (op.t === 'update') {
    const i = q.findIndex((o) => o.t === 'insert' && o.rows.length === 1 && o.rows[0].id === op.id);
    if (i >= 0) return q.map((o, j) => (j === i ? { ...o, rows: [{ ...o.rows[0], ...op.p }] } : o));
    const k = op.base != null ? q.findIndex((o) => o.t === 'update' && o.id === op.id && o.base != null) : -1;
    if (k >= 0) return q.map((o, j) => (j === k ? { ...o, p: op.p } : o));
  }
  return [...q, op];
}

// Krock: någon annan har ändrat antalet medan man var offline, till något annat än det man själv valde.
export const qtyConflict = (theirs, base, mine) => theirs != null && theirs !== base && theirs !== mine;
