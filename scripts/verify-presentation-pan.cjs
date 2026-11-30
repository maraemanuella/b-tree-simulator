/**
 * Interaction regressions for the tree canvas without installing React/Next.
 * Runs the actual TSX component with deterministic React/JSX stand-ins.
 * Left dragging in presentation follows the reference simulator with global mouse listeners.
 * These tests verify handlers/state; they are NOT a browser end-to-end test.
 */
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const base = path.join(__dirname, '..')
const source = fs.readFileSync(path.join(base, 'components/tree-visualization.tsx'), 'utf8')
const presentation = fs.readFileSync(path.join(base, 'components/presentation-mode.tsx'), 'utf8')
assert.match(presentation, /<TreeVisualization[\s\S]*?presentationMousePan[\s\S]*?\/>/, 'Presentation must enable mouse pan')

const compiled = ts.transpileModule(source, { compilerOptions: {
  jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
}}).outputText
const jsx = (type, props) => ({ type, props })

function walk(element, predicate) {
  if (!element || typeof element !== 'object') return []
  if (Array.isArray(element)) return element.flatMap(item => walk(item, predicate))
  return [...(predicate(element) ? [element] : []), ...walk(element.props?.children, predicate)]
}

function createMountedView(presentationMousePan) {
  const listeners = new Map()
  const windowStub = {
    addEventListener(name, handler) {
      if (!listeners.has(name)) listeners.set(name, new Set())
      listeners.get(name).add(handler)
    },
    removeEventListener(name, handler) { listeners.get(name)?.delete(handler) },
    dispatch(name, event = {}) { for (const fn of [...(listeners.get(name) ?? [])]) fn(event) },
  }
  let slots = [], hook = 0
  const react = {
    useState(initial) {
      const index = hook++
      if (!(index in slots)) slots[index] = initial
      return [slots[index], next => { slots[index] = typeof next === 'function' ? next(slots[index]) : next }]
    },
    useRef(value) {
      const index = hook++
      if (!(index in slots)) slots[index] = { current: value }
      return slots[index]
    },
    useEffect(fn, deps) {
      const index = hook++
      const last = slots[index]
      if (last && deps?.length === last.deps?.length && deps.every((dep, i) => dep === last.deps[i])) return
      last?.cleanup?.()
      const cleanup = fn()
      slots[index] = { deps, cleanup }
    },
  }
  const imports = {
    react,
    'react/jsx-runtime': { jsx, jsxs: jsx },
    '@/components/ui/button': { Button: 'Button' },
    './step-navigator': { StepNavigator: 'StepNavigator' },
    '@/lib/tree-layout': { NODE_HEIGHT: 42 },
    '@/hooks/use-tree-animation': { useTreeAnimation: () => ({width:320,height:250,nodes:[],edges:[],keys:[]}) },
    '@/lib/visual-semantics': {VISUAL_LEGEND:[],getHighlightedNodeIds:()=>new Set(),statusTone:()=> 'neutral'},
  }
  const mod = { exports: {} }
  new Function('require', 'module', 'exports', compiled)((name) => {
    if (name === 'lucide-react') return new Proxy({}, { get: (_, prop) => prop })
    assert.ok(name in imports, `Unexpected import: ${name}`)
    return imports[name]
  }, mod, mod.exports)

  function render() {
    hook = 0
    const oldWindow = global.window
    global.window = windowStub
    let result
    try {
      result = mod.exports.TreeVisualization({
        tree:{leaf:true,keys:[10],children:[],id:'test'},presentationMousePan,showNavigator:false,
      })
    } finally { global.window = oldWindow }
    const canvas = walk(result, el => el.props?.onPointerDown)[0]
    const svg = walk(result, el => el.type === 'svg')[0]
    assert.ok(canvas, 'Canvas with pointer handlers')
    assert.ok(svg, 'Tree SVG')
    return {canvas, svg, all:result}
  }
  return {render, windowStub}
}

function pointer(id, button, currentTarget, x, y) {
  let prevented = false
  return {
    pointerType:'mouse', pointerId:id, button, clientX:x, clientY:y, currentTarget,
    target:{closest:()=>null}, preventDefault(){prevented=true},get prevented(){return prevented},
  }
}
function mouse(button, x, y, buttons = button === 2 ? 2 : 1) {
  let prevented = false
  return {
    button, buttons, clientX:x, clientY:y, target:{closest:()=>null},
    preventDefault(){prevented=true}, get prevented(){return prevented},
  }
}
function svgTransform(instance) { return instance.render().svg.props.style.transform }

