const mongoose = require('mongoose');
const movementSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productName: { type: String, required: true },
  type: { type: String, enum: ['entrada', 'salida'], required: true },
  quantity: { type: Number, required: true, min: 1 },
  note: { type: String, trim: true, maxlength: 100, default: '' }
}, { timestamps: true });
module.exports = mongoose.model('Movement', movementSchema);
