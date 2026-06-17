/** 全局常量 */

// 文件类型支持
export const SUPPORTED_FILE_TYPES = ['.pdf', '.pptx', '.srt', '.vtt', '.txt'];
export const SUPPORTED_FILE_EXTENSIONS = ['pdf', 'pptx', 'srt', 'vtt', 'txt'];

// 知识点分类
export const KNOWLEDGE_CATEGORIES = {
  concept: { label: '概念', color: '#1890ff' },
  formula: { label: '公式', color: '#f5222d' },
  code: { label: '代码', color: '#52c41a' },
  case: { label: '案例', color: '#faad14' },
  procedure: { label: '流程', color: '#722ed1' },
} as const;

// 关系类型
export const RELATION_TYPES = {
  prerequisite: '前置依赖',
  related: '相关',
  contains: '包含',
  extends: '扩展',
  applies: '应用',
} as const;

// 文档处理状态
export const DOC_STATUS = {
  uploaded: '已上传',
  parsing: '解析中',
  embedding: '向量化中',
  extracting: '知识点抽取中',
  completed: '处理完成',
  failed: '处理失败',
} as const;

// 课程状态
export const COURSE_STATUS = {
  draft: '草稿',
  published: '已发布',
  archived: '已归档',
} as const;
