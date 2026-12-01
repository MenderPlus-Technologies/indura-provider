'use client';

import type { ReactNode } from 'react';
import { useGetUserQuery } from '@/app/store/apiSlice';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Loader2, X } from 'lucide-react';

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'accent';

const toneClasses: Record<Tone, string> = {
  success:
    'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300',
  warning:
    'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
  danger:
    'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300',
  info: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300',
  neutral:
    'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
  accent:
    'border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-300',
};

const ACRONYMS = new Set(['id', 'kyc', 'bvn', 'nin', 'sms', 'pin']);

const titleCase = (value: string) =>
  value
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .split(' ')
    .filter(Boolean)
    .map((word) => (ACRONYMS.has(word) ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(' ');

const statusTone = (status: string): Tone => {
  switch (status) {
    case 'active':
    case 'verified':
    case 'approved':
    case 'passed':
    case 'returned':
      return 'success';
    case 'suspended':
    case 'pending':
      return 'warning';
    case 'deleted':
    case 'rejected':
    case 'failed':
      return 'danger';
    default:
      return 'neutral';
  }
};

export const StatusPill = ({ label, tone }: { label: string; tone: Tone }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium leading-none ${toneClasses[tone]}`}
  >
    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
    {label}
  </span>
);

export const StatusBadge = ({ status, label }: { status: string; label?: string }) => (
  <StatusPill label={label ?? titleCase(status || 'Unknown')} tone={statusTone(status)} />
);

export const RoleBadge = ({ role }: { role: string }) => {
  const normalized = role === 'provider' ? 'provider_staff' : role;
  const tone: Tone = normalized === 'admin' ? 'accent' : normalized === 'provider_staff' ? 'info' : 'neutral';
  const label = normalized === 'provider_staff' ? 'Provider staff' : titleCase(normalized || 'User');
  return <StatusPill label={label} tone={tone} />;
};

type AnyRecord = Record<string, unknown>;

const asRecord = (value: unknown): AnyRecord =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as AnyRecord) : {};

const asText = (value: unknown): string | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return typeof value === 'string' && value.trim() ? value.trim() : null;
};

const formatWhen = (value: unknown, withTime = true) => {
  const raw = asText(value);
  if (!raw) return null;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
};

const enabledLabel = (value: unknown) => (value === true ? 'On' : value === false ? 'Off' : null);

const DetailRow = ({ label, value }: { label: string; value: ReactNode }) => {
  if (value === null || value === undefined || value === '') return null;
  return (
    <div className="flex items-start justify-between gap-6 py-2.5">
      <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">{label}</span>
      <span className="text-right text-sm text-slate-800 dark:text-slate-100 break-words">{value}</span>
    </div>
  );
};

const Section = ({ title, rows }: { title: string; rows: Array<{ label: string; value: ReactNode }> }) => {
  const visible = rows.filter((row) => row.value !== null && row.value !== undefined && row.value !== '');
  if (visible.length === 0) return null;
  return (
    <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/40">
      <h3 className="px-4 pt-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {title}
      </h3>
      <div className="divide-y divide-slate-100 px-4 pb-1 dark:divide-slate-800">
        {visible.map((row) => (
          <DetailRow key={row.label} label={row.label} value={row.value} />
        ))}
      </div>
    </section>
  );
};

interface UserDetailsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string | null;
}

export const UserDetailsDrawer = ({ isOpen, onClose, userId }: UserDetailsDrawerProps) => {
  const { data: user, isLoading, error } = useGetUserQuery(userId || '', {
    skip: !isOpen || !userId,
  });

  const record = asRecord(user);
  const location = asRecord(record.location);
  const preferences = asRecord(record.preferences);
  const notifications = asRecord(preferences.notifications);
  const followUps = asRecord(preferences.mendyFollowUps);
  const nin = asRecord(record.nin);
  const bvn = asRecord(record.bvn);
  const kyc = asRecord(record.kyc);
  const identity = asRecord(kyc.identity);
  const structured = asRecord(identity.structuredAddress);
  const raw = asRecord(kyc.raw);
  const actions = asRecord(raw.Actions);
  const nextOfKin = asRecord(record.nextOfKin);
  const bank = asRecord(record.bankAccount);
  const medical = asRecord(record.medical);

  const name = asText(record.name) || asText(identity.fullName) || 'User';
  const email = asText(record.email);
  const role = asText(record.role) || 'user';
  const status = asText(record.status) || 'active';
  const userIdValue = asText(record._id) || asText(record.id);

  const actionEntries = Object.entries(actions).filter(
    ([, value]) => asText(value) && asText(value) !== 'Not Applicable'
  );

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full max-w-xl p-0">
        <SheetHeader className="items-start">
          <div className="min-w-0 space-y-2">
            <SheetTitle className="truncate">{isLoading ? 'User details' : name}</SheetTitle>
            <SheetDescription className="truncate">{email || 'Profile, identity, and preferences'}</SheetDescription>
            {!isLoading && !error && user && (
              <div className="flex flex-wrap gap-2 pt-1">
                <StatusBadge status={status} />
                <RoleBadge role={role} />
                <StatusBadge
                  status={record.isVerified === true ? 'verified' : 'none'}
                  label={record.isVerified === true ? 'Email verified' : 'Email not verified'}
                />
              </div>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8 shrink-0 cursor-pointer text-slate-700 dark:text-slate-300"
          >
            <X className="h-4 w-4" />
          </Button>
        </SheetHeader>

        <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50 p-4 dark:bg-slate-950">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-[#009688]" />
            </div>
          ) : error ? (
            <p className="py-16 text-center text-sm text-rose-600 dark:text-rose-400">
              Failed to load user details
            </p>
          ) : !user ? (
            <p className="py-16 text-center text-sm text-slate-500">No data available</p>
          ) : (
            <>
              {record.mustChangePassword === true && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                  This user must change their password on the next login.
                </div>
              )}

              <Section
                title="Profile"
                rows={[
                  { label: 'First name', value: asText(record.firstName) || asText(identity.firstName) },
                  { label: 'Last name', value: asText(record.lastName) || asText(identity.lastName) },
                  { label: 'Username', value: asText(record.username) },
                  { label: 'Gender', value: titleCase(asText(record.gender) || asText(identity.gender) || '') || null },
                  { label: 'Date of birth', value: formatWhen(record.dateOfBirth || identity.dateOfBirth, false) },
                  { label: 'Nationality', value: asText(record.nationality) || asText(identity.nationality) },
                  { label: 'Phone', value: asText(record.phone) || asText(identity.phoneNumber) },
                  { label: 'Occupation', value: asText(record.occupation) },
                  { label: 'Religion', value: asText(record.religion) },
                  { label: 'State of origin', value: asText(record.stateOfOrigin) || asText(raw.RegionOfOrigin) },
                  { label: 'Local area', value: asText(raw.LocalAreaOfOrigin) },
                ]}
              />

              <Section
                title="Location"
                rows={[
                  { label: 'Address', value: asText(location.address) || asText(identity.address) },
                  { label: 'City', value: asText(location.city) || asText(structured.SubAdminArea) },
                  { label: 'State', value: asText(location.state) || asText(structured.MainAdminArea) },
                  { label: 'Country', value: asText(location.country) || asText(identity.country) },
                ]}
              />

              <Section
                title="Account"
                rows={[
                  { label: 'User ID', value: userIdValue },
                  {
                    label: 'Provider admin',
                    value: record.isProviderAdmin === true ? <StatusPill label="Yes" tone="info" /> : 'No',
                  },
                  {
                    label: 'Transaction PIN',
                    value:
                      record.hasTransactionPin === true ? (
                        <StatusPill label="Set" tone="success" />
                      ) : record.hasTransactionPin === false ? (
                        <StatusPill label="Not set" tone="neutral" />
                      ) : null,
                  },
                  { label: 'Provider', value: asText(record.providerId) },
                  { label: 'Provider role', value: asText(record.providerRole) },
                  { label: 'Joined', value: formatWhen(record.createdAt) },
                  { label: 'Updated', value: formatWhen(record.updatedAt) },
                ]}
              />

              <Section
                title="Identity checks"
                rows={[
                  {
                    label: 'NIN',
                    value: asText(nin.status) ? (
                      <span className="inline-flex flex-col items-end gap-1">
                        <StatusBadge status={asText(nin.status) || 'none'} />
                        {asText(nin.idNumber) && <span className="font-mono text-xs">{asText(nin.idNumber)}</span>}
                        {formatWhen(nin.uploadedAt) && (
                          <span className="text-xs text-slate-500">Uploaded {formatWhen(nin.uploadedAt)}</span>
                        )}
                      </span>
                    ) : null,
                  },
                  {
                    label: 'BVN',
                    value: asText(bvn.status) ? (
                      <span className="inline-flex flex-col items-end gap-1">
                        <StatusBadge status={asText(bvn.status) || 'none'} />
                        {asText(bvn.idNumber) && <span className="font-mono text-xs">{asText(bvn.idNumber)}</span>}
                        {formatWhen(bvn.uploadedAt) && (
                          <span className="text-xs text-slate-500">Uploaded {formatWhen(bvn.uploadedAt)}</span>
                        )}
                      </span>
                    ) : null,
                  },
                  {
                    label: 'KYC status',
                    value: asText(kyc.status) ? <StatusBadge status={asText(kyc.status) || 'none'} /> : null,
                  },
                  { label: 'Provider', value: asText(kyc.provider) ? titleCase(asText(kyc.provider) || '') : null },
                  { label: 'Product', value: asText(kyc.product) ? titleCase(asText(kyc.product) || '') : null },
                  { label: 'ID type', value: asText(kyc.idType) || asText(identity.idType) },
                  { label: 'Result', value: asText(kyc.resultText) },
                  { label: 'Result code', value: asText(kyc.resultCode) },
                  { label: 'Smile job ID', value: asText(kyc.smileJobId) },
                  { label: 'Job ID', value: asText(kyc.jobId) },
                  { label: 'ID status', value: asText(raw.IDStatus) ? titleCase(asText(raw.IDStatus) || '') : null },
                  {
                    label: 'Confidence',
                    value:
                      raw.ConfidenceValue !== undefined && raw.ConfidenceValue !== ''
                        ? String(raw.ConfidenceValue)
                        : null,
                  },
                  { label: 'Started', value: formatWhen(kyc.startedAt) },
                  { label: 'Submitted', value: formatWhen(kyc.submittedAt) },
                  { label: 'Issuance date', value: formatWhen(identity.issuanceDate, false) },
                ]}
              />

              {actionEntries.length > 0 && (
                <section className="rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900/40">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Check results
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {actionEntries.map(([key, value]) => (
                      <StatusBadge
                        key={key}
                        status={String(value).toLowerCase()}
                        label={`${titleCase(key)}: ${titleCase(String(value))}`}
                      />
                    ))}
                  </div>
                </section>
              )}

              <Section
                title="Preferences"
                rows={[
                  { label: 'Currency', value: asText(preferences.currency) },
                  { label: 'Language', value: asText(preferences.language)?.toUpperCase() || null },
                  { label: 'Timezone', value: asText(preferences.timezone) },
                  { label: 'Date format', value: asText(preferences.dateFormat) },
                  { label: 'Time format', value: asText(preferences.timeFormat) },
                  { label: 'Email alerts', value: enabledLabel(notifications.email) },
                  { label: 'SMS alerts', value: enabledLabel(notifications.sms) },
                  { label: 'Push alerts', value: enabledLabel(notifications.push) },
                  { label: 'Mendy follow-ups', value: enabledLabel(followUps.enabled) },
                ]}
              />

              <Section
                title="Next of kin"
                rows={[
                  { label: 'Name', value: asText(nextOfKin.name) },
                  { label: 'Relationship', value: asText(nextOfKin.relationship) },
                  { label: 'Phone', value: asText(nextOfKin.phone) },
                  { label: 'Email', value: asText(nextOfKin.email) },
                  { label: 'Address', value: asText(nextOfKin.address) },
                ]}
              />

              <Section
                title="Bank account"
                rows={[
                  { label: 'Bank', value: asText(bank.bankName) },
                  { label: 'Account name', value: asText(bank.accountName) },
                  { label: 'Account number', value: asText(bank.accountNumber) },
                  { label: 'Currency', value: asText(bank.currency) },
                ]}
              />

              <Section
                title="Medical"
                rows={[
                  { label: 'Blood group', value: asText(medical.bloodGroup) },
                  { label: 'Genotype', value: asText(medical.bloodGenotype) },
                ]}
              />
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};
