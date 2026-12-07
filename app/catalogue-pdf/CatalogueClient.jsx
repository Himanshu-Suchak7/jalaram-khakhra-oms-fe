"use client";

import {useSyncExternalStore} from "react";
import CatalogueDocument from "@/components/catalogue/CatalogueDocument";

const noopSubscribe = () => () => {};

export default function CatalogueClient() {
    const data = useSyncExternalStore(noopSubscribe, () => window.__CATALOGUE__ || null, () => null);
    if (!data?.sections) return null;
    return <CatalogueDocument data={data}/>;
}
