import React, { useEffect, useState } from 'react';
import { Ban, Check, CheckSquare, FileText, Info, Lock, X } from 'lucide-react';
import type { MaterialCategory } from '../types/slate';
import {
  SPEC_INSTITUTES,
  SPECIFICATION_MATRIX,
  getApplicableInstitutes,
  getInstituteAnsweredCount,
  getInstituteStatus,
  type SelectedSpecsMap,
  type SpecInstitute,
} from '../data/specificationMatrix';

interface SpecStandardsModalProps {
  open: boolean;
  category: MaterialCategory;
  selections: SelectedSpecsMap;
  onClose: () => void;
  onApply: (nextSelections: SelectedSpecsMap) => void;
}

export const SpecStandardsModal: React.FC<SpecStandardsModalProps> = ({
  open,
  category,
  selections,
  onClose,
  onApply,
}) => {
  const [activeInstitute, setActiveInstitute] = useState<SpecInstitute | null>(null);
  const [draft, setDraft] = useState<SelectedSpecsMap>({});
  const [notTestedMap, setNotTestedMap] = useState<
    Partial<Record<SpecInstitute, Record<string, boolean>>>
  >({});

  useEffect(() => {
    if (open) {
      setActiveInstitute(null);
      setDraft(JSON.parse(JSON.stringify(selections)) as SelectedSpecsMap);
      setNotTestedMap({});
    }
  }, [open, selections]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeQuestions = activeInstitute
    ? SPECIFICATION_MATRIX[category][activeInstitute]
    : [];
  const activeAnswers = activeInstitute ? draft[activeInstitute] ?? {} : {};
  const activeNotTested = activeInstitute ? notTestedMap[activeInstitute] ?? {} : {};
  const activeStatus = activeInstitute
    ? getInstituteStatus(category, activeInstitute, draft)
    : 'none';

  const setAnswer = (questionId: string, value: string) => {
    if (!activeInstitute) return;
    setDraft((prev) => ({
      ...prev,
      [activeInstitute]: {
        ...(prev[activeInstitute] ?? {}),
        [questionId]: value,
      },
    }));
    if (value.trim().length > 0) {
      setNotTestedMap((prev) => ({
        ...prev,
        [activeInstitute]: {
          ...(prev[activeInstitute] ?? {}),
          [questionId]: false,
        },
      }));
    }
  };

  const toggleNotTested = (questionId: string) => {
    if (!activeInstitute) return;
    const currentlyMarked = Boolean(activeNotTested[questionId]);
    if (currentlyMarked) {
      setNotTestedMap((prev) => ({
        ...prev,
        [activeInstitute]: {
          ...(prev[activeInstitute] ?? {}),
          [questionId]: false,
        },
      }));
    } else {
      setNotTestedMap((prev) => ({
        ...prev,
        [activeInstitute]: {
          ...(prev[activeInstitute] ?? {}),
          [questionId]: true,
        },
      }));
      setDraft((prev) => {
        const instCopy = { ...(prev[activeInstitute] ?? {}) };
        delete instCopy[questionId];
        return { ...prev, [activeInstitute]: instCopy };
      });
    }
  };

  const clearActive = () => {
    if (!activeInstitute) return;
    setDraft((prev) => ({
      ...prev,
      [activeInstitute]: {},
    }));
    setNotTestedMap((prev) => ({
      ...prev,
      [activeInstitute]: {},
    }));
  };

  const applicableInstitutes = getApplicableInstitutes(category);
  const orderedInstitutes = [
    ...applicableInstitutes,
    ...SPEC_INSTITUTES.filter((inst) => SPECIFICATION_MATRIX[category][inst.id].length === 0),
  ];

  const configuredInstitutes = SPEC_INSTITUTES.map((inst) => ({
    inst,
    status: getInstituteStatus(category, inst.id, draft),
    answered: getInstituteAnsweredCount(category, inst.id, draft),
    total: SPECIFICATION_MATRIX[category][inst.id].length,
  })).filter((entry) => entry.status === 'complete' || entry.status === 'partial');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="spec-standards-modal-title"
      className="fixed inset-0 z-50 bg-[#1b1e20]/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl border-2 border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20] flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#1b1e20] dark:bg-[#2f3640] text-[#fbf8ef] px-6 py-4 border-b-2 border-[#ffb606] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="w-4 h-4 text-[#ffb606] shrink-0" />
            <div className="min-w-0">
              <h2
                id="spec-standards-modal-title"
                className="font-display text-lg font-bold uppercase tracking-wide truncate"
              >
                Specification · {category}
              </h2>
              <p className="text-[11px] font-mono-tabular text-[#fbf8ef]/70">
                Choose a standard institute on the left, then select verified specification grades from the dropdowns on the right.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close specification popup"
            className="p-1 text-[#fbf8ef]/80 hover:text-[#ffb606] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2-Panel Split Body */}
        <div className="grid grid-cols-1 md:grid-cols-12 flex-1 min-h-0 overflow-hidden">
          {/* LEFT PANEL: Specification Institutes */}
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r-2 border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] overflow-y-auto">
            <div className="px-4 py-2.5 bg-[#2f3640] dark:bg-[#1b1e20] text-[#fbf8ef] text-xs font-semibold uppercase tracking-wider border-b border-[#1b1e20] dark:border-[#6c7476]">
              1. Specification Institute
            </div>

            <div className="divide-y divide-[#6c7476]/40">
              {orderedInstitutes.map((inst) => {
                const isSelected = activeInstitute === inst.id;
                const questions = SPECIFICATION_MATRIX[category][inst.id];
                const answeredCount = getInstituteAnsweredCount(category, inst.id, draft);
                const status = getInstituteStatus(category, inst.id, draft);

                return (
                  <button
                    key={inst.id}
                    type="button"
                    onClick={() => setActiveInstitute(inst.id)}
                    className={`w-full px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors duration-150 cursor-pointer ${
                      isSelected
                        ? 'bg-[#005f73] text-[#fbf8ef]'
                        : 'bg-[#f3eedc] dark:bg-[#2f3640] text-[#1b1e20] dark:text-[#fbf8ef] hover:bg-[#fbf8ef] dark:hover:bg-[#1b1e20]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-mono-tabular text-sm font-bold tracking-wide">
                        {inst.id}
                      </div>
                      <div
                        className={`text-xs truncate ${
                          isSelected ? 'text-[#fbf8ef]/80' : 'text-[#6c7476] dark:text-[#fbf8ef]/70'
                        }`}
                      >
                        {inst.name}
                      </div>
                    </div>

                    <div className="shrink-0">
                      {status === 'na' ? (
                        <span
                          className={`font-mono-tabular text-[11px] uppercase px-2 py-0.5 border ${
                            isSelected
                              ? 'border-[#fbf8ef]/40 text-[#fbf8ef]/70'
                              : 'border-[#6c7476]/50 text-[#6c7476] dark:text-[#fbf8ef]/70 bg-[#fbf8ef] dark:bg-[#1b1e20]'
                          }`}
                        >
                          No Spec
                        </span>
                      ) : status === 'complete' ? (
                        <span className="status-pill inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-mono-tabular font-bold bg-[#3b5a4a] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]">
                          <Check className="w-3 h-3 text-[#ffb606]" />
                          <span>
                            {answeredCount}/{questions.length}
                          </span>
                        </span>
                      ) : status === 'partial' ? (
                        <span className="status-pill inline-flex items-center px-2.5 py-0.5 text-[11px] font-mono-tabular font-bold bg-[#f26419] text-[#fbf8ef] border border-[#4e3629]">
                          {answeredCount}/{questions.length}
                        </span>
                      ) : (
                        <span
                          className={`font-mono-tabular text-[11px] px-2 py-0.5 border ${
                            isSelected
                              ? 'border-[#fbf8ef]/50 text-[#fbf8ef]'
                              : 'border-[#6c7476]/60 text-[#6c7476] dark:text-[#fbf8ef]/70 bg-[#fbf8ef] dark:bg-[#1b1e20]'
                          }`}
                        >
                          0/{questions.length}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT PANEL: Unresponsive until institute selected, then Technical Parameter Sheet */}
          <div className="md:col-span-8 bg-[#fbf8ef] dark:bg-[#1b1e20] flex flex-col min-h-[320px] overflow-y-auto">
            <div className="px-4 py-2.5 bg-[#1b1e20] dark:bg-[#2f3640] text-[#fbf8ef] text-xs font-semibold uppercase tracking-wider border-b border-[#1b1e20] dark:border-[#6c7476] flex items-center justify-between gap-2 shrink-0">
              <span>
                2.{' '}
                {activeInstitute
                  ? `${activeInstitute} Technical Parameters (${category})`
                  : 'Technical Specification Parameters'}
              </span>

              {activeInstitute && activeQuestions.length > 0 && (
                <button
                  type="button"
                  onClick={clearActive}
                  className="px-2.5 py-0.5 text-[11px] uppercase bg-[#2f3640] dark:bg-[#1b1e20] text-[#fbf8ef] border border-[#fbf8ef]/30 hover:bg-[#6c7476] cursor-pointer"
                >
                  Clear Section
                </button>
              )}
            </div>

            {activeInstitute === null ? (
              <div
                aria-disabled="true"
                className="flex-1 p-8 flex flex-col items-center justify-center text-center bg-[#e8e4d8]/65 dark:bg-[#2f3640]/50 text-[#6c7476] dark:text-[#fbf8ef]/70 select-none pointer-events-none"
              >
                <Lock className="w-8 h-8 mb-3 text-[#6c7476] dark:text-[#fbf8ef]/60" />
                <p className="font-display text-base uppercase tracking-wide text-[#2f3640] dark:text-[#fbf8ef]">
                  Select a Standard Institute First
                </p>
                <p className="text-xs max-w-md mt-1.5 leading-relaxed">
                  Choose {applicableInstitutes.map((i) => i.id).join(', ')} from the left panel to
                  unlock the dropdown specification options for <strong>{category}</strong>.
                </p>
              </div>
            ) : activeQuestions.length === 0 ? (
              <div className="flex-1 p-8 flex flex-col items-center justify-center text-center bg-[#f3eedc]/50 dark:bg-[#2f3640]/40">
                <CheckSquare className="w-8 h-8 mb-3 text-[#6c7476] dark:text-[#fbf8ef]/60" />
                <p className="font-display text-base uppercase tracking-wide text-[#1b1e20] dark:text-[#fbf8ef]">
                  No {activeInstitute} Specification Applicable
                </p>
                <p className="text-xs text-[#6c7476] dark:text-[#fbf8ef]/70 max-w-md mt-1.5 leading-relaxed">
                  <strong>{activeInstitute}</strong> does not govern standard parameters for the{' '}
                  <strong>{category}</strong> category. Select another institute on the left panel.
                </p>
              </div>
            ) : (
              <div className="p-5 space-y-4 flex-1 overflow-y-auto">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#6c7476]/40 text-xs">
                  <span className="text-[#2f3640] dark:text-[#f3eedc] max-w-xl leading-relaxed">
                    Select the verified standard classification or test grade from each dropdown.
                    Parameters left unselected or marked <strong>Not Tested</strong> mark{' '}
                    {activeInstitute} as <strong className="text-[#f26419]">Partial</strong>; full
                    selection marks it <strong className="text-[#3b5a4a] dark:text-[#ffb606]">Complete</strong>.
                  </span>
                  {activeStatus === 'complete' && (
                    <span className="status-pill px-2.5 py-0.5 text-[11px] font-bold uppercase bg-[#3b5a4a] text-[#fbf8ef]">
                      Complete
                    </span>
                  )}
                  {activeStatus === 'partial' && (
                    <span className="status-pill px-2.5 py-0.5 text-[11px] font-bold uppercase bg-[#f26419] text-[#fbf8ef]">
                      Partial
                    </span>
                  )}
                </div>

                {activeQuestions.map((q, idx) => {
                  const val = activeAnswers[q.id] ?? '';
                  const isAnswered = val.trim().length > 0;
                  const isMarkedNotTested = Boolean(activeNotTested[q.id]) && !isAnswered;

                  return (
                    <div
                      key={q.id}
                      className={`p-4 border transition-colors duration-150 space-y-2.5 ${
                        isAnswered
                          ? 'border-[#005f73] dark:border-[#0081a7] bg-[#005f73]/5 dark:bg-[#0081a7]/15'
                          : isMarkedNotTested
                          ? 'border-dashed border-[#6c7476] bg-[#e8e4d8]/50 dark:bg-[#2f3640]/50'
                          : 'border-[#6c7476]/70 bg-[#fbf8ef] dark:bg-[#2f3640]/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#1b1e20] dark:text-[#fbf8ef]">
                            <span className="font-mono-tabular text-[#005f73] dark:text-[#ffb606] mr-1.5">
                              {String(idx + 1).padStart(2, '0')}.
                            </span>
                            {q.question}
                          </div>
                          <div className="mt-1 flex items-start gap-1.5 text-[11px] text-[#6c7476] dark:text-[#fbf8ef]/70 leading-relaxed">
                            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#3b5a4a] dark:text-[#ffb606]" />
                            <span>
                              <strong>Std Ref:</strong> {q.hint}
                            </span>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {isAnswered ? (
                            <span className="status-pill inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono-tabular font-bold uppercase bg-[#3b5a4a] text-[#fbf8ef]">
                              <Check className="w-3 h-3 text-[#ffb606]" />
                              <span>Verified</span>
                            </span>
                          ) : (
                            <span className="status-pill inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono-tabular font-semibold uppercase bg-[#f3eedc] dark:bg-[#1b1e20] text-[#6c7476] dark:text-[#fbf8ef]/70 border border-[#6c7476]/50">
                              <span>{isMarkedNotTested ? 'Not Tested' : 'Pending'}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                        <select
                          aria-label={q.question}
                          disabled={isMarkedNotTested}
                          value={val}
                          onChange={(e) => setAnswer(q.id, e.target.value)}
                          className="flex-1 px-3 py-2 text-xs bg-[#fbf8ef] dark:bg-[#1b1e20] border border-[#1b1e20] dark:border-[#6c7476] text-[#1b1e20] dark:text-[#fbf8ef] disabled:bg-[#e8e4d8] dark:disabled:bg-[#2f3640] disabled:text-[#6c7476] dark:disabled:text-[#fbf8ef]/50 disabled:cursor-not-allowed"
                        >
                          <option value="">
                            {isMarkedNotTested
                              ? '-- Marked as not tested / unverified --'
                              : '-- Select specification --'}
                          </option>
                          {q.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => toggleNotTested(q.id)}
                          className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider border cursor-pointer shrink-0 transition-colors duration-150 ${
                            isMarkedNotTested
                              ? 'bg-[#1b1e20] text-[#fbf8ef] border-[#1b1e20] dark:bg-[#ffb606] dark:text-[#1b1e20] dark:border-[#ffb606]'
                              : 'bg-[#f3eedc] dark:bg-[#1b1e20] text-[#2f3640] dark:text-[#f3eedc] border-[#6c7476] hover:border-[#1b1e20] dark:hover:border-[#ffb606] hover:bg-[#e8e4d8] dark:hover:bg-[#2f3640]'
                          }`}
                        >
                          <Ban className="w-3 h-3" />
                          <span>{isMarkedNotTested ? 'Specify Value' : 'Not Tested'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer: Active Institute Pills Preview & Actions */}
        <div className="border-t-2 border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#6c7476] dark:text-[#fbf8ef]/70">
              Applied Specifications:
            </span>
            {configuredInstitutes.length === 0 ? (
              <span className="text-xs text-[#6c7476] dark:text-[#fbf8ef]/70">No institute parameters specified yet</span>
            ) : (
              configuredInstitutes.map(({ inst, status, answered, total }) => (
                <span
                  key={inst.id}
                  title={`${inst.id}: ${answered}/${total} verified`}
                  className={`status-pill inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-mono-tabular font-bold uppercase ${
                    status === 'complete'
                      ? 'bg-[#3b5a4a] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476]'
                      : 'bg-[#f26419] text-[#fbf8ef] border border-[#4e3629]'
                  }`}
                >
                  {status === 'complete' && <Check className="w-3 h-3 text-[#ffb606]" />}
                  <span>
                    {inst.id} ({answered}/{total})
                  </span>
                </span>
              ))
            )}
          </div>

          <div className="flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold uppercase tracking-wider bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#2f3640] hover:text-[#fbf8ef] dark:hover:bg-[#ffb606] dark:hover:text-[#1b1e20] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onApply(draft)}
              className="px-5 py-2 text-xs font-semibold uppercase tracking-wider bg-[#005f73] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#0081a7] hover:bg-[#0081a7] cursor-pointer"
            >
              Apply Specification
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
