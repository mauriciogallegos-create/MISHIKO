import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChefHat,
  Flame,
  Hand,
  Heart,
  Keyboard,
  Mic,
  MicOff,
  Palette,
  Play,
  RotateCcw,
  Save,
  ShoppingBag,
  Sparkles,
  Sun,
  Utensils,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MICHI_GESTURES } from '../data/mishikoSeed';
import {
  getWhisperTranscriber,
  pickBestAudioMimeType,
  requestMicrophoneStream,
  transcribeAudioBlob,
} from '../services/universalVoice';
import {
  Dish,
  DishModifier,
  FurColor,
  KitchenOrder,
  MichiConfig,
  MichiGender,
  MichiGesture,
  MichiOutfit,
  MichiVoiceType,
} from '../types/mishiko';
import { DishImage } from './DishImage';

interface MichiHubScreenProps {
  dishes: Dish[];
  tableNumber: string;
  dinerName?: string;
  config: MichiConfig;
  initialSubView?: 'voz' | 'apariencia' | 'gestos';
  activeOrder?: KitchenOrder;
  onUpdateConfig: (next: MichiConfig) => void;
  onApplyGestureToMenu: (gesture: MichiGesture) => void;
  onAddParsedItemsToCart: (
    items: { dish: Dish; quantity: number; modifiers: DishModifier[] }[],
  ) => void;
  onGoToOrder?: () => void;
}

interface ParsedMatch {
  dish: Dish;
  quantity: number;
  modifiers: DishModifier[];
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'michi';
  text: string;
  time: string;
}

const FUR_OPTIONS: { color: FurColor; swatch: string; label: string }[] = [
  { color: 'Naranja', swatch: 'bg-gradient-to-br from-orange-500 to-amber-600', label: 'Michi Clásico (Negro / Naranja)' },
  { color: 'Blanco', swatch: 'bg-gradient-to-br from-white to-stone-200 border border-stone-300', label: 'Michita (Gata Blanca / Azul)' },
  { color: 'Gris', swatch: 'bg-gradient-to-br from-slate-400 to-slate-600', label: 'Michi Gris Carbón' },
  { color: 'Esmoquin', swatch: 'bg-gradient-to-br from-zinc-800 to-zinc-950', label: 'Michi Esmoquin Elegante' },
];

const OUTFIT_OPTIONS: { outfit: MichiOutfit; subtitle: string }[] = [
  { outfit: 'Corbatín', subtitle: 'Elegante' },
  { outfit: 'Delantal', subtitle: 'Maestro Chef' },
  { outfit: 'Sombrero', subtitle: 'Toque Gourmet' },
  { outfit: 'Campanilla', subtitle: 'Oro de Servicio' },
];

