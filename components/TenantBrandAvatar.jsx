"use client";

import {useState} from "react";
import {cn} from "@/lib/utils";

const DEFAULT_LOGO = "/jalaram-bapa-image.png";

export function TenantBrandAvatar({name, logoUrl, size = "md", className}) {
    const [failedSrc, setFailedSrc] = useState(null);
    const dims = size === "sm" ? "h-8 w-8 rounded-lg" : size === "lg" ? "h-14 w-14 rounded-2xl" : "h-10 w-10 rounded-xl";
    const src = logoUrl && failedSrc !== logoUrl ? logoUrl : DEFAULT_LOGO;

    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={src}
            alt={name || "Workspace"}
            onError={() => {
                if (src !== DEFAULT_LOGO) setFailedSrc(logoUrl);
            }}
            className={cn("shrink-0 object-cover border border-black/10 dark:border-white/10 bg-white", dims, className)}
        />
    );
}
