import { GraphView } from './GraphView.js';

export class UIView {

  static populateSelectors(graphModel) {
    const allNodes = [...graphModel.nodes.values()];
    const grouped = { medio: [], candidato: [], departamento: [], franja_demografica: [] };
    for (const n of allNodes) {
      if (grouped[n.tipo]) grouped[n.tipo].push(n);
    }

    const buildOptions = (types = null) => {
      const selected = types ? Object.fromEntries(types.map(t => [t, grouped[t] || []])) : grouped;
      return Object.entries(selected).map(([tipo, nodes]) =>
        `<optgroup label="${tipo.replace('_', ' ').toUpperCase()}">${nodes.map(n =>
          `<option value="${n.id}">${n.nombre}</option>`
        ).join('')}</optgroup>`
      ).join('');
    };

    // Selectores de camino óptimo
    const allOpts = buildOptions();
    document.getElementById('sel-origin').innerHTML = allOpts;
    document.getElementById('sel-dest').innerHTML = allOpts;
    document.getElementById('cmp-origin').innerHTML = allOpts;
    document.getElementById('cmp-dest').innerHTML = allOpts;

    // Selector de medios para árbol
    document.getElementById('tree-medio').innerHTML = buildOptions(['medio']);

    // Defaults: medio como origen, departamento como destino
    document.getElementById('sel-origin').value = 'MED_03';
    document.getElementById('sel-dest').value = 'DEP_01';
    document.getElementById('cmp-origin').value = 'MED_06';
    document.getElementById('cmp-dest').value = 'DEP_08';
  }

  static renderPathResult(result, graphModel, containerId) {
    const container = document.getElementById(containerId);
    if (!result) {
      container.innerHTML = '<p style="color:#e94560">No se encontró camino entre estos nodos.</p>';
      return;
    }

    const pathHTML = result.path.map((id, i) => {
      const node = graphModel.getNode(id);
      const color = GraphView.COLORS[node.tipo];
      return `<span class="path-node" style="background:${color}20;border:1px solid ${color};color:${color}">${node.nombre}</span>`;
    }).join('<span class="path-arrow">→</span>');

    let edgeDetails = '';
    for (let i = 0; i < result.edges.length; i++) {
      const e = result.edges[i];
      edgeDetails += `<div class="metric-row">
        <span class="metric-label">${graphModel.getNode(result.path[i]).nombre} → ${graphModel.getNode(result.path[i + 1]).nombre}</span>
        <span class="metric-value">${e.tipo} | peso: ${e.peso}%</span>
      </div>`;
    }

    container.innerHTML = `
      <p><strong>Ruta:</strong> ${pathHTML}</p>
      <div class="metric-row"><span class="metric-label">Costo total</span><span class="metric-value">${result.totalCost.toFixed(4)}</span></div>
      <div class="metric-row"><span class="metric-label">Saltos</span><span class="metric-value">${result.path.length - 1}</span></div>
      ${edgeDetails}
    `;
  }

  static renderIntermediaries(result, graphModel, containerId, bcMap) {
    const container = document.getElementById(containerId);
    if (!result || result.intermediaries.length === 0) {
      container.innerHTML = '<p style="color:#8892b0">Camino directo, sin intermediarios.</p>';
      return;
    }

    const rows = result.intermediaries.map(id => {
      const node = graphModel.getNode(id);
      const bc = bcMap?.get(id) || 0;
      return `<tr>
        <td>${node.nombre}</td>
        <td>${node.tipo}</td>
        <td>${(bc * 100).toFixed(2)}%</td>
      </tr>`;
    }).join('');

    container.innerHTML = `
      <h4>Intermediarios del camino</h4>
      <table class="ranking-table">
        <tr><th>Nodo</th><th>Tipo</th><th>Betweenness</th></tr>
        ${rows}
      </table>
    `;
  }

