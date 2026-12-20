const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict'), crypto=require('node:crypto');
const html=fs.readFileSync('lemogotchi.html','utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
for(const script of scripts) assert(html.includes('sha256-'+crypto.createHash('sha256').update(script).digest('base64')),'CSP hash mismatch');
const source=scripts[1];
const state=source.slice(0,source.indexOf('const places='));
const saveModule=fs.readFileSync('lemogotchi-save.js','utf8');
const decode=saveModule.slice(saveModule.indexOf('function decode('),saveModule.indexOf('function backupKey('));
assert(html.indexOf('<script src="lemogotchi-save.js"></script>') < html.indexOf(source));
assert(html.includes('<script src="lemogotchi-save.js"></script>'));
assert(html.includes("script-src 'self'"));
const context=vm.createContext({assert});
vm.runInContext(state+'\nconst MAX_SAVE=262144;\n'+decode+`\nassert(valid(fresh())); assert.equal(fresh().coins,100); assert.equal(fresh().stage,0); assert.equal(names.length,6); assert(!valid({...fresh(),coins:-1})); assert(!valid({...fresh(),stage:7})); assert(!valid({...fresh(),stats:{}})); assert(decode(JSON.stringify(fresh()))); assert.equal(decode('{'),null); assert.equal(decode('x'.repeat(MAX_SAVE+1)),null);`,context);
const worker=fs.readFileSync('lemogotchi-sw.js','utf8');
const build=html.match(/Build: (v[^<]+)/)[1].toLowerCase().replaceAll(' ','-');
assert(worker.includes("'lemogotchi-save.js'"));
assert(worker.includes('lemogotchi-'+build), 'Cache and display version mismatch');
console.log('PASS: CSP, initial state, save validation, malformed/oversize save rejection, version consistency');

// Phase 2: exercise actual progression and collection rules in isolation.
// Synthetic state checks are not evidence of normal-play reachability.
function section(start,end){const a=source.indexOf(start),b=source.indexOf(end,a);assert(a>=0&&b>a,`Missing rule boundary: ${start}`);return source.slice(a,b);}
const shopModule=fs.readFileSync('lemogotchi-shop.js','utf8');
assert(html.includes('<script src="lemogotchi-shop.js"></script>'));
assert(html.indexOf('<script src="lemogotchi-shop.js"></script>') < html.indexOf(source));
assert(worker.includes("'lemogotchi-shop.js'"));
const audit=vm.createContext({assert,console});
vm.runInContext(section("'use strict';const KEY",'let devMode=')+
section('const stages=','function count()')+
shopModule+section('function shopStock()','function mysteryRows(')+
section('function adultData()','const priorRender=')+
section('function goals()','const render8=')+
section('const belts=',';')+';\n'+`
let s=upgrade(fresh());
assert(completion()>0 && completion()<100);
assert.equal(JSON.stringify(hours),JSON.stringify([5/60,24,72,144,216,336]));
assert.equal(JSON.stringify(targets),JSON.stringify([5,5,5,3,5,3]));
const catalog=[...foods,...shoes,...hats,...gear,...furniture,...babyItems];
assert.equal(new Set(catalog.map(a=>a[0])).size,catalog.length);
s.stage=1;s.location=3;
assert.deepEqual(shopStock().map(a=>a[0]),babyFoods.map(a=>a[0]));
s.location=6;assert.deepEqual(shopStock().map(a=>a[0]),babyItems.map(a=>a[0]));
s.stage=6;s.location=6;assert(!shopStock().some(a=>a[0]==='smoko'));
s.adult={followers:1000};assert(shopStock().some(a=>a[0]==='smoko'));
s=upgrade({...fresh(),stage:6,cityOwned:true,visited:places.map((_,i)=>i),bag:Object.fromEntries([...shoes,...hats,...gear,...furniture,...babyItems].map(a=>[a[0],1])),pets:Object.fromEntries(pets.map(a=>[a[0],100])),skills:{humour:5,creativity:10,strength:5},boxing:{wins:100},packages:3,adult:{followers:2000,creek:10,fish:5,interview:5,jokes:25,bestStreak:5,street:3,backpackers:3,explore:10}});
assert.equal(completion(),100);
for(const [label,actual,target] of goals().slice(0,-1)) assert(actual>=target,label);
for(const id of [...shoes,...hats,...gear,...furniture,...babyItems].map(a=>a[0])){delete s.bag[id];assert(completion()<100,id);s.bag[id]=1;}
for(const id of pets.map(a=>a[0])){s.pets[id]=99;assert(completion()<100,id);s.pets[id]=100;}
s=upgrade(JSON.parse(JSON.stringify(s)));assert.equal(completion(),100);
console.log('PASS: progression constants, catalog uniqueness, shop gates, synthetic completion and collection requirements, save roundtrip');
`,audit);

// RC16: exercise actual storage adapter and recovery with isolated in-memory storage.
const storageAudit=vm.createContext({assert,console});
vm.runInContext(section("'use strict';const KEY",'let devMode=')+
section('let devMode=','let s=readSave(KEY)')+saveModule+
section('const stages=','function count()')+`
const data=new Map(); const localStorage={getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,String(v))};
const raw=JSON.stringify(fresh());
assert.equal(readSave(KEY),null); assert.equal(observed.get(KEY),null);
localStorage.setItem(KEY,raw); assert.equal(readSave(KEY).coins,100);
for(let i=1;i<=4;i++) remember(KEY,JSON.stringify({...fresh(),coins:i}));
assert.deepEqual(backups(KEY).map(v=>decode(v).coins),[4,3,2]);
remember(KEY,backups(KEY)[0]); assert.equal(backups(KEY).length,3);
localStorage.setItem(KEY,'broken'); assert.equal(readSave(KEY).coins,4);
assert.equal(localStorage.getItem(KEY+'-damaged'),'broken'); assert(recovered.has(KEY));
assert.equal(readSave(TEST_KEY),null); assert.equal(backups(TEST_KEY).length,0);
localStorage.setItem(TEST_KEY,'broken'); assert.equal(readSave(TEST_KEY),null); assert(blocked.has(TEST_KEY));
const denied=createSaveStorage(()=>{throw Error('denied')}); assert.throws(()=>denied.getItem(KEY));
// Exercise extracted persistence functions with the same state and UI contract.
let s=upgrade(fresh()); const ui={}; const $=id=>ui[id]??=( {textContent:''} );
function saveNotice(t){$('notice').textContent=t;$('saveStatus').textContent=t;}
s.coins=123; assert(save()); assert.equal(decode(localStorage.getItem(KEY)).coins,123);
assert(checkpoint()); assert.equal(decode(localStorage.getItem(KEY+'-checkpoint')).coins,123);
s.coins=124; assert(save()); assert.equal(decode(backups(KEY)[0]).coins,123);
localStorage.setItem(KEY,JSON.stringify({...fresh(),coins:999}));
assert.equal(save(),false); assert.equal(decode(localStorage.getItem(KEY)).coins,999);
assert.equal(checkpoint(),false);
console.log('PASS: storage adapter, rolling backups, recovery, developer isolation, denied storage, save/checkpoint and concurrent-write protection');
`,storageAudit);
vm.runInNewContext(shopModule+`
const item=['test','Test',10], pet=['pet','Pet','',20];
let s={coins:30,location:4,stage:3,bag:{},pets:{}};
assert(commitShopPurchase(s,s,4,item,[item]));assert.equal(s.coins,20);assert.equal(s.bag.test,1);
const unchanged=()=>JSON.stringify(s);
let before=unchanged();assert(!commitShopPurchase(s,s,4,item,[item]));assert.equal(unchanged(),before);
s.location=3;assert(commitShopPurchase(s,s,3,item,[item]));assert.equal(s.bag.test,2);assert.equal(s.coins,10);
before=unchanged();assert(!commitShopPurchase(s,{},3,item,[item]));assert(!commitShopPurchase(s,s,4,item,[item]));assert(!commitShopPurchase(s,s,3,item,[]));assert.equal(unchanged(),before);
s.coins=0;before=unchanged();assert(!commitShopPurchase(s,s,3,item,[item]));assert.equal(unchanged(),before);
s.location=7;s.coins=20;assert(commitPetAdoption(s,s,pet));assert.equal(s.coins,0);assert.equal(s.pets.pet,0);assert.equal(s.companion,'pet');
s.coins=20;before=unchanged();assert(!commitPetAdoption(s,s,pet));assert.equal(unchanged(),before);
`,{assert});
console.log('PASS: purchase and adoption commits, repeat food, duplicate ownership, stale state and rejected transactions');

vm.runInNewContext(shopModule+`
let s={stage:1,bag:{apple:2,coffee:1,shoe1:1,hat1:1,gear1:1},stats:{fullness:90},shoe:null,hat:null,hand:null};
const apple=['apple','Apple',8,{fullness:25},'',2];
assert(consumeOwnedFood(s,apple,1000));assert.equal(s.stats.fullness,100);assert.equal(s.bag.apple,1);assert.equal(s.buff.until,121000);
assert(consumeOwnedFood(s,apple,2000));assert(!Object.hasOwn(s.bag,'apple'));
let before=JSON.stringify(s);assert(!consumeOwnedFood(s,apple,3000));assert(!consumeOwnedFood(s,['coffee','Coffee',1,{},'',1],3000));assert.equal(JSON.stringify(s),before);
assert(toggleOwnedEquipment(s,'shoe1',[['shoe1']],[]));assert.equal(s.shoe,'shoe1');assert(!toggleOwnedEquipment(s,'shoe1',[['shoe1']],[]));assert.equal(s.shoe,null);
assert(toggleOwnedEquipment(s,'hat1',[],[['hat1']]));assert.equal(s.hat,'hat1');assert(toggleOwnedEquipment(s,'gear1',[],[]));assert.equal(s.hand,'gear1');
before=JSON.stringify(s);assert(!toggleOwnedEquipment(s,'missing',[],[]));assert.equal(JSON.stringify(s),before);
const home={bed:'old',wall:'painting'},f=['new','New',10,'bed'];
assert.equal(nextFurnitureHome(home,f,'Swap').bed,'new');assert.equal(home.bed,'old');assert.equal(nextFurnitureHome(home,f,'Remove').bed,undefined);assert.equal(nextFurnitureHome(home,f,'Install').wall,'painting');
`,{assert});
console.log('PASS: food consumption, equipment toggles and immutable furniture changes');

// RC22: representative schema fixtures, migration and storage fault injection.
vm.runInNewContext(section("'use strict';const KEY",'let devMode=')+section('let devMode=','let s=readSave(KEY)')+saveModule+section('const stages=','function count()')+`
const data=new Map();let fail=null;
const localStorage={getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>{if(k===fail)throw Error('simulated quota');data.set(k,String(v))}};
const $=()=>({});function saveNotice(){};let s;
for(let stage=0;stage<7;stage++){
 const fixture={...fresh(),stage,coins:9876,petName:'Lemo',generation:3,hall:[{generation:2,days:30,wins:12,date:100}],bag:{apple:4},adult:{followers:1234},boxing:{wins:9},skills:{strength:4},packages:3};
 data.clear();blocked.clear();recovered.clear();data.set(KEY,JSON.stringify(fixture));s=readSave(KEY);
 for(const k of ['stage','coins','petName','generation','packages'])assert.equal(s[k],fixture[k]);
 assert.equal(s.bag.apple,4);assert.equal(s.adult.followers,1234);assert.equal(s.boxing.wins,9);assert.equal(s.skills.strength,4);assert.equal(s.hall[0].wins,12);
 assert(save());assert(checkpoint());assert.equal(readSave(KEY).coins,9876);
}
let legacy=upgrade({...fresh(),stage:6,bag:{white:1,capwhite:1,plant:1},shoe:'white',hat:'capwhite'});
assert.equal(legacy.shoe,'blackrun');assert.equal(legacy.hat,'capblack');assert.equal(legacy.bag.monstera,1);
data.clear();blocked.clear();recovered.clear();data.set(KEY+'-checkpoint',JSON.stringify({...fresh(),coins:4321}));data.set(KEY,'broken');s=readSave(KEY);assert.equal(s.coins,4321);assert(save());assert.equal(data.get(KEY+'-damaged'),'broken');
const before=data.get(KEY);s.coins++;fail=KEY;assert(!save());assert.equal(data.get(KEY),before);fail=null;assert(save());
data.delete(KEY);s=readSave(KEY);assert(s);assert(save());
data.clear();blocked.clear();recovered.clear();data.set(KEY,'broken');assert.equal(readSave(KEY),null);s=fresh();assert(!save());assert.equal(data.get(KEY),'broken');
`,{assert,console});
console.log('PASS: seven stage fixtures, legacy equipment migration, checkpoint recovery, missing primary and write failure protection');

// RC23: earlier chapter activities remain available during boxing and adulthood.
const balance=vm.createContext({assert});
vm.runInContext(section('const gamesByPlace=','let game=')+section('function chapterGames(','function renderGames(')+`
for(let stage=2;stage<=6;stage++) assert(chapterGames(stage,2).some(a=>a[0]==='joke'));
for(let stage=4;stage<=6;stage++) assert(chapterGames(stage,0).some(a=>a[0]==='package'));
assert.equal(chapterGames(1,2).length,0);assert.equal(chapterGames(3,0).length,0);
`,balance);
console.log('PASS: chapter activity availability through boxing and adulthood');
const bond=vm.createContext({assert,Date});
vm.runInContext(`let s={companion:'dre',pets:{dre:0},stats:{energy:100,happiness:0}},msg,bounce;const button={};const $=()=>button;const tone=()=>{},save=()=>{},render=()=>{};`+section('const babyCare=','const babyItems=')+section('function activityEnergyCost(', '}')+'}'+section("$('petBond').onclick=()=>{let id=s.companion;",'function drawPet(')+`
for(let i=0;i<10;i++)button.onclick();assert.equal(s.pets.dre,100);assert.equal(s.stats.energy,50);button.onclick();assert.equal(s.stats.energy,50);s.pets.dre=95;button.onclick();assert.equal(s.pets.dre,100);s.home={blanket:true};s.pets.dre=0;s.stats.energy=100;for(let i=0;i<10;i++)button.onclick();assert.equal(s.pets.dre,100);assert.equal(s.stats.energy,75);`,bond);
console.log('PASS: friendship gain, cap and energy cost');
const rest=vm.createContext({assert,Date});
vm.runInContext(`let s={stage:1,milestones:[0,0],stats:{energy:50},location:0},msg,game=null,cityRound=null,careEnd,careKind,rewardAt,needUntil;let act=()=>{};const tick=()=>{},sleeping=()=>!!s.sleep,careLeft=()=>0,save=()=>{},render=()=>{};`+section('const awakeAct=act;','const nestedShop=')+`
act('rest');assert.equal(s.milestones[1],1);assert(s.sleep);act('rest');assert.equal(s.milestones[1],1);assert(!s.sleep);`,rest);
console.log('PASS: baby rest counts once per sleep start, not wake');

// Release gate: every precached asset must exist, including runtime modules.
const offlineAssets=worker.match(/const assets=\[(.*?)\]\.map/s);
assert(offlineAssets,'Offline asset list missing');
const cachedPaths=[...offlineAssets[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);
assert.equal(new Set(cachedPaths).size,cachedPaths.length);
for(const path of cachedPaths) assert(fs.statSync(path).isFile() && fs.statSync(path).size>0,`Missing offline asset: ${path}`);
for(const path of ['lemogotchi.html','lemogotchi-rc11.css','lemogotchi-save.js','lemogotchi-shop.js','lemogotchi.webmanifest']) assert(cachedPaths.includes(path),`Not precached: ${path}`);
const manifest=JSON.parse(fs.readFileSync('lemogotchi.webmanifest','utf8'));
for(const icon of manifest.icons) assert(cachedPaths.includes(icon.src.replace(/^\.\//,'')),`Manifest icon not precached: ${icon.src}`);
console.log('PASS: offline asset inventory (static check, not offline browser verification)');
const daily=vm.createContext({assert});
vm.runInContext(section('function localChapterDay()','function upgrade(')+section('const chapterDelays=','function markChapter(')+section('function markChapter(','\n') .replace(/$/, '')+'\nlet s={}; function save(){}; for(let i=0;i<8;i++)markChapter("joke"); assert.equal(chapterRemaining("joke"),0); assert.equal(markChapter("joke"),false); assert.equal(chapterRemaining("song"),8); s.chapterDaily.day="old"; assert.equal(chapterRemaining("joke"),8);',daily);
