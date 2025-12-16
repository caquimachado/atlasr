import { UserProfile, DailyLog } from '../types';

// Função removida pois não há IA para analisar texto livre offline de forma eficiente.
// Retorna null para garantir compatibilidade se chamada acidentalmente.
export const analyzeNutrition = async (text: string): Promise<{ name: string; calories: number; protein: number; carbs: number; fat: number } | null> => {
  return null;
};

export const generatePlanAnalysis = async (profile: UserProfile): Promise<string> => {
  // Simula um "tempo de pensamento" curto para UX
  await new Promise(resolve => setTimeout(resolve, 800));

  const deficit = profile.tdee - profile.targetDailyCalories;
  
  if (deficit > 200) {
    // Perda de peso
    const phrases = [
      "Estratégia definida para queima de gordura. O déficit calórico é fundamental, mas mantenha o consumo de proteínas alto para preservar massa magra.",
      "Foco total em definição. Beba muita água para ajudar na saciedade e priorize alimentos com baixa densidade calórica.",
      "Plano de corte ativo. Seu sucesso virá da consistência nos treinos e respeito ao limite calórico diário."
    ];
    return phrases[Math.floor(Math.random() * phrases.length)];
  } else if (deficit < -200) {
    // Ganho de massa (Bulking)
    const phrases = [
      "Estratégia de superávit para hipertrofia. Treine pesado para converter essas calorias extras em músculo, não gordura.",
      "Foco em ganho de volume. Garanta que seu superávit venha de alimentos de qualidade e não pule refeições.",
      "Construção muscular ativada. O descanso é tão importante quanto o treino intenso para o seu crescimento."
    ];
    return phrases[Math.floor(Math.random() * phrases.length)];
  } else {
    // Manutenção / Recomposição
    const phrases = [
      "Estratégia de recomposição corporal. O objetivo é treinar com intensidade para melhorar a qualidade muscular mantendo o peso estável.",
      "Foco em performance e manutenção. Ajuste a ingestão conforme sua fome e energia nos treinos.",
      "Equilíbrio é a chave agora. Mantenha a constância na dieta e busque progredir as cargas nos treinos."
    ];
    return phrases[Math.floor(Math.random() * phrases.length)];
  }
};

export const generateDailyFeedback = async (log: DailyLog, profile: UserProfile): Promise<string> => {
  // Simula um "tempo de pensamento" curto para UX
  await new Promise(resolve => setTimeout(resolve, 500));

  const caloriesPercent = (log.caloriesConsumed / profile.targetDailyCalories) * 100;
  const waterPercent = (log.waterIntakeMl / profile.targetWaterIntake) * 100;
  const protein = log.macrosConsumed.protein;

  // Prioridade 1: Água muito baixa
  if (waterPercent < 40) {
    const waterPhrases = [
      "Sua hidratação está baixa hoje. O desempenho cai sem água!",
      "Lembre-se de beber água. Seus músculos precisam de hidratação.",
      "Dê um gole agora! Atingir a meta de água ajuda no metabolismo."
    ];
    return waterPhrases[Math.floor(Math.random() * waterPhrases.length)];
  }

  // Prioridade 2: Estourou calorias
  if (caloriesPercent > 110) {
    return "Você ultrapassou a meta calórica hoje. Tente compensar com uma caminhada ou ajuste amanhã.";
  }

  // Prioridade 3: Proteína baixa (Exemplo simplista: < 80g ou baseado em algo fixo, aqui genérico)
  if (protein < 80) {
    return "Atenção às proteínas! Elas são essenciais para sua recuperação muscular.";
  }

  // Prioridade 4: Calorias muito baixas (fim do dia assumido pelo contexto de uso, mas genérico)
  if (caloriesPercent < 50) {
    return "Você comeu muito pouco ainda. Seu corpo precisa de energia para funcionar!";
  }

  // Sucesso
  const successPhrases = [
    "Ótimo trabalho hoje! Mantenha essa consistência.",
    "Você está no caminho certo. Descanse bem para amanhã.",
    "Belo dia! Macros e treino alinhados trazem resultados.",
    "Segue o plano! A disciplina é a ponte entre metas e realizações.",
    "Tudo sob controle. Seu corpo agradece o esforço."
  ];

  return successPhrases[Math.floor(Math.random() * successPhrases.length)];
};