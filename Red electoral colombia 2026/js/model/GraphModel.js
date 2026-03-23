export class GraphModel {
  constructor() {
    this.nodes = new Map();
    this.edges = [];
    this.adjacency = new Map();
  }

  async load() {
    const [nodesText, edgesText] = await Promise.all([
      fetch('electoral_nodos.csv').then(r => r.text()),
      fetch('electoral_aristas.csv').then(r => r.text())
    ]);
    this._parseNodes(nodesText);
    this._parseEdges(edgesText);
    this._buildAdjacency();
  }

  _parseCSV(text) {
    const lines = text.trim().split('\n').map(l => l.replace(/\r/g, ''));
    const headers = this._splitCSVLine(lines[0]);
    return lines.slice(1).map(line => {
      const vals = this._splitCSVLine(line);
      const obj = {};
      headers.forEach((h, i) => obj[h.trim()] = (vals[i] || '').trim());
      return obj;
    });
  }

  _splitCSVLine(line) {
    const result = [];
    let current = '', inQuotes = false;
    for (const ch of line) {
      if (ch === '"') { inQuotes = !inQuotes; }
      else if (ch === ',' && !inQuotes) { result.push(current); current = ''; }
      else { current += ch; }
    }
    result.push(current);
    return result;
  }

  _parseNodes(text) {
    for (const row of this._parseCSV(text)) {
      this.nodes.set(row.node_id, {
        id: row.node_id,
        nombre: row.nombre,
        tipo: row.tipo,
        subtipo: row.subtipo,
        atributo_1: row.atributo_1,
        atributo_1_label: row.atributo_1_label,
        atributo_2: row.atributo_2,
        atributo_2_label: row.atributo_2_label,
        atributo_3: row.atributo_3,
        atributo_3_label: row.atributo_3_label,
        region: row.region
      });
    }
  }

  _parseEdges(text) {
    for (const row of this._parseCSV(text)) {
      this.edges.push({
        id: row.edge_id,
        origen: row.origen,
        destino: row.destino,
        tipo: row.tipo_arista,
        peso: parseFloat(row.peso) || 0,
        votos: parseInt(row.votos_estimados) || 0,
        afinidad: parseInt(row.afinidad_bloque) || 0,
        fuente: row.fuente_dato,
        nota: row.nota
      });
    }
  }

  _buildAdjacency() {
    this.adjacency.clear();
    for (const n of this.nodes.keys()) {
      this.adjacency.set(n, []);
    }
    for (const e of this.edges) {
      // Grafo no dirigido para permitir recorridos en ambas direcciones
      if (this.adjacency.has(e.origen)) {
        this.adjacency.get(e.origen).push({ to: e.destino, edge: e });
      }
      if (this.adjacency.has(e.destino)) {
        this.adjacency.get(e.destino).push({ to: e.origen, edge: e });
      }
    }
  }

  getNodesByType(tipo) {
    return [...this.nodes.values()].filter(n => n.tipo === tipo);
  }

  getNode(id) {
    return this.nodes.get(id);
  }

  getNeighbors(nodeId) {
    return this.adjacency.get(nodeId) || [];
  }

  getAllNodeIds() {
    return [...this.nodes.keys()];
  }

  // Crear copia del grafo sin ciertos nodos (para resiliencia)
  cloneWithout(excludeIds) {
    const clone = new GraphModel();
    for (const [id, node] of this.nodes) {
      if (!excludeIds.has(id)) clone.nodes.set(id, { ...node });
    }
    clone.edges = this.edges.filter(e => !excludeIds.has(e.origen) && !excludeIds.has(e.destino));
    clone._buildAdjacency();
    return clone;
  }
}
