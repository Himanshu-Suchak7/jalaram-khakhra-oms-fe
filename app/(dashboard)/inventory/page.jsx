import {redirect} from "next/navigation";

// Inventory now lives inside the Products page (stock + Add/Remove on each product).
export default function InventoryRedirect() {
    redirect("/products");
}
