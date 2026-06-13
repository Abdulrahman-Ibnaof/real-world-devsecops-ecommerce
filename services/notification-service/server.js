const express = require("express");
const amqp = require("amqplib");

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3006;
const RABBITMQ_URL = process.env.RABBITMQ_URL || "amqp://rabbitmq:5672";

app.get("/health", (req, res) => {
  res.json({ status: "UP", service: "notification-service" });
});

async function startRabbitMQConsumer() {
  try {
    const connection = await amqp.connect(RABBITMQ_URL);
    const channel = await connection.createChannel();

    const queue = "order.created";
    await channel.assertQueue(queue, { durable: true });

    console.log(`Waiting for messages in queue: ${queue}`);

    channel.consume(queue, (message) => {
      if (message !== null) {
        const data = JSON.parse(message.content.toString());
        console.log("New order notification received:");
        console.log(data);
        channel.ack(message);
      }
    });
  } catch (error) {
    console.error("RabbitMQ connection failed:", error.message);
  }
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Notification Service running on port ${PORT}`);
  startRabbitMQConsumer();
});
