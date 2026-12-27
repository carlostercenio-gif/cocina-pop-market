// Extras Cocina Pop: combos, novedades, etiquetas, preparación, avisame, repetir
(() => {
const $ = id => document.getElementById(id);
const esc = t => String(t||'').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const prod = id => allProducts.find(p => p.id === id);
const wa = t => window.open('https://wa.me/?text=' + encodeURIComponent(t));
const pill = 'background:var(--accent);color:#fff;border:none;border-radius:30px;padding:9px 14px;font-weight:700;cursor:pointer';

const box = document.createElement('div'); $('grid').before(box);
function franja() {
  const vis = allProducts.filter(p => p.visible !== false);
  const card = (titulo, texto, boton, accion) => `<div style="min-width:220px;border:1px solid var(--border);border-radius:18px;padding:12px"><small style="color:var(--accent);font-weight:700">${titulo}</small><p style="margin:6px 0 10px;font-weight:700">${texto}</p><button style="${pill}" onclick="${accion}">${boton}</button></div>`;
  const combos = vis.map(p => { const q = prod(p.comboCon); if (!q || !p.comboPre || !Math.min(getStock(p), getStock(q))) return '';
    return card('COMBO POP', `${esc(p.nom)} + ${esc(q.nom)} · $${(+p.comboPre).toLocaleString('es-AR')}`, 'Agregar', `popCombo('${p.id}')`); });
  const nov = vis.filter(p => p.novedad).map(p => card('NOVEDAD', esc(p.nom), 'Compartir', `popShare('${p.id}')`));
  box.innerHTML = `<div style="display:flex;gap:10px;overflow-x:auto;padding:12px">${combos.join('')}${nov.join('')}</div>`;
}
const render = renderProducts;
renderProducts = list => { render(list); franja(); list.forEach((p, i) => {
  const el = $('grid').children[i], s = getStock(p), t = p.tag || (s > 0 && s <= 2 ? 'Últimas unidades' : '');
  if (el && t) { (el.querySelector('.card-body') || el).insertAdjacentHTML('afterbegin', `<span style="display:inline-block;margin-bottom:6px;background:var(--black);color:#fff;border-radius:20px;padding:4px 10px;font-size:11px">${esc(t)}</span>`); }
}); };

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
<select id="xCombo" style="${css}"></select><input id="xComboPre" type="number" style="${css}" placeholder="Precio del combo"></div>`);
window.popExtras = () => ({ tag: $('xTag').value, novedad: $('xNov').checked, prep: $('xPrep').value.trim(), comboCon: $('xCombo').value, comboPre: +$('xComboPre').value || 0 });
const upload = openUpload;
openUpload = id => { upload(id); const p = prod(id) || {};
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

// Día para envíos (retiro ya lo pide)
$('fNombre').insertAdjacentHTML('beforebegin', `<label>¿Para qué día? (opcional)<input type="date" id="popDia" style="${css}"></label>`);
})();
