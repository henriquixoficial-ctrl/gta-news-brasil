require("dotenv").config();
const Parser = require("rss-parser");
const OpenAI = require("openai");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const parser = new Parser({ timeout: 20000, headers: { "User-Agent": "GTA-News-Brasil/2.0 (+https://example.com)" } });
const OUT = path.join(__dirname, "..", "data", "articles.json");
const AUTO_PUBLISH = (process.env.AUTO_PUBLISH || "true").toLowerCase() === "true";
const MIN_DESC = Number(process.env.MIN_DESCRIPTION_LENGTH || 180);
const openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

// Google News RSS feeds are discovery sources. Add publisher RSS feeds only after checking their terms.
const SOURCES = [
  { name: "Google Notícias — GTA 6", url: "https://news.google.com/rss/search?q=GTA+6&hl=pt-BR&gl=BR&ceid=BR:pt-419", category: "GTA 6" },
  { name: "Google Notícias — GTA Online", url: "https://news.google.com/rss/search?q=GTA+Online&hl=pt-BR&gl=BR&ceid=BR:pt-419", category: "GTA Online" },
  { name: "Google Notícias — GTA 5", url: "https://news.google.com/rss/search?q=GTA+5+OR+GTA+V&hl=pt-BR&gl=BR&ceid=BR:pt-419", category: "GTA 5" },
  { name: "Google Notícias — Rockstar Games", url: "https://news.google.com/rss/search?q=Rockstar+Games&hl=pt-BR&gl=BR&ceid=BR:pt-419", category: "Rockstar Games" },
  { name: "Google Notícias — PlayStation", url: "https://news.google.com/rss/search?q=PlayStation+games&hl=pt-BR&gl=BR&ceid=BR:pt-419", category: "PlayStation" },
  { name: "Google Notícias — Xbox", url: "https://news.google.com/rss/search?q=Xbox+games&hl=pt-BR&gl=BR&ceid=BR:pt-419", category: "Xbox" },
  { name: "Google Notícias — PC Gaming", url: "https://news.google.com/rss/search?q=PC+gaming+games&hl=pt-BR&gl=BR&ceid=BR:pt-419", category: "PC Gaming" },
  { name: "Google Notícias — Nintendo", url: "https://news.google.com/rss/search?q=Nintendo+games&hl=pt-BR&gl=BR&ceid=BR:pt-419", category: "Nintendo" },
  { name: "Google Notícias — Games", url: "https://news.google.com/rss/search?q=videogames+games+gaming&hl=pt-BR&gl=BR&ceid=BR:pt-419", category: "Games" }
];

function clean(s = "") {
  return String(s).replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
}
function slugify(s) {
  return clean(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90);
}
function hash(s) { return crypto.createHash("sha256").update(s).digest("hex").slice(0, 16); }
function domainOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return "Fonte externa"; }
}
function inferCategory(title, fallback) {
  const t = title.toLowerCase();
  if (/gta\s*6|grand theft auto vi/.test(t)) return "GTA 6";
  if (/gta\s*online/.test(t)) return "GTA Online";
  if (/gta\s*5|gta\s*v\b/.test(t)) return "GTA 5";
  if (/rockstar/.test(t)) return "Rockstar Games";
  if (/playstation|ps5|ps4/.test(t)) return "PlayStation";
  if (/xbox/.test(t)) return "Xbox";
  if (/nintendo|switch/.test(t)) return "Nintendo";
  if (/pc|steam|epic games/.test(t)) return "PC Gaming";
  return fallback || "Games";
}
function credibleItem(item, description) {
  const title = clean(item.title);
  const link = item.link || "";
  if (!title || !/^https?:\/\//i.test(link)) return false;
  if (!/gta|grand theft auto|rockstar|playstation|xbox|nintendo|steam|videogame|video game|gaming|jogo|games/i.test(title)) return false;
  if (description.length < MIN_DESC) return false;
  const date = new Date(item.isoDate || item.pubDate || "");
  if (!Number.isFinite(date.getTime())) return false;
  const ageDays = (Date.now() - date.getTime()) / 86400000;
  return ageDays >= -1 && ageDays <= 14;
}
async function makeSummary(title, description, source) {
  const input = clean(description).slice(0, 4000);
  if (openai && input.length >= MIN_DESC) {
    try {
      const completion = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        temperature: 0.2,
        messages: [
          { role: "system", content: "Você é editor de um portal brasileiro independente de notícias de videogames. Use exclusivamente os dados fornecidos; não invente datas, números, declarações, plataformas, preços ou detalhes. Não transforme rumor em fato: identifique rumor, especulação ou informação oficial conforme o texto-fonte. Escreva uma síntese editorial original, sem copiar frases longas. Retorne JSON válido com title, excerpt e body. O corpo deve ter 3 a 5 parágrafos curtos, explicar o que é conhecido e deixar claro o que não foi confirmado. Se a descrição não trouxer informação suficiente, retorne body vazio." },
          { role: "user", content: `Título original: ${title}\nFeed agregador: ${source}\nDescrição fornecida pelo feed: ${input}\nCrie uma síntese fiel em português brasileiro.` }
        ],
        response_format: { type: "json_object" }
      });
      const result = JSON.parse(completion.choices[0].message.content);
      if (result.title && result.excerpt && result.body) return result;
    } catch (e) { console.error("IA indisponível:", e.message); }
  }
  return { title: clean(title), excerpt: input.slice(0, 280), body: "" };
}

(async () => {
  let existing = [];
  try { existing = JSON.parse(fs.readFileSync(OUT, "utf8")); } catch {}
  const known = new Set(existing.map(a => a.id));
  const found = [];
  for (const source of SOURCES) {
    try {
      const feed = await parser.parseURL(source.url);
      for (const item of (feed.items || []).slice(0, 30)) {
        const originalTitle = clean(item.title);
        const link = item.link;
        const description = clean(item.contentSnippet || item.content || item.summary || "");
        if (!credibleItem(item, description)) continue;
        const id = hash(link);
        if (known.has(id)) continue;
        const generated = await makeSummary(originalTitle, description, source.name);
        const safeToPublish = AUTO_PUBLISH && Boolean(openai) && Boolean(generated.body) && generated.body.length >= 250;
        found.push({
          id, slug: slugify(generated.title || originalTitle) + "-" + id.slice(0, 5),
          title: clean(generated.title || originalTitle),
          excerpt: clean(generated.excerpt || "").slice(0, 360),
          body: clean(generated.body || ""),
          category: inferCategory(originalTitle, source.category),
          sourceName: source.name, sourceDomain: domainOf(link), sourceUrl: link,
          publishedAt: item.isoDate || item.pubDate,
          collectedAt: new Date().toISOString(),
          status: safeToPublish ? "published" : "review",
          image: null
        });
        known.add(id);
      }
      console.log(`Fonte consultada: ${source.name}`);
    } catch (e) { console.error(`Erro em ${source.name}: ${e.message}`); }
  }
  const all = [...found, ...existing].sort((a,b) => new Date(b.publishedAt) - new Date(a.publishedAt)).slice(0, 800);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(all, null, 2));
  console.log(`${found.length} nova(s) notícia(s); ${found.filter(x=>x.status==="published").length} publicada(s), ${found.filter(x=>x.status==="review").length} em revisão.`);
})().catch(e => { console.error(e); process.exit(1); });
