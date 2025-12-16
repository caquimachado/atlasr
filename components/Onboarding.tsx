import React, { useState, useEffect } from 'react';
import { ActivityLevel, Gender, UserProfile, DayPlan } from '../types';
import { calculateBMR, calculateTDEE, calculateProjectedWeightLoss, calculateWaterNeed } from '../utils/calculations';
import { generatePlanAnalysis } from '../services/geminiService';
import { ArrowRight, Activity, Calendar, Scale, Loader2, Info, ChevronRight, Check } from 'lucide-react';

interface OnboardingProps {
  onComplete: (profile: UserProfile) => void;
}

export const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [age, setAge] = useState<number>(25);
  const [height, setHeight] = useState<number>(170);
  const [weight, setWeight] = useState<number>(70);
  const [gender, setGender] = useState<Gender>(Gender.Male);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(ActivityLevel.Moderate);
  
  // Calculated & Goal States
  const [targetDate, setTargetDate] = useState<string>('');
  const [dailyCalories, setDailyCalories] = useState<number>(2000);
  const [calculatedTDEE, setCalculatedTDEE] = useState<number>(0);
  const [calculatedBMR, setCalculatedBMR] = useState<number>(0);
  const [calculatedWater, setCalculatedWater] = useState<number>(0);
  const [projection, setProjection] = useState<number>(0);

  // AI / Analysis
  const [aiAnalysis, setAiAnalysis] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);

  // Set default target date to 30 days from now
  useEffect(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    setTargetDate(d.toISOString().split('T')[0]);
  }, []);

  // Update Calculations when inputs change
  useEffect(() => {
    const bmr = calculateBMR(weight, height, age, gender);
    const tdee = calculateTDEE(bmr, activityLevel);
    const water = calculateWaterNeed(weight);
    setCalculatedBMR(bmr);
    setCalculatedTDEE(tdee);
    setCalculatedWater(water);
    
    if (step === 1) {
        setDailyCalories(tdee - 500); 
    }
  }, [weight, height, age, gender, activityLevel]);

  // Update Projection
  useEffect(() => {
    if (calculatedTDEE && targetDate) {
      const proj = calculateProjectedWeightLoss(weight, calculatedTDEE, dailyCalories, targetDate);
      setProjection(proj);
    }
  }, [dailyCalories, targetDate, calculatedTDEE, weight]);

  const handleNextStep = () => {
    if (step === 1 && name && age && height && weight) {
      setStep(2);
    } else if (step === 2) {
      handleFinishAnalysis();
    }
  };

  const handleFinishAnalysis = async () => {
    setAnalyzing(true);
    const initialPlan: DayPlan[] = Array.from({ length: 7 }, (_, i) => ({
        dayOfWeek: i,
        muscleGroup: '',
        exercises: []
    }));

    const profile: UserProfile = {
      name, age, height, weight, gender, activityLevel,
      bmr: calculatedBMR,
      tdee: calculatedTDEE,
      targetEndDate: targetDate,
      targetDailyCalories: dailyCalories,
      targetWaterIntake: calculatedWater,
      projectedWeightLoss: projection,
      workoutPlan: initialPlan,
      checkIns: [],
      startDate: new Date().toISOString(),
      habits: []
    };
    
    // Now runs offline logic
    const analysis = await generatePlanAnalysis(profile);
    setAiAnalysis(analysis);
    setAnalyzing(false);
    setStep(3); // Summary step
  };

  const confirmPlan = () => {
    const initialPlan: DayPlan[] = Array.from({ length: 7 }, (_, i) => ({
        dayOfWeek: i,
        muscleGroup: '',
        exercises: []
    }));

    const profile: UserProfile = {
        name, age, height, weight, gender, activityLevel,
        bmr: calculatedBMR,
        tdee: calculatedTDEE,
        targetEndDate: targetDate,
        targetDailyCalories: dailyCalories,
        targetWaterIntake: calculatedWater,
        projectedWeightLoss: projection,
        workoutPlan: initialPlan,
        checkIns: [],
        startDate: new Date().toISOString(),
        habits: []
      };
      onComplete(profile);
  }

  const setRecommendedMin = () => {
    setDailyCalories(calculatedBMR);
  };

  const isBelowHealthyMin = dailyCalories < calculatedBMR;

  // Data for Activity Level Selection
  const activityOptions = [
    { 
      value: ActivityLevel.Sedentary, 
      label: 'Sedentário', 
      description: 'Trabalho de escritório, pouco ou nenhum exercício físico.' 
    },
    { 
      value: ActivityLevel.Light, 
      label: 'Levemente Ativo', 
      description: 'Exercício leve ou esportes 1 a 3 dias por semana.' 
    },
    { 
      value: ActivityLevel.Moderate, 
      label: 'Moderadamente Ativo', 
      description: 'Exercício moderado ou esportes 3 a 5 dias por semana.' 
    },
    { 
      value: ActivityLevel.Active, 
      label: 'Muito Ativo', 
      description: 'Exercício pesado ou esportes 6 a 7 dias por semana.' 
    },
    { 
      value: ActivityLevel.VeryActive, 
      label: 'Extremamente Ativo', 
      description: 'Trabalho físico pesado e exercício muito intenso ou 2x ao dia.' 
    },
  ];

  return (
    <div className="min-h-screen bg-[#0F1115] flex items-center justify-center p-4">
      <div className="bg-[#1A1D23] rounded-sm border border-[#242833] w-full max-w-4xl overflow-hidden flex flex-col md:flex-row min-h-[500px] shadow-2xl">
        
        {/* Sidebar */}
        <div className="bg-[#15171C] p-8 md:w-1/3 flex flex-col justify-between shrink-0 border-r border-[#242833]">
          <div>
            <h2 className="text-3xl font-bold mb-1 tracking-tighter text-[#E6E8EB]">ATLASR</h2>
            <p className="text-[#F2B705] text-xs font-semibold uppercase tracking-widest">Treine. Registre. Evolua.</p>
          </div>
          <div className="space-y-6 my-8">
            <div className={`flex items-center gap-4 transition-opacity duration-300 ${step >= 1 ? 'opacity-100' : 'opacity-40'}`}>
              <div className={`w-8 h-8 rounded flex items-center justify-center font-bold text-sm ${step === 1 ? 'bg-[#F2B705] text-[#0F1115]' : 'bg-[#242833] text-[#A1A6B0]'}`}>1</div>
              <span className={`text-sm font-semibold tracking-wide ${step === 1 ? 'text-[#E6E8EB]' : 'text-[#A1A6B0]'}`}>DADOS INICIAIS</span>
            </div>
            <div className={`flex items-center gap-4 transition-opacity duration-300 ${step >= 2 ? 'opacity-100' : 'opacity-40'}`}>
              <div className={`w-8 h-8 rounded flex items-center justify-center font-bold text-sm ${step === 2 ? 'bg-[#F2B705] text-[#0F1115]' : 'bg-[#242833] text-[#A1A6B0]'}`}>2</div>
              <span className={`text-sm font-semibold tracking-wide ${step === 2 ? 'text-[#E6E8EB]' : 'text-[#A1A6B0]'}`}>METAS</span>
            </div>
            <div className={`flex items-center gap-4 transition-opacity duration-300 ${step >= 3 ? 'opacity-100' : 'opacity-40'}`}>
              <div className={`w-8 h-8 rounded flex items-center justify-center font-bold text-sm ${step === 3 ? 'bg-[#F2B705] text-[#0F1115]' : 'bg-[#242833] text-[#A1A6B0]'}`}>3</div>
              <span className={`text-sm font-semibold tracking-wide ${step === 3 ? 'text-[#E6E8EB]' : 'text-[#A1A6B0]'}`}>PLANO</span>
            </div>
          </div>
          <div className="text-[10px] text-[#A1A6B0] uppercase tracking-wider font-medium">
            Passo {step} / 3
          </div>
        </div>

        {/* Form Area */}
        <div className="p-8 md:w-2/3 flex flex-col justify-center w-full bg-[#1A1D23]">
          
          {step === 1 && (
            <div className="space-y-5 animate-fade-in max-w-lg mx-auto w-full">
              <h3 className="text-xl font-semibold text-[#E6E8EB]">Vamos nos conhecer</h3>
              
              <div className="group">
                <label className="block text-[10px] font-bold text-[#A1A6B0] uppercase tracking-wider mb-2 group-focus-within:text-[#F2B705]">Nome</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full bg-[#0F1115] border border-[#242833] rounded px-4 py-3 text-[#E6E8EB] focus:border-[#F2B705] outline-none transition-colors" placeholder="Como devemos te chamar?" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="block text-[10px] font-bold text-[#A1A6B0] uppercase tracking-wider mb-2">Idade</label>
                    <input type="number" value={age} onChange={e => setAge(Number(e.target.value))} className="w-full bg-[#0F1115] border border-[#242833] rounded px-4 py-3 text-[#E6E8EB] focus:border-[#F2B705] outline-none transition-colors" />
                 </div>
                 <div>
                    <label className="block text-[10px] font-bold text-[#A1A6B0] uppercase tracking-wider mb-2">Sexo</label>
                    <div className="relative">
                        <select value={gender} onChange={e => setGender(e.target.value as Gender)} className="w-full bg-[#0F1115] border border-[#242833] rounded px-4 py-3 text-[#E6E8EB] focus:border-[#F2B705] outline-none appearance-none transition-colors">
                        <option value={Gender.Male}>Masculino</option>
                        <option value={Gender.Female}>Feminino</option>
                        </select>
                        <ChevronRight className="w-4 h-4 text-[#A1A6B0] absolute right-3 top-3.5 rotate-90 pointer-events-none" />
                    </div>
                 </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="block text-[10px] font-bold text-[#A1A6B0] uppercase tracking-wider mb-2">Altura (cm)</label>
                    <input type="number" value={height} onChange={e => setHeight(Number(e.target.value))} className="w-full bg-[#0F1115] border border-[#242833] rounded px-4 py-3 text-[#E6E8EB] focus:border-[#F2B705] outline-none transition-colors" />
                 </div>
                 <div>
                    <label className="block text-[10px] font-bold text-[#A1A6B0] uppercase tracking-wider mb-2">Peso (kg)</label>
                    <input type="number" value={weight} onChange={e => setWeight(Number(e.target.value))} className="w-full bg-[#0F1115] border border-[#242833] rounded px-4 py-3 text-[#E6E8EB] focus:border-[#F2B705] outline-none transition-colors" />
                 </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-[#A1A6B0] uppercase tracking-wider mb-2">Nível de Atividade</label>
                <div className="grid grid-cols-1 gap-2 max-h-[220px] overflow-y-auto custom-scrollbar pr-1">
                    {activityOptions.map((option) => (
                        <button
                            key={option.value}
                            onClick={() => setActivityLevel(option.value)}
                            className={`flex items-start text-left p-3 rounded border transition-all ${
                                activityLevel === option.value 
                                ? 'bg-[#15171C] border-[#F2B705] shadow-sm' 
                                : 'bg-[#0F1115] border-[#242833] hover:border-[#4B505C] hover:bg-[#15171C]'
                            }`}
                        >
                            <div className="flex-1">
                                <span className={`text-xs font-bold block mb-0.5 uppercase tracking-wide ${activityLevel === option.value ? 'text-[#F2B705]' : 'text-[#E6E8EB]'}`}>
                                    {option.label}
                                </span>
                                <span className="text-[10px] text-[#A1A6B0] leading-tight block">
                                    {option.description}
                                </span>
                            </div>
                            {activityLevel === option.value && (
                                <Check className="w-4 h-4 text-[#F2B705] mt-0.5 ml-2 shrink-0" />
                            )}
                        </button>
                    ))}
                </div>
              </div>

              <button onClick={handleNextStep} disabled={!name} className="w-full mt-6 bg-[#F2B705] text-[#0F1115] py-3 rounded font-bold hover:bg-[#D9A404] transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                CONTINUAR <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-fade-in max-w-lg mx-auto w-full">
              <div>
                <h3 className="text-xl font-semibold text-[#E6E8EB] mb-1">Defina sua Meta</h3>
                <p className="text-sm text-[#A1A6B0]">Recomendação de água: <span className="font-bold text-[#F2B705]">{calculatedWater}ml</span> por dia.</p>
              </div>

              <div>
                <label className="flex items-center gap-2 text-[10px] font-bold text-[#A1A6B0] uppercase tracking-wider mb-2">
                  <Calendar className="w-3 h-3" /> Data final
                </label>
                <input type="date" value={targetDate} onChange={e => setTargetDate(e.target.value)} min={new Date().toISOString().split('T')[0]} className="w-full bg-[#0F1115] border border-[#242833] rounded px-4 py-3 text-[#E6E8EB] focus:border-[#F2B705] outline-none" />
              </div>

              <div className="bg-[#0F1115] p-5 rounded border border-[#242833]">
                <div className="flex justify-between items-end mb-4">
                  <label className="text-sm font-bold text-[#A1A6B0] flex items-center gap-2">
                    <Scale className="w-4 h-4" /> Consumo Diário
                  </label>
                  <span className={`text-2xl font-bold ${isBelowHealthyMin ? 'text-red-500' : 'text-[#F2B705]'}`}>{dailyCalories} <span className="text-xs font-normal text-[#A1A6B0]">kcal</span></span>
                </div>
                
                <input type="range" min="1200" max="4000" step="50" value={dailyCalories} onChange={e => setDailyCalories(Number(e.target.value))} className="w-full h-2 bg-[#242833] rounded-lg appearance-none cursor-pointer" />
                
                <div className="bg-[#1A1D23] p-3 rounded mt-4 border border-[#242833]">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs text-[#A1A6B0]">
                           <Info className="w-3 h-3 text-[#F2B705]" />
                           <span>Basal (TMB): <strong className="text-[#E6E8EB]">{calculatedBMR} kcal</strong></span>
                        </div>
                        <button onClick={setRecommendedMin} className="text-[10px] bg-[#242833] border border-[#242833] text-[#E6E8EB] px-2 py-1 rounded hover:border-[#F2B705] transition-colors uppercase font-bold">Usar Mínimo</button>
                    </div>
                </div>
              </div>

              <div className="text-center py-4 bg-[#0F1115] border border-[#242833] rounded">
                <div className="text-4xl font-bold text-[#E6E8EB] tracking-tight">{projection > 0 ? `-${projection} kg` : `+${Math.abs(projection)} kg`}</div>
                <p className="text-[10px] text-[#A1A6B0] mt-2 uppercase tracking-widest font-bold">Projeção de Resultado</p>
              </div>

              <button onClick={handleNextStep} disabled={analyzing} className="w-full bg-[#F2B705] text-[#0F1115] py-3 rounded font-bold hover:bg-[#D9A404] transition-colors flex items-center justify-center gap-2">
                {analyzing ? <Loader2 className="w-5 h-5 animate-spin" /> : <>ANALISAR PLANO <ArrowRight className="w-4 h-4" /></>}
              </button>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 animate-fade-in max-w-lg mx-auto w-full">
              <h3 className="text-xl font-semibold text-[#E6E8EB]">Seu Plano ATLASR</h3>
              
              <div className="bg-[#0F1115] border border-[#242833] p-6 rounded relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-1 h-full bg-[#F2B705]"></div>
                  <div className="flex items-start gap-4">
                    <div className="mt-1"><Activity className="w-5 h-5 text-[#F2B705]" /></div>
                    <div>
                      <h4 className="font-bold text-[#E6E8EB] text-sm mb-2 uppercase tracking-wide">Estratégia do Plano</h4>
                      <p className="text-sm text-[#A1A6B0] leading-relaxed">{aiAnalysis || "Gerando estratégia..."}</p>
                    </div>
                  </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                  <div className="bg-[#0F1115] border border-[#242833] p-4 rounded text-center">
                     <span className="block text-[10px] text-[#A1A6B0] uppercase tracking-wider font-bold mb-1">Calorias Diárias</span>
                     <span className="text-2xl font-bold text-[#E6E8EB]">{dailyCalories}</span>
                  </div>
                  <div className="bg-[#0F1115] border border-[#242833] p-4 rounded text-center">
                     <span className="block text-[10px] text-[#A1A6B0] uppercase tracking-wider font-bold mb-1">Água Diária</span>
                     <span className="text-2xl font-bold text-[#E6E8EB]">{calculatedWater}<span className="text-sm text-[#A1A6B0]">ml</span></span>
                  </div>
              </div>

              <button onClick={confirmPlan} className="w-full bg-[#F2B705] text-[#0F1115] py-3 rounded font-bold hover:bg-[#D9A404] transition-colors uppercase tracking-wide">
                INICIAR JORNADA
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};