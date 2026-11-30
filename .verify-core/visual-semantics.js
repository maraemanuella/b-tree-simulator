"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VISUAL_LEGEND = void 0;
exports.stepTone = stepTone;
exports.statusTone = statusTone;
exports.getHighlightedNodeIds = getHighlightedNodeIds;
/** A legenda dos nós usa somente duas cores: normal e temporariamente destacado. */
exports.VISUAL_LEGEND = [
    { tone: "neutral", label: "Nó", description: "Cor padrão da estrutura da Árvore B" },
    { tone: "active", label: "Nó em destaque", description: "Nó visitado ou movimentado durante a etapa atual" },
];
/** Tons semânticos continuam disponíveis para o histórico e os indicadores de operação. */
function stepTone(type) {
    switch (type) {
        case "visit": return "active";
        case "insert": return "insert";
        case "delete":
        case "not-found": return "delete";
        case "split":
        case "root-change":
        case "merge":
        case "replace":
        case "borrow-left":
        case "borrow-right": return "restructure";
        case "found":
        case "complete": return "success";
        default: return "neutral";
    }
}
function statusTone(step) {
    if (!step)
        return "neutral";
    if (step.type === "visit") {
        const comparisons = step.algorithm === "B-TREE-SEARCH" ? [2, 4] :
            step.algorithm === "B-TREE-INSERT-NONFULL" ? [3, 9, 15] :
                step.algorithm === "B-TREE-DELETE" ? [2] : [];
        if (comparisons.includes(step.line ?? -1))
            return "search";
    }
    return stepTone(step.type);
}
/** Decide quais nós recebem a única cor de destaque temporário. */
function getHighlightedNodeIds(affectedNodes, stepType, isFinalStep = false) {
    const terminalTypes = ["initial", "complete", "not-found"];
    const finishedMutation = isFinalStep && ["insert", "delete", "complete", "root-change"].includes(stepType ?? "");
    if (finishedMutation || !stepType || terminalTypes.includes(stepType))
        return new Set();
    return new Set(affectedNodes);
}
