const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {DeskSettings}=require('../src/desk-settings.cjs'),{Workspace,defaults}=require('../src/workspace.cjs');
function fixture(t){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'companion-settings-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const file=path.join(dir,'desk.json'),validate=c=>Workspace.prototype.validate.call({},c);return{dir,file,validate,open:()=>new DeskSettings(file,validate)};}
test('opening supported saved choices backs up exact data and preserves every display choice',t=>{const f=fixture(t),c=f.validate(defaults());c.slots[0]={plugin:'youtubemusic',action:'next',mediaTarget:'web',value:''};c.widget.type='youtubemusic';c.indicator.enabled=true;c.indicator.on='#ffff00';c.appearance.slotBackground='#0c12bb';const raw=JSON.stringify(c);fs.writeFileSync(f.file,raw);const store=f.open();assert.deepEqual(store.load(f.validate(defaults())),f.validate(c));assert.equal(store.error,'');const backups=fs.readdirSync(store.backups);assert.equal(backups.length,1);assert.equal(fs.readFileSync(path.join(store.backups,backups[0]),'utf8'),raw);});
test('unsupported or malformed settings remain untouched and refuse automatic default saves',t=>{const f=fixture(t);for(const raw of ['{broken',JSON.stringify({...f.validate(defaults()),widget:{type:'future-widget'}})]){fs.writeFileSync(f.file,raw);const store=f.open();store.load(f.validate(defaults()));assert.match(store.error,/preserved/);assert.throws(()=>store.save(f.validate(defaults())),{code:'SETTINGS_PRESERVED'});assert.equal(fs.readFileSync(f.file,'utf8'),raw);}});
test('each edit preserves its previous configuration and restarts retain the newest settings',t=>{const f=fixture(t),store=f.open(),initial=f.validate(defaults());store.load(initial);store.save(initial);const next={...initial,widget:{...initial.widget,type:'spotify'},indicator:{...initial.indicator,enabled:true}};store.save(next);assert.deepEqual(f.open().load(initial),f.validate(next));const saved=fs.readdirSync(store.backups).map(n=>JSON.parse(fs.readFileSync(path.join(store.backups,n))));assert.ok(saved.some(c=>c.widget.type==='off'));assert.ok(saved.some(c=>c.widget.type==='spotify'));});
test('changes from an older or second app cannot be overwritten by a stale app',t=>{const f=fixture(t),original=f.validate(defaults());fs.writeFileSync(f.file,JSON.stringify(original));const store=f.open();store.load(original);const externallySaved=JSON.stringify({...original,widget:{...original.widget,type:'clock'}});fs.writeFileSync(f.file,externallySaved);assert.throws(()=>store.save({...original,slots:[null,null,null,null]}),/changed outside/);assert.equal(fs.readFileSync(f.file,'utf8'),externallySaved);});
test('legacy three-position migration keeps the original backup',t=>{const f=fixture(t),legacy=defaults();legacy.slots.pop();const raw=JSON.stringify(legacy);fs.writeFileSync(f.file,raw);const store=f.open();assert.equal(store.load(f.validate(defaults())).slots.length,4);assert.equal(fs.readFileSync(f.file,'utf8'),raw);assert.equal(fs.readFileSync(path.join(store.backups,fs.readdirSync(store.backups)[0]),'utf8'),raw);});

test('backup maintenance failure does not disable valid settings',t=>{const f=fixture(t),c=f.validate(defaults());c.widget.type='spotify';const raw=JSON.stringify(c);fs.writeFileSync(f.file,raw);fs.writeFileSync(path.join(f.dir,'settings-backups'),'blocked');const store=f.open();assert.deepEqual(store.load(f.validate(defaults())),c);assert.equal(store.error,'');assert.match(store.warning,/backup/);assert.equal(fs.readFileSync(f.file,'utf8'),raw);});
test('zero-filled settings recover from verified backup and preserve damaged data',t=>{const f=fixture(t),c=f.validate(defaults());c.widget.type='spotify';c.indicator.enabled=true;const store=f.open(),raw=JSON.stringify(c);store.backup(raw);const damaged=Buffer.alloc(raw.length);fs.writeFileSync(f.file,damaged);assert.deepEqual(store.load(f.validate(defaults())),c);assert.equal(store.error,'');assert.equal(store.recovered,true);assert.equal(fs.readFileSync(f.file,'utf8'),raw);const archive=fs.readdirSync(f.dir).find(n=>n.includes('.corrupt-'));assert.deepEqual(fs.readFileSync(path.join(f.dir,archive)),damaged);store.save(c);assert.deepEqual(f.open().load(f.validate(defaults())),c);});
test('recovery skips tampered newest backup and uses newest valid candidate',t=>{const f=fixture(t),store=f.open(),a=f.validate(defaults());a.widget.type='spotify';store.backup(JSON.stringify(a));const file=path.join(store.backups,'desk-'+'a'.repeat(64)+'.json');fs.writeFileSync(file,JSON.stringify({...a,widget:{...a.widget,type:'clock'}}));fs.utimesSync(file,new Date(Date.now()+1000),new Date(Date.now()+1000));fs.writeFileSync(f.file,'{broken');assert.equal(store.load(f.validate(defaults())).widget.type,'spotify');assert.equal(store.error,'');});
test('unsupported settings never silently roll back to older backup',t=>{const f=fixture(t),store=f.open();store.backup(JSON.stringify(f.validate(defaults())));const raw=JSON.stringify({...f.validate(defaults()),widget:{type:'future-widget'}});fs.writeFileSync(f.file,raw);store.load(f.validate(defaults()));assert.match(store.error,/preserved/);assert.equal(fs.readFileSync(f.file,'utf8'),raw);});
test('recovery refuses to overwrite settings changed during backup selection',t=>{const f=fixture(t),store=f.open(),raw=JSON.stringify(f.validate(defaults()));store.backup(raw);fs.writeFileSync(f.file,raw);assert.throws(()=>store.recover('{broken'),/changed during recovery/);assert.equal(fs.readFileSync(f.file,'utf8'),raw);});
test('UTF-8 BOM settings load without resetting saved choices',t=>{const f=fixture(t),c=f.validate(defaults());c.widget.type='market';const raw='\uFEFF'+JSON.stringify(c);fs.writeFileSync(f.file,raw);const store=f.open();assert.equal(store.load(f.validate(defaults())).widget.type,'market');assert.equal(store.error,'');assert.equal(fs.readFileSync(f.file,'utf8'),raw);});

test('recovery preserves invalid UTF-8 bytes exactly',t=>{const f=fixture(t),store=f.open(),c=f.validate(defaults());store.backup(JSON.stringify(c));const damaged=Buffer.from([0xff,0xfe,0,123]);fs.writeFileSync(f.file,damaged);store.load(c);assert.equal(store.recovered,true);const archive=fs.readdirSync(f.dir).find(n=>n.includes('.corrupt-'));assert.deepEqual(fs.readFileSync(path.join(f.dir,archive)),damaged);});
test('failed corruption archive keeps original untouched and setup paused',t=>{const f=fixture(t),store=f.open(),c=f.validate(defaults());store.backup(JSON.stringify(c));fs.writeFileSync(f.file,'{broken');const write=fs.writeFileSync;fs.writeFileSync=(file,...args)=>{if(String(file).includes('.corrupt-'))throw Object.assign(Error('disk full'),{code:'ENOSPC'});return write(file,...args);};try{store.load(c);}finally{fs.writeFileSync=write;}assert.match(store.error,/preserved/);assert.equal(store.recovered,false);assert.equal(fs.readFileSync(f.file,'utf8'),'{broken');});

test('blocked import preserves original bytes, then permits live settings after restart',t=>{
 const f=fixture(t),store=f.open(),bad=Buffer.from([0xff,0,123]),c=f.validate(defaults());
 fs.writeFileSync(f.file,bad);store.load(c);assert.ok(store.error);
 c.widget.type='spotify';store.repair(c);
 const archive=fs.readdirSync(f.dir).find(n=>n.includes('.corrupt-'));
 assert.deepEqual(fs.readFileSync(path.join(f.dir,archive)),bad);
 assert.throws(()=>store.save(defaults()));assert.throws(()=>store.repair(defaults()));
 const reopened=f.open();assert.deepEqual(reopened.load(defaults()),c);assert.equal(reopened.error,'');
 reopened.save({...c,stripEnabled:false});assert.equal(f.open().load(defaults()).stripEnabled,false);
});
test('manual recovery can restore a valid backup after schema rejection',t=>{
 const f=fixture(t),store=f.open(),c=f.validate(defaults());c.widget.type='market';
 store.backup(JSON.stringify(c));fs.writeFileSync(f.file,'{"slots":[]}');store.load(defaults());
 assert.ok(store.error);store.repair(store.latestBackup().config);
 assert.deepEqual(f.open().load(defaults()),c);
});
test('repair refuses invalid replacements, changed originals and unreadable paths',t=>{
 const f=fixture(t),store=f.open();fs.writeFileSync(f.file,'{');store.load(defaults());
 assert.throws(()=>store.repair({slots:[]}));fs.writeFileSync(f.file,'new');
 assert.throws(()=>store.repair(defaults()),/changed/);assert.equal(fs.readFileSync(f.file,'utf8'),'new');
 const unreadable=new DeskSettings(f.dir,f.validate);unreadable.load(defaults());assert.throws(()=>unreadable.repair(defaults()));
});
test('valid configurations over the old 8 MiB read limit open normally',t=>{
 const f=fixture(t),c=f.validate(defaults());fs.writeFileSync(f.file,JSON.stringify(c)+' '.repeat(8*1024*1024));
 const store=f.open();assert.deepEqual(store.load(null),c);assert.equal(store.error,'');
});

test('recovery dialog defaults to cancel and requires confirmation before starting fresh',async t=>{
 const f=fixture(t),settings=f.open();fs.writeFileSync(f.file,'{');settings.load(defaults());
 const source=fs.readFileSync(path.join(__dirname,'../src/main.cjs'),'utf8');
 let invoke,restarts=0,quits=0;
 const choices=[0,1,0,1,1];
 require('node:vm').runInNewContext(source.slice(source.indexOf('function restartWithSettings'),source.indexOf("handle('test-display-sleep'")),{
  handle:(name,fn)=>{if(name==='config-backup')invoke=fn;},desk:{settings,settingsError:settings.error,editor:{}},
  quitting:false,setupBusy:false,keyboardOperations:new Set(),win:{},process:{argv:['app','--background']},
  require:name=>require('../src/'+name),app:{relaunch:opts=>{assert.equal(opts.args.length,0);restarts++;},quit:()=>quits++},
  dialog:{showMessageBox:async(win,opts)=>{assert.equal(opts.defaultId,0);assert.equal(opts.cancelId,0);return {response:choices.shift()};}}
 });
 await invoke('repair');await invoke('repair');assert.equal(restarts,0);assert.equal(fs.readFileSync(f.file,'utf8'),'{');
 await invoke('repair');assert.equal(restarts,1);assert.equal(quits,1);assert.deepEqual(f.open().load(null),f.validate(defaults()));
});
