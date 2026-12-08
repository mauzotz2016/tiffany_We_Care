// Run ONCE. Adds only what is missing to your EXISTING database (does not delete anything).
//   npm i node-appwrite
//   KEY=<api key with databases.read/write> node setup-additions.mjs
import { Client, Databases, Permission, Role } from 'node-appwrite';
const DB = '6b127e53003d74956144';
const c = new Client().setEndpoint('https://fra.cloud.appwrite.io/v1').setProject('6b127df100308f7cbb9c').setKey(process.env.KEY);
const db = new Databases(c), ok = p => p.catch(e => console.log('  note:', e.message));
const U = Role.users();

// 1. tickets: guests may create; logged-in staff may read + update
const col = await db.getCollection(DB, 'tickets');
await db.updateCollection(DB, 'tickets', col.name, [Permission.create(Role.any()), Permission.read(U), Permission.update(U)], col.documentSecurity, col.enabled);
// 2. tickets: new "history" attribute
await ok(db.createStringAttribute(DB, 'tickets', 'history', 20000, false));
// 3. messages collection (admin <-> staff chat)
await ok(db.createCollection(DB, 'messages', 'messages', [Permission.create(U)], true));
for (const [k, s] of [['staffId',40],['fromId',40],['fromName',100],['text',2000]]) await ok(db.createStringAttribute(DB, 'messages', k, s, false));
await new Promise(r => setTimeout(r, 5000));
await ok(db.createIndex(DB, 'messages', 'by_staff', 'key', ['staffId']));
// 4. info: check sizes of notes / concerns (need >= 1000 / 300)
console.log((await db.listAttributes(DB, 'tickets')).attributes.map(a => `${a.key}${a.size ? '(' + a.size + ')' : ''}`).join(', '));
console.log('Done.');
