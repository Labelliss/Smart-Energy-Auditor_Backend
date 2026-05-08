const express = require("express");
const cors = require("cors");
const mqtt = require("mqtt");

const app = express();
app.use(cors());
app.use(express.json());

// ================= CONFIG =================
const THRESHOLD = 50;

let lastData = {};
let lastNotifTime = 0;

// 🔥 HISTORY UNTUK GRAFIK
let history = [];

// ================= MQTT =================
const client = mqtt.connect(
  "mqtts://f3c15719bfd1490cb18d40c948d93f6b.s1.eu.hivemq.cloud:8883",
  {
    username: "DevCD2",
    password: "Qazwsx#2",
  }
);

client.on("connect", () => {
  console.log("MQTT CONNECTED");
  client.subscribe("gedungO/monitoring");
});

client.on("message", (topic, message) => {
  try {
    const data = JSON.parse(message.toString());

    const power = data.power ?? 0;

    const record = {
      ...data,
      timestamp: Date.now()
    };

    lastData = data;
    history.push(record);

    // batasi memory
    if (history.length > 1000) {
      history.shift();
    }

    // threshold alert (backend log saja)
    if (power > THRESHOLD) {
      const now = Date.now();

      if (now - lastNotifTime > 5000) {
        console.log("⚠ OVERLOAD:", power);
        lastNotifTime = now;
      }
    }

  } catch (err) {
    console.log(err);
  }
});

// ================= API =================
app.get("/", (req, res) => {
  res.json({ status: "backend running" });
});

app.get("/data", (req, res) => {
  res.json(lastData);
});

app.get("/history", (req, res) => {
  res.json(history);
});

// ================= GRAFIK API =================
app.get("/chart/daily", (req, res) => {
  const t = Date.now() - 24 * 60 * 60 * 1000;
  res.json(history.filter(d => d.timestamp >= t));
});

app.get("/chart/weekly", (req, res) => {
  const t = Date.now() - 7 * 24 * 60 * 60 * 1000;
  res.json(history.filter(d => d.timestamp >= t));
});

app.get("/chart/monthly", (req, res) => {
  const t = Date.now() - 30 * 24 * 60 * 60 * 1000;
  res.json(history.filter(d => d.timestamp >= t));
});

// ================= START SERVER =================
const PORT = process.env.PORT || 8000;

app.listen(PORT, "0.0.0.0", () => {
  console.log("SERVER RUNNING:", PORT);
});