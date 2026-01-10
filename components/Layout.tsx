import React, { useState, useRef, useEffect } from 'react';
import WellnessSector from './WellnessSector';
import WorkspaceSector from './WorkspaceSector';
import DevLab from './DevLab';
import LogicToCode from './LogicToCode';
import InteractionLayer from './InteractionLayer';
import { UserProfile, AppSector, FileItem, ScheduleItem, DevLabState, LogicToCodeState } from '../types';

interface Props {
  user: UserProfile;
  profiles: UserProfile[];
  uploadedFiles: FileItem[];
  onAddFile: (file: FileItem) => void;
  schedules: ScheduleItem[];
  onUpdateSchedules: (schedules: ScheduleItem[]) => void;
  onUpdateProfile: (user: UserProfile) => void;
  onSwitchProfile: (id: string) => void;
  onAddNewProfile: () => void;
  devLabState: DevLabState;
  onUpdateDevLab: (state: Partial<DevLabState>) => void;
  logicToCodeState: LogicToCodeState;
  onUpdateLogicToCode: (state: Partial<LogicToCodeState>) => void;
}

const Layout: React.FC<Props> = ({ 
  user, profiles, uploadedFiles, onAddFile, schedules, 
  onUpdateSchedules, onUpdateProfile, onSwitchProfile, onAddNewProfile,
  devLabState, onUpdateDevLab, logicToCodeState, onUpdateLogicToCode
}) => {
  const [activeSector, setActiveSector] = useState<AppSector>(AppSector.Workspace);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [stagedFile, setStagedFile] = useState<{ data: string, mimeType: string, name: string } | null>(null);
  const [initialInput, setInitialInput] = useState<string | undefined>();
  
  const menuRef = useRef<HTMLDivElement>(null);
  const monthRef = useRef<HTMLInputElement>(null);
  const yearRef = useRef<HTMLInputElement>(null);
  const [editForm, setEditForm] = useState<UserProfile>(user);
  const [dobSegments, setDobSegments] = useState({ day: '', month: '', year: '' });

  useEffect(() => {
    if (user.dob) {
      const [y, m, d] = user.dob.split('-');
      setDobSegments({ day: d || '', month: m || '', year: y || '' });
    }
    setEditForm(user);
  }, [user, isEditingProfile]);

  const triggerChat = (msg?: string, file?: { data: string, mimeType: string, name: string }) => {
    if (file) setStagedFile(file);
    if (msg) setInitialInput(msg);
    setIsChatOpen(true);
  };

  const handleDobSegmentChange = (segment: 'day' | 'month' | 'year', value: string) => {
    const cleanValue = value.replace(/\D/g, '');
    let nextSegments = { ...dobSegments, [segment]: cleanValue };
    if (segment === 'day' && cleanValue.length === 2) monthRef.current?.focus();
    else if (segment === 'month' && cleanValue.length === 2) yearRef.current?.focus();
    setDobSegments(nextSegments);
    if (nextSegments.day && nextSegments.month && nextSegments.year.length === 4) {
      const formatted = `${nextSegments.year}-${nextSegments.month.padStart(2, '0')}-${nextSegments.day.padStart(2, '0')}`;
      setEditForm({ ...editForm, dob: formatted });
    }
  };

  const handleFactoryReset = () => {
    if (confirm("This will erase all profiles, files, and schedules. Are you sure you want to start from the beginning?")) {
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('neelu_')) {
          localStorage.removeItem(key);
        }
      });
      window.location.reload();
    }
  };

  const getSectorColor = () => {
    switch(activeSector) {
      case AppSector.Wellness: return 'bg-amber-100 text-amber-900 border-amber-200 shadow-amber-100';
      case AppSector.DevLab: return 'bg-indigo-600 text-white border-indigo-400 shadow-indigo-900/40';
      case AppSector.LogicToCode: return 'bg-cyan-500 text-white border-cyan-300 shadow-cyan-900/40';
      default: return 'bg-zinc-800 text-white border-zinc-700 shadow-zinc-900/40';
    }
  };

  const currentTheme = activeSector === AppSector.Wellness ? 'bg-[#fdfcfb]' : 'bg-[#09090b]';

  return (
    <div className={`flex flex-col h-screen overflow-hidden view-transition ${currentTheme}`}>
      <nav className="flex items-center justify-between px-4 md:px-10 py-4 md:py-6 z-50 gap-4">
        <div className="flex items-center space-x-2 md:space-x-4 shrink-0">
          <div className={`w-8 h-8 md:w-10 md:h-10 rounded-xl flex items-center justify-center font-serif italic text-lg md:text-xl shadow-sm ${activeSector === AppSector.Wellness ? 'bg-stone-900 text-stone-50' : 'bg-white text-stone-900'}`}>
            {user.aiName.charAt(0)}
          </div>
          <div className="hidden sm:flex flex-col">
            <span className={`text-base md:text-lg font-serif tracking-tight font-medium leading-none ${activeSector === AppSector.Wellness ? 'text-stone-900' : 'text-white'}`}>{user.aiName}</span>
            <span className="text-[8px] md:text-[9px] uppercase tracking-[0.2em] opacity-40 font-bold">Companion</span>
          </div>
        </div>
        
        <div className="flex-1 overflow-hidden relative group max-w-full">
          <div className={`flex items-center p-1 rounded-2xl border overflow-x-auto no-scrollbar scroll-smooth ${activeSector === AppSector.Wellness ? 'bg-stone-100/80 border-stone-200/40' : 'bg-white/5 border-white/10'}`}>
            <button 
              onClick={() => setActiveSector(AppSector.Wellness)}
              className={`px-4 py-2 rounded-xl text-[10px] font-bold tracking-widest uppercase transition-all whitespace-nowrap ${activeSector === AppSector.Wellness ? 'bg-white text-stone-900 shadow-sm' : 'text-zinc-500 hover:text-white'}`}
            >Wellness</button>
            <button 
              onClick={() => setActiveSector(AppSector.Workspace)}
              className={`px-4 py-2 rounded-xl text-[10px] font-bold tracking-widest uppercase transition-all whitespace-nowrap ${activeSector === AppSector.Workspace ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-500 hover:text-white'}`}
            >Workspace</button>
            <button 
              onClick={() => setActiveSector(AppSector.DevLab)}
              className={`px-4 py-2 rounded-xl text-[10px] font-bold tracking-widest uppercase transition-all whitespace-nowrap ${activeSector === AppSector.DevLab ? 'bg-indigo-600 text-white shadow-sm' : 'text-zinc-500 hover:text-white'}`}
            >Dev Lab</button>
            <button 
              onClick={() => setActiveSector(AppSector.LogicToCode)}
              className={`px-4 py-2 rounded-xl text-[10px] font-bold tracking-widest uppercase transition-all whitespace-nowrap ${activeSector === AppSector.LogicToCode ? 'bg-cyan-600 text-white shadow-sm' : 'text-zinc-500 hover:text-white'}`}
            >Logic</button>
          </div>
          <div className="absolute right-0 top-0 bottom-0 w-6 bg-gradient-to-l from-current to-transparent pointer-events-none opacity-10 sm:hidden"></div>
        </div>

        <div className="flex items-center space-x-2 md:space-x-5 relative shrink-0" ref={menuRef}>
          <button onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)} className="w-8 h-8 md:w-10 md:h-10 rounded-xl bg-stone-100 overflow-hidden border border-black/5">
             <img src={user.profilePic || `https://api.dicebear.com/7.x/notionists/svg?seed=${user.name}`} className="w-full h-full object-cover" />
          </button>
          {isProfileMenuOpen && (
            <div className={`absolute top-full right-0 mt-4 w-48 md:w-64 rounded-2xl shadow-2xl border p-4 z-[100] ${activeSector === AppSector.Wellness ? 'bg-white border-stone-100' : 'bg-[#18181b] border-white/5 text-white'}`}>
                <button onClick={() => { setIsEditingProfile(true); setIsProfileMenuOpen(false); }} className="w-full text-left px-3 py-2 rounded-xl text-[10px] md:text-[11px] font-bold uppercase hover:bg-black/5 dark:hover:bg-white/5">Edit Profile</button>
                <button onClick={() => { onAddNewProfile(); setIsProfileMenuOpen(false); }} className="w-full text-left px-3 py-2 rounded-xl text-[10px] md:text-[11px] font-bold uppercase hover:bg-black/5 dark:hover:bg-white/5">Add Profile</button>
                <div className="my-2 border-t border-current opacity-5"></div>
                <button onClick={() => window.location.reload()} className="w-full text-left px-3 py-2 rounded-xl text-[10px] md:text-[11px] font-bold uppercase hover:bg-black/5 dark:hover:bg-white/5 flex items-center justify-between">
                  Reload App
                  <span className="opacity-40">↺</span>
                </button>
                <button onClick={handleFactoryReset} className="w-full text-left px-3 py-2 rounded-xl text-[10px] md:text-[11px] font-bold uppercase text-red-400 hover:bg-red-400/10 transition-colors flex items-center justify-between">
                  Reset & Restart
                  <span className="opacity-40 text-xs">⚠️</span>
                </button>
            </div>
          )}
        </div>
      </nav>

      <main className="flex-1 flex overflow-hidden relative">
        <div className={`view-transition h-full overflow-hidden ${isChatOpen ? 'w-full lg:w-[60%]' : 'w-full'}`}>
          {activeSector === AppSector.Wellness && (
            <WellnessSector 
              onTriggerChat={triggerChat} 
              schedules={schedules.filter(s => s.sector === AppSector.Wellness)}
              onUpdateSchedules={(tasks) => onUpdateSchedules([...schedules.filter(s => s.sector !== AppSector.Wellness), ...tasks])}
            />
          )}
          {activeSector === AppSector.Workspace && (
            <WorkspaceSector 
              onTriggerChat={triggerChat} 
              onLinkFile={(f) => { setStagedFile(f); setIsChatOpen(true); }}
              uploadedFiles={uploadedFiles} 
              onAddFile={onAddFile}
              schedules={schedules.filter(s => s.sector === AppSector.Workspace)}
              onUpdateSchedules={(tasks) => onUpdateSchedules([...schedules.filter(s => s.sector !== AppSector.Workspace), ...tasks])}
            />
          )}
          {activeSector === AppSector.DevLab && (
            <DevLab 
              user={user}
              state={devLabState}
              onUpdate={onUpdateDevLab}
              onTriggerChat={triggerChat}
            />
          )}
          {activeSector === AppSector.LogicToCode && (
            <LogicToCode 
              user={user}
              state={logicToCodeState}
              onUpdate={onUpdateLogicToCode}
              onNavigateToDevLab={(code, lang) => {
                onUpdateDevLab({ code, language: lang });
                setActiveSector(AppSector.DevLab);
              }}
            />
          )}
        </div>

        {isChatOpen && (
          <div className="w-full lg:w-[40%] absolute lg:relative inset-0 z-[60] lg:z-auto">
            <InteractionLayer 
              activeSector={activeSector} 
              user={user} 
              onClose={() => setIsChatOpen(false)} 
              initialInput={initialInput}
              stagedFile={stagedFile}
              onClearStagedFile={() => setStagedFile(null)}
              onNavigate={(s) => setActiveSector(s)}
            />
          </div>
        )}

        {!isChatOpen && (
          <button 
            onClick={() => triggerChat(activeSector === AppSector.Wellness ? "I'm ready for a reflection." : "Let's analyze this workspace.")}
            className={`fixed bottom-6 right-6 md:bottom-8 md:right-8 z-[100] w-14 h-14 md:w-16 md:h-16 rounded-full flex items-center justify-center border-2 transition-all duration-500 hover:scale-110 active:scale-90 animate-pulse ${getSectorColor()}`}
          >
            <div className="absolute inset-0 rounded-full animate-ping opacity-20 bg-current"></div>
            <span className="text-xl md:text-2xl">✨</span>
            <span className="absolute -top-10 right-0 bg-black/80 text-white text-[8px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full whitespace-nowrap border border-white/10 shadow-xl opacity-0 hover:opacity-100 transition-opacity pointer-events-none">Summon {user.aiName}</span>
          </button>
        )}
      </main>

      {isEditingProfile && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className={`w-full max-w-xl rounded-[2rem] md:rounded-[3rem] p-8 md:p-16 space-y-8 md:space-y-12 overflow-y-auto max-h-[90vh] ${activeSector === AppSector.Wellness ? 'bg-white' : 'bg-[#18181b] text-white'}`}>
             <h2 className="text-3xl md:text-4xl font-serif">Identity Settings</h2>
             <div className="space-y-6">
                <div>
                  <label className="text-[9px] uppercase font-bold opacity-30 tracking-widest block mb-2">Display Name</label>
                  <input className="w-full bg-transparent border-b text-xl md:text-2xl font-serif outline-none py-2" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} />
                </div>
                <div>
                  <label className="text-[9px] uppercase font-bold opacity-30 tracking-widest block mb-2">Date of Birth</label>
                  <div className="flex space-x-2">
                    <input maxLength={2} className="w-12 p-2 bg-transparent border rounded-xl text-center" value={dobSegments.day} onChange={e => handleDobSegmentChange('day', e.target.value)} placeholder="DD" />
                    <input ref={monthRef} maxLength={2} className="w-12 p-2 bg-transparent border rounded-xl text-center" value={dobSegments.month} onChange={e => handleDobSegmentChange('month', e.target.value)} placeholder="MM" />
                    <input ref={yearRef} maxLength={4} className="w-20 p-2 bg-transparent border rounded-xl text-center" value={dobSegments.year} onChange={e => handleDobSegmentChange('year', e.target.value)} placeholder="YYYY" />
                  </div>
                </div>
                <div>
                  <label className="text-[9px] uppercase font-bold opacity-30 tracking-widest block mb-2">AI Companion Name</label>
                  <input className="w-full bg-transparent border-b italic text-xl py-2" value={editForm.aiName} onChange={e => setEditForm({...editForm, aiName: e.target.value})} />
                </div>
             </div>
             <div className="flex flex-col sm:flex-row gap-4">
                <button onClick={() => setIsEditingProfile(false)} className="flex-1 py-4 border rounded-2xl uppercase text-[10px] font-bold tracking-widest">Cancel</button>
                <button onClick={() => { onUpdateProfile(editForm); setIsEditingProfile(false); }} className="flex-[2] py-4 bg-indigo-600 text-white rounded-2xl uppercase text-[10px] font-bold tracking-widest">Save Changes</button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;