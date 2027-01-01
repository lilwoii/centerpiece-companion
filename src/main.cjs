const { app, BrowserWindow, ipcMain, globalShortcut, session, shell, dialog, safeStorage, Tray, Menu, clipboard } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
app.setPath('userData',path.join(app.getPath('appData'),'centerpiece-companion'));

const crashLog=new(require('./crash-log.cjs').CrashLog)(app.getPath('userData'));
require('./hid.cjs').setDiagnosticHandler((kind,details)=>crashLog.record(kind,details));
process.on('uncaughtExceptionMonitor',(error,origin)=>crashLog.record('main-process-fatal',{origin,message:error.message,stack:error.stack}));
app.on('render-process-gone',(_event,_contents,details)=>crashLog.record('renderer-process-gone',details));
app.on('child-process-gone',(_event,details)=>crashLog.record('child-process-gone',{type:details.type,reason:details.reason,exitCode:details.exitCode}));

const { pathToFileURL } = require('node:url');
const {PlaybackClock}=require('./playback-clock.cjs');const playbackClock=new PlaybackClock();
const {MediaPoll,trackKey}=require('./media-poll.cjs');let mediaPoll,youtubeMusicPoll,youtubePoll;const youtubeClock=new PlaybackClock();let youtubePolling=false;const musicBeeClock=new PlaybackClock({precise:true});let musicBeePoll,musicBeePolling=false;
const {Startup,openCompanion,hideCompanion}=require('./startup.cjs');let startup,refreshTray=()=>{};
const {XpanelSkins}=require('./xpanel-skins.cjs');let xpanelSkins;
const {Community}=require('./community.cjs');const {Updates}=require('./updates.cjs');let community,updates,twitch,widgetCycle,widgetShortcutReady=false;
const { MediaBridge } = require('./media.cjs');
const { inspectDevice } = require('./device.cjs');
const plugins = require('./plugins/index.cjs');
const { PluginNavigation } = require('./navigation.cjs');
const { StripController } = require('./strip.cjs');
const { Workspace } = require('./workspace.cjs');
const{KeyboardMonitor}=require('./keyboard-monitor.cjs');const monitor=new KeyboardMonitor();const hardwareDirectory=path.join(app.getPath('userData'),'hardware');let liveTimer,liveBusy=false;
let profiles,profileTimer,profilePollBusy=false;
const skinLibrary=new(require('./skin-library.cjs').SkinLibrary)(app.getPath('userData'));
let connectionRecovery,connectionTimer,recoveryVerified=false;
const shortcutHealth=new(require('./shortcut-health.cjs').ShortcutHealth)();
let setupBusy=false, setupPlan=null, automaticSetupTimer, automaticSetupSuspended=false, setupFinished=Promise.resolve();
function suspendAutomaticSetup(){automaticSetupSuspended=true;clearInterval(automaticSetupTimer);automaticSetupTimer=null;}
const updateNotes=new(require('./update-notes.cjs').UpdateNotes)({directory:app.getPath('userData'),version:app.getVersion()});
let desk, lockTimer, lockBusy=false, appliedAppearance='';
function deskState(){if(desk){state.desk=desk.view();state.settingsBlocked=!!desk.settingsError;if(desk.settingsError)state.error=desk.settingsError;}if(profiles)state.profiles=profiles.view();}
function updateNavigation(){
 navigation.plugins=[{id:'strip',name:'Keyboard strip',actions:desk.config.slots.map((s,i)=>({id:['previous','toggle','next','fourth','fifth'][i],label:s?`${desk.view().catalog.find(p=>p.id===s.plugin).name} · ${desk.view().catalog.find(p=>p.id===s.plugin).actions.find(a=>a.id===s.action).label}`:'Empty position'}))}];
 navigation.category=0;navigation.action=Math.min(navigation.action,desk.config.slots.length-1);state.navigation=navigation.selection();
}
let keyAppearanceTimer;
async function restoreLegendOwnership(){if(state.strip&&strip.legends.model)await displayTasks.run(()=>strip.legends.commit(strip.som));}
function refreshKeyAppearance(){clearTimeout(keyAppearanceTimer);keyAppearanceTimer=setTimeout(()=>{appliedAppearance='';void syncAppearance().catch(error=>{state.error='Key saved; display refresh failed: '+error.message;send();});},120);}
async function syncAppearance(){if(quitting||desk?.settingsError)return;return displayTasks.run(async()=>{if(quitting||!state.strip)return;const key=JSON.stringify(desk.config);if(key===appliedAppearance)return;if((desk.config.physicalLanguage||desk.config.languageId!=='auto')&&!desk.bindingLayers){const keys=await desk.editor.read();desk.baseLabels=keys.layers.find(l=>l.id===0).keys.map(k=>k.label);desk.bindingLayers=Object.fromEntries(keys.layers.map(l=>[l.id,l.keys.map(k=>k.binding)]));send();}await strip.apply(desk.config,desk.locks);appliedAppearance=key;});}
async function runSlot(index){if(executing){state.error='A plugin action is already running.';send();return state;}executing=true;leaveMode();try{await desk.run(index);state.error='';state.feedback='Plugin action sent.';}catch(e){state.error=e.message;}finally{executing=false;}deskState();send();return state;}

const media = new MediaBridge();const youtubeMusic=new(require('./music-players.cjs').MusicPlayers)({directory:app.getPath('userData'),canRefresh:()=>!executing&&!quitting,onChange:(target,view,previous)=>{if(!desk||quitting)return;state.youtubeMusic=youtubeMusic.view();state.youtubeMusicByTarget=youtubeMusic.views;send();if(trackKey(previous)!==trackKey(view)||previous?.art!==view.art)void refreshStrip(false);}});const youtube=new MediaBridge('youtube');const musicBee=new MediaBridge('musicbee');
let unrealDock;
let widgetSources;let sleepService;let sleepStartupTimer=null;let sleepRequestRevision=0;
function cancelSleepStartup(){clearTimeout(sleepStartupTimer);sleepStartupTimer=null;}
function startSavedSleep(){sleepStartupTimer=null;if(quitting||desk.config.sleepMinutes===null)return;void sleepService.configure(desk.config.sleepMinutes).catch(error=>{if(quitting)return;state.error='Display sleep: '+error.message;send();});}
let win, tray, timer, stripTimer, displayBusy=false, polling = false, executing = false, quitting = false;
const state = { musicBee:{available:false},youtube:{available:false,message:'Play YouTube in your browser.'}, youtubeMusic:youtubeMusic.view(),youtubeMusicByTarget:youtubeMusic.views,media: { available: false, message: 'Connecting to Spotify…' }, device: {}, plugins: plugins.list(), shortcuts: false, feedback: '', error: '', deviceError: '' };
const musicBeeSetup=new(require('./musicbee-setup-flow.cjs').MusicBeeSetupFlow)({probe:()=>musicBee.request('status'),install:()=>require('./musicbee-setup.cjs').setup(),onChange:value=>{state.musicBeeSetup=value;send();}});
const navigation = new PluginNavigation(state.plugins);
state.navigation = navigation.selection();
const strip = new StripController(hardwareDirectory);
const displayTasks=new(require('./display-tasks.cjs').DisplayTasks)(strip);
state.strip = false;
let modeTimeout;let musicCapture=false,musicCaptureAt=0;
let pluginKeyCapture=false;
const modeKeys = ['Left', 'Right', 'Up', 'Down', 'Return', 'Escape'];
function leaveMode() {
  clearTimeout(modeTimeout);
  for (const key of modeKeys) globalShortcut.unregister(key);
  navigation.active = false; state.navigation = navigation.selection(); send();
}
function handleLayerState(active){state.layer=active;if(state.strip)strip.setLayer(active);send();}
function handleLayerPress(){if(navigation.active)leaveMode();}
function musicSlot(){const slot=desk?.config.slots[navigation.action];return navigation.active&&['spotify','musicbee','youtubemusic'].includes(slot?.plugin)?slot:null;}
async function musicNavigation(action){const slot=musicSlot();if(quitting||!slot||executing)return;executing=true;armModeTimeout();try{if(slot.plugin==='spotify')await media.request(action);else if(slot.plugin==='musicbee'){await musicBee.request(action);musicBeePoll?.boost();}else await youtubeMusic.request(action,{target:slot.mediaTarget||desk.config.youtubeMusicTarget});state.error='';}catch(error){state.error=error.message;}finally{executing=false;send();}}
function armModeTimeout() { clearTimeout(modeTimeout); modeTimeout = setTimeout(leaveMode, 45000); }
function enterMode() {
  if(!state.strip||strip.error){state.error='Plugin navigation needs a working keyboard display. Companion is reconnecting; try L1 + P when the display is ready.';send();return;}
  if(desk?.config.stripEnabled===false){state.feedback='Plugin strip is off. Enable it in Plugin library to navigate plugins.';send();return;}
  // DisplayCache keeps the desired state and selects its cached frame after an upload.
  if (navigation.active) { leaveMode(); return; }
  for (const key of modeKeys) {
    if (!globalShortcut.register(key, () => {
      if(!state.strip||strip.error){leaveMode();state.error='Plugin navigation stopped because the keyboard display is unavailable. Companion is reconnecting.';send();return;}
      armModeTimeout();
      if (key === 'Escape') { leaveMode(); return; }
      if((key==='Left'||key==='Right')&&musicSlot()){void musicNavigation(key==='Left'?'previous':'next');return;}
      if (key === 'Return') { runSlot(navigation.action); return; }
      state.navigation = navigation.move(key); send();
    })) { leaveMode(); state.error = `Cannot capture ${key}. Plugin mode is off.`; send(); return; }
  }
  navigation.active = true; state.navigation = navigation.selection(); armModeTimeout(); send();
}
const pageURL = pathToFileURL(path.join(__dirname, 'index.html')).href;

