import {verifyToken} from "@/lib/server/pdf-token";
import InvoiceDocument from "@/components/invoice/InvoiceDocument";

export const dynamic = "force-dynamic";

export default async function InvoicePdfPage({ searchParams }) {
    const resolvedSearchParams = await Promise.resolve(searchParams);
    const token = resolvedSearchParams?.token;
    const secret = process.env.OMS_PDF_TOKEN_SECRET;

    if (!secret) {
        return (
            <div className="p-8 text-center text-red-600 font-bold">
                Missing OMS_PDF_TOKEN_SECRET
            </div>
        );
    }

    if (!token || typeof token !== "string") {
        return <div className="p-8 text-center text-red-600 font-bold">Missing token</div>;
    }

    let payload = null;
    try {
        payload = verifyToken(token, secret);
    } catch {
        payload = null;
    }

    if (!payload) {
        return <div className="p-8 text-center text-red-600 font-bold">Invalid token</div>;
    }

    return (
        <div className="min-h-screen bg-background p-8">
            <InvoiceDocument data={payload.invoice} />
        </div>
    );
}
