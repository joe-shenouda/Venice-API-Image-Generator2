"use client";

import React, { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ZoomIn, ZoomOut, X, Download, Maximize, RefreshCw, SlidersHorizontal, FlipHorizontal } from "lucide-react";
import { DEFAULT_EDIT_STATE, buildCanvasFilter, type ImageEditState } from "@/lib/promptCraft";

interface ImageModalProps {
  src: string;
  alt: string;
  format: string;
  trigger?: React.ReactNode;
}

const LUTS: { id: ImageEditState['lut']; label: string }[] = [
  { id: 'none', label: 'Original' },
  { id: 'cinematic', label: 'Cinematic' },
  { id: 'noir', label: 'Noir B&W' },
  { id: 'warm', label: 'Warm Film' },
  { id: 'cyber', label: 'Cyber Cool' },
];

const ImageModal: React.FC<ImageModalProps> = ({ src, alt, format, trigger }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [showEditor, setShowEditor] = useState(false);
  const [edit, setEdit] = useState<ImageEditState>(DEFAULT_EDIT_STATE);
  const imageContainerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  const handleZoomIn = () => setScale(prev => Math.min(prev + 0.2, 5));
  const handleZoomOut = () => setScale(prev => Math.max(prev - 0.2, 0.2));

  const handleReset = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
    setEdit(DEFAULT_EDIT_STATE);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    e.preventDefault();
    setPosition({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setScale(prev => Math.min(Math.max(prev + delta, 0.2), 5));
  };

  const isEdited =
    edit.brightness !== 100 ||
    edit.contrast !== 100 ||
    edit.saturate !== 100 ||
    edit.lut !== 'none' ||
    edit.flipX;

  const handleDownload = (outExt?: 'png' | 'webp') => {
    const imgEl = imgRef.current;
    if ((isEdited || outExt) && imgEl && imgEl.naturalWidth > 0) {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = imgEl.naturalWidth;
        canvas.height = imgEl.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.filter = buildCanvasFilter(edit);
          if (edit.flipX) {
            ctx.translate(canvas.width, 0);
            ctx.scale(-1, 1);
          }
          ctx.drawImage(imgEl, 0, 0, canvas.width, canvas.height);
          const targetExt = outExt || (format === 'svg' ? 'png' : format);
          const mime = targetExt === 'webp' ? 'image/webp' : targetExt === 'jpeg' ? 'image/jpeg' : 'image/png';
          const link = document.createElement('a');
          link.href = canvas.toDataURL(mime, 0.94);
          link.download = "venice-studio-image." + targetExt;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          return;
        }
      } catch {
        // Fallback to original src download if canvas tainted
      }
    }
    const link = document.createElement('a');
    link.href = src;
    link.download = "venice-generated-image." + format;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFullscreen = () => {
    if (imageContainerRef.current) {
      if (document.fullscreenElement) document.exitFullscreen();
      else imageContainerRef.current.requestFullscreen();
    }
  };

  const onOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) setTimeout(handleReset, 300);
  };

  const cssFilter = buildCanvasFilter(edit);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button
            variant="ghost"
            size="icon"
            aria-label={"Open larger preview: " + alt}
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity bg-black/50 hover:bg-black/70 text-white"
          >
            <ZoomIn className="h-5 w-5" />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent
        className="max-w-none w-screen h-screen sm:max-w-5xl sm:h-[90vh] p-0 overflow-hidden bg-transparent border-none"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <div ref={imageContainerRef} className="relative w-full h-full bg-black/85 flex items-center justify-center">
          <div className="absolute inset-0 overflow-hidden" onWheel={handleWheel}>
            <img
              ref={imgRef}
              src={src}
              alt={alt}
              className="absolute top-0 left-0 block"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                filter: cssFilter,
                transform:
                  "scale(" + scale + ") scaleX(" + (edit.flipX ? -1 : 1) + ") translate(" + position.x + "px, " + position.y + "px)",
                transition: isDragging ? 'none' : 'transform 0.1s ease-out',
                cursor: isDragging ? 'grabbing' : 'grab',
              }}
            />
          </div>

          <div className="absolute top-4 right-4 flex flex-col sm:flex-row gap-2 z-10">
            <Button
              variant="secondary"
              size="icon"
              onClick={() => setShowEditor((v) => !v)}
              className={(showEditor ? 'bg-blue-600 text-white' : 'bg-black/60 hover:bg-black/80 text-white')}
              title="Toggle Post-Processing Studio"
              aria-label="Toggle post-processing editor"
            >
              <SlidersHorizontal className="h-5 w-5" />
            </Button>
            <Button variant="secondary" size="icon" onClick={handleZoomIn} className="bg-black/60 hover:bg-black/80 text-white" title="Zoom In" aria-label="Zoom in">
              <ZoomIn className="h-5 w-5" />
            </Button>
            <Button variant="secondary" size="icon" onClick={handleZoomOut} className="bg-black/60 hover:bg-black/80 text-white" title="Zoom Out" aria-label="Zoom out">
              <ZoomOut className="h-5 w-5" />
            </Button>
            <Button variant="secondary" size="icon" onClick={handleReset} className="bg-black/60 hover:bg-black/80 text-white" title="Reset View & Filters" aria-label="Reset view">
              <RefreshCw className="h-5 w-5" />
            </Button>
            <Button variant="secondary" size="icon" onClick={() => handleDownload()} className="bg-black/60 hover:bg-black/80 text-white" title="Download Image" aria-label="Download image">
              <Download className="h-5 w-5" />
            </Button>
            <Button variant="secondary" size="icon" onClick={handleFullscreen} className="bg-black/60 hover:bg-black/80 text-white hidden sm:inline-flex" title="Toggle Fullscreen" aria-label="Toggle fullscreen">
              <Maximize className="h-5 w-5" />
            </Button>
            <Button variant="secondary" size="icon" onClick={() => onOpenChange(false)} className="bg-black/60 hover:bg-black/80 text-white" title="Close" aria-label="Close preview">
              <X className="h-5 w-5" />
            </Button>
          </div>

          {showEditor && (
            <div className="absolute bottom-4 left-4 right-4 sm:left-auto sm:w-96 z-20 rounded-xl bg-slate-950/92 p-4 text-xs text-slate-100 ring-1 ring-white/15 backdrop-blur-md space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">Canvas Post-Editor</span>
                <button
                  type="button"
                  onClick={() => setEdit((prev) => ({ ...prev, flipX: !prev.flipX }))}
                  className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-1 hover:bg-white/20"
                >
                  <FlipHorizontal className="h-3.5 w-3.5" /> Flip X
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {LUTS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setEdit((prev) => ({ ...prev, lut: l.id }))}
                    className={'rounded px-2 py-1 text-[11px] font-medium ' + (edit.lut === l.id ? 'bg-blue-600 text-white' : 'bg-white/10 text-slate-200 hover:bg-white/20')}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
              <label className="block">
                Brightness: {edit.brightness}%
                <input type="range" min={50} max={150} value={edit.brightness} onChange={(e) => setEdit((p) => ({ ...p, brightness: Number(e.target.value) }))} className="w-full" />
              </label>
              <label className="block">
                Contrast: {edit.contrast}%
                <input type="range" min={50} max={150} value={edit.contrast} onChange={(e) => setEdit((p) => ({ ...p, contrast: Number(e.target.value) }))} className="w-full" />
              </label>
              <label className="block">
                Saturation: {edit.saturate}%
                <input type="range" min={0} max={200} value={edit.saturate} onChange={(e) => setEdit((p) => ({ ...p, saturate: Number(e.target.value) }))} className="w-full" />
              </label>
              <div className="flex gap-2 pt-1">
                <Button type="button" size="sm" className="flex-1" onClick={() => handleDownload('png')}>Export PNG</Button>
                <Button type="button" size="sm" variant="secondary" className="flex-1" onClick={() => handleDownload('webp')}>Export WebP</Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ImageModal;
