// Optional local server for testing (node server.js). Vercel uses /api/*.js instead.
import express from "express";
import fetch from "node-fetch";

const app = express();
app.use(express.json());

const port = process.env.PORT || 3000;
app.get("/health", (req, res) => res.json({ ok: true }));
app.listen(port, () => console.log("Local server running on", port));
