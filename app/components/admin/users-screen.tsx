'use client';

import { useState } from 'react';
import {
  useGetUsersQuery,
  useUpdateUserStatusMutation,
  useUpdateUserRoleMutation,
  useSoftDeleteUserMutation,
  useHardDeleteUserMutation,
} from '@/app/store/apiSlice';
import { RoleBadge, StatusBadge, StatusPill, UserDetailsDrawer } from '@/app/components/admin/user-details-drawer';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/components/ui/toast';
import { Loader2, Search, MoreVertical, Trash2, UserX, Shield, ChevronLeft, ChevronRight, RefreshCw, Users, Building2, UserCheck, Eye, X, AlertTriangle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

type UserRoleTab = 'all' | 'user' | 'provider_staff' | 'admin';


interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  type: 'updateRole' | 'softDelete' | 'hardDelete';
  userName: string;
  role?: string;
  isLoading?: boolean;
}


const ConfirmationModal = ({ isOpen, onClose, onConfirm, type, userName, role, isLoading = false }: ConfirmationModalProps) => {
  if (!isOpen) return null;

  const getModalContent = () => {
    switch (type) {
      case 'updateRole':
        return {
          title: 'Change User Role',
          message: `Are you sure you want to change ${userName}'s role to ${role}?`,
          confirmText: 'Change Role',
          iconBgColor: 'bg-blue-100 dark:bg-blue-900/30',
          iconColor: 'text-blue-600 dark:text-blue-400',
          buttonColor: 'bg-blue-600 hover:bg-blue-700 text-white',
          icon: Shield,
        };
      case 'softDelete':
        return {
          title: 'Soft Delete User',
          message: `Are you sure you want to soft delete ${userName}?`,
          confirmText: 'Soft Delete',
          iconBgColor: 'bg-orange-100 dark:bg-orange-900/30',
          iconColor: 'text-orange-600 dark:text-orange-400',
          buttonColor: 'bg-orange-600 hover:bg-orange-700 text-white',
          icon: Trash2,
          warning: 'The user will be marked as deleted but can be restored.',
        };
      case 'hardDelete':
        return {
          title: 'Permanently Delete User',
          message: `WARNING: This will permanently delete ${userName}. This action cannot be undone.`,
          confirmText: 'Delete Permanently',
          iconBgColor: 'bg-red-100 dark:bg-red-900/30',
          iconColor: 'text-red-600 dark:text-red-400',
          buttonColor: 'bg-red-600 hover:bg-red-700 text-white',
          icon: AlertTriangle,
          warning: 'This action cannot be undone. All user data will be permanently removed.',
        };
      default:
        return {
          title: 'Confirm Action',
          message: 'Are you sure you want to proceed?',
          confirmText: 'Confirm',
          iconBgColor: 'bg-gray-100 dark:bg-gray-900/30',
          iconColor: 'text-gray-600 dark:text-gray-400',
          buttonColor: 'bg-gray-600 hover:bg-gray-700 text-white',
          icon: AlertTriangle,
        };
    }
  };

  const content = getModalContent();
  const Icon = content.icon;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-40 transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-gray-900 rounded-lg shadow-2xl w-full max-w-md flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-800">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full ${content.iconBgColor} flex items-center justify-center`}>
                <Icon className={`h-5 w-5 ${content.iconColor}`} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-600 dark:text-white inter">
                  {content.title}
                </h2>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-8 w-8 cursor-pointer text-gray-700 dark:text-gray-300"
              disabled={isLoading}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Content */}
          <div className="flex-1 p-6">
            <p className="text-sm text-gray-700 dark:text-gray-300 mb-4">
              {content.message}
            </p>
            {content.warning && (
              <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                <p className="text-sm text-yellow-800 dark:text-yellow-300">
                  ⚠️ {content.warning}
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-3 p-6 border-t border-gray-200 dark:border-gray-800">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              onClick={onConfirm}
              disabled={isLoading}
              className={`${content.buttonColor} cursor-pointer`}
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Processing...
                </>
              ) : (
                content.confirmText
              )}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
};

const USERS_PER_PAGE = 25;

