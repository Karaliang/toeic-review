/** 考點標籤的唯一來源。聽力與閱讀有同名考點,所以加上前綴區分。 */
export const TAGS = {
  grammar: ['詞性', '動詞時態', '主被動', '分詞', '代名詞', '介系詞', '連接詞', '關係代名詞', '比較級'],
  vocabulary: ['字義辨析', '搭配詞'],
  listening: ['WH 問句', 'Yes/No 問句', '間接回答', '聽力主旨', '聽力細節', '聽力推論', '說話者意圖'],
  reading: ['閱讀主旨', '閱讀細節', '閱讀推論', '同義字', '句子插入'],
} as const;

export const ALL_TAGS: ReadonlySet<string> = new Set(Object.values(TAGS).flat());
