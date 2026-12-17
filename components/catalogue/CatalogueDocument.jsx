"use client";

import {useEffect, useMemo, useState} from "react";
import QRCode from "qrcode";

/**
 * Product catalogue, printed to an A4 PDF by app/api/render-pdf.
 * English only, no prices and no stock: photos, names and a line that sells each product.
 *
 * Layout: cover → product pages (2 rows of 2 big cards; a section title sits above the
 * first row of each section) → closing "order on WhatsApp" page.
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "";
const LOGO = "/jalaram-bapa-image.png";

const C = {
    paper: "#FFFBF5",
    cream: "#FBF1E1",
    saffron: "#E07B12",
    deep: "#8A3B0B",
    ink: "#2B1D12",
    muted: "#7A6656",
    line: "rgba(138, 59, 11, 0.12)",
};

// Big product photos are shrunk to the printed size, so the PDF stays small.
function photoUrl(src, width = 640) {
    if (!src) return null;
    if (/^https:\/\/[^/]+\.supabase\.co\/storage\//.test(src)) {
        return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`; // Next only accepts its configured quality (75)
    }
    return src.startsWith("http") ? src : `${API_BASE_URL}${src}`;
}

function waDigits(phone) {
    const d = String(phone || "").replace(/\D/g, "");
    return d.length === 10 ? `91${d}` : d;
}

function prettyPhone(phone) {
    const d = String(phone || "").replace(/\D/g, "").slice(-10);
    return d.length === 10 ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : phone;
}

function chunk(list, size) {
    const out = [];
    for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
    return out;
}

/** Rows of 2 cards; the first row of each section carries the section title. */
function paginate(sections) {
    const rows = [];
    for (const section of sections) {
        chunk(section.items, 2).forEach((items, i) => rows.push({items, heading: i === 0 ? section : null}));
    }
    return chunk(rows, 2);
}

function Page({children, last, style}) {
    return (
        <section
            style={{
                width: "210mm",
                height: "297mm",
                position: "relative",
                overflow: "hidden",
                background: C.paper,
                color: C.ink,
                breakAfter: last ? "auto" : "page",
                ...style,
            }}
        >
            {children}
        </section>
    );
}

function Brand({business, size = 13}) {
    const logoSrc = business?.logo_url ? photoUrl(business.logo_url, 160) : LOGO;
    return (
        <div style={{display: "flex", alignItems: "center", gap: "3mm"}}>
            {/* eslint-disable-next-line @next/next/no-img-element -- printed by a headless browser */}
            <img src={logoSrc} alt="" style={{width: "9mm", height: "9mm", borderRadius: "2.5mm", objectFit: "cover"}}/>
            <span className="cat-serif" style={{fontSize: size, fontWeight: 700, color: C.deep, letterSpacing: "0.01em"}}>
                {business.name}
            </span>
        </div>
    );
}

function Footer({business, qr, page, total}) {
    return (
        <div style={{
            position: "absolute", left: "12mm", right: "12mm", bottom: "9mm",
            display: "flex", alignItems: "center", gap: "4mm",
            borderTop: `0.3mm solid ${C.line}`, paddingTop: "4mm",
        }}>
            {qr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qr} alt="" style={{width: "17mm", height: "17mm", borderRadius: "1.5mm"}}/>
            ) : null}
            <div style={{flex: 1}}>
                <div style={{fontSize: 12.5, fontWeight: 700, color: C.ink}}>Ask for today&apos;s rates &amp; order on WhatsApp</div>
                <div style={{fontSize: 11.5, color: C.muted, marginTop: "0.8mm"}}>
                    {prettyPhone(business.phone)} · Scan the code to chat with us
                </div>
            </div>
            <div style={{fontSize: 10.5, color: C.muted}}>{page} / {total}</div>
        </div>
    );
}

function Badge({text}) {
    const best = text === "Bestseller";
    return (
        <span style={{
            position: "absolute", top: "3mm", left: "3mm",
            background: best ? C.saffron : "#FFFFFF",
            color: best ? "#FFFFFF" : C.deep,
            border: best ? "none" : `0.3mm solid ${C.line}`,
            fontSize: 10, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase",
            padding: "1.2mm 2.6mm", borderRadius: "10mm",
            boxShadow: "0 1mm 3mm rgba(43,29,18,0.12)",
        }}>
            {best ? "★ " : ""}{text}
        </span>
    );
}

