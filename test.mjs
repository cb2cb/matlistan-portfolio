import assert from 'node:assert/strict';
import { guessCategory, findDuplicate, sortByCategory, posBetween, applyQ, enqueue, qtyConflict } from './logic.js';

assert.equal(guessCategory('Mjölk'), 'mejeri');
assert.equal(guessCategory('jordgubbsyoghurt'), 'mejeri');
assert.equal(guessCategory('Bananer'), 'frukt');
assert.equal(guessCategory('ostbågar'), 'snacks');
assert.equal(guessCategory('Prästost'), 'ost');
assert.equal(guessCategory('fryst spenat'), 'fryst');
assert.equal(guessCategory('Olivolja'), 'skafferi');
assert.equal(guessCategory('Kattmat'), 'ovrigt');
// Sammansatta ord: sista ledet avgör, även när ett delord finns i en annan kategori.
for (const [n, c] of [['laxfilé', 'kott'], ['köttbullar', 'kott'], ['fiskbullar', 'kott'], ['kanelbullar', 'brod'],
  ['tomatsoppa', 'skafferi'], ['blomkålssoppa', 'skafferi'], ['chilisås', 'skafferi'], ['potatismos', 'skafferi'],
  ['lökpulver', 'skafferi'], ['kokosmjölk', 'skafferi'], ['ostron', 'kott'], ['disksvamp', 'hushall'],
  ['kaffefilter', 'hushall'], ['filmjölk', 'mejeri'], ['Morötter', 'frukt'], ['champinjoner', 'frukt'],
  // Loop 2: vanliga varor som saknades eller hamnade fel på en delsträng (kakor, smör, te).
  ['hummus', 'snacks'], ['tofu', 'skafferi'], ['pesto', 'skafferi'], ['pannkakor', 'fryst'], ['smördeg', 'fryst'],
  ['pommes frites', 'fryst'], ['hamburgare', 'kott'], ['barnmat', 'skafferi'], ['pizzadeg', 'brod'], ['lasagneplattor', 'skafferi'],
  ['ströbröd', 'skafferi'], ['leverpastej', 'kott'], ['kaviar', 'kott'], ['oliver', 'skafferi'], ['majs', 'skafferi'], ['majskolv', 'frukt'],
  ['salsa', 'skafferi'], ['tacoskal', 'skafferi'], ['nachos', 'snacks'], ['wraps', 'brod'], ['skyr', 'mejeri'], ['havredryck', 'mejeri'],
  ['kombucha', 'dryck'], ['plåster', 'hushall'], ['tandtråd', 'hushall'], ['falafel', 'fryst'], ['pizza', 'fryst'], ['välling', 'skafferi'],
  ['marmelad', 'skafferi'], ['saffran', 'skafferi'], ['gnocchi', 'skafferi'], ['pytt i panna', 'fryst'], ['te', 'skafferi'], ['smör', 'mejeri'],
  // Loop 3: kryddor, örter, ostar och tahini. Äggplanta får inte bli "ägg".
  ['timjan', 'skafferi'], ['rosmarin', 'skafferi'], ['curry', 'skafferi'], ['oregano', 'skafferi'], ['paprikapulver', 'skafferi'],
  ['spiskummin', 'skafferi'], ['kardemumma', 'skafferi'], ['gurkmeja', 'skafferi'], ['muskot', 'skafferi'], ['lagerblad', 'skafferi'], ['garam masala', 'skafferi'],
  ['chiliflakes', 'skafferi'], ['tahini', 'skafferi'], ['mynta', 'frukt'], ['ricotta', 'ost'], ['mascarpone', 'ost'], ['burrata', 'ost'], ['chèvre', 'ost'],
  ['Chevre', 'ost'], ['getost', 'ost'], ['pecorino', 'ost'], ['gorgonzola', 'ost'], ['äggplanta', 'frukt'], ['ägg', 'mejeri'], ['paprika', 'frukt'],
  ['chili', 'frukt'], ['svartpeppar', 'skafferi'], ['currypasta', 'skafferi'], ['ingefära', 'frukt']])
  assert.equal(guessCategory(n), c, n);


