const express = require("express");
const { Pool } = require("pg");
const amqp = require("amqplib");

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3004;
const DATABASE_URL = process.env.DATABASE_URL;
const RABBITMQ_URL = process.env.RABBITMQ_URL || "amqp://rabbitmq:5672";

const pool = new Pool({
  connectionString: DATABASE_URL
});

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      total NUMERIC NOT NULL,
      status VARCHAR(50) DEFAULT 'CREATED',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

async function publishOrderCreated(order) {
  const connection = await amqp.connect(RABBITMQ_URL);
  const channel = await connection.createChannel();

  const queue = "order.created";

  await channel.assertQueue(queue, {
    durable: true
  });

  channel.sendToQueue(queue, Buffer.from(JSON.stringify(order)), {
    persistent: true
  });

  await channel.close();
  await connection.close();
}

app.get("/health", (req, res) => {
  res.json({
    status: "UP",
    service: "order-service"
  });
});

app.post("/orders", async (req, res) => {
  try {
    const { userId, productId, quantity, total } = req.body;

    if (!userId || !productId || !quantity || !total) {
      return res.status(400).json({
        message: "userId, productId, quantity and total are required"
      });
    }

    const result = await pool.query(
      `INSERT INTO orders (user_id, product_id, quantity, total)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [userId, productId, quantity, total]
    );

    const order = result.rows[0];

    await publishOrderCreated(order);

    res.status(201).json({
      message: "Order created successfully",
      order
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to create order",
      error: error.message
    });
  }
});

app.get("/orders", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM orders ORDER BY id DESC");
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({
      message: "Failed to get orders",
      error: error.message
    });
  }
});

app.listen(PORT, async () => {
  try {
    await initDb();
    console.log("Orders table is ready");
    console.log(`Order Service running on port ${PORT}`);
  } catch (error) {
    console.error("Failed to initialize database:", error.message);
  }
});
