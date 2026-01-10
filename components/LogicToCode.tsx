
import React, { useRef } from 'react';
import { UserProfile, LogicToCodeState } from '../types';
import { convertLogicToCode } from '../services/gemini';

interface Props {
  user: UserProfile;
  state: LogicToCodeState;
  onUpdate: (state: Partial<LogicToCodeState>) => void;
  onNavigateToDevLab: (code: string, language: string) => void;
}

const LANGUAGES = [
  { name: 'Python', id: 'python' },
  { name: 'JavaScript', id: 'javascript' },
  { name: 'C', id: 'c' },
  { name: 'C++', id: 'cpp' },
];

const LogicToCode: React.FC<Props> = ({ user, state, onUpdate, onNavigateToDevLab }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onUpdate({ image: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async () => {
    if (!state.image) return;
    onUpdate({ isProcessing: true });
    try {
      const code = await convertLogicToCode(state.image, state.selectedLanguage, user.aiName);
      // Clean markdown from response
      const cleanedCode = code?.replace(/```[a-z]*\n([\s\S]*?)```/g, '$1').trim() || '';
      onUpdate({ generatedCode: cleanedCode, isProcessing: false });
    } catch (e) {
      onUpdate({ isProcessing: false });
      alert("Failed to synthesize logic. Ensure the drawing is clear.");
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#09090b] p-6 md:p-12 lg:p-16 space-y-10 md:space-y-12 overflow-y-auto custom-scroll">
      <header className="space-y-4 md:space-y-6 text-center md:text-left">
        <h2 className="text-4xl md:text-6xl font-serif text-white leading-tight">Sketch to Logic.<br/><span className="italic font-light opacity-30 text-cyan-400">Blueprint Synthesis.</span></h2>
        <p className="text-zinc-500 font-light text-base md:text-lg leading-relaxed max-w-2xl mx-auto md:mx-0">
          Convert your hand-drawn flowcharts and architectural logic into clean, production-ready code. 
          Upload a clear photo of your diagram to begin.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12 flex-1">
        {/* Input Side */}
        <div className="space-y-6 md:space-y-8 flex flex-col">
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <h3 className="text-[9px] md:text-[10px] font-bold uppercase tracking-[0.4em] text-zinc-600">Source Input</h3>
            <select 
              className="bg-zinc-900 text-cyan-400 text-[9px] md:text-[10px] font-bold uppercase tracking-widest px-3 md:px-4 py-2 rounded-xl border border-white/5 outline-none"
              value={state.selectedLanguage}
              onChange={e => onUpdate({ selectedLanguage: e.target.value })}
            >
              {LANGUAGES.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>

          <div 
            onClick={() => fileInputRef.current?.click()}
            className="aspect-video relative rounded-[1.5rem] md:rounded-[2rem] border-2 border-dashed border-white/5 overflow-hidden group cursor-pointer hover:border-cyan-500/20 transition-all flex items-center justify-center bg-white/[0.01]"
          >
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileUpload} />
            {state.image ? (
              <img src={state.image} className="w-full h-full object-contain p-4" alt="Logic Drawing" />
            ) : (
              <div className="text-center space-y-4 opacity-20 group-hover:opacity-100 transition-all">
                <svg className="w-10 h-10 md:w-12 md:h-12 mx-auto text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <p className="text-[9px] md:text-[10px] uppercase font-bold tracking-widest">Select Drawing</p>
              </div>
            )}
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
               <span className="text-white text-[9px] md:text-[10px] font-bold uppercase tracking-widest">Change Image</span>
            </div>
          </div>

          <button 
            onClick={handleGenerate}
            disabled={!state.image || state.isProcessing}
            className="w-full py-5 md:py-6 bg-cyan-600 text-white rounded-[1.5rem] md:rounded-[2rem] text-[10px] md:text-[11px] font-bold uppercase tracking-[0.4em] hover:bg-cyan-500 disabled:opacity-20 transition-all active:scale-95 shadow-2xl"
          >
            {state.isProcessing ? 'Synthesizing Logic...' : 'Generate Code'}
          </button>
        </div>

        {/* Output Side */}
        <div className="space-y-6 md:space-y-8 flex flex-col">
           <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <h3 className="text-[9px] md:text-[10px] font-bold uppercase tracking-[0.4em] text-zinc-600">Logic Synthesis</h3>
              {state.generatedCode && (
                <button 
                  onClick={() => onNavigateToDevLab(state.generatedCode, state.selectedLanguage)}
                  className="text-indigo-400 text-[9px] md:text-[10px] font-bold uppercase tracking-widest px-3 md:px-4 py-2 hover:bg-white/5 rounded-xl transition-all"
                >
                  Run in Lab →
                </button>
              )}
           </div>

           <div className="relative flex-1 min-h-[300px] md:min-h-[400px] rounded-[1.5rem] md:rounded-[2rem] bg-black/40 border border-white/5 p-6 md:p-8 overflow-hidden group">
              {state.generatedCode ? (
                <pre className="h-full overflow-y-auto custom-scroll text-xs md:text-sm font-mono text-zinc-300 whitespace-pre-wrap leading-relaxed">
                  {state.generatedCode}
                </pre>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-10">
                   <svg className="w-12 h-12 md:w-16 md:h-16 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                   </svg>
                   <p className="font-serif italic text-lg md:text-xl">Waiting for logic ingestion.</p>
                </div>
              )}
              
              {state.isProcessing && (
                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center">
                   <div className="flex flex-col items-center space-y-4">
                      <div className="w-8 h-8 md:w-10 md:h-10 border-t-2 border-cyan-500 rounded-full animate-spin"></div>
                      <span className="text-[9px] md:text-[10px] text-cyan-400 font-bold uppercase tracking-widest">Accessing Scholar Engine</span>
                   </div>
                </div>
              )}
           </div>

           <div className="p-5 md:p-6 bg-white/5 rounded-[1.5rem] md:rounded-[2rem] border border-white/5">
              <div className="flex items-center space-x-3 mb-3">
                 <div className="w-6 h-6 md:w-8 md:h-8 rounded-lg bg-cyan-500/20 flex items-center justify-center text-cyan-400 font-bold text-[10px] italic">A</div>
                 <span className="text-[8px] md:text-[9px] uppercase font-bold text-zinc-500 tracking-widest">{user.aiName} Insights</span>
              </div>
              <p className="text-[10px] md:text-[11px] text-zinc-500 leading-relaxed font-light italic">
                I will automatically correct visual ambiguities and add descriptive comments to explain the logic flow derived from your sketch.
              </p>
           </div>
        </div>
      </div>
    </div>
  );
};

export default LogicToCode;
