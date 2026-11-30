"use strict";
/**
 * Árvore B segundo Cormen, Leiserson, Rivest e Stein (CLRS), capítulo de Árvores B.
 *
 * Modelo em memória para fins didáticos. Nas versões do livro, DISK-READ,
 * DISK-WRITE e ALLOCATE-NODE representam operações de E/S; aqui os nós
 * são objetos TypeScript. IDs e snapshots foram adicionados para animação.
 *
 * Convenção CLRS: grau mínimo t >= 2 (não confundir com "ordem m").
 * - máximo de 2t-1 chaves/nó;
 * - mínimo de t-1 chaves/nó que não seja raiz;
 * - k chaves => k+1 filhos em nó interno;
 * - folhas no mesmo nível, chaves distintas em ordem crescente.
 *
 * Decisão do simulador: chaves duplicadas não são inseridas.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.BTree = void 0;
function ensureInteger(value, label = "Chave") {
    if (!Number.isSafeInteger(value)) {
        throw new Error(`${label} deve ser um número inteiro seguro.`);
    }
}
class BTree {
    minDegree;
    root;
    steps = [];
    nodeId = 0;
    callStack = [];
    searchDepth = 1;
    /** Apenas instrumentação didática: não altera o comportamento do algoritmo. */
    withCall(algorithm, run) {
        this.callStack.push(algorithm);
        try {
            return run();
        }
        finally {
            this.callStack.pop();
        }
    }
    constructor(minDegree = 2) {
        ensureInteger(minDegree, "Grau mínimo");
        if (minDegree < 2)
            throw new Error("O grau mínimo t deve ser pelo menos 2.");
        this.minDegree = minDegree;
        this.root = this.makeNode(true);
        this.record("initial", `Árvore B vazia criada com grau mínimo t = ${minDegree}.`, [this.root.id], "B-TREE-CREATE", undefined, { line: 5 });
    }
    makeNode(leaf) {
        return { id: `b-node-${++this.nodeId}`, leaf, keys: [], children: [] };
    }
    clone(node) {
        return {
            id: node.id,
            leaf: node.leaf,
            keys: [...node.keys],
            children: node.children.map(child => this.clone(child)),
        };
    }
    record(type, description, affectedNodes, algorithm, value, metadata) {
        this.steps.push({
            id: `b-step-${this.steps.length}`,
            type, description, tree: this.clone(this.root),
            affectedNodes: [...affectedNodes], algorithm, value, ...metadata,
            callPath: algorithm === "B-TREE-SEARCH"
                ? Array(this.searchDepth).fill("B-TREE-SEARCH")
                : this.callStack.length ? [...this.callStack] : [algorithm],
        });
    }
    getRoot() { return this.clone(this.root); }
    getSteps() { return [...this.steps]; }
    getTreeAtStep(index) {
        if (!Number.isInteger(index) || index < 0 || index >= this.steps.length) {
            throw new RangeError("Passo inexistente no histórico.");
        }
        return this.clone(this.steps[index].tree);
    }
    /** B-TREE-SEARCH(x, k): encontra a chave e retorna caminho de nós visitados. */
    search(key) {
        ensureInteger(key);
        const visitedIds = [];
        let node = this.root;
        while (true) {
            visitedIds.push(node.id);
            const index = this.lowerBound(node.keys, key);
            if (index < node.keys.length && node.keys[index] === key) {
                return { found: true, nodeId: node.id, index, visitedIds };
            }
            if (node.leaf)
                return { found: false, nodeId: null, index: -1, visitedIds };
            node = node.children[index];
        }
    }
    /**
     * B-TREE-SEARCH(x, k) explicado instrução por instrução. A função search()
     * acima é a versão sem histórico; esta versão guarda cada comparação.
     * A recursão do pseudocódigo é equivalente ao laço TypeScript.
     */
    traceSearch(key) {
        ensureInteger(key);
        const visitedIds = [];
        let node = this.root;
        while (true) {
            visitedIds.push(node.id);
            this.searchDepth = visitedIds.length;
            let index = 0;
            const variables = () => ({ key, index: index + 1, nodeKeys: [...node.keys], leaf: node.leaf });
            this.record("visit", `Início da busca no nó [${node.keys.join(", ")}]: k = ${key} e i ← 1.`, [node.id], "B-TREE-SEARCH", key, { line: 1, variables: variables() });
            while (index < node.keys.length && key > node.keys[index]) {
                this.record("visit", `Comparação: ${key} > ${node.keys[index]} é verdadeira; a chave procurada fica à direita.`, [node.id], "B-TREE-SEARCH", key, { line: 2, variables: variables() });
                index++;
                this.record("visit", `Avanço do índice: i ← ${index + 1} (numeração iniciando em 1).`, [node.id], "B-TREE-SEARCH", key, { line: 3, variables: variables() });
            }
            this.record("visit", `Condição do while falsa: ${index >= node.keys.length ? "i > x.n" : `k = ${key} não é maior que ${node.keys[index]}`}.`, [node.id], "B-TREE-SEARCH", key, { line: 2, variables: variables() });
            const candidate = node.keys[index];
            const found = index < node.keys.length && candidate === key;
            const comparison = candidate === undefined
                ? `i = ${index + 1} ultrapassou as ${node.keys.length} chaves do nó.`
                : `Comparando k = ${key} com x.key[${index + 1}] = ${candidate}: ${found ? "iguais" : "diferentes"}.`;
            this.record("visit", comparison, [node.id], "B-TREE-SEARCH", key, { line: 4, variables: variables() });
            if (found) {
                this.record("found", `Encontrada: B-TREE-SEARCH retorna (x, i) = ([${node.keys.join(", ")}], ${index + 1}).`, [node.id], "B-TREE-SEARCH", key, { line: 5, variables: variables() });
                return { found: true, nodeId: node.id, index, visitedIds };
            }
            this.record("visit", `A chave não está neste nó. Verificando x.leaf = ${node.leaf ? "TRUE" : "FALSE"}.`, [node.id], "B-TREE-SEARCH", key, { line: 6, variables: variables() });
            if (node.leaf) {
                this.record("not-found", `Busca encerrada: a folha [${node.keys.join(", ")}] não contém ${key}; retorno NIL.`, [node.id], "B-TREE-SEARCH", key, { line: 7, variables: variables() });
                return { found: false, nodeId: null, index: -1, visitedIds };
            }
            this.record("visit", `Acessando o filho de índice i = ${index + 1} do nó [${node.keys.join(", ")}]. Não existe leitura física de disco nesta simulação.`, [node.id, node.children[index].id], "B-TREE-SEARCH", key, { line: 8, variables: variables() });
            this.record("visit", `Busca continua no filho ${index + 1}, cujo intervalo contém ${key}.`, [node.children[index].id], "B-TREE-SEARCH", key, { line: 9, variables: variables() });
            node = node.children[index];
        }
    }
    lowerBound(keys, key) {
        let i = 0;
        while (i < keys.length && keys[i] < key)
            i++;
        return i;
    }
    /** B-TREE-INSERT(T, k): descida top-down sempre em nó não cheio. */
    insert(key) {
        return this.withCall("B-TREE-INSERT", () => {
            ensureInteger(key);
            if (this.search(key).found)
                return false; // Sem duplicatas, não altera histórico.
            const maximum = 2 * this.minDegree - 1;
            this.record("visit", "r = T.root: selecionar a raiz atual.", [this.root.id], "B-TREE-INSERT", key, { line: 1 });
            this.record("visit", `B-TREE-INSERT: verificando se a raiz possui ${maximum} chaves (está cheia).`, [this.root.id], "B-TREE-INSERT", key, { line: 2 });
            if (this.root.keys.length === maximum) {
                // CLRS cria nova raiz vazia e divide a raiz antiga antes de descer.
                const oldRoot = this.root;
                const newRoot = this.makeNode(false);
                newRoot.children = [oldRoot];
                this.root = newRoot;
                this.record("visit", "Nova raiz s criada; s.c₁ = r. Dividir a raiz antiga cheia (linhas 3–8).", [newRoot.id, oldRoot.id], "B-TREE-INSERT", key, { line: 8 });
                this.splitChild(newRoot, 0);
                this.record("visit", "Chamar B-TREE-INSERT-NONFULL(s, k) na nova raiz.", [this.root.id], "B-TREE-INSERT", key, { line: 9 });
            }
            else {
                this.record("visit", "Raiz não cheia: chamar B-TREE-INSERT-NONFULL(r, k).", [this.root.id], "B-TREE-INSERT", key, { line: 10 });
            }
            this.insertNonFull(this.root, key);
            this.steps[this.steps.length - 1].operation = { type: "insert", value: key };
            return true;
        });
    }
    /** B-TREE-SPLIT-CHILD(x, i): o pai x não está cheio; seu filho i está. */
    splitChild(parent, index) {
        return this.withCall("B-TREE-SPLIT-CHILD", () => {
            const t = this.minDegree;
            const full = parent.children[index];
            if (full.keys.length !== 2 * t - 1)
                throw new Error("Divisão exige filho cheio.");
            this.record("visit", `y = x.cᵢ: selecionar filho cheio ${index + 1}.`, [parent.id, full.id], "B-TREE-SPLIT-CHILD", undefined, { line: 2 });
            const right = this.makeNode(full.leaf);
            const median = full.keys[t - 1];
            right.keys = full.keys.slice(t);
            full.keys = full.keys.slice(0, t - 1);
            if (!full.leaf) {
                right.children = full.children.slice(t);
                full.children = full.children.slice(0, t);
            }
            parent.keys.splice(index, 0, median);
            parent.children.splice(index + 1, 0, right);
            this.record("split", `Divisão: chave mediana ${median} promovida ao pai; formados dois nós com ${t - 1} chave(s).`, [parent.id, full.id, right.id], "B-TREE-SPLIT-CHILD", median, { line: 17 });
        });
    }
    /** B-TREE-INSERT-NONFULL(x, k): x possui menos que 2t-1 chaves. */
    insertNonFull(node, key) {
        return this.withCall("B-TREE-INSERT-NONFULL", () => {
            // i em base 1 é a posição da chave examinada; a descida segue o slide 56.
            let i = node.keys.length;
            const vars = () => ({ key, index: i, nodeKeys: [...node.keys], leaf: node.leaf });
            const log = (line, description, affected = [node.id]) => this.record("visit", description, affected, "B-TREE-INSERT-NONFULL", key, { line, variables: vars() });
            log(1, `i = x.n = ${i}.`);
            log(2, `x.leaf = ${node.leaf ? "TRUE" : "FALSE"}.`);
            while (i >= 1 && key < node.keys[i - 1]) {
                log(node.leaf ? 3 : 9, `k = ${key} < x.keyᵢ = ${node.keys[i - 1]}: continuar para a esquerda.`);
                i--;
                log(node.leaf ? 5 : 10, `i = ${i}. ${node.leaf ? "O deslocamento das chaves será efetuado na inserção." : "Continuar procurando o intervalo."}`);
            }
            log(node.leaf ? 3 : 9, "A condição do while é falsa: a posição foi localizada.");
            if (node.leaf) {
                node.keys.splice(i, 0, key);
                this.record("insert", `Inserida chave ${key} em x.key[${i + 1}]; chaves deslocadas e x.n atualizado (linhas 4, 6–7).`, [node.id], "B-TREE-INSERT-NONFULL", key, { line: 7, variables: vars() });
                return;
            }
            i++;
            log(11, `i = i + 1 = ${i}: índice do filho.`);
            log(12, `DISK-READ(x.cᵢ): acessar filho ${i} em memória.`, [node.id, node.children[i - 1].id]);
            log(13, `Filho ${i} possui ${node.children[i - 1].keys.length} chaves; máximo = ${2 * this.minDegree - 1}.`, [node.id, node.children[i - 1].id]);
            if (node.children[i - 1].keys.length === 2 * this.minDegree - 1) {
                log(14, `Dividir o filho ${i} antes de descer.`, [node.id, node.children[i - 1].id]);
                this.splitChild(node, i - 1);
                log(15, `Comparar k = ${key} com a mediana ${node.keys[i - 1]}.`);
                if (key > node.keys[i - 1]) {
                    i++;
                    log(16, `i = i + 1 = ${i}: seguir o filho direito.`);
                }
            }
            log(17, `Chamar B-TREE-INSERT-NONFULL(x.cᵢ, k) no filho ${i}.`, [node.children[i - 1].id]);
            this.insertNonFull(node.children[i - 1], key);
        });
    }
    /** B-TREE-DELETE: casos CLRS (folha, antecessor/sucessor, fusão, empréstimo). */
    delete(key) {
        return this.withCall("B-TREE-DELETE", () => {
            ensureInteger(key);
            const removed = this.deleteFromNode(this.root, key);
            if (!this.root.leaf && this.root.keys.length === 0) {
                this.root = this.root.children[0];
                this.record("root-change", "A raiz ficou vazia; seu único filho tornou-se a nova raiz.", [this.root.id], "B-TREE-DELETE", key, { line: 35 });
            }
            this.record(removed ? "complete" : "not-found", removed ? `Remoção da chave ${key} concluída.` : `Chave ${key} ausente. A descida pode ter reorganizado a árvore.`, [], "B-TREE-DELETE", key, { line: 36 });
            // Registrar inclusive tentativas sem sucesso: a descida pode ter alterado a estrutura.
            this.steps[this.steps.length - 1].operation = { type: "delete", value: key };
            return removed;
        });
    }
    deleteFromNode(node, key) {
        return this.withCall("B-TREE-DELETE", () => {
            const t = this.minDegree;
            let index = 0;
            const log = (line, description, affected = [node.id]) => this.record("visit", description, affected, "B-TREE-DELETE", key, { line, variables: { key, index: index + 1, nodeKeys: [...node.keys], leaf: node.leaf } });
            log(1, `Remoção de ${key}: i = 1 no nó [${node.keys.join(", ")}].`);
            while (index < node.keys.length && key > node.keys[index]) {
                log(2, `k = ${key} > ${node.keys[index]}.`);
                index++;
                log(3, `i = ${index + 1}.`);
            }
            const found = index < node.keys.length && node.keys[index] === key;
            log(4, `x.leaf = ${node.leaf ? "TRUE" : "FALSE"}.`);
            if (node.leaf) {
                log(5, `Caso 1: ${found ? "chave localizada na folha" : "chave ausente na folha"}.`);
                if (!found) {
                    this.record("not-found", `Caso 1: ${key} não está na folha; retornar FALSE.`, [node.id], "B-TREE-DELETE", key, { line: 8 });
                    return false;
                }
                node.keys.splice(index, 1);
                this.record("delete", `Caso 1: removida chave ${key} diretamente da folha.`, [node.id], "B-TREE-DELETE", key, { line: 6 });
                log(7, "Retornar TRUE: chave removida.");
                return true;
            }
            log(9, found ? "Caso 2: nó interno contém k." : "Caso 3: nó interno não contém k.");
            if (found) {
                const left = node.children[index];
                const right = node.children[index + 1];
                // Slide 7: quando ambos têm ≥ t chaves, escolher o sucessor.
                log(10, `Filho direito possui ${right.keys.length} chaves (t = ${t}).`, [node.id, right.id]);
                if (right.keys.length >= t) {
                    const successor = this.minKey(right);
                    log(11, `Caso 2b: sucessor k′ = ${successor}.`, [node.id, right.id]);
                    log(12, `Remover recursivamente o sucessor ${successor} antes de substituir k.`, [right.id]);
                    this.deleteFromNode(right, successor);
                    node.keys[index] = successor;
                    this.record("replace", `Caso 2b: chave ${key} substituída pelo sucessor ${successor}.`, [node.id], "B-TREE-DELETE", key, { line: 13 });
                }
                else if (left.keys.length >= t) {
                    const predecessor = this.maxKey(left);
                    log(14, `Filho esquerdo possui ${left.keys.length} chaves (t = ${t}).`, [node.id, left.id]);
                    log(15, `Caso 2a: predecessor k′ = ${predecessor}.`, [node.id, left.id]);
                    log(16, `Remover recursivamente o predecessor ${predecessor} antes de substituir k.`, [left.id]);
                    this.deleteFromNode(left, predecessor);
                    node.keys[index] = predecessor;
                    this.record("replace", `Caso 2a: chave ${key} substituída pelo predecessor ${predecessor}.`, [node.id], "B-TREE-DELETE", key, { line: 17 });
                }
                else {
                    const merged = this.mergeChildren(node, index, 19);
                    log(20, `Caso 2c: remover ${key} recursivamente do nó fundido.`, [merged.id]);
                    this.deleteFromNode(merged, key);
                }
                return true;
            }
            let child = node.children[index];
            log(23, `Caso 3: filho ${index + 1} possui ${child.keys.length} chaves.`, [node.id, child.id]);
            if (child.keys.length === t - 1) {
                if (index > 0 && node.children[index - 1].keys.length >= t) {
                    log(24, "Caso 3a: irmão imediato esquerdo pode emprestar.");
                    this.borrowFromLeft(node, index);
                }
                else if (index < node.children.length - 1 && node.children[index + 1].keys.length >= t) {
                    log(26, "Caso 3a: irmão imediato direito pode emprestar.");
                    this.borrowFromRight(node, index);
                }
                else if (index < node.children.length - 1) {
                    log(28, "Caso 3b: preferência pela fusão com o irmão direito.");
                    this.mergeChildren(node, index, 29);
                }
                else {
                    this.mergeChildren(node, index - 1, 31);
                    index--;
                    log(32, `Ajustar índice para o filho fundido: i = ${index + 1}.`);
                }
                child = node.children[index];
            }
            log(33, `Prosseguir remoção de ${key} no filho ${index + 1}, com pelo menos t chaves.`, [child.id]);
            return this.deleteFromNode(child, key);
        });
    }
    minKey(node) {
        let current = node;
        while (!current.leaf)
            current = current.children[0];
        return current.keys[0];
    }
    maxKey(node) {
        let current = node;
        while (!current.leaf)
            current = current.children[current.children.length - 1];
        return current.keys[current.keys.length - 1];
    }
    borrowFromLeft(parent, index) {
        const child = parent.children[index];
        const left = parent.children[index - 1];
        child.keys.unshift(parent.keys[index - 1]);
        parent.keys[index - 1] = left.keys.pop();
        if (!left.leaf)
            child.children.unshift(left.children.pop());
        this.record("borrow-left", "Redistribuição: filho recebeu chave do pai; pai recebeu maior chave do irmão esquerdo.", [left.id, child.id, parent.id], "B-TREE-DELETE", undefined, { line: 25 });
    }
    borrowFromRight(parent, index) {
        const child = parent.children[index];
        const right = parent.children[index + 1];
        child.keys.push(parent.keys[index]);
        parent.keys[index] = right.keys.shift();
        if (!right.leaf)
            child.children.push(right.children.shift());
        this.record("borrow-right", "Redistribuição: filho recebeu chave do pai; pai recebeu menor chave do irmão direito.", [child.id, right.id, parent.id], "B-TREE-DELETE", undefined, { line: 27 });
    }
    mergeChildren(parent, index, line) {
        const left = parent.children[index];
        const right = parent.children[index + 1];
        const separator = parent.keys.splice(index, 1)[0];
        left.keys.push(separator, ...right.keys);
        if (!left.leaf)
            left.children.push(...right.children);
        parent.children.splice(index + 1, 1);
        this.record("merge", `Fusão: irmãos unidos com a chave separadora ${separator} do pai.`, [parent.id, left.id], "B-TREE-DELETE", separator, { line });
        return left;
    }
    /** Percurso em ordem, usado para comparar com uma referência independente. */
    toArray() {
        const values = [];
        const walk = (node) => {
            for (let i = 0; i < node.keys.length; i++) {
                if (!node.leaf)
                    walk(node.children[i]);
                values.push(node.keys[i]);
            }
            if (!node.leaf)
                walk(node.children[node.keys.length]);
        };
        walk(this.root);
        return values;
    }
    /** Confere todos os invariantes, incluindo limites de intervalo dos filhos. */
    validateTree() {
        const errors = [];
        const seen = new Set();
        let keyCount = 0;
        let nodeCount = 0;
        let leafDepth = null;
        const maximum = 2 * this.minDegree - 1;
        const minimum = this.minDegree - 1;
        const visit = (node, depth, min, max, isRoot) => {
            if (seen.has(node.id)) {
                errors.push(`Nó ${node.id} visitado duas vezes (ciclo/referência repetida).`);
                return;
            }
            seen.add(node.id);
            nodeCount++;
            keyCount += node.keys.length;
            const lowerLimit = isRoot ? (node.leaf ? 0 : 1) : minimum;
            if (node.keys.length < lowerLimit || node.keys.length > maximum) {
                errors.push(`${node.id}: quantidade de chaves ${node.keys.length} fora de [${lowerLimit}, ${maximum}].`);
            }
            node.keys.forEach((value, i) => {
                if (!Number.isSafeInteger(value))
                    errors.push(`${node.id}: chave não inteira segura.`);
                if (value <= min || value >= max)
                    errors.push(`${node.id}: chave ${value} fora do intervalo (${min}, ${max}).`);
                if (i > 0 && node.keys[i - 1] >= value)
                    errors.push(`${node.id}: chaves não estritamente crescentes.`);
            });
            if (node.leaf) {
                if (node.children.length !== 0)
                    errors.push(`${node.id}: folha possui filhos.`);
                if (leafDepth === null)
                    leafDepth = depth;
                else if (leafDepth !== depth)
                    errors.push(`${node.id}: folha em nível ${depth}, esperado ${leafDepth}.`);
            }
            else {
                if (node.children.length !== node.keys.length + 1) {
                    errors.push(`${node.id}: esperado ${node.keys.length + 1} filhos, recebidos ${node.children.length}.`);
                }
                node.children.forEach((child, i) => {
                    visit(child, depth + 1, i === 0 ? min : node.keys[i - 1] ?? min, i === node.keys.length ? max : node.keys[i] ?? max, false);
                });
            }
        };
        visit(this.root, 0, -Infinity, Infinity, true);
        return { isValid: errors.length === 0, errors, keyCount, nodeCount, height: leafDepth ?? 0 };
    }
}
exports.BTree = BTree;
