import {redirect} from "next/navigation";

// The order screen is now also the bill (with WhatsApp / PDF / edit).
export default async function OrderRedirect({params}) {
    const {id} = await params;
    redirect(`/orders/${id}/edit`);
}
