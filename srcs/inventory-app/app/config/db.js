const { Sequelize } = require("sequelize");
require("dotenv").config();

// Prefer service-specific vars, fall back to root .env (MOVIES_DB, POSTGRES_*)
const sequelize = new Sequelize(
  process.env.DB_NAME || process.env.MOVIES_DB || "movies",
  process.env.DB_USER || process.env.POSTGRES_USER || "postgres",
  process.env.DB_PASSWORD || process.env.POSTGRES_PASSWORD || "postgres",
  {
    host: process.env.DB_HOST || "localhost",
    dialect: "postgres",
    logging: false,
  }
);

module.exports = sequelize;