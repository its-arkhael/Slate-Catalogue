import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Plus, X } from 'lucide-react';
import { searchConstructionLexicon } from '../data/constructionLexicon';

interface TagLexiconInputProps {
  id?: string;
  selectedTags: string[];
  onChangeTags: (tags: string[]) => void;
  draftText: string;
  onChangeDraftText: (text: string) => void;
  placeholder?: string;
}

export const TagLexiconInput: React.FC<TagLexiconInputProps> = ({
  id = 'upload-extra-tags',
  selectedTags,
  onChangeTags,
  draftText,
  onChangeDraftText,
  placeholder = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const { matches, totalMatches, lexiconSize } = useMemo(
    () => searchConstructionLexicon(draftText, selectedTags, 60),
    [draftText, selectedTags]
  );

  useEffect(() => {
    setHighlightedIdx(0);
  }, [draftText, selectedTags.length]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const addTagPill = (raw: string) => {
    const clean = raw.replace(/;+/g, '').trim();
    if (!clean) return;
    const exists = selectedTags.some((t) => t.toLowerCase() === clean.toLowerCase());
    if (!exists) {
      onChangeTags([...selectedTags, clean]);
    }
  };

  const addMultipleFromSemicolons = (value: string) => {
    if (!value.includes(';')) {
      onChangeDraftText(value);
      return;
    }
    const parts = value.split(';');
    const trailing = parts.pop() ?? '';
    const nextTags = [...selectedTags];
    for (const part of parts) {
      const clean = part.trim();
      if (clean && !nextTags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
        nextTags.push(clean);
      }
    }
    onChangeTags(nextTags);
    onChangeDraftText(trailing.replace(/^\s+/, ''));
  };

  const removeTagAt = (index: number) => {
    onChangeTags(selectedTags.filter((_, idx) => idx !== index));
    inputRef.current?.focus();
  };

  const handleSelectFromDropdown = (term: string) => {
    addTagPill(term);
    onChangeDraftText('');
    setIsOpen(true);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !draftText && selectedTags.length > 0) {
      e.preventDefault();
      onChangeTags(selectedTags.slice(0, -1));
      return;
    }

    if (e.key === 'ArrowDown' && isOpen && matches.length > 0) {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % matches.length);
      return;
    }

    if (e.key === 'ArrowUp' && isOpen && matches.length > 0) {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev - 1 + matches.length) % matches.length);
      return;
    }

    if (e.key === 'Escape') {
      setIsOpen(false);
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (draftText.trim()) {
        addTagPill(draftText);
        onChangeDraftText('');
      } else if (isOpen && matches[highlightedIdx]) {
        handleSelectFromDropdown(matches[highlightedIdx]);
      }
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <div
        onClick={() => {
          inputRef.current?.focus();
          setIsOpen(true);
        }}
        className="min-h-[38px] w-full px-2.5 py-1.5 bg-[#fbf8ef] dark:bg-[#1b1e20] border border-[#1b1e20] dark:border-[#6c7476] flex flex-wrap items-center gap-1.5 cursor-text"
      >
        {selectedTags.map((tag, idx) => (
          <span
            key={`${tag}-${idx}`}
            className="status-pill inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold bg-[#005f73] text-[#fbf8ef] border border-[#1b1e20] dark:border-[#0081a7]"
          >
            <span>{tag}</span>
            <button
              type="button"
              aria-label={`Remove tag ${tag}`}
              onClick={(e) => {
                e.stopPropagation();
                removeTagAt(idx);
              }}
              className="hover:text-[#ffb606] cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}

        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          value={draftText}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setIsOpen(true);
            addMultipleFromSemicolons(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          placeholder={selectedTags.length === 0 ? placeholder : ''}
          className="flex-1 min-w-[140px] bg-transparent text-sm text-[#1b1e20] dark:text-[#fbf8ef] outline-none placeholder:text-[#6c7476] dark:placeholder:text-[#fbf8ef]/60"
        />

        <button
          type="button"
          aria-label="Toggle technical lexicon dropdown"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen((prev) => !prev);
            inputRef.current?.focus();
          }}
          className="p-0.5 text-[#6c7476] dark:text-[#fbf8ef]/70 hover:text-[#1b1e20] dark:hover:text-[#ffb606] cursor-pointer shrink-0"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-1 z-30 border-2 border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20]">
          <div className="px-3 py-1.5 bg-[#1b1e20] dark:bg-[#2f3640] text-[#fbf8ef] text-[11px] font-mono-tabular flex items-center justify-between gap-2">
            <span>
              {totalMatches.toLocaleString()} match{totalMatches === 1 ? '' : 'es'} /{' '}
              {lexiconSize.toLocaleString()} technical terms
            </span>
            <span className="text-[#ffb606]">Type ; or click to stack pill</span>
          </div>

          <ul
            role="listbox"
            className="max-h-52 overflow-y-auto divide-y divide-[#6c7476]/30 text-xs"
          >
            {draftText.trim() &&
              !matches.some((m) => m.toLowerCase() === draftText.trim().toLowerCase()) && (
                <li>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectFromDropdown(draftText.trim());
                    }}
                    className="w-full px-3 py-2 text-left flex items-center justify-between gap-2 bg-[#f3eedc] dark:bg-[#2f3640] hover:bg-[#ffb606]/30 text-[#1b1e20] dark:text-[#fbf8ef] font-semibold cursor-pointer"
                  >
                    <span>Add custom tag &ldquo;{draftText.trim()}&rdquo;</span>
                    <Plus className="w-3.5 h-3.5 text-[#005f73] dark:text-[#ffb606]" />
                  </button>
                </li>
              )}

            {matches.length === 0 ? (
              <li className="px-3 py-3 text-center text-[#6c7476] dark:text-[#fbf8ef]/70">
                No lexicon matches. Type a semicolon (;) or press Enter to add as a custom pill.
              </li>
            ) : (
              matches.map((term, idx) => (
                <li key={term}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={idx === highlightedIdx}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectFromDropdown(term);
                    }}
                    onMouseEnter={() => setHighlightedIdx(idx)}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors duration-100 ${
                      idx === highlightedIdx
                        ? 'bg-[#005f73] text-[#fbf8ef]'
                        : 'bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] hover:bg-[#f3eedc] dark:hover:bg-[#2f3640]'
                    }`}
                  >
                    <span>{term}</span>
                    <Plus className="w-3.5 h-3.5 shrink-0 opacity-75" />
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
};
