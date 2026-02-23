export const optimizeTextPrompt = (raw: string): string => {
    const p = raw.trim();
    if (!p) return raw;
    if (/[\u4e00-\u9fff]/.test(p)) {
        return `目标：${p}\n要求：语义准确、结构清晰、可直接使用\n输出：先给结论，再给3-5条要点，最后给可执行建议`;
    }
    return `Task: ${p}\nConstraints: accurate meaning, clear structure, directly usable output\nFormat: conclusion first, then 3-5 key points, then actionable next steps`;
};
