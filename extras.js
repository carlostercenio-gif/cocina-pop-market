// Extras Cocina Pop: combos, novedades, etiquetas, preparación, avisame, repetir
(() => {
const $ = id => document.getElementById(id);
const esc = t => String(t||'').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const prod = id => allProducts.find(p => p.id === id);
const wa = t => window.open('https://wa.me/?text=' + encodeURIComponent(t));
const pill = 'background:var(--accent);color:#fff;border:none;border-radius:30px;padding:9px 14px;font-weight:700;cursor:pointer';

const box = document.createElement('div'); $('grid').before(box);
let todo = false;
function franja() {
  const vis = allProducts.filter(p => p.visible !== false && (todo || (p.cat || '').toUpperCase() === currentUnit));
  const foto = (url, alt) => url ? `<img src="${url}" alt="${esc(alt)}" style="flex:1;min-width:0;height:130px;object-fit:cover">` : '';
  const card = (titulo, texto, boton, accion, fotos = '') => `<div style="width:240px;flex:none;border:1px solid var(--border);border-radius:18px;padding:12px"><div style="display:flex;gap:2px;border-radius:12px;overflow:hidden;margin-bottom:8px">${fotos}</div><small style="color:var(--accent);font-weight:700">${titulo}</small><p style="margin:6px 0 10px;font-weight:700">${texto}</p><button style="${pill}" onclick="${accion}">${boton}</button></div>`;
  const combos = vis.map(p => { const q = prod(p.comboCon); if (!q || !p.comboPre || !Math.min(getStock(p), getStock(q))) return '';
    return card('COMBO POP', `${esc(p.nom)} + ${esc(q.nom)} · $${(+p.comboPre).toLocaleString('es-AR')}`, 'Agregar', `popCombo('${p.id}')`, p.comboFoto ? foto(p.comboFoto, 'Combo') : foto(getFotos(p)[0], p.nom) + foto(getFotos(q)[0], q.nom)); });
  const nov = vis.filter(p => p.novedad).map(p => card('NOVEDAD', esc(p.nom), 'Agregar', `popAgregar('${p.id}')`, foto(getFotos(p)[0], p.nom)).replace(/<\/button><\/div>$/, `</button> <button style="${pill};background:var(--black)" onclick="popShare('${p.id}')">Compartir</button></div>`));
  box.innerHTML = `<div style="display:flex;gap:10px;padding:12px;${todo ? 'flex-wrap:wrap;justify-content:center;padding-bottom:100px' : 'overflow-x:auto'}">${combos.join('')}${nov.join('')}</div>`;
  if (todo && !combos.join('') && !nov.length) box.innerHTML = '<p style="text-align:center;padding:40px">Pronto hay combos y novedades</p>';
}
const render = renderProducts;
renderProducts = list => { todo = false; $('grid').style.display = ''; render(list); franja(); list.forEach((p, i) => {
  const el = $('grid').children[i], s = getStock(p), t = p.tag || (s > 0 && s <= 2 ? 'Últimas unidades' : '');
  if (el && t) { (el.querySelector('.card-body') || el).insertAdjacentHTML('afterbegin', `<span style="display:inline-block;margin-bottom:6px;background:var(--black);color:#fff;border-radius:20px;padding:4px 10px;font-size:11px">${esc(t)}</span>`); }
}); };

const todoBtn = document.createElement('button');
todoBtn.type = 'button'; todoBtn.textContent = '★ Combos y novedades';
todoBtn.style.cssText = pill + ';display:block;width:calc(100% - 24px);margin:10px 12px 0;padding:12px';
box.before(todoBtn);
todoBtn.onclick = () => {
  todo = true; franja(); $('grid').style.display = 'none';
  $('sectionLabel').textContent = 'Combos y novedades'; $('sectionCount').textContent = '';
  $('subcatsList').innerHTML = '';
  document.querySelectorAll('.unit-btn').forEach(b => b.classList.remove('active'));
};
window.popAgregar = id => { const p = prod(id), stock = getStock(p);
  if (!stock) return showToast('Sin stock momentáneamente');
  if ((cart[id]?.qty || 0) >= stock) return showToast('No hay más stock disponible');
  addCart(id, p.nom, p.pre || 0, stock, p.cat); showToast('Agregado ✓');
};
window.popShare = id => wa(`Novedad en Cocina Pop: ${prod(id).nom} ${location.origin}`);
window.popCombo = id => {
  const p = prod(id), q = prod(p.comboCon), k = 'cb_' + id, n = cart[k]?.qty || 0;
  const stock = Math.min(getStock(p) - (cart[p.id]?.qty || 0), getStock(q) - (cart[q.id]?.qty || 0));
  if (n >= stock) return showToast('No hay más stock para este combo');
  cart[k] = { name: `Combo ${p.nom} + ${q.nom}`, price: +p.comboPre, qty: n + 1, stock, cat: '', parts: [p.id, q.id] };
  updateCartUI(); showToast('Combo agregado ✓');
};

const sheet = openSheet;
openSheet = id => { sheet(id); const p = prod(id);
  if (p.prep) $('sheetDesc').textContent += ' · Cómo terminarlo: ' + p.prep;
  $('popAviso')?.remove();
  if (!getStock(p)) { $('sheetAddBtn').insertAdjacentHTML('afterend', `<button id="popAviso" style="${pill};width:100%;margin-top:8px">Avisame cuando vuelva</button>`);
    $('popAviso').onclick = () => window.open(`https://wa.me/${WA_NUMBER}?text=` + encodeURIComponent(`Hola! Avisame cuando vuelva: ${p.nom}`)); }
};

// Repetir pedido (queda en el celular del cliente)
const clear = clearCart;
clearCart = (...a) => { if (Object.keys(cart).length) localStorage.setItem('cp_ultimo', JSON.stringify(cart)); return clear(...a); };
$('appBar').insertAdjacentHTML('beforeend', '<button class="app-btn" id="popRepetir">Repetir pedido</button>');
$('popRepetir').onclick = () => {
  let ult; try { ult = JSON.parse(localStorage.getItem('cp_ultimo')); } catch {}
  if (!ult) return showToast('Todavía no hiciste pedidos en este celular');
  Object.entries(ult).forEach(([k, i]) => {
    const ids = i.parts || [k]; if (!ids.every(prod)) return;
    const stock = Math.min(...ids.map(x => getStock(prod(x)))), qty = Math.min(i.qty, stock);
    if (qty > 0) cart[k] = { ...i, qty, stock, price: +(i.parts ? prod(ids[0]).comboPre : prod(k).pre) };
  });
  updateCartUI(); showToast('Cargamos lo disponible de tu último pedido');
};

// Campos extra en el modo administrador
const css = 'width:100%;padding:10px;border-radius:12px;border:1px solid var(--border);margin:4px 0;font:inherit';
($('fDesc').closest('.field') || $('fDesc')).insertAdjacentHTML('afterend', `<div style="margin:8px 0">
<select id="xTag" style="${css}"><option value="">Sin etiqueta</option><option>Nuevo</option><option>Veggie</option><option>Últimas unidades</option></select>
<label><input type="checkbox" id="xNov"> Publicar en Novedades</label>
<textarea id="xPrep" style="${css}" placeholder="Cómo terminarlo en casa"></textarea>
<select id="xCombo" style="${css}"></select><input id="xComboPre" type="number" style="${css}" placeholder="Precio del combo">
<label style="display:block;margin-top:6px">Foto propia del combo (opcional)<input type="file" accept="image/*" id="xFoto" style="${css}"></label>
<button type="button" id="xSinFoto" style="${pill}">Usar las fotos de los productos</button></div>`);
let fotoCombo = '';
$('xSinFoto').onclick = () => { fotoCombo = ''; $('xFoto').value = ''; showToast('Guardá los cambios para aplicar'); };
$('xFoto').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  showToast('Subiendo foto, esperá...');
  const img = await createImageBitmap(f), k = Math.min(1, 1000 / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .7));
  const path = `productos/combo_${Date.now()}.jpg`, bucket = supabaseClient.storage.from('market-media');
  const { error } = await bucket.upload(path, blob, { contentType: 'image/jpeg' });
  if (error) return showToast('No se pudo subir la foto');
  fotoCombo = bucket.getPublicUrl(path).data.publicUrl; showToast('Foto lista ✓ Ahora guardá los cambios');
};
window.popExtras = () => ({ comboFoto: fotoCombo, tag: $('xTag').value, novedad: $('xNov').checked, prep: $('xPrep').value.trim(), comboCon: $('xCombo').value, comboPre: +$('xComboPre').value || 0 });
const upload = openUpload;
openUpload = id => { upload(id); const p = prod(id) || {};
  fotoCombo = p.comboFoto || ''; $('xFoto').value = '';
  $('xCombo').innerHTML = '<option value="">Sin combo</option>' + allProducts.filter(q => q.id !== id).map(q => `<option value="${q.id}">Combo con ${esc(q.nom)}</option>`).join('');
  $('xTag').value = p.tag || ''; $('xNov').checked = !!p.novedad; $('xPrep').value = p.prep || ''; $('xCombo').value = p.comboCon || ''; $('xComboPre').value = p.comboPre || '';
};

