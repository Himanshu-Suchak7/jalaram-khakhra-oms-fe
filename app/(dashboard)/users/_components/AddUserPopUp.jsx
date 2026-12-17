"use client";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import MainButton from "@/components/MainButton";
import { useAuth } from "@/lib/auth-context";
import { createUser } from "@/lib/user";
import { toast } from "sonner";
import {useT} from "@/lib/i18n";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createUserSchema } from "@/lib/validator/schema";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff } from "@/components/icons";
import { useState } from "react";

export default function AddUserPopUp({ open, onOpenChange, onSuccess }) {
    const t = useT();
    const { accessToken, activeTenant } = useAuth();
    const tenantId = activeTenant?.id || null;
    const queryClient = useQueryClient();
    const [showPassword, setShowPassword] = useState(false);

    const {
        register,
        handleSubmit,
        setValue,
        reset,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(createUserSchema),
        defaultValues: {
            name: "",
            phone_number: "",
            role: "",
            password: "",
        },
    });

    const mutation = useMutation({
        mutationFn: (userData) => createUser(accessToken, {
            phone_number: userData.phone_number,
            role: userData.role.toLowerCase(),
            ...(userData.name?.trim() ? {name: userData.name.trim()} : {}),
            ...(userData.password ? {password: userData.password} : {}),
        }),
        onSuccess: () => {
            toast.success(t("users.created"));
            reset();
            onOpenChange(false);
            queryClient.invalidateQueries({ queryKey: [tenantId, "users"] });
            onSuccess?.();
        },
        onError: (error) => {
            toast.error(error.message || t("users.createFailed"));
        },
    });

    function onSubmit(data) {
        mutation.mutate(data);
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t("users.add")}</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

                    <div className={"space-y-2"}>
                        <Label>{t("settings.name")}</Label>
                        <Input {...register("name")} />
                        {errors.name && <p className="text-red-500 text-sm">{errors.name.message}</p>}
                    </div>

                    <div className={"space-y-2"}>
                        <Label>{t("settings.phone")}</Label>
                        <Input {...register("phone_number")} />
                        {errors.phone_number && <p className="text-red-500 text-sm">{errors.phone_number.message}</p>}
                    </div>

                    <div className={"space-y-2"}>
                        <Label>{t("users.col.role")}</Label>
                        <Select onValueChange={(val) => setValue("role", val)}>
                            <SelectTrigger className={'w-full'}>
                                <SelectValue placeholder={t("users.col.role")} />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ADMIN">{t("users.role.admin")}</SelectItem>
                                <SelectItem value="USER">{t("users.role.user")}</SelectItem>
                            </SelectContent>
                        </Select>
                        {errors.role && <p className="text-red-500 text-sm">{errors.role.message}</p>}
                    </div>

                    <div className={"space-y-2"}>
                        <Label>{t("users.password")}</Label>
                        <div className="relative">
                            <Input type={showPassword ? "text" : "password"} className="pr-10" {...register("password")} />
                            <button
                                type="button"
                                aria-label={showPassword ? t("users.hidePw") : t("users.showPw")}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                onClick={() => setShowPassword((s) => !s)}
                            >
                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                        </div>
                        {errors.password && <p className="text-red-500 text-sm">{errors.password.message}</p>}
                    </div>

                    <DialogFooter>
                        <MainButton
                            type="submit"
                            content={t("users.add")}
                            disabled={mutation.isPending}
                        />
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
