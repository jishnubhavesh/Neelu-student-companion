import React, { useState, useEffect, useRef } from 'react';
import { UserProfile, DevLabState } from '../types';
import { explainCodeError, generateUnitTests, repairCode } from '../services/gemini';

interface Props {
  user: UserProfile;
  state: DevLabState;
  onUpdate: (state: Partial<DevLabState>) => void;
  onTriggerChat: (msg: string) => void;
}

const LANGUAGES = [
  { name: 'Python', id: 'python', version: '3.10.0', ext: 'py' },
  { name: 'JavaScript', id: 'javascript', version: '18.15.0', ext: 'js' },
  { name: 'C', id: 'c', version: '10.2.1', ext: 'c' },
  { name: 'C++', id: 'cpp', version: '10.2.1', ext: 'cpp' },
];

const DevLab: React.FC<Props> = ({ user, state, onUpdate, onTriggerChat }) => {
  const [consoleOutput, setConsoleOutput] = useState(state.output);
  const [activeTab, setActiveTab] = useState<'console' | 'tests'>('console');
  const [testResults, setTestResults] = useState('');
  const [lastError, setLastError] = useState<string | null>(null);
  const [isRepairing, setIsRepairing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setConsoleOutput(state.output);
  }, [state.output]);

  const handleRun = async () => {
    onUpdate({ isCompiling: true });
    setConsoleOutput('Initializing execution node...');
    setLastError(null);
    
    const langConfig = LANGUAGES.find(l => l.id === state.language) || LANGUAGES[0];
    
    try {
      const response = await fetch('https://emkc.org/api/v2/piston/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: state.language,
          version: langConfig.version,
          files: [{ 
            name: `main.${langConfig.ext}`,
            content: state.code 
          }]
        })
      });
      
      if (!response.ok) {
        throw new Error(`Engine Error: ${response.status}. The execution node might be overloaded.`);
      }

      const result = await response.json();
      
      if (result.message) {
        throw new Error(result.message);
      }

      const stdout = result.run.stdout;
      const stderr = result.run.stderr;
      const output = stdout || stderr || 'Execution sequence completed without output.';
      
      setConsoleOutput(output);
      onUpdate({ output, isCompiling: false });

      if (stderr) {
        setLastError(stderr);
        onTriggerChat(`I've detected a logic breach in your code:\n\n\`\`\`\n${stderr}\n\`\`\`\nShould I attempt a repair?`);
      }
    } catch (e: any) {
      const errorMsg = e.message || 'Logic synthesis failed.';
      setConsoleOutput(`[SYSTEM_FAILURE]: ${errorMsg}`);
      onUpdate({ isCompiling: false });
    }
  };

  const handleRepair = async () => {
    if (!lastError) return;
    setIsRepairing(true);
    setConsoleOutput('Aria is analyzing logic paths for repair...');
    try {
      const repaired = await repairCode(state.code, state.language, lastError, user.aiName);
      if (repaired && repaired.length > 0) {
        onUpdate({ code: repaired });
        setConsoleOutput('Structure synthesized. Logic flow restored.');
        // Brief delay before re-running
        setTimeout(handleRun, 500);
      } else {
        throw new Error("Repair synthesis returned empty buffer.");
      }
    } catch (e) {
      setConsoleOutput(`Logic repair failed: ${e instanceof Error ? e.message : 'Unknown error'}`);
    } finally {
      setIsRepairing(false);
    }
  };

  const handleTest = async () => {
    setActiveTab('tests');
    setTestResults('Aria is probing for logical edge cases...');
    try {
      const tests = await generateUnitTests(state.code, state.language, user.aiName);
      setTestResults(tests || 'No test cases generated.');
    } catch (e) {
      setTestResults('Logic probing failed.');
    }
  };

  const lineCount = state.code.split('\n').length;

  return (
    <div className="h-full flex flex-col md:flex-row bg-[#09090b] overflow-hidden">
      {/* Sidebar Controls */}
      <div className="w-full md:w-80 bg-black/40 border-r border-white/5 flex flex-col shrink-0">
        <div className="p-8 space-y-10">
          <div className="flex flex-col space-y-2">
            <h3 className="text-[10px] font-bold uppercase tracking-[0.5em] text-zinc-600">Dev Engine</h3>
            <div className="flex bg-white/5 p-1 rounded-2xl border border-white/5">
              <button 
                onClick={() => setActiveTab('console')} 
                className={`flex-1 py-2 rounded-xl text-[10px] uppercase font-bold tracking-widest transition-all ${activeTab === 'console' ? 'bg-zinc-800 text-white shadow-lg' : 'text-zinc-600 hover:text-zinc-400'}`}
              >Console</button>
              <button 
                onClick={handleTest} 
                className={`flex-1 py-2 rounded-xl text-[10px] uppercase font-bold tracking-widest transition-all ${activeTab === 'tests' ? 'bg-zinc-800 text-white shadow-lg' : 'text-zinc-600 hover:text-zinc-400'}`}
              >Tests</button>
            </div>
          </div>

          <div className="space-y-4">
            <label className="text-[9px] uppercase font-bold text-zinc-600 tracking-widest block">Environment</label>
            <select 
              className="w-full bg-zinc-900 text-indigo-400 text-[10px] font-bold uppercase tracking-widest px-4 py-3 rounded-2xl border border-white/5 outline-none appearance-none"
              value={state.language}
              onChange={e => onUpdate({ language: e.target.value })}
            >
              {LANGUAGES.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>

          <button 
            onClick={handleRun}
            disabled={state.isCompiling}
            className="w-full py-5 bg-indigo-600 text-white rounded-[1.5rem] text-[10px] font-bold uppercase tracking-[0.4em] hover:bg-indigo-500 disabled:opacity-20 transition-all active:scale-95 shadow-2xl flex items-center justify-center gap-3"
          >
            {state.isCompiling ? (
              <div className="w-3 h-3 border-t-2 border-white rounded-full animate-spin"></div>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"/></svg>
            )}
            {state.isCompiling ? 'Compiling...' : 'Run Logic'}
          </button>

          {lastError && (
            <button 
              onClick={handleRepair}
              disabled={isRepairing}
              className="w-full py-4 border-2 border-dashed border-indigo-500/30 text-indigo-400 rounded-2xl text-[9px] font-bold uppercase tracking-widest hover:border-indigo-500 hover:bg-indigo-500/5 transition-all flex items-center justify-center gap-2"
            >
              {isRepairing ? <div className="w-2 h-2 border-t-2 border-indigo-400 rounded-full animate-spin"></div> : '✨'} 
              {isRepairing ? 'Repairing...' : 'Synthesize Fix'}
            </button>
          )}
        </div>
        
        <div className="flex-1 p-8 pt-0 overflow-y-auto custom-scroll">
          <div className="p-5 bg-white/5 rounded-2xl border border-white/5 space-y-3">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></div>
              <span className="text-[9px] uppercase font-bold text-zinc-500 tracking-widest">Aura Debugging</span>
            </div>
            <p className="text-[10px] text-zinc-500 leading-relaxed font-light italic">
              Aria is monitoring the execution thread for cognitive inconsistencies.
            </p>
          </div>
        </div>
      </div>

      {/* Main Editor Area */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        <div className="flex-1 flex flex-col p-6 md:p-12 lg:p-16 space-y-8 overflow-y-auto custom-scroll">
          <header className="flex flex-col space-y-4">
            <h2 className="text-4xl md:text-6xl font-serif text-white leading-tight tracking-tight">Code Synthesis.</h2>
            <p className="text-zinc-500 max-w-xl text-lg font-light leading-relaxed">Refining logic in an isolated execution environment.</p>
          </header>

          <div className="flex-1 min-h-[400px] flex flex-col gap-6">
            <div className="flex-1 bg-black/60 rounded-[2rem] border border-white/5 p-4 md:p-8 relative group flex overflow-hidden">
              {/* Line Numbers Gutter */}
              <div className="hidden md:flex flex-col text-right pr-4 text-[10px] md:text-xs font-mono text-zinc-800 select-none pt-1">
                {Array.from({ length: lineCount }).map((_, i) => (
                  <div key={i} className="h-[20px]">{i + 1}</div>
                ))}
              </div>
              
              <textarea 
                ref={textareaRef}
                className="flex-1 bg-transparent text-indigo-300 font-mono text-sm outline-none resize-none custom-scroll leading-[20px] whitespace-pre"
                spellCheck={false}
                value={state.code}
                onChange={e => onUpdate({ code: e.target.value })}
                placeholder="# Input logic here..."
              />
              <div className="absolute top-6 right-8 text-[8px] font-bold text-zinc-700 uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">
                Logic Buffer
              </div>
            </div>

            <div className="h-48 md:h-64 bg-[#050507] rounded-[2rem] border border-white/5 flex flex-col overflow-hidden">
               <div className="px-6 py-3 border-b border-white/5 flex justify-between items-center bg-black/20">
                  <span className="text-[9px] font-bold text-zinc-600 uppercase tracking-[0.4em]">
                    {activeTab === 'console' ? 'System Stderr/Stdout' : 'Logic Test Sequence'}
                  </span>
                  <div className="flex space-x-1.5">
                    <div className="w-2 h-2 rounded-full bg-zinc-800"></div>
                    <div className="w-2 h-2 rounded-full bg-zinc-800"></div>
                    <div className="w-2 h-2 rounded-full bg-zinc-800"></div>
                  </div>
               </div>
               <div className="flex-1 p-6 overflow-y-auto custom-scroll font-mono text-xs md:text-sm">
                  {activeTab === 'console' ? (
                    <div className={lastError ? 'text-red-400/80' : 'text-zinc-400'}>
                      {consoleOutput.split('\n').map((line, i) => (
                        <div key={i} className="mb-1 flex">
                          <span className="text-zinc-800 mr-4 opacity-50 shrink-0 select-none w-4">{i + 1}</span>
                          <span className="break-all">{line}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-indigo-300 font-sans font-light leading-relaxed whitespace-pre-wrap">
                      {testResults}
                    </div>
                  )}
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DevLab;