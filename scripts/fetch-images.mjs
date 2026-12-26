// Downloads the food photography used by the Royal Food Hub menu into public/images.
// Usage: node scripts/fetch-images.mjs
// Photos are free-to-use Unsplash images. Several candidate photos are tried for
// every target so the script still works if one photo is unavailable.
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('public/images');
fs.mkdirSync(OUT, { recursive: true });

const TARGETS = {
  hero: ['1517248135467-4c7edcad34c4', '1414235077428-338989a2e8c0', '1552566626-52f8b828add9'],
  about: ['1552566626-52f8b828add9', '1517248135467-4c7edcad34c4', '1424847651672-bf20a4b0982b'],
  deals: ['1555939594-58d7cb561ad1', '1504674900247-0877df9cc836', '1544025162-d76694265947'],
  'chicken-biryani': ['1631452180519-c014fe946bc7', '1601050690597-df0568f70950', '1585032226651-759b368d7246'],
  'beef-biryani': ['1603133872878-684f208fb84b', '1601050690597-df0568f70950', '1631452180519-c014fe946bc7'],
  pulao: ['1633945274405-b6c8069047b0', '1603133872878-684f208fb84b', '1631452180519-c014fe946bc7'],
  pizza: ['1513104890138-7c749659a591', '1565299624946-b28f40a0ae38', '1594007654729-407eedc4be65'],
  'chicken-burger': ['1568901346375-23c9450c58cd', '1550547660-d9450f859349', '1551782450-a2132b4ba21d'],
  'beef-burger': ['1551782450-a2132b4ba21d', '1550547660-d9450f859349', '1568901346375-23c9450c58cd'],
  'zinger-burger': ['1571091718767-18b5b1457add', '1568901346375-23c9450c58cd', '1550547660-d9450f859349'],
  bbq: ['1544025162-d76694265947', '1555939594-58d7cb561ad1', '1529193591184-b1d58069ecdd'],
  'chicken-tikka': ['1603894584373-5ac82b2ae398', '1603360946369-dc9bb6258143', '1599487488170-d11ec9c172f0'],
  'malai-boti': ['1599487488170-d11ec9c172f0', '1603360946369-dc9bb6258143', '1603894584373-5ac82b2ae398'],
  'chinese-rice': ['1603133872878-684f208fb84b', '1512058564366-18510be2db19', '1585032226651-759b368d7246'],
  'chow-mein': ['1585032226651-759b368d7246', '1612929633738-8fe44f7ec841', '1552611052-33e04de081de'],
  fries: ['1573080496219-bb080dd4f877', '1576107232684-1279f390859f', '1630384060421-cb20d0e0649d'],
  sandwiches: ['1528735602780-2552fd46c7af', '1553909489-cd47e0907980', '1561758033-d89a9ad46330'],
  'cold-drinks': ['1622483767028-3f66f32aef97', '1554866585-cd94860890b7', '1581006852262-e4307cf6283a'],
  'fresh-juices': ['1600271886742-f049cd451bba', '1613478223719-2ab802602423', '1466978913421-dad2ebd01d17'],
  desserts: ['1551024506-0bccd828d307', '1563805042-7684c019e1cb', '1565958011703-44f9829ba187'],
  'family-deals': ['1504674900247-0877df9cc836', '1546069901-ba9599a7e63c', '1555939594-58d7cb561ad1']
};

async function tryDownload(id, file) {
  const url = `https://images.unsplash.com/photo-${id}?w=700&q=70&auto=format&fit=crop`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) return false;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 15000) return false;
    fs.writeFileSync(file, buf);
    return true;
  } catch {
    return false;
  }
}

let ok = 0;
for (const [name, candidates] of Object.entries(TARGETS)) {
  const file = path.join(OUT, `${name}.jpg`);
  if (fs.existsSync(file) && fs.statSync(file).size > 15000) { ok++; continue; }
  let done = false;
  for (const id of candidates) {
    if (await tryDownload(id, file)) { done = true; break; }
  }
  console.log(`${done ? 'OK  ' : 'MISS'} ${name}`);
  if (done) ok++;
}
console.log(`Downloaded ${ok}/${Object.keys(TARGETS).length} images into public/images`);
if (ok < Object.keys(TARGETS).length) process.exitCode = 1;
