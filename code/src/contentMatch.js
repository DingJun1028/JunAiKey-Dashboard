/** 判斷內容庫片段是否與目標段落相符：sectionTitle 相符，或 keywords 出現在段落標題中。 */
export function snippetMatchesTarget(snippet, section) {
  const title = section?.title || '';
  if (snippet?.sectionTitle && (snippet.sectionTitle === title || snippet.sectionTitle.includes(title) || title.includes(snippet.sectionTitle))) return true;
  return (snippet?.keywords || []).some(k => title.includes(k));
}

/** 零算力全篇組裝的純邏輯：依內容庫片段重用或標記待補充，不呼叫 AI。 */
export function assembleZeroCompute(report, snippetsByChapter) {
  const working = JSON.parse(JSON.stringify(report));
  const skipped = [];
  let reusedCount = 0;
  let totalChars = 0;
  (report?.chapters || []).forEach((ch, chIdx) => {
    (ch?.sections || []).forEach((section) => {
      const existing = (section?.content || '').trim();
      const isEmpty = !existing || existing.length < 20 || existing.startsWith('待補充');
      if (!isEmpty) return;
      const matches = (snippetsByChapter?.[ch.title] || []).filter(
        (m) => snippetMatchesTarget(m, section) && (m.content || '').trim().length > 40
      );
      if (matches.length > 0) {
        const text = matches.map((m) => m.content.trim()).join('\n\n');
        working.chapters[chIdx].sections = working.chapters[chIdx].sections.map((s) =>
          s.id === section.id ? { ...s, content: text, source: { type: 'library', at: Date.now() } } : s
        );
        reusedCount++;
        totalChars += text.length;
      } else {
        const placeholder = '待補充：內容庫尚無相符片段（OmniTag）。請將相關內容加入內容庫後重新組裝。';
        working.chapters[chIdx].sections = working.chapters[chIdx].sections.map((s) =>
          s.id === section.id ? { ...s, content: placeholder, source: { type: 'pending', at: Date.now() } } : s
        );
        skipped.push(`${ch.title} / ${section.title}`);
      }
    });
  });
  return { working, skipped, reusedCount, totalChars };
}