function crashSnapshot(){return{appVersion:app.getVersion(),platform:process.platform,windowsRelease:require('node:os').release(),error:state.error,deviceError:state.deviceError,displayConnected:!!state.strip,monitorConnected:!!monitor.status().connected,displayError:strip.error||null,display:{updating:strip.updating,lastTransferMs:strip.lastTransferMs??null,backgroundRestMs:strip.backgroundRestMs||0,lastPngBytes:strip.lastPngBytes??null,liveUploads:strip.liveUploads,skippedIdenticalFrames:strip.skippedIdenticalFrames,liveBytes:strip.liveBytes,statusTimeouts:strip.statusTimeouts,expectedSlot:strip.lastSlot,observedSlot:strip.lastObservedSlot,observedAt:strip.lastObservedAt??null,observedPhase:strip.lastObservedPhase||null,cachedFrames:strip.cache.size},widgets:[desk?.config.widget,...(desk?.config.extraWidgets||[])].filter(Boolean).map(w=>({type:w.type,x:w.x,y:w.y,width:w.width,height:w.height,zoom:w.zoom})),widgetLayout:desk?.config.widgetLayout,overlayFeatures:{pluginStrip:desk?.config.stripEnabled!==false,plugins:(desk?.config.slots||[]).map(s=>s?.plugin||null),extraPlugin:desk?.config.extraPlugin?.plugin||null,capsIndicator:!!desk?.config.indicator?.enabled,hideLegends:!!desk?.config.hideLegends},recovery:connectionRecovery?.status()||null,sleep:sleepService?.status()||null};}
function send() {
  crashLog.observe(crashSnapshot,[state.error,state.deviceError,!!state.strip,!!monitor.status().connected,connectionRecovery?.blocked]);
  const capture=!!musicSlot();if(!quitting&&desk&&(capture!==musicCapture||capture&&Date.now()-musicCaptureAt>1000)){musicCapture=capture;musicCaptureAt=Date.now();void desk.system.request('music-navigation',capture).catch(error=>{musicCapture=false;state.error=error.message;});}
  state.updateNotes=updateNotes.view();state.keyboardReady=!!(state.strip&&appliedAppearance);deskState();
  if(twitch&&desk)desk.chat.state.auth=twitch.state;if(xpanelSkins)state.xpanelSkins=xpanelSkins.state;if(community)state.community=community.state;if(updates)state.updates=updates.state;
  if(desk)strip.setData({timer:desk.countdown.view(),obs:desk.obsStatus,live:desk.live.state,media:state.media,musicBee:state.musicBee,youtubeMusic:state.youtubeMusic,youtubeMusicByTarget:state.youtubeMusicByTarget,youtube:state.youtube,chat:desk.chat.state,selected:navigation.action,baseLabels:desk.baseLabels,bindingLayers:desk.bindingLayers,language:desk.language});
  if(state.strip&&!quitting)try{strip.show(state.navigation);}catch(error){state.error=`Keyboard strip: ${error.message}`;state.strip=false;}
  if (win && !win.isDestroyed() && win.isVisible() && !win.isMinimized()) win.webContents.send('state', state);
}
function configPath() { return path.join(app.getPath('userData'), 'settings.json'); }
function setShortcuts(enabled, persist = true) {
  for (const plugin of state.plugins) for (const action of plugin.actions) globalShortcut.unregister(action.shortcut);
  state.shortcuts = false;
  if (enabled) {
    for (const plugin of state.plugins) {
      for (const action of plugin.actions) {
        if (!globalShortcut.register(action.shortcut, () => perform(plugin.id, action.id))) {
          for (const item of state.plugins) for (const binding of item.actions) globalShortcut.unregister(binding.shortcut);
          throw new Error(`${action.shortcut} is already in use. Shortcuts remain off.`);
        }
      }
    }
    state.shortcuts = true;
  }
  if (persist) {
    try { fs.writeFileSync(configPath(), JSON.stringify({ shortcuts: state.shortcuts }, null, 2)); }
    catch { state.error = 'Shortcuts changed for this session, but settings could not be saved.'; }
  }
  return state.shortcuts;
}
async function refresh() {
  if (polling || executing || quitting) return;
  polling = true;const previousTrack=trackKey(state.media);
  try { state.media = playbackClock.update(await media.request('status'));state.media.receivedAt=Date.now(); }
  catch (error) { state.media = playbackClock.update({ available: false, message: error.message }); }
  finally { polling = false; send();if(previousTrack!==trackKey(state.media))void refreshStrip(false); }
}
async function refreshMusicBee(){
 if(musicBeePolling||executing||quitting)return;
 if(!desk?.config.slots.some(s=>s?.plugin==='musicbee')&&![desk?.config.widget,...(desk?.config.extraWidgets||[])].some(w=>w?.type==='musicbee'))return;
 musicBeePolling=true;const previous=trackKey(state.musicBee);
 try{state.musicBee={...musicBeeClock.update(await musicBee.request('status')),receivedAt:Date.now()};if(state.musicBee.available&&musicBeeSetup.state.status!=='connected')musicBeeSetup.connected();else if(!state.musicBee.available&&musicBeeSetup.state.status==='restart')state.musicBee.setupHint='Restart MusicBee';}
 catch(error){state.musicBee=musicBeeClock.update({available:false,message:error.message});}
 finally{musicBeePolling=false;if(!quitting){send();if(previous!==trackKey(state.musicBee)){musicBeePoll?.boost();void refreshStrip(false);}}}
}
async function refreshYoutubeMusic(){return youtubeMusic.refresh();}
async function refreshYoutube(){
 if(youtubePolling||executing||quitting)return;youtubePolling=true;const previous=trackKey(state.youtube);
 try{state.youtube={...youtubeClock.update(await youtube.request('status')),receivedAt:Date.now()};}
 catch(error){state.youtube=youtubeClock.update({available:false,message:error.message});}
 finally{youtubePolling=false;if(!quitting){send();if(previous!==trackKey(state.youtube))void refreshStrip(false);}}
}
async function refreshStrip(reconcile=true){if(!state.strip||quitting||displayBusy||displayTasks.paused||strip.sleepPaused)return;displayBusy=true;try{await strip.refreshLive();if(reconcile&&!displayTasks.paused)await strip.reconcile();}catch(error){state.error=`Keyboard strip: ${error.message}`;state.strip=false;appliedAppearance='';send();}finally{displayBusy=false;}}
async function perform(plugin, action) {
  if (executing) return { ok: false, error: 'A control is already in progress.' };
  executing = true; state.error = ''; send();
  try {
    await plugins.execute(plugin, action, { media });
    state.feedback = `${state.plugins.find(p => p.id === plugin)?.actions.find(a => a.id === action)?.label || 'Control'} sent to Spotify.`;
    return { ok: true };
  } catch (error) {
    state.error = error.message;
    return { ok: false, error: error.message };
  } finally { executing = false; await refresh(); }
}
const keyboardOperations=new Set();
const keyboardOperationNames=new Set(['change-key','undo-key','read-keymap','read-key-tuning','save-key-tuning','read-telemetry','inspect-device','set-language']);
function keyboardOperation(task){
 if(quitting)return Promise.reject(Error('Companion is closing. Wait for it to finish before changing settings.'));
 const operation=(async()=>task())();keyboardOperations.add(operation);
 return operation.finally(()=>keyboardOperations.delete(operation));
}
function handle(name, fn) {
  ipcMain.handle(name, async (event, ...args) => {
    if (event.senderFrame !== win?.webContents.mainFrame || event.senderFrame.url.split('#')[0] !== pageURL) throw new Error('Untrusted sender');
    if(quitting)throw new Error('Companion is closing. Wait for it to finish before changing settings.');
    if(setupBusy&&['change-key','undo-key','restore-keyboard','reconnect-keyboard','read-keymap','inspect-device','read-telemetry','read-key-tuning','save-key-tuning','keyboard-skins','update-install','set-language'].includes(name))throw Error('Keyboard setup is in progress. Wait for it to finish.');
    return keyboardOperationNames.has(name)?keyboardOperation(()=>fn(...args)):fn(...args);
  });
}

