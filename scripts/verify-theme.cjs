const assert=require('node:assert/strict')
const fs=require('node:fs')
const {stepTone,statusTone,VISUAL_LEGEND,getHighlightedNodeIds}=require('../.verify-core/visual-semantics.js')
const css=fs.readFileSync('app/globals.css','utf8')
const color=name=>{const m=css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`,'i'));assert.ok(m, name);return m[1]}
function rgb(hex){return hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255)}
function luminance(hex){return rgb(hex).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0)}
function contrast(a,b){let x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
assert.match(css,/color-scheme:\s*light/)
for(const [fg,bg] of [['foreground','background'],['foreground','card'],['muted-foreground','card'],['primary-foreground','primary'],['destructive-foreground','destructive'],['node-text','node-fill'],['node-active-text','node-active-fill']]) {
  assert.ok(contrast(color(fg),color(bg))>=4.5,`${fg}/${bg}: ${contrast(color(fg),color(bg)).toFixed(2)}`)
}
for(const name of ['action-active','action-insert','action-search','action-restructure','action-delete','action-success']) {
  assert.ok(contrast(color(name),'#ffffff')>=4.5,`${name} não possui contraste suficiente em superfície branca`)
}
assert.ok(contrast(color('tree-edge'),color('canvas'))>=3)
assert.ok(contrast(color('node-border'),color('canvas'))>=3)
assert.ok(contrast(color('node-active-border'),color('canvas'))>=3)
assert.deepEqual(VISUAL_LEGEND.map(item=>item.tone),['neutral','active'],'A legenda dos nós deve conter apenas dois estados cromáticos.')
assert.deepEqual([...getHighlightedNodeIds(['a','b'],'insert',false)],['a','b'])
assert.deepEqual([...getHighlightedNodeIds(['a','b'],'insert',true)],[],'Ao concluir a construção, todos os nós devem voltar à cor padrão.')
assert.deepEqual([...getHighlightedNodeIds(['a'],'found',true)],['a'],'Uma busca encontrada pode destacar o nó mesmo no último passo.')
assert.deepEqual([...getHighlightedNodeIds(['a'],'complete',false)],[])
assert.deepEqual([...getHighlightedNodeIds(['a'],'not-found',false)],[])
assert.equal(stepTone('split'),'restructure');assert.equal(stepTone('merge'),'restructure');assert.equal(stepTone('insert'),'insert');assert.equal(stepTone('delete'),'delete');assert.equal(stepTone('found'),'success');assert.equal(stepTone('visit'),'active')
assert.equal(statusTone({type:'visit',algorithm:'B-TREE-SEARCH',line:2}),'search')
assert.equal(statusTone({type:'visit',algorithm:'B-TREE-INSERT-NONFULL',line:9}),'search')
assert.equal(statusTone({type:'visit',algorithm:'B-TREE-DELETE',line:2}),'search')
const treeView=fs.readFileSync('components/tree-visualization.tsx','utf8')
assert.match(treeView,/isFinalStep/)
assert.match(treeView,/getHighlightedNodeIds\(affectedNodes, currentStepData\?\.type, isFinalStep\)/)
assert.match(treeView,/var\(--node-fill\)/)
assert.match(treeView,/var\(--node-active-fill\)/)
assert.doesNotMatch(treeView,/var\(--action-(insert|search|restructure|delete|success)\).*node/)
console.log('OK: tema claro, contraste WCAG, apenas duas cores para os nós e retorno uniforme ao estado final.')
