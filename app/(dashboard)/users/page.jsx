'use client';
import {Plus, Search, Trash2} from "@/components/icons";
import {cn} from "@/lib/utils";
import {Card} from "@/components/ui/card";
import {Input} from "@/components/ui/input";
import {Table, TableBody, TableCell, TableHeader, TableRow, TableHead} from "@/components/ui/table";
import Image from "next/image";
import {useState, useMemo} from "react";
import AddUserPopUp from "@/app/(dashboard)/users/_components/AddUserPopUp";
import ChangePassword from "@/app/(dashboard)/users/_components/ChangePassword";
import UserActionMenu from "@/app/(dashboard)/users/_components/UserActionMenu";
import {useAuth} from "@/lib/auth-context";
import {getUsers, updateUserRole, deleteUser} from "@/lib/user";
import {toast} from "sonner";
import {useT} from "@/lib/i18n";
import { Skeleton } from "@/components/ui/skeleton";
import {useQuery, useMutation, useQueryClient} from "@tanstack/react-query";
import PageHeader from "@/components/shared/PageHeader";
import StatusBadge from "@/components/shared/StatusBadge";
import ConfirmationDialog from "@/components/shared/ConfirmationDialog";

const USER_TABLE_HEADER = ['users.col.name', 'users.col.phone', 'users.col.role', 'users.col.status', 'users.col.actions']

