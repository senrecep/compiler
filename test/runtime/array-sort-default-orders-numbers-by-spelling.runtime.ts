//! expect: edges=-0.000001 -0.5 -12 -12.5 -125 -9.99e-7 -Infinity 0 -0 0.000001 0.000001 0.1 0.3 0.30000000000000004 1 1.25 1.5e-7 10 100 1000000.5 12 12.5 123456789012345680000 125 13.5 1e+21 7205759403792794 72057594037927940 9.99e-7 9007199254740991 9007199254740992 9007199254740994 99.99999999999999 999999.5 Infinity NaN
//! expect: mixed=-0.5 0 1 10 12 12.5 12.5a 125 1e-7 2 9007199254740992
//! expect: walk=-0.125 1725897539321856 99960 523492735
// `sort()` with no comparator orders numbers by their ToString, and the
// runtime answers most such comparisons from the values without spelling
// them: 0 and magnitudes from 1e-6 up to 2^53, where ToString uses fixed
// notation. `edges` puts values from both sides of those bounds, signs, -0,
// shared integer digits and prefixes such as 12, 12.5 and 125 in one sort.
// 2^56 spells 72057594037927940, so it sorts after 7205759403792794; an
// upper bound past 2^53 would compare their values and reverse them. `mixed`
// does the same through a dynamic array. `walk` sorts 3,000 generated values
// and prints a digest of the result.

const spell = (value: number): string => (Object.is(value, -0) ? '-0' : String(value))

const edges: number[] = [
  125,
  12.5,
  12,
  13.5,
  1.25,
  -12.5,
  -125,
  -12,
  -0.5,
  0,
  -0,
  0.1,
  0.3,
  0.30000000000000004,
  1e-6,
  9.99e-7,
  1.5e-7,
  9007199254740992,
  9007199254740991,
  9007199254740993.5,
  72057594037927936,
  7205759403792794,
  1e21,
  123456789012345680000,
  99.99999999999999,
  100,
  10,
  1,
  NaN,
  Infinity,
  -Infinity,
  -1e-6,
  -9.99e-7,
  0.000001,
  1000000.5,
  999999.5
]
edges.sort()
console.log('edges=' + edges.map(spell).join(' '))

const mixed: any[] = JSON.parse('[125, 12.5, "12.5a", 12, -0.5, 0, 1e-7, 9007199254740993, 2, "1", 10]')
mixed.sort()
console.log('mixed=' + mixed.map((value) => String(value)).join(' '))

let seed = 12345
const next = (): number => {
  seed = (seed * 16807) % 2147483647
  return seed
}
const walk: number[] = []
for (let index = 0; index < 3000; index++) {
  const raw = next()
  const kind = raw % 5
  if (kind === 0) walk.push(raw % 100000)
  else if (kind === 1) walk.push(-(raw % 1000) / 8)
  else if (kind === 2) walk.push(raw / 1000)
  else if (kind === 3) walk.push(raw / 2147483647)
  else walk.push(raw * 4194304)
}
walk.sort()
let digest = 0
const joined = walk.map(spell).join(',')
for (let index = 0; index < joined.length; index++) digest = (digest * 31 + joined.charCodeAt(index)) % 1000000007
console.log('walk=' + spell(walk[0]!) + ' ' + spell(walk[1500]!) + ' ' + spell(walk[2999]!) + ' ' + String(digest))
