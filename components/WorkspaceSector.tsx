import React, { useState, useRef, useEffect } from 'react';
import { FileItem, ScheduleItem, AppSector } from '../types';

interface Props {
  onTriggerChat: (context?: string, file?: { data: string, mimeType: string, name: string }) => void;
  onLinkFile: (file: { data: string, mimeType: string, name: string }) => void;
  uploadedFiles: FileItem[];
  onAddFile: (file: FileItem) => void;
  schedules: ScheduleItem[];
  onUpdateSchedules: (tasks: ScheduleItem[]) => void;
}

const WorkspaceSector: React.FC<Props> = ({ onTriggerChat, onLinkFile, uploadedFiles, onAddFile, schedules, onUpdateSchedules }) => {
  const [activeTab, setActiveTab] = useState<'files' | 'schedule'>('files');
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['semester_2', 'internal_drive']));
  const [searchTerm, setSearchTerm] = useState('');
  const [isEditingSchedule, setIsEditingSchedule] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const staticFiles: FileItem[] = [
    {
      id: "semester_2",
      name: "Semester 2",
      type: "folder",
      children: [
        {
          id: "biology",
          name: "Neurobiology",
          type: "folder",
          children: [
            { id: "d1", name: "Synaptic_Flow.pdf", type: "file", content: "data:application/pdf;base64,JVBERi0xLjQKJ..." },
          ]
        }
      ]
    }
  ];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file: File) => {
      const reader = new FileReader();
      
      // Determine a cleaner mimeType, especially for text files
      let mimeType = file.type || 'application/octet-stream';
      if (file.name.endsWith('.txt')) mimeType = 'text/plain';
      if (file.name.endsWith('.md')) mimeType = 'text/markdown';
      if (file.name.endsWith('.csv')) mimeType = 'text/csv';

      reader.onload = (event) => {
        onAddFile({ 
          id: Math.random().toString(36).substr(2, 9), 
          name: file.name, 
          type: 'file', 
          content: event.target?.result as string,
        });
      };
      reader.readAsDataURL(file);
    });
  };

  const addTask = () => {
    const newTask: ScheduleItem = {
      id: Math.random().toString(36).substr(2, 9),
      title: 'New Study Phase',
      time: '09:00',
      sector: AppSector.Workspace,
      completed: false,
      repeat: true,
      category: 'Academic'
    };
    onUpdateSchedules([...schedules, newTask]);
    setIsEditingSchedule(true);
  };

  const updateTaskField = (id: string, field: keyof ScheduleItem, value: any) => {
    onUpdateSchedules(schedules.map(t => t.id === id ? { ...t, [field]: value } : t));
  };

  const deleteTask = (id: string) => {
    onUpdateSchedules(schedules.filter(t => t.id !== id));
  };

  const sortedSchedules = [...schedules].sort((a, b) => a.time.localeCompare(b.time));

  /**
   * Dynamically determines the MIME type from a file name or Data URL.
   */
  const getFileMimeType = (item: FileItem) => {
    if (item.content?.startsWith('data:')) {
      const match = item.content.match(/data:(.*?);/);
      if (match) return match[1];
    }
    const name = item.name.toLowerCase();
    if (name.endsWith('.pdf')) return 'application/pdf';
    if (name.endsWith('.png')) return 'image/png';
    if (name.endsWith('.webp')) return 'image/webp';
    if (name.endsWith('.txt')) return 'text/plain';
    if (name.endsWith('.md')) return 'text/markdown';
    if (name.endsWith('.json')) return 'application/json';
    return 'image/jpeg';
  };

  const renderItem = (item: FileItem, depth = 0) => {
    const isExpanded = expandedFolders.has(item.id) || searchTerm.length > 0;
    const isFolder = item.type === 'folder';
    return (
      <div key={item.id} className="select-none">
        <div 
          className={`group flex items-center justify-between py-2 px-3 rounded-xl hover:bg-white/5 transition-all cursor-pointer ${depth > 0 ? 'ml-2' : ''}`}
          onClick={() => isFolder ? setExpandedFolders(prev => {
            const n = new Set(prev);
            if (n.has(item.id)) n.delete(item.id); else n.add(item.id);
            return n;
          }) : onTriggerChat(`Analyze ${item.name}`, { 
            data: item.content || '', 
            mimeType: getFileMimeType(item), 
            name: item.name 
          })}
        >
          <div className="flex items-center space-x-2.5 overflow-hidden">
            <span className="text-white/20 shrink-0">{isFolder ? (isExpanded ? '▾' : '▸') : '📄'}</span>
            <span className={`text-[13px] truncate tracking-tight ${isFolder ? 'font-medium text-zinc-300' : 'text-zinc-500 font-light'}`}>{item.name}</span>
          </div>
          <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-all">
            {isFolder ? (
              <button 
                onClick={(e) => { e.stopPropagation(); onTriggerChat(`I want to discuss the contents of the folder: ${item.name}`); }}
                className="text-[8px] bg-indigo-500/20 text-indigo-400 px-2 py-0.5 rounded-full font-black uppercase tracking-widest hover:bg-indigo-500 hover:text-white transition-all"
              >
                Summon ✨
              </button>
            ) : (
              <button onClick={(e) => { e.stopPropagation(); onLinkFile({ 
                data: item.content || '', 
                mimeType: getFileMimeType(item), 
                name: item.name 
              }); }} className="p-1 hover:text-indigo-400 text-zinc-600">
                📎
              </button>
            )}
          </div>
        </div>
        {isFolder && isExpanded && (
          <div className="ml-3 mt-0.5 border-l border-white/[0.05]">
            {item.children?.map(child => renderItem(child, depth + 1))}
            {item.id === 'internal_drive' && uploadedFiles.map(file => renderItem(file, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col md:flex-row bg-[#09090b] overflow-hidden relative">
      <button 
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        className="md:hidden absolute top-4 left-4 z-[70] p-2 bg-zinc-800 rounded-lg text-white/60 hover:text-white transition-all shadow-lg"
      >
        {isSidebarOpen ? '✕' : '📂'}
      </button>

      {isSidebarOpen && (
        <div className="md:hidden fixed inset-0 bg-black/60 z-[65] backdrop-blur-sm" onClick={() => setIsSidebarOpen(false)}></div>
      )}

      <div className={`
        fixed inset-y-0 left-0 w-72 bg-black/90 md:bg-black/40 border-r border-white/5 flex flex-col shrink-0 z-[66] transition-transform duration-300 ease-in-out md:static md:translate-x-0
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-8 pt-20 md:pt-8 flex flex-col space-y-10">
          <div className="flex items-center justify-between">
            <h3 className="text-[10px] font-bold uppercase tracking-[0.5em] text-zinc-600">Scholar Engine</h3>
          </div>
          <div className="flex bg-white/5 p-1 rounded-2xl border border-white/5">
            <button onClick={() => setActiveTab('files')} className={`flex-1 py-2 rounded-xl text-[10px] uppercase font-bold tracking-widest transition-all ${activeTab === 'files' ? 'bg-zinc-800 text-white shadow-lg' : 'text-zinc-600 hover:text-zinc-400'}`}>Archive</button>
            <button onClick={() => setActiveTab('schedule')} className={`flex-1 py-2 rounded-xl text-[10px] uppercase font-bold tracking-widest transition-all ${activeTab === 'schedule' ? 'bg-zinc-800 text-white shadow-lg' : 'text-zinc-600 hover:text-zinc-400'}`}>Timeline</button>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto px-5 pb-10 workspace-theme custom-scroll">
          {activeTab === 'files' ? (
            <div className="space-y-1">
              {staticFiles.map(item => renderItem(item))}
              {renderItem({ id: 'internal_drive', name: 'Internal Drive', type: 'folder' })}
            </div>
          ) : (
            <div className="space-y-4">
              {sortedSchedules.map(task => (
                <div key={task.id} className="p-4 bg-white/[0.03] rounded-2xl border border-white/5 space-y-3 hover:border-indigo-500/20 transition-all">
                  <div className="flex justify-between items-start">
                    <span className="text-[11px] font-black text-indigo-400 uppercase tracking-widest">{task.time}</span>
                    <button onClick={() => updateTaskField(task.id, 'completed', !task.completed)} className={`w-5 h-5 rounded-lg border-2 transition-all flex items-center justify-center ${task.completed ? 'bg-indigo-600 border-indigo-600' : 'border-zinc-800'}`}>
                      {task.completed && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>}
                    </button>
                  </div>
                  <div className="space-y-1">
                    <p className={`text-[13px] font-medium leading-tight ${task.completed ? 'text-zinc-600 line-through' : 'text-zinc-200'}`}>{task.title}</p>
                    <span className="text-[8px] uppercase tracking-widest text-zinc-700">{task.category}</span>
                  </div>
                </div>
              ))}
              <button onClick={addTask} className="w-full py-4 border-2 border-dashed border-zinc-900 rounded-2xl text-[10px] uppercase font-bold tracking-[0.3em] text-zinc-700 hover:text-indigo-400 hover:border-indigo-500/30 transition-all">+ New Sequence</button>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-y-auto p-8 md:p-12 lg:p-20 space-y-12 md:space-y-16 workspace-theme custom-scroll relative">
        {activeTab === 'files' ? (
          <>
            <header className="space-y-4 md:space-y-6">
              <h2 className="text-4xl md:text-7xl font-serif text-white leading-tight tracking-tight">Synthesis Hub.</h2>
              <p className="text-zinc-500 max-w-xl text-lg md:text-xl font-light leading-relaxed">Cross-referencing logic across your academic archive.</p>
            </header>
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="h-60 md:h-80 border-2 border-dashed border-white/5 rounded-[2rem] md:rounded-[4rem] flex flex-col items-center justify-center hover:bg-white/[0.02] hover:border-indigo-500/20 transition-all cursor-pointer group"
            >
              <input type="file" ref={fileInputRef} className="hidden" multiple onChange={handleFileUpload} />
              <div className="w-12 h-12 md:w-16 md:h-16 bg-white/5 rounded-full flex items-center justify-center mb-4 md:mb-6 group-hover:scale-110 transition-transform">
                 <svg className="w-6 h-6 md:w-8 md:h-8 text-zinc-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/></svg>
              </div>
              <p className="text-[10px] md:text-[12px] font-bold text-zinc-600 uppercase tracking-[0.6em] group-hover:text-zinc-400 text-center px-4">Ingest Knowledge Units</p>
            </div>
          </>
        ) : (
          <div className="space-y-8 md:space-y-12 pb-24">
            <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 md:gap-8">
              <div className="space-y-4 md:space-y-6">
                <h2 className="text-4xl md:text-7xl font-serif text-white leading-tight">Timeline Logic.</h2>
                <p className="text-zinc-500 text-lg md:text-xl font-light max-w-lg">Sequential milestones for peak cognitive output.</p>
              </div>
              <button 
                onClick={() => setIsEditingSchedule(!isEditingSchedule)} 
                className={`w-full md:w-auto px-6 md:px-8 py-3 md:py-4 rounded-2xl md:rounded-3xl text-[10px] md:text-[12px] font-bold uppercase tracking-widest transition-all shadow-2xl ${isEditingSchedule ? 'bg-indigo-600 text-white' : 'bg-white/5 border border-white/10 text-zinc-400 hover:text-white'}`}
              >
                {isEditingSchedule ? 'Affirm Flow' : 'Redesign Sequence'}
              </button>
            </header>

            <div className="grid grid-cols-1 gap-4 md:gap-6 relative">
              <div className="absolute left-[39px] top-10 bottom-10 w-[1px] bg-white/[0.03] hidden sm:block"></div>

              {sortedSchedules.map((task, idx) => (
                <div key={task.id} className={`dark-glass p-5 md:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between group relative transition-all duration-700 gap-4 ${task.completed && !isEditingSchedule ? 'opacity-30' : 'hover:translate-x-1 md:hover:translate-x-2'}`}>
                  <div className="flex-1 flex items-center space-x-6 md:space-x-10 w-full">
                    <div className={`w-10 h-10 md:w-14 md:h-14 rounded-xl md:rounded-3xl flex items-center justify-center font-black text-[10px] md:text-[12px] shrink-0 z-10 ${task.completed ? 'bg-indigo-600 text-white shadow-[0_0_20px_rgba(79,70,229,0.4)]' : 'bg-white/5 text-zinc-700 border border-white/10'}`}>
                      {idx + 1}
                    </div>
                    
                    {isEditingSchedule ? (
                      <div className="flex-1 flex flex-col md:flex-row items-center gap-3 md:gap-6 w-full">
                        <input type="time" className="w-full md:w-auto bg-white/5 text-indigo-400 font-bold outline-none px-4 py-2 rounded-xl border border-white/5" value={task.time} onChange={e => updateTaskField(task.id, 'time', e.target.value)} />
                        <input className="w-full md:flex-1 bg-transparent text-white text-lg md:text-2xl font-medium border-b border-white/10 outline-none pb-1 focus:border-indigo-500 transition-colors" value={task.title} onChange={e => updateTaskField(task.id, 'title', e.target.value)} />
                        <select 
                          className="w-full md:w-auto bg-zinc-900 text-[9px] uppercase font-bold text-zinc-400 px-3 py-2 md:px-4 md:py-3 rounded-xl md:rounded-2xl border border-white/5 outline-none" 
                          value={task.category} 
                          onChange={e => updateTaskField(task.id, 'category', e.target.value)}
                        >
                          <option>Academic</option>
                          <option>College</option>
                          <option>Personal Growth</option>
                        </select>
                        <button onClick={() => deleteTask(task.id)} className="p-3 text-red-500/30 hover:text-red-500 transition-colors self-end md:self-auto">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center space-x-3 md:space-x-4">
                           <h4 className={`text-xl md:text-3xl font-serif truncate ${task.completed ? 'text-zinc-600' : 'text-white'}`}>{task.title}</h4>
                           <span className="text-[9px] md:text-[10px] font-black text-indigo-400/50 uppercase tracking-[0.3em] shrink-0">{task.time}</span>
                        </div>
                        <span className="text-[8px] md:text-[9px] font-bold uppercase tracking-[0.4em] text-zinc-700 mt-1 md:mt-2">{task.category}</span>
                      </div>
                    )}
                  </div>

                  {!isEditingSchedule && (
                    <button 
                      onClick={() => updateTaskField(task.id, 'completed', !task.completed)} 
                      className={`w-12 h-12 md:w-16 md:h-16 rounded-2xl md:rounded-[2rem] flex items-center justify-center transition-all shrink-0 self-end sm:self-auto ${task.completed ? 'bg-indigo-600 text-white' : 'bg-white/5 text-zinc-700 hover:text-white border border-white/5'}`}
                    >
                       {task.completed ? <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg> : <div className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-zinc-800"></div>}
                    </button>
                  )}
                </div>
              ))}
              
              {sortedSchedules.length === 0 && (
                <div className="py-20 md:py-32 text-center border-2 border-dashed border-white/5 rounded-[2rem] md:rounded-[4rem] bg-white/[0.01] px-6">
                  <p className="text-zinc-700 font-serif italic text-xl md:text-2xl">The temporal void awaits your command.</p>
                  <button onClick={addTask} className="mt-8 text-[9px] md:text-[11px] font-bold uppercase tracking-[0.5em] text-white bg-indigo-600 px-8 md:px-10 py-4 md:py-5 rounded-[2rem] shadow-2xl hover:scale-105 active:scale-95 transition-all">Create Milestone</button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WorkspaceSector;