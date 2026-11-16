const STORAGE_PRODUCTS='nutripets_products_v1';
const STORAGE_MOVEMENTS='nutripets_movements_v1';
const initialProducts=[
 {id:1,name:'Alimento premium para perros',category:'Alimentos',price:85000,stock:18},
 {id:2,name:'Alimento de salmón para gatos',category:'Alimentos',price:69000,stock:12},
 {id:3,name:'Snacks naturales',category:'Snacks',price:18000,stock:4},
 {id:4,name:'Alimento para cachorros',category:'Alimentos',price:74000,stock:7},
 {id:5,name:'Juguete para mascotas',category:'Accesorios',price:22000,stock:3},
 {id:6,name:'Shampoo para mascotas',category:'Higiene',price:26000,stock:0}
];
let products=read(STORAGE_PRODUCTS,initialProducts), movements=read(STORAGE_MOVEMENTS,[]);
const $=id=>document.getElementById(id);
function read(key,fallback){try{const value=localStorage.getItem(key);return value?JSON.parse(value):fallback}catch{return fallback}}
function save(){localStorage.setItem(STORAGE_PRODUCTS,JSON.stringify(products));localStorage.setItem(STORAGE_MOVEMENTS,JSON.stringify(movements))}
function money(value){return new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(value)}
function safe(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function state(stock){return stock===0?'<span class="status out">Agotado</span>':stock<=5?'<span class="status low">Stock bajo</span>':'<span class="status ok">Disponible</span>'}
function render(){
 $('totalProducts').textContent=products.length;$('totalUnits').textContent=products.reduce((a,p)=>a+Number(p.stock),0);$('lowStock').textContent=products.filter(p=>p.stock<=5).length;$('totalCategories').textContent=new Set(products.map(p=>p.category)).size;
 const term=$('searchInput').value.toLowerCase(),cat=$('categoryFilter').value;
 const list=products.filter(p=>(p.name.toLowerCase().includes(term)||p.category.toLowerCase().includes(term))&&(!cat||p.category===cat));
 $('productsBody').innerHTML=list.map(p=>`<tr><td><strong>${safe(p.name)}</strong></td><td>${safe(p.category)}</td><td>${money(p.price)}</td><td>${p.stock}</td><td>${state(Number(p.stock))}</td><td><div class="actions"><button class="small-btn" data-edit="${p.id}">Editar</button><button class="small-btn delete" data-delete="${p.id}">Eliminar</button></div></td></tr>`).join('');
 $('emptyState').hidden=list.length>0;
 const categories=[...new Set(products.map(p=>p.category))];const selected=$('categoryFilter').value;$('categoryFilter').innerHTML='<option value="">Todas las categorías</option>'+categories.map(c=>`<option value="${safe(c)}">${safe(c)}</option>`).join('');$('categoryFilter').value=categories.includes(selected)?selected:'';
 $('movementProduct').innerHTML=products.length?products.map(p=>`<option value="${p.id}">${safe(p.name)} (${p.stock} disponibles)</option>`).join(''):'<option value="">Registra un producto primero</option>';
 $('movementsBody').innerHTML=movements.slice().reverse().map(m=>`<tr><td>${new Date(m.date).toLocaleString('es-CO')}</td><td>${safe(m.productName)}</td><td>${m.type==='entrada'?'<span class="status ok">Entrada</span>':'<span class="status low">Salida</span>'}</td><td>${m.quantity}</td><td>${safe(m.note||'—')}</td></tr>`).join('');$('noMovements').hidden=movements.length>0;
}
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),2400)}
function openDialog(product){$('productForm').reset();$('productId').value=product?product.id:'';$('dialogTitle').textContent=product?'Editar producto':'Registrar producto';if(product){$('productName').value=product.name;$('productCategory').value=product.category;$('productPrice').value=product.price;$('productStock').value=product.stock}$('productDialog').showModal()}
$('newProductBtn').addEventListener('click',()=>openDialog());$('closeDialog').addEventListener('click',()=>$('productDialog').close());$('cancelDialog').addEventListener('click',()=>$('productDialog').close());
$('productForm').addEventListener('submit',e=>{e.preventDefault();const id=$('productId').value;const item={id:id?Number(id):Date.now(),name:$('productName').value.trim(),category:$('productCategory').value,price:Number($('productPrice').value),stock:Number($('productStock').value)};if(!item.name||item.price<0||item.stock<0)return toast('Verifica los datos del producto.');if(id){products=products.map(p=>p.id===Number(id)?item:p);toast('Producto actualizado.')}else{products.push(item);toast('Producto registrado.')}save();$('productDialog').close();render()});
$('productsBody').addEventListener('click',e=>{const edit=e.target.closest('[data-edit]'),del=e.target.closest('[data-delete]');if(edit){const p=products.find(x=>x.id===Number(edit.dataset.edit));if(p)openDialog(p)}if(del){const p=products.find(x=>x.id===Number(del.dataset.delete));if(p&&confirm(`¿Eliminar ${p.name} del inventario?`)){products=products.filter(x=>x.id!==p.id);save();render();toast('Producto eliminado.')}}});
$('searchInput').addEventListener('input',render);$('categoryFilter').addEventListener('change',render);
$('movementForm').addEventListener('submit',e=>{e.preventDefault();const product=products.find(p=>p.id===Number($('movementProduct').value)),quantity=Number($('movementQty').value),type=$('movementType').value;if(!product||!Number.isInteger(quantity)||quantity<=0)return toast('Selecciona un producto y una cantidad válida.');if(type==='salida'&&quantity>product.stock)return toast(`No hay suficientes unidades. Disponibles: ${product.stock}.`);product.stock+=type==='entrada'?quantity:-quantity;movements.push({date:new Date().toISOString(),productName:product.name,type,quantity,note:$('movementNote').value.trim()});save();$('movementForm').reset();render();toast(type==='entrada'?'Entrada registrada correctamente.':'Salida registrada correctamente.')});
render();
