"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VISUAL_MAX_SPEED = exports.VISUAL_MIN_SPEED = exports.DEFAULT_VISUAL_SPEED = void 0;
exports.getVisualSteps = getVisualSteps;
exports.getVisualIndex = getVisualIndex;
function visualDescription(step) {
    const value = step.value;
    switch (step.type) {
        case 'initial': return 'Árvore vazia.';
        case 'insert': return `Inserção de ${value}.`;
        case 'split': return `Divisão do nó: ${value} sobe para o pai.`;
        case 'delete': return `Remoção de ${value}.`;
        case 'replace': return `Substituição da chave ${value} por uma chave vizinha.`;
        case 'borrow-left': return 'Redistribuição com o irmão esquerdo.';
        case 'borrow-right': return 'Redistribuição com o irmão direito.';
        case 'merge': return `Fusão de nós com a chave ${value}.`;
        case 'root-change': return 'O filho torna-se a nova raiz.';
        case 'found': return `Chave ${value} encontrada.`;
        case 'not-found': return `Chave ${value} não encontrada.`;
        case 'complete': return 'Remoção concluída.';
        case 'visit': return 'Busca continua no próximo filho.';
    }
}
function getVisualSteps(steps) {
    return steps.flatMap((step, sourceIndex) => {
        // Keep structural transformations and operation results. For explicit searches,
        // keep only child traversals, not the individual comparisons / index updates.
        // This one insertion visit actually changes the topology: the old root moves
        // down, leaving room for the median to visibly travel up in the next frame.
        if (step.type === 'visit' && step.algorithm === 'B-TREE-INSERT' && step.line === 8) {
            return [{ sourceIndex, step: { ...step, type: 'root-change', description: 'Nova raiz criada para dividir o nó cheio.', line: undefined, variables: undefined } }];
        }
        if (step.type === 'visit' && !(step.algorithm === 'B-TREE-SEARCH' && step.line === 8))
            return [];
        // The classroom algorithm first removes the predecessor/successor and then
        // replaces the internal key. Group those two snapshots ONLY in the visual
        // view: the replacement key can then visibly travel from its original node.
        // The presentation still retains the intermediate deletion and every line.
        if (step.type === 'delete') {
            let next = sourceIndex + 1;
            while (next < steps.length && steps[next].type === 'visit')
                next++;
            if (steps[next]?.type === 'replace' && steps[next].algorithm === 'B-TREE-DELETE')
                return [];
        }
        // A failed deletion has an internal not-found and a final not-found; the latter
        // owns the operation marker and is sufficient in the normal view.
        if (step.type === 'not-found' && step.algorithm === 'B-TREE-DELETE' && !step.operation)
            return [];
        return [{ sourceIndex, step: { ...step, description: visualDescription(step), line: undefined, variables: undefined } }];
    });
}
/** Map a detailed cursor (including hidden lines) to its preceding visible frame. */
function getVisualIndex(frames, sourceIndex) {
    let lo = 0, hi = frames.length;
    while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (frames[mid].sourceIndex <= sourceIndex)
            lo = mid + 1;
        else
            hi = mid;
    }
    return Math.max(0, lo - 1);
}
exports.DEFAULT_VISUAL_SPEED = 400;
exports.VISUAL_MIN_SPEED = 200;
exports.VISUAL_MAX_SPEED = 1200;
