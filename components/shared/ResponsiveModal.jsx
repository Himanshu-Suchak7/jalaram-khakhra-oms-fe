"use client";

import {Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle} from "@/components/ui/dialog";
import {Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle} from "@/components/ui/drawer";
import {usePhone} from "@/hooks/useMediaQuery";
import {cn} from "@/lib/utils";

/**
 * Phone (<768px): bottom sheet the thumb can reach, swipe down to close.
 * Fold inner screen / laptop / monitor: centered dialog.
 *
 * `footer` stays pinned at the bottom (main action button), `children` scrolls.
 */
export default function ResponsiveModal({open, onOpenChange, title, description, children, footer, className}) {
    const isPhone = usePhone();

    if (isPhone) {
        return (
            <Drawer open={open} onOpenChange={onOpenChange} repositionInputs={false}>
                <DrawerContent className="max-h-[92dvh]">
                    <DrawerHeader className="px-4 pb-2 pt-3 text-left">
                        <DrawerTitle className="text-xl font-bold">{title}</DrawerTitle>
                        {description
                            ? <DrawerDescription className="text-base">{description}</DrawerDescription>
                            : <DrawerDescription className="sr-only">{title}</DrawerDescription>}
                    </DrawerHeader>
                    <div className={cn("min-h-0 flex-1 overflow-y-auto px-4 pb-2", className)}>{children}</div>
                    {footer && (
                        <div className="border-t bg-background px-4 pt-3"
                             style={{paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))"}}>
                            {footer}
                        </div>
                    )}
                </DrawerContent>
            </Drawer>
        );
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex max-h-[90dvh] flex-col gap-0 p-0 sm:max-w-lg">
                <DialogHeader className="px-6 pb-3 pt-6 text-left">
                    <DialogTitle className="text-2xl font-bold">{title}</DialogTitle>
                    {description
                        ? <DialogDescription className="text-base">{description}</DialogDescription>
                        : <DialogDescription className="sr-only">{title}</DialogDescription>}
                </DialogHeader>
                <div className={cn("min-h-0 flex-1 overflow-y-auto px-6 pb-4", className)}>{children}</div>
                {footer && <div className="border-t px-6 py-4">{footer}</div>}
            </DialogContent>
        </Dialog>
    );
}