function leftMouseDragInPresentation() {
  const instance = createMountedView(true)
  const original = instance.render()
  assert.equal(svgTransform(instance), 'translate(0px, 0px) scale(1)')
  // The presentation must not capture pointer events for a mouse: the
  // original Red-Black reference uses MouseDown/MouseMove instead.
  let captured = false
  const captureTarget = { setPointerCapture(){captured=true} }
  original.canvas.props.onPointerDown(pointer(8,0,captureTarget,100,100))
  assert.equal(captured, false, 'Presentation must not capture mouse pointer events')

  const down=mouse(0,100,100)
  original.canvas.props.onMouseDown(down)
  assert.equal(down.prevented,true,'Left mouse down must start dragging')

  const move=mouse(0,155,72)
  instance.windowStub.dispatch('mousemove', move)
  assert.equal(move.prevented,true)
  assert.equal(svgTransform(instance),'translate(55px, -28px) scale(1)','Left drag must move the SVG')
  // Movement continues when cursor leaves the tree canvas.
  instance.windowStub.dispatch('mousemove',mouse(0,190,60))
  assert.equal(svgTransform(instance),'translate(90px, -40px) scale(1)')
  instance.windowStub.dispatch('mouseup',mouse(0,190,60,0))
  instance.windowStub.dispatch('mousemove',mouse(0,250,120,0))
  assert.equal(svgTransform(instance),'translate(90px, -40px) scale(1)','Must stop on mouseup')
  // After releasing, another drag is allowed from the new offset.
  instance.render().canvas.props.onMouseDown(mouse(0,300,100))
  instance.windowStub.dispatch('mousemove',mouse(0,320,135))
  assert.equal(svgTransform(instance),'translate(110px, -5px) scale(1)')
  instance.windowStub.dispatch('blur')
  instance.windowStub.dispatch('mousemove',mouse(0,390,135))
  assert.equal(svgTransform(instance),'translate(110px, -5px) scale(1)','Must stop on blur')

  assert.equal(original.canvas.props.onContextMenu,undefined,'Right click must keep browser default')
  assert.equal(walk(instance.render().all, el => el.props?.['aria-label']?.startsWith('Mover árvore para')).length,0,'No arrow pad in presentation')
  const right=mouse(2,100,100)
  instance.render().canvas.props.onMouseDown(right)
  assert.equal(right.prevented,false,'Right-button drag is not requested')
}
function mainLeftPointerDragUnchanged() {
  const instance = createMountedView(false)
  let captured=false, released=false
  const target={
    setPointerCapture(){captured=true},
    hasPointerCapture(){return captured && !released},
    releasePointerCapture(){released=true},
  }
  const original=instance.render()
  const down=pointer(8,0,target,100,100)
  original.canvas.props.onPointerDown(down)
  assert.ok(captured && down.prevented)
  instance.render().canvas.props.onPointerMove(pointer(8,0,target,132,84))
  assert.equal(svgTransform(instance),'translate(32px, -16px) scale(1)','Main left drag must remain intact')
  instance.render().canvas.props.onPointerUp(pointer(8,0,target,132,84))
  assert.ok(released)
}
function mainCanvasDoesNotUseExtraMouseHandler() {
  const instance=createMountedView(false)
  const view=instance.render()
  const left=mouse(0,100,100)
  view.canvas.props.onMouseDown(left)
  assert.equal(left.prevented,false)
  const right=mouse(2,100,100)
  view.canvas.props.onMouseDown(right)
  assert.equal(right.prevented,false)
  assert.equal(view.canvas.props.onContextMenu,undefined)
  instance.windowStub.dispatch('mousemove',mouse(0,160,50))
  assert.equal(svgTransform(instance),'translate(0px, 0px) scale(1)','Presentation-only mouse handler must not affect main canvas')
}
leftMouseDragInPresentation()
mainLeftPointerDragUnchanged()
mainCanvasDoesNotUseExtraMouseHandler()
console.log('OK: left-button presentation drag (including outside canvas), release, blur; arrow pad removed; main-screen pointer behavior preserved.')
