'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Loader2,
  Mail,
  MapPin,
  Phone,
  User,
  Calendar,
} from 'lucide-react';
import {
  useGetProfileQuery,
  useUpdateProfileMutation,
  useUploadProfileAvatarMutation,
  type UserProfile,
} from '@/app/store/apiSlice';
import { useAuth } from '@/app/contexts/auth-context';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';

const resolveAvatarUrl = (profile?: UserProfile | null): string | null => {
  if (!profile) return null;
  const candidates = [profile.avatar, profile.avatarUrl, profile.profilePicture, profile.logo];
  for (const value of candidates) {
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return null;
};

const toDateInputValue = (value?: string): string => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value.slice(0, 10);
  }
  return date.toISOString().slice(0, 10);
};

export const AdminSettingsScreen = () => {
  const { showToast } = useToast();
  const { user, updateUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: profile, isLoading, isError, refetch } = useGetProfileQuery();
  const [updateProfile, { isLoading: isUpdating }] = useUpdateProfileMutation();
  const [uploadAvatar, { isLoading: isUploadingAvatar }] = useUploadProfileAvatarMutation();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    dateOfBirth: '',
    address: '',
  });
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [pendingAvatar, setPendingAvatar] = useState<File | null>(null);

  useEffect(() => {
    if (!profile) return;
    setFormData({
      firstName: profile.firstName || '',
      lastName: profile.lastName || '',
      phone: profile.phone || '',
      dateOfBirth: toDateInputValue(profile.dateOfBirth),
      address: profile.address || '',
    });
    setAvatarPreview(resolveAvatarUrl(profile));
    setPendingAvatar(null);
  }, [profile]);

  useEffect(() => {
    return () => {
      if (avatarPreview?.startsWith('blob:')) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  const displayName = useMemo(() => {
    const fullName = `${formData.firstName} ${formData.lastName}`.trim();
    return fullName || profile?.name || user?.email || 'Admin';
  }, [formData.firstName, formData.lastName, profile?.name, user?.email]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file', 'error');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast('Image must be 5MB or smaller', 'error');
      return;
    }

    if (avatarPreview?.startsWith('blob:')) {
      URL.revokeObjectURL(avatarPreview);
    }

    setPendingAvatar(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const syncAuthUser = (nextProfile: UserProfile) => {
    updateUser({
      name: nextProfile.name || `${nextProfile.firstName || ''} ${nextProfile.lastName || ''}`.trim(),
      firstName: nextProfile.firstName,
      lastName: nextProfile.lastName,
      phone: nextProfile.phone,
      email: nextProfile.email,
      avatar: resolveAvatarUrl(nextProfile) || undefined,
    });
  };

  const handleSave = async () => {
    try {
      if (pendingAvatar) {
        const avatarResponse = await uploadAvatar(pendingAvatar).unwrap();
        const uploadedProfile = avatarResponse.user;
        if (uploadedProfile) {
          syncAuthUser(uploadedProfile);
        }
        setPendingAvatar(null);
      }

      const response = await updateProfile({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        phone: formData.phone.trim(),
        dateOfBirth: formData.dateOfBirth || undefined,
        address: formData.address.trim(),
      }).unwrap();

      if (response.user) {
        syncAuthUser(response.user);
      }

      showToast(response.message || 'Profile updated successfully', 'success');
      await refetch();
    } catch (error: unknown) {
      const errorMessage =
        (error as { data?: { message?: string }; message?: string })?.data?.message ||
        (error as { message?: string })?.message ||
        'Failed to update profile. Please try again.';
      showToast(errorMessage, 'error');
    }
  };

  const handleCancel = () => {
    if (!profile) return;
    if (avatarPreview?.startsWith('blob:')) {
      URL.revokeObjectURL(avatarPreview);
    }
    setFormData({
      firstName: profile.firstName || '',
      lastName: profile.lastName || '',
      phone: profile.phone || '',
      dateOfBirth: toDateInputValue(profile.dateOfBirth),
      address: profile.address || '',
    });
    setAvatarPreview(resolveAvatarUrl(profile));
    setPendingAvatar(null);
  };

  if (isLoading) {
    return (
      <div className="flex h-64 w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#009688]" />
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="flex h-64 w-full flex-col items-center justify-center gap-3">
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
          Failed to load profile settings
        </p>
        <Button onClick={() => refetch()} className="bg-[#009688] text-white hover:bg-[#007a6b]">
          Retry
        </Button>
      </div>
    );
  }

  const isSaving = isUpdating || isUploadingAvatar;

  return (
    <div className="w-full bg-white dark:bg-gray-950 pb-8">
      <div className="mx-auto max-w-4xl p-4 sm:p-6">
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Profile settings</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Update your name, contact details, and profile logo.
          </p>
        </div>

        <div className="space-y-8">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <div className="relative">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900">
                {avatarPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarPreview}
                    alt={displayName}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <span className="text-2xl font-semibold text-[#009688]">
                    {(formData.firstName || formData.lastName || profile.email || 'A')
                      .charAt(0)
                      .toUpperCase()}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isSaving}
                className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-[#009688] shadow-sm transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900"
                aria-label="Upload profile logo"
              >
                {isUploadingAvatar ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Camera className="h-4 w-4" />
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                className="hidden"
                onChange={handleAvatarSelect}
              />
            </div>
            <div>
              <p className="text-base font-medium text-gray-900 dark:text-white">{displayName}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">{profile.email}</p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isSaving}
                className="mt-2 text-sm font-medium text-[#009688] hover:underline disabled:opacity-50"
              >
                {pendingAvatar ? 'New logo selected' : 'Change logo'}
              </button>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                JPEG, PNG, GIF, or WebP. Max 5MB.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                First name
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center border-r border-gray-300 bg-gray-50 pr-2 pl-4 dark:border-gray-700 dark:bg-gray-800">
                  <User className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                </div>
                <input
                  type="text"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  disabled={isSaving}
                  className="w-full rounded-lg border border-gray-300 bg-white py-3 pr-4 pl-16 text-sm text-gray-900 outline-none focus:border-transparent focus:ring-2 focus:ring-teal-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Last name
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center border-r border-gray-300 bg-gray-50 pr-2 pl-4 dark:border-gray-700 dark:bg-gray-800">
                  <User className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                </div>
                <input
                  type="text"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  disabled={isSaving}
                  className="w-full rounded-lg border border-gray-300 bg-white py-3 pr-4 pl-16 text-sm text-gray-900 outline-none focus:border-transparent focus:ring-2 focus:ring-teal-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Email
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center border-r border-gray-300 bg-gray-50 pr-2 pl-4 dark:border-gray-700 dark:bg-gray-800">
                  <Mail className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                </div>
                <input
                  type="email"
                  value={profile.email || ''}
                  disabled
                  className="w-full cursor-not-allowed rounded-lg border border-gray-300 bg-gray-50 py-3 pr-4 pl-16 text-sm text-gray-500 outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Phone
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center border-r border-gray-300 bg-gray-50 pr-2 pl-4 dark:border-gray-700 dark:bg-gray-800">
                  <Phone className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                </div>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  disabled={isSaving}
                  placeholder="+2348012345678"
                  className="w-full rounded-lg border border-gray-300 bg-white py-3 pr-4 pl-16 text-sm text-gray-900 outline-none focus:border-transparent focus:ring-2 focus:ring-teal-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Date of birth
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center border-r border-gray-300 bg-gray-50 pr-2 pl-4 dark:border-gray-700 dark:bg-gray-800">
                  <Calendar className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                </div>
                <input
                  type="date"
                  name="dateOfBirth"
                  value={formData.dateOfBirth}
                  onChange={handleChange}
                  disabled={isSaving}
                  className="w-full rounded-lg border border-gray-300 bg-white py-3 pr-4 pl-16 text-sm text-gray-900 outline-none focus:border-transparent focus:ring-2 focus:ring-teal-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
            </div>

            <div className="lg:col-span-2">
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Address
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute top-0 left-0 flex items-start border-r border-gray-300 bg-gray-50 py-3 pr-2 pl-4 dark:border-gray-700 dark:bg-gray-800">
                  <MapPin className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                </div>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  disabled={isSaving}
                  rows={3}
                  placeholder="123 Main Street, Lagos"
                  className="w-full rounded-lg border border-gray-300 bg-white py-3 pr-4 pl-16 text-sm text-gray-900 outline-none focus:border-transparent focus:ring-2 focus:ring-teal-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 flex justify-end gap-3 border-t border-gray-200 pt-6 dark:border-gray-800">
          <button
            type="button"
            onClick={handleCancel}
            disabled={isSaving}
            className="cursor-pointer rounded-lg border border-gray-300 px-6 py-2.5 font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="flex cursor-pointer items-center gap-2 rounded-lg bg-teal-600 px-6 py-2.5 font-medium text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-teal-500 dark:hover:bg-teal-600"
          >
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
            {isSaving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  );
};
