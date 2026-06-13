const express = require("express");
const redis = require("redis");

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3003;
const REDIS_HOST = process.env.REDIS_HOST || "redis";
const REDIS_PORT = process.env.REDIS_PORT || 6379;

const client = redis.createClient({
  socket: {
    host: REDIS_HOST,
    port: REDIS_PORT
  }
});

client.on("error", (err) => {
  console.error("Redis error:", err.message);
});

async function connectRedis() {
  if (!client.isOpen) {
    await client.connect();
    console.log("Connected to Redis");
  }
}

app.get("/health", (req, res) => {
  res.json({
    status: "UP",
    service: "cart-service"
  });
});

app.post("/cart/:userId/items", async (req, res) => {
  try {
    const { userId } = req.params;
    const { productId, name, price, quantity } = req.body;

    if (!productId || !name || !price || !quantity) {
      return res.status(400).json({
        message: "productId, name, price and quantity are required"
      });
    }

    const cartKey = `cart:${userId}`;
    const existingCart = await client.get(cartKey);
    const cart = existingCart ? JSON.parse(existingCart) : [];

    cart.push({
      productId,
      name,
      price,
      quantity
    });

    await client.set(cartKey, JSON.stringify(cart));

    res.status(201).json({
      message: "Item added to cart",
      cart
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to add item to cart",
      error: error.message
    });
  }
});

app.get("/cart/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const cartKey = `cart:${userId}`;

    const existingCart = await client.get(cartKey);
    const cart = existingCart ? JSON.parse(existingCart) : [];

    res.json({
      userId,
      cart
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to get cart",
      error: error.message
    });
  }
});

app.delete("/cart/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const cartKey = `cart:${userId}`;

    await client.del(cartKey);

    res.json({
      message: "Cart cleared successfully"
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to clear cart",
      error: error.message
    });
  }
});

app.listen(PORT, async () => {
  try {
    await connectRedis();
    console.log(`Cart Service running on port ${PORT}`);
  } catch (error) {
    console.error("Failed to connect to Redis:", error.message);
  }
});
