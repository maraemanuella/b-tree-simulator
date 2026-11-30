/** Regression check of the JSX control contract using lightweight component stubs.
 * Not a substitute for mounting React/Radix in a real browser. */
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const root = path.join(__dirname, '..')
function compile(file, imports) {
  const source = fs.readFileSync(path.join(root, file), 'utf8')
  const js = ts.transpileModule(source, {compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
  const mod={exports:{}}
  const element=(type,props)=>({type,props})
  const fakeRequire=(name)=>{
    if(name==='react/jsx-runtime') return {jsx:element,jsxs:element}
    if(name in imports) return imports[name]
    if(name==='lucide-react') return new Proxy({}, {get:(_,name)=>name})
    throw new Error(`Unexpected import ${name}`)
  }
  new Function('require','module','exports',js)(fakeRequire,mod,mod.exports)
  return mod.exports
}
function walk(element, predicate) {
  if (!element || typeof element!=='object') return []
  if (Array.isArray(element)) return element.flatMap(child=>walk(child,predicate))
  return [...(predicate(element)?[element]:[]),...walk(element.props?.children,predicate)]
}
const limits=compile('lib/visual-playback.ts',{})
const {StepNavigator}=compile('components/step-navigator.tsx',{
  '@/lib/visual-playback':limits, '@/components/ui/button':{Button:'Button'}, '@/components/ui/slider':{Slider:'Slider'}
})
for(const [totalSteps,currentStep,isAutoPlaying] of [[1,0,false],[7,0,true],[7,3,false],[7,6,false]]) {
  let speed, jumped, toggled=false
  const view=StepNavigator({totalSteps,currentStep,isAutoPlaying,canGoNext:currentStep<totalSteps-1,canGoPrevious:currentStep>0,
    autoPlaySpeed:400,onPlaybackSpeedChange:s=>speed=s,onGoToStep:i=>jumped=i,onTogglePlayback:()=>toggled=true,
    onNextStep(){},onPreviousStep(){},onReset(){},currentStepData:null})
  const controls=walk(view,e=>e.type==='Slider')
  assert.equal(controls.length,2, 'speed always present including empty, paused and finished')
  const [timeline,slider]=controls.map(e=>e.props)
  assert.equal(timeline.disabled,totalSteps<=1)
  assert.equal(timeline.max,Math.max(1,totalSteps-1))
  assert.equal(slider.min,limits.VISUAL_MIN_SPEED);assert.equal(slider.max,limits.VISUAL_MAX_SPEED)
  assert.equal(slider.value[0],400);assert.equal(slider.inverted,true);assert.ok(slider.thumbLabel)
  slider.onValueChange([800]);assert.equal(speed,800)
  timeline.onValueChange([0]);assert.equal(jumped,0)
  const play=walk(view,e=>e.type==='Button'&&['Pausar reprodução automática','Reprodução automática'].includes(e.props.title))[0]
  assert.equal(play.props.disabled,!isAutoPlaying&&currentStep===totalSteps-1)
  play.props.onClick();assert.ok(toggled)
}
const main=fs.readFileSync(path.join(root,'components/b-tree-visualizer.tsx'),'utf8')
assert.match(main,/playbackSpeed=\{playbackSpeed\}/)
assert.match(main,/onPlaybackSpeedChange=\{setPlaybackSpeed\}/)
assert.match(main,/setTimeout\(\(\) => goToVisualStep\(visualIndex \+ 1\), playbackSpeed\)/)
assert.match(main,/playbackSpeed=\{presentationSpeed\} setPlaybackSpeed=\{setPresentationSpeed\}/)
assert.match(main,/detailed=\{false\}/)
const presentation=fs.readFileSync(path.join(root,'components/presentation-mode.tsx'),'utf8')
assert.match(presentation,/setInterval\(\(\) => nextStepRef\.current\(\), playbackSpeed\)/)
assert.match(presentation,/clearInterval\(interval\)/)
assert.doesNotMatch(presentation,/<Slider[^>]*\binverted\b[^>]*thumbLabel="Intervalo da apresentação/)
assert.match(presentation,/onValueChange=\{\(\[speed\]\) => setPlaybackSpeed\(speed\)\}/)
assert.match(presentation,/min=\{200\} max=\{3000\}/)
assert.match(presentation,/<PseudocodeDisplay/)
assert.match(presentation,/xl:flex-row/)
assert.match(presentation,/SequenceDisplay[\s\S]*?PseudocodeDisplay/)
assert.match(presentation,/executedLines=\{executedLines\}/)
const treeView=fs.readFileSync(path.join(root,'components/tree-visualization.tsx'),'utf8')
assert.match(treeView,/onPointerDown=\{onPointerDown\}/)
assert.match(treeView,/onPointerMove=\{onPointerMove\}/)
assert.match(treeView,/setPointerCapture\(event.pointerId\)/)
assert.match(treeView,/touch-none/)
const pseudo=fs.readFileSync(path.join(root,'components/pseudocode-display.tsx'),'utf8')
assert.match(pseudo,/pseudocode-line-active/)
assert.match(pseudo,/pseudocode-line-executed/)
assert.doesNotMatch(pseudo,/Status da execução|TypeScript/)
assert.match(main,/isFinalStep=\{visualIndex === visualSteps.length - 1\}/)
console.log('OK: controle de velocidade, navegação, layout compacto da apresentação, pseudocódigo enxuto e pan/zoom por Pointer Events. Verificação JSX com stubs, sem navegador.')
