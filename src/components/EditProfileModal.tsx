import React, { useEffect, useState } from 'react';
import { Pencil, Trash2, X } from 'lucide-react';
import type { SlateUser } from '../types/slate';
import { ConfirmDialog } from './ConfirmDialog';

interface EditProfileModalProps {
  user: SlateUser;
  onClose: () => void;
  onSave: (payload: {
    fullName: string;
    organization: string;
    username: string;
    password?: string;
    confirmPassword?: string;
  }) => Promise<void>;
  onDeleteAccount: () => Promise<void>;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  user,
  onClose,
  onSave,
  onDeleteAccount,
}) => {
  const [fullName, setFullName] = useState(user.fullName);
  const [organization, setOrganization] = useState(user.organization);
  const [username, setUsername] = useState(user.username);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeleteDialogOpen && !isDeletingAccount) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, isDeleteDialogOpen, isDeletingAccount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length > 0 || confirmPassword.length > 0) {
      if (password.length < 4) {
        setError('New password must be at least 4 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Password and re-entered password do not match.');
        return;
      }
    }

    setIsSaving(true);
    try {
      await onSave({
        fullName: fullName.trim(),
        organization: organization.trim(),
        username: username.trim(),
        ...(password.length > 0
          ? { password, confirmPassword }
          : {}),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-modal-title"
      className="fixed inset-0 z-50 bg-[#1b1e20]/65 dark:bg-[#1b1e20]/80 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg border-2 border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#1b1e20] dark:bg-[#2f3640] text-[#fbf8ef] px-6 py-4 border-b-2 border-[#ffb606] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Pencil className="w-4 h-4 text-[#ffb606]" />
            <h2
              id="edit-profile-modal-title"
              className="font-display text-lg font-bold uppercase tracking-wide"
            >
              Edit Profile
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Edit Profile"
            className="p-1 text-[#fbf8ef]/80 hover:text-[#ffb606] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 border-2 border-[#f26419] bg-[#f26419]/15 text-[#1b1e20] dark:text-[#fbf8ef] text-xs font-semibold"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="profile-dashboard-name"
              className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1.5"
            >
              Dashboard Name
            </label>
            <input
              id="profile-dashboard-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Dashboard display name"
              className="w-full px-3.5 py-2.5 text-sm bg-[#fbf8ef] dark:bg-[#2f3640] border border-[#1b1e20] dark:border-[#6c7476] text-[#1b1e20] dark:text-[#fbf8ef]"
            />
          </div>

          <div>
            <label
              htmlFor="profile-company-name"
              className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1.5"
            >
              Company Name
            </label>
            <input
              id="profile-company-name"
              type="text"
              required
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="Company or organization"
              className="w-full px-3.5 py-2.5 text-sm bg-[#fbf8ef] dark:bg-[#2f3640] border border-[#1b1e20] dark:border-[#6c7476] text-[#1b1e20] dark:text-[#fbf8ef]"
            />
          </div>

          <div>
            <label
              htmlFor="profile-username"
              className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1.5"
            >
              Username
            </label>
            <input
              id="profile-username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username"
              className="w-full px-3.5 py-2.5 text-sm bg-[#fbf8ef] dark:bg-[#2f3640] border border-[#1b1e20] dark:border-[#6c7476] text-[#1b1e20] dark:text-[#fbf8ef] font-mono-tabular"
            />
          </div>

          <div className="pt-2 border-t border-[#6c7476]/40 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-new-password"
                className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1.5"
              >
                Password (Optional)
              </label>
              <input
                id="profile-new-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Leave blank to keep"
                className="w-full px-3.5 py-2.5 text-sm bg-[#fbf8ef] dark:bg-[#2f3640] border border-[#1b1e20] dark:border-[#6c7476] text-[#1b1e20] dark:text-[#fbf8ef] placeholder:text-[#6c7476]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-confirm-password"
                className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1.5"
              >
                Re-enter Password
              </label>
              <input
                id="profile-confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full px-3.5 py-2.5 text-sm bg-[#fbf8ef] dark:bg-[#2f3640] border border-[#1b1e20] dark:border-[#6c7476] text-[#1b1e20] dark:text-[#fbf8ef] placeholder:text-[#6c7476]"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#6c7476]/40 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setIsDeleteDialogOpen(true);
              }}
              disabled={isSaving || isDeletingAccount}
              className="px-3.5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#f26419]/15 dark:bg-[#f26419]/20 text-[#4e3629] dark:text-[#ffb606] border border-[#f26419] hover:bg-[#f26419] hover:text-[#fbf8ef] disabled:opacity-50 transition-colors duration-150 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Permanently Delete Account</span>
            </button>

            <div className="flex items-center gap-3 ml-auto">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving || isDeletingAccount}
                className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#f3eedc] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#2f3640] hover:text-[#fbf8ef] dark:hover:bg-[#fbf8ef] dark:hover:text-[#1b1e20] transition-colors duration-150 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving || isDeletingAccount}
                className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#005f73] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#0081a7] hover:bg-[#0081a7] disabled:opacity-50 transition-colors duration-150 cursor-pointer"
              >
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>

      <ConfirmDialog
        mode="account-delete"
        open={isDeleteDialogOpen}
        username={user.username}
        fullName={user.fullName}
        isBusy={isDeletingAccount}
        onCancel={() => {
          if (!isDeletingAccount) {
            setIsDeleteDialogOpen(false);
          }
        }}
        onConfirm={async () => {
          setIsDeletingAccount(true);
          setError(null);
          try {
            await onDeleteAccount();
          } catch (err) {
            setError(
              err instanceof Error ? err.message : 'Unable to permanently delete account.'
            );
            setIsDeleteDialogOpen(false);
          } finally {
            setIsDeletingAccount(false);
          }
        }}
      />
    </div>
  );
};
