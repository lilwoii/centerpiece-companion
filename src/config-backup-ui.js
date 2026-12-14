(()=>{
 const actions={'export-config':'export','import-config':'import','repair-settings':'repair','repair-import':'import'};
 const buttons=Object.keys(actions).map(id=>document.getElementById(id));
 for(const button of buttons)button.addEventListener('click',async()=>{
  const action=actions[button.id];
  const status=document.getElementById(button.id.startsWith('repair-')?'repair-status':'config-backup-status');
  buttons.forEach(b=>b.disabled=true);
  status.textContent=action==='export'?'Preparing backup…':'Checking backup…';
  try{status.textContent=(await window.companion.configBackup(action)).message;}
  catch(error){status.textContent=error.message.replace(/^Error invoking remote method '[^']+': (?:Error: )?/,'');}
  finally{buttons.forEach(b=>b.disabled=false);}
 });
})();
