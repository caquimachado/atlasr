import React, { useState } from 'react';
import { Onboarding } from './components/Onboarding';
import { Dashboard } from './components/Dashboard';
import { UserProfile } from './types';

function App() {
  // Try to load user profile from localStorage
  const [profile, setProfile] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('vitaFlowProfile');
    return saved ? JSON.parse(saved) : null;
  });

  const handleOnboardingComplete = (newProfile: UserProfile) => {
    setProfile(newProfile);
    localStorage.setItem('vitaFlowProfile', JSON.stringify(newProfile));
  };

  const handleUpdateProfile = (updatedProfile: UserProfile) => {
    setProfile(updatedProfile);
    localStorage.setItem('vitaFlowProfile', JSON.stringify(updatedProfile));
  };

  const handleReset = () => {
    if(confirm("Tem certeza que deseja reiniciar seu plano? Seus dados serão perdidos. Recomendamos fazer um Backup antes.")) {
      setProfile(null);
      localStorage.removeItem('vitaFlowProfile');
      localStorage.removeItem('vitaFlowLogs');
    }
  };

  const handleExportData = () => {
    const data = {
      profile: localStorage.getItem('vitaFlowProfile'),
      logs: localStorage.getItem('vitaFlowLogs')
    };

    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `atlasr_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const data = JSON.parse(content);

        if (data.profile) {
          localStorage.setItem('vitaFlowProfile', data.profile);
        }
        if (data.logs) {
          localStorage.setItem('vitaFlowLogs', data.logs);
        }

        alert("Backup restaurado com sucesso! O aplicativo será recarregado.");
        window.location.reload();
      } catch (error) {
        alert("Erro ao ler o arquivo de backup. Verifique se é um arquivo .json válido do Atlasr.");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-[#0F1115] text-[#E6E8EB]">
      {!profile ? (
        <Onboarding onComplete={handleOnboardingComplete} />
      ) : (
        <Dashboard 
          userProfile={profile} 
          onReset={handleReset} 
          onUpdateProfile={handleUpdateProfile}
          onExport={handleExportData}
          onImport={handleImportData}
        />
      )}
    </div>
  );
}

export default App;