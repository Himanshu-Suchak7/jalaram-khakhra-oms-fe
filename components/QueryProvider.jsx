"use client";

import {QueryClient} from "@tanstack/react-query";
import {PersistQueryClientProvider} from "@tanstack/react-query-persist-client";
import {createSyncStoragePersister} from "@tanstack/query-sync-storage-persister";
import {ReactQueryDevtools} from "@tanstack/react-query-devtools";
import {useState} from "react";
import {usePathname} from "next/navigation";
import {QUERY_CACHE_KEY, shouldPersistQuery} from "@/lib/query-cache";

const DAY = 24 * 60 * 60 * 1000;

export default function QueryProvider({children}) {
    const pathname = usePathname();
    const [queryClient] = useState(() => new QueryClient({
        defaultOptions: {
            queries: {
                staleTime: 60 * 1000,
                // Keep data around long enough to be saved and shown on the next app open.
                gcTime: DAY,
            },
        },
    }));
    const [persister] = useState(() => createSyncStoragePersister({
        storage: typeof window === "undefined" ? undefined : window.localStorage,
        key: QUERY_CACHE_KEY,
        throttleTime: 1000,
    }));

    // The PDF page is printed by a headless browser: no saved data there.
    if (pathname === "/invoice-pdf" || pathname === "/catalogue-pdf") {
        return <PersistQueryClientProvider client={queryClient} persistOptions={{persister, maxAge: 0}}>{children}</PersistQueryClientProvider>;
    }

    return (
        <PersistQueryClientProvider
            client={queryClient}
            persistOptions={{
                persister,
                maxAge: DAY,
                // Bump when the shape of saved data changes, so old saves are thrown away.
                buster: "v1",
                dehydrateOptions: {shouldDehydrateQuery: shouldPersistQuery},
            }}
        >
            {children}
            {process.env.NODE_ENV === "development" ? <ReactQueryDevtools initialIsOpen={false}/> : null}
        </PersistQueryClientProvider>
    );
}
