# 🗳️ Red Electoral Colombia 2026 — Alcance e Influencia

Aplicación web interactiva que modela la red de influencia electoral de Colombia para las elecciones de 2026 mediante **teoría de grafos**. Permite analizar cómo fluyen los mensajes de campaña desde medios de comunicación y candidatos hasta los votantes en cada departamento.

## 📌 ¿Qué hace el programa?

El programa construye un **grafo ponderado no dirigido** con 60 nodos y 404 aristas que representa las relaciones de influencia entre actores electorales. A partir de este grafo, ofrece 5 funcionalidades principales organizadas en pestañas:

### 1. 🔍 Camino Óptimo (Dijkstra)
Calcula la **ruta de menor costo** entre dos nodos cualesquiera usando el algoritmo de Dijkstra. Por ejemplo: ¿cuál es el camino más eficiente para que un mensaje de *Revista Semana* llegue a los votantes de *Antioquia*?

- Se puede elegir entre dos criterios de costo:
  - **Resistencia (100 − peso):** a mayor afinidad/cobertura/voto, menor resistencia. Modela barreras de acceso de forma lineal.
  - **Inverso (1/peso):** penaliza exponencialmente las conexiones débiles. Modela la probabilidad de transmisión efectiva.
- Muestra la ruta completa, el costo total, los saltos y los **intermediarios** con su centralidad de intermediación (betweenness centrality).

### 2. ⚖️ Comparar Criterios
Ejecuta Dijkstra con **ambos criterios de costo** simultáneamente entre el mismo par de nodos y compara los resultados. Permite ver si la ruta óptima cambia según el criterio, lo que indica qué tan robusta es la conexión.

### 3. 🌳 Árbol de Alcance (Shortest Path Tree)
Dado un **medio de comunicación** como origen, genera el árbol de rutas más cortas hacia todos los departamentos. Muestra:
- Ranking de departamentos por accesibilidad (de más fácil a más difícil de alcanzar).
- **Candidatos amplificadores:** los candidatos que aparecen como intermediarios en más rutas, es decir, los que más amplifican el alcance del medio.

### 4. 🛡️ Resiliencia
Simula la **eliminación progresiva** de los nodos con mayor centralidad de intermediación (betweenness). En cada paso:
- Calcula el betweenness de todos los nodos.
- Elimina el nodo más central.
- Mide cuántas componentes conexas se generan y el tamaño de la mayor.

Esto identifica los **actores críticos** de la red: aquellos cuya eliminación fragmenta más la conectividad.

### 5. 📊 Info del Grafo
Muestra la justificación formal del grafo: tipos de nodos, tipos de aristas, definición de los criterios de costo y por qué el modelo tiene sentido en el contexto electoral.

## 🧩 Estructura del grafo

### Nodos (60 total)
| Tipo | Cantidad | Descripción |
|------|----------|-------------|
| Candidato | 6 | Candidatos con votos reales de las consultas del 8 de marzo de 2026 |
| Departamento | 34 | 33 departamentos + exterior, con perfil DANE |
| Franja demográfica | 12 | Segmentos por edad, estrato, educación, ruralidad y etnia |
| Medio de comunicación | 8 | Medios con orientación editorial definida |

### Aristas (404 total)
| Tipo | Relación | Peso |
|------|----------|------|
| voto_candidato_departamento | Candidato → Departamento | % de votos estimados |
| cobertura_medio_candidato | Medio → Candidato | Índice de cobertura favorable (0-100) |
| alcance_medio_departamento | Medio → Departamento | % de alcance regional |
| afinidad_franja_candidato | Franja → Candidato | % de afinidad demográfica |

## 🏗️ Arquitectura del proyecto

El proyecto sigue el patrón **MVC (Modelo-Vista-Controlador)**:

```
taller 2/
├── index.html                  # Página principal
├── css/
│   └── styles.css              # Estilos (tema oscuro)
├── js/
│   ├── app.js                  # Punto de entrada (inicializa el controlador)
│   ├── controller/
│   │   └── AppController.js    # Controlador: conecta modelo, vista y eventos
│   ├── model/
│   │   ├── GraphModel.js       # Modelo: carga CSVs, estructura de datos del grafo
│   │   └── Algorithms.js       # Algoritmos: Dijkstra, betweenness, resiliencia, BFS
│   └── view/
│       ├── GraphView.js        # Vista del grafo: renderizado con vis-network
│       └── UIView.js           # Vista de la UI: paneles, tablas, selectores
├── electoral_nodos.csv         # Datos de nodos
├── electoral_aristas.csv       # Datos de aristas
└── electoral_README.json       # Metadatos del dataset
```

### Tecnologías
- **HTML/CSS/JavaScript** puro (ES6 modules, sin frameworks)
- **vis-network** (CDN) para la visualización interactiva del grafo

## 🚀 Cómo ejecutar

> ⚠️ Este proyecto usa módulos ES6 y carga archivos CSV con `fetch`, por lo que **no funciona abriendo el HTML directamente** en el navegador. Se necesita un servidor local.

### Opción 1: Live Server (VS Code)
1. Instalar la extensión [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer).
2. Clic derecho en `index.html` → "Open with Live Server".

### Opción 2: Python
```bash
cd "ruta/al/taller 2"
python -m http.server 8000
```
Abrir `http://localhost:8000` en el navegador.

### Opción 3: Node.js
```bash
cd "ruta/al/taller 2"
npx serve .
```

## 📐 Algoritmos implementados

| Algoritmo | Archivo | Uso |
|-----------|---------|-----|
| **Dijkstra** (origen-destino) | Algorithms.js | Camino óptimo entre dos nodos |
| **Dijkstra** (origen-todos) | Algorithms.js | Árbol de alcance desde un medio |
| **Betweenness Centrality** | Algorithms.js | Identificar intermediarios clave y nodos críticos |
| **BFS** (componentes conexas) | Algorithms.js | Medir fragmentación en análisis de resiliencia |
| **Eliminación progresiva** | Algorithms.js | Simulación de resiliencia de la red |

## 📊 Fuentes de datos

- **Registraduría Nacional** — Resultados consultas presidenciales 8 de marzo de 2026
- **El Tiempo / El Espectador** — Resultados legislativos por departamento
- **DANE** — Estratificación, ruralidad y etnicidad por departamento
- Datos marcados como `real_ajustado` provienen de resultados publicados; los marcados `estimado` son proyecciones basadas en patrones históricos regionales.
