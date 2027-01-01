// Finalmouse's waiting screen is a firmware toggle. Never fire it blindly.
const engineHelp=document.createElement('div');
engineHelp.className='note';
engineHelp.innerHTML='<button class="button config-import" id="engine-check">Check waiting box shortcut</button> <span role="status" id="engine-result">Seeing “Waiting for Plugin Engine connection”? Check the keyboard shortcut here. The strip switch controls Companion only.</span>';
el('strip-visibility').closest('.page-heading').after(engineHelp);
bind('engine-check',async()=>{
 const result=el('engine-result');
 result.textContent='Reading keyboard shortcuts…';
 try{
  const {setupReport}=await window.companion.checkSetup();
  const key=setupReport?.engineShortcut;
  result.textContent=['Esc','P'].includes(key)
   ? 'Only while “Waiting for Plugin Engine connection” is visible, hold L1 and tap '+key+' once. Repeating it can reopen the box.'
   : key==='unassigned'
    ? 'Neither Esc nor P controls the waiting box. With Companion connected, enable L1 + Esc in Plugin shortcuts and save. Check again before pressing it. Keep any existing XPANEL assignment.'
    : 'Could not verify the shortcut. Reconnect the keyboard, release L1 and check again.';
 }catch(error){result.textContent='Shortcut check failed. '+error.message;}
});
let engineConnection;
function renderStripVisibility(state){
 const connection=[!!state.strip,!!state.setupRunning,!!state.connectionRecovering,JSON.stringify(state.desk?.config?.pluginShortcuts)].join('/');
 if(engineConnection!==undefined&&engineConnection!==connection)el('engine-result').textContent='Keyboard state changed. Check the waiting box shortcut again before using it.';
 engineConnection=connection;
 if(!state.desk)return;
 const enabled=state.desk.config.stripEnabled!==false,button=el('strip-visibility');
 if(draft)draft.stripEnabled=enabled;
 button.setAttribute('aria-checked',String(enabled));button.textContent='Plugin strip · '+(enabled?'On':'Off');
 let displayStatus=document.getElementById('strip-display-status');if(!displayStatus){displayStatus=document.createElement('span');displayStatus.id='strip-display-status';displayStatus.className='note';displayStatus.setAttribute('role','status');button.after(displayStatus);}
 displayStatus.textContent=state.keyboardReady?'Display connection ready':state.setupRunning||state.connectionRecovering?'Connecting to keyboard display…':'Waiting for keyboard display';
 displayStatus.title='The On switch is your saved preference. The desktop preview does not confirm what the physical keyboard is showing.';
 if(!button.hasAttribute('aria-busy'))button.disabled=false;
 el('plugin-mode').disabled=!enabled||!state.keyboardReady;el('strip-mini').hidden=!enabled;
 if(!enabled&&state.strip){el('strip-heading').textContent='Plugin strip hidden';el('strip-detail').textContent='Screen widgets and Caps Lock indication remain available. Your plugin assignments are saved. Turn the strip on in Plugin library to restore keyboard plugin navigation.';}
}
bind('strip-visibility',async()=>{const state=await window.companion.setStripVisible(el('strip-visibility').getAttribute('aria-checked')!=='true');renderStripVisibility(state);announce(state.error||state.feedback,!!state.error);});
window.companion.subscribe(renderStripVisibility);window.companion.getState().then(renderStripVisibility).catch(()=>{});
