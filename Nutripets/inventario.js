let products = [], movements = [];
const $ = id => document.getElementById(id);
const API = '/api';
function money(value) { return new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(value); }
function safe(value) { return String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function state(stock) { return stock===0?'<span class="status out">Agotado</span>':stock<=5?'<span class="status low">Stock bajo</span>':'<span class="status ok">Disponible</span>'; }
async function request(path, options={}) {
  const response = await fetch(`${API}${path}`, { headers:{'Content-Type':'application/json',...(options.headers||{})}, ...options });
  const data = await response.json().catch(()=>({message:'Respuesta no válida del servidor.'}));
  if (!response.ok) throw new Error(data.message || 'Ocurrió un error al comunicarse con el servidor.');
  return data;
}
async function loadData() {
  try { [products,movements] = await Promise.all([request('/products'),request('/movements')]); render(); }
  catch(error) { toast(`${error.message} Verifica que el servidor y MongoDB estén ejecutándose.`); }
}
function render() {
  $('totalProducts').textContent=products.length;
  $('totalUnits').textContent=products.reduce((a,p)=>a+Number(p.stock),0);
  $('lowStock').textContent=products.filter(p=>p.stock<=5).length;
  $('totalCategories').textContent=new Set(products.map(p=>p.category)).size;
  const term=$('searchInput').value.toLowerCase(), cat=$('categoryFilter').value;
  const list=products.filter(p=>(p.name.toLowerCase().includes(term)||p.category.toLowerCase().includes(term))&&(!cat||p.category===cat));
  $('productsBody').innerHTML=list.map(p=>`<tr><td><strong>${safe(p.name)}</strong></td><td>${safe(p.category)}</td><td>${money(p.price)}</td><td>${p.stock}</td><td>${state(Number(p.stock))}</td><td><div class="actions"><button class="small-btn" data-edit="${p._id}">Editar</button><button class="small-btn delete" data-delete="${p._id}">Eliminar</button></div></td></tr>`).join('');
  $('emptyState').hidden=list.length>0;
  const categories=[...new Set(products.map(p=>p.category))], selected=$('categoryFilter').value;
  $('categoryFilter').innerHTML='<option value="">Todas las categorías</option>'+categories.map(c=>`<option value="${safe(c)}">${safe(c)}</option>`).join('');
  $('categoryFilter').value=categories.includes(selected)?selected:'';
  $('movementProduct').innerHTML=products.length?products.map(p=>`<option value="${p._id}">${safe(p.name)} (${p.stock} disponibles)</option>`).join(''):'<option value="">Registra un producto primero</option>';
  $('movementsBody').innerHTML=movements.slice().reverse().map(m=>`<tr><td>${new Date(m.createdAt).toLocaleString('es-CO')}</td><td>${safe(m.productName)}</td><td>${m.type==='entrada'?'<span class="status ok">Entrada</span>':'<span class="status low">Salida</span>'}</td><td>${m.quantity}</td><td>${safe(m.note||'—')}</td></tr>`).join('');
  $('noMovements').hidden=movements.length>0;
}
function toast(message) { $('toast').textContent=message; $('toast').classList.add('show'); setTimeout(()=>$('toast').classList.remove('show'),3500); }
function openDialog(product) {
  $('productForm').reset(); $('productId').value=product?product._id:''; $('dialogTitle').textContent=product?'Editar producto':'Registrar producto';
  if(product){$('productName').value=product.name;$('productCategory').value=product.category;$('productPrice').value=product.price;$('productStock').value=product.stock;}
  $('productDialog').showModal();
}
$('newProductBtn').addEventListener('click',()=>openDialog());
$('closeDialog').addEventListener('click',()=>$('productDialog').close());
$('cancelDialog').addEventListener('click',()=>$('productDialog').close());
$('productForm').addEventListener('submit',async e=>{
  e.preventDefault(); const id=$('productId').value;
  const item={name:$('productName').value.trim(),category:$('productCategory').value,price:Number($('productPrice').value),stock:Number($('productStock').value)};
  if(!item.name||item.price<0||item.stock<0)return toast('Verifica los datos del producto.');
  try { await request(id?`/products/${id}`:'/products',{method:id?'PUT':'POST',body:JSON.stringify(item)}); $('productDialog').close(); await loadData(); toast(id?'Producto actualizado en MongoDB.':'Producto registrado en MongoDB.'); }
  catch(error){toast(error.message);}
});
$('productsBody').addEventListener('click',async e=>{
  const edit=e.target.closest('[data-edit]'), del=e.target.closest('[data-delete]');
  if(edit){const p=products.find(x=>x._id===edit.dataset.edit);if(p)openDialog(p);}
  if(del){const p=products.find(x=>x._id===del.dataset.delete);if(p&&confirm(`¿Eliminar ${p.name} del inventario?`))try{await request(`/products/${p._id}`,{method:'DELETE'});await loadData();toast('Producto eliminado de MongoDB.');}catch(error){toast(error.message);}}
});
$('searchInput').addEventListener('input',render); $('categoryFilter').addEventListener('change',render);
$('movementForm').addEventListener('submit',async e=>{
  e.preventDefault(); const payload={productId:$('movementProduct').value,type:$('movementType').value,quantity:Number($('movementQty').value),note:$('movementNote').value.trim()};
  if(!payload.productId||!Number.isInteger(payload.quantity)||payload.quantity<=0)return toast('Selecciona un producto y una cantidad válida.');
  try{await request('/movements',{method:'POST',body:JSON.stringify(payload)});$('movementForm').reset();await loadData();toast(payload.type==='entrada'?'Entrada guardada en MongoDB.':'Salida guardada en MongoDB.');}
  catch(error){toast(error.message);}
});
(async()=>{try{const status=await request('/health');if(status.database!=='conectada')throw new Error('MongoDB aparece desconectada.');$('connectionStatus')?.classList.add('connected');}catch(e){toast('No se detecta conexión con MongoDB. Inicia el servidor y revisa la configuración.');}await loadData();})();
