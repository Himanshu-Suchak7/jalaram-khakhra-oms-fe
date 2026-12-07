import {API_BASE_URL, authenticatedFetch} from "@/lib/api";
import {parseApiError} from "@/lib/orders";

export const CATALOGUE_FILE_NAME = "Jalaram-Khakhra-Catalogue.pdf";

/** The product catalogue PDF (made by the server, re-made only when products change). */
export async function fetchCataloguePdf() {
    const response = await authenticatedFetch(`${API_BASE_URL}/catalogue/pdf`);
    if (!response.ok) throw new Error(await parseApiError(response));
    return response.blob();
}
