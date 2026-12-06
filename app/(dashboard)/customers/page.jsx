import {redirect} from "next/navigation";

// Customers now live in the Orders page ("Customers" tab = khata).
export default function CustomersRedirect() {
    redirect("/orders?tab=customers");
}