const pageWindow = (current: number, totalPages: number) => {
  const maxButtons = 5;
  if (totalPages <= maxButtons) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const start = Math.min(Math.max(1, current - 2), totalPages - maxButtons + 1);
  return Array.from({ length: maxButtons }, (_, index) => start + index);
};

export const UsersScreen = () => {
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<UserRoleTab>('all');

  const { data, isLoading, isFetching, error, refetch } = useGetUsersQuery({
    page,
    limit: USERS_PER_PAGE,
    search: searchTerm || undefined,
    role: activeTab === 'all' ? undefined : activeTab,
  });

  const [updateStatus, { isLoading: isUpdatingStatus }] = useUpdateUserStatusMutation();
  const [updateRole, { isLoading: isUpdatingRole }] = useUpdateUserRoleMutation();
  const [softDelete, { isLoading: isSoftDeleting }] = useSoftDeleteUserMutation();
  const [hardDelete, { isLoading: isHardDeleting }] = useHardDeleteUserMutation();
  const { showToast } = useToast();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewModalState, setViewModalState] = useState<{
    isOpen: boolean;
    userId: string | null;
  }>({
    isOpen: false,
    userId: null,
  });

  const [confirmationModalState, setConfirmationModalState] = useState<{
    isOpen: boolean;
    type: 'updateRole' | 'softDelete' | 'hardDelete' | null;
    userId: string | null;
    userName: string;
    role?: string;
  }>({
    isOpen: false,
    type: null,
    userId: null,
    userName: '',
    role: undefined,
  });

  const users = data?.users || [];
  const total = data?.total ?? 0;
  const totalPages = data?.pages ?? (total === 0 ? 0 : Math.ceil(total / USERS_PER_PAGE));
  const roleCounts = {
    all: data?.counts?.all ?? (activeTab === 'all' ? total : 0),
    user: data?.counts?.user ?? (activeTab === 'user' ? total : 0),
    provider_staff: data?.counts?.provider_staff ?? (activeTab === 'provider_staff' ? total : 0),
    admin: data?.counts?.admin ?? (activeTab === 'admin' ? total : 0),
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await updateStatus({ id, status }).unwrap();
      showToast(`User ${status === 'active' ? 'activated' : 'suspended'} successfully`, 'success');
      refetch();
    } catch (error) {
      showToast('Failed to update user status', 'error');
    }
  };

  const openConfirmationModal = (type: 'updateRole' | 'softDelete' | 'hardDelete', id: string, userName: string, role?: string) => {
    setConfirmationModalState({
      isOpen: true,
      type,
      userId: id,
      userName,
      role,
    });
  };

  const closeConfirmationModal = () => {
    setConfirmationModalState({
      isOpen: false,
      type: null,
      userId: null,
      userName: '',
      role: undefined,
    });
  };

  const handleUpdateRole = async (id: string, role: string) => {
    const user = users.find((u) => (u as any)._id === id || (u as any).id === id);
    const userName = typeof user?.name === 'string' ? user.name : 'this user';
    openConfirmationModal('updateRole', id, userName, role);
  };

  const handleSoftDelete = async (id: string) => {
    const user = users.find((u) => (u as any)._id === id || (u as any).id === id);
    const userName = typeof user?.name === 'string' ? user.name : 'this user';
    openConfirmationModal('softDelete', id, userName);
  };

  const handleHardDelete = async (id: string) => {
    const user = users.find((u) => (u as any)._id === id || (u as any).id === id);
    const userName = typeof user?.name === 'string' ? user.name : 'this user';
    openConfirmationModal('hardDelete', id, userName);
  };

  const handleConfirmAction = async () => {
    if (!confirmationModalState.userId || !confirmationModalState.type) return;

    const { userId, type, role } = confirmationModalState;

    try {
      setSelectedId(userId);
      
      if (type === 'updateRole' && role) {
        await updateRole({ id: userId, role }).unwrap();
        showToast('User role updated successfully', 'success');
      } else if (type === 'softDelete') {
        await softDelete(userId).unwrap();
        showToast('User soft deleted successfully', 'success');
      } else if (type === 'hardDelete') {
        await hardDelete(userId).unwrap();
        showToast('User permanently deleted', 'success');
      }
      
      closeConfirmationModal();
      refetch();
    } catch (error) {
      const errorMessage = (error as { data?: { message?: string } })?.data?.message;
      showToast(
        errorMessage || 
        (type === 'updateRole' ? 'Failed to update user role' : 'Failed to delete user'),
        'error'
      );
    } finally {
      setSelectedId(null);
    }
  };


  if (error && !data) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-red-600 dark:text-red-400">Failed to load users</p>
        <Button onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full items-start bg-white dark:bg-gray-950 relative">
      <header className="h-auto sm:h-[72px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0 px-4 sm:px-6 py-4 bg-greyscale-0 dark:bg-gray-900 border-b border-solid border-[#dfe1e6] dark:border-gray-800 w-full">
        <h1 className="font-heading-h4 font-[number:var(--heading-h4-font-weight)] text-gray-600 dark:text-white text-[length:var(--heading-h4-font-size)] tracking-[var(--heading-h4-letter-spacing)] leading-[var(--heading-h4-line-height)] [font-style:var(--heading-h4-font-style)]">
          User Management
        </h1>
        <div className="inline-flex items-center gap-2 sm:gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={() => refetch()}
            className="h-8 w-8 p-2 bg-greyscale-0 dark:bg-gray-800 rounded-lg border border-solid border-[#dfe1e6] dark:border-gray-700 shadow-shadow-xsmall cursor-pointer"
            title="Refresh users"
          >
            <RefreshCw className={`h-4 w-4 text-gray-700 dark:text-gray-300 ${isFetching ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </header>

      {/* Role Tabs */}
      <div className="w-full border-b border-solid border-[#dfe1e6] dark:border-gray-800 bg-greyscale-0 dark:bg-gray-900">
        <div className="flex items-center gap-1 px-4 sm:px-6 overflow-x-auto">
          {[
            { id: 'all' as UserRoleTab, label: 'All Users', icon: Users, count: roleCounts.all },
            { id: 'user' as UserRoleTab, label: 'Regular Users', icon: UserCheck, count: roleCounts.user },
            { id: 'provider_staff' as UserRoleTab, label: 'Provider Staff', icon: Building2, count: roleCounts.provider_staff },
            { id: 'admin' as UserRoleTab, label: 'Admins', icon: Shield, count: roleCounts.admin },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setPage(1);
                }}
                className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors whitespace-nowrap ${
                  isActive
                    ? 'border-[#009688] text-[#009688] dark:text-teal-400 dark:border-teal-400'
                    : 'border-transparent text-greyscale-600 dark:text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="font-body-medium-semibold font-[number:var(--body-medium-semibold-font-weight)] text-[length:var(--body-medium-semibold-font-size)] tracking-[var(--body-medium-semibold-letter-spacing)] leading-[var(--body-medium-semibold-line-height)] [font-style:var(--body-medium-semibold-font-style)]">
                  {tab.label}
                </span>
                <Badge className={`px-1.5 py-0.5 rounded-full text-xs ${
                  isActive
                    ? 'bg-[#009688] text-white dark:bg-teal-400 dark:text-teal-900'
                    : 'bg-greyscale-100 dark:bg-gray-700 text-greyscale-600 dark:text-gray-400'
                }`}>
                  {tab.count}
                </Badge>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 px-4 sm:px-6 gap-4 sm:gap-6 justify-center w-full">
        <div className="bg-[#F9F9FB] dark:bg-gray-800/50 flex flex-col gap-2 items-center border border-[#DFE1E6] dark:border-gray-700 p-1 rounded-2xl">
          <Card className="flex flex-col shadow-none gap-1 p-1 w-full">
            <CardContent className="p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row gap-4 mb-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 dark:text-gray-500" />
                  <Input
                    placeholder="Search by name, email, or phone..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setPage(1);
                    }}
                    className="pl-10 h-10 bg-greyscale-0 dark:bg-gray-800 border-[#dfe1e6] dark:border-gray-700 text-gray-600 dark:text-white"
                  />
                </div>
              </div>

              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-[#009688]" />
                </div>
              ) : users.length === 0 ? (
                <div className="text-center py-12">
                  <p className="font-body-medium-regular text-greyscale-500 dark:text-gray-400">
                    {searchTerm ? 'No users found matching your search' : `No ${activeTab === 'all' ? '' : activeTab.replace('_', ' ')} users found`}
                  </p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <div className="bg-greyscale-0 dark:bg-gray-800 rounded-xl border border-solid border-[#dfe1e6] dark:border-gray-700">
                      <Table>
                        <TableHeader>
                          <TableRow className="border-b border-solid border-[#dfe1e6] dark:border-gray-700">
                            <TableHead className="w-[200px] h-10 px-4 py-0">
                              <span className="font-body-small-medium font-[number:var(--body-small-medium-font-weight)] text-greyscale-500 dark:text-gray-400 text-[length:var(--body-small-medium-font-size)] tracking-[var(--body-small-medium-letter-spacing)] leading-[var(--body-small-medium-line-height)] [font-style:var(--body-small-medium-font-style)]">
                                Name
                              </span>
                            </TableHead>
                            <TableHead className="w-[220px] h-10 px-4 py-0">
                              <span className="font-body-small-medium font-[number:var(--body-small-medium-font-weight)] text-greyscale-500 dark:text-gray-400 text-[length:var(--body-small-medium-font-size)] tracking-[var(--body-small-medium-letter-spacing)] leading-[var(--body-small-medium-line-height)] [font-style:var(--body-small-medium-font-style)]">
                                Email
                              </span>
                            </TableHead>
                            <TableHead className="w-[140px] h-10 px-4 py-0">
                              <span className="font-body-small-medium font-[number:var(--body-small-medium-font-weight)] text-greyscale-500 dark:text-gray-400 text-[length:var(--body-small-medium-font-size)] tracking-[var(--body-small-medium-letter-spacing)] leading-[var(--body-small-medium-line-height)] [font-style:var(--body-small-medium-font-style)]">
                                Phone
                              </span>
                            </TableHead>
                            <TableHead className="w-[120px] h-10 px-4 py-0">
                              <span className="font-body-small-medium font-[number:var(--body-small-medium-font-weight)] text-greyscale-500 dark:text-gray-400 text-[length:var(--body-small-medium-font-size)] tracking-[var(--body-small-medium-letter-spacing)] leading-[var(--body-small-medium-line-height)] [font-style:var(--body-small-medium-font-style)]">
                                Role
                              </span>
                            </TableHead>
                            <TableHead className="w-[100px] h-10 px-4 py-0">
                              <span className="font-body-small-medium font-[number:var(--body-small-medium-font-weight)] text-greyscale-500 dark:text-gray-400 text-[length:var(--body-small-medium-font-size)] tracking-[var(--body-small-medium-letter-spacing)] leading-[var(--body-small-medium-line-height)] [font-style:var(--body-small-medium-font-style)]">
                                Status
                              </span>
                            </TableHead>
                            <TableHead className="w-[140px] h-10 px-4 py-0">
                              <span className="font-body-small-medium font-[number:var(--body-small-medium-font-weight)] text-greyscale-500 dark:text-gray-400 text-[length:var(--body-small-medium-font-size)] tracking-[var(--body-small-medium-letter-spacing)] leading-[var(--body-small-medium-line-height)] [font-style:var(--body-small-medium-font-style)]">
                                Created
                              </span>
                            </TableHead>
                            <TableHead className="w-[100px] h-10 px-4 py-0">
                              <span className="font-body-small-medium font-[number:var(--body-small-medium-font-weight)] text-greyscale-500 dark:text-gray-400 text-[length:var(--body-small-medium-font-size)] tracking-[var(--body-small-medium-letter-spacing)] leading-[var(--body-small-medium-line-height)] [font-style:var(--body-small-medium-font-style)]">
                                Actions
                              </span>
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {users.map((user, index) => {
                            const userAny = user as any;
                            const userId = userAny._id || userAny.id || `user-${index}`;
                            const userEmail = typeof userAny.email === 'string' ? userAny.email : 'unknown';
                            const userName = typeof userAny.name === 'string' ? userAny.name : 'N/A';
                            const userPhone = typeof userAny.phone === 'string' ? userAny.phone : 'N/A';
                            const userRole = typeof userAny.role === 'string' ? userAny.role : 'user';
                            const userStatus = typeof userAny.status === 'string' ? userAny.status : 'active';
                            const userCreatedAt = userAny.createdAt;
                            const isProviderAdmin = userAny.isProviderAdmin === true;
                            
                            return (
                            <TableRow
                              key={userId}
                              className={
                                index < users.length - 1
                                  ? "border-b border-solid border-[#dfe1e6] dark:border-gray-700"
                                  : ""
                              }
                            >
                              <TableCell className="h-12 px-4 py-0">
                                <div className="flex flex-col">
                                  <span className="font-body-medium-semibold font-[number:var(--body-medium-semibold-font-weight)] text-gray-600 dark:text-white text-[length:var(--body-medium-semibold-font-size)] tracking-[var(--body-medium-semibold-letter-spacing)] leading-[var(--body-medium-semibold-line-height)] [font-style:var(--body-medium-semibold-font-style)]">
                                    {userName}
                                  </span>
                                  {isProviderAdmin && (
                                    <span className="mt-1 inline-flex">
                                      <StatusPill label="Provider admin" tone="info" />
                                    </span>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="h-12 px-4 py-0">
                                <span className="font-body-medium-semibold font-[number:var(--body-medium-semibold-font-weight)] text-[#009688] dark:text-teal-400 text-[length:var(--body-medium-semibold-font-size)] tracking-[var(--body-medium-semibold-letter-spacing)] leading-[var(--body-medium-semibold-line-height)] [font-style:var(--body-medium-semibold-font-style)]">
                                  {userEmail}
                                </span>
                              </TableCell>
                              <TableCell className="h-12 px-4 py-0">
                                <span className="font-body-medium-semibold font-[number:var(--body-medium-semibold-font-weight)] text-gray-600 dark:text-white text-[length:var(--body-medium-semibold-font-size)] tracking-[var(--body-medium-semibold-letter-spacing)] leading-[var(--body-medium-semibold-line-height)] [font-style:var(--body-medium-semibold-font-style)]">
                                  {userPhone}
                                </span>
                              </TableCell>
                              <TableCell className="h-12 px-4 py-0">
                                <RoleBadge role={userRole} />
                              </TableCell>
                              <TableCell className="h-12 px-4 py-0">
                                <StatusBadge status={userStatus} />
                              </TableCell>
                              <TableCell className="h-12 px-4 py-0">
                                <span className="font-body-medium-semibold font-[number:var(--body-medium-semibold-font-weight)] text-gray-600 dark:text-white text-[length:var(--body-medium-semibold-font-size)] tracking-[var(--body-medium-semibold-letter-spacing)] leading-[var(--body-medium-semibold-line-height)] [font-style:var(--body-medium-semibold-font-style)]">
                                  {userCreatedAt ? new Date(userCreatedAt).toLocaleDateString() : 'N/A'}
                                </span>
                              </TableCell>
                              <TableCell className="h-12 px-4 py-0">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 cursor-pointer text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                                    >
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="bg-white dark:bg-gray-800 border-[#dfe1e6] dark:border-gray-700">
                              <DropdownMenuItem
                                onClick={() => setViewModalState({ isOpen: true, userId })}
                                className="cursor-pointer"
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                View Details
                              </DropdownMenuItem>
                              {userStatus !== 'active' && (
                                <DropdownMenuItem
                                  onClick={() => handleUpdateStatus(userId, 'active')}
                                  disabled={isUpdatingStatus}
                                  className="cursor-pointer"
                                >
                                  <UserX className="h-4 w-4 mr-2" />
                                  Activate
                                </DropdownMenuItem>
                              )}
                              {userStatus !== 'suspended' && (
                                <DropdownMenuItem
                                  onClick={() => handleUpdateStatus(userId, 'suspended')}
                                  disabled={isUpdatingStatus}
                                  className="cursor-pointer"
                                >
                                  <UserX className="h-4 w-4 mr-2" />
                                  Suspend
                                </DropdownMenuItem>
                              )}
                              {userRole !== 'admin' && (
                                <DropdownMenuItem
                                  onClick={() => handleUpdateRole(userId, 'admin')}
                                  disabled={isUpdatingRole}
                                  className="cursor-pointer"
                                >
                                  <Shield className="h-4 w-4 mr-2" />
                                  Make Admin
                                </DropdownMenuItem>
                              )}
                              {userRole !== 'provider_staff' && userRole !== 'provider' && (
                                <DropdownMenuItem
                                  onClick={() => handleUpdateRole(userId, 'provider_staff')}
                                  disabled={isUpdatingRole}
                                  className="cursor-pointer"
                                >
                                  <Shield className="h-4 w-4 mr-2" />
                                  Make Provider Staff
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem
                                onClick={() => handleSoftDelete(userId)}
                                disabled={isSoftDeleting && selectedId === userId}
                                className="text-red-600 dark:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Soft Delete
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleHardDelete(userId)}
                                disabled={isHardDeleting && selectedId === userId}
                                className="text-red-600 dark:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Hard Delete
                              </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  </div>

                  {totalPages > 1 && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-0 p-4 w-full bg-greyscale-0 dark:bg-gray-800 rounded-xl border border-solid border-[#dfe1e6] dark:border-gray-700 mt-4">
                      <div className="inline-flex justify-center gap-2 items-center">
                        <div className="font-medium text-gray-600 dark:text-white text-xs sm:text-sm">
                          Page {page} of {totalPages} ({total} total)
                        </div>
                      </div>
                      <div className="inline-flex items-start gap-[5px] overflow-x-auto">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          disabled={page === 1}
                          className="h-8 w-8 p-2.5 bg-greyscale-0 dark:bg-gray-800 rounded-lg overflow-hidden border border-solid border-[#dfe1e6] dark:border-gray-700 shadow-[0px_1px_2px_#0d0d120f] cursor-pointer"
                        >
                          <ChevronLeft className="h-4 w-4 text-gray-700 dark:text-gray-300" />
                        </Button>
                        {pageWindow(page, totalPages).map((pageNum) => {
                          return (
                            <Button
                              key={pageNum}
                              variant={page === pageNum ? "default" : "outline"}
                              onClick={() => setPage(pageNum)}
                              className={page === pageNum 
                                ? "h-8 w-8 p-2.5 bg-[#009688] hover:bg-[#008577] rounded-lg overflow-hidden shadow-drop-shadow cursor-pointer"
                                : "h-8 w-8 p-2.5 bg-greyscale-0 dark:bg-gray-800 rounded-lg overflow-hidden border border-solid border-[#dfe1e6] dark:border-gray-700 shadow-[0px_1px_2px_#0d0d120f] cursor-pointer"
                              }
                            >
                              <span className={page === pageNum 
                                ? "text-white text-sm font-medium"
                                : "text-gray-600 dark:text-white text-sm font-medium"
                              }>
                                {pageNum}
                              </span>
                            </Button>
                          );
                        })}
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                          disabled={page === totalPages}
                          className="h-8 w-8 p-2.5 bg-greyscale-0 dark:bg-gray-800 rounded-lg overflow-hidden border border-solid border-[#dfe1e6] dark:border-gray-700 shadow-[0px_1px_2px_#0d0d120f] cursor-pointer"
                        >
                          <ChevronRight className="h-4 w-4 text-gray-700 dark:text-gray-300" />
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <UserDetailsDrawer
        isOpen={viewModalState.isOpen}
        onClose={() => setViewModalState({ isOpen: false, userId: null })}
        userId={viewModalState.userId}
      />

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={confirmationModalState.isOpen}
        onClose={closeConfirmationModal}
        onConfirm={handleConfirmAction}
        type={confirmationModalState.type || 'updateRole'}
        userName={confirmationModalState.userName}
        role={confirmationModalState.role}
        isLoading={isUpdatingRole || isSoftDeleting || isHardDeleting}
      />
    </div>
  );
};
