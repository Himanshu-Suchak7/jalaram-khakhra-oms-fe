#!/usr/bin/env node
/**
 * Makes Gujarati + Hindi app text from lib/i18n/en.js using Sarvam AI.
 *
 * Uses Sarvam's chat model (sarvam-105b) instead of the plain translate endpoint:
 * the plain one translates short button words without context and gets them wrong
 * ("Delivered" -> "famous", "Low stock" -> "slow market"). The chat model gets each
 * screen's lines together with their key names and a description of the app.
 *
 *   npm run translate            -> translate only new / changed English lines
 *   npm run translate -- --all   -> translate everything again
 *
 * Needs TRANSLATE_API_KEY in .env.local (Sarvam "API subscription key").
 * Runs once on your PC; the app itself never calls Sarvam (fast, works on weak
 * internet, key never reaches the phone).
 *
 * Output:  lib/i18n/gu.js, lib/i18n/hi.js          (generated: don't edit by hand)
 * Fixes:   lib/i18n/overrides.gu.js / overrides.hi.js (hand-checked words; always win)
 * Memory:  lib/i18n/translate-cache.json           (English text -> translation, saves credits)
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {fileURLToPath} from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const I18N = path.join(ROOT, "lib", "i18n");
const TARGETS = {gu: "Gujarati", hi: "Hindi"};
const ENDPOINT = "https://api.sarvam.ai/v1/chat/completions";
const MODEL = "sarvam-105b";
const BATCH = 25;      // lines per request (same screen together = better context)
const CONCURRENCY = 2;
const FORCE_ALL = process.argv.includes("--all");

// Keys whose text must stay exactly as in English (symbols, brand codes).
const KEEP_ENGLISH = new Set(["common.perKg", "payment.upi", "customers.whatsapp"]);

const SYSTEM_PROMPT = (lang) => `You translate the screen text of a mobile order-management app.
The user is a 50+ year old owner of a small khakhra (Gujarati snack) business in Gujarat, India.
He takes orders from shops, delivers khakhra, collects money (khata) and keeps stock in kg.

Rules:
- Write simple, everyday spoken ${lang} in ${lang} script, the way shopkeepers talk. Not bookish or government-style.
- Words people already say in English (order, stock, payment, delivery, UPI, PDF, WhatsApp, bill, kg) may stay as those words but written in ${lang} script.
- Short texts are buttons, tabs, filters or status badges: translate their meaning in this app (the key name tells you where it is shown).
- Keep the same meaning and roughly the same length. Buttons stay short.
- Keep every {placeholder} exactly as it is (do not translate the word inside braces).
- Keep emojis, ₹, %, numbers and line breaks exactly.
- "Jalaram Khakhra" is the business name: write it in ${lang} script.
- Reply ONLY with one JSON object mapping each given key to its translation. No explanation, no code fences.`;

// ---------- helpers ----------

/** Load a `const x = {...}; export default x;` file without needing ESM config. */
function loadDict(file) {
    if (!fs.existsSync(file)) return {};
    const src = fs.readFileSync(file, "utf8")
        .replace(/export\s+default\s+\w+\s*;?/, "")
        .replace(/^\s*(const|let|var)\s+(\w+)\s*=/m, "__out =");
    const ctx = {__out: {}};
    vm.runInNewContext(src, ctx);
    return ctx.__out;
}

function readApiKey() {
    if (process.env.TRANSLATE_API_KEY) return process.env.TRANSLATE_API_KEY.trim();
    const envFile = path.join(ROOT, ".env.local");
    if (!fs.existsSync(envFile)) return "";
    const line = fs.readFileSync(envFile, "utf8").split(/\r?\n/).find((l) => l.startsWith("TRANSLATE_API_KEY="));
    return line ? line.slice("TRANSLATE_API_KEY=".length).trim().replace(/^["']|["']$/g, "") : "";
}

const placeholdersOf = (s) => (s.match(/\{\w+\}/g) || []).sort().join(",");

async function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
}

/** Pull the JSON object out of the model's reply (tolerates code fences / stray text). */
function parseReply(text) {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start < 0 || end <= start) throw new Error("no JSON in reply");
    return JSON.parse(text.slice(start, end + 1));
}

/** The model sometimes writes a line break as the two characters "\n". */
const cleanup = (v) => String(v).replace(/\\n/g, "\n").replace(/[ \t]+\n/g, "\n").trim();

