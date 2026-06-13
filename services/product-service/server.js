const express = require("express");

const app = express();
app.use(express.json());

const products = [
  { id: 1, name: "Laptop", price: 1200, stock: 10 },
  { id: 2, name: "Phone", price: 800, stock: 25 },
  { id: 3, name: "Headset", price: 150, stock: 50 }
];

app.get("/health", (req, res) => {
  res.json({
    status: "UP",
    service: "product-service"
  });
});

app.get("/products", (req, res) => {
  res.json(products);
});

const PORT = process.env.PORT || 3002;

app.listen(PORT, () => {
  console.log(`Product Service running on port ${PORT}`);
});
