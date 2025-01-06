const Sale = require("../models/Sale");
const Advance = require("../models/Advance");
const Resumen = require("../models/Resumen");

async function consolidateDailyData() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  try {
    // Filtrar y sumar ventas del día
    const salesSummary = await Sale.aggregate([
      { $match: { timestamp: { $gte: today, $lt: tomorrow } } },
      {
        $group: {
          _id: null,
          totalSales: { $sum: "$amount" },
          totalBarberEarnings: { $sum: "$barberEarnings" },
          totalShopEarnings: { $sum: "$shopEarnings" },
          totalServices: { $sum: 1 },
        },
      },
    ]);

    const salesData = salesSummary[0] || {
      totalSales: 0,
      totalBarberEarnings: 0,
      totalShopEarnings: 0,
      totalServices: 0,
    };

    // Filtrar y sumar avances del día
    const advancesSummary = await Advance.aggregate([
      { $match: { date: { $gte: today, $lt: tomorrow } } },
      {
        $group: {
          _id: null,
          totalAdvances: { $sum: "$amount" },
        },
      },
    ]);

    const advancesData = advancesSummary[0] || { totalAdvances: 0 };

    // Crear o actualizar el resumen diario
    await Resumen.findOneAndUpdate(
      { date: today },
      {
        totalSales: salesData.totalSales,
        totalServices: salesData.totalServices,
        totalBarberEarnings: salesData.totalBarberEarnings,
        totalShopEarnings: salesData.totalShopEarnings,
        totalAdvances: advancesData.totalAdvances,
        netEarnings: salesData.totalShopEarnings - advancesData.totalAdvances,
      },
      { upsert: true, new: true }
    );

    console.log("Resumen diario consolidado exitosamente.");
  } catch (error) {
    console.error("Error al consolidar los datos diarios:", error);
  }
}

module.exports = consolidateDailyData;