export const MichiHubScreen: React.FC<MichiHubScreenProps> = ({
  dishes,
  tableNumber,
  dinerName,
  config,
  initialSubView = 'voz',
  activeOrder,
  onUpdateConfig,
  onApplyGestureToMenu,
  onAddParsedItemsToCart,
  onGoToOrder,
}) => {
  const [subView, setSubView] = useState<'voz' | 'apariencia' | 'gestos'>(
    initialSubView,
  );

  // Género activo: prioriza config.gender o infiere por color blanco
  const catGender: MichiGender = config.gender || (config.furColor === 'Blanco' ? 'hembra' : 'macho');

  // Voice & NLP state
  const [isListening, setIsListening] = useState(false);
  const [secondsListening, setSecondsListening] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [showKeyboardInput, setShowKeyboardInput] = useState(true);
  const [micStatusMessage, setMicStatusMessage] = useState<string | null>(null);
  const [ttsWarning, setTtsWarning] = useState<string | null>(null);
  type MichiPoseType = 'saludo' | 'anotado' | 'listo' | 'satisfecho' | 'curioso' | 'sorprendido' | 'risa';
  const [michiPose, setMichiPose] = useState<MichiPoseType>('saludo');
  const [isJumping, setIsJumping] = useState(false);
  const [activeRec, setActiveRec] = useState<any>(null);
  const activeRecRef = useRef<any>(null);
  const textInputRef = useRef<HTMLInputElement>(null);
  const [voiceMode, setVoiceMode] = useState<'webspeech' | 'recorder' | 'transcribing'>('webspeech');
  const [whisperProgress, setWhisperProgress] = useState<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const speechTimerRef = useRef<number | null>(null);
  const speakFallbackTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const isSpeakingRef = useRef(false);

  const stopSpeaking = () => {
    if (speakFallbackTimerRef.current) {
      window.clearTimeout(speakFallbackTimerRef.current);
      speakFallbackTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
    (window as any).__michiActiveUtterance = null;
    setIsSpeaking(false);
    isSpeakingRef.current = false;
  };

  // Voces del sistema
  const [systemVoices, setSystemVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string>('');

  const firstName = dinerName ? dinerName.split(' ')[0] : '';

  // Historial de conversación para que lo que hable el usuario SE QUEDE en pantalla
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      sender: 'michi',
      text: catGender === 'hembra'
        ? `¡Hola${firstName ? `, ${firstName}` : ''}! Soy ${config.name}, tu mesera virtual de MISHIKO 🐾. Estoy lista para atenderte en Mesa #${tableNumber}. Pregúntame qué comida está lista o qué se te antoja disfrutar hoy.`
        : `¡Hola${firstName ? `, ${firstName}` : ''}! Soy ${config.name}, tu mesero virtual de MISHIKO 🐱. Tócame para interactuar o habla por el micrófono para pedir o consultar el estado de tu comanda en Mesa #${tableNumber}.`,
      time: 'Ahora',
    },
  ]);

  const [assistantReply, setAssistantReply] = useState<string>(
    chatMessages[0].text,
  );

  // Appearance local draft state
  const [draftConfig, setDraftConfig] = useState<MichiConfig>(config);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    setDraftConfig(config);
  }, [config]);

  // Gestures state
  const [gestureCategory, setGestureCategory] = useState<string>('Todas');
  const [selectedGesture, setSelectedGesture] = useState<MichiGesture>(
    () =>
      MICHI_GESTURES.find((g) => g.id === config.activeGestureId) ??
      MICHI_GESTURES[1],
  );
  const [isPlayingGesture, setIsPlayingGesture] = useState(false);

  // Cargar voces en español del navegador y detectar disponibilidad real de TTS
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setTtsWarning('Tu navegador no soporta síntesis de voz Web Speech. Michi responderá con efectos de sonido y texto.');
      return;
    }
    const updateVoices = () => {
      const allVoices = window.speechSynthesis.getVoices();
      const spanish = allVoices.filter((v) => v.lang.toLowerCase().startsWith('es'));
      const available = spanish.length > 0 ? spanish : allVoices;
      setSystemVoices(available);

      if (allVoices.length === 0) {
        setTtsWarning('Tu sistema no tiene voces TTS instaladas (ej. espeak-ng / speech-dispatcher en Linux). Michi usará efectos de sonido + chat escrito.');
      } else {
        setTtsWarning(null);
      }

      // Priorizar automáticamente la voz humana más realista y acorde al género
      const isHembra = catGender === 'hembra';
      const best = isHembra
        ? available.find((v) =>
            /natural|online|neural/i.test(v.name) &&
            /(salma|dalia|elvira|paulina|elena|sabina|helena|laura|monica|paloma|carmen|marta|conchita|lucia|victoria|female|mujer)/i.test(v.name)
          )
          || available.find((v) =>
            /(salma|dalia|elvira|paulina|elena|sabina|helena|laura|monica|paloma|carmen|marta|conchita|lucia|victoria|female|mujer)/i.test(v.name)
          )
          || available.find((v) =>
            v.lang.toLowerCase().startsWith('es') &&
            !/(jorge|alvaro|raul|pablo|enrique|diego|carlos|pedro|mateo|male|hombre|david|julio)/i.test(v.name)
          )
          || available.find((v) => v.lang.toLowerCase().startsWith('es'))
        : available.find((v) =>
            /natural|online|neural/i.test(v.name) &&
            /(jorge|alvaro|enrique|male|hombre)/i.test(v.name)
          )
          || available.find((v) =>
            /(jorge|alvaro|raul|pablo|enrique|diego|carlos|pedro|mateo|male|hombre)/i.test(v.name) &&
            v.lang.toLowerCase().startsWith('es')
          )
          || available.find((v) => v.lang.toLowerCase().startsWith('es'));

      if (best) {
        setSelectedVoiceName(best.name);
      }
    };
    updateVoices();
    window.speechSynthesis.onvoiceschanged = updateVoices;

    return () => {
      if (speechTimerRef.current) window.clearTimeout(speechTimerRef.current);
      if (speakFallbackTimerRef.current) window.clearTimeout(speakFallbackTimerRef.current);
      if (activeRecRef.current) {
        try { activeRecRef.current.stop(); } catch (_) {}
      }
      stopSpeaking();
    };
  }, [catGender]);

  useEffect(() => {
    setSubView(initialSubView);
  }, [initialSubView]);

  // Cronómetro durante la captura de audio
  useEffect(() => {
    if (!isListening) {
      setSecondsListening(0);
      return;
    }
    const id = window.setInterval(() => {
      setSecondsListening((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isListening]);

  // Imagen del gato según género y pose (Talking Tom style con 7 expresiones)
  const michiImages: Record<'macho' | 'hembra', Record<MichiPoseType, string>> = {
    macho: {
      saludo:      './assets/michi/michi-macho-saludo.png',
      anotado:     './assets/michi/michi-macho-anotado.png',
      listo:       './assets/michi/michi-macho-listo.png',
      satisfecho:  './assets/michi/michi-macho-satisfecho.png',
      curioso:     './assets/michi/michi-macho-curioso.png',
      sorprendido: './assets/michi/michi-macho-sorprendido.png',
      risa:        './assets/michi/michi-macho-risa.png',
    },
    hembra: {
      saludo:      './assets/michi/michi-hembra-saludo.png',
      anotado:     './assets/michi/michi-hembra-anotado.png',
      listo:       './assets/michi/michi-hembra-listo.png',
      satisfecho:  './assets/michi/michi-hembra-satisfecho.png',
      curioso:     './assets/michi/michi-hembra-curioso.png',
      sorprendido: './assets/michi/michi-hembra-sorprendido.png',
      risa:        './assets/michi/michi-hembra-risa.png',
    },
  };

  // Función para obtener la imagen exacta según género, color y atuendo
  const getCatSprite = (
    gender: MichiGender,
    color: FurColor,
    outfit: MichiOutfit,
    pose?: MichiPoseType
  ) => {
    const g = (gender || 'macho').toLowerCase() === 'hembra' ? 'hembra' : 'macho';
    const c = (color || 'Naranja').toLowerCase();
    const o = (outfit || 'Corbatín')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    if (pose && pose !== 'saludo' && c === 'naranja' && o === 'corbatin' && michiImages[g]?.[pose]) {
      return michiImages[g][pose];
    }
    return `./assets/michi/michi-${g}-${c}-${o}.png`;
  };

  const currentCatImage = getCatSprite(catGender, config.furColor, config.outfit, michiPose);

  // Pure synchronous Spanish NLP parser matching exact dishes & quantities without duplicates
  const parseDishesFromText = (rawText: string, dishList: Dish[]): ParsedMatch[] => {
    if (!rawText) return [];
    const text = rawText
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    const availableDishes = dishList.filter((d) => d.available);

    const extractQtyBefore = (keywords: string[]): number => {
      for (const kw of keywords) {
        const idx = text.indexOf(kw);
        if (idx !== -1) {
          const prefix = text.slice(Math.max(0, idx - 32), idx);
          if (/\b(seis|6)\b/.test(prefix)) return 6;
          if (/\b(cinco|5)\b/.test(prefix)) return 5;
          if (/\b(cuatro|4)\b/.test(prefix)) return 4;
          if (/\b(tres|3)\b/.test(prefix)) return 3;
          if (/\b(dos|2)\b/.test(prefix)) return 2;
          return 1;
        }
      }
      return 0;
    };

    const STOP_WORDS = new Set([
      'para', 'llevar', 'plato', 'platos', 'unidad', 'unidades', 'caliente', 'frio',
      'fria', 'dulce', 'salsa', 'arroz', 'pollo', 'cerdo', 'crema', 'vapor', 'michi',
      'mishiko', 'clasico', 'doble', 'estilo', 'nocturno', 'fusion', 'artesanal', 'nikkei',
    ]);

    const norm = (s: string) =>
      s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    const matches: ParsedMatch[] = [];
    const pickedFamilies = new Set<string>();

    // Familias principales para evitar agregar 3 ramen o 3 onigiris al decir solo "ramen" u "onigiri"
    const families: { key: string; regex: RegExp; defaultId: string; keywords: string[] }[] = [
      { key: 'ramen', regex: /\bramen\b/, defaultId: 'dish-ramen-criollo', keywords: ['ramen'] },
      { key: 'onigiri', regex: /\bonigir[ie]s?\b/, defaultId: 'dish-onigiri-salmon', keywords: ['onigiri', 'onigire', 'onigiris'] },
      { key: 'maki', regex: /\bmakis?\b/, defaultId: 'dish-maki-acevichado', keywords: ['maki', 'makis'] },
      { key: 'burger', regex: /\b(hamburguesa|smash|burger)\b/, defaultId: 'dish-smash-doble', keywords: ['hamburguesa', 'smash', 'burger'] },
      { key: 'gyoza', regex: /\bgyozas?\b/, defaultId: 'dish-gyozas-cerdo', keywords: ['gyoza', 'gyozas'] },
      { key: 'limonada', regex: /\b(limonada|hierbabuena)\b/, defaultId: 'dish-limonada-hierbabuena', keywords: ['limonada', 'hierbabuena'] },
      { key: 'pisco', regex: /\b(pisco|dragon sour)\b/, defaultId: 'dish-pisco-dragon-sour', keywords: ['pisco', 'dragon sour'] },
      { key: 'papas', regex: /\bpapas\b/, defaultId: 'dish-papas-rusticas', keywords: ['papas'] },
      { key: 'takoyaki', regex: /\btakoyaki\b/, defaultId: 'dish-takoyaki-osaka', keywords: ['takoyaki'] },
      { key: 'karaage', regex: /\bkaraage\b/, defaultId: 'dish-karaage-japones', keywords: ['karaage'] },
      { key: 'godzilla', regex: /\bgodzilla\b/, defaultId: 'dish-combo-godzilla', keywords: ['godzilla'] },
      { key: 'gaseosa', regex: /\b(gaseosa|ramune|soda)\b/, defaultId: 'dish-gaseosa-ramune', keywords: ['gaseosa', 'ramune', 'soda'] },
      { key: 'chicha', regex: /\bchicha\b/, defaultId: 'dish-chicha-morada-mishiko', keywords: ['chicha'] },
      { key: 'te', regex: /\b(te verde|jazmin)\b/, defaultId: 'dish-te-jazmin', keywords: ['te verde', 'jazmin'] },
    ];

    for (const fam of families) {
      if (!fam.regex.test(text)) continue;
      pickedFamilies.add(fam.key);
      // Buscar si el usuario especificó una variante exacta dentro de la familia (ej. "ramen miso", "onigiri atun")
      const familyDishes = availableDishes.filter((d) => {
        const dn = norm(d.name);
        return fam.keywords.some((k) => dn.includes(k)) || d.id === fam.defaultId;
      });
      let bestDish = familyDishes.find((d) => d.id === fam.defaultId) || familyDishes[0];
      let bestScore = 0;
      for (const fd of familyDishes) {
        const words = norm(fd.name).split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !STOP_WORDS.has(w));
        const score = words.filter((w) => text.includes(w)).length;
        if (score > bestScore) {
          bestScore = score;
          bestDish = fd;
        }
      }
      if (bestDish) {
        const qty = extractQtyBefore(fam.keywords) || 1;
        matches.push({ dish: bestDish, quantity: qty, modifiers: [] });
      }
    }

    // Buscar otros platos específicos que no pertenezcan a las familias ya detectadas
    for (const dish of availableDishes) {
      if (matches.some((m) => m.dish.id === dish.id)) continue;
      const dn = norm(dish.name);
      if (Array.from(pickedFamilies).some((fk) => dn.includes(fk))) continue;
      const nameWords = dn
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length > 4 && !STOP_WORDS.has(w));
      const matchedWords = nameWords.filter((w) => text.includes(w));
      if (matchedWords.length > 0 && (matchedWords.length >= 2 || nameWords.some((w) => w.length >= 6 && text.includes(w)))) {
        const qty = extractQtyBefore(matchedWords) || 1;
        matches.push({ dish, quantity: qty, modifiers: [] });
      }
    }

    return matches;
  };

  const parsedMatches: ParsedMatch[] = useMemo(
    () => parseDishesFromText(transcript, dishes),
    [transcript, dishes],
  );

  const parsedTotal = parsedMatches.reduce((sum, m) => {
    const delta = m.modifiers.reduce((s, mod) => s + mod.priceDelta, 0);
    return sum + (m.dish.price + delta) * m.quantity;
  }, 0);

  // Último ID de respuesta hablado para evitar repeticiones al cambiar de vista
  const [lastSpokenId, setLastSpokenId] = useState<string | null>(null);

  /**
   * Limpia el texto antes de pasarlo al motor de voz para que suene 100% natural y fluido.
   * Remueve emojis, asteriscos de markdown (**negritas**), viñetas, guiones y traduce símbolos molestos.
   */
  const toSpokenText = (text: string): string => {
    if (!text) return '';
    return text
      // 1. Quitar emojis y pictogramas de unicode
      .replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E0}-\u{1F1FF}\u{1F900}-\u{1F9FF}\u{1FA70}-\u{1FAFF}]/gu, '')
      // 2. Limpiar markdown: negritas (** o __), cursivas (* o _), tachado (~~)
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/__(.*?)__/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/_(.*?)_/g, '$1')
      .replace(/~~(.*?)~~/g, '$1')
      // 3. Quitar viñetas, guiones y numeraciones de listas
      .replace(/^\s*[-•*]\s+/gm, '')
      .replace(/^\s*\d+\.\s+/gm, '')
      // 4. Traducir símbolos y evitar que las siglas en MAYÚSCULAS se deletreen letra por letra
      .replace(/\bMISHIKO\b/g, 'Mishiko')
      .replace(/\bKDS\b/g, 'cocina')
      .replace(/\bQR\b/g, 'código QR')
      .replace(/\bIGV\b/g, 'impuesto')
      .replace(/\bVIP\b/g, 'especial')
      .replace(/\bOS\b/g, '')
      .replace(/\b([A-ZÁÉÍÓÚÑ]{4,})\b/g, (w) => w.charAt(0) + w.slice(1).toLowerCase())
      .replace(/Mesa\s*#0*(\d+)/gi, 'Mesa $1')
      .replace(/#ORD-?(\d+)/gi, 'orden $1')
      .replace(/#TK-?([A-Za-z0-9-]+)/gi, 'ticket $1')
      .replace(/S\/\.?\s*(\d+(\.\d{1,2})?)/gi, '$1 soles')
      .replace(/#/g, '')
      // 5. Normalizar espacios
      .replace(/\s+/g, ' ')
      .trim();
  };

  /**
   * Función pura: Decide si se debe leer una respuesta en voz alta.
   * Evita repetir lo que ya estaba al abrir el chat o cambiar de pestaña.
   */
  const shouldSpeakReply = (
    lastReplyId: string | null,
    lastSpoken: string | null,
    isVoiceEnabled: boolean,
    isEngineReady: boolean
  ): boolean => {
    if (!isVoiceEnabled || !isEngineReady) return false;
    if (!lastReplyId) return false;
    return lastReplyId !== lastSpoken;
  };

  const getOrCreateAudioContext = (): AudioContext | null => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  };

  // SFX Web Audio API: Sonidos de campanilla y maullido sintético de Michi (100% compatible con Linux/PipeWire)
  const playNyanSound = (isMeowFallback = false) => {
    try {
      const audioCtx = getOrCreateAudioContext();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = isMeowFallback ? 'sine' : 'triangle';

      if (isMeowFallback) {
        // Dos notas cálidas estilo "Miau" expresivo para confirmación auditiva
        const baseFreq = catGender === 'hembra' ? 660 : 520;
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.32, now + 0.11);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.9, now + 0.28);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.16, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.31);
      } else {
        osc.frequency.setValueAtTime(650, now);
        osc.frequency.exponentialRampToValueAtTime(1150, now + 0.12);
        osc.frequency.exponentialRampToValueAtTime(820, now + 0.28);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.29);
      }
    } catch (_) {}
  };

  // Síntesis de voz con soporte para estilos Anime, voces naturales y fallback audible en sistemas sin TTS
  const speakLine = (line: string, customRate?: number, overrideStyle?: MichiVoiceType, replyId?: string) => {
    if (!config.voiceEnabled) {
      return;
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      playNyanSound(true);
      setTtsWarning('Tu navegador no soporta síntesis de voz Web Speech. Michi respondió con sonido y texto.');
      return;
    }

    // Filtrar símbolos, emojis y markdown para máxima naturalidad humana
    const cleanSpoken = toSpokenText(line);
    if (!cleanSpoken) return;

    if (replyId) {
      if (!shouldSpeakReply(replyId, lastSpokenId, config.voiceEnabled, true)) return;
      setLastSpokenId(replyId);
    }

    const voicesNow = window.speechSynthesis.getVoices();
    if (voicesNow.length === 0) {
      // Sin voces TTS en el SO (común en Linux sin speech-dispatcher/espeak-ng): emitir maullido audible inmediato
      playNyanSound(true);
      setTtsWarning('No se detectaron voces de texto a voz en tu sistema Linux (espeak-ng / speech-dispatcher). Se reproduce sonido Michi + respuesta escrita.');
      return;
    }

    try {
      stopSpeaking();
      const utterance = new SpeechSynthesisUtterance(cleanSpoken);
      utterance.lang = 'es-PE';
      utterance.volume = 1;

      let started = false;

      utterance.onstart = () => {
        started = true;
        if (speakFallbackTimerRef.current) {
          window.clearTimeout(speakFallbackTimerRef.current);
          speakFallbackTimerRef.current = null;
        }
        setTtsWarning(null);
        setIsSpeaking(true);
        isSpeakingRef.current = true;
      };

      utterance.onend = () => {
        if (speakFallbackTimerRef.current) {
          window.clearTimeout(speakFallbackTimerRef.current);
          speakFallbackTimerRef.current = null;
        }
        (window as any).__michiActiveUtterance = null;
        setIsSpeaking(false);
        isSpeakingRef.current = false;
      };

      utterance.onerror = () => {
        if (speakFallbackTimerRef.current) {
          window.clearTimeout(speakFallbackTimerRef.current);
          speakFallbackTimerRef.current = null;
        }
        (window as any).__michiActiveUtterance = null;
        setIsSpeaking(false);
        isSpeakingRef.current = false;
        playNyanSound(true);
        setTtsWarning('El motor de voz del navegador no pudo reproducir audio hablado; usando sonido Michi + texto.');
      };

      (window as any).__michiActiveUtterance = utterance;

      // Ritmo y tono base en 1.0 para voz normal, limpia y seria
      const voiceStyle = overrideStyle || config.voiceType || (catGender === 'hembra' ? 'dulce' : 'energico');
      let chosenPitch = 1.0;
      let chosenRate = customRate || config.voiceRate || 1.0;

      if (voiceStyle === 'anime-kawaii') {
        playNyanSound();
        chosenPitch = 1.48;
        chosenRate = 1.12;
      } else if (voiceStyle === 'anime-shonen') {
        chosenPitch = 1.15;
        chosenRate = 1.15;
      } else if (voiceStyle === 'chibi') {
        playNyanSound();
        chosenPitch = 1.65;
        chosenRate = 1.18;
      } else if (voiceStyle === 'tom') {
        chosenPitch = 1.35;
        chosenRate = 1.08;
      } else if (voiceStyle === 'dulce' || catGender === 'hembra') {
        chosenPitch = 1.25;
        chosenRate = 1.0;
      } else {
        chosenPitch = 1.05;
        chosenRate = 1.0;
      }

      // Selección de la voz más realista y humana disponible respetando el género
      let voiceToUse: SpeechSynthesisVoice | null = null;
      const isHembra = catGender === 'hembra' || voiceStyle === 'dulce' || voiceStyle === 'anime-kawaii' || voiceStyle === 'chibi';
      const activeList = systemVoices.length > 0 ? systemVoices : voicesNow;

      if (isHembra) {
        if (selectedVoiceName && activeList.length > 0) {
          const matched = activeList.find((v) => v.name === selectedVoiceName);
          if (matched && !/(jorge|alvaro|raul|pablo|enrique|diego|carlos|pedro|mateo|male|hombre|david|julio)/i.test(matched.name)) {
            voiceToUse = matched;
          }
        }
        if (!voiceToUse && activeList.length > 0) {
          voiceToUse = activeList.find((v) =>
            /(salma|dalia|elvira|paulina|elena|sabina|helena|laura|monica|paloma|carmen|marta|conchita|lucia|victoria|female|mujer)/i.test(v.name)
          ) || activeList.find((v) =>
            v.lang.toLowerCase().startsWith('es') && !/(jorge|alvaro|raul|pablo|enrique|diego|carlos|pedro|mateo|male|hombre|david|julio)/i.test(v.name)
          ) || activeList.find((v) => v.lang.toLowerCase().startsWith('es')) || activeList[0] || null;
        }

        if (voiceToUse) {
          utterance.voice = voiceToUse;
          if (!/salma|dalia|elvira|sabina|helena|laura/i.test(voiceToUse.name)) {
            chosenPitch = Math.max(chosenPitch, 1.25);
          }
        } else {
          chosenPitch = Math.max(chosenPitch, 1.30);
        }
      } else {
        if (selectedVoiceName && activeList.length > 0) {
          voiceToUse = activeList.find((v) => v.name === selectedVoiceName) || null;
        }
        if (!voiceToUse && activeList.length > 0) {
          voiceToUse = activeList.find((v) =>
            /natural|online|neural/i.test(v.name) && /(jorge|alvaro|enrique|male|hombre)/i.test(v.name)
          ) || activeList.find((v) =>
            /(jorge|alvaro|raul|pablo|enrique|diego|carlos|pedro|mateo|male|hombre)/i.test(v.name) && v.lang.toLowerCase().startsWith('es')
          ) || activeList.find((v) => v.lang.toLowerCase().startsWith('es')) || activeList[0] || null;
        }
        if (voiceToUse) {
          utterance.voice = voiceToUse;
        }
      }

      if (voiceToUse) {
        utterance.voice = voiceToUse;
        if (/natural|online|neural/i.test(voiceToUse.name) && (voiceStyle === 'energico' || voiceStyle === 'dulce')) {
          chosenPitch = 1.0;
          chosenRate = 1.0;
        }
      }

      utterance.pitch = chosenPitch;
      utterance.rate = chosenRate;

      window.speechSynthesis.speak(utterance);

      // Si el motor TTS del SO se queda mudo (>500ms sin onstart), sonar fallback Web Audio y liberar estado
      speakFallbackTimerRef.current = window.setTimeout(() => {
        if (!started) {
          setIsSpeaking(false);
          isSpeakingRef.current = false;
          playNyanSound(true);
          setTtsWarning('El sistema no inició la voz hablada (verifica espeak-ng/speech-dispatcher o volumen del navegador). Michi emitió sonido de aviso.');
        }
      }, 500);
    } catch {
      setIsSpeaking(false);
      isSpeakingRef.current = false;
      playNyanSound(true);
    }
  };

  // Verificación detallada de comida lista según la comanda real
  const handleFoodStatusQuery = () => {
    if (!activeOrder || !activeOrder.items || activeOrder.items.length === 0) {
      const resp = catGender === 'hembra'
        ? `¡Miau! Querido comensal, en tu Mesa #${tableNumber} aún no tienes una comanda activa enviada a cocina. ¡Pídeme lo que se te antoje de la carta y te lo anoto al instante! 🐾`
        : `¡Miau! En Mesa #${tableNumber} todavía no registras comanda activa. ¡Dime qué platillo o bebida te gustaría ordenar y lo enviamos de inmediato! 🍽️`;
      setAssistantReply(resp);
      setMichiPose('curioso');
      speakLine(resp);
      addChatMessage('michi', resp);
      return;
    }

    const itemsCompletados = activeOrder.items.filter((i) => i.completed);
    const itemsPendientes = activeOrder.items.filter((i) => !i.completed);
    const totalItems = activeOrder.items.length;

    // Caso 1: Todos los platillos listos (o step 4)
    if (activeOrder.step === 4 || (itemsCompletados.length === totalItems && totalItems > 0)) {
      const lista = activeOrder.items.map((i) => `${i.quantity}x ${i.name}`).join(', ');
      const resp = catGender === 'hembra'
        ? `¡Buenas noticias! 🎉 Toda tu comanda de Mesa #${tableNumber} ya está lista: ${lista}. En estos momentos el mozo te la está llevando a tu mesa. ¡Que lo disfrutes mucho! 💖`
        : `¡Tu comida ya está lista! 👨‍🍳 De tu comanda #${activeOrder.shortCode} para Mesa #${tableNumber}, salieron de cocina: ${lista}. Ya están emplatados y van en camino a tu mesa. ¡Buen provecho! 🥢`;
      setAssistantReply(resp);
      setMichiPose('listo');
      speakLine(resp);
      addChatMessage('michi', resp);
      return;
    }

    // Caso 2: Ya fue entregado (step 5)
    if (activeOrder.step === 5) {
      const resp = catGender === 'hembra'
        ? `¡Miau! Tu comanda #${activeOrder.shortCode} ya fue entregada en tu mesa. ¿Estuvo todo delicioso o deseas pedir algún postre como la Trilogía de Mochis o un trago de autor? 🍰`
        : `Tu pedido #${activeOrder.shortCode} ya fue entregado en tu mesa. Si gustas pedir algo más de la carta o solicitar la cuenta, solo avísame y te ayudo. 😺`;
      setAssistantReply(resp);
      setMichiPose('satisfecho');
      speakLine(resp);
      addChatMessage('michi', resp);
      return;
    }

    // Caso 3: Algunos platos ya salieron y otros siguen en fuego
    if (itemsCompletados.length > 0 && itemsPendientes.length > 0) {
      const listosTxt = itemsCompletados.map((i) => `${i.quantity}x ${i.name}`).join(', ');
      const pendientesTxt = itemsPendientes.map((i) => `${i.quantity}x ${i.name}`).join(', ');
      const resp = catGender === 'hembra'
        ? `¡Aquí tienes el estado de tu comida! 🍲 Ya salieron listos: ${listosTxt}. Y en el fuego siguen preparándose con esmero: ${pendientesTxt}. ¡Falta muy poquito para servir todo! ✨`
        : `Auditoría Cocina KDS: Ya están listos en el pase: ${listosTxt}. Siguen en cocción a fuego vivo: ${pendientesTxt}. Te aviso apenas el chef dé la señal 👨‍🍳🔥`;
      setAssistantReply(resp);
      setMichiPose('anotado');
      speakLine(resp);
      addChatMessage('michi', resp);
      return;
    }

    // Caso 4: Todos en preparación (step 3)
    const nombresPendientes = activeOrder.items.map((i) => `${i.quantity}x ${i.name}`).join(', ');
    const resp = catGender === 'hembra'
      ? `¡Miau! Tu comanda #${activeOrder.shortCode} (${nombresPendientes}) está en preparación en cocina. Los cortes y la sazón tradicional están en pleno proceso para Mesa #${tableNumber}. ¡Pronto estará en tu mesa bien calientita! 🐾🔥`
      : `Tu comanda #${activeOrder.shortCode} (${nombresPendientes}) está marchando en cocina en el fuego tradicional. El tiempo estimado de salida es de 10 a 15 minutos ⏱️🔥`;
    setAssistantReply(resp);
    setMichiPose('curioso');
    speakLine(resp);
    addChatMessage('michi', resp);
  };

  const addChatMessage = (sender: 'user' | 'michi', text: string) => {
    const timeStr = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    setChatMessages((prev) => [
      ...prev,
      { id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, sender, text, time: timeStr },
    ]);
  };

  // Motor NLU con Guardrails: solo temas gastronómicos y de la web MISHIKO
  const processUserInput = (rawText: string) => {
    const text = rawText.toLowerCase().trim();
    if (!text) return;

    // Sincronizar transcripción inmediatamente y analizar platillos en el mismo ciclo
    setTranscript(rawText);
    const detectedMatches = parseDishesFromText(rawText, dishes);

    // Agregar lo que dijo el usuario al feed para que SE QUEDE visible
    addChatMessage('user', rawText);

    // 0. Interrupción, cambio de opinión o desvío de Michi (Barge-in conversacional explícito)
    if (/(^para$|\bpara ya\b|\bdetente\b|\bdetén\b|\bcalla\b|\bcállate\b|\bsilencio\b|\bcambie de opini[oó]n\b|\bdesviando\b|\bdesviaste\b|\bme equivoqu[eé]\b|\bte equivocaste\b|\bno quiero eso\b|\botra cosa mejor\b)/i.test(text)) {
      stopSpeaking();
      const resp = catGender === 'hembra'
        ? `¡Miau! Me detengo de inmediato 🐾. Perdóname si me adelanté o me desvié. ¿Qué deseas cambiar de tu comanda o qué prefieres pedir en su lugar? Soy todo oídos.`
        : `¡Freno en seco! 🐱 Tienes toda la razón comensal, me detengo. Me callo y te escucho: ¿qué platillo prefieres cambiar o qué se te antoja ordenar ahora?`;
      setAssistantReply(resp);
      setMichiPose('curioso');
      speakLine(resp);
      addChatMessage('michi', resp);
      return;
    }

    // 1. Guardrail: temas fuera del restaurante (fútbol, política, noticias, etc.)
    const fueraDeDominio = /(futbol|fútbol|partido|gol|alianza|cristal|messi|ronaldo|politica|política|presidente|elecciones|noticia|noticias|guerra|clase|tarea|examen|apuesta)/i;
    if (fueraDeDominio.test(text)) {
      const resp = catGender === 'hembra'
        ? `¡Miau! Solo soy tu mesera virtual de MISHIKO 🐾. No sé de fútbol ni noticias externas, pero con mucho gusto te recomiendo los mejores platillos, bebidas según el clima o te llevo el pedido a cocina. ¿Qué se te antoja ordenar?`
        : `¡Miau! Solo soy tu mesero virtual de MISHIKO 🐱. No sé de fútbol ni noticias externas, pero con mucho gusto te recomiendo los mejores platillos, bebidas según el clima o te llevo el pedido a cocina. ¿Qué se te antoja ordenar?`;
      setAssistantReply(resp);
      setMichiPose('saludo');
      speakLine(resp);
      addChatMessage('michi', resp);
      return;
    }

    // 2. Recomendación para la noche / cena (Lógica gastronómica nocturna)
    if (/(noche|cenar|cena|para la noche|en la noche|de noche|para cenar)/i.test(text)) {
      const resp = catGender === 'hembra'
        ? `¡Miau! Para la noche te recomiendo nuestra cena reconfortante y ligera 🌙: un Ramen Tonkotsu o Ramen Criollo bien calientito, acompañado de unas Gyozas de Cerdo al vapor con salsa ponzu y un Té Verde Jazmín. ¡Es una cena deliciosa y de fácil digestión para descansar rico! 🍜✨`
        : `Para la noche te recomiendo la cena perfecta 🌙: un Ramen Tonkotsu calientito con panceta chashu o Ramen Criollo, unas Gyozas de Cerdo al vapor con salsa ponzu y una infusión digestiva de Té Verde Jazmín. ¡Cae súper bien y reconforta la noche! 🥢🍜`;
      setAssistantReply(resp);
      setMichiPose('satisfecho');
      speakLine(resp);
      addChatMessage('michi', resp);
      return;
    }

    // 3. Recomendación para el almuerzo / día / apetito fuerte
    if (/(almuerzo|almorzar|para el almuerzo|dia|día|mediodia|mediodía)/i.test(text)) {
      const resp = catGender === 'hembra'
        ? `¡Para el almuerzo te recomiendo nuestra Michi Smash Burger Doble o un Wagyu Ishiyaki a la piedra bien jugoso 🍔🔥! Y para refrescarte, una Limonada de Hierbabuena Frozen. ¡Quedarás fascinado!`
        : `Para el almuerzo te recomiendo la Michi Smash Burger Doble con papas crocantes o el Wagyu Ishiyaki a la piedra caliente con arroz gohan 🍔🔥, acompañado de una Limonada Frozen.`;
      setAssistantReply(resp);
      setMichiPose('saludo');
      speakLine(resp);
      addChatMessage('michi', resp);
      return;
    }

    // 4. Recomendación de bebidas según el clima
    if (/(clima|calor|frío|frio|sed|bebida|bebidas|refresco|tomar|coctel|cóctel|trago)/i.test(text)) {
      const resp = catGender === 'hembra'
        ? `¡Para el calor te recomiendo nuestra Limonada de Hierbabuena Frozen bien fría o el Pisco Dragon Sour de autor! Si es de noche o hace frío, el Té Verde Jazmín o un Ramen Criollo caliente te sentarán genial ☀️🍹`
        : `¡Para el calor te recomiendo nuestra Limonada de Hierbabuena Frozen bien fría o el Pisco Dragon Sour de autor! Si es de noche o hace frío, el Té Verde Jazmín o un Ramen Criollo caliente te sentarán genial ☀️🍹`;
      setAssistantReply(resp);
      setMichiPose('saludo');
      speakLine(resp);
      addChatMessage('michi', resp);
      return;
    }

    // 5. Recomendaciones generales / sommelier
    if (/(recomiend|sugi|especial|popular|favorito|bueno|rico|carta|chef|que pido|que comer|que me recomiendas|opcion|opción)/i.test(text)) {
      const resp = catGender === 'hembra'
        ? `¡Nuestra gran recomendación es el Ramen Tonkotsu Black Garlic y las Gyozas de Cerdo al vapor con salsa ponzu 🥟🍜! De beber, la Limonada Frozen o el Pisco Dragon Sour. ¡Son los favoritos de MISHIKO! 💖`
        : `¡Nuestra gran recomendación es la Michi Smash Burger Doble y el Ramen Tonkotsu Black Garlic 🍔🍜! De entrada unas Gyozas de Cerdo al vapor con salsa ponzu. ¡Son lo más pedido de la casa! 🍽️`;
      setAssistantReply(resp);
      setMichiPose('saludo');
      speakLine(resp);
      addChatMessage('michi', resp);
      return;
    }

    // 6. Estado de la comida en cocina (consultas específicas de estado o demora)
    if (/(estado de (la|mi) comida|ya salio|ya salieron|salio mi comida|salieron mis platos|cuanto falta|como va mi pedido|como va la comanda|demora mi pedido|esta lista mi comida|esta lista la comida|ya esta lista|ya estan listos)/i.test(text)) {
      handleFoodStatusQuery();
      return;
    }

    // 5. Tomar y llevar el pedido (soporta "para llevar" y navega directo a Mi Pedido)
    const wantsTakeout = /(para llevar|llevar|para casa)/i.test(text);
    const wantsOrderScreen = /(mis pedidos|mi pedido|ver pedido|ir a mi pedido|llevame a)/i.test(text);

    if (wantsOrderScreen && detectedMatches.length === 0) {
      const resp = `¡Claro! Te llevo ahora mismo a la sección de Mi Pedido para revisar tu comanda y pagar 🧾`;
      setAssistantReply(resp);
      setMichiPose('listo');
      speakLine(resp);
      addChatMessage('michi', resp);
      if (onGoToOrder) {
        setTimeout(() => onGoToOrder(), 900);
      }
      return;
    }

    if (/(quiero|dame|agrega|pon|traeme|trae|comprar|ordenar|pido|lleva|comanda|para llevar)/i.test(text)) {
      if (detectedMatches.length > 0) {
        onAddParsedItemsToCart(detectedMatches);
        const nombres = detectedMatches.map((m) => `${m.quantity}x ${m.dish.name}`).join(', ');
        const modoTxt = wantsTakeout ? ' (para llevar 🥡)' : ` para Mesa #${tableNumber}`;
        const resp = catGender === 'hembra'
          ? `¡Anotado con cariño! He llevado ${nombres}${modoTxt} a tu pedido 💖 Te llevo a Mi Pedido ahora.`
          : `¡Anotado! He llevado ${nombres}${modoTxt} a tu pedido 👍 Te llevo a Mi Pedido ahora.`;
        setAssistantReply(resp);
        setMichiPose('anotado');
        speakLine(resp);
        addChatMessage('michi', resp);
        if (onGoToOrder) {
          setTimeout(() => onGoToOrder(), 1400);
        }
        return;
      }
    }

    // 6. Saludo y Modo Anime
    if (/(anime|konnichiwa|arigato|senpai|kawaii|nya|nyan|saludo anime)/i.test(text)) {
      const resp = catGender === 'hembra'
        ? `¡Konnichiwa, senpai! Nyaaan~ 🐾 Soy Michita-chan, tu mesera waifu en MISHIKO. ¡Es un honor atenderte! Te recomiendo un delicioso Ramen Tonkotsu o unos Mochis dulces. ¿Qué se te antoja hoy? 💖`
        : `¡Irasshaimase, nakama! 🔥 Soy Michi-kun. ¡La pasión por la cocina tradicional y el fuego del wok arden en MISHIKO! ¿Qué platillo legendario deseas probar hoy? 🍜`;
      setAssistantReply(resp);
      setMichiPose('risa');
      speakLine(resp);
      addChatMessage('michi', resp);
      return;
    }

    if (/(hola|buenos dias|buenas tardes|buenas noches|michi|michita|que tal|saluda)/i.test(text)) {
      const resp = catGender === 'hembra'
        ? `¡Hola, qué alegría verte! Bienvenido a MISHIKO. Soy ${config.name}, tu mesera virtual. ¿Qué delicia se te antoja disfrutar hoy? 🐾`
        : `¡Hola! Bienvenido a MISHIKO. Soy ${config.name}, tu mesero virtual. ¿Qué delicia se te antoja disfrutar hoy? 🐱`;
      setAssistantReply(resp);
      setMichiPose('saludo');
      speakLine(resp);
      addChatMessage('michi', resp);
      return;
    }

    // Default con platillos detectados o sugerencia
    if (detectedMatches.length > 0) {
      const nombres = detectedMatches.map((m) => `${m.quantity}x ${m.dish.name}`).join(', ');
      const resp = `Detecté en tu voz: ${nombres}. Puedes pulsar "Llevar a mi pedido" para enviarlo directamente a la comanda 😺`;
      setAssistantReply(resp);
      setMichiPose('anotado');
      speakLine(resp);
      addChatMessage('michi', resp);
    } else {
      const resp = `Entendido. Puedes pedirme cualquier platillo del menú, bebidas según el clima, consultar "¿qué comida está lista?" o decirme "recomiéndame algo" 😺`;
      setAssistantReply(resp);
      setMichiPose('saludo');
      speakLine(resp);
      addChatMessage('michi', resp);
    }
  };

  const stopMediaStream = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => {
        try { t.stop(); } catch (_) {}
      });
      mediaStreamRef.current = null;
    }
  };

  const startUniversalRecorder = async (existingStream?: MediaStream) => {
    try {
      const stream = existingStream || (await requestMicrophoneStream());
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];
      const mimeType = pickBestAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      // Pre-cargar modelo de voz Whisper en segundo plano mientras el usuario habla
      getWhisperTranscriber((pct) => setWhisperProgress(pct)).catch(() => {});

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stopMediaStream();
        const chunks = audioChunksRef.current;
        audioChunksRef.current = [];
        if (chunks.length === 0) {
          setIsListening(false);
          setVoiceMode('webspeech');
          return;
        }

        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        setIsListening(false);
        setVoiceMode('transcribing');
        setMicStatusMessage('Procesando tu voz...');

        try {
          const text = await transcribeAudioBlob(blob, (pct) => setWhisperProgress(pct));
          setWhisperProgress(null);
          setVoiceMode('webspeech');
          if (text && text.length > 1) {
            setMicStatusMessage(null);
            setTranscript(text);
            processUserInput(text);
          } else {
            setMicStatusMessage('No alcancé a escuchar bien. Toca "Hablar con Michi" e inténtalo de nuevo.');
          }
        } catch (err) {
          console.error('Whisper error:', err);
          setWhisperProgress(null);
          setVoiceMode('webspeech');
          setMicStatusMessage(
            'No se pudo procesar el audio en este momento. Inténtalo de nuevo o usa el campo de texto abajo.'
          );
        }
      };

      recorder.start(250);
      mediaRecorderRef.current = recorder;
      setVoiceMode('recorder');
      setIsListening(true);
      setSecondsListening(0);
      setMicStatusMessage('🎙️ Micrófono activo. Habla ahora y vuelve a tocar el botón rojo cuando termines.');
    } catch (err: any) {
      console.error('MediaRecorder fallback failed:', err);
      stopMediaStream();
      setIsListening(false);
      setVoiceMode('webspeech');
      const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
      const isInAppWebView = /FBAN|FBAV|Instagram|WhatsApp|Line|MicroMessenger|\bwv\b/i.test(ua);
      if (isInAppWebView) {
        setMicStatusMessage(
          'Abriste el enlace dentro de WhatsApp/App que bloquea el micrófono. Toca los 3 puntos (⋮) arriba -> "Abrir en Chrome/Navegador" para poder hablar.'
        );
      } else if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setMicStatusMessage(
          'Permiso de micrófono denegado. Toca el candado 🔒 o ajustes arriba del link -> Permisos -> Micrófono: Permitir, y vuelve a tocar el botón.'
        );
      } else if (err?.name === 'NotFoundError' || err?.message === 'MIC_UNSUPPORTED') {
        setMicStatusMessage('No se detectó un micrófono conectado en este dispositivo.');
      } else {
        setMicStatusMessage(
          'Otro programa está usando el micrófono o el navegador no lo permitió. Cierra otras apps que usen micro e inténtalo de nuevo.'
        );
      }
    }
  };

  // Control del micrófono universal (Nunca abre 2 streams al mismo tiempo)
  const startListening = async () => {
    if (voiceMode === 'transcribing') return;
    stopSpeaking(); // Interrupción inmediata (Barge-in)
    setMicStatusMessage(null);

    const isMobile =
      typeof navigator !== 'undefined' &&
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    // 1. Si el navegador no tiene Web Speech API (Firefox, Huawei sin Google, etc.), usar grabador + Whisper directo
    if (!SpeechRec) {
      await startUniversalRecorder();
      return;
    }

    // 2. Intentar Web Speech API primero sin ocupar getUserMedia; si falla, esperar 150ms y cambiar al grabador Whisper
    try {
      if (activeRecRef.current) {
        (activeRecRef.current as any).__manualStop = true;
        try { activeRecRef.current.abort(); } catch (_) {}
      }
      if (activeRec) {
        (activeRec as any).__manualStop = true;
        try { activeRec.abort(); } catch (_) {}
      }
      if (speechTimerRef.current) {
        clearTimeout(speechTimerRef.current);
        speechTimerRef.current = null;
      }

      const rec = new SpeechRec();
      rec.lang =
        typeof navigator !== 'undefined' && navigator.language?.startsWith('es')
          ? navigator.language
          : 'es-ES';
      rec.continuous = !isMobile;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      let startedAt = 0;
      let receivedResult = false;
      let switchedToRecorder = false;
      let processedText = '';

      rec.onstart = () => {
        startedAt = Date.now();
        setVoiceMode('webspeech');
        setIsListening(true);
        setSecondsListening(0);
        setMicStatusMessage(null);
      };

      rec.onresult = (event: any) => {
        receivedResult = true;
        // Ya funciona Web Speech: liberamos el stream auxiliar si aún estaba abierto
        if (mediaStreamRef.current) {
          stopMediaStream();
        }
        if (isSpeakingRef.current && window.speechSynthesis?.speaking) {
          return;
        }

        let currentTranscript = '';
        let hasFinal = false;
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          currentTranscript += event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            hasFinal = true;
          }
        }

        const text = currentTranscript.trim();
        if (text) {
          setTranscript(text);

          if (speechTimerRef.current) {
            clearTimeout(speechTimerRef.current);
          }

          if (hasFinal && text.length > 1 && text !== processedText) {
            processedText = text;
            processUserInput(text);
            if (isMobile) {
              try { rec.stop(); } catch (_) {}
            }
          } else {
            speechTimerRef.current = window.setTimeout(() => {
              if (text.length > 1 && text !== processedText) {
                processedText = text;
                processUserInput(text);
                if (isMobile) {
                  try { rec.stop(); } catch (_) {}
                }
              }
            }, 1200);
          }
        }
      };

      rec.onerror = (e: any) => {
        const err = e?.error || 'desconocido';
        if (err === 'no-speech' || (err === 'aborted' && (rec as any).__manualStop)) {
          return;
        }
        // Fallback automático a grabador universal + Whisper cuando Web Speech falla (ej. Huawei/Edge/Brave)
        if (!switchedToRecorder) {
          switchedToRecorder = true;
          activeRecRef.current = null;
          setTimeout(() => { startUniversalRecorder(); }, 180);
          return;
        }
        stopMediaStream();
        setIsListening(false);
        activeRecRef.current = null;
      };

      rec.onend = () => {
        if (switchedToRecorder) return;
        activeRecRef.current = null;
        if (
          !(rec as any).__manualStop &&
          !receivedResult &&
          (startedAt === 0 || Date.now() - startedAt < 1500)
        ) {
          switchedToRecorder = true;
          setTimeout(() => { startUniversalRecorder(); }, 180);
          return;
        }
        stopMediaStream();
        setIsListening(false);
      };

      rec.start();
      setActiveRec(rec);
      activeRecRef.current = rec;
    } catch {
      startUniversalRecorder();
    }
  };

  const stopListening = () => {
    if (speechTimerRef.current) {
      clearTimeout(speechTimerRef.current);
      speechTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch (_) {}
      mediaRecorderRef.current = null;
      return;
    }
    stopMediaStream();
    if (activeRecRef.current) {
      (activeRecRef.current as any).__manualStop = true;
      try { activeRecRef.current.stop(); } catch (_) {}
      activeRecRef.current = null;
    }
    if (activeRec) {
      (activeRec as any).__manualStop = true;
      try { activeRec.stop(); } catch (_) {}
    }
    setIsListening(false);
  };

  const toggleListening = () => {
    if (isListening) stopListening();
    else startListening();
  };

  // Interacción táctil estilo Talking Tom al tocar el gato con 7 expresiones
  const handleTouchMichi = () => {
    setIsJumping(true);
    setTimeout(() => setIsJumping(false), 600);

    const interacciones: { pose: MichiPoseType; texto: string }[] = catGender === 'hembra' ? [
      {
        pose: 'saludo',
        texto: `¡Miau! Hola comensal 🐾. Soy Michita, tu mesera virtual en Mesa #${tableNumber}. ¡Es un gusto atenderte hoy!`,
      },
      {
        pose: 'risa',
        texto: `¡Ronroneo de felicidad! Me encantan las visitas alegres en MISHIKO 💖. ¿Te traigo algo refrescante para brindar?`,
      },
      {
        pose: 'curioso',
        texto: `¿Qué plato se te antoja hoy? Soy todo oídos 🐾. Dime "¿qué comida está lista?" o pregúntame por las especialidades.`,
      },
      {
        pose: 'sorprendido',
        texto: `¡Vaya elección! Todo lo que prepares con nuestros chefs Nikkei queda delicioso. ¡Pídeme lo que gustes! ✨`,
      },
      {
        pose: 'listo',
        texto: `¡Miau! Estoy atenta a cocina y a tu mesa para que todo salga perfecto. ¡Buen provecho! 🍣`,
      },
      {
        pose: 'satisfecho',
        texto: `¡Mmm, qué rico huele la cocina hoy! El Tonkotsu y los Mochis están espectaculares. ¿Te animas a probarlos? 🍰`,
      },
    ] : [
      {
        pose: 'saludo',
        texto: `¡Miau! Hola comensal 🐱. Soy Michi, tu mesero virtual en Mesa #${tableNumber}. ¡Es un gusto atenderte hoy!`,
      },
      {
        pose: 'risa',
        texto: `¡Miau miau miau! Me encantan los comensales con buen apetito 😺. ¿Qué vamos a degustar hoy?`,
      },
      {
        pose: 'curioso',
        texto: `¿Qué plato se te antoja hoy? Soy todo oídos 🐾. Dime "bebidas según el clima" o pregúntame "¿qué comida está lista?".`,
      },
      {
        pose: 'sorprendido',
        texto: `¡Ufff, excelente gusto! Nuestra carne Wagyu y el Ramen criollo son de los mejores de Lima. ¡Pídeme lo que desees! 🍜`,
      },
      {
        pose: 'listo',
        texto: `¡Listo para servirte! En un instante llevo tu comanda directo a la pantalla de cocina KDS. ¡Tú solo disfruta! 👨‍🍳`,
      },
      {
        pose: 'satisfecho',
        texto: `¡Miau, qué delicia de mesa! Recuerda que puedes pedirme la cuenta o más bebidas cuando gustes. ¡A comer rico! 🥢`,
      },
    ];

    const elegida = interacciones[Math.floor(Math.random() * interacciones.length)];
    setAssistantReply(elegida.texto);
    setMichiPose(elegida.pose);
    speakLine(elegida.texto);
    addChatMessage('michi', elegida.texto);
  };

  const handleSaveAppearance = () => {
    onUpdateConfig(draftConfig);
    setSavedToast(true);
    const confirmationText = `¡Apariencia actualizada! Ahora me verás en color ${draftConfig.furColor} con ${draftConfig.outfit}.`;
    setAssistantReply(confirmationText);
    speakLine(confirmationText);
    setTimeout(() => setSavedToast(false), 2800);
  };

  const handlePlayGesture = (gesture: MichiGesture) => {
    setSelectedGesture(gesture);
    setIsPlayingGesture(true);

    let nextPose: MichiPoseType = 'saludo';
    if (gesture.id === 'bienvenida' || gesture.id === 'reverencia') nextPose = 'saludo';
    else if (gesture.id === 'anotando' || gesture.id === 'apuntes') nextPose = 'anotado';
    else if (gesture.id === 'guiño' || gesture.id === 'curiosidad') nextPose = 'curioso';
    else if (gesture.id === 'ronroneo' || gesture.id === 'baile' || gesture.id === 'aplauso') nextPose = 'risa';
    else if (gesture.id === 'sorpresa' || gesture.id === 'estiramiento') nextPose = 'sorprendido';
    else if (gesture.id === 'plato_listo' || gesture.id === 'servir') nextPose = 'satisfecho';
    else if (gesture.id === 'cocina' || gesture.id === 'lista') nextPose = 'listo';
    setMichiPose(nextPose);

    if (config.autoSpeak || config.voiceEnabled) {
      speakLine(gesture.speechLine, config.gestureSpeed);
    }
    setTimeout(() => setIsPlayingGesture(false), 1200 / config.gestureSpeed);
  };

  const handleTestVoice = () => {
    const vType = config.voiceType || (catGender === 'hembra' ? 'dulce' : 'energico');
    let testLine = '';
    if (vType === 'anime-kawaii') {
      testLine = `¡Konnichiwa, senpai! Nyaaan~ 🐾 Soy Michita-chan, tu mesera en MISHIKO. ¡Es un honor atenderte con todo mi cariño!`;
    } else if (vType === 'anime-shonen') {
      testLine = `¡Irasshaimase! 🔥 ¡Soy Michi-kun! ¡El fuego del wok y la sazón de la cocina están ardiendo para tu mesa!`;
    } else if (catGender === 'hembra') {
      testLine = `¡Miau! Hola querido comensal, soy Michita. Esta es mi voz virtual en español. ¡Estoy lista para atenderte con mucho cariño!`;
    } else {
      testLine = `¡Miau! Hola comensal, soy Michi tu mesero virtual. Esta es mi voz de atención en vivo. ¿Qué vamos a pedir hoy?`;
    }
    setAssistantReply(testLine);
    speakLine(testLine);
    addChatMessage('michi', testLine);
  };

  return (
    <div className="w-full flex-1 fluid-shell-pad py-7 pb-28 md:pb-12 space-y-6">
      {/* Top Header & Sub-Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
            Asistente Virtual · Mesa #{tableNumber}
          </div>
          <h1 className="apple-display-lg text-[#1D1D1F] dark:text-white flex flex-wrap items-center gap-2.5 mt-0.5">
            <span>Michi AI Hub</span>
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#9E3304]/10 text-[#9E3304] dark:bg-amber-500/15 dark:text-amber-300">
              {catGender === 'hembra' ? '🎀 Michita Hembra' : '🐱 Michi Macho'}
            </span>
          </h1>
        </div>

        {/* Sub-view Navigation Pill */}
        <div className="inline-flex flex-wrap sm:flex-nowrap max-w-full overflow-x-auto no-scrollbar p-1 rounded-full bg-[#F5F5F7] dark:bg-[#1D1B19] border border-black/[0.08] dark:border-white/[0.1]">
          <button
            type="button"
            onClick={() => setSubView('voz')}
            className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold transition-colors min-h-[40px] whitespace-nowrap ${
              subView === 'voz'
                ? 'bg-[#9E3304] text-white'
                : 'text-[#1D1D1F] dark:text-stone-300'
            }`}
          >
            <Mic className="w-4 h-4" aria-hidden="true" />
            <span>Voz en Vivo</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('apariencia')}
            className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold transition-colors min-h-[40px] whitespace-nowrap ${
              subView === 'apariencia'
                ? 'bg-[#9E3304] text-white'
                : 'text-[#1D1D1F] dark:text-stone-300'
            }`}
          >
            <Palette className="w-4 h-4" aria-hidden="true" />
            <span>Apariencia & Voz</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('gestos')}
            className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold transition-colors min-h-[40px] whitespace-nowrap ${
              subView === 'gestos'
                ? 'bg-[#9E3304] text-white'
                : 'text-[#1D1D1F] dark:text-stone-300'
            }`}
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Gestos & Voces</span>
          </button>
        </div>
      </div>

      {/* VISTA 1: VOZ EN VIVO INTERACTIVA (TALKING TOM STYLE) */}
      {subView === 'voz' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Columna Izquierda: Escenario Interactivo de Michi */}
          <div className="lg:col-span-6 space-y-5">
            {/* Personaje Interactivo Central (Apple Flat Surface Tile) */}
            <div className="rounded-[18px] bg-white dark:bg-[#1D1B19] border border-black/[0.08] dark:border-white/[0.1] p-6 text-center relative overflow-hidden">
              {/* Header con botón de voz ON/OFF y probar voz */}
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 text-xs font-bold text-[#9E3304] dark:text-amber-300">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>En Servicio · Mesa #{tableNumber}</span>
                  </div>
                  {selectedVoiceName && /natural|online|neural/i.test(selectedVoiceName) && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                      ✨ Voz Humana Natural Activa
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleTestVoice}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-xs font-bold text-[#9E3304] dark:text-amber-300 hover:bg-amber-100"
                    title="Escuchar la voz actual del Michi"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Probar Voz</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateConfig({ ...config, voiceEnabled: !config.voiceEnabled })}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                      config.voiceEnabled
                        ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-[#9E3304] dark:text-amber-300'
                        : 'bg-stone-100 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-500'
                    }`}
                  >
                    {config.voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                    <span>Voz {config.voiceEnabled ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
              </div>

              {/* Burbuja de diálogo grande de Michi */}
              <div className="relative mx-auto max-w-md my-3 p-4 rounded-[18px] bg-white dark:bg-[#272729] border border-black/[0.08] dark:border-white/[0.12] text-[#1D1D1F] dark:text-stone-100 text-sm sm:text-base font-normal leading-relaxed">
                <div className="text-[11px] font-semibold tracking-wider text-[#9E3304] dark:text-amber-400 mb-1 flex items-center justify-center gap-1.5">
                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                  <span>{config.name} dice:</span>
                </div>
                “{assistantReply}”
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white dark:bg-[#272729] border-b border-r border-black/[0.08] dark:border-white/[0.12] rotate-45" />
              </div>

              {/* Botón flotante para interrumpir cuando Michi esté hablando */}
              {isSpeaking && (
                <div className="my-2 flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      stopSpeaking();
                      processUserInput('espera, cambié de opinión');
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors min-h-[44px] cursor-pointer"
                  >
                    <Hand className="w-4 h-4" aria-hidden="true" />
                    <span>✋ Interrumpir a Michi / Cambiar de opinión</span>
                  </button>
                </div>
              )}

              {/* Escenario del Personaje con animación viva estilo mascota MISHIKO */}
              <style>{`
                @keyframes michiMascotFloat {
                  0%, 100% { transform: translateY(0px) rotate(-1deg); }
                  50% { transform: translateY(-9px) rotate(1.5deg); }
                }
                @keyframes michiSpeakWiggle {
                  0%, 100% { transform: translateY(0px) scale(1) rotate(0deg); }
                  25% { transform: translateY(-6px) scale(1.04) rotate(-2deg); }
                  75% { transform: translateY(-4px) scale(1.03) rotate(2deg); }
                }
              `}</style>
              <button
                type="button"
                onClick={handleTouchMichi}
                aria-label={`Interactuar con ${config.name}`}
                className={`cursor-pointer my-4 inline-flex flex-col items-center bg-transparent border-0 p-2 rounded-[18px] transition-transform duration-300 select-none ${
                  isJumping ? 'scale-110 -translate-y-3' : 'hover:scale-[1.03] active:scale-95'
                }`}
                title="¡Tócame para interactuar!"
              >
                <div className="relative w-52 h-52 sm:w-64 sm:h-64 mx-auto flex items-center justify-center">
                  <div
                    className={`absolute inset-4 rounded-full blur-2xl pointer-events-none transition-colors duration-300 ${
                      isListening
                        ? 'bg-red-500/25 animate-pulse'
                        : isSpeaking
                          ? 'bg-amber-400/35 animate-pulse'
                          : 'bg-amber-400/15'
                    }`}
                  />
                  <img
                    src={currentCatImage}
                    alt={`${config.name} interactivo`}
                    className="w-full h-full object-contain apple-product-shadow relative z-10"
                    style={{
                      animation: isSpeaking
                        ? 'michiSpeakWiggle 0.65s ease-in-out infinite'
                        : 'michiMascotFloat 3.4s ease-in-out infinite',
                    }}
                  />
                </div>
                <span className="text-xs font-semibold text-[#6E6E73] dark:text-[#A1A1A6] mt-1">
                  👆 Toca a {config.name} para saludar o interactuar
                </span>
              </button>

              {/* Botón Principal de Micrófono + Dictado por Teclado */}
              <div className="pt-2 max-w-sm mx-auto space-y-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={toggleListening}
                    disabled={voiceMode === 'transcribing'}
                    className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-full text-xs sm:text-sm font-semibold text-white transition-colors min-h-[50px] disabled:opacity-75 ${
                      isListening
                        ? 'bg-red-600 hover:bg-red-700'
                        : voiceMode === 'transcribing'
                          ? 'bg-amber-600'
                          : 'bg-[#9E3304] hover:bg-[#822802]'
                    }`}
                  >
                    {voiceMode === 'transcribing' ? (
                      <>
                        <Sparkles className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>
                          {whisperProgress !== null && whisperProgress < 100
                            ? `Cargando motor de voz (${whisperProgress}%)...`
                            : '⏳ Procesando tu voz...'}
                        </span>
                      </>
                    ) : isListening ? (
                      <>
                        <MicOff className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {voiceMode === 'recorder'
                            ? '🔴 Grabando voz... (Toca para enviar)'
                            : '🔴 Escuchando... (Toca para pausar)'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-4 h-4" />
                        <span>🎙️ Hablar con {config.name}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowKeyboardInput(true);
                      setMicStatusMessage(
                        'Toca el micrófono 🎙️ del teclado de tu celular (o presiona Win + H en Windows) para dictar tu pedido.'
                      );
                      setTimeout(() => textInputRef.current?.focus(), 100);
                    }}
                    className="px-4 py-3.5 rounded-full border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-700 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 shrink-0 min-h-[50px]"
                    title="Dictar con el micrófono del teclado"
                  >
                    <Keyboard className="w-4 h-4 text-[#9E3304] dark:text-amber-400" />
                    <span>Dictar</span>
                  </button>
                </div>

                {isListening && (
                  <div className="text-xs font-mono font-bold text-red-600 dark:text-red-400">
                    Micrófono Continuo Activo · 00:{String(secondsListening).padStart(2, '0')} seg
                  </div>
                )}

                {micStatusMessage && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/90 dark:bg-amber-950/40 px-4 py-2.5 text-left text-xs text-amber-900 dark:text-amber-200 leading-relaxed"
                  >
                    {micStatusMessage}
                  </div>
                )}

                {ttsWarning && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="rounded-2xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/80 px-4 py-2.5 text-left text-xs text-stone-600 dark:text-stone-300 leading-relaxed"
                  >
                    {ttsWarning}
                  </div>
                )}

                {/* Chat directo visible inmediatamente debajo del botón de voz */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const value = chatInput.trim();
                    if (!value) return;
                    processUserInput(value);
                    setChatInput('');
                  }}
                  className="flex items-center gap-2 pt-1"
                >
                  <input
                    ref={textInputRef}
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    aria-label={`Escribir o dictar mensaje para ${config.name}`}
                    placeholder={`Escribe o dicta con el micro del teclado...`}
                    className="flex-1 min-h-[44px] px-4 py-2.5 rounded-full border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#9E3304]"
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim()}
                    className="min-h-[44px] px-5 rounded-full bg-[#9E3304] hover:bg-[#822802] disabled:opacity-45 disabled:pointer-events-none text-xs font-semibold text-white transition-colors shrink-0"
                  >
                    Enviar
                  </button>
                </form>
              </div>
            </div>

            {/* Sugerencias Rápidas de Conversación */}
            <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-3">
              <div className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
                Preguntas Rápidas y Auditoría de Comida
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => processUserInput('¿Qué comida está lista?')}
                  className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-xs font-bold text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 flex items-center gap-1.5"
                >
                  <ChefHat className="w-3.5 h-3.5" />
                  <span>¿Qué comida está lista?</span>
                </button>

                <button
                  type="button"
                  onClick={() => processUserInput('¿Cómo va mi comida?')}
                  className="px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-xs font-semibold text-[#9E3304] dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100"
                >
                  ⏱️ ¿Cómo va mi pedido?
                </button>

                <button
                  type="button"
                  onClick={() => processUserInput('bebidas según el clima')}
                  className="px-3.5 py-2 rounded-xl bg-stone-100 dark:bg-stone-800 text-xs font-semibold text-stone-700 dark:text-stone-300 hover:bg-stone-200 flex items-center gap-1.5"
                >
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                  <span>Bebidas según el clima</span>
                </button>

                <button
                  type="button"
                  onClick={() => processUserInput('recomiéndame algo')}
                  className="px-3.5 py-2 rounded-xl bg-stone-100 dark:bg-stone-800 text-xs font-semibold text-stone-700 dark:text-stone-300 hover:bg-stone-200"
                >
                  ⭐ Especialidades
                </button>

                <button
                  type="button"
                  onClick={() => processUserInput('noticias de futbol de hoy')}
                  className="px-3 py-1.5 rounded-lg border border-dashed border-stone-300 dark:border-stone-700 text-xs font-medium text-stone-400 hover:text-stone-600"
                  title="Prueba el filtro de dominio de Michi"
                >
                  ⚽ ¿Quién ganó el partido? (Filtro)
                </button>

                <button
                  type="button"
                  onClick={() => processUserInput('Michita-chan, salúdame al estilo anime')}
                  className="px-3 py-1.5 rounded-lg bg-pink-50 dark:bg-pink-950/40 border border-pink-300 dark:border-pink-800 text-xs font-bold text-pink-700 dark:text-pink-300 hover:bg-pink-100 flex items-center gap-1"
                >
                  <span>🌸 Saludo Anime Nya~</span>
                </button>
              </div>

              {/* Guía Visual: ¿Cómo Preguntarle a Michi? */}
              <div className="pt-2 border-t border-stone-100 dark:border-stone-800">
                <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2">
                  📖 Guía de Ejemplos: ¿Cómo Preguntar?
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div
                    onClick={() => processUserInput('¿Qué comida está lista?')}
                    className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700/60 hover:border-amber-400 cursor-pointer transition-colors"
                  >
                    <div className="font-bold text-stone-800 dark:text-stone-200 flex items-center gap-1">
                      <span>🍲 Consultar comanda:</span>
                    </div>
                    <div className="text-stone-500">"¿Qué comida está lista?" o "¿Cómo va mi pedido?"</div>
                  </div>

                  <div
                    onClick={() => processUserInput('Quiero dos hamburguesas smash dobles y una limonada frozen')}
                    className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700/60 hover:border-amber-400 cursor-pointer transition-colors"
                  >
                    <div className="font-bold text-stone-800 dark:text-stone-200 flex items-center gap-1">
                      <span>🍔 Ordenar por voz:</span>
                    </div>
                    <div className="text-stone-500">"Quiero dos smash burger dobles y una limonada"</div>
                  </div>

                  <div
                    onClick={() => processUserInput('Tengo mucho calor, ¿qué bebida me recomiendas?')}
                    className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700/60 hover:border-amber-400 cursor-pointer transition-colors"
                  >
                    <div className="font-bold text-stone-800 dark:text-stone-200 flex items-center gap-1">
                      <span>☀️ Clima & Bebidas:</span>
                    </div>
                    <div className="text-stone-500">"Tengo calor, ¿qué bebidas frías tienen?"</div>
                  </div>

                  <div
                    onClick={() => processUserInput('¿Cuál es la especialidad más deliciosa de la casa?')}
                    className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700/60 hover:border-amber-400 cursor-pointer transition-colors"
                  >
                    <div className="font-bold text-stone-800 dark:text-stone-200 flex items-center gap-1">
                      <span>⭐ Recomendación:</span>
                    </div>
                    <div className="text-stone-500">"¿Cuál es el plato más recomendado?"</div>
                  </div>
                </div>
              </div>

              {/* Botón de texto alternativo */}
              <div className="pt-2 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between text-xs">
                <span className="text-stone-400">¿Prefieres dictar o escribir arriba?</span>
                <button
                  type="button"
                  onClick={() => {
                    setShowKeyboardInput(true);
                    textInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    setTimeout(() => textInputRef.current?.focus(), 200);
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-[#9E3304] dark:text-amber-400 hover:underline"
                >
                  <Keyboard className="w-3.5 h-3.5" />
                  <span>Ir al cuadro de dictado</span>
                </button>
              </div>
            </div>
          </div>

          {/* Columna Derecha: Feed de Conversación Persistente y Reconocimiento de Comanda */}
          <div className="lg:col-span-6 space-y-5">
            {/* Historial de conversación (Para que lo que hables SE QUEDE) */}
            <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Registro de Voz & Respuestas</span>
                </div>
                <button
                  type="button"
                  onClick={() => setChatMessages([])}
                  className="text-[11px] text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Limpiar</span>
                </button>
              </div>

              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div className="text-[10px] font-bold text-stone-400 px-1 mb-0.5">
                      {msg.sender === 'user' ? 'Tú (Voz / Comensal)' : config.name} · {msg.time}
                    </div>
                    <div
                      className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-xs leading-relaxed ${
                        msg.sender === 'user'
                          ? 'bg-[#9E3304] text-white rounded-br-none'
                          : 'bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 rounded-bl-none border border-stone-200 dark:border-stone-700'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bandeja de Comanda Detectada en Voz */}
            <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-[#9E3304] dark:text-amber-400" />
                  <span>Platillos Detectados en tu Voz</span>
                </div>
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                  {parsedMatches.length} ítems
                </span>
              </div>

              {parsedMatches.length === 0 ? (
                <div className="p-8 text-center rounded-xl bg-stone-50 dark:bg-stone-800/40 border border-dashed border-stone-200 dark:border-stone-800 space-y-2">
                  <Utensils className="w-8 h-8 text-stone-300 dark:text-stone-600 mx-auto" />
                  <div className="text-xs font-semibold text-stone-600 dark:text-stone-300">
                    Aún no hay platillos reconocidos
                  </div>
                  <div className="text-[11px] text-stone-400 max-w-xs mx-auto">
                    Di por ejemplo: <em>"Quiero dos hamburguesas dobles sin cebolla y una limonada frozen"</em>.
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {parsedMatches.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-3 p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40"
                      >
                        <DishImage
                          src={item.dish.image}
                          alt={item.dish.name}
                          className="w-12 h-12 rounded-lg object-cover shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-bold text-stone-900 dark:text-stone-100 truncate">
                            {item.quantity}x {item.dish.name}
                          </div>
                          <div className="text-[11px] text-stone-500">
                            {item.modifiers.length > 0
                              ? item.modifiers.map((m) => m.label).join(', ')
                              : 'Porción clásica'}
                          </div>
                        </div>
                        <div className="text-xs font-bold text-[#9E3304] dark:text-amber-400 shrink-0">
                          S/ {((item.dish.price + item.modifiers.reduce((s, m) => s + m.priceDelta, 0)) * item.quantity).toFixed(2)}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between text-xs font-bold">
                    <span>Total estimado:</span>
                    <span className="text-[#9E3304] dark:text-amber-400 text-sm">
                      S/ {parsedTotal.toFixed(2)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onAddParsedItemsToCart(parsedMatches);
                      const msg = catGender === 'hembra'
                        ? `¡Anotado! He llevado ${parsedMatches.length} platillos a tu comanda de Mesa #${tableNumber} 💖`
                        : `¡Anotado! He llevado ${parsedMatches.length} platillos a tu comanda de Mesa #${tableNumber} 🍽️`;
                      setAssistantReply(msg);
                      setMichiPose('anotado');
                      speakLine(msg);
                      addChatMessage('michi', msg);
                      setTranscript('');
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#9E3304] hover:bg-[#822802] text-white text-xs font-bold shadow-md transition-colors min-h-[46px]"
                  >
                    <span>Llevar a mi pedido</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VISTA 2: APARIENCIA & CONFIGURACIÓN DE VOZ */}
      {subView === 'apariencia' && (
        <div className="w-full space-y-6">
          <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-6">
            <div>
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                Personalización de Michi & Voz
              </h2>
              <p className="text-xs text-stone-500">
                Configura el género (Macho / Hembra), estilo de voz y atuendo del mesero virtual.
              </p>
            </div>

            {/* Vista Previa Interactiva en Tiempo Real del Michi */}
            <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-[18px] bg-[#F5F5F7] dark:bg-[#252220] border border-black/[0.08] dark:border-white/[0.1]">
              <div className="relative w-32 h-32 rounded-[14px] bg-[#1D1D1F] border border-white/[0.1] flex items-center justify-center p-2 shrink-0 overflow-hidden">
                <img
                  src={getCatSprite(
                    draftConfig.gender || (draftConfig.furColor === 'Blanco' ? 'hembra' : 'macho'),
                    draftConfig.furColor,
                    draftConfig.outfit
                  )}
                  alt="Vista previa Michi en Vivo"
                  className="w-full h-full object-contain apple-product-shadow transition-transform duration-300 hover:scale-105"
                />
              </div>
              <div className="space-y-1.5 text-center sm:text-left flex-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-500 dark:text-amber-400 text-[10px] font-extrabold uppercase tracking-wider">
                  <Sparkles className="w-3 h-3" />
                  <span>Vista Previa en Vivo</span>
                </div>
                <h3 className="text-base font-black text-stone-900 dark:text-stone-100 flex items-center gap-2 justify-center sm:justify-start">
                  <span>{draftConfig.gender === 'hembra' ? 'Michita (Hembra)' : 'Michi (Macho)'}</span>
                  <span className="text-xs font-semibold text-stone-400">· {draftConfig.furColor} con {draftConfig.outfit}</span>
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                  Toca cualquier color de pelaje o atuendo abajo para ver cómo cambia tu mesero virtual al instante.
                  Pulsa <strong className="text-amber-600 dark:text-amber-400">&quot;Guardar Cambios&quot;</strong> para fijar la apariencia.
                </p>
              </div>
            </div>

            {/* 1. Selector de Género (Michi Macho vs Michita Hembra) */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-stone-700 dark:text-stone-300">
                1. Género del Asistente
              </label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() =>
                    setDraftConfig({
                      ...draftConfig,
                      gender: 'macho',
                      name: 'Michi',
                      voiceType: 'energico',
                      voicePitch: 1.05,
                    })
                  }
                  className={`p-4 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                    (draftConfig.gender || (draftConfig.furColor === 'Blanco' ? 'hembra' : 'macho')) === 'macho'
                      ? 'border-[#9E3304] bg-amber-50/50 dark:bg-amber-950/30 ring-2 ring-amber-500/30'
                      : 'border-stone-200 dark:border-stone-800 hover:bg-stone-50'
                  }`}
                >
                  <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center text-2xl shrink-0">
                    🐱
                  </div>
                  <div>
                    <div className="text-xs font-bold text-stone-900 dark:text-stone-100">
                      Michi (Macho)
                    </div>
                    <div className="text-[11px] text-stone-500">
                      Mesero clásico, voz cálida y enérgica estilo Talking Tom.
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setDraftConfig({
                      ...draftConfig,
                      gender: 'hembra',
                      name: 'Michita',
                      voiceType: 'dulce',
                      voicePitch: 1.25,
                    })
                  }
                  className={`p-4 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                    draftConfig.gender === 'hembra'
                      ? 'border-[#9E3304] bg-pink-50/50 dark:bg-pink-950/30 ring-2 ring-pink-500/30'
                      : 'border-stone-200 dark:border-stone-800 hover:bg-stone-50'
                  }`}
                >
                  <div className="w-12 h-12 rounded-xl bg-pink-100 dark:bg-pink-900/40 flex items-center justify-center text-2xl shrink-0">
                    🎀
                  </div>
                  <div>
                    <div className="text-xs font-bold text-stone-900 dark:text-stone-100">
                      Michita (Hembra)
                    </div>
                    <div className="text-[11px] text-stone-500">
                      Mesera cariñosa, tono dulce y alegre con expresiones tiernas.
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* 2. Configuración de Voz y Pruebas */}
            <div className="space-y-3 pt-3 border-t border-stone-100 dark:border-stone-800">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300">
                  2. Estilo de Voz del Asistente
                </label>
                <button
                  type="button"
                  onClick={handleTestVoice}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-xs font-bold text-[#9E3304] dark:text-amber-300 hover:bg-amber-200"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Probar esta voz</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { id: 'dulce', label: '🎀 Michita Dulce', desc: 'Femenina / Tierna & Clara', pitch: 1.25 },
                  { id: 'energico', label: '🎙️ Michi Enérgico', desc: 'Masculina / Claro & Amigable', pitch: 1.05 },
                  { id: 'anime-kawaii', label: '🌸 Anime Kawaii', desc: 'Michita-chan / Waifu Nya~', pitch: 1.48 },
                  { id: 'anime-shonen', label: '🔥 Anime Shonen', desc: 'Michi-kun / Wok Hero', pitch: 1.15 },
                  { id: 'chibi', label: '🐱 Chibi Neko', desc: 'Gatito Tierno Chibi', pitch: 1.65 },
                  { id: 'tom', label: '😸 Talking Tom', desc: 'Animado / Divertido', pitch: 1.35 },
                ].map((v) => {
                  const active = (draftConfig.voiceType || (draftConfig.gender === 'hembra' ? 'dulce' : 'energico')) === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() =>
                        setDraftConfig({
                          ...draftConfig,
                          voiceType: v.id as any,
                          voicePitch: v.pitch,
                        })
                      }
                      className={`p-3 rounded-xl border text-left transition-all ${
                        active
                          ? 'border-[#9E3304] bg-amber-50 dark:bg-amber-950/40 ring-1 ring-amber-500/30'
                          : 'border-stone-200 dark:border-stone-800 hover:bg-stone-50'
                      }`}
                    >
                      <div className="text-xs font-bold text-stone-900 dark:text-stone-100">{v.label}</div>
                      <div className="text-[10px] text-stone-500">{v.desc}</div>
                    </button>
                  );
                })}
              </div>

              {/* Selector de voces del navegador */}
              {systemVoices.length > 0 && (
                <div className="pt-2">
                  <label className="text-[11px] font-semibold text-stone-500 block mb-1">
                    Voz detectada en el dispositivo (Navegador):
                  </label>
                  <select
                    value={selectedVoiceName}
                    onChange={(e) => setSelectedVoiceName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs text-stone-900 dark:text-stone-100 focus:outline-none"
                  >
                    <option value="">Automática de alta fidelidad ({catGender === 'hembra' ? 'Femenina' : 'Masculina'})</option>
                    {systemVoices.map((voice) => {
                      const isNatural = /natural|online|neural/i.test(voice.name);
                      return (
                        <option key={voice.name} value={voice.name}>
                          {isNatural ? '✨ [Voz Humana Natural] ' : ''}{voice.name} ({voice.lang})
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}
            </div>

            {/* 3. Color de Pelaje */}
            <div className="space-y-3 pt-3 border-t border-stone-100 dark:border-stone-800">
              <label className="text-xs font-bold text-stone-700 dark:text-stone-300">
                3. Color de Pelaje
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {FUR_OPTIONS.map((opt) => {
                  const currentGender = draftConfig.gender || (draftConfig.furColor === 'Blanco' ? 'hembra' : 'macho');
                  const thumb = getCatSprite(currentGender, opt.color, draftConfig.outfit);
                  return (
                    <button
                      key={opt.color}
                      type="button"
                      onClick={() => setDraftConfig({ ...draftConfig, furColor: opt.color })}
                      className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                        draftConfig.furColor === opt.color
                          ? 'border-[#9E3304] bg-amber-50 dark:bg-amber-950/40 ring-2 ring-amber-500/40 shadow-sm'
                          : 'border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800/40'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-lg bg-stone-900 border border-stone-800 flex items-center justify-center p-0.5 shrink-0 overflow-hidden shadow-inner">
                        <img src={thumb} alt={opt.label} className="w-full h-full object-contain" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-stone-800 dark:text-stone-200 truncate">{opt.label}</div>
                        <div className="text-[10px] text-stone-400 capitalize">{opt.color}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Atuendo de Servicio */}
            <div className="space-y-3 pt-3 border-t border-stone-100 dark:border-stone-800">
              <label className="text-xs font-bold text-stone-700 dark:text-stone-300">
                4. Atuendo de Servicio
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {OUTFIT_OPTIONS.map((opt) => {
                  const currentGender = draftConfig.gender || (draftConfig.furColor === 'Blanco' ? 'hembra' : 'macho');
                  const thumb = getCatSprite(currentGender, draftConfig.furColor, opt.outfit);
                  return (
                    <button
                      key={opt.outfit}
                      type="button"
                      onClick={() => setDraftConfig({ ...draftConfig, outfit: opt.outfit })}
                      className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                        draftConfig.outfit === opt.outfit
                          ? 'border-[#9E3304] bg-amber-50 dark:bg-amber-950/40 ring-2 ring-amber-500/40 shadow-sm'
                          : 'border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800/40'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-lg bg-stone-900 border border-stone-800 flex items-center justify-center p-0.5 shrink-0 overflow-hidden shadow-inner">
                        <img src={thumb} alt={opt.outfit} className="w-full h-full object-contain" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-stone-900 dark:text-stone-100">{opt.outfit}</div>
                        <div className="text-[10px] text-stone-500">{opt.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Botón Guardar Cambios */}
            <div className="pt-4 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between">
              {savedToast ? (
                <div className="text-xs font-bold text-emerald-600 flex items-center gap-1.5">
                  <Check className="w-4 h-4" />
                  <span>¡Apariencia y voz guardadas correctamente!</span>
                </div>
              ) : (
                <div className="text-xs text-stone-400">
                  Los cambios se sincronizan en todo el Smart Dining OS.
                </div>
              )}
              <button
                type="button"
                onClick={handleSaveAppearance}
                className="px-6 py-2.5 rounded-full bg-[#9E3304] hover:bg-[#822802] text-white text-xs font-semibold transition-colors flex items-center gap-2 min-h-[44px]"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>Guardar Cambios</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VISTA 3: LABORATORIO DE GESTOS Y VOCES */}
      {subView === 'gestos' && (
        <div className="space-y-6">
          {/* 1. Selector de Estilo de Voz para Gestos y Michi */}
          <div className="rounded-[18px] bg-white dark:bg-[#1D1B19] border border-black/[0.08] dark:border-white/[0.1] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-[#9E3304] dark:text-amber-400" />
                  <span>Estilo de Voz de los Gestos y Michi</span>
                </h2>
                <p className="text-xs text-stone-500">
                  Selecciona la voz con la que hablará Michi al interactuar y ejecutar sus gestos.
                </p>
              </div>
              <button
                type="button"
                onClick={handleTestVoice}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-xs font-bold text-[#9E3304] dark:text-amber-300 hover:bg-amber-100 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Probar esta voz</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { id: 'dulce', label: '🎀 Michita Dulce', desc: 'Femenina / Tierna & Clara', pitch: 1.25 },
                { id: 'energico', label: '🎙️ Michi Enérgico', desc: 'Masculina / Claro & Amigable', pitch: 1.05 },
                { id: 'anime-kawaii', label: '🌸 Anime Kawaii', desc: 'Michita-chan / Waifu Nya~', pitch: 1.48 },
                { id: 'anime-shonen', label: '🔥 Anime Shonen', desc: 'Michi-kun / Wok Hero', pitch: 1.15 },
                { id: 'chibi', label: '🐱 Chibi Neko', desc: 'Gatito Tierno Chibi', pitch: 1.65 },
                { id: 'tom', label: '😸 Talking Tom', desc: 'Animado / Divertido', pitch: 1.35 },
              ].map((v) => {
                const active = (config.voiceType || (catGender === 'hembra' ? 'dulce' : 'energico')) === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      const updated = {
                        ...config,
                        voiceType: v.id as any,
                        voicePitch: v.pitch,
                      };
                      onUpdateConfig(updated);
                      setDraftConfig(updated);
                      speakLine(
                        v.id === 'anime-kawaii'
                          ? '¡Konnichiwa! Voz Anime Kawaii activada nya~'
                          : v.id === 'anime-shonen'
                          ? '¡Voz Anime Shonen activada con todo el poder!'
                          : v.id === 'chibi'
                          ? '¡Gatito chibi listo para hablar miau!'
                          : v.id === 'tom'
                          ? '¡Voz Talking Tom activada!'
                          : v.id === 'dulce'
                          ? '¡Voz Michita Dulce activada!'
                          : '¡Voz Michi Enérgico activada!',
                        undefined,
                        v.id as any
                      );
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[#9E3304] bg-amber-50 dark:bg-amber-950/40 ring-1 ring-amber-500/30'
                        : 'border-stone-200 dark:border-stone-800 hover:bg-stone-50'
                    }`}
                  >
                    <div className="text-xs font-bold text-stone-900 dark:text-stone-100">{v.label}</div>
                    <div className="text-[10px] text-stone-500">{v.desc}</div>
                  </button>
                );
              })}
            </div>

            {/* Selector de voces del navegador */}
            {systemVoices.length > 0 && (
              <div className="pt-2">
                <label className="text-[11px] font-semibold text-stone-500 block mb-1">
                  Voz detectada en el dispositivo (Navegador):
                </label>
                <select
                  value={selectedVoiceName}
                  onChange={(e) => setSelectedVoiceName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs text-stone-900 dark:text-stone-100 focus:outline-none"
                >
                  <option value="">Automática de alta fidelidad ({catGender === 'hembra' ? 'Femenina' : 'Masculina'})</option>
                  {systemVoices.map((voice) => {
                    const isNatural = /natural|online|neural/i.test(voice.name);
                    return (
                      <option key={voice.name} value={voice.name}>
                        {isNatural ? '✨ [Voz Humana Natural] ' : ''}{voice.name} ({voice.lang})
                      </option>
                    );
                  })}
                </select>
              </div>
            )}
          </div>

          {/* 2. Laboratorio de Gestos y Expresiones */}
          <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-5">
            <div>
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                Laboratorio de Gestos y Expresiones
              </h2>
              <p className="text-xs text-stone-500">
                Prueba las animaciones, gestos y frases de voz predefinidas para {config.name}.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {MICHI_GESTURES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => handlePlayGesture(g)}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    selectedGesture.id === g.id
                      ? 'border-[#9E3304] bg-amber-50/60 dark:bg-amber-950/30 ring-1 ring-amber-500/30'
                      : 'border-stone-200 dark:border-stone-800 hover:bg-stone-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-stone-900 dark:text-stone-100">{g.title}</span>
                    <Play className="w-3.5 h-3.5 text-[#9E3304] dark:text-amber-400" />
                  </div>
                  <div className="text-[11px] text-stone-500 mb-2">{g.description}</div>
                  <div className="text-[10px] italic text-[#9E3304] dark:text-amber-300 truncate">
                    “{g.speechLine}”
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
