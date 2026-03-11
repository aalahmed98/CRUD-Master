const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Order = sequelize.define("Order", {
  user_id: {
    type: DataTypes.STRING,
  },
  number_of_items: {
    type: DataTypes.INTEGER,
  },
  total_amount: {
    type: DataTypes.FLOAT,
  },
});

module.exports = Order;