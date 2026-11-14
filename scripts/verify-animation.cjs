const assert = require('node:assert/strict')
const {BTree}=require('../.verify-core/b-tree.js')
const {makeTreeScene,interpolateTreeScene}=require('../.verify-core/tree-animation.js')
const {NODE_HEIGHT}=require('../.verify-core/tree-layout.js')
const sceneFor=s=>makeTreeScene(s.tree)
let frames=0, structural=0
const cases=new Set()
for(const degree of [2,3,4,6]) {
  const tree=new BTree(degree)
  const keys=Array.from({length:70},(_,i)=>((i*37)%71)-35)
  keys.forEach(k=>tree.insert(k))
  keys.slice(0,65).forEach(k=>tree.delete(k))
  const steps=tree.getSteps()
  for(let i=1;i<steps.length;i++) {
    const before=sceneFor(steps[i-1]),after=sceneFor(steps[i])
    if(JSON.stringify(before)===JSON.stringify(after)) continue
    structural++;cases.add(steps[i].type)
    assert.deepEqual(interpolateTreeScene(before,after,0),before)
    assert.deepEqual(interpolateTreeScene(before,after,1),after)
    for(const [a,b] of [[before,after],[after,before]]) for(const p of [.1,.25,.5,.75,.95]) {
      const f=interpolateTreeScene(a,b,p)
      assert.ok(f.width>=800&&f.height>=500)
      assert.equal(new Set(f.nodes.map(n=>n.id)).size,f.nodes.length)
      assert.equal(new Set(f.keys.map(k=>k.value)).size,f.keys.length)
      const nodes=new Map(f.nodes.map(n=>[n.id,n]))
      for(const n of f.nodes) assert.ok([n.x,n.y,n.width,n.opacity,...n.dividers].every(Number.isFinite))
      for(const k of f.keys) {
        assert.ok([k.x,k.y,k.width,k.opacity].every(Number.isFinite))
        assert.ok(k.opacity>=0&&k.opacity<=1)
      }
      for(const e of f.edges) {
        const parent=nodes.get(e.parentId),child=nodes.get(e.childId)
        assert.ok(parent&&child)
        assert.ok([e.fromX,e.fromY,e.toX,e.toY,e.opacity].every(Number.isFinite))
        assert.equal(e.fromY,parent.y+NODE_HEIGHT/2)
        assert.equal(e.toY,child.y-NODE_HEIGHT/2)
        assert.equal(e.toX,child.x)
        assert.ok(e.fromX>=parent.x-parent.width/2-1e-8&&e.fromX<=parent.x+parent.width/2+1e-8)
      }
      frames++
    }
  }
}
for(const type of ['insert','split','delete','merge','borrow-left','borrow-right','replace','root-change']) assert.ok(cases.has(type),type)
// Mediana 10 sobe da raiz antiga para a nova e o 20 migra para o irmão direito.
const tree=new BTree(2);[10,20,5,6].forEach(k=>tree.insert(k))
const history=tree.getSteps(), split=history.findIndex(s=>s.type==='split')
const before=sceneFor(history[split-1]),after=sceneFor(history[split]), mid=interpolateTreeScene(before,after,.5)
const key=(s,v)=>s.keys.find(k=>k.value===v)
assert.ok(key(after,10).y<key(before,10).y)
assert.ok(key(mid,10).y<key(before,10).y&&key(mid,10).y>key(after,10).y)
assert.ok(key(mid,10).flying&&key(mid,20).flying)
assert.equal(key(after,10).flying,false)
const insert=history.findIndex(s=>s.type==='insert'&&s.value===6)
const f=interpolateTreeScene(sceneFor(history[insert-1]),sceneFor(history[insert]),.5)
assert.ok(key(f,6).flying)
assert.ok(key(f,6).y<key(sceneFor(history[insert]),6).y)
console.log(`OK: ${structural} transições estruturais e ${frames} quadros interpolados (ida e volta); promoção, entrada de chaves e arestas ancoradas.`)
