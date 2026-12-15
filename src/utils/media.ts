import type { PortfolioAspectRatio, PortfolioMediaSourceType } from '../types/index.ts';

export const DRISHYA_INSTAGRAM_PROFILE_URL = 'https://www.instagram.com/ur_harsha0/';

export interface ParsedMediaSource {
  kind: 'video' | 'youtube' | 'vimeo' | 'instagram' | 'iframe' | 'external';
  src: string;
  embedUrl?: string;
  canonicalUrl?: string;
  autoThumbnailUrl?: string;
  isVertical?: boolean;
}

export function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:image/')) return true;
  if (trimmed.startsWith('blob:')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function extractYouTubeId(url: string): { id: string; isShort: boolean } | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id ? { id, isShort: false } : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const v = parsed.searchParams.get('v');
      if (v) return { id: v, isShort: false };

      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts[0] === 'shorts' && parts[1]) {
        return { id: parts[1], isShort: true };
      }
      if ((parts[0] === 'embed' || parts[0] === 'live') && parts[1]) {
        return { id: parts[1], isShort: false };
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function extractVimeoId(url: string): string | null {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'vimeo.com') {
      const match = parsed.pathname.match(/\/(\d+)/);
      return match ? match[1] : null;
    }
    if (host === 'player.vimeo.com') {
      const match = parsed.pathname.match(/\/video\/(\d+)/);
      return match ? match[1] : null;
    }
  } catch {
    return null;
  }
  return null;
}

