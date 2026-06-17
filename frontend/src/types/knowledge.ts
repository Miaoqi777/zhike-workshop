/** 知识图谱相关类型 */

export interface KnowledgePoint {
  id: string;
  course_id: string;
  name: string;
  description?: string;
  content?: string;
  difficulty: number; // 1-5
  category?: 'concept' | 'formula' | 'code' | 'case' | 'procedure';
  parent_id?: string;
  source_doc_id?: string;
  order_index: number;
  children: KnowledgePoint[];
  created_at: string;
}

export interface GraphNode {
  id: string;
  name: string;
  category: string;
  difficulty: number;
  description?: string;
  symbolSize: number;
  itemStyle: { color: string };
}

export interface GraphLink {
  source: string;
  target: string;
  relation_type: 'prerequisite' | 'related' | 'contains' | 'extends' | 'applies';
  weight: number;
  description?: string;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}
