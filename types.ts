
export enum Gender {
  Male = 'male',
  Female = 'female'
}

export enum ActivityLevel {
  Sedentary = 'sedentary', // Pouco ou nenhum exercício
  Light = 'light', // Exercício leve 1-3 dias/semana
  Moderate = 'moderate', // Exercício moderado 3-5 dias/semana
  Active = 'active', // Exercício pesado 6-7 dias/semana
  VeryActive = 'very_active' // Exercício muito pesado e trabalho físico
}

export type MealCategory = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export interface ExercisePlan {
  name: string;
  type: 'strength' | 'cardio';
  setsReps?: string; // Ex: "4x12" (Usado para força)
  duration?: string; // Ex: "30 min" (Usado para cardio)
}

export interface DayPlan {
  dayOfWeek: number; // 0 = Domingo, 1 = Segunda...
  muscleGroup: string; // Ex: "Peito e Tríceps" ou "Descanso"
  exercises: ExercisePlan[];
}

export interface CheckIn {
  id: string;
  date: string;
  weight: number;
  waistCircumference: number; // cm
  neckCircumference: number; // cm
  hipCircumference?: number; // cm (necessário para mulheres)
  bodyFatPercentage: number;
  photoUrl?: string; // Base64 image (Body)
  facePhotoUrl?: string; // Base64 image (Face)
}

export interface Habit {
  id: string;
  name: string;
}

export interface UserProfile {
  name: string;
  age: number;
  height: number; // cm
  weight: number; // kg
  gender: Gender;
  activityLevel: ActivityLevel;
  bmr: number; // Basal Metabolic Rate
  tdee: number; // Total Daily Energy Expenditure
  targetEndDate: string; // ISO date string
  targetDailyCalories: number;
  targetWaterIntake: number; // ml
  projectedWeightLoss: number; // kg
  workoutPlan: DayPlan[]; // Array de 7 dias
  checkIns: CheckIn[]; // Histórico de avaliações
  startDate: string; // Data de início do uso
  habits: Habit[]; // Lista de hábitos personalizados
}

export interface ExerciseLog {
  name: string;
  setsReps: string;
  weight: number;
}

export interface Workout {
  id: string;
  type: string;
  durationMinutes: number;
  caloriesBurnedEstimate: number;
  exercisesPerformed?: string[];
  detailedExercises?: ExerciseLog[];
}

export interface MacroNutrients {
  protein: number;
  carbs: number;
  fat: number;
}

export interface FoodEntry {
  id: string;
  name: string;
  calories: number;
  macros: MacroNutrients;
  category: MealCategory;
}

export interface DailyLog {
  date: string;
  caloriesConsumed: number;
  macrosConsumed: MacroNutrients;
  waterIntakeMl: number;
  workouts: Workout[];
  foodHistory: FoodEntry[];
  completedHabitIds: string[]; // IDs dos hábitos completados neste dia
  songOfTheDay?: string; // URL do Spotify
}