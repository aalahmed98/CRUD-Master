const express = require("express");
const bodyParser = require("body-parser");
const sequelize = require("./app/config/db");

const app = express();

app.use(bodyParser.json());

sequelize.sync();

const movieRoutes = require("./app/routes/movie.routes");
app.use("/api", movieRoutes);

app.listen(8080, () => {
  console.log("Inventory API running on port 8080");
});