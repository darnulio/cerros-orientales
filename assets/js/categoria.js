(async function () {
  const vista = await Mapa.crear(document.getElementById('mapa'), { cambiarModo: true });
  const selector = document.getElementById('selector');
  const caja = document.getElementById('controles');
  const pertenece = document.getElementById('pertenece');
  const pesos = Modelo.pesosIguales();
  const categorias = {};

  Modelo.ESTRUCTURA.forEach(comp => {
    const grupo = document.createElement('optgroup');
    grupo.label = comp.nombre;
    comp.categorias.forEach(c => {
      categorias[c.id] = { ...c, componente: comp };
      const o = document.createElement('option');
      o.value = c.id; o.textContent = c.nombre;
      grupo.appendChild(o);
    });
    selector.appendChild(grupo);
  });

  let pendiente = false;
  function pintar(suave) {
    pendiente = false;
    const c = categorias[selector.value];
    vista.etiqueta(c.nombre);
    vista.pintar(Modelo.mapaCategoria(c, pesos), suave === true);
    Mapa.leyenda(document.getElementById('leyenda'), c.componente.id === 'E');
  }
  function pedir() { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } }

  function armar() {
    const c = categorias[selector.value];
    pertenece.textContent = 'Hace parte de ' + c.componente.nombre.toLowerCase() + '.';
    caja.innerHTML = '';
    if (c.variables.length === 1) {
      const p = document.createElement('p');
      p.textContent = 'Esta categoría tiene una sola capa, ' + c.variables[0][1].toLowerCase() + ', así que su mapa es esa capa tal cual.';
      caja.appendChild(p);
    }
    c.variables.forEach(v => {
      if (c.variables.length === 1) return;
      const id = 'v-' + v[0];
      const div = document.createElement('div');
      div.className = 'control';
      div.innerHTML = `<div class="control-fila"><label for="${id}"></label><output for="${id}"></output></div><input id="${id}" type="range" min="0" max="10" step="1" data-grupo="${c.id}">`;
      div.querySelector('label').textContent = v[1];
      const input = div.querySelector('input'), out = div.querySelector('output');
      input.value = pesos.variables[c.id][v[0]];
      input.addEventListener('input', () => { pesos.variables[c.id][v[0]] = Number(input.value); pedir(); });
      caja.appendChild(div);
    });
    if (window.actualizarPorcentajes) window.actualizarPorcentajes();
    history.replaceState(null, '', '#' + c.id);
    pintar(true);
  }

  const inicial = location.hash.slice(1);
  if (categorias[inicial]) selector.value = inicial;
  selector.addEventListener('change', armar);
  document.getElementById('reiniciar').addEventListener('click', () => {
    const nuevos = Modelo.pesosIguales();
    Object.assign(pesos.variables, nuevos.variables);
    armar();
  });
  armar();
})();
