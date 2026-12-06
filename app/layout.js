import {Geist, Geist_Mono, Noto_Sans_Gujarati, Noto_Sans_Devanagari} from "next/font/google";
import "./globals.css";
import {AuthProvider} from "@/lib/auth-context";
import {Toaster} from "@/components/ui/sonner";
import QueryProvider from "@/components/QueryProvider";
import {ThemeProvider} from "@/components/theme-provider";
import {LanguageProvider} from "@/lib/i18n";
import {MotionProvider} from "@/components/motion";

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

// Gujarati + Hindi letters (Geist has none). Loaded only when those letters appear.
const notoGujarati = Noto_Sans_Gujarati({
    variable: "--font-gujarati",
    subsets: ["gujarati"],
    weight: ["400", "500", "600", "700"],
    preload: false,
});
const notoDevanagari = Noto_Sans_Devanagari({
    variable: "--font-devanagari",
    subsets: ["devanagari"],
    weight: ["400", "500", "600", "700"],
    preload: false,
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata = {
    title: "Jalaram Khakhra",
    description: "Order Management System for Jalaram Khakhra",
    icons: {
        icon: '/jalaram-bapa-image.png',
        shortcut: '/jalaram-bapa-image.png',
        apple: '/jalaram-bapa-image.png',
    },
    appleWebApp: {
        title: "Jalaram Khakhra",
        statusBarStyle: "default",
        capable: true,
    },
};

export const viewport = {
    width: "device-width",
    initialScale: 1,
    // Lets the bottom bar sit above the iPhone home indicator (safe-area insets).
    viewportFit: "cover",
    themeColor: [
        {media: "(prefers-color-scheme: light)", color: "#ffffff"},
        {media: "(prefers-color-scheme: dark)", color: "#0a0a0a"},
    ],
};

export default function RootLayout({children}) {
    return (
        <html lang="en" suppressHydrationWarning>
        <body
            suppressHydrationWarning
            className={`${geistSans.variable} ${geistMono.variable} ${notoGujarati.variable} ${notoDevanagari.variable} antialiased`}
        >
        <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
        >
            <LanguageProvider>
                <MotionProvider>
                <AuthProvider>
                    <QueryProvider>
                        {children}
                    </QueryProvider>
                    <Toaster position={'top-center'} richColors closeButton/>
                </AuthProvider>
                </MotionProvider>
            </LanguageProvider>
        </ThemeProvider>
        </body>
        </html>
    );
}
