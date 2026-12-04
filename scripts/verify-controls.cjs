/** Regression check for navigation and the shared 1x–5x slider speed control. */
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
assert.deepEqual(limits.PLAYBACK_RATE_OPTIONS.map(option=>[option.label,option.intervalMs]), [['1x',1000],['2x',500],['3x',333],['4x',250],['5x',200]])
assert.equal(limits.DEFAULT_VISUAL_SPEED,1000)
const speedControl=compile('components/playback-speed-control.tsx',{
  '@/lib/visual-playback':limits, '@/components/ui/slider':{Slider:'Slider'}
})
for(const [value,rate,expected] of [[1000,1,1000],[500,2,500],[333,3,333],[250,4,250],[200,5,200]]) {
  let selected
  const view=speedControl.PlaybackSpeedControl({value,onChange:s=>selected=s})
  const sliders=walk(view,e=>e.type==='Slider')
  assert.equal(sliders.length,1)
  const slider=sliders[0].props
  assert.deepEqual(slider.value,[rate])
  assert.equal(slider.min,1)
  assert.equal(slider.max,5)
  slider.onValueChange([rate])
  assert.equal(selected,expected)
}
const {StepNavigator}=compile('components/step-navigator.tsx',{
  '@/lib/visual-playback':limits,
  './playback-speed-control':{PlaybackSpeedControl:'PlaybackSpeedControl'},
  '@/components/ui/button':{Button:'Button'}, '@/components/ui/slider':{Slider:'Slider'}
})
for(const [totalSteps,currentStep,isAutoPlaying] of [[1,0,false],[7,0,true],[7,3,false],[7,6,false]]) {
  let speed, jumped, toggled=false
  const view=StepNavigator({totalSteps,currentStep,isAutoPlaying,canGoNext:currentStep<totalSteps-1,canGoPrevious:currentStep>0,
    autoPlaySpeed:1000,onPlaybackSpeedChange:s=>speed=s,onGoToStep:i=>jumped=i,onTogglePlayback:()=>toggled=true,
    onNextStep(){},onPreviousStep(){},onReset(){},currentStepData:null})
  const timelines=walk(view,e=>e.type==='Slider')
  assert.equal(timelines.length,1, 'Only the step timeline remains a slider')
  const timeline=timelines[0].props
  assert.equal(timeline.disabled,totalSteps<=1)
  assert.equal(timeline.max,Math.max(1,totalSteps-1))
  timeline.onValueChange([0]);assert.equal(jumped,0)
  const rate=walk(view,e=>e.type==='PlaybackSpeedControl')[0]
  assert.ok(rate)
  assert.equal(rate.props.value,1000)
  rate.props.onChange(500);assert.equal(speed,500)
  const play=walk(view,e=>e.type==='Button'&&['Pausar reprodução automática','Reprodução automática'].includes(e.props.title))[0]
  assert.equal(play.props.disabled,!isAutoPlaying&&currentStep===totalSteps-1)
  play.props.onClick();assert.ok(toggled)
}
const main=fs.readFileSync(path.join(root,'components/b-tree-visualizer.tsx'),'utf8')
assert.match(main,/playbackSpeed=\{playbackSpeed\}/)
assert.match(main,/onPlaybackSpeedChange=\{setPlaybackSpeed\}/)
assert.match(main,/setTimeout\(\(\) => goToVisualStep\(visualIndex \+ 1\), playbackSpeed\)/)
assert.match(main,/playbackSpeed=\{presentationSpeed\} setPlaybackSpeed=\{setPresentationSpeed\}/)
assert.match(main,/requestFullscreen\(\)/)
assert.match(main,/Desenvolvido por Mara/)
const presentation=fs.readFileSync(path.join(root,'components/presentation-mode.tsx'),'utf8')
assert.match(presentation,/setInterval\(\(\) => nextStepRef\.current\(\), playbackSpeed\)/)
assert.match(presentation,/clearInterval\(interval\)/)
assert.match(presentation,/<PlaybackSpeedControl/)
assert.match(presentation,/ResizablePanelGroup direction="horizontal"/)
assert.match(presentation,/ResizableHandle withHandle/)
assert.match(presentation,/SequenceDisplay[\s\S]*?minDegree=\{minDegree\}/)
assert.doesNotMatch(presentation,/data-testid="presentation-degree"/)
const sequenceDisplay=compile('components/sequence-display.tsx',{
  '@/components/ui/card':{Card:'Card'},
  '@/components/ui/badge':{Badge:'Badge'},
  'lucide-react':{ListOrdered:'ListOrdered'},
  react:{default:{Fragment:'Fragment'}},
  'react/jsx-runtime':{jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props}),Fragment:'Fragment'},
})
const sequenceView=sequenceDisplay.SequenceDisplay({steps:[],currentStep:0,minDegree:2})
const degreeRows=walk(sequenceView,e=>e.props?.['data-testid']==='presentation-degree')
assert.equal(degreeRows.length,1)
assert.match(degreeRows[0].props.className,/text-xs/)
assert.match(degreeRows[0].props.className,/border-t/)
assert.equal(sequenceView.type,'Card','O grau deve permanecer dentro do mesmo container da sequência')
assert.doesNotMatch(degreeRows[0].props.className,/border-2|bg-primary|shadow/)
const speedView=speedControl.PlaybackSpeedControl({value:1000,onChange(){}})
const speedWrappers=walk(speedView,e=>e.type==='div'&&/min-w-\[110px\]/.test(e.props?.className??''))
assert.equal(speedWrappers.length,1)
assert.doesNotMatch(speedWrappers[0].props.className,/border|bg-muted|rounded/)

assert.match(presentation,/ArrowRight/)
assert.match(presentation,/ArrowLeft/)
assert.match(presentation,/event\.key === "Escape"/)
assert.match(presentation,/Desenvolvido por Mara/)
assert.match(presentation,/<PseudocodeDisplay/)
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
assert.match(pseudo,/Aumentar fonte do pseudocódigo/)
assert.match(pseudo,/Diminuir fonte do pseudocódigo/)
assert.match(pseudo,/fontSize: `\$\{fontSize\}px`/)
assert.doesNotMatch(pseudo,/Status da execução|TypeScript/)
assert.match(main,/isFinalStep=\{visualIndex === visualSteps.length - 1\}/)
console.log('OK: velocidades 1x–5x em slider, navegação, split view, grau mínimo, atalhos e ajuste de fonte do pseudocódigo.')
