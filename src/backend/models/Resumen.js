const mongoose = require("mongoose");

const ResumenSchema = new mongoose.Schema({
  date: { type: Date, required: true, unique: true },
  totalSales: { type: Number, default: 0 },
  totalServices: { type: Number, default: 0 },
  totalBarberEarnings: { type: Number, default: 0 },
  totalShopEarnings: { type: Number, default: 0 },
  totalAdvances: { type: Number, default: 0 },
  netEarnings: { type: Number, default: 0 },
});

module.exports = mongoose.model("Resumen", ResumenSchema);