// Un pedido cancelado devuelve el stock una sola vez
let ocupado = false;
const cambiar = cambiarEstado, borrar = borrarPedido;
cambiarEstado = async (id, estado) => {
  if (ocupado) return; ocupado = true;
  try {
    const { data: p } = await supabaseClient.from('pedidos').select('estado').eq('id', id).single();
    if (p?.estado === 'CANCELADO') return showToast('Ese pedido ya está cancelado');
    await cambiar(id, estado);
  } finally { ocupado = false; }
};
borrarPedido = async id => { if (ocupado) return; ocupado = true; try { await borrar(id); } finally { ocupado = false; } };

// Orden de las secciones (se guarda para todos los clientes)
const BASE = ['EXPRESS', 'HELADERA', 'MARKET', 'FREEZER'];
const btns = {};
document.querySelectorAll('.unit-btn').forEach(b => { btns[b.getAttribute('onclick').match(/'(\w+)'/)[1]] = b; });
const orden = () => (getConfig().orden || BASE).filter(u => btns[u]);
const panel = document.createElement('div'); panel.id = 'popOrden';
panel.style.cssText = 'gap:6px;flex-wrap:wrap;padding:10px;align-items:center';
document.querySelector('.units-wrap').after(panel);
document.head.insertAdjacentHTML('beforeend', '<style>#popOrden{display:none}body.admin #popOrden{display:flex}</style>');
function ordenar() {
  orden().forEach((u, i) => btns[u].style.order = i);
  panel.innerHTML = '<small style="width:100%">Orden: tocá una sección para correrla a la izquierda</small>' +
    orden().map(u => `<button type="button" style="${pill}" onclick="popMover('${u}')">◀ ${LABELS[u]}</button>`).join('');
}
window.popMover = async u => {
  const o = orden(), i = o.indexOf(u); if (i < 1) return;
  [o[i - 1], o[i]] = [o[i], o[i - 1]];
  await saveConfig({ ...getConfig(), orden: o }); ordenar(); showToast('Orden guardado ✓');
};
const abrirPrimera = () => { const u = orden()[0]; setUnit(u, btns[u]); };
ordenar(); abrirPrimera();
let tocado = false;
document.querySelector('.units-wrap').addEventListener('click', e => { if (e.isTrusted) tocado = true; });
const banner = renderEnvioGratisBanner;
renderEnvioGratisBanner = () => { banner(); ordenar(); if (!tocado) abrirPrimera(); };

