import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractYouTubeId,
  extractVimeoId,
  parseInstagramUrl,
  normalizeInstagramLink,
  parseMediaSource,
  isSafeHttpUrl,
  formatVideoDuration,
  inferAspectRatio,
} from './media.ts';

test('extractYouTubeId parses standard, short, and Shorts URLs', () => {
  assert.deepEqual(extractYouTubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), {
    id: 'dQw4w9WgXcQ',
    isShort: false,
  });
  assert.deepEqual(extractYouTubeId('https://youtu.be/abc123XYZ'), {
    id: 'abc123XYZ',
    isShort: false,
  });
  assert.deepEqual(extractYouTubeId('https://www.youtube.com/shorts/short999'), {
    id: 'short999',
    isShort: true,
  });
});

test('extractVimeoId extracts numeric IDs', () => {
  assert.equal(extractVimeoId('https://vimeo.com/123456789'), '123456789');
  assert.equal(extractVimeoId('https://player.vimeo.com/video/987654321'), '987654321');
});

test('parseInstagramUrl parses Reels and Posts cleanly', () => {
  const reel = parseInstagramUrl('https://www.instagram.com/reel/CxYz123AbC/?igsh=foo');
  assert.ok(reel);
  assert.equal(reel.postType, 'reel');
  assert.equal(reel.code, 'CxYz123AbC');
  assert.equal(reel.canonicalUrl, 'https://www.instagram.com/reel/CxYz123AbC/');
  assert.equal(reel.embedUrl, 'https://www.instagram.com/reel/CxYz123AbC/embed/');

  const post = parseInstagramUrl('https://instagram.com/p/PostCode99/');
  assert.ok(post);
  assert.equal(post.postType, 'p');
  assert.equal(post.embedUrl, 'https://www.instagram.com/p/PostCode99/embed/');
});

test('isSafeHttpUrl blocks javascript and non-http protocols', () => {
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('https://drishya-eta.vercel.app/video.mp4'), true);
  assert.equal(isSafeHttpUrl('data:image/jpeg;base64,abc'), true);
});

test('parseMediaSource resolves MP4, YouTube, and Instagram correctly', () => {
  const mp4 = parseMediaSource('https://cdn.example.com/reel-cut.mp4');
  assert.equal(mp4.kind, 'video');

  const yt = parseMediaSource('https://youtu.be/xyz123');
  assert.equal(yt.kind, 'youtube');
  assert.equal(yt.autoThumbnailUrl, 'https://i.ytimg.com/vi/xyz123/hqdefault.jpg');

  const ig = parseMediaSource('https://www.instagram.com/reel/ReelCode1/');
  assert.equal(ig.kind, 'instagram');
  assert.equal(ig.isVertical, true);
});

test('normalizeInstagramLink rejects non-Instagram URLs', () => {
  assert.equal(normalizeInstagramLink('https://example.com/reel/123'), null);
  assert.equal(
    normalizeInstagramLink('https://www.instagram.com/reel/AbCdEf12/?utm_source=ig'),
    'https://www.instagram.com/reel/AbCdEf12/'
  );
});

test('formatVideoDuration and inferAspectRatio produce accurate metadata', () => {
  assert.equal(formatVideoDuration(75), '1:15');
  assert.equal(inferAspectRatio(1080, 1920), '9:16');
  assert.equal(inferAspectRatio(1920, 1080), '16:9');
  assert.equal(inferAspectRatio(1080, 1080), '1:1');
});
