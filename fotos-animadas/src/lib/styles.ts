/* Estilos de animação — compartilhado entre o funil e a página de upload pós-pagamento.
   "subtitle" é o texto exibido pro cliente (PT-BR). "videoPrompt" é a instrução em inglês
   usada de verdade na chamada da IA de vídeo — modelos de geração performam melhor com
   o prompt inteiro num só idioma, então mantemos os dois separados. */
export const ANIMATION_STYLES = [
  {
    id: "surpresa",
    emoji: "🪄",
    title: "Movimento Surpresa",
    subtitle:
      "Cada foto é única. Nossa IA analisa a sua e cria a melhor animação possível — perfeitamente combinada com o que há nela.",
    videoPrompt:
      "Add the single most natural motion that fits this exact photo, at normal real-time speed — read the scene and choose lifelike movement appropriate to it.",
  },
  {
    id: "aceno",
    emoji: "👋",
    title: "Aceno Amigável",
    subtitle: "Adicione um aceno natural e acolhedor — simples e receptivo.",
    videoPrompt: "The person gives a warm, natural, friendly wave toward the camera, at normal real-time speed.",
  },
  {
    id: "alegre",
    emoji: "😄",
    title: "Movimento Alegre",
    subtitle: "Vivo e divertido — perfeito para memórias felizes.",
    videoPrompt: "Joyful, lively natural motion at normal real-time speed — quick laughter, a happy smile growing, playful movement.",
  },
  {
    id: "abraco",
    emoji: "🤗",
    title: "Abraço Caloroso",
    subtitle: "Traga à vida a sensação de proximidade com um abraço gentil.",
    videoPrompt: "The people in the photo lean in and embrace each other in a warm hug, at normal real-time speed.",
  },
  {
    id: "beijo",
    emoji: "💋",
    title: "Beijo Doce",
    subtitle: "Demonstre afeto com um gesto suave e romântico.",
    videoPrompt: "An affectionate, romantic gesture at normal real-time speed — a kiss on the cheek or forehead.",
  },
  {
    id: "caminhada",
    emoji: "🚶",
    title: "Caminhada Natural",
    subtitle: "Adicione movimento calmo e realista, como se caminhassem pelo tempo.",
    videoPrompt: "Realistic walking motion at normal, natural walking speed, as if simply strolling forward.",
  },
  {
    id: "flores",
    emoji: "🌸",
    title: "Flores Desabrochando",
    subtitle:
      "Veja flores delicadas desabrochando ao redor da sua foto, adicionando um toque de vida e beleza.",
    videoPrompt: "Flowers blooming around the scene at a natural pace, adding a touch of life and beauty.",
  },
];
