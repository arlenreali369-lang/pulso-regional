import { XMLParser } from "fast-xml-parser";
import type { Category, City } from "./types";

export interface ScannedItem {
  channel: string;
  detected_title: string;
  suggested_summary: string;
  city: City;
  category: Category;
  origin: string;
  source_url: string;
}

const RSS_FEEDS = [
  {
    channel: "Portais & RSS",
    origin: "Google News · João Neiva",
    url: "https://news.google.com/rss/search?q=%22Jo%C3%A3o+Neiva%22+ES&hl=pt-BR&gl=BR&ceid=BR:pt-419"
  },
  {
    channel: "Portais & RSS",
    origin: "Google News · Ibiraçu",
    url: "https://news.google.com/rss/search?q=%22Ibira%C3%A7u%22+ES&hl=pt-BR&gl=BR&ceid=BR:pt-419"
  },
  {
    channel: "Portais & RSS",
    origin: "Google News · Aracruz",
    url: "https://news.google.com/rss/search?q=%22Aracruz%22+ES&hl=pt-BR&gl=BR&ceid=BR:pt-419"
  }
];

function stripHtml(text: string): string {
  return String(text || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function detectCity(text: string): City {
  const lower = text.toLowerCase();
  const hasJN = lower.includes("joão neiva") || lower.includes("joao neiva");
  const hasIB = lower.includes("ibiraçu") || lower.includes("ibiracu");
  const hasAR = lower.includes("aracruz");
  const count = [hasJN, hasIB, hasAR].filter(Boolean).length;
  if (count >= 2) return "Regional";
  if (hasJN) return "João Neiva";
  if (hasIB) return "Ibiraçu";
  if (hasAR) return "Aracruz";
  return "Regional";
}

export function detectCategory(text: string): Category {
  const lower = text.toLowerCase();
  if (/(saúde|saude|hospital|upa|vacina|posto|médico|medico|dengue)/.test(lower)) {
    return "Saúde";
  }
  if (/(ônibus|onibus|transporte|linha|br-101|br 101|rodovia|trânsito|transito)/.test(lower)) {
    return "Transporte";
  }
  if (/(estrada|asfalto|ponte|buraco|obra|drenagem|calçada|calcada|interior|rural)/.test(lower)) {
    return "Estradas";
  }
  if (/(escola|educação|educacao|creche|aluno|professor|curso|universidade)/.test(lower)) {
    return "Educação";
  }
  if (/(polícia|policia|segurança|seguranca|iluminação|iluminacao|crime|acidente|roubo|guarda)/.test(lower)) {
    return "Segurança";
  }
  if (/(câmara|camara|vereador|prefeito|prefeitura|eleição|eleicao|política|politica|deputado)/.test(lower)) {
    return "Política";
  }
  if (/(cultura|show|festa|festival|teatro|música|musica|natal|réveillon|reveillon)/.test(lower)) {
    return "Cultura";
  }
  if (/(meio ambiente|rio|praia|balneabilidade|esgoto|lixo|limpeza|mata|incêndio|incendio)/.test(lower)) {
    return "Meio Ambiente";
  }
  if (/(esporte|futebol|quadra|campo|atleta|campeonato)/.test(lower)) {
    return "Esporte";
  }
  return "Economia";
}

async function optionalAiSummary(
  title: string,
  snippet: string
): Promise<string | null> {
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) return null;

  try {
    const prompt = `Resuma em português brasileiro, de forma neutra e objetiva, em no máximo 2 frases curtas (sem inventar fatos), a seguinte notícia local de João Neiva/Ibiraçu/Aracruz (ES).\nTítulo: ${title}\nTrecho: ${snippet}`;
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
        geminiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        }),
        signal: AbortSignal.timeout(8000)
      }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const out = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return out && out.length > 15 ? out : null;
  } catch {
    return null;
  }
}

export async function scanRegionalRss(limitPerFeed = 5): Promise<ScannedItem[]> {
  const parser = new XMLParser({
    ignoreAttributes: false,
    trimValues: true
  });
  const results: ScannedItem[] = [];
  const seenUrls = new Set<string>();

  for (const feed of RSS_FEEDS) {
    try {
      const res = await fetch(feed.url, {
        headers: { "User-Agent": "PulsoRegionalBot/1.0" },
        signal: AbortSignal.timeout(10000),
        cache: "no-store"
      });
      if (!res.ok) continue;
      const xml = await res.text();
      const parsed = parser.parse(xml) as {
        rss?: { channel?: { item?: unknown } };
      };
      const rawItems = parsed?.rss?.channel?.item;
      const items = Array.isArray(rawItems)
        ? rawItems
        : rawItems
        ? [rawItems]
        : [];

      for (const entry of items.slice(0, limitPerFeed)) {
        const it = entry as {
          title?: string;
          link?: string;
          description?: string;
          source?: string | { "#text"?: string };
        };
        const title = stripHtml(it.title || "");
        const link = String(it.link || "").trim();
        if (!title || !link || seenUrls.has(link)) continue;
        seenUrls.add(link);

        const cleanTitle = title.replace(/\s+-\s+[^-]+$/, "").trim() || title;
        const rawSnippet = stripHtml(it.description || "");
        const sourceName =
          typeof it.source === "string"
            ? it.source
            : it.source?.["#text"] || feed.origin;

        const city = detectCity(`${title} ${rawSnippet} ${feed.origin}`);
        const category = detectCategory(`${title} ${rawSnippet}`);

        const aiSummary = await optionalAiSummary(cleanTitle, rawSnippet);
        const fallbackSummary =
          rawSnippet && rawSnippet.length > 35 && rawSnippet !== cleanTitle
            ? rawSnippet.slice(0, 260)
            : `Notícia captada pelo Radar em ${sourceName}. Revise o link original antes de publicar na capa.`;

        results.push({
          channel: feed.channel,
          detected_title: cleanTitle,
          suggested_summary: aiSummary || fallbackSummary,
          city,
          category,
          origin: sourceName,
          source_url: link
        });
      }
    } catch {
      // Continua para os próximos feeds mesmo se um falhar
      continue;
    }
  }

  return results;
}
