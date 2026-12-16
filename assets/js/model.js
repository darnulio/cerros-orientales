/*
  Modelo de riesgo en tres niveles, con las capas reales de la tesis (celdas de 20 m).
  1. Variables a categorías: suma ponderada.
  2. Categorías a componentes: suma ponderada.
  3. Riesgo = (Amenaza × Exposición × Vulnerabilidad)^(1/3), sin pesos.
  Los pesos de cada grupo se normalizan para que sumen 1 (igual que en Weighted Sum de ArcGIS).
  Datos: data/capas.json y data/capas.bin.gz, generados con herramientas/empacar.py.
*/
(function () {
  const ESTRUCTURA = [
    { id: 'A', nombre: 'Amenaza', categorias: [
      { id: 'veg', nombre: 'Vegetación y combustible', variables: [
        ['A01', 'Tipo de combustible'], ['A02', 'Carga total de combustible'], ['A03', 'Duración del combustible'],
        ['A04', 'Retamo espinoso'], ['A05', 'Humedad de la vegetación (NDMI)']] },
      { id: 'clima', nombre: 'Clima', variables: [
        ['A06', 'Precipitación'], ['A07', 'Temperatura'], ['A08', 'Radiación solar'], ['A09', 'Velocidad del viento'], ['A10', 'Humedad']] },
      { id: 'relieve', nombre: 'Relieve', variables: [['A11', 'Pendiente'], ['A12', 'Orientación de ladera']] },
      { id: 'ignicion', nombre: 'Ignición antrópica de borde', variables: [['A13', 'Vías, caminos y senderos'], ['A16', 'Cercanía a líneas eléctricas']] },
      { id: 'historico', nombre: 'Registro histórico', variables: [['A14', 'Densidad de incendios'], ['A15', 'Área quemada']] }
    ] },
    { id: 'E', nombre: 'Exposición', categorias: [
      { id: 'poblacion', nombre: 'Población', variables: [['E01', 'Densidad poblacional']] },
      { id: 'evac', nombre: 'Equipamientos de evacuación dependiente', variables: [
        ['E02', 'Jardines infantiles'], ['E03', 'Centros educativos'], ['E04', 'Centros de salud'], ['E05', 'Hogares geriátricos']] },
      { id: 'intermitente', nombre: 'Equipamientos de ocupación intermitente', variables: [
        ['E06', 'Centros de culto'], ['E07', 'Salones comunales'], ['E08', 'Centros culturales'], ['E09', 'Función pública']] },
      { id: 'bienes', nombre: 'Bienes e infraestructura vital', variables: [
        ['E10', 'Tanques de agua'], ['E11', 'Energía'], ['E12', 'Densidad de construcciones'],
        ['E13', 'Distancia entre construcción y vegetación'], ['E14', 'Valor de los bienes'], ['E15', 'Bienes de interés cultural']] }
    ] },
    { id: 'V', nombre: 'Vulnerabilidad de borde', categorias: [
      { id: 'fisica', nombre: 'Fragilidad física del borde', variables: [
        ['V01', 'Materialidad de construcciones'], ['V02', 'Vetustez de la construcción'], ['V03', 'Densidad de construcciones']] },
      { id: 'socio', nombre: 'Fragilidad socioeconómica del borde', variables: [
        ['V04', 'Ocupaciones informales'], ['V05', 'Estratificación'], ['V06', 'Barrios en legalización'],
        ['V07', 'Índice de pobreza multidimensional (IPM)'], ['V08', 'Población sensible'],
        ['V09', 'Tratamiento de Mejoramiento Integral'], ['V10', 'Franja de Adecuación']] },
      { id: 'respuesta', nombre: 'Capacidad de respuesta', variables: [
        ['V11', 'Tiempo de respuesta'], ['V12', 'Hidrantes'], ['V13', 'Hidrología (fuentes de abastecimiento)'], ['V19', 'Sitios de resguardo']] },
      { id: 'acceso', nombre: 'Accesibilidad para la emergencia', variables: [
        ['V14', 'Ancho de vía'], ['V15', 'Estado de la calzada'], ['V16', 'Callejones cerrados'], ['V17', 'Andenes'], ['V18', 'Pendiente']] }
    ] }
  ];

  let grid = null;
  const capas = {};
  const NOMBRES = {};
  ESTRUCTURA.forEach(c => c.categorias.forEach(k => k.variables.forEach(v => { NOMBRES[v[0]] = v[1]; })));

  async function descomprimir(resp) {
    if (!('DecompressionStream' in window)) throw new Error('sin-descompresion');
    const flujo = resp.body.pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(flujo).arrayBuffer());
  }

  async function cargar(base) {
    if (grid) return grid;
    const b = base || '';
    const [meta, crudo] = await Promise.all([
      fetch(b + 'data/capas.json?v=1').then(r => r.json()),
      fetch(b + 'data/capas.bin.gz?v=1').then(descomprimir)
    ]);
    const n = meta.nx * meta.ny, bytesMascara = Math.ceil(n / 8);
    const mask = new Uint8Array(n), indices = new Uint32Array(meta.validas), posicion = new Int32Array(n).fill(-1);
    let k = 0;
    for (let i = 0; i < n; i++) {
      if (crudo[i >> 3] & (128 >> (i & 7))) { mask[i] = 1; posicion[i] = k; indices[k++] = i; }
    }
    let p = bytesMascara;
    meta.capas.forEach(id => { capas[id] = crudo.subarray(p, p + meta.validas); p += meta.validas; });
    grid = { ...meta, mask, indices, posicion };
    return grid;
  }

  function pesosIguales() {
    const p = { variables: {}, categorias: {} };
    ESTRUCTURA.forEach(c => c.categorias.forEach(k => {
      p.categorias[k.id] = 5;
      p.variables[k.id] = {};
      k.variables.forEach(v => { p.variables[k.id][v[0]] = 5; });
    }));
    return p;
  }

  // Convierte los valores de los deslizadores (0 a 10) en pesos que suman 1.
  function normalizar(obj) {
    const claves = Object.keys(obj);
    const total = claves.reduce((a, k) => a + obj[k], 0);
    const out = {};
    claves.forEach(k => { out[k] = total > 0 ? obj[k] / total : 1 / claves.length; });
    return out;
  }

  // Suma ponderada de capas: valores = { id: peso sin normalizar }.
  function sumaPonderada(valores) {
    const w = normalizar(valores);
    const out = new Float32Array(grid.validas);
    Object.keys(w).forEach(id => {
      const wi = w[id], capa = capas[id];
      if (!wi) return;
      for (let k = 0; k < out.length; k++) out[k] += wi * capa[k];
    });
    return out;
  }

  // Se guardan los mapas de categoría para recalcular solo lo que cambia.
  const memoria = new Map();
  function mapaCategoria(cat, pesos) {
    const firma = cat.id + JSON.stringify(pesos.variables[cat.id]);
    if (memoria.has(cat.id) && memoria.get(cat.id).firma === firma) return memoria.get(cat.id).mapa;
    const mapa = sumaPonderada(pesos.variables[cat.id]);
    memoria.set(cat.id, { firma, mapa });
    return mapa;
  }

  function mapaComponente(comp, pesos) {
    const sub = {};
    comp.categorias.forEach(c => { sub[c.id] = pesos.categorias[c.id]; });
    const w = normalizar(sub);
    const out = new Float32Array(grid.validas);
    comp.categorias.forEach(c => {
      if (!w[c.id]) return;
      const m = mapaCategoria(c, pesos), wi = w[c.id];
      for (let k = 0; k < out.length; k++) out[k] += wi * m[k];
    });
    return out;
  }

  function calcular(pesos) {
    const [A, E, V] = ESTRUCTURA.map(c => mapaComponente(c, pesos));
    const R = new Float32Array(A.length);
    for (let k = 0; k < R.length; k++) R[k] = Math.cbrt(A[k] * E[k] * V[k]);
    return { A, E, V, R };
  }

  window.Modelo = {
    ESTRUCTURA, NOMBRES, cargar, calcular, mapaCategoria, mapaComponente, sumaPonderada, normalizar, pesosIguales,
    capa: id => capas[id], get grid() { return grid; }
  };
})();
