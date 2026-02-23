const CHINESE_CHAR_RE = /[\u4e00-\u9fff]/;

function normalizePrompt(raw: string): string {
  return raw.replace(/\s+/g, ' ').replace(/[，,]\s*[，,]+/g, '，').trim();
}

function hasChinese(text: string): boolean {
  return CHINESE_CHAR_RE.test(text);
}

function inferImageStyle(core: string, zh: boolean): string {
  const lower = core.toLowerCase();
  if (/(anime|cartoon|illustration|插画|二次元|动漫)/.test(lower)) {
    return zh
      ? '高质量插画风，线条干净，色彩统一'
      : 'high-quality illustration style, clean line art, cohesive color palette';
  }
  if (/(photo|photograph|realistic|写实|摄影|写真)/.test(lower)) {
    return zh
      ? '写实摄影风格，真实材质与肤色还原'
      : 'photorealistic style with natural textures and accurate skin tones';
  }
  return zh
    ? '电影感概念艺术风格，层次清晰，氛围统一'
    : 'cinematic concept-art style with strong depth and unified atmosphere';
}

function inferComposition(core: string, zh: boolean): string {
  const lower = core.toLowerCase();
  if (/(portrait|person|woman|man|girl|boy|人物|女生|男生|人像|学生)/.test(lower)) {
    return zh
      ? '中近景人像构图，主体位于画面三分位，50mm 镜头，浅景深'
      : 'medium-close portrait composition, subject on rule-of-thirds, 50mm lens, shallow depth of field';
  }
  if (/(city|street|landscape|mountain|ocean|城市|街道|风景|山|海)/.test(lower)) {
    return zh
      ? '广角构图，前中后景分层，保留环境细节与空间感'
      : 'wide-angle composition with foreground/midground/background layering and strong environmental depth';
  }
  return zh
    ? '主体明确的电影式构图，保持视觉重心稳定'
    : 'cinematic composition with clear visual hierarchy and stable focal balance';
}

function inferLighting(core: string, zh: boolean): string {
  const lower = core.toLowerCase();
  if (/(night|neon|dark|夜|霓虹|暗色)/.test(lower)) {
    return zh
      ? '低照度电影光效，主光与轮廓光分离，保留高光细节'
      : 'low-key cinematic lighting with distinct key/rim separation and preserved highlight detail';
  }
  return zh
    ? '柔和自然光，明暗对比适中，肤色与材质干净'
    : 'soft natural lighting with balanced contrast and clean material rendering';
}

export function optimizeImagePrompt(rawPrompt: string): string {
  const core = normalizePrompt(rawPrompt);
  if (!core) return rawPrompt;

  const zh = hasChinese(core);
  const style = inferImageStyle(core, zh);
  const composition = inferComposition(core, zh);
  const lighting = inferLighting(core, zh);

  if (zh) {
    return [
      `主题：${core}`,
      '场景：补充与主题一致的环境元素，避免画面空洞',
      `构图：${composition}`,
      `光线：${lighting}`,
      `风格：${style}`,
      '细节：重点刻画面部与手部，材质纹理清晰，边缘干净，无畸形',
      '质量：ultra-detailed, cinematic, high fidelity, 8k',
    ].join('；');
  }

  return [
    `Subject: ${core}`,
    'Scene: enrich the environment with coherent contextual details',
    `Composition: ${composition}`,
    `Lighting: ${lighting}`,
    `Style: ${style}`,
    'Detail focus: accurate anatomy, clean edges, rich textures, natural depth',
    'Quality: ultra-detailed, cinematic, high fidelity, 8k',
  ].join('; ');
}

export function optimizeVideoPrompt(rawPrompt: string): string {
  const core = normalizePrompt(rawPrompt);
  if (!core) return rawPrompt;

  const zh = hasChinese(core);
  const composition = inferComposition(core, zh);
  const lighting = inferLighting(core, zh);

  if (zh) {
    return [
      `主题：${core}`,
      `镜头语言：${composition}，镜头运动平滑（push-in + slight pan）`,
      `光线与色彩：${lighting}`,
      '动作节奏：主体动作自然连贯，避免跳帧与抖动',
      '画面要求：清晰主体、稳定构图、背景细节可信',
      '质量：cinematic motion, high detail, clean frames',
    ].join('；');
  }

  return [
    `Core idea: ${core}`,
    `Camera language: ${composition}, smooth push-in with a slight pan`,
    `Lighting & color: ${lighting}`,
    'Motion: natural and coherent subject movement, no jitter or frame popping',
    'Frame quality: clear subject separation, stable composition, believable environment detail',
    'Quality: cinematic motion, high detail, clean frames',
  ].join('; ');
}

export function applyLensComboPrompt(rawPrompt: string, hasReferenceImage = false): string {
  const core = normalizePrompt(rawPrompt);
  if (!core) return rawPrompt;

  const zh = hasChinese(core);
  const lower = core.toLowerCase();
  const isPortrait = /(portrait|person|woman|man|girl|boy|人物|女生|男生|人像|学生)/.test(lower);
  const isWideScene = /(city|street|landscape|mountain|ocean|城市|街道|风景|山|海)/.test(lower);

  if (zh) {
    const lensSpec = isPortrait
      ? '85mm 人像镜头，f/1.8，浅景深，主体清晰背景柔化'
      : isWideScene
        ? '24mm 广角镜头，f/4，前中后景层次清晰'
        : '35mm 电影镜头，f/2.8，主体与环境平衡';

    const referenceSpec = hasReferenceImage
      ? '严格参考输入图的主体特征与构图，不改变主体身份'
      : '根据主题自动补全合理环境与细节';

    return [
      core,
      `镜头语言：${lensSpec}`,
      '运镜与构图：三分法构图，视觉中心明确，画面稳定',
      '光线：主光与轮廓光分离，保留高光与暗部细节',
      `约束：${referenceSpec}`,
      '质量：ultra-detailed, cinematic, high fidelity, sharp focus',
    ].join('；');
  }

  const lensSpec = isPortrait
    ? '85mm portrait lens, f/1.8, shallow depth of field with crisp subject separation'
    : isWideScene
      ? '24mm wide-angle lens, f/4, strong foreground-midground-background layering'
      : '35mm cinematic lens, f/2.8, balanced subject-environment framing';
  const referenceSpec = hasReferenceImage
    ? 'strictly preserve subject identity and major composition from the input reference image'
    : 'enrich coherent environmental details while preserving the core subject';

  return [
    core,
    `Lens language: ${lensSpec}`,
    'Composition: rule-of-thirds framing, stable visual center, clean hierarchy',
    'Lighting: separated key and rim light, preserved highlight and shadow detail',
    `Constraint: ${referenceSpec}`,
    'Quality: ultra-detailed, cinematic, high fidelity, sharp focus',
  ].join('; ');
}
