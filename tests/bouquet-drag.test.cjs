const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync('bouquet.js','utf8');
function setup(scale=1){
 const listeners={},frames=new Map();let frameId=0,paints=0;
 const classes=new Set();
 const stem={style:{setProperty(key,value){this[key]=value;paints++;}},classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)}};
 let captured=false;
 const handle={dataset:{stem:'rose-0'},closest(selector){return selector==='.stem'?stem:this;},setPointerCapture(){captured=true;},hasPointerCapture(){return captured;},releasePointerCapture(){captured=false;},focus(){}};
 const elements={};
 function el(key){return elements[key]??=( {textContent:'',classList:{add(){},remove(){}},addEventListener(type,fn){listeners[key+':'+type]=fn;},getBoundingClientRect(){return {left:20,top:30,width:440*scale,height:590*scale};}});}
 const ctx=vm.createContext({structuredClone,document:{querySelector:el,querySelectorAll:()=>[]},window:el('window'),requestAnimationFrame:fn=>{frames.set(++frameId,fn);return frameId;},cancelAnimationFrame:id=>frames.delete(id)});
 vm.runInContext(source.slice(0,source.indexOf('function renderArrangement()')),ctx);
 vm.runInContext(`let renders=0,layouts=0;function renderArrangement(){renders++;}const originalLayout=bouquetLayout;bouquetLayout=(...args)=>{layouts++;return originalLayout(...args);};`,ctx);
 vm.runInContext(source.slice(source.indexOf('// During a gesture'),source.indexOf("$('#stems').addEventListener('keydown'")),ctx);
 vm.runInContext(`state={counts:{rose:2,daisy:2},seed:0,positions:{},artwork:{}};this.inspect=()=>({state:structuredClone(state),history:arrangementHistory.length,renders,layouts,dragging:!!drag});this.head=displayedLayout().find(s=>s.key==='rose-0');`,ctx);
 const h=ctx.head;
 function send(type,dx=0,dy=0,extra={}){listeners['#stems:'+type]({target:handle,button:0,pointerId:1,isPrimary:true,clientX:20+(h.x+dx)*scale,clientY:30+(h.y+dy)*scale,preventDefault(){},...extra});}
 return {ctx,send,stem,frames,listeners,paints:()=>paints,flush(){const work=[...frames.values()];frames.clear();work.forEach(fn=>fn());}};
}
test('moves coalesce per frame and never recompute the bouquet or change saved state mid-drag',()=>{
 const s=setup();s.send('pointerdown');const before=s.ctx.inspect();
 for(let i=0;i<80;i++)s.send('pointermove',20+i/10,10);
 assert.equal(s.frames.size,1);assert.equal(s.paints(),0);s.flush();
 assert.equal(s.paints(),4);assert.equal(s.ctx.inspect().layouts,before.layouts);assert.equal(s.ctx.inspect().renders,before.renders);
 assert.equal(JSON.stringify(s.ctx.inspect().state),JSON.stringify(before.state));
});
test('release before animation frame commits the final sample exactly once',()=>{
 const s=setup();s.send('pointerdown');s.send('pointermove',10,10);s.send('pointerup',35,22);
 const result=s.ctx.inspect();assert.equal(result.history,1);assert.equal(s.frames.size,0);
 assert.equal(result.state.positions['rose-0'].x,s.ctx.head.x+35);assert.equal(result.state.positions['rose-0'].y,s.ctx.head.y+22);
 assert.equal(result.state.artwork['rose-0'].height,s.ctx.head.height);
});
test('zoomed canvas keeps drag movement in the correct local coordinates',()=>{
 const s=setup(.72*1.2);s.send('pointerdown');s.send('pointerup',25,-20);
 assert.ok(Math.abs(s.ctx.inspect().state.positions['rose-0'].x-s.ctx.head.x-25)<1e-8);
});
test('tiny click does not change layout or create undo history',()=>{
 const s=setup();const before=s.ctx.inspect().state;s.send('pointerdown');s.send('pointerup',1,1);
 assert.equal(s.ctx.inspect().history,0);assert.equal(JSON.stringify(s.ctx.inspect().state),JSON.stringify(before));
});
for(const type of ['pointercancel','lostpointercapture','blur','resize','scroll'])test(`${type} discards preview and pending frame`,()=>{
 const s=setup();const before=JSON.stringify(s.ctx.inspect().state);s.send('pointerdown');s.send('pointermove',35,20);
 if(['blur','resize','scroll'].includes(type))s.listeners['window:'+type]();else s.send(type);
 assert.equal(s.frames.size,0);assert.equal(s.ctx.inspect().history,0);assert.equal(s.ctx.inspect().dragging,false);assert.equal(JSON.stringify(s.ctx.inspect().state),before);
});
test('edge offers bounded resistance in preview but saves a legal location',()=>{
 const s=setup();s.send('pointerdown');s.send('pointermove',1000,-1000);s.flush();
 const x=parseFloat(s.stem.style['--head-x']),y=parseFloat(s.stem.style['--head-y']);assert.ok(x>360&&x<372);assert.ok(y<95&&y>83);
 s.send('pointerup',1000,-1000);assert.equal(s.ctx.inspect().state.positions['rose-0'].x,360);assert.equal(s.ctx.inspect().state.positions['rose-0'].y,95);
});
test('a second pointer cannot move or finish the active gesture',()=>{
 const s=setup();s.send('pointerdown');s.send('pointermove',50,20,{pointerId:2});s.send('pointerup',50,20,{pointerId:2});
 assert.equal(s.ctx.inspect().dragging,true);assert.equal(s.frames.size,0);s.send('pointercancel');
});