  static renderComparison(res1, res2, graphModel) {
    const render = (result, selector) => {
      const el = document.querySelector(`${selector} .cmp-detail`);
      if (!result) { el.innerHTML = '<p style="color:#e94560">Sin camino.</p>'; return; }
      const pathStr = result.path.map(id => graphModel.getNode(id).nombre).join(' → ');
      el.innerHTML = `
        <p><strong>Ruta:</strong> ${pathStr}</p>
        <div class="metric-row"><span class="metric-label">Costo total</span><span class="metric-value">${result.totalCost.toFixed(4)}</span></div>
        <div class="metric-row"><span class="metric-label">Saltos</span><span class="metric-value">${result.path.length - 1}</span></div>
        <div class="metric-row"><span class="metric-label">Intermediarios</span><span class="metric-value">${result.intermediaries.map(id => graphModel.getNode(id).nombre).join(', ') || 'Ninguno'}</span></div>
      `;
    };

    render(res1, '#cmp-resistance');
    render(res2, '#cmp-inverse');

    const analysis = document.getElementById('cmp-analysis');
    const same = res1 && res2 && JSON.stringify(res1.path) === JSON.stringify(res2.path);
    analysis.innerHTML = `
      <h4 style="margin-top:0.8rem">Análisis</h4>
      <p>${same
        ? '✅ Ambos criterios producen el <strong>mismo camino</strong>, lo que indica que la ruta es robusta independientemente de cómo se mida el costo.'
        : '⚠️ Los criterios producen <strong>caminos diferentes</strong>. El criterio de <em>resistencia</em> penaliza linealmente las conexiones débiles (ideal para modelar barreras de acceso), mientras que el <em>inverso</em> penaliza exponencialmente (mejor para modelar la probabilidad de que un mensaje se transmita efectivamente).'
      }</p>
      <p style="margin-top:0.5rem;color:#8892b0">El criterio de <strong>resistencia</strong> es más realista para influencia electoral porque refleja que un medio con 60% de cobertura tiene solo un 40% de "resistencia" al paso del mensaje, modelando barreras de acceso de forma proporcional.</p>
    `;
  }

  static renderTree(treeData, graphModel) {
    const detail = document.getElementById('tree-detail');
    const ranking = document.getElementById('tree-ranking');

    const deptos = treeData.departments.sort((a, b) => a.cost - b.cost);
    const maxCost = deptos[deptos.length - 1]?.cost || 1;

    const rows = deptos.map((d, i) => {
      const pct = (d.cost / maxCost * 100).toFixed(0);
      const color = d.cost < maxCost * 0.33 ? '#64ffda' : d.cost < maxCost * 0.66 ? '#f5a623' : '#e94560';
      return `<tr>
        <td>${i + 1}</td>
        <td>${graphModel.getNode(d.id).nombre}</td>
        <td>${d.cost.toFixed(2)}</td>
        <td>${d.intermediaries.map(id => graphModel.getNode(id).nombre).join(' → ') || 'Directo'}</td>
        <td><div class="bar-container"><div class="bar-fill" style="width:${pct}%;background:${color}"></div></div></td>
      </tr>`;
    }).join('');

    detail.innerHTML = `
      <h4>Árbol de rutas más cortas desde ${graphModel.getNode(treeData.source).nombre}</h4>
      <div class="metric-row"><span class="metric-label">Departamentos alcanzables</span><span class="metric-value">${deptos.length} / ${graphModel.getNodesByType('departamento').length}</span></div>
      <div class="metric-row"><span class="metric-label">Más accesible</span><span class="metric-value">${graphModel.getNode(deptos[0]?.id).nombre} (costo: ${deptos[0]?.cost.toFixed(2)})</span></div>
      <div class="metric-row"><span class="metric-label">Menos accesible</span><span class="metric-value">${graphModel.getNode(deptos[deptos.length - 1]?.id).nombre} (costo: ${deptos[deptos.length - 1]?.cost.toFixed(2)})</span></div>
    `;

    ranking.innerHTML = `
      <h4 style="margin-top:0.8rem">Ranking de accesibilidad</h4>
      <table class="ranking-table">
        <tr><th>#</th><th>Departamento</th><th>Costo</th><th>Ruta (intermediarios)</th><th>Dificultad</th></tr>
        ${rows}
      </table>
      <h4 style="margin-top:0.8rem">Candidatos amplificadores</h4>
      <p style="color:#8892b0">${treeData.amplifiers.map(a =>
        `<strong style="color:#e94560">${graphModel.getNode(a.id).nombre}</strong>: aparece en ${a.count} rutas`
      ).join(' | ')}</p>
    `;
  }

