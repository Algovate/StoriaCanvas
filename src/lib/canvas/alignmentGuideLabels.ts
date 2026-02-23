interface AlignmentGuideInput {
  vertical: number | null;
  horizontal: number | null;
  verticalLabel?: '左' | '中' | '右';
  horizontalLabel?: '上' | '中' | '下';
  verticalSource?: string;
  horizontalSource?: string;
  verticalTargetAnchor?: '左' | '中' | '右';
  horizontalTargetAnchor?: '上' | '中' | '下';
}

const SOURCE_SHORT_LABELS: Record<string, string> = {
  '图像生成': '图生',
  '视频生成': '视频',
  '图像展示': '图展',
  '视频展示': '视展',
  '文本': '文本',
  '节点': '节点',
};

function shortSourceLabel(source?: string): string {
  if (!source) return '';
  return SOURCE_SHORT_LABELS[source] || source;
}

export function buildGuideLabelText(alignmentGuides: AlignmentGuideInput): {
  vertical: string;
  horizontal: string;
} {
  const hasVertical = alignmentGuides.vertical !== null && !!alignmentGuides.verticalLabel;
  const hasHorizontal = alignmentGuides.horizontal !== null && !!alignmentGuides.horizontalLabel;
  const bothActive = hasVertical && hasHorizontal;

  const vertical = alignmentGuides.verticalLabel
    ? (
        alignmentGuides.verticalSource
          ? `${alignmentGuides.verticalLabel}→${alignmentGuides.verticalSource}${alignmentGuides.verticalTargetAnchor ? `·${alignmentGuides.verticalTargetAnchor}` : ''}`
          : alignmentGuides.verticalLabel
      )
    : '';

  let horizontal = alignmentGuides.horizontalLabel
    ? (
        alignmentGuides.horizontalSource
          ? `${alignmentGuides.horizontalLabel}→${alignmentGuides.horizontalSource}${alignmentGuides.horizontalTargetAnchor ? `·${alignmentGuides.horizontalTargetAnchor}` : ''}`
          : alignmentGuides.horizontalLabel
      )
    : '';

  if (bothActive && alignmentGuides.horizontalLabel) {
    const sameSource = alignmentGuides.verticalSource && alignmentGuides.horizontalSource &&
      alignmentGuides.verticalSource === alignmentGuides.horizontalSource &&
      alignmentGuides.verticalTargetAnchor === alignmentGuides.horizontalTargetAnchor;

    if (sameSource) {
      horizontal = alignmentGuides.horizontalLabel;
    } else if (alignmentGuides.horizontalSource) {
      const src = shortSourceLabel(alignmentGuides.horizontalSource);
      horizontal = `${alignmentGuides.horizontalLabel}→${src}${alignmentGuides.horizontalTargetAnchor ? `·${alignmentGuides.horizontalTargetAnchor}` : ''}`;
    }

    if (horizontal.length > 11) {
      horizontal = `${horizontal.slice(0, 10)}…`;
    }
  }

  return { vertical, horizontal };
}