function ProductCard({item}) {
    const src = photoUrl(item.image);
    return (
        <div style={{
            background: "#FFFFFF", borderRadius: "5mm", overflow: "hidden",
            border: `0.3mm solid ${C.line}`, boxShadow: "0 1.5mm 5mm rgba(138,59,11,0.06)",
            display: "flex", flexDirection: "column", height: "100%",
        }}>
            <div style={{position: "relative", height: "64mm", background: C.cream}}>
                {src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={src} alt="" style={{width: "100%", height: "100%", objectFit: "cover"}}/>
                ) : (
                    <div style={{height: "100%", display: "grid", placeItems: "center"}}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={LOGO} alt="" style={{width: "22mm", height: "22mm", borderRadius: "5mm", opacity: 0.9}}/>
                    </div>
                )}
                {item.badge ? <Badge text={item.badge}/> : null}
            </div>
            <div style={{padding: "4mm 5mm 4.5mm", display: "flex", flexDirection: "column", gap: "1.8mm", flex: 1}}>
                <div className="cat-serif" style={{fontSize: 17, fontWeight: 700, lineHeight: 1.2, color: C.ink}}>
                    {item.name}
                </div>
                <div style={{fontSize: 12, lineHeight: 1.45, color: C.muted}}>{item.tagline}</div>
                {item.sizes?.length ? (
                    <div style={{display: "flex", gap: "1.5mm", flexWrap: "wrap", marginTop: "auto", paddingTop: "1mm"}}>
                        {item.sizes.map((s) => (
                            <span key={s} style={{
                                fontSize: 10.5, fontWeight: 600, color: C.deep, background: C.cream,
                                padding: "0.8mm 2.4mm", borderRadius: "10mm",
                            }}>{s}</span>
                        ))}
                    </div>
                ) : null}
            </div>
        </div>
    );
}

function SectionTitle({section}) {
    const count = section.items.length;
    return (
        <div style={{display: "flex", alignItems: "baseline", gap: "3mm", margin: "0 0 4mm"}}>
            <span style={{width: "6mm", height: "1mm", background: C.saffron, borderRadius: "1mm", alignSelf: "center"}}/>
            <h2 className="cat-serif" style={{fontSize: 24, fontWeight: 700, color: C.deep, margin: 0}}>{section.title}</h2>
            <span style={{fontSize: 12, color: C.muted}}>{count} {count === 1 ? "variety" : "varieties"}</span>
        </div>
    );
}

