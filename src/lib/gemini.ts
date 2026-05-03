import { GoogleGenAI, Type } from "@google/genai";
import { EvidenceNode, EvidenceEdge } from "../types";

export async function analyzeAndGroupEvidence(nodes: EvidenceNode[]): Promise<{ nodeId: string; category: string; color: string; rationale: string }[]> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  
  const nodesContext = nodes.map(n => ({
    id: n.id,
    type: n.data.type,
    title: n.data.title,
    content: n.data.content
  }));

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `Analyze the following pieces of evidence. Group similar or related instances together into categories. 
Assign each piece of evidence to a category and assign a distinctive pastel hex color for that category.
Evidence:
${JSON.stringify(nodesContext, null, 2)}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            nodeId: { type: Type.STRING },
            category: { type: Type.STRING },
            color: { type: Type.STRING, description: "A distinct pastel hex color for the category" },
            rationale: { type: Type.STRING, description: "Brief explanation of why it belongs here" }
          },
          required: ["nodeId", "category", "color", "rationale"]
        }
      }
    }
  });

  try {
    return JSON.parse(response.text.trim());
  } catch (e) {
    console.error("Failed to parse Gemini response", e);
    return [];
  }
}

export async function generateCaseReport(nodes: EvidenceNode[], edges: EvidenceEdge[]): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  
  const nodesContext = nodes.map(n => ({
    id: n.id,
    title: n.data.title,
    content: n.data.content,
    category: n.data.category
  }));

  const connections = edges.map(e => {
    const sourceNode = nodes.find(n => n.id === e.source);
    const targetNode = nodes.find(n => n.id === e.target);
    return `"${sourceNode?.data.title}" is connected to "${targetNode?.data.title}"`;
  });

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `You are an expert detective analyzing a case board. Write a comprehensive case report based on the evidence and how it is connected.
    
Evidence:
${JSON.stringify(nodesContext, null, 2)}

Connections:
${connections.join('\n')}

Write the report in Markdown, including:
1. Executive Summary
2. Key Entities & Evidence
3. Major Connections & Relationships
4. Emerging Patterns (Scam/Crime Modus Operandi)
5. Recommended Next Steps for Investigation`,
  });

  return response.text;
}
