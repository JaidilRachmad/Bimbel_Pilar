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

const app = express();
const PORT = process.env.PORT || 3001;
if (!PORT) {
  throw new Error("PORT belum dikonfigurasi di file .env.");
}

// Middleware
// app.use(cors());
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// swagger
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
        url: process.env.API_BASE_URL || "http://localhost:3001/api",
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
  // apis: ["./routes/*.js", "./controllers/*.js"],
  apis: [
  path.join(__dirname, "routes/*.js"),
  path.join(__dirname, "controllers/*.js"),
  ],
};

const swaggerSpecs = swaggerDocs(swaggerOptions);
const swaggerUiOptions = {
  customSiteTitle: "Bimbel Pilar API Docs",
};
app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpecs, swaggerUiOptions));

// Root endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Bimbel Pilar Backend API is running!"
  });
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/kelas", kelasRoutes);
app.use("/api/kelas-tentor", kelasTentorRoutes);
app.use("/api/nilai", nilaiRoutes);
app.use("/api/laporan", laporanProgresRoutes);
app.use("/api/jadwal-materi", jadwalMateriRoutes);
app.use('/api/tagihan-spp', tagihanSpp);

// Handling 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Endpoint tidak ditemukan."
  });
});

// Global Error Handler Middleware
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
