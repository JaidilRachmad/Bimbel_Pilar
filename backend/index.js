"use strict";

require("dotenv").config();
const path = require("path"); 
const swaggerUi = require('swagger-ui-express');
const swaggerDocs = require('swagger-jsdoc');
const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const kelasRoutes = require("./routes/kelasRoutes");
const kelasTentorRoutes = require("./routes/kelasTentorRoutes");
const tagihanSpp = require("./routes/sppRoutes");
const nilaiRoutes = require("./routes/nilaiRoutes");
const laporanProgresRoutes = require("./routes/laporanProgresRoutes");
const jadwalMateriRoutes = require("./routes/jadwalMateriRoutes");
const { getIndonesiaTime } = require("./utils/time");

const app = express();
const PORT = process.env.PORT;
if (!PORT) {
  throw new Error("PORT belum dikonfigurasi di file .env.");
}

const allowedOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    callback(null, !origin || allowedOrigins.includes(origin));
  },
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const swaggerOptions = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Bimbel Pilar API Documentation",
      version: "1.0.0",
      description: "Dokumentasi API backend untuk Sistem Informasi Administrasi dan Pembelajaran Bimbel Pilar Cendekia",
    },
    servers: [
      {
        url: process.env.API_BASE_URL || "/api",
        description: "Server API (Development / Production)",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
  },
  apis: [
    path.join(__dirname, "routes", "*.js").split(path.sep).join("/"),
    path.join(__dirname, "controllers", "*.js").split(path.sep).join("/"),
  ],
};

const swaggerSpecs = swaggerDocs(swaggerOptions);
const swaggerUiOptions = {
  customSiteTitle: "Bimbel Pilar API Docs",
};
app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpecs, swaggerUiOptions));

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Bimbel Pilar Backend API is running!"
  });
});

app.get("/api/time", (req, res) => {
  res.set("Cache-Control", "no-store");
  res.status(200).json({
    success: true,
    data: getIndonesiaTime(),
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/kelas", kelasRoutes);
app.use("/api/kelas-tentor", kelasTentorRoutes);
app.use("/api/nilai", nilaiRoutes);
app.use("/api/laporan", laporanProgresRoutes);
app.use("/api/jadwal-materi", jadwalMateriRoutes);
app.use('/api/tagihan-spp', tagihanSpp);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Endpoint tidak ditemukan."
  });
});

app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal Server Error";

  return res.status(statusCode).json({
    success: false,
    message,
    errors: err.errors || []
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT} in ${process.env.NODE_ENV || "development"} mode`);
});

module.exports = app;