function Cover({data, qr, total}) {
    const {business, highlights, sections} = data;
    const hero = sections.flatMap((s) => s.items).find((i) => i.badge === "Bestseller" && i.image)
        || sections.find((s) => s.key === "khakhra")?.items.find((i) => i.image)
        || sections.flatMap((s) => s.items).find((i) => i.image);
    const hasKhakhra = sections.some((s) => s.key === "khakhra");

    return (
        <Page>
            {/* Warm wash behind the photo */}
            <div style={{
                position: "absolute", inset: 0,
                background: `radial-gradient(120mm 120mm at 100% 0%, ${C.cream} 0%, transparent 70%),
                             radial-gradient(90mm 90mm at 0% 100%, #FDE7C8 0%, transparent 70%)`,
            }}/>
            <div style={{position: "relative", padding: "14mm 14mm 0"}}>
                <Brand business={business} size={15}/>

                <div style={{marginTop: "11mm", fontSize: 12, fontWeight: 700, letterSpacing: "0.22em", color: C.saffron}}>
                    PRODUCT CATALOGUE
                </div>
                <h1 className="cat-serif" style={{fontSize: 46, lineHeight: 1.05, fontWeight: 700, margin: "3mm 0 0", color: C.ink}}>
                    Crispy. Handmade.<br/>Made with love.
                </h1>
                <p style={{fontSize: 14.5, lineHeight: 1.55, color: C.muted, margin: "5mm 0 0", maxWidth: "150mm"}}>
                    Traditional Gujarati khakhra and snacks from {business.name}: fresh, light and full of
                    flavour. Perfect with chai, on the go, or for your shop shelf.
                </p>

                {hasKhakhra ? (
                    <div style={{display: "flex", gap: "2.5mm", flexWrap: "wrap", marginTop: "7mm"}}>
                        {highlights.map((h) => (
                            <span key={h} style={{
                                fontSize: 12, fontWeight: 700, color: C.deep, background: "#FFFFFF",
                                border: `0.3mm solid ${C.line}`, padding: "1.8mm 4mm", borderRadius: "10mm",
                            }}>✓ {h}</span>
                        ))}
                    </div>
                ) : null}

                <div style={{
                    marginTop: "8mm", height: "96mm", borderRadius: "7mm", overflow: "hidden",
                    background: C.cream, boxShadow: "0 3mm 10mm rgba(138,59,11,0.14)", position: "relative",
                }}>
                    {hero ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={photoUrl(hero.image, 1080)} alt="" style={{width: "100%", height: "100%", objectFit: "cover"}}/>
                    ) : null}
                    {hero ? (
                        <span className="cat-serif" style={{
                            position: "absolute", left: "5mm", bottom: "5mm", background: "rgba(255,251,245,0.92)",
                            padding: "2mm 4mm", borderRadius: "3mm", fontSize: 14, fontWeight: 700, color: C.deep,
                        }}>{hero.name}</span>
                    ) : null}
                </div>

                <div style={{marginTop: "8mm", display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "3mm"}}>
                    {sections.map((s) => (
                        <div key={s.key} style={{
                            background: "#FFFFFF", border: `0.3mm solid ${C.line}`, borderRadius: "3.5mm", padding: "3mm 4mm",
                        }}>
                            <div className="cat-serif" style={{fontSize: 14, fontWeight: 700, color: C.ink}}>{s.title}</div>
                            <div style={{fontSize: 11, color: C.muted, marginTop: "0.5mm"}}>
                                {s.items.length} {s.items.length === 1 ? "variety" : "varieties"}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            <Footer business={business} qr={qr} page={1} total={total}/>
        </Page>
    );
}

function ProductPage({data, rows, qr, page, total}) {
    return (
        <Page>
            <div style={{padding: "11mm 12mm 0"}}>
                <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6mm"}}>
                    <Brand business={data.business}/>
                    <span style={{fontSize: 10.5, fontWeight: 700, letterSpacing: "0.18em", color: C.saffron}}>CATALOGUE</span>
                </div>
                {rows.map((row, i) => (
                    <div key={i} style={{marginBottom: "6mm"}}>
                        {row.heading ? <SectionTitle section={row.heading}/> : null}
                        <div style={{display: "grid", gridTemplateColumns: "1fr 1fr", gap: "5mm", height: "96mm"}}>
                            {row.items.map((item) => <ProductCard key={item.name} item={item}/>)}
                        </div>
                    </div>
                ))}
            </div>
            <Footer business={data.business} qr={qr} page={page} total={total}/>
        </Page>
    );
}

function Closing({data, qr, total}) {
    const {business} = data;
    return (
        <Page last style={{display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center"}}>
            <div style={{
                position: "absolute", inset: 0,
                background: `radial-gradient(130mm 130mm at 50% 40%, ${C.cream} 0%, transparent 72%)`,
            }}/>
            <div style={{position: "relative", padding: "0 20mm"}}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={LOGO} alt="" style={{width: "24mm", height: "24mm", borderRadius: "6mm", margin: "0 auto"}}/>
                <h2 className="cat-serif" style={{fontSize: 38, fontWeight: 700, color: C.ink, margin: "8mm 0 0"}}>
                    Liked what you saw?
                </h2>
                <p style={{fontSize: 15, lineHeight: 1.55, color: C.muted, margin: "4mm auto 0", maxWidth: "130mm"}}>
                    Scan the code or message us on WhatsApp for today&apos;s rates. We&apos;ll get your order
                    packed fresh.
                </p>
                {qr ? (
                    <div style={{
                        margin: "10mm auto 0", width: "62mm", padding: "5mm", background: "#FFFFFF",
                        borderRadius: "6mm", border: `0.3mm solid ${C.line}`, boxShadow: "0 3mm 10mm rgba(138,59,11,0.12)",
                    }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={qr} alt="" style={{width: "100%", display: "block"}}/>
                    </div>
                ) : null}
                <div className="cat-serif" style={{fontSize: 22, fontWeight: 700, color: C.deep, marginTop: "8mm"}}>
                    {prettyPhone(business.phone)}
                </div>
                <div style={{fontSize: 13, color: C.muted, marginTop: "2mm"}}>{business.name} · {business.address}</div>
                <div style={{fontSize: 12, color: C.muted, marginTop: "10mm"}}>{total} / {total}</div>
            </div>
        </Page>
    );
}

export default function CatalogueDocument({data}) {
    const [qr, setQr] = useState(null);
    const [qrDone, setQrDone] = useState(false);
    const pages = useMemo(() => paginate(data.sections || []), [data]);
    const total = pages.length + 2;

    const phone = waDigits(data.business?.phone);

    useEffect(() => {
        if (!phone) return;
        const link = `https://wa.me/${phone}?text=${encodeURIComponent("Hi! I saw your catalogue. Please share today's rates.")}`;
        QRCode.toDataURL(link, {margin: 1, width: 600, color: {dark: C.ink, light: "#FFFFFF"}})
            .then(setQr)
            .catch(() => setQr(null))
            .finally(() => setQrDone(true));
    }, [phone]);

    // Ready to print once the WhatsApp QR is drawn (or there is no number to draw).
    const ready = !phone || qrDone;

    return (
        <div id="catalogue-root" data-ready={ready ? "1" : "0"} style={{background: C.paper}}>
            <Cover data={data} qr={qr} total={total}/>
            {pages.map((rows, i) => (
                <ProductPage key={i} data={data} rows={rows} qr={qr} page={i + 2} total={total}/>
            ))}
            <Closing data={data} qr={qr} total={total}/>
        </div>
    );
}