if (!app.requestSingleInstanceLock()) app.quit();
else if(process.argv.includes('--quit')) app.quit();
else {
  function diagnostics(){
    const directory=app.getPath('userData');
      const saved=require('./local-diagnostics.cjs').write(directory,{networkMonitor:{enabled:!!desk?.live.monitorNetwork,busy:!!desk?.live.resources.busy,closed:!!desk?.live.resources.closed,lastProbeAt:desk?.live.resources.last??null,samples:desk?.live.resources.samples.length??0,reading:desk?.live.state.network??null,collector:desk?.live.resources.state.network??null},strip:state.strip,navigation:state.navigation,error:state.error,deviceError:state.deviceError,expectedSlot:strip.lastSlot,layer:state.layer,monitor:monitor.status(),updating:strip.updating,displayTiming:{lastTransferMs:strip.lastTransferMs??null,backgroundRestMs:strip.backgroundRestMs||0,lastPngBytes:strip.lastPngBytes??null,ownedSlots:strip.pool.length,cachedFrames:strip.cache.size},cacheKeys:[...strip.cache.keys()],observedSlot:strip.lastObservedSlot,desired:strip.desired,media:{available:state.media.available,status:state.media.status,position:state.media.position,duration:state.media.duration,receivedAt:state.media.receivedAt},youtubeMusic:{available:state.youtubeMusic.available,source:state.youtubeMusic.source,status:state.youtubeMusic.status,target:youtubeMusic.target,position:state.youtubeMusic.position,duration:state.youtubeMusic.duration,hasArtwork:!!state.youtubeMusic.art,receivedAt:state.youtubeMusic.receivedAt},widgetType:desk?.config.widget?.type,widgetSources:widgetSources?.view(),pluginBinding:desk?.editor.snapshot?.layers.find(l=>l.id===1)?.bindings[26]});if(!saved){state.error='Could not save local diagnostics.';send();}
  }
  app.on('second-instance', (_event,args) => { if(args.includes('--diagnostics')){diagnostics();return;} if(args.includes('--quit')){app.quit();return;} if(args.includes('--background'))return;if (win) openCompanion(win); });
  app.whenReady().then(async () => {
    if(quitting)return;
    try{require('electron').crashReporter.start({uploadToServer:false,compress:true});}catch(error){crashLog.record('native-crash-capture-unavailable',{message:error.message});}
    app.on('will-quit',()=>crashLog.record('app-exit',{version:app.getVersion()}));
    strip.onDiagnostic=(kind,details)=>crashLog.record(kind,details);
    crashLog.record('app-start',{version:app.getVersion()});
    let rendererErrors=[];
    handle('renderer-error',details=>{const now=Date.now();rendererErrors=rendererErrors.filter(t=>t>now-60000);if(rendererErrors.length>=10)return;rendererErrors.push(now);crashLog.record('renderer-error',{kind:String(details?.kind||'').slice(0,40),message:String(details?.message||'').slice(0,2000),stack:String(details?.stack||'').slice(0,4000)});});
    let reportSaving=false;
    handle('save-crash-report',async()=>{
      if(reportSaving)throw Error('A crash report is already being saved.');reportSaving=true;
      try{
        const result=await dialog.showSaveDialog(win,{title:'Save crash report',defaultPath:path.join(app.getPath('documents'),'Companion-crash-report-'+Date.now()+'.json'),filters:[{name:'Crash report',extensions:['json']}]});
        if(result.canceled)return{message:'Save canceled. Automatic logging remains active.'};
        crashLog.record('report-export');
        const exported=await require('./crash-export.cjs').save(result.filePath,crashLog.report({...crashSnapshot(),setup:require('./setup-report.cjs').setupRecord(hardwareDirectory),lastSetupFailure:state.setupFailure||null}),app.getPath('crashDumps'));
        shell.showItemInFolder(result.filePath);
        return{message:'Crash report saved. Attach the JSON file to your feature request.'+(exported.dumpCount?' Local app crash dumps were saved beside it; share those only privately.':'')};
      }finally{reportSaving=false;}
    });
    session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
    session.defaultSession.setPermissionCheckHandler(() => false);
    startup=new Startup(app,process.execPath,app.getPath('userData'));try{state.startup=startup.initialize();}catch(e){state.startup=startup.read();state.error=e.message;}xpanelSkins=new XpanelSkins(shell);community=new Community(app.getPath('userData'),shell,safeStorage);updates=new Updates(app);updates.start();updates.on('change',send);
    desk=new Workspace(app.getPath('userData'),shell,dialog,media,youtubeMusic,youtube,musicBee);desk.onMusicBeeAction=()=>musicBeePoll?.boost();youtubeMusic.target=desk.config.youtubeMusicTarget;youtubeMusic.source=desk.config.youtubeMusicSource;state.youtubeMusic=youtubeMusic.view();try{const shortcutRecord=require('./plugin-shortcuts.cjs').read(hardwareDirectory);if(shortcutRecord&&!shortcutRecord.inProgress)desk.config.pluginShortcuts=require('./plugin-shortcuts.cjs').normalize(shortcutRecord.settings);}catch(error){suspendAutomaticSetup();const message='The saved keyboard shortcut backup could not be loaded. It was preserved unchanged, and automatic keyboard setup is paused. In Connections, save a crash report and share it for help. '+error.message;state.error=message;state.deviceError=message;state.setupFailure=require('./keyboard-errors.cjs').setupFailure(Object.assign(Error(message),{code:'SHORTCUT_BACKUP_INVALID',stage:'load_shortcut_backup',writesAttempted:false}));}monitor.pluginPosition=desk.config.pluginShortcuts.position;twitch=new(require('./twitch-auth.cjs').TwitchConnection)(app.getPath('userData'),shell,safeStorage,desk.chat,require('./distribution.json').twitchClientId);twitch.on('change',send);widgetCycle=new(require('./widget-cycle.cjs').WidgetCycle)(desk,async()=>{try{await displayTasks.run(async()=>{if(!state.strip)return;strip.setWidget(desk.config.widget,desk.config.extraWidgets);const renderedAppearance=JSON.stringify(strip.config);await strip.refreshLive();appliedAppearance=renderedAppearance;});state.error='';}catch(e){state.error=e.message;}send();},()=>{leaveMode();state.widgetRevision=(state.widgetRevision||0)+1;state.feedback='Screen widget: '+desk.config.widget.type;send();});desk.language=null; // Keyboard language overlays are temporarily disabled.
if(desk.settingsError)suspendAutomaticSetup();if(desk.settings?.warning)state.feedback=desk.settings.warning;if(desk.settingsError||desk.settings?.warning)crashLog.record('settings-load',{blocked:!!desk.settingsError,recovered:!!desk.settings?.recovered,stage:desk.settings?.failureStage||'',warning:desk.settings?.warning||''});deskState();updateNavigation();
    const autoAllowed=()=>!quitting&&!win?.isFocused()&&!navigation.active&&!executing&&!displayBusy&&!displayTasks.paused;
    profiles=new(require('./profiles.cjs').Profiles)(app.getPath('userData'),desk,async(config,automatic)=>{
      if(automatic&&!autoAllowed())return false;
      leaveMode();widgetCycle.cancel();desk.save(config);state.profileRevision=(state.profileRevision||0)+1;state.widgetRevision=(state.widgetRevision||0)+1;updateNavigation();send();appliedAppearance='';await syncAppearance();send();return true;
    },autoAllowed);
    sleepService=new(require('./sleep-service.cjs').SleepService)({getIdleSeconds:()=>desk.system.request('input-idle'),setPaused:value=>strip.setSleepPaused(value),run:fn=>displayTasks.run(fn),onError:error=>{state.error='Display sleep: '+error.message;send();}});
    desk.system.on('activity',()=>sleepService.activity());
    function restartWithSettings(config){
      if(quitting||setupBusy||desk.editor.busy||keyboardOperations.size)throw Error('Wait for the current operation to finish and try again.');
      desk.settings.repair(config);
      app.relaunch({args:process.argv.slice(1).filter(arg=>arg!=='--background')});
      app.quit();
      return {message:'Settings saved. Restarting Companion…'};
    }
    handle('config-backup',async action=>{
      if(action==='repair'){
        if(!desk.settingsError)throw Error('Settings are already loaded.');
        if(desk.settings.raw===null)throw Error('Cannot read the original file safely. Check folder permissions and available space, then restart Companion.');
        let candidate;
        try{candidate=desk.settings.latestBackup();}catch(error){if(error.code!=='ENOENT')throw error;}
        const buttons=['Cancel',...(candidate?['Restore local backup']:[]),'Start fresh'];
        const choice=await dialog.showMessageBox(win,{type:'warning',buttons,defaultId:0,cancelId:0,
          title:'Recover Companion settings',message:candidate?'Restore the newest valid local backup?':'No valid local backup was found.',
          detail:'Start fresh resets your Companion plugins, widgets and appearance to defaults. To use an exported configuration instead, cancel and choose Import configuration. Companion will keep a copy of the original file and restart. Installed skins and account sign-ins are kept.'});
        if(choice.response===1&&candidate)return restartWithSettings(candidate.config);
        if(choice.response!==buttons.length-1)return {message:'Canceled. Original settings kept.'};
        const confirm=await dialog.showMessageBox(win,{type:'warning',buttons:['Cancel','Reset display settings'],defaultId:0,cancelId:0,message:'Replace your Companion display settings with defaults and restart?'});
        if(confirm.response!==1)return {message:'Canceled. Original settings kept.'};
        return restartWithSettings(require('./workspace.cjs').defaults());
      }
      const backup=require('./config-backup.cjs'),validate=c=>desk.validate(c);
      if(action==='export'){
        if(desk.settingsError)throw Error(desk.settingsError);
        const result=await dialog.showSaveDialog(win,{title:'Export Companion configuration',defaultPath:'Companion-configuration.json',filters:[{name:'Companion configuration',extensions:['json']}]});
        if(result.canceled||!result.filePath)return{message:'Export canceled.'};
        fs.writeFileSync(result.filePath,backup.encode(desk.config,validate,app.getVersion()),{encoding:'utf8'});return{message:'Configuration exported. Keep this file somewhere safe outside the app.'};
      }
      if(action!=='import')throw Error('Unknown backup action.');
      const result=await dialog.showOpenDialog(win,{title:'Import Companion configuration',properties:['openFile'],filters:[{name:'Companion configuration',extensions:['json']}]});
      if(quitting)throw Error('Companion is closing. Reopen it before importing a configuration.');
      if(result.canceled||!result.filePaths[0])return{message:'Import canceled.'};
      const config=backup.read(result.filePaths[0],validate);
      const confirmed=await dialog.showMessageBox(win,{type:'question',buttons:['Cancel','Restore configuration'],defaultId:0,cancelId:0,title:'Restore saved configuration?',message:'Replace your current Companion display settings?',detail:'Your current settings will be backed up first. Keyboard mappings, installed skins and account sign-ins will not be replaced.'});
      if(quitting)throw Error('Companion is closing. Reopen it before importing a configuration.');
      if(confirmed.response!==1)return{message:'Import canceled. Current settings kept.'};
      if(desk.settingsError)return restartWithSettings(config);
      if(profiles?.data.enabled)throw Error('Turn off automatic profiles before importing a configuration.');
      desk.save(config);cancelSleepStartup();leaveMode();updateNavigation();appliedAppearance='';youtubeMusic.target=config.youtubeMusicTarget;youtubeMusic.source=config.youtubeMusicSource;send();
      try{if(config.sleepMinutes===null)await sleepService.close();else await sleepService.configure(config.sleepMinutes);await syncAppearance();}catch(error){return{message:'Configuration saved and previous settings backed up. Keyboard apply needs retry: '+error.message};}
      return{message:'Configuration restored. Previous settings were backed up automatically. Use Keyboard editor to apply any changed shortcut bindings.'};
    });
    handle('test-display-sleep',async()=>{await sleepService.test();return true;});
    handle('set-display-sleep',async minutes=>{if(desk.settingsError)throw Error(desk.settingsError);cancelSleepStartup();const revision=++sleepRequestRevision,previous=desk.config.sleepMinutes;try{await sleepService.configure(minutes);if(quitting||revision!==sleepRequestRevision)return state;desk.save({...desk.config,sleepMinutes:minutes});}catch(error){if(error.code!=='SLEEP_CONFIGURATION_CANCELLED'&&!quitting&&revision===sleepRequestRevision)try{if(previous===null)await sleepService.close();else await sleepService.configure(previous);}catch{}throw error;}send();return state;});
    desk.system.on('music-toggle',()=>{if(musicSlot())void musicNavigation('toggle');});
    desk.system.on('locks',locks=>{if(navigation.active&&desk.locks.caps!==locks.caps)leaveMode();desk.locks=locks;if(state.strip)strip.setLocks(locks);send();});
    monitor.on('disconnected',()=>{crashLog.record('keyboard-monitor-disconnected',crashSnapshot());shortcutHealth.record('monitor-disconnected',{monitorConnected:false,displayConnected:state.strip});state.device.keyboard=false;state.deviceError='Keyboard connection interrupted. Reconnecting automatically…';state.strip=false;recoveryVerified=false;appliedAppearance='';send();});
    monitor.on('activity',()=>sleepService.activity());
    monitor.on('layer',handleLayerState);
    monitor.on('layer-press',handleLayerPress);
    monitor.on('selected',position=>{if(win?.isFocused())win.webContents.send(pluginKeyCapture?'plugin-selected-key':'selected-key',position);pluginKeyCapture=false;});
    win = new BrowserWindow({ icon:path.join(__dirname,'assets/community.png'), width: 1320, height: 920, minWidth: 560, minHeight: 600, show: !process.argv.includes('--background') && !process.argv.includes('--verify') && !process.argv.includes('--smoke'), backgroundColor: '#11151d', title: 'Centerpiece Companion', autoHideMenuBar: true,
      frame:false, skipTaskbar:process.argv.includes('--background'), webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
      win.webContents.on('unresponsive',()=>crashLog.record('window-unresponsive',crashSnapshot()));
      win.webContents.on('preload-error',(_event,_file,error)=>crashLog.record('preload-error',{message:error.message}));
      win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
      if(!process.argv.includes('--verify')&&!process.argv.includes('--smoke')){
        tray=new Tray(path.join(__dirname,'assets/community.ico'));
        tray.setToolTip('Centerpiece Companion — keyboard controls running');
        const open=()=>openCompanion(win);
        refreshTray=()=>tray.setContextMenu(Menu.buildFromTemplate([
          {label:'Open companion',click:open},
          {label:'Start with Windows',type:'checkbox',checked:state.startup.enabled,enabled:state.startup.available,click:item=>{try{state.startup=startup.set(item.checked);}catch(e){state.error=e.message;}refreshTray();send();}},
          {type:'separator'},
          {label:'Quit companion (stops live controls)',click:()=>app.quit()}
        ]));refreshTray();tray.on('double-click',open);
        win.on('close',event=>{if(!quitting){event.preventDefault();hideCompanion(win);monitor.capture(false);}});
      }
    win.webContents.on('will-navigate', event => event.preventDefault());
    win.on('blur',()=>monitor.capture(false));
    const keyTravel=require('./key-travel-bridge.cjs').attachKeyTravel(monitor,win);
    handle('set-key-travel-watching',enabled=>keyTravel.set(enabled));
    win.on('show',send);win.on('restore',send);
    handle('get-state', () => state);
    handle('set-startup',enabled=>{state.startup=startup.set(enabled);refreshTray();send();return state;});
    win.on('focus',()=>{if(!process.argv.includes('--verify')&&!process.argv.includes('--smoke'))void updates.check({background:true});state.startup=startup.read();refreshTray();send();});
    handle('window-control',action=>{if(action==='minimize')win.minimize();else if(action==='maximize'){win.isMaximized()?win.unmaximize():win.maximize();}else if(action==='close')win.close();else throw Error('Unknown window control');return{maximized:win.isMaximized()};});
    const windowState=()=>win.webContents.send('window-state',{maximized:win.isMaximized()});win.on('maximize',windowState);win.on('unmaximize',windowState);
    handle('xpanel-refresh',async()=>{await xpanelSkins.refresh();send();return xpanelSkins.state;});
    handle('xpanel-download',id=>xpanelSkins.download(id));
    handle('community-refresh',async()=>{await community.refresh();send();return state;});
    handle('community-login',async()=>{if(community.state.signingIn)return state;community.state.signingIn=true;community.state.error='';send();community.login().catch(e=>{community.state.error=e.message;}).finally(()=>{community.state.signingIn=false;send();});return state;});
    handle('community-cancel-login',()=>{community.close();send();return state;});
    handle('community-logout',async()=>{await community.logout();send();return state;});
    handle('community-dropped-media',files=>{if(!community.state.user)throw Error('Sign in with Discord first.');return community.addMediaPaths(files);});
    handle('community-choose-media',()=>community.chooseMedia(dialog));
    handle('community-open-media',id=>community.openMedia(id));
    handle('community-delete-media',async id=>{await community.removeMedia(id);send();return state;});
    handle('community-submit',async input=>{await community.submit(input);send();return state;});
    handle('community-mention',async input=>{await community.mention(input);send();return state;});
    handle('community-mentions-read',async ids=>{await community.readMentions(ids);send();return state;});
    handle('community-review',async(id,status)=>{await community.review(id,status);send();return state;});
    handle('community-color',async color=>{await community.color(color);send();return state;});
    handle('community-skin',id=>community.openSkin(id));
    handle('update-check',async()=>{await updates.check();send();return state;});
    handle('update-download',async()=>{await updates.download();send();return state;});
    handle('update-install',async()=>{
      suspendAutomaticSetup();leaveMode();
      return setupOperation(async()=>{
        if(quitting)return;
        state.strip=false;await strip.close();
        if(!quitting)updates.install();
      });
    });
    handle('action', (plugin, action) => perform(plugin, action));
    handle('plugin-mode', () => { enterMode(); return state; });
    handle('set-strip-visible',async enabled=>{if(typeof enabled!=='boolean')throw Error('Invalid plugin strip setting');leaveMode();desk.save({...desk.config,stripEnabled:enabled});try{appliedAppearance='';await syncAppearance();state.error='';state.feedback=!state.strip||!appliedAppearance?'Preference saved. Waiting for keyboard setup to apply it.':enabled?'Companion strip enabled.':'Companion strip disabled. For the Finalmouse waiting box, choose Check waiting box shortcut.';}catch(e){state.error='Setting saved, but the display could not update. Reconnect the keyboard and retry. '+e.message;}send();return state;});
    handle('save-widget-order',(order,weatherMotion)=>{if(typeof weatherMotion!=='boolean')throw Error('Choose a weather animation setting.');desk.save({...desk.config,widgetFavorites:order,weatherMotion});state.widgetRotationRevision=(state.widgetRotationRevision||0)+1;if(strip.config)strip.config.weatherMotion=weatherMotion;send();return state;});
    handle('timer-command',async(action,minutes)=>{if(action==='start'){desk.save({...desk.config,timerMinutes:minutes});}desk.countdown.command(action,desk.config.timerMinutes);send();await refreshStrip(false);return state;});
    const keyboardSkins=new(require('./keyboard-skins.cjs').KeyboardSkins)(app.getPath('userData'));
    handle('keyboard-skins',(action,input)=>{if(action==='select'||action==='default')leaveMode();return displayTasks.run(()=>keyboardSkins.action(action,input));});
    handle('open-unreal-setup',()=>require('./unreal-tools.cjs').openSetup(url=>shell.openExternal(url)));
    handle('open-musicbee-setup',()=>shell.openExternal('https://github.com/HenryPDT/mb_MediaControl/releases'));
    handle('setup-musicbee',()=>musicBeeSetup.ensure());
    handle('open-support',()=>shell.openExternal('https://buymeacoffee.com/woii'));
    unrealDock=new(require('./unreal-dock.cjs').UnrealDock)(()=>win);
    const studioService=require('./studio-service.cjs').createStudioService(app.getPath('userData'),{editorDock:unrealDock,runExclusive:task=>displayTasks.run(()=>{leaveMode();return task();})});
    handle('studio-request',studioService);
    void studioService('dependencies-resume',null).catch(error=>{console.error('Creator tools check:',error.message);});
    handle('skin-library',()=>skinLibrary.view());
    handle('skin-import',(name,bytes)=>{const id=skinLibrary.import(name,bytes);return{...skinLibrary.view(),importedId:id};});
    handle('skin-archive',(id,value)=>{skinLibrary.archive(id,value);return skinLibrary.view();});
    handle('skin-select',id=>{if(id){const item=skinLibrary.find(id);if(item.archived)throw Error('Restore this skin before selecting it.');}desk.save({...desk.config,skinId:id});state.feedback='Skin selected for your saved profile. This does not install or change the keyboard skin.';send();return state;});
    handle('skin-export',async id=>{const item=skinLibrary.find(id),result=await dialog.showSaveDialog(win,{title:'Export library skin',defaultPath:item.name,filters:[{name:'Unreal skin',extensions:['pak']}]});if(!result.canceled&&result.filePath)await fs.promises.copyFile(skinLibrary.file(id),result.filePath);return{cancelled:result.canceled};});
    handle('profile-action',async(action,input={})=>{if(!input||typeof input!=='object')throw Error('Invalid profile request');if(action==='create'||action==='replace')profiles.save(input.name,action==='replace'?input.id:undefined);else if(action==='link')profiles.link(input.id,input.app);else if(action==='remove')profiles.remove(input.id);else if(action==='enable'){if(input.enabled)throw Error('Automatic app profiles have been retired. Choose your design in Skin Studio.');profiles.enable(false);}else if(action==='load')await profiles.load(input.id);else throw Error('Unknown profile action');send();return state;});
    handle('pick-profile-app',async()=>{const result=await dialog.showOpenDialog(win,{title:'Choose an app for this profile',properties:['openFile'],filters:[{name:'Windows app',extensions:['exe']}]});return result.canceled?'':path.win32.basename(result.filePaths[0]).toLowerCase();});
    handle('indicator-positions',()=>require('./indicator-placement.cjs').positions());
    handle('preview-layout',(config,flags)=>require('./layout-preview.cjs').preview(config,{media:state.media,musicBee:state.musicBee,youtubeMusic:state.youtubeMusic,youtubeMusicByTarget:state.youtubeMusicByTarget,youtube:state.youtube,live:desk.live.state,chat:desk.chat.state,timer:desk.countdown.view(),obs:desk.obsStatus,language:desk.referenceLanguage,locks:desk.locks,bindingLayers:desk.bindingLayers},flags));
    handle('youtube-music-target',async target=>{desk.saveMusicTarget(target);youtubeMusic.target=desk.config.youtubeMusicTarget;youtubeMusic.source='';state.youtubeMusic=youtubeMusic.view();state.error='';state.feedback='YouTube Music widget player saved.';send();await refreshYoutubeMusic();return state;});
    handle('youtube-music-source',async source=>{source=require('./music-source.cjs').validateSource(source);if(source&&!state.youtubeMusic.sources?.some(s=>s.id===source)&&source!==desk.config.youtubeMusicSource)throw Error('Play a track and select an available Windows media source.');desk.save({...desk.config,youtubeMusicSource:source});youtubeMusic.source=source;state.youtubeMusic=youtubeMusic.view();send();await refreshYoutubeMusic();return state;});
    handle('display-layout',async input=>{leaveMode();const next=require('./display-layout.cjs').update(desk.config,input);
      desk.save(next);updateNavigation();state.widgetRevision=(state.widgetRevision||0)+1;appliedAppearance='';try{await syncAppearance();state.error='';state.feedback=state.strip?'Layout saved to Companion and keyboard.':'Layout saved to Companion. Reconnect the keyboard to display it.';}catch(error){state.error='Layout saved locally, but the keyboard display could not update. '+error.message;state.feedback='';}send();return state;
    });
    handle('save-widget',async(widget,index=0)=>{leaveMode();try{if(widget?.type==='text'&&!widget.text?.trim())throw Error('Enter some custom text first.');if(!Number.isInteger(index)||index<0||index>(desk.config.extraWidgets||[]).length)throw Error('Choose a widget to edit.');const extraWidgets=[...(desk.config.extraWidgets||[])];if(index)extraWidgets[index-1]=widget;let next={...desk.config,widget:index?desk.config.widget:widget,extraWidgets,widgetOrder:require('./widget-cycle.cjs').includeWidget(desk.config.widgetOrder,widget?.type)};if(widget?.type==='weather'&&!next.weather.location)try{next.weather={...next.weather,location:await desk.system.request('windows-location')};}catch{}if(quitting)return state;desk.save(next);if(widget?.type==='musicbee'){musicBeePoll?.kick();void musicBeeSetup.ensure();}widgetSources?.sample(widget?.type);if(widget?.type==='weather'&&desk.config.weather.location)await desk.live.weather(true);if(quitting)return state;state.widgetRotationRevision=(state.widgetRotationRevision||0)+1;state.widgetRevision=(state.widgetRevision||0)+1;await displayTasks.run(async()=>{if(quitting||!state.strip)return;strip.setWidget(desk.config.widget,desk.config.extraWidgets);const renderedAppearance=JSON.stringify(strip.config);await strip.refreshLive();appliedAppearance=renderedAppearance;});state.error='';state.feedback=state.strip?'Screen widget saved and displayed.':'Widget saved. Reconnect the keyboard to display it.';}catch(e){state.error=e.message;}send();return state;});
    handle('save-desk', async config=>{config={...config,sleepMinutes:desk.config.sleepMinutes,languageId:desk.config.languageId,physicalLanguage:desk.config.physicalLanguage,youtubeMusicTarget:desk.config.youtubeMusicTarget,youtubeMusicSource:desk.config.youtubeMusicSource,pluginShortcuts:desk.config.pluginShortcuts};leaveMode();try{if(!config.weather?.location&&(config.slots?.some(s=>s?.plugin==='weather')||config.widget?.type==='weather'))try{config.weather={location:await desk.system.request('windows-location'),unit:config.weather?.unit||'auto'};}catch{}if(quitting)return state;const weatherChanged=JSON.stringify(config.weather)!==JSON.stringify(desk.config.weather);desk.save(config);if(weatherChanged&&config.weather?.location)void desk.live.weather(true).then(send).catch(()=>{});updateNavigation();appliedAppearance='';await syncAppearance();state.error='';state.feedback=state.strip?'Saved to the companion and keyboard strip.':'Saved to the companion. Reconnect the keyboard to apply the strip.';}catch(e){state.error=`${e.message} Settings may be saved locally; retry Apply to refresh the keyboard.`;}send();return state;});
    handle('set-slot',async input=>{desk.saveSlot(input);if(input.slot?.plugin==='musicbee'){musicBeePoll?.kick();void musicBeeSetup.ensure();}leaveMode();updateNavigation();send();try{await syncAppearance();state.error='';state.feedback=state.strip?'Plugin action saved to keyboard.':'Plugin action saved. Reconnect the keyboard to display it.';}catch(error){state.error='Action saved locally, but the keyboard display could not update. '+error.message;}send();return state;});
    handle('run-slot', index=>runSlot(index));
    handle('media-key',async action=>{const codes={previous:177,next:176,toggle:179,volumeup:175,volumedown:174,volumemute:173};if(!Object.hasOwn(codes,action))throw Error('Unknown media control');await desk.system.request('keys',[codes[action]]);return state;});
    handle('pick-app',()=>desk.pick());
    const keyTuning=new(require('./key-tuning.cjs').KeyTuning)(path.join(app.getPath('userData'),'key-tuning-backups'));
    async function tuningTask(fn){if(desk.editor.busy||telemetryBusy)throw Error('Wait for the current keyboard operation.');desk.editor.busy=true;telemetryBusy=true;try{return await fn();}finally{desk.editor.busy=false;telemetryBusy=false;}}
    handle('read-key-tuning',()=>tuningTask(()=>keyTuning.read()));
    handle('save-key-tuning',input=>tuningTask(()=>keyTuning.save(input)));
    handle('save-key-appearance',async input=>{const keys=require('./key-tuning.cjs').selection(input.keys);if(![0,1].includes(input.layer))throw Error('Choose a layer.');const styles={...desk.config.keyAppearance};for(const position of keys){const id=input.layer+':'+position;if(input.remove)delete styles[id];else styles[id]=input.style;}const keyAppearance=require('./key-appearance.cjs').normalize(styles);await displayTasks.run(async()=>{if(quitting)return;const previous=desk.config;desk.save({...previous,keyAppearance});try{if(state.strip)await strip.apply(desk.config,desk.locks);appliedAppearance=JSON.stringify(desk.config);}catch(e){desk.save(previous);appliedAppearance='';throw e;}});send();return keyAppearance;});
    let telemetryBusy=false;handle('read-telemetry',async()=>{if(telemetryBusy||desk.editor.busy)throw Error('Reading keyboard settings.');telemetryBusy=true;try{state.telemetry=await require('./telemetry.cjs').readTelemetry();send();return state;}finally{telemetryBusy=false;}});
    handle('reconnect-keyboard',async()=>{if(connectionRecovery)connectionRecovery.blocked=false;automaticSetupSuspended=false;await recoverKeyboardConnection();return state;});
    handle('read-keymap',async()=>{const keys=await desk.editor.read();desk.baseLabels=keys.layers.find(l=>l.id===0).keys.map(k=>k.label);desk.bindingLayers=Object.fromEntries(keys.layers.map(l=>[l.id,l.keys.map(k=>k.binding)]));send();appliedAppearance='';await syncAppearance();return keys;});
    handle('list-languages',()=>require('./languages.cjs').list());
    widgetSources=new(require('./widget-sources.cjs').WidgetSources)(app.getPath('userData'));
    handle('widget-sources',()=>widgetSources.view());
    handle('enable-game-monitoring',async()=>{
      const script=path.join(__dirname,'enable-game-monitoring.ps1');
      const escaped=script.replace(/'/g,"''");
      const command=`$sid=[System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value; $args='-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "${escaped}" -UserSid '+$sid; try {$p=Start-Process powershell.exe -Verb RunAs -WindowStyle Hidden -ArgumentList $args -Wait -PassThru; if($p.ExitCode -ne 0){exit 1}}catch{exit 1}`;
      await new Promise((resolve,reject)=>require('node:child_process').execFile('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(command,'utf16le').toString('base64')],{windowsHide:true,timeout:120000},error=>error?reject(Error('Game monitoring permission was cancelled or could not be enabled.')):resolve()));
      return 'Permission added. Sign out of Windows and sign back in before starting game capture. Companion does not sign you out automatically.';
    });

    handle('save-widget-sources',input=>{const result=widgetSources.save(input);Object.assign(desk.live.state,widgetSources.state);widgetSources.sample(desk.config.widget.type);send();return result;});
    handle('pick-widget-source',async kind=>{if(kind!=='game')throw Error('Unknown widget source');const r=await dialog.showOpenDialog({title:'Choose game executable',properties:['openFile'],filters:[{name:'Windows executable',extensions:['exe']}]});if(quitting)throw Error('Companion is closing. Reopen it before choosing a game source.');if(r.canceled)return widgetSources.view();const file=r.filePaths[0];if(path.extname(file).toLowerCase()!=='.exe')throw Error('Choose a game executable');widgetSources.game=path.basename(file);return widgetSources.save(widgetSources.config);});
    handle('screenshot-folder',()=>desk.system.request('screenshot-folder'));
    handle('choose-screenshot-folder',async()=>{const result=await dialog.showOpenDialog({title:'Choose Windows screenshot folder',properties:['openDirectory','createDirectory']});if(quitting)throw Error('Companion is closing. Reopen it before choosing a screenshot folder.');if(result.canceled||!result.filePaths[0])return desk.system.request('screenshot-folder');return desk.system.request('set-screenshot-folder',result.filePaths[0]);});
    handle('set-language',async(id,save=true)=>{
      if(typeof save!=='boolean')throw Error('Invalid layout setting');if(save&&desk.settingsError)throw Error(desk.settingsError);
      const language=await require('./languages.cjs').map(id);
      if(quitting)throw Error('Companion is closing. Reopen it before changing the keyboard language.');
      if(!save){desk.referenceLanguage=language;return {...language,native:null};}
      if(!state.strip)throw Error('Connect the keyboard and wait for the display to be ready before applying a language.');
      const previous=desk.config;
      await displayTasks.run(async()=>{if(!strip.legends.model)await strip.languageDefault.capture(strip.som);else if(!strip.languageDefault.read(strip.som)){if(id!=='qwerty')throw Error('Choose Default first to restore your XPANEL artwork and save it before switching languages.');await strip.legends.restore(strip.som);await strip.languageDefault.capture(strip.som);}});
      const previousNative=await displayTasks.run(()=>strip.som.language());
      const native={applied:true,renderer:id==='qwerty'?'original':'companion'};
      try{
        desk.config=desk.validate({...desk.config,languageId:id,physicalLanguage:native.renderer==='companion'});
        appliedAppearance='';await syncAppearance();if(!state.strip||appliedAppearance!==JSON.stringify(desk.config))throw Error('The keyboard disconnected before the layout could be applied. Reconnect and retry.');native.renderer=strip.legends.model?'companion':id==='qwerty'?'original':'native';desk.save(desk.config);desk.referenceLanguage=language;state.error='';send();
      }catch(error){desk.config={...desk.config,languageId:previous.languageId,physicalLanguage:previous.physicalLanguage};appliedAppearance='';try{await displayTasks.run(async()=>{if(!strip.som)throw Error('Keyboard disconnected');await strip.som.language(previousNative);if(await strip.som.language()!==previousNative)throw Error('Legend language readback differed');});await syncAppearance();}catch(restoreError){throw Error(error.message+' The previous layout could not be restored: '+restoreError.message);}throw error;}
      return {...language,native};
    });
    handle('language-settings',()=>shell.openExternal('ms-settings:regionlanguage'));
    handle('capture-key',enabled=>{if(typeof enabled!=='boolean')throw Error('Invalid capture setting');monitor.capture(enabled&&win.isFocused());return true;});
    handle('capture-plugin-key',enabled=>{if(typeof enabled!=='boolean')throw Error('Invalid capture setting');pluginKeyCapture=enabled&&win.isFocused();monitor.capture(pluginKeyCapture);return true;});
    handle('search-city',city=>desk.live.search(city));
    handle('windows-location',async()=>{try{return await desk.system.request('windows-location');}catch{throw Error('Windows location is unavailable or disabled. Choose a city manually.');}});
    handle('set-weather',async(location,unit)=>{const next={...desk.config,weather:{location,unit}};desk.save(next);await desk.live.weather(true);send();return state;});
    handle('connect-twitch',async channel=>{twitch.start(channel);send();return state;});
    handle('cancel-twitch',()=>{twitch.cancel();send();return state;});
    handle('disconnect-service',async name=>{if(name==='obs'){await desk.disconnectObs();}else if(name==='twitch')await twitch.disconnect();else throw Error('Unknown connection');send();return state;});
    handle('check-setup',async()=>{if(setupBusy||desk.editor.busy)throw Error('Wait for the current keyboard operation.');setupBusy=true;try{state.setupReport=await displayTasks.run(()=>require('./setup-report.cjs').collectSetupReport({version:app.getVersion(),directory:hardwareDirectory}));state.setupReport.shortcutListeners={plugin:globalShortcut.isRegistered('Control+Alt+P'),widget:globalShortcut.isRegistered('Control+Alt+F12')};state.setupReport.shortcutHistory=shortcutHealth.view();state.setupReport.runtime={monitorConnected:monitor.status().connected,displayConnected:!!state.strip,appearanceApplied:!!appliedAppearance,recoveryBlocked:!!connectionRecovery?.blocked};state.setupReport.settings={blocked:!!desk.settingsError,recovered:!!desk.settings?.recovered,stage:desk.settings?.failureStage||'',backupWarning:!!desk.settings?.warning};state.setupReport.sleep=sleepService.status();state.setupReport.startup=startup.diagnostics();state.setupReport.windowsRelease=require('node:os').release();state.setupReport.displayTiming={lastTransferMs:strip.lastTransferMs??null,backgroundRestMs:strip.backgroundRestMs||0,lastPngBytes:strip.lastPngBytes??null,liveUploads:strip.liveUploads,skippedIdenticalFrames:strip.skippedIdenticalFrames,liveBytes:strip.liveBytes,statusTimeouts:strip.statusTimeouts};state.setupReport.connectionRecovery=connectionRecovery?.status()||null;if(state.setupFailure)state.setupReport.lastSetupFailure=state.setupFailure;send();return state;}finally{setupBusy=false;}});
    handle('dismiss-update-notes',version=>{const next=updateNotes.dismiss(version);send();return next;});
    handle('set-plugin-shortcuts',async settings=>{
      leaveMode();
      const saved=await setupOperation(()=>require('./plugin-shortcuts.cjs').configure(hardwareDirectory,settings,{recoverInterrupted:true}));
      desk.save({...desk.config,pluginShortcuts:saved});monitor.pluginPosition=saved.position;state.shortcutWarning='';
      appliedAppearance='';await syncAppearance();state.error='';state.feedback='Keyboard shortcuts saved. '+require('./plugin-shortcuts.cjs').label(saved)+' opens plugins.';send();return state;
    });
    handle('copy-setup-report',()=>{if(!state.setupReport)throw Error('Run Check setup first.');clipboard.writeText(JSON.stringify(state.setupReport,null,2));return true;});
    const setupReview=plan=>({token:plan.id,pending:plan.pending,retryIncomplete:plan.prior?.setupInProgress===true,shortcuts:plan.includeWidget?['L1 + P','L1 + /']:['L1 + P'],layerCount:plan.map.layers.length,displaySlots:plan.ownedSlots,preservedOverlaySlots:plan.preservedSlots,replacementSlots:plan.replacementSlots||[],automaticReplacement:plan.automaticReplacement===true});
    async function setupOperation(action, initialize=false){
      if(desk.settingsError)throw Error(desk.settingsError);
      if(quitting)throw Error('The companion is closing. Open it again before starting keyboard setup.');
      if(setupBusy||desk.editor.busy||keyboardOperations.size)throw Error('Wait for the current keyboard operation.');
      let completeSetup;setupFinished=new Promise(resolve=>{completeSetup=resolve;});
      setupBusy=true;state.setupRunning=true;state.setupFailure=null;state.setupReviewAvailable=false;
      try{send();const result=await displayTasks.run(action);
        if(quitting)return initialize?state:result;
        if(initialize&&result?.needsConfirmation){setupPlan=result.plan;state.setupRecovery=setupReview(setupPlan);state.setupReviewAvailable=true;state.error='';state.deviceError='';state.feedback=setupPlan.replacementSlots?.length?'Companion selected inactive display slots automatically. Confirm keeping your current pending keyboard settings to finish setup.':'Setup found pending keyboard settings. Recovery is ready; confirm keeping the current configuration to continue.';send();return state;}
        const backup=result?.backup||result;
        if(initialize){
          const result=await displayTasks.run(()=>require('./plugin-shortcuts.cjs').configureStartup(hardwareDirectory,desk.config.pluginShortcuts));
          desk.save({...desk.config,pluginShortcuts:result.settings});monitor.pluginPosition=result.settings.position;state.shortcutWarning=result.warning;
          if(quitting)return state;
        }
        if(initialize){try{state.strip=strip.connect();if(!state.strip)throw Error('The saved display setup could not be opened.');appliedAppearance='';send();try{await desk.live.sample();}catch{}if(quitting)return state;await syncAppearance();if(quitting)return state;monitor.start();}catch(error){state.strip=false;appliedAppearance='';error.configurationVerified=true;error.writesAttempted=true;error.code='KEYBOARD_DISPLAY_INITIALIZATION_FAILED';error.stage='initialize_display';error.message='Shortcuts were saved, but the display could not initialize. '+error.message;throw error;}state.feedback='Keyboard setup complete. Original settings are backed up on this PC.';}
        if(initialize){state.setupReviewAvailable=false;recoveryVerified=true;automaticSetupSuspended=false;connectionRecovery?.reset();state.deviceError="";}state.error='';if(initialize&&backup?.preservedSlots?.length)state.feedback+=' Other display slots were left untouched.';if(initialize&&backup?.pendingAfterSetup)state.feedback+=' The firmware still reports a pending flag, but saving and the current settings were verified.';send();return initialize?state:result;
      }catch(error){state.setupFailure=require('./keyboard-errors.cjs').setupFailure(error);state.setupReviewAvailable=state.setupFailure.canRecover||require('./setup-report.cjs').setupRecord(hardwareDirectory).setupInProgress===true||(!error.writesAttempted&&['KEYBOARD_CONFIGURATION_CHANGED','SETUP_REVIEW_EXPIRED','SETUP_OVERLAY_CONFIRMATION_REQUIRED'].includes(error.code));state.error=state.setupFailure.message;send();throw error;}finally{setupBusy=false;state.setupRunning=false;try{send();}finally{completeSetup();}}
    }
    async function beginKeyboardSetup(){if(state.strip)return state;return setupOperation(()=>{setupPlan=null;state.setupRecovery=null;return require('./setup-transaction.cjs').startSetup(hardwareDirectory,{includeWidget:widgetShortcutReady});},true);}
    async function recoverKeyboardConnection(){
      if(desk.settingsError){state.error=desk.settingsError;send();return;}
      if(quitting||setupBusy||displayTasks.paused||desk.editor.busy||keyboardOperations.size||state.setupRecovery||automaticSetupSuspended)return;
      leaveMode();state.connectionRecovering=true;shortcutHealth.record('recovery-start',{monitorConnected:monitor.status().connected,displayConnected:state.strip});send();
      try{
        await setupOperation(async()=>{
          monitor.close();strip.detach();state.strip=false;appliedAppearance='';
          await require('./hid.cjs').shutdown();
          state.device=await inspectDevice(false);
          if(quitting)throw Object.assign(Error('Companion is closing.'),{code:'APP_CLOSING'});
          if(!state.device.keyboard||!state.device.display)throw Object.assign(Error('Waiting for both keyboard USB interfaces. Reconnecting automatically…'),{code:'CONNECTION_UNAVAILABLE',writesAttempted:false});
          const file=path.join(hardwareDirectory,'hardware.json');
          if(fs.existsSync(file)){const saved=JSON.parse(fs.readFileSync(file,'utf8'));if(saved.setupInProgress)throw Object.assign(Error('An earlier setup did not finish. Review current settings before continuing.'),{code:'SETUP_REVIEW_REQUIRED',writesAttempted:false});}
          return require('./setup-transaction.cjs').startSetup(hardwareDirectory,{includeWidget:widgetShortcutReady});
        },true);
        recoveryVerified=!!state.strip&&!state.setupRecovery;
        if(state.setupRecovery&&win.isVisible())win.webContents.send('automatic-setup-review',state.setupRecovery);
        if(recoveryVerified){shortcutHealth.record('recovery-complete',{monitorConnected:monitor.status().connected,displayConnected:state.strip});state.deviceError='';state.setupFailure=null;state.feedback='Keyboard connected. Saved plugins and widgets are live.';}
      }catch(error){recoveryVerified=false;shortcutHealth.record('recovery-failed',{monitorConnected:monitor.status().connected,displayConnected:state.strip});throw error;}
      finally{state.connectionRecovering=false;send();}
    }
    handle('setup-keyboard',()=>{suspendAutomaticSetup();return beginKeyboardSetup();});
    handle('prepare-setup-recovery',()=>{suspendAutomaticSetup();return setupOperation(async()=>{setupPlan=null;state.setupRecovery=null;const plan=await require('./setup-transaction.cjs').prepareSetup(hardwareDirectory,{includeWidget:widgetShortcutReady,reviewPending:true,reviewOccupied:true});if(plan.alreadyInstalled)return{alreadyInstalled:true};if(plan.replacementSlots?.length)plan.automaticReplacement=true;setupPlan=plan;state.setupRecovery=setupReview(plan);state.setupReviewAvailable=true;return state.setupRecovery;});});
    handle('confirm-setup-recovery',(token,acceptOverlayReplacement=false)=>{suspendAutomaticSetup();return setupOperation(()=>{if(typeof token!=='string'||!setupPlan||setupPlan.id!==token)throw Object.assign(Error('Review the current keyboard settings again before continuing.'),{code:'SETUP_REVIEW_EXPIRED',writesAttempted:false});const plan=setupPlan;setupPlan=null;state.setupRecovery=null;return require('./setup-transaction.cjs').commitSetup(hardwareDirectory,plan,{acceptPending:true,acceptOverlayReplacement:plan.automaticReplacement===true||acceptOverlayReplacement===true});},true);});
    handle('cancel-setup-recovery',()=>{suspendAutomaticSetup();if(setupBusy)throw Error('Wait for the current keyboard operation.');setupPlan=null;state.setupRecovery=null;state.feedback='Setup review closed. You can start setup again.';send();return true;});
    handle('restore-keyboard',async()=>{suspendAutomaticSetup();leaveMode();return setupOperation(async()=>{state.strip=false;appliedAppearance='';await strip.close();await require('./setup.cjs').restore(hardwareDirectory);state.feedback='Original plugin key and overlay restored. Your other remaps remain.';send();return state;});});
    handle('change-key',async data=>{await desk.editor.change(data.layer,data.position,data.value,data.mods,data.swap);await restoreLegendOwnership();const keys=desk.editor.view();desk.baseLabels=keys.layers.find(l=>l.id===0).keys.map(k=>k.label);desk.bindingLayers=Object.fromEntries(keys.layers.map(l=>[l.id,l.keys.map(k=>k.binding)]));send();refreshKeyAppearance();return keys;});
    handle('undo-key',async()=>{await desk.editor.undo();await restoreLegendOwnership();const keys=desk.editor.view();desk.baseLabels=keys.layers.find(l=>l.id===0).keys.map(k=>k.label);desk.bindingLayers=Object.fromEntries(keys.layers.map(l=>[l.id,l.keys.map(k=>k.binding)]));send();refreshKeyAppearance();return keys;});
    handle('save-key-icons',async icons=>{desk.save({...desk.config,keyIcons:require('./media-icons.js').normalize(icons)});refreshKeyAppearance();send();return desk.config.keyIcons;});
    handle('connect-obs',async (password,port)=>{try{await desk.connectObs(password,port);state.error='';state.feedback='OBS connected. Password stays in memory until the app closes.';}catch(e){state.error=e.message;}send();return state;});
    handle('shortcuts', enabled => {
      if (typeof enabled !== 'boolean') throw new Error('Invalid shortcut setting');
      try { state.error = ''; setShortcuts(enabled); state.feedback = enabled ? 'Keyboard shortcuts enabled.' : 'Keyboard shortcuts disabled.'; }
      catch (error) { state.error = error.message; }
      send(); return state;
    });
    let deviceBusy = false;
    handle('inspect-device', async () => {
      if (deviceBusy) return state;
      deviceBusy = true;
      try { state.device = await inspectDevice(true); state.deviceError = ''; }
      catch (error) { state.deviceError = error.message; }
      finally { deviceBusy = false; send(); }
      return state;
    });
    try { const config = JSON.parse(fs.readFileSync(configPath(), 'utf8')); if (config.shortcuts === true && !process.argv.includes('--verify')) setShortcuts(true, false); } catch {}
    await win.loadFile(path.join(__dirname, 'index.html'));
    if(quitting)return;
    if(!(widgetShortcutReady=globalShortcut.register('Control+Alt+F12',()=>{try{widgetCycle.press();}catch(e){state.error=e.message;send();}})))state.error='The widget shortcut is in use by another app.';
    let legendToggleBusy=false;
    if(!globalShortcut.register('Control+Alt+F11',async()=>{if(legendToggleBusy||!desk.config.pluginShortcuts.hideLegendsShortcut||!state.strip)return;legendToggleBusy=true;const previous=desk.config;try{desk.config=desk.validate({...previous,hideLegends:!previous.hideLegends});appliedAppearance='';await syncAppearance();desk.save(desk.config);state.feedback=desk.config.hideLegends?'Keyboard legends hidden. L1 + Right Alt restores them.':'Keyboard legends restored.';}catch(error){desk.config=previous;appliedAppearance='';try{await syncAppearance();}catch{}state.error=error.message;}finally{legendToggleBusy=false;send();}}))state.error='Hide legends shortcut is in use by another app.';
    if (!globalShortcut.register('Control+Alt+P', enterMode)) state.error = 'L1+P’s companion signal is in use. Use the Enter plugin mode button instead.';
    try { state.device = await keyboardOperation(()=>inspectDevice(true)); } catch (error) { state.deviceError = error.message; }
    if(quitting)return;
    await refresh();
    if(quitting)return;
    if(!process.argv.includes('--verify')){community.refresh().then(send).catch(()=>{});xpanelSkins.refresh().then(send).catch(()=>{});}
    if(!process.argv.includes('--verify')&&!process.argv.includes('--smoke'))twitch.restore().then(send).catch(()=>{});
    if (process.argv.includes('--smoke')) {
      console.log(JSON.stringify({ ready: true, keyboard: !!state.device.keyboard, display: !!state.device.display, spotify: !!state.media.available }));
      app.quit(); return;
    }
    if(!process.argv.includes('--verify')){setTimeout(()=>updates.check({background:true}),10000).unref();setInterval(()=>updates.check({background:true}),5*60000).unref();}
    musicBeePoll=new MediaPoll(refreshMusicBee,()=>state.musicBee);musicBeePoll.start();mediaPoll=new MediaPoll(refresh,()=>state.media);mediaPoll.start();youtubeMusicPoll=youtubeMusic;youtubeMusicPoll.start();youtubePoll=new MediaPoll(refreshYoutube,()=>state.youtube);youtubePoll.start();
    if(desk.config.sleepMinutes!==null&&!process.argv.includes('--verify')&&!process.argv.includes('--smoke')){sleepStartupTimer=setTimeout(startSavedSleep,20000);sleepStartupTimer.unref();}
    if(!process.argv.includes('--verify')&&!process.argv.includes('--smoke'))stripTimer=setInterval(()=>{if(desk.countdown.view().running)send();if(strip.data)strip.data.timer=desk.countdown.view();refreshStrip();},500);
    if(!process.argv.includes('--verify')&&!process.argv.includes('--smoke'))liveTimer=setInterval(async()=>{if(liveBusy||quitting)return;liveBusy=true;try{await desk.live.sample();if(quitting)return;const visibleWidgets=[desk.config.widget,...(desk.config.extraWidgets||[])];const needPerformance=visibleWidgets.some(w=>w.type==='performance')||desk.config.slots.some(s=>s?.plugin==='performance');const foreground=needPerformance?await desk.system.request('foreground-app').catch(()=>''):'';if(quitting)return;if(needPerformance)widgetSources?.sample('performance',foreground);for(const w of visibleWidgets)if(w.type!=='performance')widgetSources?.sample(w.type,foreground,needPerformance);Object.assign(desk.live.state,widgetSources?.state||{});await desk.sampleObs();send();}catch(e){state.error=e.message;send();}finally{liveBusy=false;}},1500);
    if(!process.argv.includes('--verify'))lockTimer=setInterval(async()=>{if(lockBusy||quitting)return;lockBusy=true;try{desk.locks=await desk.system.request('locks');if(state.strip)strip.setLocks(desk.locks);if(strip.error)state.error=`Keyboard selection: ${strip.error}. Apply your slots again to retry.`;send();}catch(e){state.error=e.message;send();}finally{lockBusy=false;}},2000);
    if(!process.argv.includes('--verify')&&!process.argv.includes('--smoke')){
      connectionRecovery=new(require('./connection-recovery.cjs').ConnectionRecovery)();const bindingHealth=new(require('./connection-recovery.cjs').BindingCheckHealth)();let lastBindingCheck=0,checkingConnection=false;
      async function maintainConnection(){
        if(checkingConnection||quitting||setupBusy||displayBusy||displayTasks.paused||desk.editor.busy||state.setupRecovery||automaticSetupSuspended)return;
        checkingConnection=true;
        try{
          if(state.strip&&recoveryVerified&&!monitor.status().connected){shortcutHealth.record('monitor-stopped',{displayConnected:true,monitorConnected:false});state.strip=false;recoveryVerified=false;state.deviceError='Keyboard input monitoring stopped. Reconnecting automatically…';}
          if(state.strip&&recoveryVerified&&!strip.error&&Date.now()-lastBindingCheck>60000){
            lastBindingCheck=Date.now();
            let keys;try{keys=await keyboardOperation(()=>desk.editor.read());bindingHealth.success();}catch(error){if(bindingHealth.defer(error,{monitorConnected:monitor.status().connected,displayConnected:state.strip,displayError:strip.error})){lastBindingCheck=Date.now()-50000;shortcutHealth.record('binding-check-deferred',{monitorConnected:true,displayConnected:true});return;}throw error;}
            shortcutHealth.record('binding-check',{shortcuts:require('./shortcut-status.cjs').shortcutStatus(keys),monitorConnected:monitor.status().connected,displayConnected:state.strip});
            if(!require('./shortcut-status.cjs').shortcutsReady(keys,widgetShortcutReady)){state.strip=false;recoveryVerified=false;state.deviceError='Keyboard shortcuts changed. Checking L1, L1 + P and L1 + /…';}
          }
          await connectionRecovery.run({eligible:!state.strip||!recoveryVerified||!!strip.error,recover:async()=>{crashLog.record('recovery-start',crashSnapshot());try{await recoverKeyboardConnection();crashLog.record('recovery-complete',crashSnapshot());}catch(error){crashLog.record('recovery-failed',{...crashSnapshot(),message:error.message,code:error.code});throw error;}}});
        }catch(error){state.error=error.message;if(require('./connection-recovery.cjs').retryable(error)){state.strip=false;recoveryVerified=false;state.deviceError='Keyboard connection interrupted. Reconnecting automatically…';}send();}
        finally{checkingConnection=false;}
      }
      connectionTimer=setInterval(()=>void maintainConnection(),10000);connectionTimer.unref();void maintainConnection();
    }
    if (process.argv.includes('--verify')) {
      try { await require('../tests/desktop-verify.cjs')({ win, state, media }); }
      catch (error) { console.error(error); process.exitCode = 1; }
      finally { app.quit(); }
    }
  });
  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', require('./shutdown.cjs').shutdownGate(async()=>{
    cancelSleepStartup();quitting=true;musicBeeSetup.close();
    if(unrealDock)await unrealDock.shutdown();
    quitting=true;clearInterval(connectionTimer);clearInterval(automaticSetupTimer);clearInterval(profileTimer);clearInterval(timer);clearInterval(stripTimer);clearInterval(lockTimer);clearInterval(liveTimer);clearTimeout(modeTimeout);
    globalShortcut.unregisterAll();mediaPoll?.close();youtubeMusicPoll?.close();youtubePoll?.close();musicBeePoll?.close();
    // A setup transaction may still be saving or finishing its display upload.
    // Keep its resources alive until it exits; quitting guards prevent new init.
    await setupFinished;
    // Accepted key edits/tuning may still be saving or verifying. New work is
    // blocked by quitting; let these operations release their own USB clients.
    await Promise.allSettled([...keyboardOperations]);
    if(sleepService)await sleepService.close().catch(error=>{state.error='Could not restore display sleep on exit: '+error.message;});
    community?.dispose();twitch?.close();widgetCycle?.close();monitor.close();media.close();youtubeMusic.close();youtube.close();musicBee.close();widgetSources?.close();desk?.close();
    // Drain queued display work and the current transfer before restoring the overlay.
    await displayTasks.run(()=>strip.close());
    await require('./hid.cjs').shutdown();
  },()=>app.quit(),error=>{state.error='Keyboard cleanup did not finish. Please retry Quit from the tray menu.';send();}));
}


