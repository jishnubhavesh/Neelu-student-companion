
import React, { useState } from 'react';
import { ScheduleItem, AppSector } from '../types';

interface Props {
  onTriggerChat: (initialMsg?: string) => void;
  schedules: ScheduleItem[];
  onUpdateSchedules: (tasks: ScheduleItem[]) => void;
}

const WellnessSector: React.FC<Props> = ({ onTriggerChat, schedules, onUpdateSchedules }) => {
  const [isEditing, setIsEditing] = useState(false);

  const toggleTask = (id: string) => {
    const next = schedules.map(t => {
      if (t.id === id) {
        if (!t.completed && t.checkIn) onTriggerChat(t.checkIn);
        return { ...t, completed: !t.completed };
      }
      return t;
    });
    onUpdateSchedules(next);
  };

  const addTask = () => {
    const newTask: ScheduleItem = {
      id: Math.random().toString(36).substr(2, 9),
      title: 'New Wellness Ritual',
      time: '07:00',
      sector: AppSector.Wellness,
      completed: false,
      repeat: true,
      checkIn: "How did this moment feel for you?"
    };
    onUpdateSchedules([...schedules, newTask]);
    setIsEditing(true);
  };

  const updateTaskField = (id: string, field: keyof ScheduleItem, value: any) => {
    onUpdateSchedules(schedules.map(t => t.id === id ? { ...t, [field]: value } : t));
  };

  const deleteTask = (id: string) => {
    onUpdateSchedules(schedules.filter(t => t.id !== id));
  };

  const sortedSchedules = [...schedules].sort((a, b) => a.time.localeCompare(b.time));

  return (
    <div className="h-full px-6 md:px-12 lg:px-20 py-8 md:py-16 space-y-12 md:space-y-16 overflow-y-auto fade-in-up custom-scroll bg-[#fdfcfb]">
      <header className="space-y-4 md:space-y-6 max-w-2xl">
        <h2 className="text-4xl md:text-6xl font-serif text-stone-900 leading-tight">Quiet the world.<br/><span className="italic font-light opacity-30">Nurture the self.</span></h2>
        <p className="text-stone-400 font-light text-base md:text-lg leading-relaxed">Your well-being is the foundation of your growth. Define the sequences that sustain you.</p>
      </header>

      <div className="space-y-6 md:space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-stone-100 pb-6 gap-4">
          <div className="flex flex-col">
            <h3 className="text-[9px] md:text-[10px] font-bold uppercase tracking-[0.4em] text-stone-300">Daily Ritual Sequence</h3>
            <span className="text-xs text-stone-400 mt-1">Repeat daily until adjusted.</span>
          </div>
          <div className="flex space-x-3">
            <button 
              onClick={() => setIsEditing(!isEditing)}
              className={`flex-1 sm:flex-none text-[9px] md:text-[10px] uppercase font-bold tracking-widest px-4 md:px-6 py-2.5 md:py-3 rounded-2xl transition-all shadow-sm ${isEditing ? 'bg-stone-900 text-white' : 'bg-white text-stone-900 border border-stone-100'}`}
            >
              {isEditing ? 'Affirm Design' : 'Edit Timeline'}
            </button>
            <button 
              onClick={addTask} 
              className="w-10 h-10 md:w-12 md:h-12 bg-stone-900 text-white rounded-2xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-xl"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" /></svg>
            </button>
          </div>
        </div>

        <div className="space-y-4 relative">
          {sortedSchedules.length > 0 && <div className="absolute left-[20px] md:left-[23px] top-6 bottom-6 w-[1px] bg-stone-100 hidden sm:block"></div>}

          {sortedSchedules.map((task, index) => (
            <div 
              key={task.id} 
              className={`relative flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-8 p-5 md:p-6 rounded-[1.5rem] md:rounded-[2rem] transition-all duration-500 ${
                task.completed && !isEditing ? 'opacity-40 grayscale-[0.5]' : 'bg-white shadow-ambient border border-stone-50 hover:shadow-xl'
              }`}
            >
              <div className={`w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl flex items-center justify-center z-10 shrink-0 ${task.completed ? 'bg-stone-900 text-white' : 'bg-stone-50 text-stone-400 border border-stone-100'}`}>
                {isEditing ? (
                   <span className="text-[10px] font-bold">{index + 1}</span>
                ) : (
                   task.completed ? <svg className="w-4 h-4 md:w-5 md:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg> : <span className="text-[10px] font-bold">{index + 1}</span>
                )}
              </div>

              <div className="flex-1 min-w-0 w-full">
                {isEditing ? (
                  <div className="space-y-3 md:space-y-4">
                    <input 
                      className="w-full text-lg md:text-xl font-serif text-stone-900 border-b border-stone-100 outline-none pb-1 bg-transparent focus:border-stone-900 transition-colors"
                      value={task.title}
                      placeholder="Ritual Name..."
                      onChange={e => updateTaskField(task.id, 'title', e.target.value)}
                    />
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <div className="flex items-center space-x-2">
                        <span className="text-[8px] md:text-[9px] uppercase font-bold text-stone-300">Start:</span>
                        <input 
                          type="time"
                          className="text-[11px] md:text-[12px] font-bold text-stone-600 outline-none bg-stone-50 px-2 py-1 rounded-lg border border-stone-100"
                          value={task.time}
                          onChange={e => updateTaskField(task.id, 'time', e.target.value)}
                        />
                      </div>
                      <div className="flex-1">
                        <input 
                          className="w-full text-[10px] md:text-[11px] text-stone-400 font-light border-b border-stone-50 outline-none pb-1 bg-transparent italic"
                          value={task.checkIn || ''}
                          placeholder="Aria's check-in question..."
                          onChange={e => updateTaskField(task.id, 'checkIn', e.target.value)}
                        />
                      </div>
                      <button onClick={() => deleteTask(task.id)} className="self-end sm:self-auto p-2 text-stone-200 hover:text-red-400 transition-colors">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between w-full">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-3">
                        <h4 className={`text-xl md:text-2xl font-serif truncate max-w-[150px] md:max-w-none ${task.completed ? 'text-stone-400' : 'text-stone-900'}`}>{task.title}</h4>
                        {task.repeat && <span className="text-[7px] md:text-[8px] bg-stone-100 text-stone-400 px-1.5 py-0.5 rounded-full uppercase tracking-tighter shrink-0">Daily</span>}
                      </div>
                      <p className="text-[9px] md:text-[10px] uppercase tracking-[0.2em] text-stone-300 font-bold">{task.time}</p>
                    </div>
                    <button 
                      onClick={() => toggleTask(task.id)}
                      className={`w-10 h-10 md:w-14 md:h-14 rounded-full border-2 transition-all flex items-center justify-center shrink-0 ${task.completed ? 'bg-stone-900 border-stone-900 scale-95 shadow-lg' : 'border-stone-100 hover:border-stone-900 active:scale-90'}`}
                    >
                      {task.completed ? (
                        <svg className="w-5 h-5 md:w-6 md:h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" /></svg>
                      ) : (
                        <div className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-stone-200 group-hover:bg-stone-900"></div>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {sortedSchedules.length === 0 && (
            <div className="py-16 md:py-24 text-center border-2 border-dashed border-stone-100 rounded-[2rem] md:rounded-[3rem] bg-stone-50/30">
              <div className="mb-4 md:mb-6 opacity-20">
                <svg className="w-10 h-10 md:w-12 md:h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <p className="text-stone-400 font-serif italic text-base md:text-lg px-6">Your timeline is a blank canvas.</p>
              <button onClick={addTask} className="mt-6 text-[10px] md:text-[11px] uppercase font-bold tracking-[0.3em] text-stone-900 bg-white px-6 md:px-8 py-3 md:py-4 rounded-2xl shadow-xl hover:scale-105 active:scale-95 transition-all">Begin Design</button>
            </div>
          )}
        </div>
      </div>

      <div className="bg-stone-900 rounded-[2rem] md:rounded-[3rem] p-8 md:p-12 text-stone-50 flex flex-col md:flex-row items-center justify-between gap-8 md:gap-10 shadow-2xl relative overflow-hidden group">
        <div className="absolute -right-20 -top-20 w-60 md:w-80 h-60 md:h-80 bg-white/5 rounded-full blur-[100px] group-hover:bg-white/10 transition-all duration-1000"></div>
        <div className="space-y-4 md:space-y-6 relative z-10 max-w-lg text-center md:text-left">
          <h3 className="text-3xl md:text-4xl font-serif italic">Sanctuary Reflection.</h3>
          <p className="text-stone-400 font-light text-base md:text-lg leading-relaxed">Need to vent or explore a deep emotion? Aria is here with maternal wisdom and a locked diary for your peace of mind.</p>
        </div>
        <button 
          onClick={() => onTriggerChat("I need a moment to reflect.")}
          className="shrink-0 w-full md:w-64 py-5 md:py-6 bg-white text-stone-900 rounded-2xl md:rounded-[2rem] font-bold text-[10px] md:text-[11px] uppercase tracking-[0.4em] hover:bg-stone-50 active:scale-95 transition-all shadow-2xl relative z-10"
        >
          Enter Sanctuary
        </button>
      </div>
    </div>
  );
};

export default WellnessSector;
