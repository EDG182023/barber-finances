const express = require("express");
const Sale = require("../models/Sale");
const Percentage = require("../models/Percentage");
const Barber = require("../models/Barber");
const axios = require("axios");
const csv = require("csv-parser");

const router = express.Router();

// Función para convertir fechas al formato ISO 8601
const parseDate = (dateString) => {
  const [day, month, yearAndTime] = dateString.split("/");
  const [year, time] = yearAndTime.split(" ");
  return new Date(`${year}-${month}-${day}`);
};

// Ruta para obtener todas las ventas
router.get("/", async (req, res) => {
  try {
    const sales = await Sale.find(); // Obtiene todas las ventas de la colección `Sale`
    res.status(200).json(sales); // Devuelve las ventas en formato JSON
  } catch (error) {
    console.error("Error al obtener las ventas:", error);
    res.status(500).json({ error: "Error al obtener las ventas" });
  }
});

router.post("/import", async (req, res) => {
  try {
    await Sale.deleteMany({})
    const csvUrl = "https://docs.google.com/spreadsheets/d/e/2PACX-1vT4SAIvGtTDG_V-38Euuv9pFyfdmjl-GL08vA8aiym3JSzF-injRam6NzLY7YCK1cJhhRmWqWNI0xeo/pub?gid=2064678619&single=true&output=csv";
    const salesData = [];
    const barbersMap = new Map();

    // Cargar barberos y sus porcentajes en memoria
    const barbers = await Barber.find();
    for (const barber of barbers) {
      const percentages = await Percentage.find({ barber: barber._id });
      barbersMap.set(barber.name, percentages);
    }

    // Leer el CSV
    const response = await axios.get(csvUrl, { responseType: "stream" });
    response.data
      .pipe(csv())
      .on("data", (row) => {
        const parsedDate = parseDate(row["Marca temporal"]);
        if (isNaN(parsedDate)) {
          console.error(`Fecha inválida: ${row["Marca temporal"]}`);
          return;
        }

        salesData.push({
          id: row["ID"],
          timestamp: parsedDate,
          barber: row["Barbero"],
          service: row["Servicio"],
          paymentMethod: row["Metodo de pago"],
          amount: parseFloat(row["Monto"] || 0),
          photo: row["Foto"] || null,
        });
      })
      .on("end", async () => {
        const processedSales = [];

        for (const sale of salesData) {
          try {
            const percentages = barbersMap.get(sale.barber);
            if (!percentages) {
              console.log(`No se encontraron porcentajes para el barbero: ${sale.barber}`);
              continue;
            }

            // Buscar el porcentaje correcto basado en la fecha
            const percentage = percentages.find(
              (p) => sale.timestamp >= p.startDate && sale.timestamp <= p.endDate
            );
            const percentageValue = percentage ? percentage.percentage : 0;
            const barberEarnings = sale.amount * (percentageValue / 100);
            const shopEarnings = sale.amount - barberEarnings;

            processedSales.push({
              ...sale,
              percentage: percentageValue,
              barberEarnings,
              shopEarnings,
            });

            // Insertar o actualizar la venta
            await Sale.updateOne(
              { id: sale.id },
              { $setOnInsert: { ...sale, percentage: percentageValue, barberEarnings, shopEarnings } },
              { upsert: true }
            );
          } catch (err) {
            console.log(`Error procesando el registro con ID ${sale.id}:`, err.message);
          }
        }

        res.status(201).json({ message: "Datos importados exitosamente", processedSales });
      });
  } catch (error) {
    console.error("Error al importar datos:", error);
    res.status(500).json({ error: "Error al importar datos" });
  }
});

module.exports = router;
