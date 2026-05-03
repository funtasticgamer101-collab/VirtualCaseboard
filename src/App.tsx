import React, { useState, useCallback, useEffect } from 'react';
import {
  ReactFlow,
  Controls,
  Background,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  NodeChange,
  EdgeChange,
  Connection,
  ReactFlowProvider,
  Panel,
} from '@xyflow/react';
import { v4 as uuidv4 } from 'uuid';
import { FileText, Image as ImageIcon, Link as LinkIcon, Sparkles, LayoutGrid, FileSearch, X, Plus, Users, Database, Archive, Settings, FilePlus } from 'lucide-react';
import Markdown from 'react-markdown';

import { EvidenceNode, EvidenceEdge, EvidenceData, EvidenceType } from './types';
import { EvidenceNode as EvidenceNodeComponent } from './components/EvidenceNode';
import { analyzeAndGroupEvidence, generateCaseReport } from './lib/gemini';

interface Case {
  id: string;
  key: string;
  name: string;
  description: string;
  status: 'Active' | 'Closed';
  nodes: EvidenceNode[];
  edges: EvidenceEdge[];
}

const initialNodes: EvidenceNode[] = [
  {
    id: '1',
    type: 'evidence',
    position: { x: 250, y: 100 },
    data: {
      type: 'text',
      title: 'Suspicious Email',
      content: 'Received an email from "admin@secure-banks.com" asking to reset password immediately. The link goes to "secure-banks-verify.com".'
    }
  },
  {
    id: '2',
    type: 'image',
    position: { x: 600, y: 100 },
    data: {
      type: 'image',
      title: 'Phishing Site Screenshot',
      content: 'https://images.unsplash.com/photo-1563236080-60fcf149b5ae?auto=format&fit=crop&q=80&w=400'
    }
  }
];

const initialEdges: EvidenceEdge[] = [
  { id: 'e1-2', source: '1', target: '2', animated: true, style: { stroke: 'var(--color-bento-danger)', strokeWidth: 2 } }
];

const defaultCases: Case[] = [
  {
    id: 'c1',
    key: 'SCAM-772',
    name: 'Crypto Laundering Network',
    description: 'Investigation into a major crypto laundering network utilizing decentralized exchanges.',
    status: 'Active',
    nodes: initialNodes,
    edges: initialEdges,
  },
  {
    id: 'c2',
    key: 'FRAUD-891',
    name: 'Identity Theft Ring',
    description: 'Multiple reports of identity theft linked to a fake job portal operation.',
    status: 'Active',
    nodes: [],
    edges: [],
  }
];

const nodeTypes = {
  evidence: EvidenceNodeComponent,
};