/** Translate {key: english} -> {key: translated}. Throws on API errors. */
async function translateBatch(apiKey, items, lang) {
    for (let attempt = 1; attempt <= 4; attempt++) {
        const res = await fetch(ENDPOINT, {
            method: "POST",
            headers: {"api-subscription-key": apiKey, "Content-Type": "application/json"},
            body: JSON.stringify({
                model: MODEL,
                temperature: 0.2,
                max_tokens: 12000,         // it "thinks" first; give room for the answer
                reasoning_effort: "low",
                messages: [
                    {role: "system", content: SYSTEM_PROMPT(lang)},
                    {role: "user", content: JSON.stringify(items, null, 1)},
                ],
            }),
        });
        if (res.status === 401 || res.status === 403) throw new Error("API key not accepted (check TRANSLATE_API_KEY)");
        if (res.status === 429 || res.status >= 500) {
            await sleep(2000 * attempt);
            continue;
        }
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${JSON.stringify(data).slice(0, 200)}`);
        const reply = data?.choices?.[0]?.message?.content;
        if (!reply) {
            if (attempt < 4) continue; // ran out of room while thinking: try again
            throw new Error(`empty reply (${data?.choices?.[0]?.finish_reason})`);
        }
        try {
            const parsed = parseReply(reply);
            return Object.fromEntries(Object.entries(parsed).map(([k, v]) => [k, cleanup(v)]));
        } catch (e) {
            if (attempt < 4) continue;
            throw e;
        }
    }
    throw new Error("gave up after retries (rate limit / server busy)");
}

function writeDict(file, name, header, dict, order) {
    const lines = order.filter((k) => dict[k] !== undefined).map((k) => `    ${JSON.stringify(k)}: ${JSON.stringify(dict[k])},`);
    fs.writeFileSync(file, `${header}\nconst ${name} = {\n${lines.join("\n")}\n};\n\nexport default ${name};\n`, "utf8");
}

// ---------- main ----------

const apiKey = readApiKey();
if (!apiKey) {
    console.error("TRANSLATE_API_KEY is missing. Add it to oms-frontend/.env.local, then run again.");
    process.exit(1);
}

const en = loadDict(path.join(I18N, "en.js"));
const keys = Object.keys(en);
const cacheFile = path.join(I18N, "translate-cache.json");
const cache = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, "utf8")) : {};
let charsSent = 0;
const problems = [];
const cacheKey = (k) => `${k}::${en[k]}`; // same English can mean different things on different screens

for (const [lang, langName] of Object.entries(TARGETS)) {
    cache[lang] ??= {};
    const overrides = loadDict(path.join(I18N, `overrides.${lang}.js`));
    const todo = keys.filter((k) => !KEEP_ENGLISH.has(k) && !overrides[k] && (FORCE_ALL || !cache[lang][cacheKey(k)]));
    console.log(`\n${lang}: ${todo.length} to translate (${keys.length - todo.length} already done / kept)`);

    // Batches follow the order of en.js, so one batch is mostly one screen.
    const batches = [];
    for (let i = 0; i < todo.length; i += BATCH) batches.push(todo.slice(i, i + BATCH));

    let done = 0;
    let stop = false;
    const accept = (k, v) => {
        if (typeof v !== "string" || !v.trim()) return false;
        if (placeholdersOf(v) !== placeholdersOf(en[k])) return false;
        cache[lang][cacheKey(k)] = v;
        return true;
    };

    await Promise.all(Array.from({length: CONCURRENCY}, async () => {
        while (batches.length && !stop) {
            const batch = batches.shift();
            const items = Object.fromEntries(batch.map((k) => [k, en[k]]));
            let missing = batch;
            try {
                const out = await translateBatch(apiKey, items, langName);
                charsSent += batch.reduce((n, k) => n + en[k].length, 0);
                missing = batch.filter((k) => !accept(k, out[k]));
                // Second chance one by one for anything missing or with broken {placeholders}.
                for (const k of missing.splice(0)) {
                    try {
                        const one = await translateBatch(apiKey, {[k]: en[k]}, langName);
                        if (!accept(k, one[k])) problems.push(`${lang} ${k}: bad translation -> ${JSON.stringify(one[k])}`);
                    } catch (e) {
                        problems.push(`${lang} ${k}: ${e.message}`);
                    }
                }
            } catch (e) {
                problems.push(`${lang} batch starting ${batch[0]}: ${e.message}`);
                if (/API key/.test(e.message)) stop = true;
            }
            done += batch.length;
            console.log(`  ${Math.min(done, todo.length)}/${todo.length}`);
            fs.writeFileSync(cacheFile, JSON.stringify(cache, null, 2), "utf8"); // keep progress
        }
    }));

    const result = {};
    for (const k of keys) {
        if (overrides[k]) result[k] = overrides[k];
        else if (KEEP_ENGLISH.has(k)) result[k] = en[k];
        else if (cache[lang][cacheKey(k)]) result[k] = cache[lang][cacheKey(k)];
        // missing -> app falls back to English for that line
    }
    writeDict(
        path.join(I18N, `${lang}.js`),
        lang,
        `// GENERATED by scripts/translate.mjs (Sarvam AI, sarvam-105b). Do not edit by hand:\n// put corrections in overrides.${lang}.js and run \`npm run translate\` again.`,
        result,
        keys,
    );
    console.log(`  wrote lib/i18n/${lang}.js (${Object.keys(result).length}/${keys.length} lines)`);
}

console.log(`\nEnglish characters sent to Sarvam this run: ${charsSent}`);
if (problems.length) {
    console.log(`\nCheck these (${problems.length}):`);
    problems.forEach((p) => console.log("  - " + p));
    process.exitCode = 2;
} else {
    console.log("No problems found.");
}
