import React, { useRef, useState } from 'react';
import {
  Film,
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Instagram,
  Upload,
  Link as LinkIcon,
  Image as ImageIcon,
  Check,
  X,
  AlertCircle,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { useStudio } from '../../context/StudioContext.tsx';
import { uploadPortfolioAsset, uploadPortfolioFile, type UploadedStorageAsset } from '../../lib/firebase.ts';
import type {
  PortfolioAspectRatio,
  PortfolioCategory,
  PortfolioItem,
  PortfolioMediaSourceType,
} from '../../types/index.ts';
import {
  captureVideoMetadataAndThumbnail,
  compressImageFile,
  inferMediaSourceType,
  isSafeHttpUrl,
  normalizeInstagramLink,
  parseMediaSource,
  validateVideoUploadFile,
} from '../../utils/media.ts';

interface PortfolioFormState {
  title: string;
  tagline: string;
  type: PortfolioItem['type'];
  category: PortfolioCategory;
  mediaUrl: string;
  thumbnailUrl: string;
  instagramUrl: string;
  mediaSourceType: PortfolioMediaSourceType;
  aspectRatio: PortfolioAspectRatio;
  duration: string;
  isVisible: boolean;
}

const EMPTY_FORM: PortfolioFormState = {
  title: '',
  tagline: '',
  type: 'video',
  category: 'videos',
  mediaUrl: '',
  thumbnailUrl: '',
  instagramUrl: '',
  mediaSourceType: 'external',
  aspectRatio: '16:9',
  duration: '',
  isVisible: true,
};

export const AdminPortfolio: React.FC = () => {
  const {
    portfolio,
    addPortfolioItem,
    updatePortfolioItem,
    deletePortfolioItem,
    movePortfolioItem,
  } = useStudio();

  const sortedItems = [...portfolio].sort((a, b) => a.order - b.order);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PortfolioFormState>(EMPTY_FORM);
  const [sourceMode, setSourceMode] = useState<'link' | 'upload'>('link');
  const [videoUploadProgress, setVideoUploadProgress] = useState<number | null>(null);
  const [uploadedAsset, setUploadedAsset] = useState<UploadedStorageAsset | null>(null);
  const [isProcessingThumb, setIsProcessingThumb] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const videoInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);

  const openCreateForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setSourceMode('link');
    setVideoUploadProgress(null);
    setUploadedAsset(null);
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditForm = (item: PortfolioItem) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      tagline: item.tagline || '',
      type: item.type,
      category: item.category,
      mediaUrl: item.mediaUrl,
      thumbnailUrl: item.thumbnailUrl || '',
      instagramUrl: item.instagramUrl || '',
      mediaSourceType: item.mediaSourceType || inferMediaSourceType(item.mediaUrl),
      aspectRatio: item.aspectRatio || '16:9',
      duration: item.duration || '',
      isVisible: item.isVisible,
    });
    setSourceMode(item.mediaSourceType === 'upload' ? 'upload' : 'link');
    setVideoUploadProgress(null);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleVideoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);

    const validation = validateVideoUploadFile(file);
    if (!validation.valid) {
      setFormError(validation.error || 'Invalid video file.');
      if (videoInputRef.current) videoInputRef.current.value = '';
      return;
    }

    setVideoUploadProgress(5);
    try {
      // 1. Auto-capture thumbnail frame, duration, and aspect ratio locally
      const meta = await captureVideoMetadataAndThumbnail(file);
      if (meta) {
        setForm((prev) => ({
          ...prev,
          thumbnailUrl: prev.thumbnailUrl || meta.thumbnailDataUrl,
          duration: prev.duration || meta.duration,
          aspectRatio: meta.aspectRatio,
          mediaSourceType: 'upload',
        }));
      }

      // 2. Upload MP4 to Firebase Storage
      const asset = await uploadPortfolioAsset(file, 'videos', (pct) => {
        setVideoUploadProgress(Math.max(5, pct));
      });

      setUploadedAsset(asset);
      setForm((prev) => ({
        ...prev,
        mediaUrl: asset.downloadUrl,
        mediaSourceType: 'upload',
      }));
      setVideoUploadProgress(100);
    } catch (err) {
      console.error('Video upload error:', err);
      setVideoUploadProgress(null);
      setFormError(
        'Could not upload to Firebase Storage (check Firebase Storage rules/billing). You can paste a direct MP4, YouTube, Vimeo, or Instagram link instead.'
      );
    }
  };

  const handleThumbnailFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    if (!file.type.startsWith('image/')) {
      setFormError('Thumbnail must be a JPG, PNG, or WebP image.');
      return;
    }
    setIsProcessingThumb(true);
    try {
      const compressedDataUrl = await compressImageFile(file, 960);
      if (compressedDataUrl.length > 240000) {
        // Fallback to Firebase Storage upload if still large
        const url = await uploadPortfolioFile(file, 'thumbnails');
        setForm((prev) => ({ ...prev, thumbnailUrl: url }));
      } else {
        setForm((prev) => ({ ...prev, thumbnailUrl: compressedDataUrl }));
      }
    } catch (err) {
      console.error('Thumbnail processing error:', err);
      setFormError('Failed to process thumbnail image.');
    } finally {
      setIsProcessingThumb(false);
    }
  };

  const handleMediaUrlBlur = () => {
    const trimmed = form.mediaUrl.trim();
    if (!trimmed) return;
    const parsed = parseMediaSource(trimmed);
    const inferredType = inferMediaSourceType(trimmed);
    setForm((prev) => ({
      ...prev,
      mediaSourceType: inferredType,
      thumbnailUrl: prev.thumbnailUrl || parsed.autoThumbnailUrl || '',
      aspectRatio: parsed.isVertical ? '9:16' : prev.aspectRatio,
      instagramUrl:
        prev.instagramUrl || (parsed.kind === 'instagram' && parsed.canonicalUrl ? parsed.canonicalUrl : ''),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanTitle = form.title.trim();
    const cleanMedia = form.mediaUrl.trim();
    const cleanThumb = form.thumbnailUrl.trim();
    const rawIg = form.instagramUrl.trim();

    if (!cleanTitle) {
      setFormError('Project title is required.');
      return;
    }
    if (!cleanMedia || !isSafeHttpUrl(cleanMedia)) {
      setFormError('Provide a valid video file upload or a valid HTTPS video/Reel link.');
      return;
    }
    if (cleanThumb && !isSafeHttpUrl(cleanThumb)) {
      setFormError('Thumbnail URL must be a valid HTTP/HTTPS link or uploaded image.');
      return;
    }

    let normalizedIg = '';
    if (rawIg) {
      const checked = normalizeInstagramLink(rawIg);
      if (!checked) {
        setFormError('Instagram link must be a valid https://www.instagram.com/... post or Reel URL.');
        return;
      }
      normalizedIg = checked;
    }

    setIsSaving(true);
    try {
      const inferredSource =
        sourceMode === 'upload' ? 'upload' : inferMediaSourceType(cleanMedia);

      if (editingId) {
        await updatePortfolioItem(editingId, {
          title: cleanTitle,
          tagline: form.tagline.trim(),
          type: form.type,
          category: form.category,
          mediaUrl: cleanMedia,
          thumbnailUrl: cleanThumb,
          instagramUrl: normalizedIg,
          mediaSourceType: inferredSource,
          aspectRatio: form.aspectRatio,
          duration: form.duration.trim(),
          isVisible: form.isVisible,
        });
      } else {
        await addPortfolioItem(
          {
            title: cleanTitle,
            tagline: form.tagline.trim(),
            type: form.type,
            category: form.category,
            mediaUrl: cleanMedia,
            thumbnailUrl: cleanThumb,
            instagramUrl: normalizedIg,
            mediaSourceType: inferredSource,
            aspectRatio: form.aspectRatio,
            duration: form.duration.trim(),
            order: sortedItems.length,
            isVisible: form.isVisible,
          },
          uploadedAsset
            ? {
                kind: 'video',
                storagePath: uploadedAsset.storagePath,
                downloadUrl: uploadedAsset.downloadUrl,
                mimeType: uploadedAsset.mimeType,
                sizeBytes: uploadedAsset.sizeBytes,
              }
            : undefined
        );
      }

      setIsFormOpen(false);
      setEditingId(null);
      setUploadedAsset(null);
      setForm(EMPTY_FORM);
    } catch (err) {
      console.error('Save portfolio item error:', err);
      setFormError(
        err instanceof Error ? err.message : 'Could not save portfolio project. Verify owner sign-in.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const publishedCount = sortedItems.filter((i) => i.isVisible).length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold text-white flex items-center gap-2.5">
            <Film className="w-6 h-6 text-[#D6B27C]" />
            Video Portfolio Manager
          </h2>
          <p className="text-xs text-[#9AA0B8] mt-1">
            Add real MP4 edits or external links, link Instagram Reels, customize thumbnails, reorder, and control public visibility.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-1.5 rounded-xl border border-white/10 bg-[#0F0F1A] text-xs font-mono tabular-nums text-white">
            <span className="text-[#D6B27C] font-bold">{publishedCount}</span> / {sortedItems.length} Published
          </div>

          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D6B27C] text-[#07070D] text-xs font-bold hover:bg-[#E2C290] transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Project</span>
          </button>
        </div>
      </div>

      {/* Add / Edit Form Drawer */}
      {isFormOpen && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-[#D6B27C]/30 bg-[#0F0F1A] p-6 space-y-6 shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <h3 className="text-base font-display font-bold text-white">
              {editingId ? 'Edit Portfolio Project' : 'Add New Portfolio Project'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setIsFormOpen(false);
                setEditingId(null);
              }}
              aria-label="Cancel editing"
              className="p-1.5 rounded-lg text-[#9AA0B8] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="p-3.5 rounded-xl border border-red-500/30 bg-red-500/10 text-xs text-red-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {/* Source Switcher: Link vs MP4 Upload */}
          <div className="space-y-3">
            <label className="block text-xs font-medium text-[#F2F4FF]">Video / Media Source *</label>
            <div className="inline-flex p-1 rounded-xl border border-white/10 bg-[#07070D] text-xs">
              <button
                type="button"
                onClick={() => setSourceMode('link')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-medium transition-colors ${
                  sourceMode === 'link' ? 'bg-[#D6B27C] text-[#07070D] font-bold' : 'text-[#9AA0B8] hover:text-white'
                }`}
              >
                <LinkIcon className="w-3.5 h-3.5" />
                <span>External Video / Reel Link</span>
              </button>
              <button
                type="button"
                onClick={() => setSourceMode('upload')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-medium transition-colors ${
                  sourceMode === 'upload' ? 'bg-[#D6B27C] text-[#07070D] font-bold' : 'text-[#9AA0B8] hover:text-white'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload MP4 Video</span>
              </button>
            </div>

            {sourceMode === 'upload' && (
              <div className="space-y-2">
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                  onChange={handleVideoFileSelect}
                  className="hidden"
                  id="portfolio-video-upload"
                />
                <label
                  htmlFor="portfolio-video-upload"
                  className="flex items-center justify-center gap-2 px-4 py-4 rounded-xl border border-dashed border-white/20 bg-[#07070D] hover:border-[#D6B27C]/50 text-xs text-[#9AA0B8] hover:text-white cursor-pointer transition-colors"
                >
                  <Upload className="w-4 h-4 text-[#D6B27C]" />
                  <span>Select MP4 / WebM / MOV file (max 100 MB)</span>
                </label>

                {videoUploadProgress !== null && (
                  <div className="p-3 rounded-xl border border-white/10 bg-[#07070D] space-y-1.5">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white">
                        {videoUploadProgress < 100 ? 'Uploading video...' : 'Video uploaded'}
                      </span>
                      <span className="text-[#D6B27C] font-mono tabular-nums">{videoUploadProgress}%</span>
                    </div>
                    <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-[#D6B27C] h-1.5 rounded-full transition-all duration-200"
                        style={{ width: `${videoUploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            <input
              type="url"
              value={form.mediaUrl}
              onChange={(e) => setForm({ ...form, mediaUrl: e.target.value })}
              onBlur={handleMediaUrlBlur}
              placeholder={
                sourceMode === 'upload'
                  ? 'Uploaded video URL appears automatically after upload...'
                  : 'Paste YouTube, Vimeo, Instagram Reel, or direct .mp4 URL'
              }
              required
              className="w-full rounded-xl border border-white/10 bg-[#07070D] px-4 py-2.5 text-xs text-white placeholder-white/25 focus:border-[#D6B27C] focus:outline-none font-mono"
            />
          </div>

          {/* Core Metadata */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="portfolio-title" className="block text-xs font-medium text-[#F2F4FF] mb-1.5">
                Project Title *
              </label>
              <input
                id="portfolio-title"
                type="text"
                maxLength={140}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Brand Launch Reel"
                required
                className="w-full rounded-xl border border-white/10 bg-[#07070D] px-4 py-2.5 text-xs text-white placeholder-white/25 focus:border-[#D6B27C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="portfolio-ig" className="block text-xs font-medium text-[#F2F4FF] mb-1.5">
                Instagram Post / Reel Link (Optional)
              </label>
              <input
                id="portfolio-ig"
                type="url"
                maxLength={500}
                value={form.instagramUrl}
                onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
                placeholder="https://www.instagram.com/reel/..."
                className="w-full rounded-xl border border-white/10 bg-[#07070D] px-4 py-2.5 text-xs text-white placeholder-white/25 focus:border-[#D6B27C] focus:outline-none font-mono"
              />
            </div>
          </div>

          <div>
            <label htmlFor="portfolio-desc" className="block text-xs font-medium text-[#F2F4FF] mb-1.5">
              Short Description (Optional)
            </label>
            <textarea
              id="portfolio-desc"
              rows={2}
              maxLength={600}
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              placeholder="Brief summary of the edit, pacing, sound design, or color grade..."
              className="w-full rounded-xl border border-white/10 bg-[#07070D] px-4 py-2.5 text-xs text-white placeholder-white/25 focus:border-[#D6B27C] focus:outline-none resize-none"
            />
          </div>

          {/* Thumbnail */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="md:col-span-2">
              <label htmlFor="portfolio-thumb" className="block text-xs font-medium text-[#F2F4FF] mb-1.5">
                Thumbnail URL or Auto-Captured Image
              </label>
              <input
                id="portfolio-thumb"
                type="text"
                value={form.thumbnailUrl}
                onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
                placeholder="Paste image URL or upload custom thumbnail ->"
                className="w-full rounded-xl border border-white/10 bg-[#07070D] px-4 py-2.5 text-xs text-white placeholder-white/25 focus:border-[#D6B27C] focus:outline-none font-mono"
              />
            </div>

            <div>
              <input
                ref={thumbInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleThumbnailFileSelect}
                className="hidden"
                id="portfolio-thumb-upload"
              />
              <label
                htmlFor="portfolio-thumb-upload"
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 bg-[#07070D] hover:border-[#D6B27C]/50 text-xs font-medium text-white cursor-pointer transition-colors"
              >
                {isProcessingThumb ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D6B27C]" />
                ) : (
                  <ImageIcon className="w-3.5 h-3.5 text-[#D6B27C]" />
                )}
                <span>Upload Thumbnail</span>
              </label>
            </div>
          </div>

          {form.thumbnailUrl && isSafeHttpUrl(form.thumbnailUrl) && (
            <div className="flex items-center gap-4 p-3 rounded-xl border border-white/10 bg-[#07070D]">
              <img
                src={form.thumbnailUrl}
                alt="Thumbnail preview"
                className="w-28 h-16 object-cover rounded-lg border border-white/10"
              />
              <div className="text-xs text-[#9AA0B8] flex-1">
                <p className="text-white font-medium">Thumbnail Ready</p>
                <p className="text-[11px]">Optimized for fast lazy loading on desktop & mobile.</p>
              </div>
              <button
                type="button"
                onClick={() => setForm({ ...form, thumbnailUrl: '' })}
                className="text-xs text-[#9AA0B8] hover:text-red-400"
              >
                Clear
              </button>
            </div>
          )}

          {/* Classification & Publish */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label htmlFor="portfolio-type" className="block text-xs font-medium text-[#F2F4FF] mb-1.5">
                Format
              </label>
              <select
                id="portfolio-type"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as PortfolioItem['type'] })}
                className="w-full rounded-xl border border-white/10 bg-[#07070D] px-3 py-2.5 text-xs text-white focus:border-[#D6B27C] focus:outline-none"
              >
                <option value="video">Video</option>
                <option value="poster">Poster</option>
              </select>
            </div>

            <div>
              <label htmlFor="portfolio-category" className="block text-xs font-medium text-[#F2F4FF] mb-1.5">
                Category
              </label>
              <select
                id="portfolio-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as PortfolioCategory })}
                className="w-full rounded-xl border border-white/10 bg-[#07070D] px-3 py-2.5 text-xs text-white focus:border-[#D6B27C] focus:outline-none"
              >
                <option value="videos">Video Edits</option>
                <option value="posters">Posters & Key Art</option>
                <option value="photo_edits">Photo & Color Grades</option>
              </select>
            </div>

            <div>
              <label htmlFor="portfolio-aspect" className="block text-xs font-medium text-[#F2F4FF] mb-1.5">
                Aspect Ratio
              </label>
              <select
                id="portfolio-aspect"
                value={form.aspectRatio}
                onChange={(e) => setForm({ ...form, aspectRatio: e.target.value as PortfolioAspectRatio })}
                className="w-full rounded-xl border border-white/10 bg-[#07070D] px-3 py-2.5 text-xs text-white focus:border-[#D6B27C] focus:outline-none"
              >
                <option value="16:9">16:9 Landscape</option>
                <option value="9:16">9:16 Reel / Short</option>
                <option value="4:5">4:5 Portrait</option>
                <option value="1:1">1:1 Square</option>
              </select>
            </div>

            <div>
              <label htmlFor="portfolio-duration" className="block text-xs font-medium text-[#F2F4FF] mb-1.5">
                Duration (Optional)
              </label>
              <input
                id="portfolio-duration"
                type="text"
                maxLength={24}
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                placeholder="e.g. 0:45"
                className="w-full rounded-xl border border-white/10 bg-[#07070D] px-3 py-2.5 text-xs text-white placeholder-white/25 focus:border-[#D6B27C] focus:outline-none font-mono"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-white/10">
            <label className="inline-flex items-center gap-2.5 text-xs text-[#F2F4FF] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.isVisible}
                onChange={(e) => setForm({ ...form, isVisible: e.target.checked })}
                className="rounded border-white/20 bg-[#07070D] text-[#D6B27C] focus:ring-[#D6B27C]"
              />
              <span>Publish immediately on public website</span>
            </label>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsFormOpen(false);
                  setEditingId(null);
                }}
                className="px-4 py-2.5 rounded-xl border border-white/10 text-xs font-semibold text-[#9AA0B8] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D6B27C] text-[#07070D] text-xs font-bold hover:bg-[#E2C290] disabled:opacity-50 transition-colors"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                <span>{editingId ? 'Save Changes' : 'Save Project'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Portfolio Projects List */}
      {sortedItems.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-[#0F0F1A] p-12 text-center max-w-xl mx-auto space-y-4">
          <div className="w-12 h-12 rounded-full bg-white/5 text-[#D6B27C] flex items-center justify-center mx-auto">
            <Film className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-white">No Portfolio Videos Added Yet</h3>
          <p className="text-xs text-[#9AA0B8] leading-relaxed">
            Public My Work displays an empty state until you publish your first real video, Reel, or visual edit.
          </p>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D6B27C] text-[#07070D] text-xs font-bold hover:bg-[#E2C290] transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add First Video</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedItems.map((item, idx) => (
            <div
              key={item.id}
              className={`rounded-2xl border p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                item.isVisible
                  ? 'border-white/15 bg-[#0F0F1A]'
                  : 'border-white/10 bg-[#0F0F1A]/60 opacity-85'
              }`}
            >
              <div className="flex items-center gap-4 min-w-0">
                {/* Reorder buttons */}
                <div className="flex flex-col gap-1 flex-shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => movePortfolioItem(item.id, 'up')}
                    aria-label={`Move ${item.title} up`}
                    className="p-1 rounded border border-white/10 bg-[#07070D] text-[#9AA0B8] hover:text-white disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sortedItems.length - 1}
                    onClick={() => movePortfolioItem(item.id, 'down')}
                    aria-label={`Move ${item.title} down`}
                    className="p-1 rounded border border-white/10 bg-[#07070D] text-[#9AA0B8] hover:text-white disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Thumbnail Preview */}
                <div className="w-28 h-16 rounded-xl bg-[#07070D] border border-white/10 overflow-hidden flex-shrink-0 flex items-center justify-center">
                  {item.thumbnailUrl && isSafeHttpUrl(item.thumbnailUrl) ? (
                    <img
                      src={item.thumbnailUrl}
                      alt={item.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Film className="w-5 h-5 text-[#9AA0B8]" />
                  )}
                </div>

                {/* Title & Metadata */}
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-display font-bold text-white truncate">
                      {item.title}
                    </h4>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        item.isVisible
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : 'bg-white/10 text-[#9AA0B8]'
                      }`}
                    >
                      {item.isVisible ? 'Published' : 'Unpublished'}
                    </span>
                    {item.duration && (
                      <span className="text-[11px] font-mono tabular-nums text-[#9AA0B8]">
                        {item.duration}
                      </span>
                    )}
                  </div>

                  {item.tagline && (
                    <p className="text-xs text-[#9AA0B8] line-clamp-1">{item.tagline}</p>
                  )}

                  <div className="flex items-center gap-3 text-[11px] text-[#9AA0B8]">
                    <span className="font-mono uppercase">{item.category.replace('_', ' ')}</span>
                    {item.instagramUrl && (
                      <a
                        href={item.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#D6B27C] hover:underline"
                      >
                        <Instagram className="w-3 h-3" />
                        <span>Instagram Reel</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 flex-wrap md:flex-nowrap flex-shrink-0">
                <button
                  type="button"
                  onClick={() => updatePortfolioItem(item.id, { isVisible: !item.isVisible })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    item.isVisible
                      ? 'border border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                      : 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                  }`}
                >
                  {item.isVisible ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Unpublish</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Publish</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => openEditForm(item)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/10 bg-[#07070D] text-xs font-medium text-white hover:border-[#D6B27C]/50 transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>

                {confirmDeleteId === item.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        await deletePortfolioItem(item.id);
                        setConfirmDeleteId(null);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-red-500 text-white text-xs font-bold hover:bg-red-400"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-1.5 rounded-xl border border-white/10 text-xs text-[#9AA0B8]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(item.id)}
                    aria-label={`Delete ${item.title}`}
                    className="p-2 rounded-xl border border-white/10 bg-[#07070D] text-[#9AA0B8] hover:text-red-400 hover:border-red-400/30 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
