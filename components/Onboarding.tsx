
import React, { useState, useRef, useEffect } from 'react';
import { UserProfile } from '../types';

interface Props {
  onComplete: (profile: UserProfile) => void;
}

const Onboarding: React.FC<Props> = ({ onComplete }) => {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    id: Math.random().toString(36).substr(2, 9),
    identity: '',
    name: '',
    dob: '',
    aiName: 'Aria',
    profilePic: null as string | null
  });

  const [dobSegments, setDobSegments] = useState({ day: '', month: '', year: '' });
  const monthRef = useRef<HTMLInputElement>(null);
  const yearRef = useRef<HTMLInputElement>(null);

  const nextStep = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setStep(prev => prev + 1);
  }
  const prevStep = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setStep(prev => prev - 1);
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setForm({ ...form, profilePic: reader.result as string });
      reader.readAsDataURL(file);
    }
  };

  const handleDobChange = (segment: 'day' | 'month' | 'year', value: string) => {
    const cleanValue = value.replace(/\D/g, '');
    let nextSegments = { ...dobSegments, [segment]: cleanValue };

    if (segment === 'day' && cleanValue.length === 2) {
      monthRef.current?.focus();
    } else if (segment === 'month' && cleanValue.length === 2) {
      yearRef.current?.focus();
    }

    setDobSegments(nextSegments);

    if (nextSegments.day && nextSegments.month && nextSegments.year.length === 4) {
      const formatted = `${nextSegments.year}-${nextSegments.month.padStart(2, '0')}-${nextSegments.day.padStart(2, '0')}`;
      setForm({ ...form, dob: formatted });
    } else {
      setForm({ ...form, dob: '' });
    }
  };

  const isStep1Valid = form.identity.length > 5;
  const isStep2Valid = form.name.length >= 2 && form.dob !== '';
  const isStep3Valid = form.aiName.length >= 2;

  const BottomNav = ({ onNext, onPrev, nextLabel = "Continue", nextDisabled = false, showPrev = true, skipLink = false }: any) => (
    <div className="w-full max-w-md mx-auto space-y-8 pt-12 pb-20">
      <div className="flex flex-col sm:flex-row gap-4">
        {showPrev && (
          <button 
            onClick={onPrev}
            className="flex-1 py-6 rounded-2xl border-2 border-stone-200 text-stone-500 text-[12px] font-bold uppercase tracking-[0.3em] hover:bg-stone-50 hover:text-stone-900 transition-all active:scale-95"
          >
            Previous
          </button>
        )}
        <button 
          onClick={onNext}
          disabled={nextDisabled}
          className={`${showPrev ? 'flex-[2]' : 'w-full'} bg-stone-900 text-white py-6 rounded-2xl text-[12px] font-bold uppercase tracking-var(--workspace-bg) shadow-2xl hover:bg-black transition-all disabled:opacity-20 active:scale-95`}
        >
          {nextLabel}
        </button>
      </div>
      {skipLink && (
        <button 
          onClick={() => onComplete({ ...form, onboarded: true })}
          className="block w-full text-[11px] font-bold uppercase tracking-[0.4em] text-stone-400 hover:text-stone-900 transition-colors underline underline-offset-8"
        >
          Skip this step
        </button>
      )}
    </div>
  );

  return (
    <div className="h-screen w-full flex flex-col bg-[#fbfaf8] overflow-hidden">
      <header className="flex-none px-8 py-8 flex items-center justify-between z-30 bg-[#fbfaf8]/90 backdrop-blur-xl border-b border-stone-100">
        <div className="flex-1">
          {step > 1 && (
            <button 
              onClick={prevStep}
              className="group flex items-center space-x-3 text-stone-400 hover:text-stone-900 transition-colors"
            >
              <div className="w-10 h-10 rounded-full border border-stone-200 flex items-center justify-center transition-all group-hover:border-stone-900 group-hover:bg-white group-active:scale-90 shadow-sm">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" />
                </svg>
              </div>
              <span className="text-[10px] uppercase tracking-[0.2em] font-bold hidden sm:inline">Back</span>
            </button>
          )}
        </div>
        <div className="flex-1 text-center">
          <span className="text-2xl font-serif italic text-stone-900/40 tracking-tight">Neelu</span>
        </div>
        <div className="flex-1 text-right">
          <span className="text-[10px] uppercase tracking-[0.4em] text-stone-400 font-bold bg-stone-100/50 px-4 py-2 rounded-full border border-stone-200/50">
            {step} <span className="opacity-30">/</span> 4
          </span>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto custom-scroll">
        <div className="min-h-full flex flex-col items-center justify-center py-12 px-8 max-w-3xl mx-auto w-full">
          <div className="w-full relative z-10 fade-in-up">
            
            {step === 1 && (
              <div className="space-y-16 text-center">
                <div className="space-y-6">
                  <h1 className="text-5xl md:text-7xl font-serif text-stone-900 leading-tight tracking-tight">Let us begin.</h1>
                  <p className="text-stone-400 font-light italic text-xl">Your journey starts with recognition.</p>
                </div>
                <div className="space-y-6 max-w-md mx-auto">
                  <input
                    type="text"
                    placeholder="Email or Mobile"
                    autoFocus
                    className="w-full px-4 py-8 bg-transparent border-b-2 border-stone-200 outline-none text-center text-3xl font-light placeholder:text-stone-200 focus:border-stone-900 transition-all"
                    value={form.identity}
                    onChange={e => setForm({...form, identity: e.target.value})}
                    onKeyDown={e => e.key === 'Enter' && isStep1Valid && nextStep()}
                  />
                  <p className="text-[10px] uppercase tracking-[0.5em] text-stone-300 font-bold">Secure Dialogue Tunnel</p>
                </div>
                <BottomNav onNext={nextStep} nextDisabled={!isStep1Valid} showPrev={false} />
              </div>
            )}

            {step === 2 && (
              <div className="space-y-16 text-center">
                <div className="space-y-6">
                  <h1 className="text-5xl md:text-7xl font-serif text-stone-900 leading-tight tracking-tight">Who are you?</h1>
                  <p className="text-stone-400 font-light italic text-xl">Define the presence I will nurture.</p>
                </div>
                <div className="space-y-12 max-w-md mx-auto">
                  <input
                    type="text"
                    placeholder="Your Full Name"
                    className="w-full px-4 py-6 bg-transparent border-b-2 border-stone-200 outline-none text-center text-2xl font-light focus:border-stone-900 transition-all"
                    value={form.name}
                    onChange={e => setForm({...form, name: e.target.value})}
                  />
                  
                  <div className="space-y-6 text-left">
                    <label className="text-[11px] uppercase tracking-[0.3em] text-stone-400 font-bold ml-4 block text-center">Arrival on Earth</label>
                    <div className="flex items-center justify-center space-x-3">
                      <div className="flex-1 max-w-[80px]">
                        <input
                          type="text"
                          maxLength={2}
                          placeholder="DD"
                          className="w-full px-2 py-6 bg-white border-2 border-stone-100 rounded-2xl outline-none text-center text-xl font-light text-stone-900 shadow-sm focus:border-stone-900 transition-all"
                          value={dobSegments.day}
                          onChange={e => handleDobChange('day', e.target.value)}
                        />
                      </div>
                      <span className="text-stone-200 text-2xl font-serif italic">/</span>
                      <div className="flex-1 max-w-[80px]">
                        <input
                          ref={monthRef}
                          type="text"
                          maxLength={2}
                          placeholder="MM"
                          className="w-full px-2 py-6 bg-white border-2 border-stone-100 rounded-2xl outline-none text-center text-xl font-light text-stone-900 shadow-sm focus:border-stone-900 transition-all"
                          value={dobSegments.month}
                          onChange={e => handleDobChange('month', e.target.value)}
                        />
                      </div>
                      <span className="text-stone-200 text-2xl font-serif italic">/</span>
                      <div className="flex-1 max-w-[120px]">
                        <input
                          ref={yearRef}
                          type="text"
                          maxLength={4}
                          placeholder="YYYY"
                          className="w-full px-2 py-6 bg-white border-2 border-stone-100 rounded-2xl outline-none text-center text-xl font-light text-stone-900 shadow-sm focus:border-stone-900 transition-all"
                          value={dobSegments.year}
                          onChange={e => handleDobChange('year', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                </div>
                <BottomNav onNext={nextStep} onPrev={prevStep} nextDisabled={!isStep2Valid} />
              </div>
            )}

            {step === 3 && (
              <div className="space-y-16 text-center">
                <div className="space-y-6">
                  <h1 className="text-5xl md:text-7xl font-serif text-stone-900 leading-tight tracking-tight">Name your mirror.</h1>
                  <p className="text-stone-400 font-light italic text-xl">Give voice to the wisdom you seek.</p>
                </div>
                <div className="space-y-8 max-w-md mx-auto">
                  <input
                    type="text"
                    placeholder="Companion Name"
                    className="w-full px-4 py-10 bg-transparent border-b-2 border-stone-200 outline-none text-center text-6xl font-serif italic text-stone-900 focus:border-stone-900 transition-all placeholder:text-stone-100"
                    value={form.aiName}
                    onChange={e => setForm({...form, aiName: e.target.value})}
                    onKeyDown={e => e.key === 'Enter' && isStep3Valid && nextStep()}
                  />
                </div>
                <BottomNav onNext={nextStep} onPrev={prevStep} nextLabel="Affirm Name" nextDisabled={!isStep3Valid} />
              </div>
            )}

            {step === 4 && (
              <div className="space-y-16 text-center">
                <div className="space-y-6">
                  <h1 className="text-5xl md:text-7xl font-serif text-stone-900 leading-tight tracking-tight">A face to the soul.</h1>
                  <p className="text-stone-400 font-light italic text-xl">Recognition completes the bond.</p>
                </div>
                <div className="flex flex-col items-center space-y-10">
                  <div className="relative group cursor-pointer">
                    <div className="w-52 h-52 rounded-[3rem] border-3 border-dashed border-stone-200 flex items-center justify-center overflow-hidden transition-all group-hover:border-stone-900 bg-white shadow-2xl">
                      {form.profilePic ? (
                        <img src={form.profilePic} alt="Profile" className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-center space-y-4 opacity-20 group-hover:opacity-100 transition-all transform group-hover:scale-110">
                          <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <span className="text-[10px] uppercase tracking-[0.4em] font-black">Upload Visual</span>
                        </div>
                      )}
                    </div>
                    <input type="file" onChange={handleFileUpload} className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*" />
                  </div>
                </div>
                <BottomNav 
                  onNext={() => onComplete({ ...form, onboarded: true })} 
                  onPrev={prevStep} 
                  nextLabel="Finalize & Enter" 
                  skipLink={true}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Onboarding;
