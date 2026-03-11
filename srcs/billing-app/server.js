require("dotenv").config();

const amqp = require("amqplib");
const sequelize = require("./app/config/db");
const Order = require("./app/models/order.model");

const QUEUE = "billing_queue";

async function startConsumer() {
  try {
    await sequelize.sync();
    console.log("Orders DB ready");

    const connection = await amqp.connect(process.env.RABBITMQ_URL);
    const channel = await connection.createChannel();

    await channel.assertQueue(QUEUE, { durable: true });

    console.log("Waiting for messages in billing_queue...");

    channel.consume(QUEUE, async (msg) => {
      if (msg !== null) {
        try {
          const data = JSON.parse(msg.content.toString());

          await Order.create({
            user_id: data.user_id,
            number_of_items: data.number_of_items,
            total_amount: data.total_amount,
          });

          console.log("Order stored:", data);

          channel.ack(msg);
        } catch (err) {
          console.error("Error processing message:", err);
        }
      }
    });

  } catch (err) {
    console.error("Startup error:", err);
  }
}

startConsumer();