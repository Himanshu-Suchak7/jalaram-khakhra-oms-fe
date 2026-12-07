import {API_BASE_URL, authenticatedFetch} from "@/lib/api";
import {parseApiError} from "@/lib/orders";

async function call(path, options = {}) {
    const response = await authenticatedFetch(`${API_BASE_URL}/whatsapp${path}`, {
        ...options,
        headers: {"Content-Type": "application/json", ...(options.headers || {})},
    });
    if (!response.ok) throw new Error(await parseApiError(response));
    return response.json();
}

/** {configured, state: idle|connecting|qr|connected|logged_out|offline, me: {phone,name}, qr: dataURL (admin)} */
export const getWhatsAppStatus = () => call("/status");
export const connectWhatsApp = () => call("/connect", {method: "POST"});
export const pairWhatsApp = (phone) => call("/pair", {method: "POST", body: JSON.stringify({phone})});
export const logoutWhatsApp = () => call("/logout", {method: "POST"});
export const sendBillOnWhatsApp = (orderId, caption) =>
    call(`/orders/${orderId}/send-bill`, {method: "POST", body: JSON.stringify({caption})});

/** Catalogue PDF from the shop number, to one number (never a list). */
export const sendCatalogueOnWhatsApp = (phone) =>
    call("/send-catalogue", {method: "POST", body: JSON.stringify({phone})});