export function parseInstagramUrl(url: string): {
  postType: 'reel' | 'p' | 'tv';
  code: string;
  canonicalUrl: string;
  embedUrl: string;
} | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host !== 'instagram.com' && host !== 'instagr.am') return null;

    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length >= 2) {
      const rawType = parts[0].toLowerCase();
      const code = parts[1];
      if (!/^[a-zA-Z0-9_-]+$/.test(code)) return null;

      if (rawType === 'reel' || rawType === 'reels') {
        return {
          postType: 'reel',
          code,
          canonicalUrl: `https://www.instagram.com/reel/${code}/`,
          embedUrl: `https://www.instagram.com/reel/${code}/embed/`,
        };
      }
      if (rawType === 'p' || rawType === 'tv') {
        return {
          postType: rawType,
          code,
          canonicalUrl: `https://www.instagram.com/${rawType}/${code}/`,
          embedUrl: `https://www.instagram.com/${rawType}/${code}/embed/`,
        };
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function normalizeInstagramLink(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  const parsedPost = parseInstagramUrl(trimmed);
  if (parsedPost) return parsedPost.canonicalUrl;

  if (!isSafeHttpUrl(trimmed)) return null;
  try {
    const u = new URL(trimmed);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'instagram.com' || host === 'instagr.am') {
      return u.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function extractGoogleDriveFileId(url: string): string | null {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.toLowerCase();
    if (host !== 'drive.google.com') return null;
    const match = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (match) return match[1];
    return parsed.searchParams.get('id');
  } catch {
    return null;
  }
}

export function isDirectVideoUrl(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  if (!trimmed) return false;
  if (trimmed.startsWith('blob:')) return true;
  if (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(trimmed)) return true;
  if (trimmed.includes('firebasestorage.googleapis.com') && trimmed.includes('alt=media')) {
    return true;
  }
  return false;
}

export function inferMediaSourceType(url: string, explicitlyUploaded = false): PortfolioMediaSourceType {
  if (explicitlyUploaded) return 'upload';
  if (extractYouTubeId(url)) return 'youtube';
  if (extractVimeoId(url)) return 'vimeo';
  if (parseInstagramUrl(url)) return 'instagram';
  if (isDirectVideoUrl(url)) return 'upload';
  return 'external';
}

export function parseMediaSource(url: string, mediaSourceType?: PortfolioMediaSourceType): ParsedMediaSource {
  const trimmed = url.trim();
  if (!trimmed || !isSafeHttpUrl(trimmed)) {
    return { kind: 'external', src: '' };
  }

  const yt = extractYouTubeId(trimmed);
  if (yt) {
    return {
      kind: 'youtube',
      src: trimmed,
      embedUrl: `https://www.youtube-nocookie.com/embed/${yt.id}?rel=0&modestbranding=1&playsinline=1`,
      autoThumbnailUrl: `https://i.ytimg.com/vi/${yt.id}/hqdefault.jpg`,
      isVertical: yt.isShort,
    };
  }

  const vimeoId = extractVimeoId(trimmed);
  if (vimeoId) {
    return {
      kind: 'vimeo',
      src: trimmed,
      embedUrl: `https://player.vimeo.com/video/${vimeoId}?title=0&byline=0&portrait=0`,
      isVertical: false,
    };
  }

  const ig = parseInstagramUrl(trimmed);
  if (ig) {
    return {
      kind: 'instagram',
      src: trimmed,
      canonicalUrl: ig.canonicalUrl,
      embedUrl: ig.embedUrl,
      isVertical: ig.postType === 'reel',
    };
  }

  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    return {
      kind: 'iframe',
      src: trimmed,
      embedUrl: `https://drive.google.com/file/d/${driveId}/preview`,
    };
  }

  if (mediaSourceType === 'upload' || isDirectVideoUrl(trimmed)) {
    return {
      kind: 'video',
      src: trimmed,
    };
  }

  return {
    kind: 'external',
    src: trimmed,
  };
}

export function formatVideoDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '';
  const total = Math.round(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function inferAspectRatio(width: number, height: number): PortfolioAspectRatio {
  if (!width || !height) return '16:9';
  const ratio = width / height;
  if (ratio < 0.7) return '9:16';
  if (ratio < 0.9) return '4:5';
  if (ratio <= 1.15) return '1:1';
  return '16:9';
}

export function validateVideoUploadFile(file: File): { valid: boolean; error?: string } {
  const maxBytes = 100 * 1024 * 1024; // 100MB limit for responsive web delivery
  if (file.size > maxBytes) {
    return {
      valid: false,
      error: 'Video exceeds 100 MB. Compress the MP4 or paste a YouTube, Vimeo, or cloud MP4 link.',
    };
  }

  const allowedExt = ['mp4', 'webm', 'mov', 'm4v'];
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const isVideoMime = file.type.startsWith('video/');

  if (!isVideoMime && !allowedExt.includes(ext)) {
    return {
      valid: false,
      error: 'Unsupported video format. Please upload an MP4, WebM, or MOV file.',
    };
  }

  return { valid: true };
}

export async function compressImageFile(file: File, maxWidth = 960): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetWidth = Math.max(1, Math.round(img.width * scale));
        const targetHeight = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Could not decode image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.readAsDataURL(file);
  });
}

export async function captureVideoMetadataAndThumbnail(
  file: File
): Promise<{ thumbnailDataUrl: string; duration: string; aspectRatio: PortfolioAspectRatio } | null> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      video.removeAttribute('src');
      video.load();
    };

    const timeout = window.setTimeout(() => {
      cleanup();
      resolve(null);
    }, 6000);

    video.onloadedmetadata = () => {
      const seekTarget = video.duration > 1.5 ? Math.min(1.2, video.duration * 0.2) : 0;
      video.currentTime = seekTarget;
    };

    video.onseeked = () => {
      window.clearTimeout(timeout);
      try {
        const width = video.videoWidth || 1280;
        const height = video.videoHeight || 720;
        const maxW = 840;
        const scale = width > maxW ? maxW / width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const ctx = canvas.getContext('2d');
        let thumbnailDataUrl = '';
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          thumbnailDataUrl = canvas.toDataURL('image/jpeg', 0.8);
        }
        const result = {
          thumbnailDataUrl,
          duration: formatVideoDuration(video.duration),
          aspectRatio: inferAspectRatio(width, height),
        };
        cleanup();
        resolve(result);
      } catch {
        cleanup();
        resolve(null);
      }
    };

    video.onerror = () => {
      window.clearTimeout(timeout);
      cleanup();
      resolve(null);
    };

    video.src = objectUrl;
  });
}
