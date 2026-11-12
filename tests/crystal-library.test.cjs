const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'data/crystals.json'), 'utf8'));
const source = fs.readFileSync(path.join(root, 'crystals.js'), 'utf8');

function setup(url = 'http://localhost:8001/crystals.html') {
  function element(dataset = {}) {
    return {dataset, hidden:false, value:'', events:{}, setAttribute(k,v){this[k]=v;}, addEventListener(k,fn){this.events[k]=fn;}, focus(){this.focused=true;}};
  }
  const buttons = ['all','white','pink','purple','yellow','blue','green','red','brown','black'].map(filter=>element({filter}));
  const categories = ['all','quartz','gem','ornamental','organic'].map(category=>element({category}));
  const cards = catalog.map(row => ({...element({category:row.category,color:row.colors.join(' '),search:[...Object.values(row.name),...row.aliases,...Object.values(row.family)].join(' ')}),id:row.id}));
  const languages = ['crystals.html','crystals-en.html'].map(page=>({href:`http://localhost:8001/${page}`}));
  const links = cards.map(card=>({href:`http://localhost:8001/crystals.html#${card.id}`}));
  const elements = Object.fromEntries(['#material-search','#empty-results','#reset-filters','#result-count','.filter-bar','.catalog-controls'].map(key=>[key,element()]));
  const window = {location:new URL(url),events:{},history:{replaceState(a,b,next){window.location=new URL(next);}},addEventListener(k,fn){this.events[k]=fn;}};
  const document = {querySelector:key=>elements[key],querySelectorAll:key=>({'[data-filter]':buttons,'.category-filters [data-category]':categories,'.crystal-card':cards,'[data-language]':languages,'.entry-link':links}[key])};
  vm.runInNewContext(source,{window,document,URL,URLSearchParams});
  return {buttons,categories,cards,languages,elements,window,visible:()=>cards.filter(c=>!c.hidden).map(c=>c.id),query(value){elements['#material-search'].value=value;elements['#material-search'].events.input();}};
}

test('all requested materials, merged aliases and guides exist in both static pages',()=>{
  assert.equal(catalog.length,30);
  assert.equal(new Set(catalog.map(x=>x.id)).size,30);
  assert(catalog.find(x=>x.id==='phantom').aliases.includes('绿幽灵'));
  assert(catalog.find(x=>x.id==='agate').aliases.includes('南红'));
  for(const page of ['crystals.html','crystals-en.html']){
    const html=fs.readFileSync(path.join(root,page),'utf8');
    assert.equal((html.match(/class="crystal-card"/g)||[]).length,30);
    assert.equal((html.match(/class="guide-card"/g)||[]).length,3);
    assert.equal((html.match(/class="material-illustration"/g)||[]).length,0);
    assert.equal((html.match(/<img /g)||[]).length,36);
    for(const row of catalog) assert(fs.existsSync(path.join(root, row.image)), row.image);
    for(const row of catalog) assert(html.includes(`id="${row.id}"`));
    assert(!html.includes('{{'));
  }
});
test('aliases and English terms work in either language',()=>{
  const app=setup();
  app.query('绿幽灵');assert.deepEqual(app.visible(),['phantom']);
  app.query('南红');assert.deepEqual(app.visible(),['agate']);
  app.query('AQUAMARINE');assert.deepEqual(app.visible(),['aqua']);
  app.query('ＪＡＤＥ');assert(app.visible().includes('jadeite'));
});
test('category, color and query intersect, including multicolor materials',()=>{
  const app=setup();
  app.categories.find(x=>x.dataset.category==='gem').events.click();
  app.buttons.find(x=>x.dataset.filter==='green').events.click();
  assert(app.visible().includes('tourmaline'));
  assert(!app.visible().includes('phantom'));
  app.query('fluorite');assert.deepEqual(app.visible(),['fluorite']);
});
test('empty state can be reset without losing keyboard focus',()=>{
  const app=setup();app.query('<script>not a gem</script>');
  assert.equal(app.visible().length,0);assert.equal(app.elements['#empty-results'].hidden,false);
  app.elements['#reset-filters'].events.click();
  assert.equal(app.visible().length,30);assert.equal(app.elements['#empty-results'].hidden,true);
  assert.equal(app.elements['#material-search'].focused,true);
  assert.equal(app.window.location.search,'');
});
test('language switch and refresh preserve category, query, color and fragment',()=>{
  const app=setup('http://localhost:8001/crystals.html?color=green&category=quartz&q=%E7%BB%BF%E5%B9%BD%E7%81%B5#collection');
  assert.deepEqual(app.visible(),['phantom']);
  const en=new URL(app.languages[1].href);
  assert.equal(en.searchParams.get('q'),'绿幽灵');assert.equal(en.searchParams.get('category'),'quartz');assert.equal(en.searchParams.get('color'),'green');assert.equal(en.hash,'#collection');
  assert.deepEqual(setup(en.href).visible(),['phantom']);
  app.window.location=new URL('http://localhost:8001/crystals.html?q=pearl');app.window.events.popstate();
  assert.deepEqual(app.visible(),['pearl']);
});
test('unknown filter values fall back to all and query all remains a real query',()=>{
  const app=setup('http://localhost:8001/crystals.html?color=invalid&category=invalid');
  assert.equal(app.visible().length,30);app.query('all');assert.equal(app.window.location.searchParams.get('q'),'all');
});