  static renderResilience(steps, graphModel) {
    const container = document.getElementById('resilience-detail');
    const initialNodes = steps[0].totalNodes;

    const stepsHTML = steps.map(s => {
      if (s.step === 0) {
        return `<div class="resilience-step">
          <strong>Estado inicial:</strong> ${s.totalNodes} nodos, <span class="components">${s.numComponents} componente(s)</span>, mayor componente: ${s.largestComponent} nodos
        </div>`;
      }
      const pct = (s.largestComponent / initialNodes * 100).toFixed(1);
      return `<div class="resilience-step">
        <strong>Paso ${s.step}:</strong> Se elimina <span class="removed">${s.removedName}</span> (${s.removedType}, betweenness: ${(s.betweenness * 100).toFixed(2)}%)
        → <span class="components">${s.numComponents} componente(s)</span>, mayor: ${s.largestComponent} nodos (${pct}%)
        <div class="bar-container" style="margin-top:0.3rem"><div class="bar-fill" style="width:${pct}%;background:${pct > 60 ? '#64ffda' : pct > 30 ? '#f5a623' : '#e94560'}"></div></div>
      </div>`;
    }).join('');

    const critical = steps.find(s => s.step > 0);
    container.innerHTML = `
      <h4>Simulación de resiliencia — Eliminación progresiva por betweenness</h4>
      ${stepsHTML}
      <div style="margin-top:0.8rem;padding:0.6rem;background:rgba(233,69,96,0.1);border-radius:6px">
        <strong style="color:#e94560">Nodo más crítico:</strong> ${critical?.removedName || 'N/A'} (${critical?.removedType || ''})
        <p style="color:#8892b0;margin-top:0.3rem">Este es el actor cuya eliminación causa mayor impacto en la conectividad de la red. Sin este nodo, los mensajes de campaña pierden su ruta más eficiente hacia múltiples departamentos.</p>
      </div>
    `;
  }

  static renderGraphInfo(graphModel) {
    const container = document.getElementById('graph-info');
    const tipos = {};
    for (const n of graphModel.nodes.values()) {
      tipos[n.tipo] = (tipos[n.tipo] || 0) + 1;
    }
    const tiposAristas = {};
    for (const e of graphModel.edges) {
      tiposAristas[e.tipo] = (tiposAristas[e.tipo] || 0) + 1;
    }

    container.innerHTML = `
      <h3>Justificación formal del grafo</h3>
      <p><strong>Nodos (${graphModel.nodes.size}):</strong> Representan los actores de la red electoral — candidatos que compiten, departamentos donde se vota, medios que transmiten mensajes y franjas demográficas que reciben esos mensajes.</p>
      <p>${Object.entries(tipos).map(([t, c]) => `• ${t.replace('_', ' ')}: ${c}`).join('<br>')}</p>

      <h3>Aristas (${graphModel.edges.length})</h3>
      <p><strong>Representan conexiones de influencia:</strong> el porcentaje de voto, cobertura mediática, alcance territorial y afinidad demográfica. Son los canales por donde fluye la influencia electoral.</p>
      <p>${Object.entries(tiposAristas).map(([t, c]) => `• ${t}: ${c} aristas`).join('<br>')}</p>

      <h3>Definición de costo</h3>
      <p><strong>Resistencia (100 − peso):</strong> Si un candidato tiene 60% de votos en un departamento, la "resistencia" de esa conexión es 40. A mayor afinidad/cobertura/voto, menor resistencia al paso del mensaje. Esto modela que un mensaje fluye más fácilmente por conexiones fuertes.</p>
      <p><strong>Inverso (1/peso):</strong> Penaliza exponencialmente las conexiones débiles. Un peso de 50% da costo 0.02, pero un peso de 5% da costo 0.20 (10x más). Modela la probabilidad de transmisión efectiva del mensaje.</p>

      <h3>¿Por qué tiene sentido?</h3>
      <p>En una campaña, un mensaje de Semana (derecha) llega fácilmente a Paloma Valencia (88.7% cobertura favorable = resistencia 11.3), y de ella a Antioquia (58.6% votos = resistencia 41.4). El camino total tiene costo 52.7, mucho menor que intentar llegar por un candidato con baja cobertura. Esto refleja cómo la afinidad ideológica y territorial crea "autopistas" de influencia.</p>
    `;
  }

  static setupTabs() {
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.panel').forEach(p => { p.classList.remove('active'); p.style.removeProperty('display'); });
        tab.classList.add('active');
        const panel = document.getElementById(tab.dataset.tab);
        panel.classList.add('active');
      });
    });
  }

  static show(id) {
    document.getElementById(id).classList.remove('hidden');
  }
}
