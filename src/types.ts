import { Node, Edge } from '@xyflow/react';

export type EvidenceType = 'text' | 'image' | 'link';

export interface EvidenceData extends Record<string, unknown> {
  type: EvidenceType;
  title: string;
  content: string;
  category?: string;
  color?: string;
}

export type EvidenceNode = Node<EvidenceData, 'evidence'>;
export type EvidenceEdge = Edge;
