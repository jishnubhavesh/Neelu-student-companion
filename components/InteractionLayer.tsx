import React, { useState, useRef, useEffect } from 'react';
import { UserProfile, AppSector, ChatMessage } from '../types';
import { generateAIResponse, generateEducationalVideo } from '../services/gemini';

interface Props {
  activeSector: AppSector;
  user: UserProfile;
  onClose: () => void;
  initialInput?: string;
  stagedFile?: { data: string, mimeType: string, name: string } | null;
  onClearStagedFile: () => void;
  onNavigate: (sector: AppSector) => void;
}

const InteractionLayer: React.FC<Props> = ({ activeSector, user, onClose, initialInput, stagedFile, onClearStagedFile, onNavigate }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [activeMultimodal, setActiveMultimodal] = useState<{ type: 'flowchart' | 'video'; content: string; status?: string } | null>(null);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const isWellness = activeSector === AppSector.Wellness;

  useEffect(() => {
    if (initialInput) {
      handleSend(initialInput, stagedFile || undefined);
    }
  }, [initialInput]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    if (messages.length > 0) {
      setTimeout(() => (window as any).mermaid?.run(), 100);
    }
  }, [messages]);

  const toggleVoiceMode = () => {
    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (!SpeechRecognition) return;

    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (e: any) => setInput(Array.from(e.results).map((r: any) => (r as any)[0].transcript).join(''));
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleSend = async (customInput?: string, fileToAttach?: { data: string, mimeType: string, name: string } | null) => {
    const textToSend = customInput || input;
    if (!textToSend.trim() && !fileToAttach) return;
    if (isLoading) return;

    const targetFile = fileToAttach || stagedFile;
    setMessages(prev => [...prev, { 
      role: 'user', 
      text: textToSend, 
      metadata: targetFile ? { fileName: targetFile.name } : undefined 
    }]);
    
    if (!customInput) setInput('');
    onClearStagedFile();
    setIsLoading(true);

    try {
      // Logic for handling raw text ingestion fallback via labels
      let refinedPrompt = textToSend;
      if (textToSend.includes('APP DATA START')) {
        refinedPrompt = `${textToSend}\n\n[SYSTEM_NOTE: User has manually provided Primary Document content via labels.]`;
      } else if (targetFile) {
        refinedPrompt = `${textToSend}\n\n[FILE_CONTEXT: Please apply the sequential analysis protocol to this document. Start with 'App Details' summary.]`;
      }

      const result = await generateAIResponse(
        refinedPrompt || "Analyze context.", 
        activeSector, 
        user.aiName,
        targetFile ? { data: targetFile.data, mimeType: targetFile.mimeType } : undefined
      );
      const responseText = result.text;

      if (responseText.includes('[NAV:WELLNESS]')) onNavigate(AppSector.Wellness);
      if (responseText.includes('[NAV:WORKSPACE]')) onNavigate(AppSector.Workspace);

      const cleanedText = responseText.replace(/\[NAV:.*?\]/g, '').replace(/\[VIDEO_DESC:.*?\]/g, '').trim();

      setMessages(prev => [...prev, { 
        role: 'model', 
        text: cleanedText,
        metadata: { grounding: result.grounding }
      }]);

      if (responseText.includes('[VIDEO_DESC]')) {
        const desc = responseText.split('[VIDEO_DESC]')[1].split('\n')[0].trim();
        setActiveMultimodal({ type: 'video', content: '', status: 'Generating visual logic...' });
        generateEducationalVideo(desc, (status) => {
          setActiveMultimodal(prev => prev?.type === 'video' ? { ...prev, status } : prev);
        }).then(videoUrl => {
          if (videoUrl) setActiveMultimodal({ type: 'video', content: videoUrl });
          else setActiveMultimodal(null);
        }).catch(() => setActiveMultimodal(null));
      }

    } catch (e) {
      setMessages(prev => [...prev, { role: 'model', text: e instanceof Error ? e.message : "Connection issues. Please try again." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`h-full flex flex-col relative ${isWellness ? 'bg-white' : 'bg-[#121214] border-l border-white/5 shadow-2xl'}`}>
      <header className={`px-6 md:px-8 py-4 md:py-6 flex items-center justify-between border-b ${isWellness ? 'border-stone-50' : 'border-white/5'}`}>
        <div className="flex flex-col">
          <span className={`text-[9px] md:text-[10px] font-bold uppercase tracking-widest ${isWellness ? 'text-stone-300' : 'text-zinc-600'}`}>
            Documentation Engine
          </span>
          <span className={`text-[11px] font-medium ${isWellness ? 'text-stone-900' : 'text-white'}`}>
            {user.aiName} - Specialist Mode
          </span>
        </div>
        <button onClick={onClose} className="opacity-40 hover:opacity-100 transition-opacity p-2">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-6 md:px-8 py-6 md:py-10 space-y-8 md:space-y-10 custom-scroll">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-6 opacity-40">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${isWellness ? 'bg-stone-100 text-stone-900' : 'bg-white/5 text-white'}`}>✨</div>
            <div className="space-y-2">
              <p className="font-serif italic text-lg">{user.aiName} is active.</p>
              <p className="text-[10px] uppercase tracking-widest opacity-60">Ready for App Documentation & Persistence</p>
            </div>
          </div>
        )}
        
        {messages.map((msg, i) => (
          <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} fade-in-up`}>
            {msg.metadata?.fileName && (
              <span className="text-[7px] md:text-[8px] uppercase tracking-widest text-indigo-400 mb-1.5 mr-2 font-bold opacity-60 flex items-center">
                <svg className="w-2 h-2 md:w-2.5 md:h-2.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                {msg.metadata.fileName}
              </span>
            )}
            <div className={`max-w-[95%] sm:max-w-[90%] px-4 md:px-6 py-3 md:py-4 rounded-2xl text-sm leading-relaxed shadow-sm ${
              msg.role === 'user' 
                ? (isWellness ? 'bg-stone-900 text-white' : 'bg-indigo-600 text-white') 
                : (isWellness ? 'bg-stone-50 text-stone-800' : 'bg-white/5 text-zinc-300')
            }`}>
              {msg.text.split(/```mermaid([\s\S]*?)```/g).map((part, idx) => (
                idx % 2 === 1 
                ? <div key={idx} className="mermaid my-4 bg-white/10 rounded-xl p-4 overflow-x-auto no-scrollbar">{part.trim()}</div>
                : <div key={idx} className="whitespace-pre-wrap font-light break-words">{part}</div>
              ))}
              
              {msg.metadata?.grounding && (
                <div className="mt-4 pt-4 border-t border-white/5 flex flex-wrap gap-2">
                  {msg.metadata.grounding.map((chunk: any, ci: number) => chunk.web && (
                    <a key={ci} href={chunk.web.uri} target="_blank" className="text-[7px] md:text-[8px] font-bold uppercase tracking-widest bg-white/10 px-2 py-1 rounded-md hover:bg-white/20 transition-all">
                      {chunk.web.title || 'Source'}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex space-x-1 p-4 opacity-20">
            <div className="w-1 h-1 md:w-1.5 md:h-1.5 bg-current rounded-full animate-bounce"></div>
            <div className="w-1 h-1 md:w-1.5 md:h-1.5 bg-current rounded-full animate-bounce [animation-delay:-0.1s]"></div>
            <div className="w-1 h-1 md:w-1.5 md:h-1.5 bg-current rounded-full animate-bounce [animation-delay:-0.2s]"></div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {activeMultimodal && (
        <div className="h-[60%] lg:h-1/2 bg-black border-t border-white/10 flex flex-col absolute bottom-0 inset-x-0 z-[70] fade-in-up shadow-2xl">
           <div className="p-3 md:p-4 flex justify-between text-[8px] md:text-[9px] font-bold text-zinc-600 uppercase tracking-widest border-b border-white/5">
              Visual Logic Explanation
              <button onClick={() => setActiveMultimodal(null)} className="hover:text-white transition-colors">Close</button>
           </div>
           <div className="flex-1 flex items-center justify-center p-4 md:p-6 overflow-hidden">
              {activeMultimodal.content ? (
                <video src={activeMultimodal.content} controls autoPlay className="w-full h-full object-contain rounded-xl md:rounded-2xl" />
              ) : (
                <div className="flex flex-col items-center space-y-3 md:space-y-4">
                  <div className="w-6 h-6 md:w-8 md:h-8 border-t-2 border-indigo-500 rounded-full animate-spin"></div>
                  <p className="text-zinc-500 text-[9px] md:text-[10px] uppercase tracking-widest font-bold">{activeMultimodal.status}</p>
                </div>
              )}
           </div>
        </div>
      )}

      <div className={`px-6 md:px-8 py-6 md:py-8 border-t ${isWellness ? 'border-stone-50 bg-stone-50/20' : 'border-white/5 bg-black/40'}`}>
        <div className="mb-4 flex flex-col space-y-2">
          {stagedFile && (
            <div className="flex items-center justify-between p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 fade-in-up">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-indigo-500/20 rounded-lg shrink-0">
                  <svg className="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-[9px] text-indigo-400 font-bold uppercase tracking-widest flex items-center gap-1.5">
                    Ready for Analysis
                    <span className="w-1 h-1 bg-indigo-400 rounded-full animate-pulse"></span>
                  </span>
                  <span className={`text-xs truncate max-w-[120px] md:max-w-[200px] ${isWellness ? 'text-stone-900' : 'text-white'}`}>{stagedFile.name}</span>
                </div>
              </div>
              <button onClick={onClearStagedFile} className="p-2 hover:bg-white/10 rounded-lg transition-colors text-zinc-500 shrink-0">
                 <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
          )}
          
          <div className={`px-3 py-1.5 rounded-lg flex items-center space-x-2 border ${isWellness ? 'bg-stone-50 border-stone-200' : 'bg-white/[0.02] border-white/5'}`}>
            <span className="text-[7px] md:text-[8px] font-bold uppercase tracking-widest text-zinc-500">Pro Tip:</span>
            <span className="text-[7px] md:text-[8px] text-zinc-500/80">Paste text with <b>APP DATA START</b> and <b>APP DATA END</b> labels for manual ingestion.</span>
          </div>
        </div>

        <div className="relative flex items-center space-x-3 md:space-x-4">
          <div className="flex-1 relative">
            <input 
              placeholder={isListening ? "Listening..." : `Message ${user.aiName}...`}
              className={`w-full pl-5 pr-10 py-3 md:py-4 rounded-xl border-none text-sm outline-none transition-all font-light ${
                isWellness ? 'bg-stone-100 text-stone-900 shadow-inner' : 'bg-white/5 text-white shadow-inner'
              }`}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
            />
            <button 
              onClick={() => handleSend()}
              disabled={(!input.trim() && !stagedFile) || isLoading}
              className={`absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg transition-all active:scale-90 ${isWellness ? 'text-stone-900' : 'text-white'}`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 5l7 7-7 7M5 5l7 7-7 7" /></svg>
            </button>
          </div>
          
          <button 
            onClick={toggleVoiceMode}
            className={`p-3 md:p-4 rounded-xl transition-all shadow-sm shrink-0 ${isListening ? 'bg-red-500 text-white animate-pulse' : (isWellness ? 'bg-stone-100 text-stone-400 hover:text-stone-900' : 'bg-white/5 text-zinc-500 hover:text-white')}`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default InteractionLayer;