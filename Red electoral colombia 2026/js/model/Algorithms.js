export class Algorithms {

  // Funciones de costo
  static costFunctions = {
    resistance: (edge) => 100 - edge.peso,
    inverse: (edge) => edge.peso > 0 ? 1 / edge.peso : 1000
  };

  static getCostLabel(costType) {
    return costType === 'resistance'
      ? 'Resistencia (100 − peso): a mayor % de voto/cobertura/afinidad, menor resistencia'
      : 'Inverso (1/peso): prioriza conexiones fuertes, penaliza exponencialmente las débiles';
  }

  // Dijkstra: camino más corto entre origen y destino
  static dijkstra(graph, source, target, costType = 'resistance') {
    const costFn = this.costFunctions[costType];
    const dist = new Map();
    const prev = new Map();
    const prevEdge = new Map();
    const visited = new Set();

    for (const id of graph.getAllNodeIds()) {
      dist.set(id, Infinity);
    }
    dist.set(source, 0);

    while (true) {
      let u = null, minD = Infinity;
      for (const [id, d] of dist) {
        if (!visited.has(id) && d < minD) { minD = d; u = id; }
      }
      if (u === null || u === target) break;
      visited.add(u);

      for (const { to, edge } of graph.getNeighbors(u)) {
        if (visited.has(to)) continue;
        const cost = Math.max(0.001, costFn(edge));
        const alt = dist.get(u) + cost;
        if (alt < dist.get(to)) {
          dist.set(to, alt);
          prev.set(to, u);
          prevEdge.set(to, edge);
        }
      }
    }

    if (dist.get(target) === Infinity) return null;

    const path = [];
    const edgesInPath = [];
    let current = target;
    while (current !== undefined) {
      path.unshift(current);
      if (prevEdge.has(current)) edgesInPath.unshift(prevEdge.get(current));
      current = prev.get(current);
    }

    return {
      path,
      edges: edgesInPath,
      totalCost: dist.get(target),
      intermediaries: path.slice(1, -1)
    };
  }

  // Dijkstra desde un origen a TODOS los nodos (para árbol de alcance)
  static dijkstraAll(graph, source, costType = 'resistance') {
    const costFn = this.costFunctions[costType];
    const dist = new Map();
    const prev = new Map();
    const visited = new Set();

    for (const id of graph.getAllNodeIds()) dist.set(id, Infinity);
    dist.set(source, 0);

    while (true) {
      let u = null, minD = Infinity;
      for (const [id, d] of dist) {
        if (!visited.has(id) && d < minD) { minD = d; u = id; }
      }
      if (u === null) break;
      visited.add(u);

      for (const { to, edge } of graph.getNeighbors(u)) {
        if (visited.has(to)) continue;
        const cost = Math.max(0.001, costFn(edge));
        const alt = dist.get(u) + cost;
        if (alt < dist.get(to)) {
          dist.set(to, alt);
          prev.set(to, u);
        }
      }
    }

    return { dist, prev };
  }

  // Reconstruir camino desde dijkstraAll
  static reconstructPath(prev, target) {
    const path = [];
    let current = target;
    while (current !== undefined) {
      path.unshift(current);
      current = prev.get(current);
    }
    return path;
  }

  // Betweenness centrality (aproximada con Dijkstra desde cada nodo)
  static betweennessCentrality(graph, costType = 'resistance') {
    const bc = new Map();
    const nodeIds = graph.getAllNodeIds();
    for (const id of nodeIds) bc.set(id, 0);

    for (const source of nodeIds) {
      const { prev } = this.dijkstraAll(graph, source, costType);
      for (const target of nodeIds) {
        if (target === source) continue;
        const path = this.reconstructPath(prev, target);
        if (path.length < 2 || path[0] !== source) continue;
        for (const intermediate of path.slice(1, -1)) {
          bc.set(intermediate, bc.get(intermediate) + 1);
        }
      }
    }

    // Normalizar
    const n = nodeIds.length;
    const maxPossible = (n - 1) * (n - 2);
    if (maxPossible > 0) {
      for (const [id, val] of bc) bc.set(id, val / maxPossible);
    }

    return bc;
  }

  // Componentes conexas (BFS)
  static connectedComponents(graph) {
    const visited = new Set();
    const components = [];

    for (const id of graph.getAllNodeIds()) {
      if (visited.has(id)) continue;
      const component = [];
      const queue = [id];
      visited.add(id);
      while (queue.length > 0) {
        const u = queue.shift();
        component.push(u);
        for (const { to } of graph.getNeighbors(u)) {
          if (!visited.has(to)) {
            visited.add(to);
            queue.push(to);
          }
        }
      }
      components.push(component);
    }
    return components;
  }

  // Análisis de resiliencia: eliminar nodos por betweenness progresivamente
  static resilienceAnalysis(graph, costType = 'resistance', maxSteps = 8) {
    const steps = [];
    let currentGraph = graph;
    const removed = new Set();

    // Estado inicial
    const initComponents = this.connectedComponents(currentGraph);
    steps.push({
      step: 0,
      removed: null,
      numComponents: initComponents.length,
      largestComponent: Math.max(...initComponents.map(c => c.length)),
      totalNodes: currentGraph.nodes.size
    });

    for (let i = 0; i < maxSteps; i++) {
      const bc = this.betweennessCentrality(currentGraph, costType);
      let maxNode = null, maxVal = -1;
      for (const [id, val] of bc) {
        if (val > maxVal) { maxVal = val; maxNode = id; }
      }
      if (maxNode === null) break;

      removed.add(maxNode);
      currentGraph = graph.cloneWithout(removed);
      const components = this.connectedComponents(currentGraph);

      steps.push({
        step: i + 1,
        removed: maxNode,
        removedName: graph.getNode(maxNode)?.nombre || maxNode,
        removedType: graph.getNode(maxNode)?.tipo || '',
        betweenness: maxVal,
        numComponents: components.length,
        largestComponent: components.length > 0 ? Math.max(...components.map(c => c.length)) : 0,
        totalNodes: currentGraph.nodes.size
      });

      if (components.length > 0 && Math.max(...components.map(c => c.length)) < graph.nodes.size * 0.3) break;
    }

    return steps;
  }

  // Frecuencia de intermediación: qué candidato aparece más en caminos óptimos
  static intermediaryFrequency(graph, costType = 'resistance') {
    const freq = new Map();
    const medios = graph.getNodesByType('medio').map(n => n.id);
    const deptos = graph.getNodesByType('departamento').map(n => n.id);

    for (const m of medios) {
      for (const d of deptos) {
        const result = this.dijkstra(graph, m, d, costType);
        if (!result) continue;
        for (const inter of result.intermediaries) {
          const node = graph.getNode(inter);
          if (node?.tipo === 'candidato') {
            freq.set(inter, (freq.get(inter) || 0) + 1);
          }
        }
      }
    }
    return freq;
  }
}