function CaseBoard({ 
  caseData, 
  allCases,
  onSelectCase,
  onSave 
}: { 
  caseData: Case; 
  allCases: Case[];
  onSelectCase: (id: string) => void;
  onSave: (id: string, nodes: EvidenceNode[], edges: EvidenceEdge[]) => void 
}) {
  const [nodes, setNodes] = useState<EvidenceNode[]>(caseData.nodes);
  const [edges, setEdges] = useState<EvidenceEdge[]>(caseData.edges);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [report, setReport] = useState<string | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  // Add evidence modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newType, setNewType] = useState<EvidenceType>('text');
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');

  // Sync back to parent when nodes or edges change
  useEffect(() => {
    onSave(caseData.id, nodes, edges);
  }, [nodes, edges]);

  const onNodesChange = useCallback(
    (changes: NodeChange<EvidenceNode>[]) => setNodes((nds) => applyNodeChanges(changes, nds)),
    []
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange<EvidenceEdge>[]) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge({ ...params, animated: true, style: { stroke: 'var(--color-bento-accent)', strokeWidth: 2 } }, eds)),
    []
  );

  const handleOrganizeSimilar = async () => {
    setIsAnalyzing(true);
    try {
      const groupedData = await analyzeAndGroupEvidence(nodes);
      
      setNodes((currentNodes) => 
        currentNodes.map((n) => {
          const match = groupedData.find(g => g.nodeId === n.id);
          if (match) {
            return {
              ...n,
              data: {
                ...n.data,
                category: match.category,
                color: match.color,
              }
            };
          }
          return n;
        })
      );
    } catch (error) {
      console.error(error);
      alert("Failed to organize evidence.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerateReport = async () => {
    setIsGeneratingReport(true);
    try {
      const generatedReport = await generateCaseReport(nodes, edges);
      setReport(generatedReport);
    } catch (error) {
      console.error(error);
      alert("Failed to generate report.");
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const handleAddEvidence = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;

    const newNode: EvidenceNode = {
      id: uuidv4(),
      type: 'evidence',
      position: { x: window.innerWidth / 2 - 150 + Math.random() * 50, y: window.innerHeight / 2 - 100 + Math.random() * 50 },
      data: {
        type: newType,
        title: newTitle,
        content: newContent,
      }
    };

    setNodes((nds) => [...nds, newNode]);
    setIsAddModalOpen(false);
    setNewTitle('');
    setNewContent('');
    setNewType('text');
  };

  return (
    <div className="w-full h-full relative flex">
      {/* Main Canvas Area */}
      <div className="flex-1 relative h-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          fitView
          minZoom={0.2}
          className="bg-bento-bg bg-[radial-gradient(var(--color-bento-border)_1px,transparent_1px)] [background-size:24px_24px]"
        >
          <Background color="transparent" gap={24} />
          <Controls className="bg-bento-card/80 backdrop-blur-xl border-bento-border fill-bento-text rounded-lg shadow-lg [&>button]:border-bento-border [&>button]:bg-transparent" />
          
          <Panel position="top-left" className="m-4">
            <div className="flex items-center gap-3 bg-bento-card/80 backdrop-blur-xl px-4 py-3 rounded-xl border border-bento-border shadow-lg relative group">
              <span className="text-xs font-mono px-2 py-0.5 rounded border border-bento-accent bg-bento-accent/10 text-bento-accent">
                {caseData.key}
              </span>
              <h1 className="text-xl font-sans font-semibold text-bento-text tracking-tight flex items-center gap-2">
                {caseData.name}
              </h1>
              
              <div className="pl-4 border-l border-bento-border/50">
                <select 
                  value={caseData.id}
                  onChange={(e) => onSelectCase(e.target.value)}
                  className="bg-transparent text-sm font-medium text-bento-dim hover:text-bento-text outline-none cursor-pointer appearance-none pr-4"
                >
                  {allCases.filter(c => c.status === 'Active').map(c => (
                    <option key={c.id} value={c.id} className="bg-bento-card text-bento-text">
                      {c.key} - {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </Panel>

          <Panel position="top-right" className="m-4 flex flex-col gap-3">
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-2 bg-bento-card/80 backdrop-blur-xl text-bento-text px-4 py-2 rounded-lg border border-bento-border hover:bg-bento-border/50 transition-all duration-300 font-semibold text-sm cursor-pointer shadow-lg hover:shadow-xl hover:-translate-y-0.5"
            >
              <Plus className="w-4 h-4" />
              Add Evidence
            </button>
            <button
              onClick={handleOrganizeSimilar}
              disabled={isAnalyzing}
              className="flex items-center gap-2 bg-bento-card/80 backdrop-blur-xl text-bento-text px-4 py-2 rounded-lg border border-bento-border hover:bg-bento-border/50 transition-all duration-300 font-semibold text-sm disabled:opacity-50 cursor-pointer shadow-lg hover:shadow-xl hover:-translate-y-0.5 disabled:hover:translate-y-0"
            >
              <LayoutGrid className="w-4 h-4" />
              {isAnalyzing ? 'Analyzing...' : 'Organize Similar'}
            </button>
            <button
              onClick={handleGenerateReport}
              disabled={isGeneratingReport || nodes.length === 0}
              className="flex items-center gap-2 bg-bento-accent text-white border-none px-4 py-2 rounded-lg hover:bg-bento-accent/90 transition-all duration-300 font-semibold text-sm disabled:opacity-50 cursor-pointer shadow-lg hover:shadow-bento-accent/20 hover:-translate-y-0.5 disabled:hover:translate-y-0"
            >
              <Sparkles className="w-4 h-4" />
              {isGeneratingReport ? 'Compiling Report...' : 'Generate AI Report'}
            </button>
          </Panel>
          <Panel position="bottom-left" className="m-4 max-w-sm cursor-default">
            <div className="bg-bento-card/80 backdrop-blur-xl px-4 py-3 rounded-xl border border-bento-border text-sm text-bento-dim shadow-lg">
              <p className="font-semibold text-bento-text mb-1">How to use:</p>
              <ul className="list-disc pl-4 space-y-1">
                <li>Click <strong className="text-bento-text">Add Evidence</strong> to place documents on the board.</li>
                <li>Drag between the dots to <strong className="text-bento-text">connect evidence</strong>.</li>
                <li>Delete nodes by clicking the <strong className="text-bento-text">Trash</strong> icon on a node.</li>
                <li>Compile your findings into an AI report at any time.</li>
              </ul>
            </div>
          </Panel>
        </ReactFlow>
      </div>

      {/* Report Sidebar */}
      {report && (
        <div className="w-1/3 min-w-[400px] h-full bg-bento-card/95 backdrop-blur-2xl border-l border-bento-border shadow-2xl flex flex-col relative animate-in slide-in-from-right duration-500">
          <div className="p-4 border-b border-bento-border/50 flex justify-between items-center cursor-default">
            <h2 className="text-xs font-bold text-bento-dim flex items-center gap-2 uppercase tracking-widest">
              <FileSearch className="w-4 h-4 text-bento-accent" />
              Investigation Report
            </h2>
            <button
              onClick={() => setReport(null)}
              className="p-1.5 hover:bg-bento-border rounded-md transition-colors text-bento-dim hover:text-bento-text cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 p-6 overflow-y-auto prose prose-sm prose-invert prose-p:text-bento-text prose-headings:text-bento-text max-w-none text-bento-text text-sm cursor-text">
            <div className="markdown-body">
              <Markdown>{report}</Markdown>
            </div>
          </div>
        </div>
      )}

      {/* Add Evidence Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-bento-bg/80 backdrop-blur-md cursor-default transition-all duration-300">
          <div className="bg-bento-card/90 backdrop-blur-2xl rounded-2xl shadow-[0_0_40px_rgba(0,0,0,0.5)] border border-bento-border/60 w-full max-w-md overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">
            <div className="px-6 py-4 border-b border-bento-border/50 flex justify-between items-center bg-transparent">
              <h3 className="text-lg font-bold text-bento-text">Add Evidence</h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-bento-dim hover:text-bento-text transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleAddEvidence} className="p-6 flex flex-col gap-4">
              <div>
                <label className="block text-sm font-semibold text-bento-dim mb-1.5 uppercase tracking-wider">Type</label>
                <div className="flex gap-2">
                  {(['text', 'image', 'link'] as const).map((t) => {
                    const Icon = t === 'text' ? FileText : t === 'image' ? ImageIcon : LinkIcon;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setNewType(t)}
                        className={`flex-1 py-2 px-3 rounded-lg border flex items-center justify-center gap-2 text-sm font-medium transition-colors cursor-pointer ${
                          newType === t 
                            ? 'bg-bento-accent/10 border-bento-accent text-bento-accent' 
                            : 'bg-transparent border-bento-border text-bento-dim hover:text-bento-text hover:border-bento-dim'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="capitalize">{t}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-bento-dim mb-1.5 uppercase tracking-wider">Title</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-bento-border rounded-lg bg-bento-bg text-bento-text focus:outline-none focus:ring-1 focus:ring-bento-accent focus:border-bento-accent transition-all font-medium placeholder-bento-dim/50 cursor-text"
                  placeholder="e.g., Suspicious Bank Transfer"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-bento-dim mb-1.5 uppercase tracking-wider">
                  {newType === 'text' ? 'Content' : newType === 'image' ? 'Image URL' : 'Link URL'}
                </label>
                {newType === 'text' ? (
                  <textarea
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    className="w-full px-3 py-2 border border-bento-border rounded-lg bg-bento-bg text-bento-text focus:outline-none focus:ring-1 focus:ring-bento-accent focus:border-bento-accent transition-all min-h-[120px] resize-y placeholder-bento-dim/50 cursor-text"
                    placeholder="Enter evidence details..."
                    required
                  />
                ) : (
                  <input
                    type="url"
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    className="w-full px-3 py-2 border border-bento-border rounded-lg bg-bento-bg text-bento-text focus:outline-none focus:ring-1 focus:ring-bento-accent focus:border-bento-accent transition-all placeholder-bento-dim/50 cursor-text"
                    placeholder="https://..."
                    required
                  />
                )}
              </div>

              <div className="pt-2 flex justify-end gap-3 mt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-bento-dim hover:text-bento-text rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-medium text-white bg-bento-accent hover:bg-bento-accent/90 rounded-lg shadow-sm transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add to Board
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [cases, setCases] = useState<Case[]>(defaultCases);
  const [view, setView] = useState<'index' | 'case'>('index');
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(true);
  const [editingCaseId, setEditingCaseId] = useState<string | null>(null);
  const [editingDescription, setEditingDescription] = useState<string>('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVerifying(false);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  const activeCase = activeCaseId ? cases.find(c => c.id === activeCaseId) : null;

  const handleUpdateCase = (id: string, nodes: EvidenceNode[], edges: EvidenceEdge[]) => {
    setCases((prev) => prev.map(c => c.id === id ? { ...c, nodes, edges } : c));
  };

  const handleCreateCase = () => {
    const newCase: Case = {
      id: uuidv4(),
      key: `CASE-${Math.floor(Math.random() * 1000)}`,
      name: 'New Investigation Target',
      description: 'Newly opened case file. Pending initial evidence.',
      status: 'Active',
      nodes: [],
      edges: []
    };
    setCases([...cases, newCase]);
    setActiveCaseId(newCase.id);
    setView('case');
  };

  if (isVerifying) {
    return (
      <div className="flex h-screen w-screen bg-white text-gray-800 items-center justify-center font-sans tracking-wide">
        <div className="max-w-md p-8 flex flex-col items-center text-center">
          <div className="w-14 h-14 border-[3px] border-gray-100 border-t-[#F48120] rounded-full animate-spin mb-8"></div>
          <h1 className="text-[22px] font-medium mb-4 text-gray-900">Checking your browser before accessing investigateos.com.</h1>
          <p className="text-gray-600 mb-6 text-[15px]">This process is automatic. Your browser will redirect to your requested content shortly.</p>
          <p className="text-gray-500 text-[15px]">Please allow up to 5 seconds…</p>
          <div className="mt-16 text-xs text-gray-400 space-y-1 w-full text-left">
             <p>Ray ID: {Math.random().toString(36).substring(2, 15).toUpperCase()}</p>
             <p>Performance & security by Cloudflare</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-bento-bg text-bento-text font-sans overflow-hidden select-none">
      {/* Sidebar Navigation */}
      <div className="w-64 border-r border-bento-border bg-bento-card/95 backdrop-blur-3xl flex flex-col shrink-0 z-10 transition-transform duration-300 relative shadow-xl cursor-default">
        <div className="p-5 border-b border-bento-border flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-bento-accent/10 flex items-center justify-center border border-bento-accent/30 text-bento-accent">
            <FileSearch className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-bento-text">InvestigateOS</h1>
            <p className="text-[10px] font-mono text-bento-dim">V 1.0.4 ONLINE</p>
          </div>
        </div>
        
        <div className="flex-1 py-4 flex flex-col overflow-y-auto">
          <nav className="px-3 space-y-1">
             <button 
               onClick={() => setView('index')} 
               className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${view === 'index' ? 'bg-bento-accent/10 text-bento-accent' : 'text-bento-dim hover:text-bento-text hover:bg-bento-border/50'}`}
             >
                <LayoutGrid className="w-4 h-4" />
                Case Dashboard
             </button>
             <button className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-bento-dim hover:text-bento-text hover:bg-bento-border/50 cursor-pointer`}>
                <Users className="w-4 h-4" />
                Suspects Database
             </button>
             <button className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-bento-dim hover:text-bento-text hover:bg-bento-border/50 cursor-pointer`}>
                <Database className="w-4 h-4" />
                Global Evidence
             </button>
             <button className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-bento-dim hover:text-bento-text hover:bg-bento-border/50 cursor-pointer`}>
                <FileText className="w-4 h-4" />
                Case Notes
             </button>
             <button className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-bento-dim hover:text-bento-text hover:bg-bento-border/50 cursor-pointer`}>
                <Archive className="w-4 h-4" />
                Archived Cases
             </button>
             <button className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-bento-dim hover:text-bento-text hover:bg-bento-border/50 cursor-pointer`}>
                <Settings className="w-4 h-4" />
                System Settings
             </button>
          </nav>
          
          <div className="mt-8 px-6">
            <h2 className="text-[10px] font-bold text-bento-dim uppercase tracking-widest mb-1">Active Caseboards</h2>
            <p className="text-[10px] text-bento-dim/70 mb-3 leading-tight">Connection-based card systems</p>
            <div className="space-y-1 -mx-2">
               {cases.filter(c => c.status === 'Active').map(c => (
                  <button 
                    key={c.id} 
                    onClick={() => { setActiveCaseId(c.id); setView('case'); }}
                    className={`w-full text-left flex items-center gap-2 truncate px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${view === 'case' && activeCaseId === c.id ? 'text-bento-accent bg-bento-accent/10' : 'text-bento-dim hover:text-bento-text hover:bg-bento-border/30'}`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-bento-accent shrink-0"></span>
                    <span className="truncate">{c.key}: {c.name}</span>
                  </button>
               ))}
               
               <button 
                 onClick={handleCreateCase}
                 className="w-full mt-2 flex items-center gap-2 justify-center px-3 py-2 rounded-lg text-sm text-bento-text bg-bento-border/30 hover:bg-bento-border transition-colors border border-dashed border-bento-dim/30 hover:border-bento-dim cursor-pointer"
               >
                 <Plus className="w-4 h-4" />
                 New Case
               </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-bento-bg relative">
        {view === 'index' ? (
          <div className="p-8 lg:p-12 overflow-y-auto h-full flex flex-col cursor-default relative overflow-hidden">
            {/* Fluent Ambient Glows */}
            <div className="absolute -top-40 left-1/4 w-[500px] h-[500px] bg-bento-accent/10 rounded-full blur-[120px] pointer-events-none"></div>
            <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-indigo-500/5 rounded-full blur-[150px] pointer-events-none"></div>
            
            <header className="mb-10 max-w-5xl mx-auto w-full flex justify-between items-start relative z-10">
              <div>
                <h1 className="text-3xl font-bold font-sans text-bento-text tracking-tight shadow-sm">Investigation Dashboard</h1>
                <p className="text-bento-dim mt-2 text-sm max-w-xl">Overview of all active and historic cases in the system. Select a case to open the visual caseboard and begin mapping evidence.</p>
              </div>
              <button onClick={handleCreateCase} className="bg-bento-accent text-white px-5 py-2.5 rounded-lg flex items-center gap-2 font-semibold shadow-lg hover:bg-bento-accent/90 hover:shadow-bento-accent/20 transition-all duration-300 hover:-translate-y-0.5 cursor-pointer">
                 <Plus className="w-4 h-4" />
                 Open New Case
              </button>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto w-full relative z-10">
              {cases.map(c => (
                 <div 
                   key={c.id} 
                   onClick={() => { 
                     if (editingCaseId !== c.id) {
                       setActiveCaseId(c.id); setView('case'); 
                     }
                   }}
                   className="bg-bento-card/60 backdrop-blur-xl border border-bento-border/80 p-6 rounded-xl hover:border-bento-accent/60 cursor-pointer transition-all duration-300 hover:shadow-[0_8px_30px_rgb(0,0,0,0.12)] hover:shadow-bento-accent/20 group flex flex-col hover:-translate-y-1 relative overflow-hidden"
                 >
                    <div className="absolute inset-0 bg-gradient-to-br from-bento-accent/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
                    <div className="flex justify-between items-start mb-4">
                       <span className="text-[10px] font-mono font-bold tracking-wider px-2 py-1 rounded-md border border-bento-accent bg-bento-accent/10 text-bento-accent uppercase">
                         {c.key}
                       </span>
                       <span className="text-xs font-medium text-bento-dim group-hover:text-bento-accent transition-colors">
                         {c.nodes.length} Evidence Links
                       </span>
                    </div>
                    <h2 className="text-lg font-bold mb-2 text-bento-text group-hover:text-bento-accent transition-colors">{c.name}</h2>
                    {editingCaseId === c.id ? (
                      <textarea
                        value={editingDescription}
                        onChange={(e) => setEditingDescription(e.target.value)}
                        onBlur={() => {
                          setCases(prev => prev.map(caseItem => caseItem.id === c.id ? { ...caseItem, description: editingDescription } : caseItem));
                          setEditingCaseId(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            setCases(prev => prev.map(caseItem => caseItem.id === c.id ? { ...caseItem, description: editingDescription } : caseItem));
                            setEditingCaseId(null);
                          }
                        }}
                        onClick={(e) => e.stopPropagation()}
                        autoFocus
                        className="w-full bg-bento-bg text-bento-text border border-bento-accent rounded p-2 text-sm focus:outline-none resize-none flex-1 z-10"
                        rows={3}
                      />
                    ) : (
                      <p 
                        className="text-bento-dim text-sm line-clamp-3 leading-relaxed flex-1 cursor-text z-10"
                        title="Click to edit description"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingCaseId(c.id);
                          setEditingDescription(c.description);
                        }}
                      >
                        {c.description}
                      </p>
                    )}
                    
                    <div className="mt-6 pt-4 border-t border-bento-border flex justify-between items-center text-xs text-bento-dim">
                       <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> {c.status}</span>
                       <span className="font-mono">Last updated recently</span>
                    </div>
                 </div>
              ))}
            </div>
          </div>
        ) : activeCase ? (
          <ReactFlowProvider>
            <CaseBoard 
              key={activeCase.id} 
              caseData={activeCase} 
              allCases={cases}
              onSelectCase={setActiveCaseId}
              onSave={handleUpdateCase} 
            />
          </ReactFlowProvider>
        ) : null}
      </div>
    </div>
  );
}
