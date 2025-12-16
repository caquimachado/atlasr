import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Droplets, Utensils, Dumbbell, Sparkles, ListPlus, CheckCircle2, Coffee, Sun, Moon, Cookie, Timer, Activity, ListChecks, CheckSquare, Square, Trash2, X, Save, LineChart as ChartIcon, Trophy, ChevronRight } from 'lucide-react';
import { DailyLog, Workout, FoodEntry, MacroNutrients, UserProfile, MealCategory, Habit, ExerciseLog } from '../types';
import { getDayName } from '../utils/calculations';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface DailyLoggerProps {
  onUpdateLog: (log: Partial<DailyLog>) => void;
  currentLog: DailyLog;
  userProfile: UserProfile;
  selectedDate: Date;
  onUpdateProfile: (profile: UserProfile) => void;
  getExerciseHistory?: (exerciseName: string) => { date: string, weight: number }[];
}

export const DailyLogger: React.FC<DailyLoggerProps> = ({ onUpdateLog, currentLog, userProfile, selectedDate, onUpdateProfile, getExerciseHistory }) => {
  const [activeTab, setActiveTab] = useState<'food' | 'workout' | 'habits' | 'pr'>('food');
  
  // Manual Food States
  const [foodName, setFoodName] = useState('');
  const [foodCategory, setFoodCategory] = useState<MealCategory>('breakfast');
  const [caloriesInput, setCaloriesInput] = useState('');
  const [proteinInput, setProteinInput] = useState('');
  const [carbsInput, setCarbsInput] = useState('');
  const [fatInput, setFatInput] = useState('');

  // Workout States
  const [workoutType, setWorkoutType] = useState('');
  const [workoutDuration, setWorkoutDuration] = useState('');
  
  // Detailed Logging Modal State
  const [isLogWorkoutOpen, setIsLogWorkoutOpen] = useState(false);
  const [loggingExercises, setLoggingExercises] = useState<ExerciseLog[]>([]);

  // PR Tab State
  const [prInputs, setPrInputs] = useState<Record<string, string>>({});

  // Chart Modal State
  const [chartExerciseName, setChartExerciseName] = useState<string | null>(null);
  const [chartData, setChartData] = useState<{ date: string, weight: number }[]>([]);

  // Habit States
  const [newHabitName, setNewHabitName] = useState('');

  // Determine Today's Plan based on selectedDate
  const dayOfWeek = selectedDate.getDay();
  const todaysPlan = userProfile.workoutPlan?.find(p => p.dayOfWeek === dayOfWeek);

  // Extract Unique Strength Exercises for PR Tab
  const uniqueStrengthExercises = useMemo(() => {
      if (!userProfile.workoutPlan) return [];
      const exercises = new Set<string>();
      
      userProfile.workoutPlan.forEach(day => {
          day.exercises.forEach(ex => {
              if (ex.type === 'strength') {
                  exercises.add(ex.name);
              }
          });
      });
      
      return Array.from(exercises).sort();
  }, [userProfile.workoutPlan]);

  useEffect(() => {
    // If there is a plan for today, pre-fill the workout type
    if (todaysPlan && todaysPlan.muscleGroup && !workoutType) {
        setWorkoutType(`Treino: ${todaysPlan.muscleGroup}`);
    }
  }, [todaysPlan, selectedDate]);

  const addFoodEntry = (name: string, cal: number, prot: number, carbs: number, fat: number) => {
    const newEntry: FoodEntry = {
        id: Date.now().toString(),
        name,
        calories: cal,
        macros: { protein: prot, carbs: carbs, fat: fat },
        category: foodCategory
    };

    const newMacros = {
        protein: currentLog.macrosConsumed.protein + prot,
        carbs: currentLog.macrosConsumed.carbs + carbs,
        fat: currentLog.macrosConsumed.fat + fat,
    };

    onUpdateLog({
        caloriesConsumed: currentLog.caloriesConsumed + cal,
        macrosConsumed: newMacros,
        foodHistory: [...currentLog.foodHistory, newEntry]
    });

    setFoodName('');
    setCaloriesInput('');
    setProteinInput('');
    setCarbsInput('');
    setFatInput('');
  };

  const handleManualFoodSubmit = () => {
    const cal = parseInt(caloriesInput) || 0;
    const prot = parseInt(proteinInput) || 0;
    const carb = parseInt(carbsInput) || 0;
    const fat = parseInt(fatInput) || 0;

    if (foodName && cal > 0) {
        addFoodEntry(foodName, cal, prot, carb, fat);
    }
  };

  const handleAddWorkout = () => {
    const duration = parseInt(workoutDuration);
    if (workoutType && !isNaN(duration) && duration > 0) {
      const newWorkout: Workout = {
        id: Date.now().toString(),
        type: workoutType,
        durationMinutes: duration,
        caloriesBurnedEstimate: duration * 6, // Estimate 6cal/min for weightlifting
        exercisesPerformed: todaysPlan?.exercises.map(e => e.name),
        detailedExercises: [] // No details for manual entry for now
      };
      onUpdateLog({ workouts: [...currentLog.workouts, newWorkout] });
      setWorkoutType('');
      setWorkoutDuration('');
    }
  };

  // Open the modal to log detailed exercises
  const initiateScheduledWorkoutLog = () => {
      if (!todaysPlan) return;
      
      // Prep initial state for the modal
      const exercisesToLog: ExerciseLog[] = todaysPlan.exercises.map(ex => ({
          name: ex.name,
          setsReps: ex.setsReps || '3x12',
          weight: 0 // Default 0
      }));
      
      setLoggingExercises(exercisesToLog);
      setIsLogWorkoutOpen(true);
  };

  const updateLoggingExercise = (index: number, field: keyof ExerciseLog, value: any) => {
      const newExercises = [...loggingExercises];
      // @ts-ignore
      newExercises[index][field] = value;
      setLoggingExercises(newExercises);
  };

  const submitScheduledWorkout = () => {
      if (!todaysPlan) return;
      const duration = 60; // Assume 60 mins for scheduled workout
      
      const newWorkout: Workout = {
          id: Date.now().toString(),
          type: `Treino: ${todaysPlan.muscleGroup}`,
          durationMinutes: duration,
          caloriesBurnedEstimate: duration * 6,
          exercisesPerformed: loggingExercises.map(e => e.name),
          detailedExercises: loggingExercises
      };
      
      onUpdateLog({ workouts: [...currentLog.workouts, newWorkout] });
      setIsLogWorkoutOpen(false);
  };

  // PR Tab Functions
  const handlePrInputChange = (exerciseName: string, value: string) => {
      setPrInputs(prev => ({...prev, [exerciseName]: value}));
  };

  const savePrLog = (exerciseName: string) => {
      const weight = parseFloat(prInputs[exerciseName]);
      if (!weight || weight <= 0) return;

      // Check if there is already a "Registro de Carga" workout today
      const prWorkoutIndex = currentLog.workouts.findIndex(w => w.type === 'Registro de Carga');
      
      const newExerciseLog: ExerciseLog = {
          name: exerciseName,
          setsReps: '1x1 (PR Update)', // Marker
          weight: weight
      };

      let updatedWorkouts = [...currentLog.workouts];

      if (prWorkoutIndex > -1) {
          // Append to existing PR workout
          const existingWorkout = updatedWorkouts[prWorkoutIndex];
          const updatedDetails = [...(existingWorkout.detailedExercises || []), newExerciseLog];
          updatedWorkouts[prWorkoutIndex] = { ...existingWorkout, detailedExercises: updatedDetails };
      } else {
          // Create new workout container for PRs
          const newWorkout: Workout = {
              id: Date.now().toString(),
              type: 'Registro de Carga',
              durationMinutes: 0,
              caloriesBurnedEstimate: 0,
              exercisesPerformed: [exerciseName],
              detailedExercises: [newExerciseLog]
          };
          updatedWorkouts.push(newWorkout);
      }

      onUpdateLog({ workouts: updatedWorkouts });
      setPrInputs(prev => ({...prev, [exerciseName]: ''})); // Clear input
      alert(`Carga de ${weight}kg registrada para ${exerciseName}!`);
  };

  const handleOpenChart = (exerciseName: string) => {
      if (!getExerciseHistory) return;
      const data = getExerciseHistory(exerciseName);
      
      if (data.length < 2) {
          alert("Registre cargas para este exercício em pelo menos 2 dias diferentes para ver o gráfico de evolução.");
          return;
      }
      
      setChartData(data);
      setChartExerciseName(exerciseName);
  };

  const getExerciseMax = (exerciseName: string) => {
    if (!getExerciseHistory) return 0;
    const history = getExerciseHistory(exerciseName);
    if (history.length === 0) return 0;
    // Return max weight ever recorded
    return Math.max(...history.map(h => h.weight));
  };

  const isScheduledWorkoutDone = currentLog.workouts.some(w => w.type.includes(todaysPlan?.muscleGroup || "xyz"));

  // Habit Logic
  const handleCreateHabit = () => {
      if (!newHabitName.trim()) return;
      
      const newHabit: Habit = {
          id: Date.now().toString(),
          name: newHabitName
      };

      // Add to user profile (persistent)
      onUpdateProfile({
          ...userProfile,
          habits: [...(userProfile.habits || []), newHabit]
      });
      setNewHabitName('');
  };

  const handleDeleteHabit = (id: string) => {
      if(confirm('Deseja excluir este hábito da sua rotina?')) {
          onUpdateProfile({
              ...userProfile,
              habits: (userProfile.habits || []).filter(h => h.id !== id)
          });
      }
  };

  const toggleHabit = (habitId: string) => {
      const isCompleted = currentLog.completedHabitIds?.includes(habitId);
      
      let newCompletedIds;
      if (isCompleted) {
          newCompletedIds = currentLog.completedHabitIds.filter(id => id !== habitId);
      } else {
          newCompletedIds = [...(currentLog.completedHabitIds || []), habitId];
      }

      onUpdateLog({ completedHabitIds: newCompletedIds });
  };

  const getMealIcon = (cat: MealCategory) => {
      switch(cat) {
          case 'breakfast': return <Coffee className="w-3 h-3 text-[#F2B705]" />;
          case 'lunch': return <Sun className="w-3 h-3 text-[#F2B705]" />;
          case 'snack': return <Cookie className="w-3 h-3 text-[#F2B705]" />;
          case 'dinner': return <Moon className="w-3 h-3 text-[#F2B705]" />;
          default: return <Utensils className="w-3 h-3 text-[#A1A6B0]" />;
      }
  };
  
  const getMealLabel = (cat: MealCategory) => {
      switch(cat) {
          case 'breakfast': return 'Café da Manhã';
          case 'lunch': return 'Almoço';
          case 'snack': return 'Lanche';
          case 'dinner': return 'Jantar';
          default: return 'Refeição';
      }
  };

  return (
    <div className="bg-[#1A1D23] rounded border border-[#242833] p-6 h-[520px] flex flex-col relative">
      
      {/* Log Workout Modal */}
      {isLogWorkoutOpen && (
          <div className="absolute inset-0 z-20 bg-[#1A1D23] p-4 flex flex-col overflow-y-auto custom-scrollbar">
              <div className="flex justify-between items-center mb-4 border-b border-[#242833] pb-2">
                  <h3 className="font-bold text-[#E6E8EB] flex items-center gap-2 uppercase">
                      <Dumbbell className="w-5 h-5 text-[#F2B705]" /> Registrar Cargas
                  </h3>
                  <button onClick={() => setIsLogWorkoutOpen(false)}>
                      <X className="w-5 h-5 text-[#A1A6B0] hover:text-[#E6E8EB]" />
                  </button>
              </div>
              <div className="space-y-4 flex-1">
                  {loggingExercises.map((ex, idx) => (
                      <div key={idx} className="bg-[#0F1115] p-3 rounded border border-[#242833]">
                          <div className="flex justify-between mb-2">
                              <span className="font-bold text-sm text-[#E6E8EB]">{ex.name}</span>
                              <span className="text-xs text-[#A1A6B0]">{ex.setsReps}</span>
                          </div>
                          <div className="flex items-center gap-2">
                              <label className="text-[10px] uppercase font-bold text-[#A1A6B0]">Carga (Kg)</label>
                              <input 
                                type="number" 
                                value={ex.weight === 0 ? '' : ex.weight}
                                onChange={(e) => updateLoggingExercise(idx, 'weight', Number(e.target.value))}
                                placeholder="0"
                                className="flex-1 bg-[#1A1D23] border border-[#242833] text-[#E6E8EB] p-2 rounded text-sm focus:border-[#F2B705] outline-none"
                              />
                          </div>
                      </div>
                  ))}
              </div>
              <button 
                onClick={submitScheduledWorkout}
                className="mt-4 w-full bg-[#F2B705] text-[#0F1115] py-3 rounded font-bold uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-[#D9A404]"
              >
                  <Save className="w-4 h-4" /> Salvar Treino
              </button>
          </div>
      )}

      {/* Chart Modal */}
      {chartExerciseName && (
          <div className="absolute inset-0 z-30 bg-[#1A1D23] p-4 flex flex-col animate-fade-in">
              <div className="flex justify-between items-center mb-4 border-b border-[#242833] pb-2">
                  <h3 className="font-bold text-[#E6E8EB] flex items-center gap-2 uppercase truncate max-w-[80%]">
                      <ChartIcon className="w-5 h-5 text-[#F2B705]" /> {chartExerciseName}
                  </h3>
                  <button onClick={() => setChartExerciseName(null)}>
                      <X className="w-5 h-5 text-[#A1A6B0] hover:text-[#E6E8EB]" />
                  </button>
              </div>
              <div className="flex-1 bg-[#0F1115] rounded border border-[#242833] p-2 flex items-center justify-center">
                 <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                        <XAxis 
                            dataKey="date" 
                            tick={{fill: '#A1A6B0', fontSize: 10}} 
                            tickFormatter={(val) => {
                                const d = new Date(val);
                                return `${d.getDate()}/${d.getMonth()+1}`;
                            }}
                        />
                        <YAxis tick={{fill: '#A1A6B0', fontSize: 10}} domain={['auto', 'auto']} />
                        <Tooltip 
                            contentStyle={{backgroundColor: '#1A1D23', borderColor: '#242833', color: '#E6E8EB'}} 
                            labelStyle={{color: '#A1A6B0'}}
                            labelFormatter={(val) => new Date(val).toLocaleDateString()}
                        />
                        <Line type="monotone" dataKey="weight" stroke="#F2B705" strokeWidth={2} dot={{r: 4, fill: '#F2B705'}} />
                    </LineChart>
                 </ResponsiveContainer>
              </div>
              <div className="mt-2 text-center">
                  <p className="text-[10px] text-[#A1A6B0] uppercase tracking-wider">Evolução de Carga (kg)</p>
              </div>
          </div>
      )}

      <h3 className="text-lg font-semibold text-[#E6E8EB] mb-4 shrink-0 flex items-center gap-2">
         <span className="w-1 h-5 bg-[#F2B705] rounded-full"></span>
         Registro Diário - {getDayName(dayOfWeek)}
      </h3>
      
      {/* Main Tabs */}
      <div className="flex space-x-2 mb-6 border-b border-[#242833] pb-0 shrink-0 overflow-x-auto">
        <button 
          onClick={() => setActiveTab('food')}
          className={`pb-3 text-xs font-bold uppercase tracking-wider transition-colors px-4 flex items-center justify-center gap-2 whitespace-nowrap ${activeTab === 'food' ? 'text-[#F2B705] border-b-2 border-[#F2B705]' : 'text-[#A1A6B0] hover:text-[#E6E8EB]'}`}
        >
          <Utensils className="w-4 h-4" />
          DIETA
        </button>
        <button 
          onClick={() => setActiveTab('workout')}
          className={`pb-3 text-xs font-bold uppercase tracking-wider transition-colors px-4 flex items-center justify-center gap-2 whitespace-nowrap ${activeTab === 'workout' ? 'text-[#F2B705] border-b-2 border-[#F2B705]' : 'text-[#A1A6B0] hover:text-[#E6E8EB]'}`}
        >
          <Dumbbell className="w-4 h-4" />
          TREINO
        </button>
        <button 
          onClick={() => setActiveTab('pr')}
          className={`pb-3 text-xs font-bold uppercase tracking-wider transition-colors px-4 flex items-center justify-center gap-2 whitespace-nowrap ${activeTab === 'pr' ? 'text-[#F2B705] border-b-2 border-[#F2B705]' : 'text-[#A1A6B0] hover:text-[#E6E8EB]'}`}
        >
          <Trophy className="w-4 h-4" />
          PRs
        </button>
        <button 
          onClick={() => setActiveTab('habits')}
          className={`pb-3 text-xs font-bold uppercase tracking-wider transition-colors px-4 flex items-center justify-center gap-2 whitespace-nowrap ${activeTab === 'habits' ? 'text-[#F2B705] border-b-2 border-[#F2B705]' : 'text-[#A1A6B0] hover:text-[#E6E8EB]'}`}
        >
          <ListChecks className="w-4 h-4" />
          HÁBITOS
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
        {activeTab === 'food' && (
          <div className="animate-fade-in">
            {/* Meal Type Selector */}
            <div className="grid grid-cols-4 gap-2 mb-4">
                {(['breakfast', 'lunch', 'snack', 'dinner'] as MealCategory[]).map(cat => (
                    <button
                        key={cat}
                        onClick={() => setFoodCategory(cat)}
                        className={`flex flex-col items-center justify-center p-2 rounded border transition-all ${
                            foodCategory === cat 
                            ? 'bg-[#242833] border-[#F2B705] text-[#E6E8EB]' 
                            : 'bg-[#0F1115] border-[#242833] text-[#A1A6B0] hover:bg-[#15171C]'
                        }`}
                    >
                        {getMealIcon(cat)}
                        <span className="text-[10px] mt-1 font-bold uppercase">{getMealLabel(cat).split(' ')[0]}</span>
                    </button>
                ))}
            </div>

            <div className="space-y-3">
                    <input 
                    type="text" 
                    value={foodName}
                    onChange={(e) => setFoodName(e.target.value)}
                    placeholder="Nome do alimento"
                    className="w-full bg-[#0F1115] border border-[#242833] rounded px-4 py-3 focus:border-[#F2B705] outline-none text-[#E6E8EB] placeholder-[#4B505C]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                    <input type="number" value={caloriesInput} onChange={e => setCaloriesInput(e.target.value)} placeholder="Calorias (kcal)" className="bg-[#0F1115] border border-[#242833] rounded px-3 py-2 text-sm outline-none text-[#E6E8EB] focus:border-[#F2B705] placeholder-[#4B505C]" />
                    <input type="number" value={proteinInput} onChange={e => setProteinInput(e.target.value)} placeholder="Proteína (g)" className="bg-[#0F1115] border border-[#242833] rounded px-3 py-2 text-sm outline-none text-[#E6E8EB] focus:border-[#F2B705] placeholder-[#4B505C]" />
                    <input type="number" value={carbsInput} onChange={e => setCarbsInput(e.target.value)} placeholder="Carbo (g)" className="bg-[#0F1115] border border-[#242833] rounded px-3 py-2 text-sm outline-none text-[#E6E8EB] focus:border-[#F2B705] placeholder-[#4B505C]" />
                    <input type="number" value={fatInput} onChange={e => setFatInput(e.target.value)} placeholder="Gordura (g)" className="bg-[#0F1115] border border-[#242833] rounded px-3 py-2 text-sm outline-none text-[#E6E8EB] focus:border-[#F2B705] placeholder-[#4B505C]" />
                    </div>
                    <button onClick={handleManualFoodSubmit} className="w-full bg-[#F2B705] text-[#0F1115] rounded py-2 text-xs font-bold uppercase tracking-wider hover:bg-[#D9A404]">Adicionar</button>
            </div>

            {/* Food History List */}
            <div className="mt-6 border-t border-[#242833] pt-4">
                <h4 className="text-xs font-bold text-[#A1A6B0] mb-3 uppercase tracking-wider">Registros de Hoje</h4>
                {currentLog.foodHistory.length === 0 ? (
                    <p className="text-xs text-[#4B505C] italic text-center py-4">Nenhuma refeição registrada.</p>
                ) : (
                    <div className="space-y-2 pr-1">
                        {currentLog.foodHistory.slice().reverse().map((food) => (
                            <div key={food.id} className="flex justify-between items-center text-sm bg-[#0F1115] p-3 rounded border border-[#242833] hover:border-[#F2B705] transition-colors">
                                <div className="flex items-center gap-3">
                                    <div className="bg-[#242833] p-1.5 rounded">
                                        {getMealIcon(food.category || 'snack')}
                                    </div>
                                    <div>
                                        <span className="font-semibold text-[#E6E8EB] block">{food.name}</span>
                                        <span className="text-[10px] text-[#A1A6B0] uppercase font-bold">{getMealLabel(food.category || 'snack')}</span>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <span className="font-bold text-[#F2B705] block">{food.calories} kcal</span>
                                    <span className="text-[10px] text-[#A1A6B0]">P:{food.macros.protein} C:{food.macros.carbs} G:{food.macros.fat}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
          </div>
        )}

        {activeTab === 'workout' && (
          <div className="animate-fade-in space-y-4">
             {todaysPlan && todaysPlan.muscleGroup ? (
                <div className="bg-[#0F1115] border border-[#242833] rounded p-4 mb-4 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-[#F2B705]"></div>
                    <div className="flex justify-between items-start mb-3">
                        <div>
                            <span className="text-[10px] text-[#F2B705] font-bold uppercase tracking-widest">Foco do Dia</span>
                            <h4 className="text-lg font-bold text-[#E6E8EB]">{todaysPlan.muscleGroup}</h4>
                        </div>
                        {isScheduledWorkoutDone ? (
                            <span className="bg-[#1A1D23] text-[#F2B705] border border-[#F2B705] text-[10px] px-2 py-1 rounded font-bold flex items-center gap-1 uppercase">
                                <CheckCircle2 className="w-3 h-3" /> Concluído
                            </span>
                        ) : (
                            <button 
                                onClick={initiateScheduledWorkoutLog}
                                className="bg-[#242833] text-[#E6E8EB] text-[10px] px-3 py-1.5 rounded border border-[#F2B705] hover:bg-[#F2B705] hover:text-[#0F1115] transition-colors font-bold uppercase"
                            >
                                Marcar como Feito
                            </button>
                        )}
                    </div>
                    {todaysPlan.exercises.length > 0 && (
                        <div className="mt-3">
                            <p className="text-[10px] text-[#A1A6B0] mb-2 font-bold uppercase">Série Planejada</p>
                            <ul className="grid grid-cols-2 gap-2">
                                {todaysPlan.exercises.map((ex, idx) => (
                                    <li key={idx} className="text-xs bg-[#1A1D23] p-2 rounded border border-[#242833] text-[#E6E8EB] flex justify-between items-center group cursor-pointer hover:border-[#F2B705] transition-all" onClick={() => handleOpenChart(ex.name)}>
                                        <div>
                                            <span className="font-medium block">{ex.name}</span>
                                            {ex.type === 'cardio' ? (
                                                <span className="text-[10px] text-[#A1A6B0] flex items-center gap-1"><Timer className="w-3 h-3" /> {ex.duration}</span>
                                            ) : (
                                                <span className="text-[10px] text-[#A1A6B0] flex items-center gap-1"><Activity className="w-3 h-3" /> {ex.setsReps}</span>
                                            )}
                                        </div>
                                        {/* Chart indicator */}
                                        <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                                            <ChartIcon className="w-4 h-4 text-[#F2B705]" />
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
             ) : (
                 <div className="text-center p-4 bg-[#0F1115] rounded border border-[#242833] mb-4">
                     <p className="text-sm text-[#A1A6B0]">Nenhum treino específico planejado para hoje.</p>
                 </div>
             )}

             <div className="border-t border-[#242833] pt-4">
                 <p className="text-xs font-bold text-[#A1A6B0] uppercase mb-3">Registro Manual / Extra</p>
                 <div className="space-y-3">
                    <div>
                    <label className="block text-[10px] font-bold text-[#A1A6B0] uppercase tracking-wider mb-1">Atividade</label>
                    <input 
                        type="text" 
                        value={workoutType}
                        onChange={(e) => setWorkoutType(e.target.value)}
                        placeholder="Ex: Cardio Extra..."
                        className="w-full bg-[#0F1115] border border-[#242833] rounded px-4 py-2 focus:border-[#F2B705] outline-none text-[#E6E8EB] placeholder-[#4B505C]"
                    />
                    </div>
                    <div>
                    <label className="block text-[10px] font-bold text-[#A1A6B0] uppercase tracking-wider mb-1">Duração (minutos)</label>
                    <input 
                        type="number" 
                        value={workoutDuration}
                        onChange={(e) => setWorkoutDuration(e.target.value)}
                        placeholder="Ex: 30"
                        className="w-full bg-[#0F1115] border border-[#242833] rounded px-4 py-2 focus:border-[#F2B705] outline-none text-[#E6E8EB] placeholder-[#4B505C]"
                    />
                    </div>
                    <button 
                        onClick={handleAddWorkout}
                        className="w-full bg-[#F2B705] text-[#0F1115] rounded py-2 font-bold uppercase tracking-wider hover:bg-[#D9A404] transition-colors text-xs"
                    >
                        REGISTRAR TREINO
                    </button>
                 </div>
              </div>
              
              <div className="mt-4">
                <h4 className="text-xs font-bold text-[#A1A6B0] uppercase mb-2">Histórico Hoje</h4>
                {currentLog.workouts.length === 0 ? (
                  <p className="text-xs text-[#4B505C] italic">Nada registrado ainda.</p>
                ) : (
                  <ul className="space-y-2">
                    {currentLog.workouts.map((w) => (
                      <li key={w.id} className="flex flex-col bg-[#0F1115] p-3 rounded text-sm text-[#E6E8EB] border border-[#242833]">
                        <div className="flex justify-between font-bold">
                             <span>{w.type} ({w.durationMinutes} min)</span>
                             <span className="text-[#F2B705]">~{w.caloriesBurnedEstimate} kcal</span>
                        </div>
                        {/* Show detailed exercises with weight if available */}
                        {w.detailedExercises && w.detailedExercises.length > 0 ? (
                            <div className="mt-2 grid grid-cols-2 gap-2">
                                {w.detailedExercises.map((ex, i) => (
                                    <div key={i} className="text-xs text-[#A1A6B0] flex justify-between bg-[#1A1D23] p-1 rounded px-2 cursor-pointer hover:text-[#F2B705]" onClick={() => handleOpenChart(ex.name)}>
                                        <span>{ex.name}</span>
                                        <span className="font-bold">{ex.weight > 0 ? `${ex.weight}kg` : '-'}</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            w.exercisesPerformed && w.exercisesPerformed.length > 0 && (
                                <span className="text-xs text-[#A1A6B0] mt-1 truncate">
                                    {w.exercisesPerformed.join(', ')}
                                </span>
                            )
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
          </div>
        )}

        {/* PR Tab Content */}
        {activeTab === 'pr' && (
             <div className="animate-fade-in">
                 <div className="mb-4">
                    <h4 className="text-xs font-bold text-[#A1A6B0] uppercase mb-3">Seus Exercícios de Força</h4>
                    {uniqueStrengthExercises.length === 0 ? (
                        <div className="text-center p-8 border border-[#242833] border-dashed rounded bg-[#0F1115]">
                            <Dumbbell className="w-8 h-8 text-[#242833] mx-auto mb-2" />
                            <p className="text-sm text-[#4B505C]">Nenhum exercício de força configurado no Editor.</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {uniqueStrengthExercises.map((exerciseName) => {
                                const maxWeight = getExerciseMax(exerciseName);
                                return (
                                    <div 
                                        key={exerciseName} 
                                        onClick={() => handleOpenChart(exerciseName)}
                                        className="bg-[#0F1115] p-3 rounded border border-[#242833] hover:border-[#F2B705] cursor-pointer group transition-all flex flex-col gap-2"
                                    >
                                        <div className="flex items-center justify-between w-full">
                                            <div className="flex items-center gap-3">
                                                <div className="bg-[#1A1D23] p-2 rounded text-[#F2B705] group-hover:bg-[#F2B705] group-hover:text-[#0F1115] transition-colors">
                                                    <Trophy className="w-4 h-4" />
                                                </div>
                                                <span className="font-bold text-sm text-[#E6E8EB]">{exerciseName}</span>
                                            </div>
                                            <div className="text-right">
                                                <span className="block text-[10px] text-[#A1A6B0] uppercase font-bold">Melhor Marca</span>
                                                <span className="text-sm font-bold text-[#E6E8EB]">{maxWeight > 0 ? `${maxWeight}kg` : '--'}</span>
                                            </div>
                                        </div>

                                        {/* Quick Log Area */}
                                        <div className="flex items-center gap-2 mt-2 pt-2 border-t border-[#242833]" onClick={(e) => e.stopPropagation()}>
                                            <label className="text-[10px] text-[#A1A6B0] uppercase font-bold whitespace-nowrap">Carga Hoje:</label>
                                            <input 
                                                type="number"
                                                placeholder="kg"
                                                value={prInputs[exerciseName] || ''}
                                                onChange={(e) => handlePrInputChange(exerciseName, e.target.value)}
                                                className="w-20 bg-[#1A1D23] border border-[#242833] rounded px-2 py-1 text-xs text-[#E6E8EB] focus:border-[#F2B705] outline-none"
                                            />
                                            <button 
                                                onClick={() => savePrLog(exerciseName)}
                                                className="bg-[#F2B705] text-[#0F1115] p-1 rounded hover:bg-[#D9A404] transition-colors"
                                                title="Salvar Carga"
                                            >
                                                <Save className="w-4 h-4" />
                                            </button>
                                             <button 
                                                onClick={() => handleOpenChart(exerciseName)}
                                                className="bg-[#242833] text-[#A1A6B0] p-1 rounded hover:text-[#E6E8EB] ml-auto"
                                                title="Ver Gráfico"
                                            >
                                                <ChartIcon className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                 </div>
             </div>
        )}

        {activeTab === 'habits' && (
            <div className="animate-fade-in">
                <div className="mb-4">
                   <h4 className="text-xs font-bold text-[#A1A6B0] uppercase mb-2">Adicionar Novo Hábito</h4>
                   <div className="flex gap-2">
                       <input 
                         type="text" 
                         value={newHabitName}
                         onChange={e => setNewHabitName(e.target.value)}
                         placeholder="Ex: Ler 10 páginas, Meditar..."
                         className="flex-1 bg-[#0F1115] border border-[#242833] rounded px-4 py-2 focus:border-[#F2B705] outline-none text-[#E6E8EB] placeholder-[#4B505C]"
                       />
                       <button onClick={handleCreateHabit} className="bg-[#F2B705] text-[#0F1115] rounded px-4 hover:bg-[#D9A404] transition-colors">
                           <Plus className="w-5 h-5" />
                       </button>
                   </div>
                </div>

                <div className="border-t border-[#242833] pt-4">
                    <h4 className="text-xs font-bold text-[#A1A6B0] mb-3 uppercase">Checklist Diário</h4>
                    {(!userProfile.habits || userProfile.habits.length === 0) ? (
                        <p className="text-xs text-[#4B505C] italic text-center py-4 bg-[#0F1115] rounded">
                            Você ainda não definiu nenhum hábito.
                        </p>
                    ) : (
                        <div className="space-y-2">
                            {userProfile.habits.map(habit => {
                                const isCompleted = currentLog.completedHabitIds?.includes(habit.id);
                                return (
                                    <div 
                                        key={habit.id} 
                                        className={`flex items-center justify-between p-3 rounded border transition-all ${
                                            isCompleted 
                                            ? 'bg-[#15171C] border-[#F2B705] shadow-sm' 
                                            : 'bg-[#0F1115] border-[#242833] hover:border-[#4B505C]'
                                        }`}
                                    >
                                        <div 
                                            className="flex items-center gap-3 flex-1 cursor-pointer"
                                            onClick={() => toggleHabit(habit.id)}
                                        >
                                            <div className={`transition-colors ${isCompleted ? 'text-[#F2B705]' : 'text-[#4B505C]'}`}>
                                                {isCompleted ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                                            </div>
                                            <span className={`font-medium ${isCompleted ? 'text-[#F2B705] line-through decoration-[#F2B705]/50' : 'text-[#E6E8EB]'}`}>
                                                {habit.name}
                                            </span>
                                        </div>
                                        <button 
                                            onClick={() => handleDeleteHabit(habit.id)}
                                            className="text-[#4B505C] hover:text-red-500 p-2 transition-colors"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {userProfile.habits && userProfile.habits.length > 0 && (
                    <div className="mt-4 text-center">
                         <span className="text-[10px] font-bold text-[#0F1115] bg-[#F2B705] px-3 py-1 rounded">
                            {currentLog.completedHabitIds?.length || 0} de {userProfile.habits.length} CONCLUÍDOS
                         </span>
                    </div>
                )}
            </div>
        )}
      </div>
    </div>
  );
};