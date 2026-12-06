// Display helpers shared by orders and customers screens.

const LOCALES = {en: "en-IN", gu: "gu-IN", hi: "hi-IN"};

export function formatDate(iso, lang = "en") {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString(LOCALES[lang] || "en-IN", {day: "numeric", month: "short", year: "numeric"});
}

/** "OrderStatus.FULFILLED" / "fulfilled" / "FULFILLED" -> "FULFILLED" */
export function normStatus(value) {
    return String(value || "").split(".").pop().toUpperCase();
}

/** Digits only, with India's 91 in front of a 10-digit mobile number (for wa.me / tel:). */
export function phoneForWhatsApp(phone) {
    const digits = String(phone || "").replace(/\D/g, "");
    if (digits.length === 10) return `91${digits}`;
    if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
    return digits;
}

export function whatsAppLink(phone, text) {
    const number = phoneForWhatsApp(phone);
    const q = text ? `?text=${encodeURIComponent(text)}` : "";
    return number ? `https://wa.me/${number}${q}` : `https://wa.me/${q}`;
}

export function telLink(phone) {
    const digits = String(phone || "").replace(/[^\d+]/g, "");
    return `tel:${digits}`;
}
