"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CHARACTER_WIDTH = exports.SIBLING_GAP = exports.LEVEL_HEIGHT = exports.NODE_HEIGHT = void 0;
exports.getKeyCellWidths = getKeyCellWidths;
exports.calculateTreeLayout = calculateTreeLayout;
exports.NODE_HEIGHT = 48;
exports.LEVEL_HEIGHT = 114;
exports.SIBLING_GAP = 32;
exports.CHARACTER_WIDTH = 9;
function getKeyCellWidths(keys) {
    return keys.map(key => Math.max(46, 22 + String(key).length * exports.CHARACTER_WIDTH));
}
function calculateTreeLayout(root) {
    const ownWidths = new Map();
    const subtreeWidths = new Map();
    const cellWidths = new Map();
    const seen = new Set();
    function measure(node) {
        if (seen.has(node.id))
            throw new Error(`Nó repetido na visualização: ${node.id}`);
        seen.add(node.id);
        const cells = getKeyCellWidths(node.keys);
        const own = Math.max(50, cells.reduce((sum, value) => sum + value, 0));
        cellWidths.set(node.id, cells);
        ownWidths.set(node.id, own);
        const childrenWidth = node.children.reduce((sum, child) => sum + measure(child), 0);
        const combinedChildren = childrenWidth + Math.max(0, node.children.length - 1) * exports.SIBLING_GAP;
        const span = Math.max(own, combinedChildren);
        subtreeWidths.set(node.id, span);
        return span;
    }
    const width = measure(root);
    let maxDepth = 0;
    const nodes = [];
    const edges = [];
    function place(node, left, depth) {
        maxDepth = Math.max(depth, maxDepth);
        const span = subtreeWidths.get(node.id);
        const own = ownWidths.get(node.id);
        const cells = cellWidths.get(node.id);
        const x = left + span / 2;
        const y = depth * exports.LEVEL_HEIGHT;
        nodes.push({ node, x, y, width: own, cellWidths: cells });
        const totalChildWidth = node.children.reduce((sum, child) => sum + subtreeWidths.get(child.id), 0)
            + exports.SIBLING_GAP * Math.max(0, node.children.length - 1);
        let childLeft = left + (span - totalChildWidth) / 2;
        node.children.forEach((child, index) => {
            const childSpan = subtreeWidths.get(child.id);
            // As âncoras correspondem aos intervalos antes, entre e depois das chaves.
            const widths = cells.length ? cells : [own];
            const used = widths.slice(0, index).reduce((sum, value) => sum + value, 0);
            const anchor = index === 0
                ? widths[0] / 4
                : index === node.children.length - 1
                    ? own - widths[widths.length - 1] / 4
                    : used;
            edges.push({
                id: `${node.id}-${child.id}`,
                parentId: node.id,
                childId: child.id,
                fromX: x - own / 2 + anchor,
                fromY: y + exports.NODE_HEIGHT / 2,
                toX: childLeft + childSpan / 2,
                toY: y + exports.LEVEL_HEIGHT - exports.NODE_HEIGHT / 2,
            });
            place(child, childLeft, depth + 1);
            childLeft += childSpan + exports.SIBLING_GAP;
        });
    }
    place(root, 0, 0);
    return { nodes, edges, width, height: (maxDepth + 1) * exports.LEVEL_HEIGHT };
}
