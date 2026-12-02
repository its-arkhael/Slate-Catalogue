import React, { useEffect, useRef, useState } from 'react';
import {
  ImagePlus,
  Maximize2,
  Minimize2,
  Pin,
  PinOff,
  RotateCcw,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

interface PlanReferenceWindowProps {
  open: boolean;
  onClose: () => void;
}

export const PlanReferenceWindow: React.FC<PlanReferenceWindowProps> = ({ open, onClose }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [isFrozen, setIsFrozen] = useState<boolean>(true);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [isMinimized, setIsMinimized] = useState<boolean>(false);
  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragOriginRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  );

  useEffect(() => {
    return () => {
      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [imageUrl]);

  if (!open) return null;

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg(
        `Unsupported file "${file.name}". Plan Reference is strictly limited to image files (PNG, JPG, WEBP, GIF) at this time — PDF/DWG/CAD support is planned for a future update.`
      );
      return;
    }
    setErrorMsg(null);
    if (imageUrl) {
      URL.revokeObjectURL(imageUrl);
    }
    const nextUrl = URL.createObjectURL(file);
    setImageUrl(nextUrl);
    setFileName(file.name);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setIsMinimized(false);
  };

  const handleClearImage = () => {
    if (imageUrl) {
      URL.revokeObjectURL(imageUrl);
    }
    setImageUrl(null);
    setFileName('');
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setErrorMsg(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    handleFile(file);
  };

  const onDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDraggingOver) setIsDraggingOver(true);
  };

  const onDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
  };

  const containerClass = isFrozen
    ? `fixed bottom-4 right-4 z-40 border-2 border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20] shadow-none ${
        isMinimized
          ? 'w-[340px] max-w-[calc(100vw-2rem)]'
          : isExpanded
          ? 'w-[640px] max-w-[calc(100vw-2rem)]'
          : 'w-[420px] max-w-[calc(100vw-2rem)]'
      }`
    : 'w-full border-2 border-[#1b1e20] dark:border-[#6c7476] bg-[#fbf8ef] dark:bg-[#1b1e20]';

  return (
    <aside
      aria-label="Freezing Plan Reference Picture Window"
      className={containerClass}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {/* Window Title Bar */}
      <div className="bg-[#1b1e20] dark:bg-[#2f3640] text-[#fbf8ef] px-3.5 py-2.5 border-b-2 border-[#ffb606] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Pin className={`w-3.5 h-3.5 shrink-0 ${isFrozen ? 'text-[#ffb606]' : 'text-[#6c7476] dark:text-[#fbf8ef]/70'}`} />
          <div className="min-w-0">
            <div className="font-display text-xs font-bold uppercase tracking-wider truncate">
              Plan Reference Window {isFrozen ? '(Frozen)' : '(Docked)'}
            </div>
            {fileName && (
              <div className="font-mono-tabular text-[10px] text-[#fbf8ef]/70 truncate">
                {fileName}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setIsFrozen((f) => !f)}
            title={isFrozen ? 'Unfreeze & Dock Inline' : 'Freeze Window on Screen'}
            className={`px-2 py-1 text-[10px] font-mono-tabular uppercase tracking-wider border cursor-pointer inline-flex items-center gap-1 ${
              isFrozen
                ? 'bg-[#005f73] text-[#fbf8ef] border-[#0081a7]'
                : 'bg-[#2f3640] dark:bg-[#1b1e20] text-[#fbf8ef] border-[#6c7476]'
            }`}
          >
            {isFrozen ? <Pin className="w-3 h-3" /> : <PinOff className="w-3 h-3" />}
            <span>{isFrozen ? 'Frozen' : 'Freeze'}</span>
          </button>

          {isFrozen && !isMinimized && (
            <button
              type="button"
              onClick={() => setIsExpanded((v) => !v)}
              title={isExpanded ? 'Compact Window' : 'Expand Window'}
              className="p-1 text-[#fbf8ef]/80 hover:text-[#ffb606] cursor-pointer"
            >
              {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          )}

          {isFrozen && (
            <button
              type="button"
              onClick={() => setIsMinimized((m) => !m)}
              title={isMinimized ? 'Restore Preview' : 'Minimize Bar'}
              className="px-1.5 py-0.5 text-[10px] font-mono-tabular uppercase border border-[#6c7476] text-[#fbf8ef] hover:border-[#ffb606] cursor-pointer"
            >
              {isMinimized ? 'Show' : 'Min'}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Plan Reference Window"
            className="p-1 text-[#fbf8ef]/80 hover:text-[#f26419] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <div className="p-3 space-y-2.5">
          {/* Strict Image-Only Limitation Notice */}
          <div className="px-2.5 py-1.5 bg-[#ffb606]/20 border border-[#1b1e20] dark:border-[#ffb606] text-[11px] text-[#1b1e20] dark:text-[#fbf8ef] leading-snug">
            <strong>Image Files Only:</strong> Setup is strictly limited to image uploads (PNG, JPG,
            WEBP, GIF) at this time. Support for PDF, DWG, and multi-sheet CAD files will be added
            in a future update.
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="px-2.5 py-2 bg-[#f26419]/15 border border-[#f26419] text-[11px] font-semibold text-[#1b1e20] dark:text-[#fbf8ef]"
            >
              {errorMsg}
            </div>
          )}

          {!imageUrl ? (
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDrop={onDrop}
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              className={`border-2 border-dashed p-6 text-center cursor-pointer transition-colors duration-150 ${
                isDraggingOver
                  ? 'border-[#005f73] dark:border-[#ffb606] bg-[#005f73]/10 dark:bg-[#0081a7]/20'
                  : 'border-[#1b1e20] dark:border-[#6c7476] bg-[#f3eedc] dark:bg-[#2f3640] hover:bg-[#e8e4d8] dark:hover:bg-[#1b1e20]'
              }`}
            >
              <ImagePlus className="w-8 h-8 mx-auto mb-2 text-[#005f73] dark:text-[#ffb606]" />
              <div className="font-display text-sm font-bold uppercase text-[#1b1e20] dark:text-[#fbf8ef]">
                Drag &amp; Drop Plan Image Here
              </div>
              <p className="text-xs text-[#6c7476] dark:text-[#fbf8ef]/70 mt-1">
                or click to open your file explorer (PNG, JPG, WEBP)
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {/* Viewport Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#f3eedc] dark:bg-[#2f3640] border border-[#1b1e20] dark:border-[#6c7476] px-2.5 py-1.5">
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                    aria-label="Zoom out plan"
                    className="p-1 bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#1b1e20] hover:text-[#fbf8ef] dark:hover:bg-[#ffb606] dark:hover:text-[#1b1e20] cursor-pointer"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono-tabular text-[11px] font-bold px-2 text-[#1b1e20] dark:text-[#fbf8ef]">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                    aria-label="Zoom in plan"
                    className="p-1 bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#1b1e20] hover:text-[#fbf8ef] dark:hover:bg-[#ffb606] dark:hover:text-[#1b1e20] cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setZoom(1);
                      setPan({ x: 0, y: 0 });
                    }}
                    title="Reset Zoom & Pan"
                    className="p-1 bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#1b1e20] hover:text-[#fbf8ef] dark:hover:bg-[#ffb606] dark:hover:text-[#1b1e20] cursor-pointer ml-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider bg-[#fbf8ef] dark:bg-[#1b1e20] text-[#1b1e20] dark:text-[#fbf8ef] border border-[#1b1e20] dark:border-[#6c7476] hover:bg-[#005f73] hover:text-[#fbf8ef] cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    <span>Swap Image</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClearImage}
                    aria-label="Clear reference image"
                    className="p-1 bg-[#fbf8ef] dark:bg-[#1b1e20] border border-[#1b1e20] dark:border-[#6c7476] text-[#4e3629] dark:text-[#ffb606] hover:bg-[#f26419] hover:text-[#1b1e20] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Zoomable / Pannable Image Surface (also accepts drag-drop swap) */}
              <div
                onDrop={onDrop}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onMouseDown={(e) => {
                  dragOriginRef.current = {
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: pan.x,
                    origY: pan.y,
                  };
                }}
                onMouseMove={(e) => {
                  if (!dragOriginRef.current) return;
                  const dx = e.clientX - dragOriginRef.current.startX;
                  const dy = e.clientY - dragOriginRef.current.startY;
                  setPan({
                    x: dragOriginRef.current.origX + dx,
                    y: dragOriginRef.current.origY + dy,
                  });
                }}
                onMouseUp={() => {
                  dragOriginRef.current = null;
                }}
                onMouseLeave={() => {
                  dragOriginRef.current = null;
                }}
                className={`relative overflow-hidden border border-[#1b1e20] dark:border-[#6c7476] bg-[#2f3640] select-none ${
                  isFrozen ? (isExpanded ? 'h-[360px]' : 'h-[240px]') : 'h-[340px]'
                } ${isDraggingOver ? 'ring-2 ring-[#ffb606]' : ''} cursor-grab active:cursor-grabbing`}
              >
                <img
                  src={imageUrl}
                  alt={fileName || 'Uploaded construction reference plan'}
                  draggable={false}
                  style={{
                    transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                    transformOrigin: 'center center',
                  }}
                  className="w-full h-full object-contain pointer-events-none"
                />
                <div className="absolute bottom-1.5 left-1.5 px-2 py-0.5 bg-[#1b1e20]/85 text-[#fbf8ef] font-mono-tabular text-[10px]">
                  Drag image to pan · Drop new image to replace
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
