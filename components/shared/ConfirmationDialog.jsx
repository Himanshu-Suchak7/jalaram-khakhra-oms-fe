import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {AlertCircle, CheckCircle2} from "@/components/icons";
import {cn} from "@/lib/utils";

const VARIANTS = {
    danger: {title: "text-red-600 dark:text-red-400", button: "bg-red-600 hover:bg-red-700", Icon: AlertCircle},
    primary: {title: "text-blue-600 dark:text-blue-400", button: "bg-blue-600 hover:bg-blue-700", Icon: AlertCircle},
    success: {title: "text-emerald-700 dark:text-emerald-400", button: "bg-emerald-600 hover:bg-emerald-700", Icon: CheckCircle2},
};

export default function ConfirmationDialog({
    open,
    onOpenChange,
    onConfirm,
    title = "Are you sure?",
    description = "This action cannot be undone.",
    confirmText = "Yes",
    cancelText = "Cancel",
    isPending = false,
    variant = "danger",
}) {
    const v = VARIANTS[variant] || VARIANTS.danger;
    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent className="max-w-[calc(100%-1.5rem)] rounded-3xl p-5 sm:max-w-lg sm:p-6">
                <AlertDialogHeader className="text-left">
                    <AlertDialogTitle className={cn("flex items-center gap-3 text-xl font-bold sm:text-2xl", v.title)}>
                        <v.Icon className="h-7 w-7 shrink-0"/>
                        <span>{title}</span>
                    </AlertDialogTitle>
                    <AlertDialogDescription className="pt-1 text-lg text-muted-foreground">
                        {description}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="gap-3 pt-2">
                    <AlertDialogCancel className="h-14 rounded-xl border-2 px-6 text-lg font-bold">
                        {cancelText}
                    </AlertDialogCancel>
                    <AlertDialogAction
                        onClick={onConfirm}
                        className={cn("h-14 rounded-xl px-6 text-lg font-bold text-white", v.button)}
                    >
                        {isPending ? "..." : confirmText}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
