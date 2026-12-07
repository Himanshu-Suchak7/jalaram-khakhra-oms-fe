import {Fraunces} from "next/font/google";
import CatalogueClient from "./CatalogueClient";

// Print page for the product catalogue. It has no data of its own: app/api/render-pdf
// hands it the signed catalogue (window.__CATALOGUE__) before the page loads, so opening
// this address in a normal browser shows nothing.
const fraunces = Fraunces({subsets: ["latin"], weight: ["600", "700"], variable: "--font-cat-serif"});

export const dynamic = "force-static";

export default function CataloguePdfPage() {
    return (
        <div className={fraunces.variable}>
            <style>{`
                .cat-serif { font-family: var(--font-cat-serif), Georgia, serif; }
                @page { size: A4; margin: 0; }
                html, body { background: #FFFBF5 !important; }
            `}</style>
            <CatalogueClient/>
        </div>
    );
}
