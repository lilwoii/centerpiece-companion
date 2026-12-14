'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const LIMIT=32*1024*1024;
function problem(message){return Object.assign(Error(message),{code:'SETTINGS_PRESERVED'});}
class DeskSettings{
 constructor(file,validate){this.file=file;this.validate=validate;this.raw=null;this.error='';this.warning='';this.recovered=false;this.failureStage='';this.backups=path.join(path.dirname(file),'settings-backups');}
 read(){try{const stat=fs.lstatSync(this.file);if(!stat.isFile()||stat.isSymbolicLink()||stat.size>LIMIT)throw problem('Saved settings cannot be read safely. The original file has been preserved.');return fs.readFileSync(this.file,'utf8');}catch(e){if(e.code==='ENOENT')return null;throw e;}}
 decode(raw){const c=JSON.parse(raw.replace(/^\uFEFF/,''));if(c?.slots?.length===3)c.slots.push(null);return this.validate(c);}
 backup(raw){if(raw===null)return;this.decode(raw);fs.mkdirSync(this.backups,{recursive:true});const hash=crypto.createHash('sha256').update(raw).digest('hex'),file=path.join(this.backups,'desk-'+hash+'.json');if(!fs.existsSync(file))fs.writeFileSync(file,raw,{encoding:'utf8',mode:0o600,flag:'wx',flush:true});const entries=fs.readdirSync(this.backups).filter(n=>/^desk-[a-f0-9]{64}\.json$/.test(n)).map(n=>({file:path.join(this.backups,n),stat:fs.lstatSync(path.join(this.backups,n))})).filter(e=>e.stat.isFile()&&!e.stat.isSymbolicLink()).sort((a,b)=>b.stat.mtimeMs-a.stat.mtimeMs);for(const e of entries.slice(20))if(e.file!==file)fs.unlinkSync(e.file);}
 // Recovery only handles unreadable JSON, never unsupported newer settings.
 latestBackup(){
  const candidates=fs.readdirSync(this.backups).filter(n=>/^desk-[a-f0-9]{64}\.json$/.test(n)).map(name=>{try{const file=path.join(this.backups,name),stat=fs.lstatSync(file);return stat.isFile()&&!stat.isSymbolicLink()&&stat.size<=LIMIT?{name,file,time:stat.mtimeMs}:null;}catch{return null;}}).filter(Boolean).sort((a,b)=>b.time-a.time).slice(0,20);
  for(const entry of candidates){
   let saved,config;try{saved=fs.readFileSync(entry.file,'utf8');if(crypto.createHash('sha256').update(saved).digest('hex')!==entry.name.slice(5,-5))continue;config=this.decode(saved);}catch{continue;}
   return {saved,config};
  }
  return null;
 }
 recover(raw){
  const candidate=this.latestBackup();
  if(!candidate)return null;
  const {saved,config}=candidate;
  this.replacePreserving(raw,saved);
   this.raw=saved;this.recovered=true;this.warning='Recovered your last valid settings backup. The damaged file was preserved.';return config;
 }
 serialize(config){
  const saved=JSON.stringify(config,null,2);
  if(Buffer.byteLength(saved)>LIMIT)throw problem('Settings exceed 32 MB. Reduce custom image sizes before saving.');
  this.decode(saved);
  return saved;
 }
 repair(config){
  if(!this.error||this.recovered||this.raw===null)throw problem('Cannot safely replace settings. Check file permissions and restart Companion.');
  const saved=this.serialize(this.validate(config));
  this.replacePreserving(this.raw,saved);
  // Leave ordinary writes blocked until a clean startup loads the replacement.
  this.recovered=true;
 }
 replacePreserving(raw,saved){
   if(raw===null||this.read()!==raw)throw problem('Settings changed during recovery. Reopen Companion.');
   const original=fs.readFileSync(this.file);if(original.toString('utf8')!==raw)throw problem('Settings changed during recovery. Reopen Companion.');
   const archive=this.file+'.corrupt-'+crypto.randomUUID()+'.bak';
   fs.writeFileSync(archive,original,{mode:0o600,flag:'wx',flush:true});
   if(!fs.readFileSync(archive).equals(original))throw problem('Could not verify the preserved settings copy.');
   const temporary=this.file+'.'+crypto.randomUUID()+'.tmp';
   try{fs.writeFileSync(temporary,saved,{encoding:'utf8',mode:0o600,flag:'wx',flush:true});if(this.read()!==raw||!fs.readFileSync(this.file).equals(original))throw problem('Settings changed during recovery. Reopen Companion.');fs.renameSync(temporary,this.file);}finally{try{fs.unlinkSync(temporary);}catch{}}
 }
 load(fallback){
  let config;
  try{this.failureStage='read';this.raw=this.read();if(this.raw===null){this.failureStage='';return fallback;}this.failureStage='validation';try{config=this.decode(this.raw);}catch(error){if(!(error instanceof SyntaxError))throw error;this.failureStage='json-recovery';config=this.recover(this.raw);if(!config)throw error;}}
  catch(e){this.error='Your saved settings could not be loaded. They have been preserved; automatic changes are paused. Use the settings recovery options above.';return fallback;}
  this.failureStage='';
  // Backup maintenance is separate from reading a valid configuration.
  try{this.backup(this.raw);}catch{this.warning='Your settings loaded, but an automatic backup could not be saved. Check available disk space and folder access.';}
  return config;
 }
 save(config){if(this.error)throw problem(this.error);const valid=this.validate(config),current=this.read();if(current!==this.raw)throw problem('Saved settings changed outside this app. Close and reopen Companion before saving; the existing file has been preserved.');this.backup(current);const raw=this.serialize(valid),temporary=this.file+'.'+crypto.randomUUID()+'.tmp';fs.mkdirSync(path.dirname(this.file),{recursive:true});try{fs.writeFileSync(temporary,raw,{encoding:'utf8',mode:0o600,flag:'wx',flush:true});fs.renameSync(temporary,this.file);}finally{try{fs.unlinkSync(temporary);}catch{}}this.raw=raw;return valid;}
}
module.exports={DeskSettings};