export default function Users() {
    const t = useT();
    const {accessToken, activeTenant} = useAuth();
    const tenantId = activeTenant?.id || null;
    const queryClient = useQueryClient();
    const [openAddUserModal, setOpenAddUserModal] = useState(false);
    const [openChangePasswordModal, setOpenChangePasswordModal] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [deletingUserId, setDeletingUserId] = useState(null);
    const [searchQuery, setSearchQuery] = useState("");

    const {
        data: users = [],
        isLoading: loading,
        refetch
    } = useQuery({
        queryKey: [tenantId, 'users'],
        queryFn: async () => {
            const data = await getUsers(accessToken);
            return Array.isArray(data) ? data : (data.users || []);
        },
        enabled: !!tenantId,
    });

    const roleMutation = useMutation({
        mutationFn: ({userId, role}) => updateUserRole(accessToken, userId, role),
        onSuccess: () => {
            toast.success(t("users.roleUpdated"));
            queryClient.invalidateQueries({queryKey: [tenantId, "users"]});
        },
        onError: (error) => {
            toast.error(error.message || t("users.roleFailed"));
        }
    });

    const deleteMutation = useMutation({
        mutationFn: (userId) => deleteUser(accessToken, userId),
        onSuccess: () => {
            toast.success(t("users.deleted"));
            setIsDeleteDialogOpen(false);
            setDeletingUserId(null);
            queryClient.invalidateQueries({queryKey: [tenantId, "users"]});
        },
        onError: (error) => {
            toast.error(error.message || t("users.deleteFailed"));
        }
    });

    const filteredUsers = useMemo(() => {
        if (!Array.isArray(users)) return [];
        return users.filter(user =>
            user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            user.phone_number?.includes(searchQuery) ||
            user.email?.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [users, searchQuery]);

    const handleUpdateRole = (user, newRole) => {
        if (user.role === newRole) return;
        roleMutation.mutate({userId: user.id, role: newRole});
    };

    const handleChangePassword = (user) => {
        setSelectedUser(user);
        setOpenChangePasswordModal(true);
    };

    const requestDelete = (userId) => {
        setDeletingUserId(userId);
        setIsDeleteDialogOpen(true);
    };

    const confirmDelete = () => {
        if (deletingUserId) {
            deleteMutation.mutate(deletingUserId);
        }
    };

    return (
        <div className="space-y-8">
            <PageHeader 
                title={t("users.title")}
                description={t("users.subtitle")}
                buttonContent={t("users.add")}
                buttonIcon={Plus}
                onButtonClick={() => setOpenAddUserModal(true)}
            >
                <div className="hidden lg:block bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400 font-bold px-5 py-2.5 rounded-xl text-sm border border-blue-100 dark:border-blue-800">
                    {t("users.ownerOnly")}
                </div>
            </PageHeader>

            <Card className={'overflow-hidden border-gray-100/60 shadow-sm rounded-2xl bg-background'}>
                <div className="p-6">
                    <div className={'w-full sm:max-w-md relative'}>
                        <Search className={'absolute left-4 top-[50%] -translate-y-1/2 h-5 w-5 text-muted-foreground'}/>
                        <Input 
                            className={'pl-12 h-14 rounded-xl text-lg border-border focus:border-blue-400 shadow-sm font-medium transition-all'} 
                            placeholder={t("users.search")}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </div>

                <div className="border-t border-border">
                    <Table>
                        <TableHeader className={'bg-muted/50'}>
                            <TableRow className="hover:bg-transparent border-border">
                                {USER_TABLE_HEADER.map((header, i) => (
                                    <TableHead className={cn(
                                        'px-6 py-5 text-xs font-bold text-muted-foreground uppercase tracking-wider',
                                        i === USER_TABLE_HEADER.length - 1 && 'text-right'
                                    )} key={header}>
                                        {t(header)}
                                    </TableHead>
                                ))}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                Array.from({ length: 5 }).map((_, idx) => (
                                    <TableRow key={idx} className="border-border">
                                        <TableCell className="px-6 py-5">
                                            <div className="flex items-center gap-4">
                                                <Skeleton className="h-14 w-14 rounded-full" />
                                                <div className="space-y-2">
                                                    <Skeleton className="h-5 w-32" />
                                                    <Skeleton className="h-4 w-24" />
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="px-6 py-5"><Skeleton className="h-5 w-28" /></TableCell>
                                        <TableCell className="px-6 py-5"><Skeleton className="h-7 w-20 rounded-full" /></TableCell>
                                        <TableCell className="px-6 py-5"><Skeleton className="h-7 w-20 rounded-full" /></TableCell>
                                        <TableCell className="px-6 py-5 text-right"><Skeleton className="h-10 w-10 ml-auto rounded-lg" /></TableCell>
                                    </TableRow>
                                ))
                            ) : filteredUsers.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-60 text-center text-gray-400 font-bold text-lg">
                                        {t("users.none")}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredUsers.map((user) => (
                                    <TableRow key={user.id} className="group hover:bg-muted/50 border-border transition-colors">
                                        <TableCell className={'px-6 py-5'}>
                                            <div className="flex items-center gap-4">
                                                <div className={'relative w-14 h-14 overflow-hidden rounded-full ring-4 ring-muted/50 shadow-sm border border-border bg-background'}>
                                                    <Image 
                                                        src={user.profile_picture || "/jalaram-bapa-image.png"} 
                                                        fill 
                                                        className={'object-cover'}
                                                        alt={user.name}
                                                    />
                                                </div>
                                                <div className={'flex flex-col'}>
                                                    <span className={'text-xl font-bold text-foreground group-hover:text-blue-600 transition-colors'}>{user.name}</span>
                                                    <span className={'text-sm text-muted-foreground font-medium'}>{user.email || t("users.noEmail")}</span>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className={'px-6 py-5 font-bold text-foreground text-lg'}>{user.phone_number}</TableCell>
                                        <TableCell className={'px-6 py-5'}>
                                            <span className={cn('px-4 py-1.5 rounded-full text-xs font-bold tracking-wider inline-flex items-center',
                                                user.role === 'admin' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'bg-muted text-foreground border border-border',
                                            )}>
                                                {user.role === 'admin' ? t("users.role.admin") : t("users.role.user")}
                                            </span>
                                        </TableCell>
                                        <TableCell className="px-6 py-5">
                                            <StatusBadge status={user.is_active ? "ACTIVE" : "INACTIVE"} type="user" />
                                        </TableCell>
                                        <TableCell className={'px-6 py-5 text-right'}>
                                            <UserActionMenu 
                                                user={user}
                                                onChangePassword={handleChangePassword}
                                                onUpdateRole={handleUpdateRole}
                                                onDelete={requestDelete}
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </Card>

            <AddUserPopUp open={openAddUserModal} onOpenChange={setOpenAddUserModal} onSuccess={refetch}/>
            
            <ChangePassword 
                open={openChangePasswordModal} 
                onOpenChange={setOpenChangePasswordModal}
                user={selectedUser}
            />

            <ConfirmationDialog 
                open={isDeleteDialogOpen} 
                onOpenChange={setIsDeleteDialogOpen} 
                onConfirm={confirmDelete}
                isPending={deleteMutation.isPending}
                confirmText={t("users.deleteYes")}
                title={t("users.deleteTitle")}
                description={t("users.deleteBody")}
            />
        </div>
    )
}
