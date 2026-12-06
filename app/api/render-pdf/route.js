import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import {verifyToken} from "@/lib/server/pdf-token";

/**
 * Bill PDF renderer (runs on Vercel's Node servers).
 * The backend posts a signed invoice token; we open our own /invoice-pdf page with it
 * in headless Chromium and return A4 PDF bytes. Only tokens signed with
 * OMS_PDF_TOKEN_SECRET are accepted, so this can't be used to render other pages.
 *
 * Python on Vercel can't start Playwright's browser (missing system libraries);
 * @sparticuz/chromium ships everything it needs.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const TIMEOUT = 30000;

async function launch() {
    // Local dev (Windows/Mac): use an installed Chrome. On Vercel: the bundled Chromium.
    if (process.env.CHROME_PATH) {
        return puppeteer.launch({executablePath: process.env.CHROME_PATH, headless: true});
    }
    return puppeteer.launch({
        args: chromium.args,
        defaultViewport: {width: 1280, height: 720},
        executablePath: await chromium.executablePath(),
        headless: true,
    });
}

export async function POST(request) {
    const secret = process.env.OMS_PDF_TOKEN_SECRET;
    if (!secret) return Response.json({detail: "PDF secret not set"}, {status: 500});

    const body = await request.json().catch(() => ({}));
    const token = typeof body?.token === "string" ? body.token : "";
    if (!token || !verifyToken(token, secret)) {
        return Response.json({detail: "Invalid or expired token"}, {status: 401});
    }

    // Dev servers listening on 0.0.0.0 report that as their host; a browser can't open it.
    const self = new URL(request.url);
    if (self.hostname === "0.0.0.0") self.hostname = "127.0.0.1";
    const origin = self.origin;
    const url = `${origin}/invoice-pdf?token=${encodeURIComponent(token)}`;

    let browser;
    try {
        browser = await launch();
        const page = await browser.newPage();
        await page.setViewport({width: 1280, height: 720});
        await page.goto(url, {waitUntil: "networkidle0", timeout: TIMEOUT});
        await page.waitForSelector("#invoice-root", {timeout: TIMEOUT});
        // Wait for images (logo, UPI QR) and web fonts before printing.
        await page.evaluate(async () => {
            await Promise.all(Array.from(document.images).map((img) => img.complete ? null : new Promise((r) => {
                img.addEventListener("load", r, {once: true});
                img.addEventListener("error", r, {once: true});
            })));
            await document.fonts?.ready;
        });
        const pdf = await page.pdf({
            format: "A4",
            printBackground: true,
            margin: {top: "0mm", right: "0mm", bottom: "0mm", left: "0mm"},
        });
        return new Response(pdf, {
            headers: {"content-type": "application/pdf", "cache-control": "no-store"},
        });
    } catch (e) {
        // Never log the token: it carries the customer's bill details.
        console.error("render-pdf failed:", String(e?.message || e).replace(/token=[^\s&]+/g, "token=…"));
        return Response.json({detail: "Could not render the PDF"}, {status: 500});
    } finally {
        await browser?.close().catch(() => {});
    }
}
