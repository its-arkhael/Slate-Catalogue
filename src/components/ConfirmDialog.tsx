import React, { useEffect, useState } from 'react';
import { AlertTriangle, ShieldAlert, X } from 'lucide-react';

interface BaseDialogProps {
  open: boolean;
  onCancel: () => void;
  isBusy?: boolean;
}

export interface DoubleConfirmDialogProps extends BaseDialogProps {
  mode: 'double';
  variant?: 'danger' | 'warning';
  subjectLabel: string;
  firstTitle: string;
  firstMessage: string;
  firstConfirmLabel?: string;
  secondTitle: string;
  secondMessage: string;
  secondConfirmLabel?: string;
  onConfirm: () => void | Promise<void>;
}

export interface GithubUploadDeleteDialogProps extends BaseDialogProps {
  mode: 'github-upload-delete';
  itemCode: string;
  itemName: string;
  itemSupplier: string;
  onConfirm: () => void | Promise<void>;
}

export interface AccountDeleteDialogProps extends BaseDialogProps {
  mode: 'account-delete';
  username: string;
  fullName: string;
  onConfirm: () => void | Promise<void>;
}

export type ConfirmDialogProps =
  | DoubleConfirmDialogProps
  | GithubUploadDeleteDialogProps
  | AccountDeleteDialogProps;

