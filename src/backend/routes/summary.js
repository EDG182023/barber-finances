const express = require("express");
const Resumen = require("../models/Resumen");

const router = express.Router();

router.get("/daily-summary", async (req, res) => {
  /*const { date } = req.query;*/

  try {
    /*const parsedDate = new Date(date);
    parsedDate.setHours(0, 0, 0, 0);*/

    const summary = await Resumen.find()/*findOne({ date: parsedDate })*/;

    if (!summary) {
      return res.status(404).json({ message: "No se encontró un resumen para esta fecha." });
    }

    res.status(200).json(summary);
  } catch (error) {
    console.error("Error al obtener el resumen diario:", error);
    res.status(500).json({ error: "Error al obtener el resumen diario." });
  }
});

module.exports = router;
