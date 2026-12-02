const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const core = import('../observability/core.mjs');
test('configuration gates prevent accidental local collection and respect privacy preferences', async () => {
  const {canStart} = await core;
  const config={enabled:true,collectorUrl:'https://collector.example/collect/public',allowedHosts:['example.com']};
  assert.equal(canStart(config,{hostname:'example.com'},{}),true);
  for(const [c,l,n] of [[{...config,enabled:false},{hostname:'example.com'},{}],[config,{hostname:'localhost'},{}],[config,{hostname:'example.com'},{doNotTrack:'1'}],[config,{hostname:'example.com'},{globalPrivacyControl:true}],[{...config,collectorUrl:''},{hostname:'example.com'},{}]]) assert.equal(canStart(c,l,n),false);
});
test('only registered names, bounded dimensions and finite metric values leave the app', async () => {
  const {createTelemetry}=await core, events=[], metrics=[];
  const api=createTelemetry({pushEvent:(...args)=>events.push(args),pushMeasurement:(...args)=>metrics.push(args)},'bracelet.html');
  api.event('design_saved',{studio:'bracelet',name:'PRIVATE',message:'PRIVATE'});
  api.event('arbitrary_event');
  api.metric('design_export_duration_ms',125,{studio:'bracelet',email:'PRIVATE'});
  for(const value of [NaN,Infinity,-1,3600001])api.metric('design_export_duration_ms',value);
  api.metric('unknown',3);
  assert.equal(events.length,1);assert.deepEqual(events[0][1],{page:'bracelet.html',studio:'bracelet'});
  assert.equal(metrics.length,1);assert.equal(JSON.stringify([events,metrics]).includes('PRIVATE'),false);
  assert.doesNotThrow(()=>createTelemetry({pushEvent(){throw Error();}},'index.html').event('page_view'));
});
test('privacy filter removes sensitive URL components and error messages from nested payloads',async()=>{
  const {privacyFilter}=await core;
  const item={type:'exception',meta:{user:{email:'PRIVATE'},page:{url:'https://site/bracelet.html?q=PRIVATE#PRIVATE',attributes:{title:'PRIVATE'}},browser:{userAgent:'PRIVATE'}},payload:{value:'PRIVATE design text',context:{message:'PRIVATE'},stacktrace:{frames:[{filename:'https://user:PRIVATE@site/make.js?token=PRIVATE#PRIVATE',lineno:3}]}}};
  const clean=privacyFilter(item);
  assert.equal(JSON.stringify(clean).includes('PRIVATE'),false);
  assert.equal(clean.payload.stacktrace.frames[0].filename,'https://site/make.js');
  assert.equal(item.payload.value,'PRIVATE design text','does not mutate SDK objects');
});
test('every public content page and generated template loads monitoring after config',()=>{
  for(const name of ['index.html','bracelet.html','bouquet.html','crystals.html','crystals-en.html','data/crystals.template.html']){
    const html=fs.readFileSync(name,'utf8');assert.ok(html.indexOf('observability/config.js')<html.indexOf('assets/observability.js'));assert.ok(html.includes('assets/observability.js'));
  }
});
