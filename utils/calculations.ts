import { ActivityLevel, Gender } from '../types';

export const calculateBMR = (
  weight: number,
  height: number,
  age: number,
  gender: Gender
): number => {
  // Mifflin-St Jeor Equation
  let bmr = 10 * weight + 6.25 * height - 5 * age;
  if (gender === Gender.Male) {
    bmr += 5;
  } else {
    bmr -= 161;
  }
  return Math.round(bmr);
};

export const calculateTDEE = (bmr: number, activityLevel: ActivityLevel): number => {
  const multipliers: Record<ActivityLevel, number> = {
    [ActivityLevel.Sedentary]: 1.2,
    [ActivityLevel.Light]: 1.375,
    [ActivityLevel.Moderate]: 1.55,
    [ActivityLevel.Active]: 1.725,
    [ActivityLevel.VeryActive]: 1.9,
  };
  return Math.round(bmr * multipliers[activityLevel]);
};

export const calculateWaterNeed = (weight: number): number => {
  // General rule of thumb: ~35ml per kg of body weight
  return Math.round(weight * 35);
};

export const calculateProjectedWeightLoss = (
  currentWeight: number,
  tdee: number,
  dailyCalories: number,
  endDateStr: string
): number => {
  const today = new Date();
  const endDate = new Date(endDateStr);
  
  // Calculate difference in days
  const diffTime = Math.abs(endDate.getTime() - today.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return 0;

  // Calorie deficit per day
  const dailyDeficit = tdee - dailyCalories;
  
  // Total deficit over period
  const totalDeficit = dailyDeficit * diffDays;
  
  // 1kg of fat is approx 7700 kcal
  const weightLossKg = totalDeficit / 7700;
  
  return Number(weightLossKg.toFixed(2));
};

export const getLabelForActivity = (level: ActivityLevel): string => {
  switch (level) {
    case ActivityLevel.Sedentary: return "Sedentário (Pouco ou nenhum exercício)";
    case ActivityLevel.Light: return "Levemente Ativo (1-3 dias/semana)";
    case ActivityLevel.Moderate: return "Moderadamente Ativo (3-5 dias/semana)";
    case ActivityLevel.Active: return "Muito Ativo (6-7 dias/semana)";
    case ActivityLevel.VeryActive: return "Extremamente Ativo (Trabalho físico)";
    default: return "";
  }
};

export const getDayName = (dayIndex: number): string => {
  const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  return days[dayIndex];
};

/**
 * Calcula a gordura corporal usando o método da Marinha dos EUA.
 * Medidas em cm, Altura em cm.
 */
export const calculateBodyFat = (
    gender: Gender,
    waist: number,
    neck: number,
    height: number,
    hip: number = 0 // Required for females
): number => {
    let bodyFat = 0;
    
    if (gender === Gender.Male) {
        // Fórmula Masculina
        // 495 / (1.0324 - 0.19077 * log10(cintura - pescoço) + 0.15456 * log10(altura)) - 450
        const logWaistNeck = Math.log10(waist - neck);
        const logHeight = Math.log10(height);
        const denominator = 1.0324 - 0.19077 * logWaistNeck + 0.15456 * logHeight;
        bodyFat = (495 / denominator) - 450;
    } else {
        // Fórmula Feminina
        // 495 / (1.29579 - 0.35004 * log10(cintura + quadril - pescoço) + 0.22100 * log10(altura)) - 450
        const logWaistHipNeck = Math.log10(waist + hip - neck);
        const logHeight = Math.log10(height);
        const denominator = 1.29579 - 0.35004 * logWaistHipNeck + 0.22100 * logHeight;
        bodyFat = (495 / denominator) - 450;
    }

    // Ensure range is sane
    return Math.max(2, Math.min(60, Number(bodyFat.toFixed(1))));
};