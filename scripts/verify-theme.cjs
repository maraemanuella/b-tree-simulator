const assert=require('node:assert/strict')
const fs=require('node:fs')
const {stepTone,statusTone,VISUAL_LEGEND,toneColor}=require('../.verify-core/visual-semantics.js')
const css=fs.readFileSync('app/globals.css','utf8')
const color=name=>{const m=css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`,'i'));assert.ok(m, name);return m[1]}
function rgb(hex){return hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255)}
function luminance(hex){return rgb(hex).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0)}
function contrast(a,b){let x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
for(const [fg,bg] of [['foreground','background'],['foreground','card'],['muted-foreground','card'],['primary-foreground','primary'],['destructive-foreground','destructive'],['node-text','node-fill']]) assert.ok(contrast(color(fg),color(bg))>=4.5,`${fg}/${bg}`)
for(const tone of VISUAL_LEGEND.map(t=>t.tone).filter(t=>t!=='neutral')){
  const c=color(`action-${tone}`);assert.ok(contrast(c,color('background'))>=4.5,tone)
  assert.ok(contrast(c,color('node-fill'))>=4.5,tone)
  assert.equal(toneColor(tone),`var(--action-${tone})`)
}
assert.ok(contrast(color('tree-edge'),color('canvas'))>=3)
assert.ok(contrast(color('node-border'),color('canvas'))>=3)
assert.equal(stepTone('split'),'restructure');assert.equal(stepTone('merge'),'restructure');assert.equal(stepTone('insert'),'insert');assert.equal(stepTone('delete'),'delete');assert.equal(stepTone('found'),'success');assert.equal(stepTone('visit'),'active')
assert.equal(statusTone({type:'visit',algorithm:'B-TREE-SEARCH',line:2}),'search')
assert.equal(statusTone({type:'visit',algorithm:'B-TREE-INSERT-NONFULL',line:9}),'search')
assert.equal(statusTone({type:'visit',algorithm:'B-TREE-DELETE',line:2}),'search')
console.log('OK: cores semânticas, legenda e contraste de pares principais (texto ≥ 4,5:1; arestas/bordas ≥ 3:1).')
