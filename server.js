require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA = path.join(__dirname, "data", "articles.json");

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "30kb" }));
app.use(express.static(path.join(__dirname, "public")));

function readArticles() {
  try { return JSON.parse(fs.readFileSync(DATA, "utf8")); }
  catch { return []; }
}
function requireAdmin(req, res, next) {
  const expected = process.env.ADMIN_TOKEN;
  const supplied = req.get("x-admin-token") || req.query.token;
  if (!expected || expected.length < 24 || supplied !== expected) {
    return res.status(401).json({ error: "Acesso não autorizado." });
  }
  next();
}

app.get("/api/articles", (req, res) => {
  const category = (req.query.category || "").toLowerCase();
  const limit = Math.min(Number(req.query.limit) || 60, 100);
  let articles = readArticles().filter(a => a.status === "published");
  if (category) articles = articles.filter(a => a.category.toLowerCase() === category);
  res.set("Cache-Control", "public, max-age=120");
  res.json(articles.slice(0, limit));
});

app.get("/api/health", (_, res) => res.json({ ok: true, service: "GTA News Brasil" }));

app.get("/admin", (_, res) => res.sendFile(path.join(__dirname, "public", "admin.html")));

app.post("/api/admin/ingest", requireAdmin, (_, res) => {
  execFile("npm", ["run", "ingest"], { cwd: __dirname, timeout: 180000 }, (err, stdout, stderr) => {
    if (err) return res.status(500).json({ error: "Falha na atualização.", details: stderr || err.message });
    res.json({ ok: true, output: stdout });
  });
});

app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/")) return res.status(404).json({ error: "Não encontrado" });
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => console.log(`GTA News Brasil disponível na porta ${PORT}`));
