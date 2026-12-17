"use client";
import Image from "next/image";
import {LanguageSegmented} from "@/components/LanguageSwitch";
import {FadeInItem} from "@/components/motion";
import {useT} from "@/lib/i18n";
import {haptic} from "@/lib/haptics";
import {Eye, EyeOff, LockKeyhole, NotebookTabs} from "@/components/icons";
import {useState} from "react";
import {useAuth} from "@/lib/auth-context";
import {useRouter} from "next/navigation";
import {login, logout} from "@/lib/auth";
import {toast} from "sonner";
import {Spinner} from "@/components/ui/spinner";

export default function Login() {
    const t = useT();
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loggingIn, setLoggingIn] = useState(false);
    const {setAccessToken, isAdminPortal} = useAuth();
    const router = useRouter();

    async function handleLogin(e) {
        e?.preventDefault?.();
        if (loggingIn) return;

        setLoggingIn(true);
        try {
            const data = await login(phone, password);
            if (isAdminPortal && !data.is_super_admin) {
                await logout().catch(() => {});
                setAccessToken(null);
                haptic("error");
                toast.error("Super-admin access required for this portal");
                return;
            }
            setAccessToken(data.access_token);
            if (isAdminPortal) {
                router.push("/");
            } else if (!data.active_tenant && data.is_super_admin) {
                router.push("/super-admin");
            } else {
                router.push("/");
            }
        } catch (error) {
            haptic("error");
            toast.error(error.message);
        } finally {
            setLoggingIn(false);
        }
    }

    return (
        <div className="flex min-h-dvh flex-col items-center justify-center gap-5 px-4 py-10">
            <FadeInItem className="w-full max-w-sm">
                <LanguageSegmented layoutId="login-lang-pill"/>
            </FadeInItem>
            <FadeInItem index={1} className="glass w-full max-w-sm rounded-[2rem] p-5 sm:p-7">
                <div className="mb-6 flex flex-col items-center gap-3 text-center">
                    <Image src="/jalaram-bapa-image.png" width={72} height={72} alt="" priority className="rounded-2xl shadow-md"/>
                    <div>
                        <p className="text-base font-medium text-muted-foreground">
                            {isAdminPortal ? "Platform Super-Admin Portal" : t("login.welcome")}
                        </p>
                        <h1 className="text-2xl font-bold">{t("app.name")}</h1>
                    </div>
                </div>
                <form className="space-y-5" onSubmit={handleLogin}>
                    <div className="space-y-1.5">
                        <label htmlFor="phoneNumber" className="block text-base font-semibold">{t("login.phone")}</label>
                        <div className="relative">
                            <NotebookTabs className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"/>
                            <input
                                className="h-14 w-full rounded-2xl border-2 border-input bg-background pl-12 pr-4 text-lg outline-none transition-colors focus:border-blue-500"
                                type="tel"
                                inputMode="tel"
                                id="phoneNumber"
                                name="phoneNumber"
                                placeholder={t("login.phonePlaceholder")}
                                required
                                autoComplete="tel"
                                onChange={(e) => setPhone(e.target.value)}
                            />
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <label htmlFor="password" className="block text-base font-semibold">{t("login.password")}</label>
                        <div className="relative">
                            <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"/>
                            <input
                                className="h-14 w-full rounded-2xl border-2 border-input bg-background pl-12 pr-14 text-lg outline-none transition-colors focus:border-blue-500"
                                type={showPassword ? "text" : "password"}
                                id="password"
                                name="password"
                                placeholder={t("login.passwordPlaceholder")}
                                required
                                autoComplete="current-password"
                                onChange={(e) => setPassword(e.target.value)}
                            />
                            <button
                                type="button"
                                aria-label={showPassword ? t("login.hide") : t("login.show")}
                                className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                                onClick={() => setShowPassword((v) => !v)}
                            >
                                {showPassword ? <EyeOff className="h-5 w-5"/> : <Eye className="h-5 w-5"/>}
                            </button>
                        </div>
                    </div>
                    <button
                        type="submit"
                        disabled={loggingIn}
                        className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-blue-500 to-blue-700 text-lg font-bold text-white shadow-lg shadow-blue-600/30 disabled:opacity-70"
                    >
                        {loggingIn ? <><Spinner className="h-5 w-5"/> {t("login.loading")}</> : t("login.button")}
                    </button>
                </form>
            </FadeInItem>
            <p className="text-sm text-muted-foreground">{t("login.footer")}</p>
        </div>
    );
}
