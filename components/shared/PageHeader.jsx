import Link from "next/link";
import MainButton from "@/components/MainButton";

/**
 * Page title row. Pass `buttonHref` for navigation (fast client-side link, no page reload)
 * or `onButtonClick` for actions like opening a sheet.
 */
export default function PageHeader({title, description, buttonContent, buttonIcon: Icon, onButtonClick, buttonHref, children}) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <div className="min-w-0 space-y-1">
                <h1 className="text-2xl font-bold leading-tight sm:text-3xl lg:text-4xl">{title}</h1>
                {description && <p className="text-base text-muted-foreground sm:text-lg">{description}</p>}
            </div>
            {(children || buttonContent) && (
                <div className="flex flex-wrap items-center gap-3">
                    {children}
                    {buttonContent && buttonHref && (
                        <Link
                            href={buttonHref}
                            className="inline-flex h-12 items-center gap-2 rounded-xl bg-blue-600 px-5 text-base font-bold text-white shadow-sm transition-colors hover:bg-blue-700"
                        >
                            {Icon && <Icon className="h-5 w-5"/>}
                            {buttonContent}
                        </Link>
                    )}
                    {buttonContent && !buttonHref && (
                        <MainButton content={buttonContent} Icon={Icon} onClick={onButtonClick}/>
                    )}
                </div>
            )}
        </div>
    );
}
