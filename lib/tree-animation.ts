/** Pure visual interpolation between real snapshots. Never mutates a B-tree. */
import type { BTreeNode } from './b-tree'
import { calculateTreeLayout, NODE_HEIGHT } from './tree-layout'

type Point = { x: number; y: number }
export type VisualNode = Point & { id: string; width: number; opacity: number; dividers: number[] }
export type VisualKey = Point & { value: number; nodeId: string; width: number; opacity: number; flying: boolean }
export type VisualEdge = { id: string; parentId: string; childId: string; fromX: number; fromY: number; toX: number; toY: number; opacity: number }
export interface TreeScene {
  width: number; height: number; nodes: VisualNode[]; keys: VisualKey[]; edges: VisualEdge[]
}
const mix = (a: number, b: number, p: number) => a + (b - a) * p
const ease = (p: number) => { const t = Math.max(0, Math.min(1, p)); return t*t*(3-2*t) }

export function makeTreeScene(root: BTreeNode | null): TreeScene {
  if (!root) return {width:800,height:500,nodes:[],keys:[],edges:[]}
  const layout = calculateTreeLayout(root)
  const shift = layout.width / 2
  const nodes: VisualNode[] = [], keys: VisualKey[] = []
  for (const {node,x,y,width,cellWidths} of layout.nodes) {
    let left = x-shift-cellWidths.reduce((sum, cell) => sum + cell, 0)/2
    const dividers: number[] = []
    node.keys.forEach((value,i) => {
      const w = cellWidths[i]
      keys.push({value,nodeId:node.id,x:left+w/2,y,width:w,opacity:1,flying:false})
      left+=w
      if(i<node.keys.length-1) dividers.push(left)
    })
    nodes.push({id:node.id,x:x-shift,y,width,opacity:1,dividers})
  }
  return {width:Math.max(800,layout.width+160),height:Math.max(500,layout.height+120),nodes,keys,
    edges:layout.edges.map(e=>({...e,fromX:e.fromX-shift,toX:e.toX-shift,opacity:1}))}
}

/** Match keys by value, not array position: promotions and shifts retain identity. */
export function interpolateTreeScene(before: TreeScene, after: TreeScene, progress: number): TreeScene {
  if(progress<=0) return before
  if(progress>=1) return after
  const p=ease(progress)
  const oldNodes=new Map(before.nodes.map(n=>[n.id,n])), newNodes=new Map(after.nodes.map(n=>[n.id,n]))
  const oldKeys=new Map(before.keys.map(k=>[k.value,k])), newKeys=new Map(after.keys.map(k=>[k.value,k]))
  const oldEdges=new Map(before.edges.map(e=>[e.id,e])), newEdges=new Map(after.edges.map(e=>[e.id,e]))
  const nodes: VisualNode[]=[]
  for(const target of after.nodes) {
    const existing=oldNodes.get(target.id)
    // A split's new sibling opens out from the original full node.
    const sourceKey=after.keys.find(k=>k.nodeId===target.id && oldKeys.has(k.value))
    const source=existing ?? (sourceKey ? oldNodes.get(oldKeys.get(sourceKey.value)!.nodeId) : undefined)
    const x=mix(source?.x??target.x,target.x,p), y=mix(source?.y??target.y,target.y,p)
    const width=mix(existing?.width??Math.min(50,target.width),target.width,p)
    nodes.push({...target,x,y,width,opacity:existing?mix(existing.opacity,1,p):p,
      dividers:target.dividers.map(d=>x+(d-target.x)*width/target.width)})
  }
  for(const old of before.nodes) if(!newNodes.has(old.id)) {
    const survivingKey=before.keys.find(k=>k.nodeId===old.id && newKeys.has(k.value))
    const destination=survivingKey?newNodes.get(newKeys.get(survivingKey.value)!.nodeId):undefined
    const x=mix(old.x,destination?.x??old.x,p), y=mix(old.y,destination?.y??old.y,p)
    nodes.push({...old,x,y,opacity:old.opacity*(1-p),dividers:old.dividers.map(d=>d+x-old.x)})
  }
  const rendered=new Map(nodes.map(n=>[n.id,n]))
  const keys: VisualKey[]=[]
  for(const target of after.keys) {
    const old=oldKeys.get(target.value)
    const moved=!!old && old.nodeId!==target.nodeId
    // First open space, then slide the incoming key into that space.
    const q=old?p:ease((progress-.22)/.78)
    keys.push({...target,x:mix(old?.x??target.x,target.x,q),y:mix(old?.y??target.y-70,target.y,q),
      width:mix(old?.width??target.width,target.width,q),opacity:old?mix(old.opacity,1,p):Math.min(1,progress*4),flying:(moved||!old)&&progress<.98})
  }
  for(const old of before.keys) if(!newKeys.has(old.value)) keys.push({...old,y:old.y-45*p,opacity:old.opacity*(1-p),flying:true})
  const edges: VisualEdge[]=[]
  // Compute endpoints relative to the moving node centers so the connections stay attached.
  for(const target of after.edges) {
    const parent=rendered.get(target.parentId)!, child=rendered.get(target.childId)!
    const finalParent=newNodes.get(target.parentId)!
    const old=oldEdges.get(target.id), previousParent=oldNodes.get(target.parentId)
    const endAnchor=(target.fromX-finalParent.x)/finalParent.width
    const startAnchor=old&&previousParent?(old.fromX-previousParent.x)/previousParent.width:endAnchor
    edges.push({...target,fromX:parent.x+mix(startAnchor,endAnchor,p)*parent.width,fromY:parent.y+NODE_HEIGHT/2,
      toX:child.x,toY:child.y-NODE_HEIGHT/2,opacity:old?Math.min(mix(old.opacity,1,p),parent.opacity,child.opacity):Math.min(parent.opacity,child.opacity,p)})
  }
  for(const old of before.edges) if(!newEdges.has(old.id)) {
    const parent=rendered.get(old.parentId),child=rendered.get(old.childId),previousParent=oldNodes.get(old.parentId)
    if(parent&&child&&previousParent) edges.push({...old,fromX:parent.x+(old.fromX-previousParent.x)/previousParent.width*parent.width,
      fromY:parent.y+NODE_HEIGHT/2,toX:child.x,toY:child.y-NODE_HEIGHT/2,opacity:Math.min(old.opacity*(1-p),parent.opacity,child.opacity)})
  }
  return {width:mix(before.width,after.width,p),height:mix(before.height,after.height,p),nodes,keys,edges}
}
