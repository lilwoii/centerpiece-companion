const test=require('node:test'),assert=require('node:assert/strict');
const {engineShortcut}=require('../src/shortcut-status.cjs');
function fixture(){
 const layers=[0,1].map(id=>({id,bindings:Array.from({length:68},()=>({behaviorId:0}))}));
 layers[0].bindings[63]={behaviorId:54567,param1:1};
 return {layers};
}
test('waiting box checks live Esc and restored stock P without changing bindings',()=>{
 const map=fixture(),b=map.layers[1].bindings;
 b[26]={behaviorId:50397,param1:0x05070013};
 assert.equal(engineShortcut(map,true),'unassigned');
 b[0]={behaviorId:60498};const original=structuredClone(map);
 assert.equal(engineShortcut(map,true),'Esc');assert.deepEqual(map,original);
 b[0]={behaviorId:42547,param1:1};b[26]={behaviorId:60498};
 assert.equal(engineShortcut(map,true),'P');
 assert.equal(engineShortcut(map,false),'unknown');assert.equal(engineShortcut(map,null),'unknown');
 map.layers[0].bindings[63]={behaviorId:0};assert.equal(engineShortcut(map,true),'unknown');
});