assert.ok(findDuplicate([{ name: 'Mjölk' }], '  mjölk '));
assert.equal(findDuplicate([{ name: 'Mjölk' }], 'Filmjölk'), undefined);

const it = (id, category) => ({ id, category });
// Gruppen hamnar där dess första vara står: frukten efter brödet, morot som hamnat sist följer med.
const sorted = sortByCategory([it('surdeg', 'brod'), it('banan', 'frukt'), it('x', 'ovrigt'), it('äpple', 'frukt'), it('mjölk', 'mejeri'), it('morot', 'frukt')]);
assert.deepEqual(sorted.map((x) => x.id), ['surdeg', 'banan', 'äpple', 'morot', 'x', 'mjölk']);
// Fallet från live-testet: frukt först ska ge frukt först, inte mejeri.
const live = sortByCategory([it('bananer', 'frukt'), it('mjölk', 'mejeri'), it('äpplen', 'frukt'), it('prästost', 'ost'), it('olivolja', 'skafferi'), it('morötter', 'frukt')]);
assert.deepEqual(live.map((x) => x.id), ['bananer', 'äpplen', 'morötter', 'mjölk', 'prästost', 'olivolja']);
// En sorterad lista ändras inte (då döljs knappen).
assert.deepEqual(sortByCategory(live), live);
// Övrigt-varor klumpas inte ihop.
assert.deepEqual(sortByCategory([it('a', 'ovrigt'), it('b', 'frukt'), it('c', 'ovrigt')]).map((x) => x.id), ['a', 'b', 'c']);

assert.equal(posBetween(1, 2), 1.5);
assert.equal(posBetween(null, 1), 0);
assert.equal(posBetween(3, null), 4);

// Offline-kön läggs ovanpå serverns varor: ny vara (bara för rätt lista), borttagen, ändrad, och i ordning.
const srv = [{ id: 'a', list_id: 'L', name: 'Mjölk', done: false }, { id: 'b', list_id: 'L', name: 'Bröd', done: false }];
const q = [
  { t: 'insert', rows: [{ id: 'c', list_id: 'L', name: 'Ost' }, { id: 'x', list_id: 'M', name: 'Annan lista' }] },
  { t: 'insert', rows: [{ id: 'a', list_id: 'L', name: 'Mjölk' }] }, // finns redan hos servern: ingen dubblett
  { t: 'delete', ids: ['b'] },
  { t: 'update', id: 'a', p: { done: true } },
  { t: 'update', id: 'a', p: { done: false } }, // ångrad: den sista vinner
];
assert.deepEqual(applyQ(srv, 'L', q), [{ id: 'a', list_id: 'L', name: 'Mjölk', done: false }, { id: 'c', list_id: 'L', name: 'Ost' }]);
assert.deepEqual(applyQ(srv, 'L', []), srv);
assert.equal(srv.length, 2); // serverns lista ändras inte
// Offline-kön: antal på en ny vara hamnar i tillägget, flera antalsändringar blir en och behåller base.
const ins = { t: 'insert', rows: [{ id: 'n', qty: 1 }] };
assert.deepEqual(enqueue([ins], { t: 'update', id: 'n', p: { qty: 3 }, base: 1 }), [{ t: 'insert', rows: [{ id: 'n', qty: 3 }] }]);
const q1 = enqueue([], { t: 'update', id: 'm', p: { qty: 2 }, base: 1, name: 'Mjölk' });
assert.deepEqual(enqueue(q1, { t: 'update', id: 'm', p: { qty: 3 }, base: 2, name: 'Mjölk' }), [{ t: 'update', id: 'm', p: { qty: 3 }, base: 1, name: 'Mjölk' }]);
assert.equal(enqueue(q1, { t: 'update', id: 'm', p: { done: true } }).length, 2);
// Krock bara om den andra ändrat till något annat än både utgångsläget och mitt val.
assert.equal(qtyConflict(3, 1, 2), true);
assert.equal(qtyConflict(1, 1, 2), false);
assert.equal(qtyConflict(2, 1, 2), false);
assert.equal(qtyConflict(null, 1, 2), false);
console.log('alla tester ok');