function generateSixDigitCode(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return String(100000 + (arr[0] % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = (props) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [typedPhrase, setTypedPhrase] = useState('');
  const [cancelStep, setCancelStep] = useState<0 | 1>(0);
  const [verificationCode, setVerificationCode] = useState<string>(() => generateSixDigitCode());

  useEffect(() => {
    if (props.open) {
      setStep(1);
      setTypedPhrase('');
      setCancelStep(0);
      setVerificationCode(generateSixDigitCode());
    }
  }, [props.open]);

  useEffect(() => {
    if (!props.open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !props.isBusy) {
        if (props.mode === 'github-upload-delete') {
          setCancelStep((prev) => (prev === 0 ? 1 : 0));
        } else {
          props.onCancel();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [props.open, props.isBusy, props.mode, props.onCancel]);

  if (!props.open) return null;

  if (props.mode === 'account-delete') {
    const isCodeMatched = typedPhrase.trim() === verificationCode;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-delete-modal-title"
        className="fixed inset-0 z-[60] bg-[#1b1e20]/80 flex items-center justify-center p-4"
        onClick={() => {
          if (!props.isBusy) props.onCancel();
        }}
      >
        <div
          className="w-full max-w-lg border-2 border-[#f26419] bg-[#fbf8ef] dark:bg-[#1b1e20]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="bg-[#1b1e20] dark:bg-[#2f3640] text-[#fbf8ef] px-6 py-4 border-b-2 border-[#f26419] flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-5 h-5 text-[#f26419]" />
              <h2
                id="account-delete-modal-title"
                className="font-display text-lg font-bold uppercase tracking-wide"
              >
                {step === 1
                  ? 'Permanently Delete Account?'
                  : 'Final Confirmation — Are You Sure?'}
              </h2>
            </div>
            <button
              type="button"
              disabled={props.isBusy}
              onClick={props.onCancel}
              aria-label="Close delete account dialog"
              className="p-1 text-[#fbf8ef]/80 hover:text-[#ffb606] cursor-pointer disabled:opacity-40"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {step === 1 ? (
            <div className="p-6 space-y-4">
              <div className="p-4 border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] space-y-1">
                <div className="font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#f26419] dark:text-[#ffb606]">
                  @{props.username}
                </div>
                <div className="text-sm font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
                  {props.fullName}
                </div>
              </div>

              <div className="p-4 border-2 border-[#f26419] bg-[#f26419]/10 text-xs text-[#1b1e20] dark:text-[#fbf8ef] space-y-2 leading-relaxed">
                <p className="font-bold uppercase tracking-wider text-[#4e3629] dark:text-[#ffb606]">
                  Irreversible Account Destruction Warning
                </p>
                <p>
                  Are you sure you want to permanently delete your account? Proceeding will immediately:
                </p>
                <ul className="list-disc pl-4 space-y-1">
                  <li>Permanently erase all materials you uploaded to the SQL catalogue.</li>
                  <li>Permanently delete all saved BOQ calculations, price logs, and transaction receipts.</li>
                  <li>Revoke all account privileges immediately. Re-registering later with identical details creates an empty new account and cannot recover deleted data.</li>
                </ul>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#6c7476]/40">
                <button
                  type="button"
                  onClick={props.onCancel}
                  className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#f3eedc] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#2f3640] hover:text-[#fbf8ef] dark:hover:bg-[#fbf8ef] dark:hover:text-[#1b1e20] cursor-pointer"
                >
                  Keep Account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTypedPhrase('');
                    setStep(2);
                  }}
                  className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#f26419] text-[#fbf8ef] border border-[#1b1e20] hover:bg-[#4e3629] cursor-pointer"
                >
                  Yes, Continue to Verification
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (isCodeMatched && !props.isBusy) {
                  void props.onConfirm();
                }
              }}
              className="p-6 space-y-4"
            >
              <div className="p-3.5 border-2 border-[#f26419] bg-[#f26419]/15 text-xs text-[#1b1e20] dark:text-[#fbf8ef] leading-relaxed">
                <strong>Point of No Return:</strong> Deleting <strong>@{props.username}</strong>{' '}
                will wipe every uploaded catalogue line, saved calculator BOQ, and receipt forever.
              </div>

              <div className="p-4 border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] text-center space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc]">
                  Type this exact 6-digit security code to confirm erasure
                </div>
                <div className="font-mono-tabular text-2xl font-bold tracking-[0.28em] text-[#f26419] dark:text-[#ffb606] select-none">
                  {verificationCode}
                </div>
              </div>

              <div>
                <label
                  htmlFor="account-delete-code-input"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#2f3640] dark:text-[#f3eedc] mb-1.5"
                >
                  Enter 6-Digit Verification Number
                </label>
                <input
                  id="account-delete-code-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  value={typedPhrase}
                  onChange={(e) => setTypedPhrase(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="000000"
                  className="w-full px-3.5 py-2.5 text-base tracking-[0.25em] text-center bg-[#fbf8ef] dark:bg-[#2f3640] border-2 border-[#1b1e20] dark:border-[#6c7476] font-mono-tabular font-bold text-[#1b1e20] dark:text-[#fbf8ef]"
                />
                <p className="mt-1.5 text-[11px] font-mono-tabular text-[#6c7476] dark:text-[#fbf8ef]/70">
                  {isCodeMatched
                    ? '6-digit code matched. Account erasure unlocked.'
                    : 'Enter all 6 digits exactly to unlock permanent account deletion.'}
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#6c7476]/40">
                <button
                  type="button"
                  disabled={props.isBusy}
                  onClick={props.onCancel}
                  className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#f3eedc] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#2f3640] hover:text-[#fbf8ef] dark:hover:bg-[#fbf8ef] dark:hover:text-[#1b1e20] disabled:opacity-40 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!isCodeMatched || props.isBusy}
                  className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#f26419] text-[#fbf8ef] border border-[#1b1e20] hover:bg-[#4e3629] disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-150 cursor-pointer"
                >
                  {props.isBusy ? 'Erasing Account...' : 'Erase Account Forever'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (props.mode === 'github-upload-delete') {
    const expectedPhrase = `delete ${props.itemCode}`;
    const isExactMatch = typedPhrase === expectedPhrase;

    const requestCancel = () => {
      if (props.isBusy) return;
      setCancelStep(1);
    };

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-delete-modal-title"
        className="fixed inset-0 z-50 bg-[#1b1e20]/70 dark:bg-[#1b1e20]/85 flex items-center justify-center p-4"
        onClick={requestCancel}
      >
        <div
          className="w-full max-w-lg border-2 border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="bg-[#1b1e20] dark:bg-[#2f3640] text-[#fbf8ef] px-6 py-4 border-b-2 border-[#f26419] flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-4 h-4 text-[#f26419]" />
              <h2
                id="upload-delete-modal-title"
                className="font-display text-lg font-bold uppercase tracking-wide"
              >
                {cancelStep === 1
                  ? 'Confirm Cancellation'
                  : step === 1
                  ? 'Delete Uploaded Material'
                  : 'Final Verification Required'}
              </h2>
            </div>
            <button
              type="button"
              disabled={props.isBusy}
              onClick={requestCancel}
              aria-label="Close delete confirmation"
              className="p-1 text-[#fbf8ef]/80 hover:text-[#ffb606] cursor-pointer disabled:opacity-40"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {cancelStep === 1 ? (
            <div className="p-6 space-y-4">
              <div className="p-4 border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] text-sm text-[#1b1e20] dark:text-[#fbf8ef]">
                Are you sure you want to cancel deleting{' '}
                <strong className="font-mono-tabular">{props.itemCode}</strong>? The material will
                remain in the SQL catalogue.
              </div>
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#6c7476]/40">
                <button
                  type="button"
                  onClick={() => setCancelStep(0)}
                  className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#fbf8ef] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#f3eedc] dark:hover:bg-[#1b1e20] cursor-pointer"
                >
                  Stay on Prompt
                </button>
                <button
                  type="button"
                  onClick={props.onCancel}
                  className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#1b1e20] dark:bg-[#fbf8ef] text-[#fbf8ef] dark:text-[#1b1e20] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#2f3640] dark:hover:bg-[#f3eedc] cursor-pointer"
                >
                  Confirm Cancel
                </button>
              </div>
            </div>
          ) : step === 1 ? (
            <div className="p-6 space-y-4">
              <div className="p-4 border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] space-y-1">
                <div className="font-mono-tabular text-xs font-bold text-[#005f73] dark:text-[#ffb606]">
                  {props.itemCode}
                </div>
                <div className="text-sm font-bold text-[#1b1e20] dark:text-[#fbf8ef]">{props.itemName}</div>
                <div className="text-xs text-[#6c7476] dark:text-[#fbf8ef]/70">{props.itemSupplier}</div>
              </div>

              <p className="text-sm text-[#2f3640] dark:text-[#f3eedc] leading-relaxed">
                Deleting this uploaded material will permanently remove it from the SQLite
                database. You will be asked to type the verification words on the next step.
              </p>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#6c7476]/40">
                <button
                  type="button"
                  onClick={requestCancel}
                  className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#f3eedc] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#2f3640] hover:text-[#fbf8ef] dark:hover:bg-[#fbf8ef] dark:hover:text-[#1b1e20] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#f26419] text-[#1b1e20] border border-[#1b1e20] hover:bg-[#ffb606] cursor-pointer"
                >
                  Proceed to Verification
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (isExactMatch && !props.isBusy) {
                  void props.onConfirm();
                }
              }}
              className="p-6 space-y-4"
            >
              <div className="p-3.5 border-2 border-[#f26419] bg-[#f26419]/10 text-xs text-[#1b1e20] dark:text-[#fbf8ef] leading-relaxed">
                <strong>Permanent SQL Deletion:</strong> This action cannot be undone. This will
                permanently delete <strong>{props.itemName}</strong> from the catalogue.
              </div>

              <div>
                <label
                  htmlFor="github-delete-confirm-input"
                  className="block text-xs font-semibold text-[#2f3640] dark:text-[#f3eedc] mb-2"
                >
                  Type{' '}
                  <span className="font-mono-tabular font-bold px-2 py-0.5 bg-[#f3eedc] dark:bg-[#2f3640] border border-[#1b1e20] dark:border-[#6c7476] text-[#f26419] dark:text-[#ffb606] select-all">
                    {expectedPhrase}
                  </span>{' '}
                  precisely to confirm deletion:
                </label>
                <input
                  id="github-delete-confirm-input"
                  type="text"
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  value={typedPhrase}
                  onChange={(e) => setTypedPhrase(e.target.value)}
                  placeholder={expectedPhrase}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#fbf8ef] dark:bg-[#2f3640] border-2 border-[#1b1e20] dark:border-[#6c7476] font-mono-tabular text-[#1b1e20] dark:text-[#fbf8ef]"
                />
                <p className="mt-1.5 text-[11px] font-mono-tabular text-[#6c7476] dark:text-[#fbf8ef]/70">
                  {isExactMatch
                    ? 'Verification phrase matched.'
                    : 'Exact case-sensitive match required before deletion is enabled.'}
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#6c7476]/40">
                <button
                  type="button"
                  disabled={props.isBusy}
                  onClick={requestCancel}
                  className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#f3eedc] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#2f3640] hover:text-[#fbf8ef] dark:hover:bg-[#fbf8ef] dark:hover:text-[#1b1e20] disabled:opacity-40 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!isExactMatch || props.isBusy}
                  className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#f26419] text-[#fbf8ef] border border-[#1b1e20] hover:bg-[#4e3629] disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-150 cursor-pointer"
                >
                  {props.isBusy ? 'Deleting...' : 'Permanently Delete Upload'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  // Standard Double-Prompt Confirmation Modal (for BOQs, BOQ line items, and Upload cancellation)
  const isDanger = (props.variant ?? 'danger') === 'danger';
  const accentBorder = isDanger ? 'border-[#f26419]' : 'border-[#ffb606]';
  const iconColor = isDanger ? 'text-[#f26419]' : 'text-[#ffb606]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="double-confirm-modal-title"
      className="fixed inset-0 z-50 bg-[#1b1e20]/65 dark:bg-[#1b1e20]/85 flex items-center justify-center p-4"
      onClick={() => {
        if (!props.isBusy) props.onCancel();
      }}
    >
      <div
        className="w-full max-w-md border-2 border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20]"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`bg-[#1b1e20] dark:bg-[#2f3640] text-[#fbf8ef] px-6 py-4 border-b-2 ${accentBorder} flex items-center justify-between gap-4`}
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className={`w-4 h-4 ${iconColor}`} />
            <h2
              id="double-confirm-modal-title"
              className="font-display text-lg font-bold uppercase tracking-wide"
            >
              {step === 1 ? props.firstTitle : props.secondTitle}
            </h2>
          </div>
          <button
            type="button"
            disabled={props.isBusy}
            onClick={props.onCancel}
            aria-label="Close confirmation dialog"
            className="p-1 text-[#fbf8ef]/80 hover:text-[#ffb606] cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="p-3.5 border border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] text-sm font-semibold text-[#1b1e20] dark:text-[#fbf8ef]">
            {props.subjectLabel}
          </div>

          <p className="text-sm text-[#2f3640] dark:text-[#f3eedc] leading-relaxed">
            {step === 1 ? props.firstMessage : props.secondMessage}
          </p>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#6c7476]/40">
            {step === 1 ? (
              <>
                <button
                  type="button"
                  onClick={props.onCancel}
                  className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#f3eedc] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#2f3640] hover:text-[#fbf8ef] dark:hover:bg-[#fbf8ef] dark:hover:text-[#1b1e20] cursor-pointer"
                >
                  Go Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className={`px-5 py-2.5 text-xs font-semibold uppercase tracking-wider border border-[#1b1e20] cursor-pointer ${
                    isDanger
                      ? 'bg-[#f26419] text-[#1b1e20] hover:bg-[#ffb606]'
                      : 'bg-[#ffb606] text-[#1b1e20] hover:bg-[#f26419]'
                  }`}
                >
                  {props.firstConfirmLabel || 'Continue'}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={props.isBusy}
                  onClick={props.onCancel}
                  className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#f3eedc] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#2f3640] hover:text-[#fbf8ef] dark:hover:bg-[#fbf8ef] dark:hover:text-[#1b1e20] disabled:opacity-40 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={props.isBusy}
                  onClick={() => void props.onConfirm()}
                  className={`px-5 py-2.5 text-xs font-semibold uppercase tracking-wider border border-[#1b1e20] disabled:opacity-40 cursor-pointer ${
                    isDanger
                      ? 'bg-[#f26419] text-[#fbf8ef] hover:bg-[#4e3629]'
                      : 'bg-[#1b1e20] dark:bg-[#ffb606] text-[#fbf8ef] dark:text-[#1b1e20] hover:bg-[#2f3640]'
                  }`}
                >
                  {props.isBusy
                    ? 'Processing...'
                    : props.secondConfirmLabel || 'Confirm Delete'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
