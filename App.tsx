
import React, { useState, useEffect } from 'react';
import Onboarding from './components/Onboarding';
import Layout from './components/Layout';
import { UserProfile, FileItem, ScheduleItem, AppSector, DevLabState, LogicToCodeState } from './types';

const App: React.FC = () => {
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploadedFiles, setUploadedFiles] = useState<FileItem[]>([]);
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [devLabState, setDevLabState] = useState<DevLabState>({
    code: 'print("Hello, Neelu!")',
    language: 'python',
    output: '',
    isCompiling: false
  });
  const [logicToCodeState, setLogicToCodeState] = useState<LogicToCodeState>({
    image: null,
    generatedCode: '',
    selectedLanguage: 'python',
    isProcessing: false
  });
  const [isAddingProfile, setIsAddingProfile] = useState(false);

  const activeProfile = profiles.find(p => p.id === activeProfileId) || null;

  useEffect(() => {
    try {
      const savedProfiles = localStorage.getItem('neelu_profiles');
      const savedActiveId = localStorage.getItem('neelu_active_profile_id');
      if (savedProfiles) {
        const parsed = JSON.parse(savedProfiles);
        setProfiles(parsed);
        if (savedActiveId) setActiveProfileId(savedActiveId);
        else if (parsed.length > 0) setActiveProfileId(parsed[0].id);
      }
      const savedFiles = localStorage.getItem('neelu_uploaded_files');
      if (savedFiles) setUploadedFiles(JSON.parse(savedFiles));
      const savedSchedules = localStorage.getItem('neelu_schedules');
      if (savedSchedules) setSchedules(JSON.parse(savedSchedules));
      const savedDevLab = localStorage.getItem('neelu_devlab');
      if (savedDevLab) setDevLabState(JSON.parse(savedDevLab));
      const savedLogicToCode = localStorage.getItem('neelu_logictocode');
      if (savedLogicToCode) setLogicToCodeState(JSON.parse(savedLogicToCode));
    } catch (e) { console.error("Failed to load state", e); }
    setLoading(false);
  }, []);

  const handleUpdateProfile = (updatedProfile: UserProfile) => {
    const newProfiles = profiles.map(p => p.id === updatedProfile.id ? updatedProfile : p);
    setProfiles(newProfiles);
    localStorage.setItem('neelu_profiles', JSON.stringify(newProfiles));
  };

  const handleUpdateDevLab = (state: Partial<DevLabState>) => {
    const newState = { ...devLabState, ...state };
    setDevLabState(newState);
    localStorage.setItem('neelu_devlab', JSON.stringify(newState));
  };

  const handleUpdateLogicToCode = (state: Partial<LogicToCodeState>) => {
    const newState = { ...logicToCodeState, ...state };
    setLogicToCodeState(newState);
    localStorage.setItem('neelu_logictocode', JSON.stringify(newState));
  };

  if (loading) return null;

  if ((!activeProfile || !activeProfile.onboarded) || isAddingProfile) {
    return <Onboarding onComplete={(p) => {
      const n = [...profiles, p];
      setProfiles(n);
      setActiveProfileId(p.id);
      setIsAddingProfile(false);
      localStorage.setItem('neelu_profiles', JSON.stringify(n));
      localStorage.setItem('neelu_active_profile_id', p.id);
    }} />;
  }

  return (
    <Layout 
      user={activeProfile} 
      profiles={profiles}
      uploadedFiles={uploadedFiles} 
      onAddFile={(f) => {
        const n = [...uploadedFiles, f];
        setUploadedFiles(n);
        localStorage.setItem('neelu_uploaded_files', JSON.stringify(n));
      }}
      schedules={schedules}
      onUpdateSchedules={(s) => {
        setSchedules(s);
        localStorage.setItem('neelu_schedules', JSON.stringify(s));
      }}
      onUpdateProfile={handleUpdateProfile}
      onSwitchProfile={(id) => {
        setActiveProfileId(id);
        localStorage.setItem('neelu_active_profile_id', id);
      }}
      onAddNewProfile={() => setIsAddingProfile(true)}
      devLabState={devLabState}
      onUpdateDevLab={handleUpdateDevLab}
      logicToCodeState={logicToCodeState}
      onUpdateLogicToCode={handleUpdateLogicToCode}
    />
  );
};

export default App;