// Portada editable desde el modo administrador
const tit = document.querySelector('.hero-title'), txt = document.querySelector('.hero-body');
const inicial = { titulo: 'Comida\nreal.\nPop.', texto: txt.textContent.trim() };
const portada = () => getConfig().portada || inicial;
function pintar() {
  const l = portada().titulo.split('\n').map(esc), ultima = l.pop();
  tit.innerHTML = [...l, `<em>${ultima}</em>`].join('<br>');
  txt.textContent = portada().texto;
}
const editor = document.createElement('div'); editor.id = 'popPortada';
editor.style.cssText = 'padding:10px';
panel.after(editor);
document.head.insertAdjacentHTML('beforeend', '<style>#popPortada{display:none}body.admin #popPortada{display:block}</style>');
function cargar() {
  editor.innerHTML = `<small>Portada: título (un renglón por línea) y texto</small><textarea id="xTit" rows="3" style="${css}">${esc(portada().titulo)}</textarea><input id="xTxt" style="${css}" value="${esc(portada().texto)}"><button type="button" id="xPortada" style="${pill}">Guardar portada</button>`;
  $('xPortada').onclick = async () => {
    const titulo = $('xTit').value.trim(), texto = $('xTxt').value.trim();
    if (!titulo) return showToast('Escribí un título');
    await saveConfig({ ...getConfig(), portada: { titulo, texto } }); pintar(); showToast('Portada guardada ✓');
  };
}
pintar(); cargar();
const banner2 = renderEnvioGratisBanner;
renderEnvioGratisBanner = () => { banner2(); pintar(); cargar(); };

// El celular que entra como administrador deja de contar visitas
const entrar = enterAdmin;
enterAdmin = (...a) => { localStorage.setItem('cp_dueno', '1'); return entrar(...a); };

// Día para envíos (retiro ya lo pide)
$('fNombre').insertAdjacentHTML('beforebegin', `<label>¿Para qué día? (opcional)<input type="date" id="popDia" style="${css}"></label>`);
})();
