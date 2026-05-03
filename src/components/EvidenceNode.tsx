import { Handle, Position, NodeProps, useReactFlow } from '@xyflow/react';
import { EvidenceNode as EvidenceNodeType } from '../types';
import { Target, FileText, Image as ImageIcon, Link as LinkIcon, Move, Trash2 } from 'lucide-react';

export function EvidenceNode({ id, data, selected }: NodeProps<EvidenceNodeType>) {
  const Icon = data.type === 'text' ? FileText : data.type === 'image' ? ImageIcon : LinkIcon;
  const { setNodes, setEdges } = useReactFlow();

  const handleDelete = () => {
    setNodes((nds) => nds.filter((n) => n.id !== id));
    setEdges((eds) => eds.filter((e) => e.source !== id && e.target !== id));
  };
  
  return (
    <>
      <Handle type="target" position={Position.Top} className="w-3 h-3 bg-bento-accent border-2 border-bento-bg" />
      <div 
        className={`w-64 bg-bento-card rounded-xl shadow-xl border overflow-hidden transition-all duration-200 ${selected ? 'border-bento-accent ring-1 ring-bento-accent' : 'border-bento-border'}`}
      >
        <div 
          className="flex items-center justify-between px-3 py-2 border-b border-bento-border bg-bento-bg/40"
          style={{ borderTop: data.color ? `3px solid ${data.color}` : 'none' }}
        >
           <div className="flex items-center gap-2 overflow-hidden">
             <Icon className="w-4 h-4 text-bento-accent shrink-0" />
             <div className="font-semibold text-sm text-bento-text truncate">{data.title}</div>
           </div>
           <button 
             onClick={handleDelete}
             className="text-bento-dim hover:text-bento-danger transition-colors opacity-50 hover:opacity-100"
             title="Delete evidence"
           >
             <Trash2 className="w-3.5 h-3.5" />
           </button>
        </div>
        
        {data.category && (
          <div className="px-3 pt-2">
            <span 
              className="inline-block text-[10px] uppercase font-mono font-bold tracking-wider px-2 py-1 rounded border border-bento-border bg-bento-border/30 text-bento-text"
              style={data.color ? { color: data.color, borderColor: data.color, backgroundColor: `${data.color}15` } : {}}
            >
              {data.category}
            </span>
          </div>
        )}
        
        <div className="p-3">
          {data.type === 'image' ? (
            <img src={data.content} alt={data.title} className="w-full h-auto rounded object-cover max-h-48 border border-bento-border" />
          ) : data.type === 'link' ? (
            <a href={data.content} target="_blank" rel="noopener noreferrer" className="text-bento-accent hover:underline text-sm break-all font-medium">
              {data.content}
            </a>
          ) : (
            <div className="text-sm text-bento-text whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto font-medium">
              {data.content}
            </div>
          )}
        </div>
        
        <div className="px-3 py-1.5 border-t border-bento-border flex justify-end text-bento-dim bg-bento-bg/20">
           <Move className="w-3.5 h-3.5 cursor-grab opacity-50 hover:opacity-100" />
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} className="w-3 h-3 bg-bento-accent border-2 border-bento-bg" />
    </>
  );
}
