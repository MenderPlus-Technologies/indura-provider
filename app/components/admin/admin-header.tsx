'use client';

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PanelLeft, Moon, Sun, Settings, LogOut, ChevronDown } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "@/app/contexts/theme-context";
import { useAuth } from "@/app/contexts/auth-context";
import { useGetProfileQuery } from "@/app/store/apiSlice";

const getPageTitle = (pathname: string): string => {
  if (pathname === '/admin-dashboard') {
    return 'Admin Dashboard';
  }
  if (pathname === '/admin-dashboard/applications') {
    return 'Provider Applications';
  }
  if (pathname === '/admin-dashboard/users') {
    return 'User Management';
  }
  if (pathname === '/admin-dashboard/forum') {
    return 'Forum Moderation';
  }
  if (pathname === '/admin-dashboard/campaigns') {
    return 'Campaigns';
  }
  if (pathname === '/admin-dashboard/stats') {
    return 'Statistics';
  }
  if (pathname === '/admin-dashboard/payouts') {
    return 'Provider Payouts';
  }
  if (pathname === '/admin-dashboard/settings') {
    return 'Settings';
  }
  return 'Admin Dashboard';
};

const resolveAvatarUrl = (value: unknown): string | null => {
  if (typeof value === 'string' && value.trim()) return value.trim();
  return null;
};

interface AdminHeaderProps {
  onMenuClick?: () => void;
}

export const AdminHeader = ({ onMenuClick }: AdminHeaderProps = {}) => {
  const pathname = usePathname();
  const router = useRouter();
  const title = getPageTitle(pathname);
  const { theme, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();
  const { data: profile } = useGetProfileQuery();

  const displayName =
    [profile?.firstName, profile?.lastName].filter(Boolean).join(' ').trim() ||
    profile?.name ||
    (typeof user?.name === 'string' ? user.name : '') ||
    user?.email ||
    'Admin';

  const displayEmail = profile?.email || user?.email || '';

  const avatarUrl =
    resolveAvatarUrl(profile?.avatar) ||
    resolveAvatarUrl(profile?.avatarUrl) ||
    resolveAvatarUrl(profile?.profilePicture) ||
    resolveAvatarUrl(profile?.logo) ||
    resolveAvatarUrl(user?.avatar);

  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || 'A';

  const handleLogout = () => {
    signOut();
    router.push('/');
  };

  return (
    <header className="h-18 flex items-center justify-between px-4 sm:px-6 py-4 bg-white dark:bg-gray-900 border-b border-solid border-gray-200 dark:border-gray-800 w-full shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <Button
          variant="outline"
          size="icon"
          onClick={onMenuClick}
          className="lg:hidden h-8 w-8 p-2 bg-white dark:bg-gray-800 rounded-lg border border-solid border-gray-200 dark:border-gray-700 cursor-pointer shrink-0"
        >
          <PanelLeft className="h-4 w-4" />
        </Button>
        <h1 className="font-semibold text-gray-600 dark:text-white text-lg sm:text-xl lg:text-2xl inter truncate">
          {title}
        </h1>
      </div>

      <div className="inline-flex items-center gap-2 sm:gap-3 shrink-0">
        <Button
          onClick={toggleTheme}
          variant="outline"
          size="icon"
          className="h-8 w-8 sm:h-10 sm:w-10 p-2 bg-white dark:bg-gray-800 rounded-lg border border-solid border-gray-200 dark:border-gray-700 cursor-pointer"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 sm:h-5 sm:w-5 text-gray-700 dark:text-gray-300" />
          ) : (
            <Moon className="h-4 w-4 sm:h-5 sm:w-5 text-gray-700 dark:text-gray-300" />
          )}
        </Button>

        <div className="hidden sm:block w-px h-6 bg-gray-200 dark:bg-gray-700" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-2 py-1.5 transition-colors hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#009688]/40 dark:border-gray-700 dark:bg-gray-800 dark:hover:bg-gray-700 cursor-pointer"
            >
              <div className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-white p-1 text-xs font-semibold text-[#009688] shadow-sm dark:border-gray-600 dark:bg-gray-900">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarUrl} alt={displayName} className="h-full w-full object-contain" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-[#009688] to-[#00796b] text-white">
                    {initials}
                  </span>
                )}
              </div>
              <div className="hidden md:flex min-w-0 flex-col items-start text-left">
                <span className="max-w-[140px] truncate text-sm font-medium text-gray-800 dark:text-gray-100">
                  {displayName}
                </span>
                <span className="max-w-[140px] truncate text-[11px] text-gray-500 dark:text-gray-400">
                  {displayEmail}
                </span>
              </div>
              <ChevronDown className="hidden sm:block h-4 w-4 text-gray-500 dark:text-gray-400" />
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            className="w-64 rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg dark:border-gray-700 dark:bg-gray-900"
          >
            <DropdownMenuLabel className="px-3 py-2.5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-white p-1.5 text-sm font-semibold text-[#009688] dark:border-gray-600 dark:bg-gray-900">
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={avatarUrl} alt={displayName} className="h-full w-full object-contain" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-[#009688] to-[#00796b] text-white">
                      {initials}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                    {displayName}
                  </p>
                  <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                    {displayEmail}
                  </p>
                </div>
              </div>
            </DropdownMenuLabel>

            <DropdownMenuSeparator className="my-1.5 bg-gray-100 dark:bg-gray-800" />

            <DropdownMenuItem
              onClick={() => router.push('/admin-dashboard/settings')}
              className="cursor-pointer gap-2 rounded-lg px-3 py-2.5 text-sm text-gray-700 focus:bg-teal-50 focus:text-[#009688] dark:text-gray-200 dark:focus:bg-teal-950/40 dark:focus:text-teal-300"
            >
              <Settings className="h-4 w-4" />
              Settings
            </DropdownMenuItem>

            <DropdownMenuSeparator className="my-1.5 bg-gray-100 dark:bg-gray-800" />

            <DropdownMenuItem
              onClick={handleLogout}
              className="cursor-pointer gap-2 rounded-lg px-3 py-2.5 text-sm text-rose-600 focus:bg-rose-50 focus:text-rose-700 dark:text-rose-400 dark:focus:bg-rose-950/40 dark:focus:text-rose-300"
            >
              <LogOut className="h-4 w-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};
