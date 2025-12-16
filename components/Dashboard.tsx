import React, { useEffect, useState, useMemo, useRef } from 'react';
import { UserProfile, DailyLog, DayPlan, ExercisePlan, CheckIn, Gender } from '../types';
import { DailyLogger } from './DailyLogger';
import { generateDailyFeedback } from '../services/geminiService';
import { getDayName, calculateBodyFat } from '../utils/calculations';
import { RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Target, RefreshCcw, Sparkles, ChevronLeft, ChevronRight, Calendar, Dumbbell, X, Plus, Trash2, Save, Scale, Camera, AlertCircle, BicepsFlexed, Sofa, Activity, Timer, TrendingDown, TrendingUp, Images, Music, Smile, Droplets, LineChart as ChartIcon, Download, Upload } from 'lucide-react';

interface DashboardProps {
  userProfile: UserProfile;
  onReset: () => void;
  onUpdateProfile: (profile: UserProfile) => void;
  onExport: () => void;
  onImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ userProfile, onReset, onUpdateProfile, onExport, onImport }) => {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Editor State
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<DayPlan[]>([]);
  const [activeEditorDay, setActiveEditorDay] = useState(0);

  // Check-In State
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [checkInWeight, setCheckInWeight] = useState(userProfile.weight);
  const [checkInNeck, setCheckInNeck] = useState('');
  const [checkInWaist, setCheckInWaist] = useState('');
  const [checkInHip, setCheckInHip] = useState('');
  const [checkInPhoto, setCheckInPhoto] = useState<string | null>(null); // Body Photo
  const [checkInFacePhoto, setCheckInFacePhoto] = useState<string | null>(null); // Face Photo

  // Progress Charts Modal State
  const [isProgressChartsOpen, setIsProgressChartsOpen] = useState(false);
  const [progressChartTab, setProgressChartTab] = useState<'weight' | 'load'>('weight');
  const [selectedExerciseForChart, setSelectedExerciseForChart] = useState<string>('');

  // Gallery State
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [galleryTab, setGalleryTab] = useState<'body' | 'face'>('body');

  // Music Player Local State
  const [songUrlInput, setSongUrlInput] = useState('');

  // Hydration Local State
  const [waterInput, setWaterInput] = useState('250');

  // Sort check-ins by date (Oldest -> Newest) for the slider logic
  const sortedCheckIns = useMemo(() => {
    return [...(userProfile.checkIns || [])].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [userProfile.checkIns]);

  // When opening gallery, verify index
  useEffect(() => {
    if (isGalleryOpen && sortedCheckIns.length > 0) {
        // Start at the last one (Newest)
        setGalleryIndex(sortedCheckIns.length - 1);
    }
  }, [isGalleryOpen, sortedCheckIns.length]);

  const handlePrevPhoto = () => {
    if (galleryIndex > 0) setGalleryIndex(prev => prev - 1);
  };

  const handleNextPhoto = () => {
    if (galleryIndex < sortedCheckIns.length - 1) setGalleryIndex(prev => prev + 1);
  };

  // Helper to format date key
  const getDateKey = (date: Date) => date.toISOString().split('T')[0];

  const loadLogForDate = (date: Date): DailyLog => {
    const key = getDateKey(date);
    const savedLogsJSON = localStorage.getItem('vitaFlowLogs');
    const allLogs = savedLogsJSON ? JSON.parse(savedLogsJSON) : {};
    
    // Default structure
    const defaultLog: DailyLog = {
      date: key,
      caloriesConsumed: 0,
      macrosConsumed: { protein: 0, carbs: 0, fat: 0 },
      waterIntakeMl: 0,
      workouts: [],
      foodHistory: [],
      completedHabitIds: [],
      songOfTheDay: ''
    };

    const foundLog = allLogs[key];
    if (foundLog) {
        // Ensure new properties exist if loading old data
        return {
            ...defaultLog,
            ...foundLog,
            completedHabitIds: foundLog.completedHabitIds || [],
            songOfTheDay: foundLog.songOfTheDay || ''
        };
    }
    return defaultLog;
  };

  // Function to get exercise history across all logs
  const getExerciseHistory = (exerciseName: string) => {
    const savedLogsJSON = localStorage.getItem('vitaFlowLogs');
    const allLogs = savedLogsJSON ? JSON.parse(savedLogsJSON) : {};
    const history: { date: string, weight: number }[] = [];

    Object.values(allLogs).forEach((log: any) => {
        if (log.workouts) {
            log.workouts.forEach((workout: any) => {
                if (workout.detailedExercises) {
                    const ex = workout.detailedExercises.find((e: any) => e.name === exerciseName);
                    if (ex && ex.weight > 0) {
                        history.push({
                            date: log.date,
                            weight: ex.weight
                        });
                    }
                }
            });
        }
    });

    // Sort by date
    return history.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  };

  // Get all unique exercises from plan to populate filter
  const getAllPlanExercises = () => {
      const exercises = new Set<string>();
      if (userProfile.workoutPlan) {
          userProfile.workoutPlan.forEach(day => {
              day.exercises.forEach(ex => {
                  if (ex.type === 'strength') exercises.add(ex.name);
              });
          });
      }
      return Array.from(exercises).sort();
  };

  const [dailyLog, setDailyLog] = useState<DailyLog>(() => loadLogForDate(new Date()));
  const [aiTip, setAiTip] = useState<string>("");
  const [loadingAi, setLoadingAi] = useState(false);

  useEffect(() => {
    setDailyLog(loadLogForDate(currentDate));
    // Reset tip when date changes
    setAiTip(""); 
  }, [currentDate]);

  // Set default exercise for chart when opening modal
  useEffect(() => {
      if (isProgressChartsOpen && !selectedExerciseForChart) {
          const allEx = getAllPlanExercises();
          if (allEx.length > 0) setSelectedExerciseForChart(allEx[0]);
      }
  }, [isProgressChartsOpen]);

  const handleUpdateLog = (updates: Partial<DailyLog>) => {
    setDailyLog(prev => {
      const newLog = { ...prev, ...updates };
      const savedLogsJSON = localStorage.getItem('vitaFlowLogs');
      const allLogs = savedLogsJSON ? JSON.parse(savedLogsJSON) : {};
      allLogs[newLog.date] = newLog;
      localStorage.setItem('vitaFlowLogs', JSON.stringify(allLogs));
      return newLog;
    });
  };

  // Check-In Logic
  const handleOpenCheckIn = () => {
    setCheckInWeight(userProfile.weight);
    setCheckInNeck('');
    setCheckInWaist('');
    setCheckInHip('');
    setCheckInPhoto(null);
    setCheckInFacePhoto(null);
    setIsCheckInOpen(true);
  };

  const shouldShowCheckInAlert = () => {
      const lastCheckIn = userProfile.checkIns && userProfile.checkIns.length > 0 
        ? userProfile.checkIns[userProfile.checkIns.length - 1] 
        : null;
      
      const startDate = new Date(userProfile.startDate || new Date().toISOString());
      const now = new Date();
      
      // If no check-in, check if 7 days passed since start
      if (!lastCheckIn) {
          const diffDays = Math.floor((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
          return diffDays >= 7;
      }

      // Check if 7 days passed since last check-in
      const lastDate = new Date(lastCheckIn.date);
      const diffDays = Math.floor((now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays >= 7;
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'body' | 'face') => {
    const file = e.target.files?.[0];
    if (file) {
        const reader = new FileReader();
        reader.onloadend = () => {
            if (type === 'body') setCheckInPhoto(reader.result as string);
            else setCheckInFacePhoto(reader.result as string);
        };
        reader.readAsDataURL(file);
    }
  };

  const submitCheckIn = () => {
      const waist = parseFloat(checkInWaist);
      const neck = parseFloat(checkInNeck);
      const hip = parseFloat(checkInHip) || 0;
      
      if (!waist || !neck || !checkInWeight) return;
      if (userProfile.gender === Gender.Female && !hip) return;

      const bf = calculateBodyFat(userProfile.gender, waist, neck, userProfile.height, hip);
      
      const newCheckIn: CheckIn = {
          id: Date.now().toString(),
          date: new Date().toISOString(),
          weight: checkInWeight,
          waistCircumference: waist,
          neckCircumference: neck,
          hipCircumference: hip,
          bodyFatPercentage: bf,
          photoUrl: checkInPhoto || undefined,
          facePhotoUrl: checkInFacePhoto || undefined
      };

      const updatedProfile = {
          ...userProfile,
          weight: checkInWeight, // Update current weight
          checkIns: [...(userProfile.checkIns || []), newCheckIn]
      };

      onUpdateProfile(updatedProfile);
      setIsCheckInOpen(false);
      alert(`Check-in realizado! Gordura Corporal Estimada: ${bf}%`);
  };

  // Editor Logic
  const openEditor = () => {
    setEditingPlan(JSON.parse(JSON.stringify(userProfile.workoutPlan || [])));
    if (!userProfile.workoutPlan || userProfile.workoutPlan.length === 0) {
        const initial: DayPlan[] = Array.from({ length: 7 }, (_, i) => ({ dayOfWeek: i, muscleGroup: '', exercises: [] }));
        setEditingPlan(initial);
    }
    setActiveEditorDay(new Date().getDay());
    setIsEditorOpen(true);
  };

  const saveEditor = () => {
    onUpdateProfile({ ...userProfile, workoutPlan: editingPlan });
    setIsEditorOpen(false);
  };

  const updateDayMuscle = (val: string) => {
    const newPlan = [...editingPlan];
    newPlan[activeEditorDay].muscleGroup = val;
    setEditingPlan(newPlan);
  };

  const addExercise = () => {
    const newPlan = [...editingPlan];
    // Default to strength
    newPlan[activeEditorDay].exercises.push({ name: '', type: 'strength', setsReps: '3x12' });
    setEditingPlan(newPlan);
  };

  const updateExercise = (index: number, field: keyof ExercisePlan, val: string) => {
    const newPlan = [...editingPlan];
    // @ts-ignore
    newPlan[activeEditorDay].exercises[index][field] = val;
    setEditingPlan(newPlan);
  };

  const removeExercise = (index: number) => {
    const newPlan = [...editingPlan];
    newPlan[activeEditorDay].exercises.splice(index, 1);
    setEditingPlan(newPlan);
  };

  // Navigation Logic
  const changeDate = (days: number) => {
    const newDate = new Date(currentDate);
    newDate.setDate(currentDate.getDate() + days);
    setCurrentDate(newDate);
  };

  const goToToday = () => setCurrentDate(new Date());
  const isToday = getDateKey(currentDate) === getDateKey(new Date());

  // Chart Data
  const remainingCalories = userProfile.targetDailyCalories - dailyLog.caloriesConsumed;
  const isOverBudget = remainingCalories < 0;
  
  // Radial Bar Data
  const calPercent = Math.min(100, (dailyLog.caloriesConsumed / userProfile.targetDailyCalories) * 100);
  const radialData = [
      { name: 'Calorias', value: calPercent, fill: isOverBudget ? '#EF4444' : '#F2B705' }
  ];

  const fetchAdvice = async () => {
    setLoadingAi(true);
    const advice = await generateDailyFeedback(dailyLog, userProfile);
    setAiTip(advice);
    setLoadingAi(false);
  };

  const formatDateDisplay = (date: Date) => {
    return date.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'long' });
  };

  // Music Player Functions
  const handleSaveSong = () => {
      if (!songUrlInput) return;
      handleUpdateLog({ songOfTheDay: songUrlInput });
      setSongUrlInput('');
  };

  const handleRemoveSong = () => {
      handleUpdateLog({ songOfTheDay: '' });
  };

  const getSpotifyEmbedUrl = (url: string) => {
      try {
          const regex = /track\/([a-zA-Z0-9]+)/;
          const match = url.match(regex);
          if (match && match[1]) {
              // Params to force dark theme and ensure layout fits the 152px card
              return `https://open.spotify.com/embed/track/${match[1]}?utm_source=generator&theme=0`;
          }
          return '';
      } catch (e) {
          return '';
      }
  };

  // Hydration Functions
  const handleAddWater = () => {
    const ml = parseInt(waterInput);
    if (!isNaN(ml) && ml > 0) {
      handleUpdateLog({ waterIntakeMl: dailyLog.waterIntakeMl + ml });
    }
  };


  // Progress Calculations
  const currentBodyFat = userProfile.checkIns && userProfile.checkIns.length > 0 
      ? userProfile.checkIns[userProfile.checkIns.length - 1].bodyFatPercentage 
      : null;

  // Estimated Weight = Current Weight - Projected Loss (if positive)
  // Projected Weight Loss is calculated based on deficit over remaining time
  const estimatedFinalWeight = userProfile.weight - userProfile.projectedWeightLoss;
  const targetDateObj = new Date(userProfile.targetEndDate);
  const formattedTargetDate = targetDateObj.toLocaleDateString('pt-BR', {day: 'numeric', month: 'short'});

  // Days Remaining Calculation
  const diffTime = targetDateObj.getTime() - new Date().getTime();
  const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const isExpired = daysRemaining < 0;

  // Water Calculation
  const waterPercent = Math.min(100, (dailyLog.waterIntakeMl / userProfile.targetWaterIntake) * 100);

  // Today's Workout Lookup
  const daysWorkout = userProfile.workoutPlan?.find(p => p.dayOfWeek === currentDate.getDay());

  // Determine current image to show in gallery
  const currentGalleryImage = galleryTab === 'body' 
    ? sortedCheckIns[galleryIndex]?.photoUrl 
    : sortedCheckIns[galleryIndex]?.facePhotoUrl;

  const triggerImport = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-6 relative">
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={onImport} 
        accept=".json" 
        className="hidden" 
      />

      {/* Check-In Modal */}
      {isCheckInOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-[#1A1D23] rounded border border-[#242833] w-full max-w-md p-6 max-h-[90vh] overflow-y-auto custom-scrollbar">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="font-bold text-xl text-[#E6E8EB] flex items-center gap-2 uppercase tracking-wide">
                        <Scale className="w-5 h-5 text-[#F2B705]" /> Check-in
                    </h2>
                    <button onClick={() => setIsCheckInOpen(false)}><X className="w-5 h-5 text-[#A1A6B0] hover:text-[#E6E8EB]" /></button>
                </div>
                
                <div className="space-y-4">
                    <div>
                        <label className="block text-[10px] font-bold text-[#A1A6B0] uppercase tracking-wider mb-1">Peso Atual (kg)</label>
                        <input 
                          type="number" 
                          value={checkInWeight} 
                          onChange={e => setCheckInWeight(Number(e.target.value))} 
                          className="w-full bg-[#0F1115] border border-[#242833] p-2 rounded outline-none focus:border-[#F2B705] text-[#E6E8EB]" 
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-[10px] font-bold text-[#A1A6B0] uppercase tracking-wider mb-1">Cintura (cm)</label>
                            <input 
                              type="number" 
                              value={checkInWaist} 
                              onChange={e => setCheckInWaist(e.target.value)} 
                              placeholder="0.0" 
                              className="w-full bg-[#0F1115] border border-[#242833] p-2 rounded outline-none focus:border-[#F2B705] text-[#E6E8EB]" 
                            />
                        </div>
                        <div>
                            <label className="block text-[10px] font-bold text-[#A1A6B0] uppercase tracking-wider mb-1">Pescoço (cm)</label>
                            <input 
                              type="number" 
                              value={checkInNeck} 
                              onChange={e => setCheckInNeck(e.target.value)} 
                              placeholder="0.0" 
                              className="w-full bg-[#0F1115] border border-[#242833] p-2 rounded outline-none focus:border-[#F2B705] text-[#E6E8EB]" 
                            />
                        </div>
                    </div>
                    {userProfile.gender === Gender.Female && (
                         <div>
                            <label className="block text-[10px] font-bold text-[#A1A6B0] uppercase tracking-wider mb-1">Quadril (cm)</label>
                            <input 
                              type="number" 
                              value={checkInHip} 
                              onChange={e => setCheckInHip(e.target.value)} 
                              placeholder="0.0" 
                              className="w-full bg-[#0F1115] border border-[#242833] p-2 rounded outline-none focus:border-[#F2B705] text-[#E6E8EB]" 
                            />
                        </div>
                    )}

                    <div className="border-t border-[#242833] pt-4">
                        <label className="block text-[10px] font-bold text-[#A1A6B0] uppercase tracking-wider mb-2">Fotos de Progresso</label>
                        <div className="grid grid-cols-2 gap-3">
                           {/* Body Photo Upload */}
                           <div className="relative">
                               <input type="file" id="body-upload" accept="image/*" onChange={(e) => handlePhotoUpload(e, 'body')} className="hidden"/>
                               <label htmlFor="body-upload" className="flex flex-col items-center justify-center h-32 bg-[#0F1115] border border-[#242833] border-dashed rounded cursor-pointer hover:bg-[#15171C] transition-colors overflow-hidden">
                                   {checkInPhoto ? (
                                     <img src={checkInPhoto} alt="Body" className="w-full h-full object-cover" />
                                   ) : (
                                     <>
                                       <Camera className="w-6 h-6 text-[#A1A6B0] mb-1" />
                                       <span className="text-[10px] text-[#A1A6B0] font-bold uppercase">Corpo</span>
                                     </>
                                   )}
                               </label>
                           </div>

                           {/* Face Photo Upload */}
                           <div className="relative">
                               <input type="file" id="face-upload" accept="image/*" onChange={(e) => handlePhotoUpload(e, 'face')} className="hidden"/>
                               <label htmlFor="face-upload" className="flex flex-col items-center justify-center h-32 bg-[#0F1115] border border-[#242833] border-dashed rounded cursor-pointer hover:bg-[#15171C] transition-colors overflow-hidden">
                                   {checkInFacePhoto ? (
                                     <img src={checkInFacePhoto} alt="Face" className="w-full h-full object-cover" />
                                   ) : (
                                     <>
                                       <Smile className="w-6 h-6 text-[#A1A6B0] mb-1" />
                                       <span className="text-[10px] text-[#A1A6B0] font-bold uppercase">Rosto</span>
                                     </>
                                   )}
                               </label>
                           </div>
                        </div>
                    </div>

                    <button onClick={submitCheckIn} className="w-full bg-[#F2B705] text-[#0F1115] py-3 rounded font-bold hover:bg-[#D9A404] mt-4 uppercase tracking-wide">
                        Salvar Evolução
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* Progress Charts Modal */}
      {isProgressChartsOpen && (
          <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
              <div className="bg-[#1A1D23] rounded border border-[#242833] w-full max-w-4xl p-4 md:p-6 shadow-2xl flex flex-col max-h-[90vh]">
                  <div className="flex justify-between items-center mb-6">
                      <h2 className="font-bold text-xl text-[#E6E8EB] flex items-center gap-2 uppercase tracking-wide">
                          <ChartIcon className="w-5 h-5 text-[#F2B705]" /> Gráficos de Evolução
                      </h2>
                      <button onClick={() => setIsProgressChartsOpen(false)}>
                          <X className="w-5 h-5 text-[#A1A6B0] hover:text-[#E6E8EB]" />
                      </button>
                  </div>

                  {/* Tabs */}
                  <div className="flex gap-4 mb-6 border-b border-[#242833] pb-1">
                      <button 
                          onClick={() => setProgressChartTab('weight')}
                          className={`pb-2 px-4 text-sm font-bold uppercase tracking-wider transition-colors ${progressChartTab === 'weight' ? 'text-[#F2B705] border-b-2 border-[#F2B705]' : 'text-[#A1A6B0] hover:text-[#E6E8EB]'}`}
                      >
                          Peso Corporal
                      </button>
                      <button 
                          onClick={() => setProgressChartTab('load')}
                          className={`pb-2 px-4 text-sm font-bold uppercase tracking-wider transition-colors ${progressChartTab === 'load' ? 'text-[#F2B705] border-b-2 border-[#F2B705]' : 'text-[#A1A6B0] hover:text-[#E6E8EB]'}`}
                      >
                          Cargas (PR)
                      </button>
                  </div>

                  <div className="flex-1 min-h-[300px] bg-[#0F1115] rounded border border-[#242833] p-4 relative overflow-hidden">
                      
                      {progressChartTab === 'weight' && (
                          <div className="w-full h-full flex flex-col animate-fade-in">
                              {sortedCheckIns.length > 0 ? (
                                  <ResponsiveContainer width="100%" height="100%">
                                      <LineChart data={sortedCheckIns}>
                                          <CartesianGrid strokeDasharray="3 3" stroke="#242833" vertical={false} />
                                          <XAxis 
                                            dataKey="date" 
                                            tick={{fill: '#A1A6B0', fontSize: 10}} 
                                            tickFormatter={(val) => {
                                                const d = new Date(val);
                                                return `${d.getDate()}/${d.getMonth()+1}`;
                                            }}
                                            axisLine={{stroke: '#242833'}}
                                          />
                                          <YAxis 
                                            domain={['dataMin - 2', 'dataMax + 2']} 
                                            tick={{fill: '#A1A6B0', fontSize: 10}}
                                            axisLine={{stroke: '#242833'}}
                                            unit="kg"
                                          />
                                          <Tooltip 
                                            contentStyle={{backgroundColor: '#1A1D23', borderColor: '#242833', color: '#E6E8EB'}} 
                                            itemStyle={{color: '#F2B705'}}
                                            labelStyle={{color: '#A1A6B0', marginBottom: '0.25rem'}}
                                            labelFormatter={(val) => new Date(val).toLocaleDateString()}
                                          />
                                          <Line 
                                            type="monotone" 
                                            dataKey="weight" 
                                            stroke="#F2B705" 
                                            strokeWidth={3} 
                                            dot={{r: 4, fill: '#1A1D23', stroke: '#F2B705', strokeWidth: 2}} 
                                            activeDot={{r: 6, fill: '#F2B705'}}
                                          />
                                      </LineChart>
                                  </ResponsiveContainer>
                              ) : (
                                  <div className="flex-1 flex flex-col items-center justify-center text-[#4B505C]">
                                      <Scale className="w-12 h-12 mb-2 opacity-20" />
                                      <p className="text-sm">Nenhum check-in registrado ainda.</p>
                                  </div>
                              )}
                          </div>
                      )}

                      {progressChartTab === 'load' && (
                          <div className="w-full h-full flex flex-col animate-fade-in">
                              <div className="mb-4 flex justify-between items-center z-10 relative">
                                  <label className="text-xs font-bold text-[#A1A6B0] uppercase mr-2">Exercício:</label>
                                  <div className="relative flex-1 max-w-xs">
                                      <select 
                                          value={selectedExerciseForChart}
                                          onChange={(e) => setSelectedExerciseForChart(e.target.value)}
                                          className="w-full bg-[#1A1D23] border border-[#242833] text-[#E6E8EB] text-sm rounded px-3 py-2 outline-none focus:border-[#F2B705] appearance-none cursor-pointer"
                                      >
                                          {getAllPlanExercises().length === 0 && <option value="">Sem exercícios cadastrados</option>}
                                          {getAllPlanExercises().map(ex => (
                                              <option key={ex} value={ex}>{ex}</option>
                                          ))}
                                      </select>
                                      <ChevronRight className="w-4 h-4 text-[#A1A6B0] absolute right-3 top-2.5 rotate-90 pointer-events-none" />
                                  </div>
                              </div>

                              <div className="flex-1 relative">
                                  {selectedExerciseForChart ? (
                                      (() => {
                                          const data = getExerciseHistory(selectedExerciseForChart);
                                          if (data.length < 2) {
                                              return (
                                                  <div className="w-full h-full flex flex-col items-center justify-center text-[#4B505C]">
                                                      <Dumbbell className="w-12 h-12 mb-2 opacity-20" />
                                                      <p className="text-sm">Dados insuficientes para gráfico (mínimo 2 registros).</p>
                                                  </div>
                                              );
                                          }
                                          return (
                                              <ResponsiveContainer width="100%" height="100%">
                                                  <LineChart data={data}>
                                                      <CartesianGrid strokeDasharray="3 3" stroke="#242833" vertical={false} />
                                                      <XAxis 
                                                        dataKey="date" 
                                                        tick={{fill: '#A1A6B0', fontSize: 10}} 
                                                        tickFormatter={(val) => {
                                                            const d = new Date(val);
                                                            return `${d.getDate()}/${d.getMonth()+1}`;
                                                        }}
                                                        axisLine={{stroke: '#242833'}}
                                                      />
                                                      <YAxis 
                                                        domain={['auto', 'auto']} 
                                                        tick={{fill: '#A1A6B0', fontSize: 10}}
                                                        axisLine={{stroke: '#242833'}}
                                                        unit="kg"
                                                      />
                                                      <Tooltip 
                                                        contentStyle={{backgroundColor: '#1A1D23', borderColor: '#242833', color: '#E6E8EB'}} 
                                                        itemStyle={{color: '#F2B705'}}
                                                        labelStyle={{color: '#A1A6B0', marginBottom: '0.25rem'}}
                                                        labelFormatter={(val) => new Date(val).toLocaleDateString()}
                                                      />
                                                      <Line 
                                                        type="monotone" 
                                                        dataKey="weight" 
                                                        stroke="#F2B705" 
                                                        strokeWidth={3} 
                                                        dot={{r: 4, fill: '#1A1D23', stroke: '#F2B705', strokeWidth: 2}} 
                                                        activeDot={{r: 6, fill: '#F2B705'}}
                                                      />
                                                  </LineChart>
                                              </ResponsiveContainer>
                                          );
                                      })()
                                  ) : (
                                      <div className="w-full h-full flex flex-col items-center justify-center text-[#4B505C]">
                                          <p className="text-sm">Selecione um exercício para ver a evolução.</p>
                                      </div>
                                  )}
                              </div>
                          </div>
                      )}
                  </div>
              </div>
          </div>
      )}

      {/* Editor Modal */}
      {isEditorOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1A1D23] rounded border border-[#242833] shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
             <div className="p-4 border-b border-[#242833] flex justify-between items-center bg-[#15171C]">
                <h2 className="font-bold text-lg text-[#E6E8EB] flex items-center gap-2 uppercase tracking-wider">
                    <Dumbbell className="w-5 h-5 text-[#F2B705]" /> Editor ATLASR
                </h2>
                <button onClick={() => setIsEditorOpen(false)} className="text-[#A1A6B0] hover:text-[#E6E8EB]">
                    <X className="w-6 h-6" />
                </button>
             </div>
             
             {/* Days of week selector - Scrollbar visible here */}
             <div className="flex border-b border-[#242833] overflow-x-auto bg-[#0F1115]">
                {editingPlan.map((day) => (
                    <button
                        key={day.dayOfWeek}
                        onClick={() => setActiveEditorDay(day.dayOfWeek)}
                        className={`px-4 py-3 text-sm font-bold whitespace-nowrap transition-colors uppercase ${
                            activeEditorDay === day.dayOfWeek 
                            ? 'text-[#F2B705] border-b-2 border-[#F2B705] bg-[#1A1D23]' 
                            : 'text-[#A1A6B0] hover:text-[#E6E8EB] hover:bg-[#15171C]'
                        }`}
                    >
                        {getDayName(day.dayOfWeek).split('-')[0]} 
                    </button>
                ))}
             </div>

             <div className="p-6 overflow-y-auto flex-1 bg-[#1A1D23]">
                <div className="mb-6">
                    <label className="block text-[10px] font-bold text-[#A1A6B0] uppercase tracking-wider mb-1">Grupo Muscular Principal</label>
                    <input 
                        type="text" 
                        value={editingPlan[activeEditorDay]?.muscleGroup || ''}
                        onChange={(e) => updateDayMuscle(e.target.value)}
                        placeholder="Ex: Peito e Tríceps"
                        className="w-full text-lg font-bold border-b border-[#242833] focus:border-[#F2B705] outline-none py-2 text-[#E6E8EB] bg-transparent placeholder-[#4B505C]"
                    />
                </div>

                <div>
                    <div className="flex justify-between items-center mb-3">
                        <label className="text-[10px] font-bold text-[#A1A6B0] uppercase tracking-wider">Exercícios</label>
                        <button onClick={addExercise} className="text-[10px] flex items-center gap-1 text-[#0F1115] bg-[#F2B705] font-bold hover:bg-[#D9A404] px-2 py-1 rounded uppercase tracking-wide">
                            <Plus className="w-3 h-3" /> Adicionar
                        </button>
                    </div>
                    
                    <div className="space-y-3">
                        {editingPlan[activeEditorDay]?.exercises.length === 0 && (
                            <p className="text-sm text-[#4B505C] italic text-center py-4 bg-[#0F1115] rounded border border-[#242833]">Nenhum exercício adicionado para {getDayName(activeEditorDay)}.</p>
                        )}
                        {editingPlan[activeEditorDay]?.exercises.map((ex, idx) => (
                            <div key={idx} className="flex flex-col md:flex-row gap-2 items-start md:items-center animate-fade-in bg-[#0F1115] p-3 rounded border border-[#242833]">
                                {/* Type Selector */}
                                <div className="w-full md:w-32 flex-shrink-0">
                                  <select 
                                    value={ex.type || 'strength'} 
                                    onChange={(e) => updateExercise(idx, 'type', e.target.value)}
                                    className="w-full text-[10px] font-bold uppercase border border-[#242833] rounded px-2 py-2 outline-none focus:border-[#F2B705] bg-[#1A1D23] text-[#E6E8EB]"
                                  >
                                    <option value="strength">Força</option>
                                    <option value="cardio">Cardio</option>
                                  </select>
                                </div>

                                <div className="flex-1 w-full">
                                    <input 
                                        type="text" 
                                        value={ex.name}
                                        onChange={(e) => updateExercise(idx, 'name', e.target.value)}
                                        placeholder="Nome do exercício"
                                        className="w-full text-sm border border-[#242833] rounded px-3 py-2 outline-none focus:border-[#F2B705] bg-[#1A1D23] text-[#E6E8EB] placeholder-[#4B505C]"
                                    />
                                </div>

                                <div className="w-full md:w-32 flex-shrink-0">
                                    {ex.type === 'cardio' ? (
                                      <div className="relative">
                                         <Timer className="w-4 h-4 text-[#A1A6B0] absolute left-2 top-2.5" />
                                         <input 
                                            type="text" 
                                            value={ex.duration || ''}
                                            onChange={(e) => updateExercise(idx, 'duration', e.target.value)}
                                            placeholder="30min"
                                            className="w-full text-sm border border-[#242833] rounded pl-8 pr-2 py-2 outline-none focus:border-[#F2B705] bg-[#1A1D23] text-[#E6E8EB] placeholder-[#4B505C]"
                                        />
                                      </div>
                                    ) : (
                                      <div className="relative">
                                        <Activity className="w-4 h-4 text-[#A1A6B0] absolute left-2 top-2.5" />
                                        <input 
                                            type="text" 
                                            value={ex.setsReps || ''}
                                            onChange={(e) => updateExercise(idx, 'setsReps', e.target.value)}
                                            placeholder="4x12"
                                            className="w-full text-sm border border-[#242833] rounded pl-8 pr-2 py-2 outline-none focus:border-[#F2B705] bg-[#1A1D23] text-[#E6E8EB] placeholder-[#4B505C]"
                                        />
                                      </div>
                                    )}
                                </div>
                                <button onClick={() => removeExercise(idx)} className="p-2 text-[#4B505C] hover:text-red-500 transition-colors self-end md:self-auto">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
             </div>

             <div className="p-4 border-t border-[#242833] bg-[#15171C] flex justify-end gap-3">
                 <button onClick={() => setIsEditorOpen(false)} className="px-4 py-2 text-sm font-bold text-[#A1A6B0] hover:text-[#E6E8EB] uppercase">Cancelar</button>
                 <button onClick={saveEditor} className="px-6 py-2 text-sm font-bold bg-[#F2B705] text-[#0F1115] rounded hover:bg-[#D9A404] flex items-center gap-2 uppercase tracking-wide">
                    <Save className="w-4 h-4" /> Salvar Treino
                 </button>
             </div>
          </div>
        </div>
      )}

      {/* Top Navigation Bar */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-2">
        <div>
          <h1 className="text-2xl font-bold text-[#E6E8EB] tracking-tight uppercase">ATLASR <span className="text-[#F2B705] text-lg">/</span> {userProfile.name}</h1>
          <p className="text-[#A1A6B0] text-xs font-medium hidden md:block uppercase tracking-wider">Treine. Registre. Evolua.</p>
        </div>

        {/* Date Navigator - Fixed Width */}
        <div className="flex items-center bg-[#1A1D23] rounded-full border border-[#242833] p-1 px-2">
          <button onClick={() => changeDate(-1)} className="p-2 hover:bg-[#242833] rounded-full text-[#A1A6B0] hover:text-[#E6E8EB] transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex flex-col items-center w-48 cursor-pointer justify-center" onClick={goToToday}>
             <span className="text-sm font-bold text-[#E6E8EB] flex items-center gap-2 uppercase">
               <Calendar className="w-3 h-3 text-[#F2B705]" />
               {formatDateDisplay(currentDate)}
             </span>
             {!isToday && <span className="text-[10px] text-[#F2B705] font-bold">VOLTAR P/ HOJE</span>}
          </div>
          <button onClick={() => changeDate(1)} className="p-2 hover:bg-[#242833] rounded-full text-[#A1A6B0] hover:text-[#E6E8EB] transition-colors">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-3">
            {shouldShowCheckInAlert() && (
                <button 
                    onClick={handleOpenCheckIn}
                    className="text-[10px] bg-red-900/30 text-red-500 border border-red-900/50 px-3 py-1.5 rounded font-bold flex items-center gap-1 transition-colors animate-pulse uppercase"
                >
                    <AlertCircle className="w-3 h-3" /> Check-in
                </button>
            )}
            
            <div className="flex items-center gap-1 bg-[#1A1D23] rounded border border-[#242833] p-1">
               <button 
                   onClick={onExport}
                   className="text-[10px] text-[#A1A6B0] hover:text-[#F2B705] px-2 py-1 rounded flex items-center gap-1 transition-colors"
                   title="Exportar Backup (Salvar Arquivo)"
               >
                   <Download className="w-3 h-3" />
               </button>
               <div className="w-[1px] h-3 bg-[#242833]"></div>
               <button 
                   onClick={triggerImport}
                   className="text-[10px] text-[#A1A6B0] hover:text-[#E6E8EB] px-2 py-1 rounded flex items-center gap-1 transition-colors"
                   title="Importar Backup"
               >
                   <Upload className="w-3 h-3" />
               </button>
            </div>

            <button 
                onClick={openEditor}
                className="text-[10px] bg-[#242833] text-[#E6E8EB] px-3 py-1.5 rounded font-bold flex items-center gap-1 border border-[#F2B705]/30 hover:border-[#F2B705] transition-colors uppercase tracking-wide"
            >
                <Dumbbell className="w-3 h-3 text-[#F2B705]" /> Editor
            </button>
            <button 
            onClick={onReset}
            className="text-xs text-[#4B505C] hover:text-red-500 flex items-center gap-1"
            title="Resetar App"
            >
            <RefreshCcw className="w-3 h-3" />
            </button>
        </div>
      </div>

      {/* TODAY'S WORKOUT SUMMARY CARD - Always Visible */}
      <div className="bg-[#1A1D23] border border-[#242833] rounded p-5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#F2B705] opacity-5 rounded-full blur-3xl -z-0"></div>
          <div className="flex justify-between items-start relative z-10">
             <div>
                <h2 className="text-lg font-bold flex items-center gap-2 mb-1 text-[#E6E8EB] uppercase tracking-wide">
                   <BicepsFlexed className="w-5 h-5 text-[#F2B705]" /> Treino do Dia
                </h2>
                {daysWorkout && daysWorkout.muscleGroup ? (
                   <div>
                       <p className="text-[#A1A6B0] text-sm font-bold uppercase">{daysWorkout.muscleGroup}</p>
                       <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-2">
                          {daysWorkout.exercises.map((ex, i) => (
                              <div key={i} className="bg-[#0F1115] border border-[#242833] rounded px-3 py-2 text-xs">
                                  <span className="font-bold text-[#E6E8EB] block truncate">{ex.name}</span>
                                  {ex.type === 'cardio' ? (
                                    <span className="text-[#A1A6B0] flex items-center gap-1 mt-1"><Timer className="w-3 h-3" /> {ex.duration || '30m'}</span>
                                  ) : (
                                    <span className="text-[#A1A6B0] flex items-center gap-1 mt-1"><Activity className="w-3 h-3" /> {ex.setsReps || '3x12'}</span>
                                  )}
                              </div>
                          ))}
                       </div>
                   </div>
                ) : (
                   <div className="flex items-center gap-2 mt-2">
                       <Sofa className="w-5 h-5 text-[#4B505C]" />
                       <span className="text-[#4B505C] text-sm">Descanso ou sem plano.</span>
                   </div>
                )}
             </div>
             {/* Decorative */}
             <div className="hidden md:block opacity-10">
                 <Dumbbell className="w-16 h-16 text-[#E6E8EB]" />
             </div>
          </div>
      </div>

      {/* Macro Summary Row */}
      <div className="grid grid-cols-3 gap-2 md:gap-4 mb-2">
         <div className="bg-[#1A1D23] py-3 px-1 md:p-4 rounded border border-[#242833] flex flex-col items-center justify-center shadow-sm overflow-hidden">
             <span className="text-[10px] font-bold text-[#A1A6B0] uppercase tracking-widest text-center w-full truncate">Carboidratos</span>
             <div className="text-xl font-bold text-[#E6E8EB] mt-1">{dailyLog.macrosConsumed.carbs}<span className="text-xs text-[#F2B705]">g</span></div>
         </div>
         <div className="bg-[#1A1D23] py-3 px-1 md:p-4 rounded border border-[#242833] flex flex-col items-center justify-center shadow-sm overflow-hidden">
             <span className="text-[10px] font-bold text-[#A1A6B0] uppercase tracking-widest text-center w-full truncate">Gorduras</span>
             <div className="text-xl font-bold text-[#E6E8EB] mt-1">{dailyLog.macrosConsumed.fat}<span className="text-xs text-[#F2B705]">g</span></div>
         </div>
         <div className="bg-[#1A1D23] py-3 px-1 md:p-4 rounded border border-[#242833] flex flex-col items-center justify-center shadow-sm overflow-hidden">
             <span className="text-[10px] font-bold text-[#A1A6B0] uppercase tracking-widest text-center w-full truncate">Proteínas</span>
             <div className="text-xl font-bold text-[#E6E8EB] mt-1">{dailyLog.macrosConsumed.protein}<span className="text-xs text-[#F2B705]">g</span></div>
         </div>
      </div>

      {/* Main Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* NEW Calories Card (Radial) */}
        <div className="bg-[#1A1D23] p-6 rounded border border-[#242833] flex flex-col items-center justify-center relative">
          <h3 className="text-[#A1A6B0] font-bold text-[10px] uppercase tracking-widest absolute top-4 left-4">Calorias</h3>
          <div className="w-48 h-48 relative">
             <ResponsiveContainer width="100%" height="100%">
               <RadialBarChart 
                  innerRadius="80%" 
                  outerRadius="100%" 
                  barSize={8} 
                  data={radialData} 
                  startAngle={90} 
                  endAngle={-270}
                >
                 <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                 <RadialBar
                   background={{ fill: '#242833' }}
                   dataKey="value"
                   cornerRadius={10}
                 />
               </RadialBarChart>
             </ResponsiveContainer>
             <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className={`text-3xl font-bold ${isOverBudget ? 'text-red-500' : 'text-[#E6E8EB]'}`}>
                   {dailyLog.caloriesConsumed}
                </span>
                <span className="text-[10px] text-[#A1A6B0] font-bold mt-1">/ {userProfile.targetDailyCalories} kcal</span>
             </div>
          </div>
        </div>

        {/* Projection Card / Check-in Info */}
        <div className="bg-[#1A1D23] p-6 rounded border border-[#242833] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <Target className="w-5 h-5 text-[#F2B705]" />
                    <h3 className="text-[#E6E8EB] font-bold uppercase tracking-wider text-sm">Progresso</h3>
                </div>
                <div className="flex gap-2">
                   <button 
                        onClick={() => setIsProgressChartsOpen(true)}
                        className="text-[#A1A6B0] hover:text-[#F2B705] p-1.5 rounded hover:bg-[#242833] transition-colors"
                        title="Ver Gráficos"
                    >
                        <ChartIcon className="w-4 h-4" />
                    </button>
                   <button 
                        onClick={() => setIsGalleryOpen(true)}
                        className="text-[#A1A6B0] hover:text-[#F2B705] p-1.5 rounded hover:bg-[#242833] transition-colors"
                        title="Ver Galeria"
                    >
                        <Images className="w-4 h-4" />
                    </button>
                    <button 
                        onClick={handleOpenCheckIn}
                        className="text-[#A1A6B0] hover:text-[#F2B705] p-1.5 rounded hover:bg-[#242833] transition-colors"
                        title="Atualizar Check-in"
                    >
                        <Plus className="w-4 h-4" />
                    </button>
                </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="flex flex-col">
                   <span className="text-[10px] text-[#A1A6B0] font-bold uppercase mb-1">Peso Atual</span>
                   <div className="flex items-end gap-1">
                      <span className="text-2xl font-bold text-[#E6E8EB]">{userProfile.weight}</span>
                      <span className="text-xs text-[#A1A6B0] mb-1">kg</span>
                   </div>
                </div>
                <div className="flex flex-col">
                   <span className="text-[10px] text-[#A1A6B0] font-bold uppercase mb-1">Gordura (BF)</span>
                   <div className="flex items-end gap-1">
                      <span className="text-2xl font-bold text-[#E6E8EB]">{currentBodyFat || '--'}</span>
                      <span className="text-xs text-[#A1A6B0] mb-1">%</span>
                   </div>
                </div>
            </div>
          </div>

          <div className="bg-[#0F1115] rounded p-3 border border-[#242833]">
             <div className="flex items-center justify-between mb-2">
                 <span className="text-[10px] font-bold text-[#A1A6B0] flex items-center gap-1 uppercase">
                    <Calendar className="w-3 h-3" /> {formattedTargetDate}
                 </span>
                 <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wide ${isExpired ? 'bg-[#242833] text-[#A1A6B0]' : 'bg-[#F2B705] text-[#0F1115]'}`}>
                    {isExpired ? 'FIM' : daysRemaining === 0 ? 'HOJE' : `${daysRemaining} DIAS`}
                 </span>
             </div>
             <div className="flex items-end gap-2">
                <span className="text-3xl font-bold text-[#E6E8EB]">{estimatedFinalWeight.toFixed(1)}</span>
                <span className="text-xs font-bold text-[#A1A6B0] mb-1">kg (est)</span>
                {userProfile.projectedWeightLoss > 0 ? (
                    <TrendingDown className="w-5 h-5 text-green-500 mb-1 ml-auto" />
                ) : (
                    <TrendingUp className="w-5 h-5 text-[#F2B705] mb-1 ml-auto" />
                )}
             </div>
          </div>
        </div>

        {/* Offline Insight Card */}
        <div className="bg-gradient-to-br from-[#1A1D23] to-[#0F1115] p-6 rounded border border-[#242833] text-[#E6E8EB] flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-full h-1 bg-gradient-to-r from-transparent via-[#F2B705] to-transparent opacity-50"></div>
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-5 h-5 text-[#F2B705]" />
              <h3 className="font-bold text-lg uppercase tracking-wider">Coach Atlas</h3>
            </div>
            <p className="text-[#A1A6B0] text-sm italic min-h-[60px]">
              {aiTip || (isToday ? "Toque no botão para receber uma análise do dia." : "Análise disponível apenas para o dia atual.")}
            </p>
          </div>
          {isToday && (
            <button 
              onClick={fetchAdvice}
              disabled={loadingAi}
              className="relative z-10 mt-4 w-full bg-[#242833] hover:bg-[#F2B705] hover:text-[#0F1115] border border-[#242833] rounded py-2 text-xs font-bold uppercase tracking-wider transition-all"
            >
              {loadingAi ? "ANALISANDO..." : "DICA DO DIA"}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DailyLogger 
          currentLog={dailyLog} 
          onUpdateLog={handleUpdateLog} 
          userProfile={userProfile}
          selectedDate={currentDate}
          onUpdateProfile={onUpdateProfile}
          getExerciseHistory={getExerciseHistory}
        />
        
        <div className="flex flex-col gap-6 h-[520px]">
          {/* Hydration Card */}
          <div className="bg-[#1A1D23] p-6 rounded border border-[#242833] flex flex-col relative overflow-hidden flex-1 group">
              <div className="flex justify-between items-start z-10 mb-4">
                <div>
                    <h3 className="text-lg font-bold text-[#E6E8EB] flex items-center gap-2 uppercase tracking-wide">
                      Hidratação
                    </h3>
                    <p className="text-[10px] text-[#A1A6B0] font-bold uppercase">Meta: {userProfile.targetWaterIntake}ml</p>
                </div>
                <div className="bg-[#0F1115] text-[#06b6d4] border border-[#06b6d4]/30 px-3 py-1 rounded text-xs font-bold">
                    {Math.round(waterPercent)}%
                </div>
              </div>

              <div className="flex-1 flex items-center justify-center relative z-10">
                  <div className="relative w-32 h-40 border-4 border-[#242833] rounded-b-3xl rounded-t-lg bg-[#0F1115] overflow-hidden shadow-inner transform scale-90 origin-center">
                        {/* Water Level */}
                        <div 
                          className="absolute bottom-0 left-0 w-full bg-[#06b6d4] transition-all duration-1000 ease-out opacity-80"
                          style={{ height: `${waterPercent}%` }}
                        >
                            <div className="w-full h-1 bg-[#22d3ee] absolute top-0 shadow-[0_0_10px_#22d3ee]"></div>
                        </div>
                        
                        {/* Glass Glare */}
                        <div className="absolute top-2 right-3 w-1 h-32 bg-white/5 rounded-full blur-[1px]"></div>

                        <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-xl font-bold text-[#E6E8EB] drop-shadow-md">
                              {dailyLog.waterIntakeMl}<span className="text-xs font-normal opacity-70">ml</span>
                            </span>
                        </div>
                  </div>
              </div>
              
              <div className="z-10 mt-auto pt-4 flex gap-2 justify-center">
                  <div className="relative flex-1 max-w-[140px]">
                      <select 
                        value={waterInput}
                        onChange={(e) => setWaterInput(e.target.value)}
                        className="w-full appearance-none bg-[#0F1115] border border-[#242833] text-[#E6E8EB] text-xs rounded pl-3 pr-8 py-2 outline-none focus:border-[#06b6d4] shadow-sm font-bold"
                      >
                        <option value="200">200ml</option>
                        <option value="250">250ml</option>
                        <option value="500">500ml</option>
                        <option value="1000">1L</option>
                      </select>
                      <Droplets className="w-3 h-3 text-[#06b6d4] absolute right-3 top-2.5 pointer-events-none" />
                  </div>
                  <button 
                    onClick={handleAddWater}
                    className="bg-[#06b6d4] text-[#0F1115] rounded px-3 py-1 hover:bg-[#0891b2] transition-colors shadow-sm flex items-center justify-center font-bold"
                    title="Adicionar Água"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
              </div>
          </div>

          {/* Music Player Card */}
          <div className={`rounded-[12px] shadow-sm h-[152px] shrink-0 relative overflow-hidden group transition-all ${dailyLog.songOfTheDay ? 'bg-transparent' : 'bg-[#121212] border border-[#242833]'}`}>
            {dailyLog.songOfTheDay ? (
                 <>
                    {getSpotifyEmbedUrl(dailyLog.songOfTheDay) ? (
                        <iframe 
                            className="w-full h-full rounded-[12px]"
                            style={{ border: 0, backgroundColor: '#121212' }}
                            src={getSpotifyEmbedUrl(dailyLog.songOfTheDay)} 
                            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" 
                            loading="lazy"
                            title="Spotify Player"
                        ></iframe>
                    ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-white bg-[#121212]">
                             <p className="text-xs text-white/50 mb-2">URL inválida</p>
                             <button onClick={handleRemoveSong} className="text-xs underline text-white">Tentar novamente</button>
                        </div>
                    )}
                    
                    {/* Delete Button - Top Left */}
                    <button 
                        onClick={handleRemoveSong}
                        className="absolute top-2 left-2 bg-black/70 text-white p-2 rounded-full hover:bg-red-600 transition-all z-20 opacity-0 group-hover:opacity-100 backdrop-blur-sm shadow-lg scale-90 hover:scale-100"
                        title="Remover Música"
                    >
                        <Trash2 className="w-3 h-3" />
                    </button>
                 </>
            ) : (
                <div className="flex flex-col items-center justify-center h-full text-center space-y-3 px-4">
                    <div className="flex items-center gap-2 text-white">
                        <Music className="w-5 h-5 text-[#1DB954]" />
                        <h3 className="text-sm font-bold">Música do Dia</h3>
                    </div>
                    <div className="w-full flex gap-2">
                        <input 
                            type="text"
                            value={songUrlInput}
                            onChange={e => setSongUrlInput(e.target.value)}
                            placeholder="Link do Spotify..."
                            className="flex-1 bg-[#242424] border border-[#242424] rounded-full px-4 py-2 text-xs text-white placeholder:text-[#A7A7A7] focus:ring-1 focus:ring-[#1DB954] outline-none"
                        />
                        <button 
                            onClick={handleSaveSong}
                            disabled={!songUrlInput}
                            className="bg-[#1DB954] text-black p-2 rounded-full hover:bg-[#1ed760] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                        >
                            <Plus className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};