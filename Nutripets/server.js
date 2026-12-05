require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const Product = require('./models/Product');
const Movement = require('./models/Movement');
const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json());
app.use(express.static(__dirname));
app.get('/api/health', (req, res) => res.json({ ok: true, database: mongoose.connection.readyState === 1 ? 'conectada' : 'desconectada' }));

app.get('/api/products', async (req, res) => {
  try { res.json(await Product.find().sort({ createdAt: 1 })); }
  catch (e) { res.status(500).json({ message: 'No fue posible consultar los productos.' }); }
});
app.post('/api/products', async (req, res) => {
  try {
    const { name, category, price, stock } = req.body;
    if (!name?.trim() || !category || !Number.isFinite(Number(price)) || Number(price) < 0 || !Number.isInteger(Number(stock)) || Number(stock) < 0)
      return res.status(400).json({ message: 'Verifica nombre, categoría, precio y existencias.' });
    const product = await Product.create({ name: name.trim(), category, price: Number(price), stock: Number(stock) });
    res.status(201).json(product);
  } catch (e) { res.status(500).json({ message: 'No fue posible registrar el producto.' }); }
});
app.put('/api/products/:id', async (req, res) => {
  try {
    const { name, category, price, stock } = req.body;
    if (!name?.trim() || !category || !Number.isFinite(Number(price)) || Number(price) < 0 || !Number.isInteger(Number(stock)) || Number(stock) < 0)
      return res.status(400).json({ message: 'Verifica los datos del producto.' });
    const product = await Product.findByIdAndUpdate(req.params.id, { name: name.trim(), category, price: Number(price), stock: Number(stock) }, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ message: 'Producto no encontrado.' });
    res.json(product);
  } catch (e) { res.status(400).json({ message: 'ID o datos del producto no válidos.' }); }
});
app.delete('/api/products/:id', async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Producto no encontrado.' });
    res.json({ message: 'Producto eliminado.' });
  } catch (e) { res.status(400).json({ message: 'ID de producto no válido.' }); }
});
app.get('/api/movements', async (req, res) => {
  try { res.json(await Movement.find().sort({ createdAt: 1 })); }
  catch (e) { res.status(500).json({ message: 'No fue posible consultar los movimientos.' }); }
});
app.post('/api/movements', async (req, res) => {
  try {
    const { productId, type, quantity, note = '' } = req.body;
    const qty = Number(quantity);
    if (!mongoose.isValidObjectId(productId) || !['entrada', 'salida'].includes(type) || !Number.isInteger(qty) || qty < 1)
      return res.status(400).json({ message: 'Producto, tipo o cantidad no válidos.' });
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: 'Producto no encontrado.' });
    if (type === 'salida' && qty > product.stock) return res.status(400).json({ message: `Existencias insuficientes. Disponibles: ${product.stock}.` });
    product.stock += type === 'entrada' ? qty : -qty;
    await product.save();
    const movement = await Movement.create({ product: product._id, productName: product.name, type, quantity: qty, note: String(note).slice(0, 100) });
    res.status(201).json({ movement, product });
  } catch (e) { res.status(500).json({ message: 'No fue posible registrar el movimiento.' }); }
});

async function start() {
  const uri = process.env.MONGODB_URI;
  if (!uri) { console.error('Falta MONGODB_URI. Copia .env.example a .env y configura la conexión.'); process.exit(1); }
  try {
    await mongoose.connect(uri);
    console.log('MongoDB conectada.');
    app.listen(PORT, () => console.log(`Nutripets disponible en http://localhost:${PORT}`));
  } catch (error) { console.error('No se pudo conectar a MongoDB:', error.message); process.exit(1); }
}
start();
