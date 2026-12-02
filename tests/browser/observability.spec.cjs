const {test,expect} = require('@playwright/test');
async function instrument(page, overrides={}) {
  const payloads=[];
  await page.route('**/observability/config.js',route=>route.fulfill({contentType:'application/javascript',body:`window.UZUKI_OBSERVABILITY=${JSON.stringify({enabled:true,collectorUrl:'https://collector.example/collect/test',allowedHosts:['127.0.0.1'],environment:'test',...overrides})}`}));
  await page.route('https://collector.example/**',async route=>{
    if(route.request().method()==='POST') payloads.push(route.request().postDataJSON());
    await route.fulfill({status:202,headers:{'access-control-allow-origin':'*'},body:''});
  });
  return payloads;
}
function events(payloads){return payloads.flatMap(p=>p.events || []);}
test('real SDK sends page views, successful saves, metrics, errors and OTel traces without query data',async({page})=>{
  const payloads=await instrument(page);
  await page.goto('http://127.0.0.1:8765/bracelet.html?q=PRIVATE#PRIVATE');
  await page.locator('#save-design').click();
  const downloadPromise=page.waitForEvent('download');
  await page.locator('#export-design').click();
  await downloadPromise;
  await expect.poll(()=>events(payloads).some(e=>e.name==='design_exported')).toBe(true);
  await page.evaluate(async()=>{
    setTimeout(()=>{throw new Error('PRIVATE personal message');},0);
    await fetch('/data/crystals.json?private=PRIVATE');
  });
  await expect.poll(()=>events(payloads).some(e=>e.name==='design_saved')).toBe(true);
  await expect.poll(()=>payloads.some(p=>p.exceptions?.length)).toBe(true);
  await expect.poll(()=>payloads.some(p=>p.measurements?.some(m=>m.type==='design_export_duration_ms'))).toBe(true);
  await expect.poll(()=>payloads.some(p=>p.traces?.resourceSpans?.length),{timeout:15000}).toBe(true);
  expect(events(payloads).filter(e=>e.name==='page_view')).toHaveLength(1);
  expect(JSON.stringify(payloads)).not.toContain('PRIVATE');
  await page.goto('http://127.0.0.1:8765/bouquet.html');
  await page.locator('#save').click();
  await page.locator('#add-bag').click();
  await expect.poll(()=>events(payloads).some(e=>e.name==='design_bag_added')).toBe(true);
  expect(events(payloads).some(e=>e.name==='design_saved'&&e.attributes.studio==='bouquet')).toBe(true);
});
test('storage failures report failure rather than successful conversion',async({page})=>{
  const payloads=await instrument(page);
  await page.addInitScript(()=>{Storage.prototype.setItem=function(){throw new Error('blocked');};});
  await page.goto('http://127.0.0.1:8765/bracelet.html');
  await page.locator('#save-design').click();
  await expect.poll(()=>events(payloads).some(e=>e.name==='operation_failed')).toBe(true);
  expect(events(payloads).some(e=>e.name==='design_saved')).toBe(false);
});
test('disabled config sends nothing and the studio still saves',async({page})=>{
  const payloads=await instrument(page,{enabled:false});
  await page.goto('http://127.0.0.1:8765/bracelet.html');
  await page.locator('#save-design').click();
  await expect(page.locator('#save-status')).toContainText('Saved in this browser');
  expect(payloads).toHaveLength(0);
});
