const express = require("express");

const app = express();

app.get("/health", (req, res) => {
  res.json({
    status: "UP",
    service: "payment-service"
  });
});

app.listen(3005, () => {
  console.log("payment-service running");
});
