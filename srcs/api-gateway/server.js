require("dotenv").config();

const express = require("express");
const amqp = require("amqplib");
const { createProxyMiddleware, fixRequestBody } = require("http-proxy-middleware");

const app = express();

const PORT = 3000;
const RABBITMQ_URL = process.env.RABBITMQ_URL;
const INVENTORY_URL = process.env.INVENTORY_URL || "http://127.0.0.1:8080";

let channel;

/* Connect to RabbitMQ */
async function connectRabbitMQ() {
  try {
    const connection = await amqp.connect(RABBITMQ_URL);
    channel = await connection.createChannel();

    await channel.assertQueue("billing_queue", { durable: true });

    console.log("Connected to RabbitMQ");
  } catch (err) {
    console.error("RabbitMQ connection error:", err);
  }
}

connectRabbitMQ();

/* Proxy inventory API - v2: /api/movies -> http://inventory:8080/api/movies */
app.use(
  "/api/movies",
  createProxyMiddleware({
    target: INVENTORY_URL,
    changeOrigin: true,
    proxyTimeout: 10000,
    onProxyReq: fixRequestBody,
    onError(err, req, res) {
      console.error("Proxy error for /api/movies:", err.message);
      if (!res.headersSent) res.status(502).json({ error: "Inventory service unavailable" });
    },
  })
);

/* Billing endpoint */
app.post("/api/billing", express.json(), (req, res) => {
  try {
    const message = JSON.stringify(req.body);

    channel.sendToQueue("billing_queue", Buffer.from(message), {
      persistent: true,
    });

    res.json({
      status: "Order sent to billing queue",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to send order" });
  }
});

app.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
});