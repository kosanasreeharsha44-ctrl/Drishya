import type { PortfolioCategory, ServiceType, StudioAppCategory, StudioAppId } from '../types/index.ts';

export interface StudioAppDefinition {
  id: StudioAppId;
  name: string;
  shortCode: string;
  environment: 'desktop' | 'mobile';
  category: StudioAppCategory;
  categoryLabel: string;
  accentHex: string;
  tagline: string;
  summary: string;
  deliverables: string[];
  workspaceMode: 'timeline' | 'nodes' | 'layers' | 'sliders' | 'compositor';
  demoTracks: { label: string; spec: string; activeWidth: string }[];
  portfolioCategories: PortfolioCategory[];
  bookingServiceKey: ServiceType;
  bookingServiceTitle: string;
}

export const STUDIO_APPS: StudioAppDefinition[] = [
  // Desktop — Video Editing
  {
    id: 'capcut',
    name: 'CapCut',
    shortCode: 'CC',
    environment: 'desktop',
    category: 'video_editing',
    categoryLabel: 'Video Editing',
    accentHex: '#C9CDD6',
    tagline: 'Rhythmic Reels, Shorts & kinetic caption pacing',
    summary:
      'High-retention vertical and horizontal edits built around beat-locked transitions, kinetic typography, speed curves, and crisp audio polish.',
    deliverables: [
      'Beat-synced Reels & YouTube Shorts (9:16)',
      'Custom animated captions & hook pacing',
      'Clean sound effects & loudness normalization',
    ],
    workspaceMode: 'timeline',
    demoTracks: [
      { label: 'V2 Kinetic Captions', spec: 'Animated hook & beat markers', activeWidth: '72%' },
      { label: 'V1 Primary Cut', spec: 'Speed-ramped 60fps timeline', activeWidth: '94%' },
      { label: 'A1 SFX & Risers', spec: 'Whooshes + bass drops', activeWidth: '84%' },
      { label: 'A2 Music Stem', spec: 'Beat-grid locked -14 LUFS', activeWidth: '94%' },
    ],
    portfolioCategories: ['videos'],
    bookingServiceKey: 'video_editing',
    bookingServiceTitle: 'Reels & Short-Form Video Editing (CapCut)',
  },
  {
    id: 'after_effects',
    name: 'Adobe After Effects',
    shortCode: 'Ae',
    environment: 'desktop',
    category: 'video_editing',
    categoryLabel: 'Video Editing',
    accentHex: '#B6A8D9',
    tagline: 'Motion compositing, 3D camera tracking & VFX',
    summary:
      'Precision keyframe animation, planar and 3D camera tracking, title sequences, HUD overlays, and visual effects compositing.',
    deliverables: [
      '3D tracked callouts & kinetic title sequences',
      'Rotoscoping, clean plates & light compositing',
      'Custom motion graphics & brand stings',
    ],
    workspaceMode: 'compositor',
    demoTracks: [
      { label: '3D Camera Solver', spec: 'Null anchor track (0.31px err)', activeWidth: '88%' },
      { label: 'Keyframed Title Comp', spec: 'Speed graph Bezier ease', activeWidth: '64%' },
      { label: 'Optical Glow & Grain', spec: '32-bpc linear composite', activeWidth: '92%' },
      { label: 'Matte / Rotobrush', spec: 'Edge feather 1.5px', activeWidth: '76%' },
    ],
    portfolioCategories: ['videos'],
    bookingServiceKey: 'video_editing',
    bookingServiceTitle: 'Motion Graphics & After Effects Compositing',
  },
  {
    id: 'davinci_resolve',
    name: 'DaVinci Resolve',
    shortCode: 'DR',
    environment: 'desktop',
    category: 'video_editing',
    categoryLabel: 'Video Editing',
    accentHex: '#D6B27C',
    tagline: 'Cinema color grading & Log-to-Rec.709 node trees',
    summary:
      'Node-based color science for Sony S-Log3, Canon C-Log, Apple ProRes Log, and DJI footage—delivering balanced skin tones, film halation, and shot consistency.',
    deliverables: [
      'Color space transform (Log -> Rec.709 / HDR)',
      'Scene-by-scene exposure & skin-tone matching',
      'Film print emulation, halation & calibrated LUTs',
    ],
    workspaceMode: 'nodes',
    demoTracks: [
      { label: '01 CST Input', spec: 'S-Log3 / S-Gamut3.Cine -> DWG', activeWidth: '90%' },
      { label: '02 Exposure & Balance', spec: 'Lift / Gamma / Gain calibration', activeWidth: '86%' },
      { label: '03 Skin Qualifier', spec: 'Isolated hue/sat protection', activeWidth: '68%' },
      { label: '04 Look & Halation', spec: '2383 film curve + subtle grain', activeWidth: '94%' },
    ],
    portfolioCategories: ['videos', 'photo_edits'],
    bookingServiceKey: 'video_editing',
    bookingServiceTitle: 'Cinema Color Grading & Finishing (DaVinci Resolve)',
  },
  {
    id: 'premiere_pro',
    name: 'Adobe Premiere Pro',
    shortCode: 'Pr',
    environment: 'desktop',
    category: 'video_editing',
    categoryLabel: 'Video Editing',
    accentHex: '#9FA8DA',
    tagline: 'Narrative long-form, YouTube & multi-cam storytelling',
    summary:
      'Structured storytelling edits for YouTube essays, brand documentaries, interviews, and commercial reels with multi-track dialogue and music mixing.',
    deliverables: [
      'A-roll narrative assembly & B-roll pacing',
      'Multi-camera sync & dialogue cleanup',
      '4K ProRes & platform-ready web masters',
    ],
    workspaceMode: 'timeline',
    demoTracks: [
      { label: 'V3 Graphics & Lower 3rds', spec: 'MOGRT dynamic titles', activeWidth: '58%' },
      { label: 'V2 B-Roll Cutaways', spec: 'J-cut / L-cut narrative flow', activeWidth: '80%' },
      { label: 'V1 Primary Storyline', spec: 'Multi-cam 4K sequence', activeWidth: '95%' },
      { label: 'A1–A3 Dialogue & Score', spec: 'De-reverb + ducking mix', activeWidth: '95%' },
    ],
    portfolioCategories: ['videos'],
    bookingServiceKey: 'video_editing',
    bookingServiceTitle: 'Long-Form & Narrative Video Editing (Premiere Pro)',
  },

  // Desktop — Photo Editing
  {
    id: 'photoshop',
    name: 'Adobe Photoshop',
    shortCode: 'Ps',
    environment: 'desktop',
    category: 'photo_editing',
    categoryLabel: 'Photo Editing',
    accentHex: '#8FAFD6',
    tagline: 'Theatrical posters, composites & detailed retouching',
    summary:
      'High-impact key art posters, frequency-separation portrait retouching, background replacement, lighting integration, and print-ready visual typography.',
    deliverables: [
      'Movie-grade posters & campaign key art',
      'Frequency separation & skin-texture retouching',
      'Seamless composites & background replacement',
    ],
    workspaceMode: 'layers',
    demoTracks: [
      { label: 'Title Typography & Foil', spec: 'Custom kerning & metallic bevel', activeWidth: '78%' },
      { label: 'Rim & Atmospheric Haze', spec: 'Screen blend lighting pass', activeWidth: '88%' },
      { label: 'Subject Cutout + Dodge/Burn', spec: 'Frequency separation stack', activeWidth: '92%' },
      { label: 'Environment Plate', spec: 'Depth blur & tonal match', activeWidth: '96%' },
    ],
    portfolioCategories: ['posters', 'photo_edits'],
    bookingServiceKey: 'poster_photo_editing',
    bookingServiceTitle: 'Poster Design & Photo Manipulation (Photoshop)',
  },
  {
    id: 'lightroom',
    name: 'Adobe Lightroom',
    shortCode: 'Lr',
    environment: 'desktop',
    category: 'photo_editing',
    categoryLabel: 'Photo Editing',
    accentHex: '#A7C4DA',
    tagline: 'RAW color science, tonal curves & portrait collections',
    summary:
      'Calibrated RAW photo grading with cohesive tone curves, split-toning, lens optics correction, and consistent look development across full shoots.',
    deliverables: [
      'Editorial RAW grading & highlight recovery',
      'Consistent color mood across full photo sets',
      'High-resolution export for print & web',
    ],
    workspaceMode: 'sliders',
    demoTracks: [
      { label: 'Tone Curve & Contrast', spec: 'Filmic S-curve shadow lift', activeWidth: '82%' },
      { label: 'HSL Color Calibration', spec: 'True skin luminance balance', activeWidth: '74%' },
      { label: 'Color Grading Wheels', spec: 'Warm champagne highlights', activeWidth: '68%' },
      { label: 'Masking & Subject Pop', spec: 'Radial key-light sculpt', activeWidth: '90%' },
    ],
    portfolioCategories: ['photo_edits'],
    bookingServiceKey: 'poster_photo_editing',
    bookingServiceTitle: 'RAW Photo Color Grading & Retouching (Lightroom)',
  },

  // Desktop — Creative & VFX
  {
    id: 'motion_graphics',
    name: 'Motion Graphics',
    shortCode: 'MG',
    environment: 'desktop',
    category: 'creative_vfx',
    categoryLabel: 'Creative & VFX',
    accentHex: '#D6B27C',
    tagline: 'Kinetic typography, HUD callouts & brand openers',
    summary:
      'Custom animated graphics built to clarify complex ideas, brand intros, documentary map callouts, and sleek visual transitions.',
    deliverables: [
      'Custom animated brand intros & logo reveals',
      'UI screen mockups & documentary callouts',
      'Typography systems synced to narration',
    ],
    workspaceMode: 'compositor',
    demoTracks: [
      { label: 'Typography System', spec: 'Variable weight animators', activeWidth: '84%' },
      { label: 'Shape Vector Rig', spec: 'Trim paths & overshoot ease', activeWidth: '76%' },
      { label: 'Depth Motion Blur', spec: '180° shutter phase', activeWidth: '90%' },
    ],
    portfolioCategories: ['videos'],
    bookingServiceKey: 'video_editing',
    bookingServiceTitle: 'Custom Motion Graphics Package',
  },
  {
    id: 'visual_effects',
    name: 'Visual Effects',
    shortCode: 'FX',
    environment: 'desktop',
    category: 'creative_vfx',
    categoryLabel: 'Creative & VFX',
    accentHex: '#C5B89E',
    tagline: 'Cleanups, sky replacements, tracking & atmospheric FX',
    summary:
      'Production-level visual cleanups, wire/rig removal, screen replacements, volumetric atmospheric layers, and match-moved digital elements.',
    deliverables: [
      'Screen & billboard replacements with reflections',
      'Object cleanup & background extension',
      'Atmospheric embers, lens flares & compositing',
    ],
    workspaceMode: 'compositor',
    demoTracks: [
      { label: 'Planar Corner Pin', spec: 'Mocha perspective track', activeWidth: '88%' },
      { label: 'Edge Matte & Spill', spec: 'Despill + edge blend', activeWidth: '72%' },
      { label: 'Grain Match Pass', spec: 'Sensor noise synthesis', activeWidth: '94%' },
    ],
    portfolioCategories: ['videos'],
    bookingServiceKey: 'video_editing',
    bookingServiceTitle: 'Visual Effects & Compositing',
  },
  {
    id: 'color_grading',
    name: 'Color Grading',
    shortCode: 'CG',
    environment: 'desktop',
    category: 'creative_vfx',
    categoryLabel: 'Creative & VFX',
    accentHex: '#D6B27C',
    tagline: 'Theatrical look development & shot consistency',
    summary:
      'Dedicated colorist workflow transforming flat camera logs into atmospheric, emotionally cohesive visuals across music videos, reels, and ads.',
    deliverables: [
      'Custom show LUT look development',
      'Multi-camera skin & contrast balancing',
      'Rec.709 & HDR deliverables',
    ],
    workspaceMode: 'nodes',
    demoTracks: [
      { label: 'Primary Exposure', spec: 'Waveform 0–100 IRE balanced', activeWidth: '86%' },
      { label: 'Split-Tone Look', spec: 'Cool charcoal shadows / warm skin', activeWidth: '80%' },
      { label: 'Power Windows', spec: 'Vignette & subject key shaping', activeWidth: '70%' },
    ],
    portfolioCategories: ['videos', 'photo_edits'],
    bookingServiceKey: 'video_editing',
    bookingServiceTitle: 'Dedicated Cinema Color Grading',
  },
  {
    id: 'photo_manipulation',
    name: 'Photo Manipulation',
    shortCode: 'PM',
    environment: 'desktop',
    category: 'creative_vfx',
    categoryLabel: 'Creative & VFX',
    accentHex: '#B8C0CC',
    tagline: 'Conceptual composites, surreal art & seamless lighting',
    summary:
      'Multi-plate photographic storytelling blending subjects, environments, shadows, and color atmosphere into cohesive key visuals.',
    deliverables: [
      'Multi-layer conceptual image composites',
      'Accurate shadow casting & rim-light painting',
      'High-res print & social exports',
    ],
    workspaceMode: 'layers',
    demoTracks: [
      { label: 'Rim & Specular Paint', spec: 'Directional light wrap', activeWidth: '82%' },
      { label: 'Contact & Cast Shadows', spec: 'Dual-pass ambient occlusion', activeWidth: '74%' },
      { label: 'Color Unification', spec: 'Global gradient map + grain', activeWidth: '92%' },
    ],
    portfolioCategories: ['posters', 'photo_edits'],
    bookingServiceKey: 'poster_photo_editing',
    bookingServiceTitle: 'Conceptual Photo Manipulation & Key Visuals',
  },
  {
    id: 'thumbnail_creation',
    name: 'Thumbnail Creation',
    shortCode: 'TH',
    environment: 'desktop',
    category: 'creative_vfx',
    categoryLabel: 'Creative & VFX',
    accentHex: '#D6B27C',
    tagline: 'High-CTR YouTube compositions built for clarity at small scale',
    summary:
      'Readable focal storytelling, subject separation, expression enhancement, and bold minimal typography engineered for instant feed recognition.',
    deliverables: [
      'Custom 1280×720 high-contrast YouTube key visuals',
      '2–3 composition/hook variations on request',
      'Mobile-legibility verified typography',
    ],
    workspaceMode: 'layers',
    demoTracks: [
      { label: 'Hook Typography', spec: '3-word high-contrast hierarchy', activeWidth: '66%' },
      { label: 'Subject Sculpt & Glow', spec: 'Separation rim + contrast pop', activeWidth: '90%' },
      { label: 'Depth Backdrop', spec: 'Clean Gaussian separation', activeWidth: '88%' },
    ],
    portfolioCategories: ['posters', 'photo_edits'],
    bookingServiceKey: 'poster_photo_editing',
    bookingServiceTitle: 'YouTube Thumbnail Design',
  },
  {
    id: 'social_creatives',
    name: 'Social Media Creatives',
    shortCode: 'SM',
    environment: 'desktop',
    category: 'creative_vfx',
    categoryLabel: 'Creative & VFX',
    accentHex: '#C9CDD6',
    tagline: 'Campaign posters, carousels & launch visuals',
    summary:
      'Cohesive Instagram carousels, event posters, release countdowns, and creator branding assets formatted cleanly for 4:5 and 9:16 feeds.',
    deliverables: [
      '4:5 Instagram posts & multi-slide carousels',
      '9:16 Story & Reel cover templates',
      'Event & release promotional posters',
    ],
    workspaceMode: 'layers',
    demoTracks: [
      { label: 'Editorial Grid', spec: '4:5 safe-zone margins', activeWidth: '85%' },
      { label: 'Brand Typography', spec: 'Consistent scale & contrast', activeWidth: '78%' },
      { label: 'Export Presets', spec: 'sRGB sharp web compression', activeWidth: '94%' },
    ],
    portfolioCategories: ['posters', 'photo_edits'],
    bookingServiceKey: 'poster_photo_editing',
    bookingServiceTitle: 'Social Media Creatives & Posters',
  },
  {
    id: 'trending_edits',
    name: 'Trending Visual Edits',
    shortCode: 'TR',
    environment: 'desktop',
    category: 'creative_vfx',
    categoryLabel: 'Creative & VFX',
    accentHex: '#D6B27C',
    tagline: 'Speed-ramps, match-cuts & modern viral visual pacing',
    summary:
      'Up-to-date creator edit styles featuring seamless match cuts, optical flow speed-ramps, whip-pan transitions, and punchy audio risers.',
    deliverables: [
      'Optical-flow velocity speed ramps',
      'Seamless match-cut & mask transitions',
      'Platform-tuned Reel & Shorts pacing',
    ],
    workspaceMode: 'timeline',
    demoTracks: [
      { label: 'Velocity Curves', spec: 'Time-remap optical flow', activeWidth: '86%' },
      { label: 'Match-Cut Transitions', spec: 'Mask wipe + directional blur', activeWidth: '78%' },
      { label: 'Beat Drop Audio', spec: 'Sub hit + riser stem', activeWidth: '92%' },
    ],
    portfolioCategories: ['videos'],
    bookingServiceKey: 'video_editing',
    bookingServiceTitle: 'Trending Visual Edits & Velocity Reels',
  },

  // Mobile — Smartphone Studio
  {
    id: 'snapseed',
    name: 'Snapseed',
    shortCode: 'SN',
    environment: 'mobile',
    category: 'mobile_editing',
    categoryLabel: 'Mobile Photo Studio',
    accentHex: '#93C5A3',
    tagline: 'Precision selective toning, ambiance & mobile RAW polish',
    summary:
      'Rapid mobile tonal sculpting, selective brush recovery, HDR balance, and clean portrait enhancement directly from phone captures.',
    deliverables: [
      'Selective exposure & structure tuning',
      'Clean healing & distraction removal',
      'Fast 24h mobile-shot turnaround',
    ],
    workspaceMode: 'sliders',
    demoTracks: [
      { label: 'Tune Image Ambiance', spec: '+34 local contrast balance', activeWidth: '72%' },
      { label: 'Selective Control Points', spec: 'Targeted subject brighten', activeWidth: '64%' },
      { label: 'Lens & Details Polish', spec: 'Clean structure +18', activeWidth: '80%' },
    ],
    portfolioCategories: ['photo_edits'],
    bookingServiceKey: 'poster_photo_editing',
    bookingServiceTitle: 'Mobile Photo Retouching (Snapseed)',
  },
  {
    id: 'picsart',
    name: 'PicsArt',
    shortCode: 'PA',
    environment: 'mobile',
    category: 'mobile_editing',
    categoryLabel: 'Mobile Photo Studio',
    accentHex: '#D1A6C7',
    tagline: 'Creative mobile cutouts, layered covers & social visuals',
    summary:
      'Expressive social poster remixes, subject cutouts, double-exposure stylization, and bold mobile story graphics.',
    deliverables: [
      'Fast Reel cover art & social thumbnails',
      'Layered cutout composites & stylization',
      'Ready-to-post 9:16 & 4:5 graphics',
    ],
    workspaceMode: 'layers',
    demoTracks: [
      { label: 'Subject Cutout Layer', spec: 'Clean edge feather mask', activeWidth: '84%' },
      { label: 'Backdrop Stylization', spec: 'Motion blur + texture blend', activeWidth: '76%' },
      { label: 'Social Hook Type', spec: 'Mobile-first contrast lock', activeWidth: '88%' },
    ],
    portfolioCategories: ['posters', 'photo_edits'],
    bookingServiceKey: 'poster_photo_editing',
    bookingServiceTitle: 'Mobile Creative Design & Covers (PicsArt)',
  },
  {
    id: 'lightroom_mobile',
    name: 'Lightroom Mobile',
    shortCode: 'Lm',
    environment: 'mobile',
    category: 'mobile_editing',
    categoryLabel: 'Mobile Photo Studio',
    accentHex: '#A7C4DA',
    tagline: 'Mobile DNG/RAW grading & cohesive feed aesthetics',
    summary:
      'Consistent color grading for smartphone shoots, lifestyle portraits, and creator feeds using custom calibrated tonal profiles.',
    deliverables: [
      'Phone DNG / ProRAW tonal calibration',
      'Consistent Instagram feed color style',
      'Batch photo set finishing',
    ],
    workspaceMode: 'sliders',
    demoTracks: [
      { label: 'Tone Curve Profile', spec: 'Matte shadow cinematic lift', activeWidth: '78%' },
      { label: 'Color Mix Calibration', spec: 'Warm skin + muted greens', activeWidth: '84%' },
      { label: 'Sharpen & Grain', spec: 'Organic 35mm texture', activeWidth: '66%' },
    ],
    portfolioCategories: ['photo_edits'],
    bookingServiceKey: 'poster_photo_editing',
    bookingServiceTitle: 'Lightroom Mobile Grading & Feed Consistency',
  },
  {
    id: 'capcut_mobile',
    name: 'CapCut Mobile',
    shortCode: 'Cm',
    environment: 'mobile',
    category: 'mobile_editing',
    categoryLabel: 'Mobile Photo Studio',
    accentHex: '#C9CDD6',
    tagline: 'Agile vertical Reels, auto-captions & beat-synced edits',
    summary:
      'Fast-turnaround vertical video editing tailored for smartphone clips, vlog snippets, travel reels, and social trends.',
    deliverables: [
      'Quick-turnaround 9:16 Instagram Reels',
      'Dynamic captions & beat-synced cuts',
      'Exported crisp at 1080p/4K 60fps',
    ],
    workspaceMode: 'timeline',
    demoTracks: [
      { label: 'Caption Overlay', spec: 'Highlighted active word sync', activeWidth: '75%' },
      { label: 'Vertical Clip Stack', spec: '9:16 dynamic framing', activeWidth: '92%' },
      { label: 'Beat Audio Track', spec: 'Aligned drop markers', activeWidth: '92%' },
    ],
    portfolioCategories: ['videos'],
    bookingServiceKey: 'video_editing',
    bookingServiceTitle: 'Mobile Reel Editing (CapCut Mobile)',
  },
];

export const DESKTOP_STUDIO_APPS = STUDIO_APPS.filter((app) => app.environment === 'desktop');
export const MOBILE_STUDIO_APPS = STUDIO_APPS.filter((app) => app.environment === 'mobile');
