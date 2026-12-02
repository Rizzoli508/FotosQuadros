import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import { useLocation } from 'wouter';
import { Camera, Check, ChevronDown, Star, X, Plus, User, ChevronRight, Download, MessageCircle, RotateCcw, Truck, Package, Lock, ShieldCheck, CheckCircle, Clock } from 'lucide-react';
import { useCreateOrder } from '@/hooks/use-orders';
import { cn } from '@/lib/utils';
import { track, visitId } from '@/lib/track';
import { useDropzone } from 'react-dropzone';
import reviewMaeFilhaImg from '@assets/review_maefilha.jpg';
import visaLogo from '@assets/visa.svg';
import mastercardLogo from '@assets/mastercard.svg';
import ex1 from '@assets/retravium_ex1.jpg';
import ex2 from '@assets/retravium_ex2.jpg';
import ex3 from '@assets/retravium_ex3.jpg';
import ex4 from '@assets/retravium_ex4.jpg';
import ex5 from '@assets/retravium_ex5.jpg';
import ex6 from '@assets/retravium_ex6.jpg';
import rev1 from '@assets/retravium_rev1.jpg';
import rev2 from '@assets/retravium_rev2.jpg';
import rev3 from '@assets/retravium_rev3.jpg';
import reviewFilhaPaiImg from '@assets/filhapaireview.jpg';
import reviewFamilia3Img from '@assets/review3quadro.jpg';
import reviewDogImg from '@assets/quadrodogreview.jpg';
import reviewMaeFilha2Img from '@assets/maefilha2review.jpg';
import couple2pImg from '@assets/casal_pb.jpg';
import couple2pColorImg from '@assets/casal_color.jpg';
import couple2pIntimoImg from '@assets/casal_pb.jpg';
import motherBabyImg from '@assets/maebb1_pb.jpg';
import motherBabyColorImg from '@assets/maebb1_color.jpg';
import motherBabyIntimoImg from '@assets/maebb2_pb.jpg';
import motherBabyIntimoColorImg from '@assets/maebb2_color.jpg';
import motherDaughterImg from '@assets/maefilha_classico_pb.jpg';
import motherDaughterColorImg from '@assets/maefilha_classico_color.jpg';
import motherDaughterIntimoImg from '@assets/maefilha_intimo_pb.jpg';
import motherDaughterIntimoColorImg from '@assets/maefilha_intimo_color.jpg';
import fatherDaughterImg from '@assets/paifilha_classico_pb.jpg';
import fatherDaughterColorImg from '@assets/paifilha_classico_color.jpg';
import fatherDaughterIntimoImg from '@assets/paifilha_intimo_pb.jpg';
import fatherDaughterIntimoColorImg from '@assets/paifilha_intimo_color.jpg';
import motherSonImg from '@assets/maefilho_classico_pb.jpg';
import motherSonColorImg from '@assets/maefilho_classico_color.jpg';
import motherSonIntimoImg from '@assets/maefilho_intimo_pb.jpg';
import motherSonIntimoColorImg from '@assets/maefilho_intimo_color.jpg';
import fatherSonImg from '@assets/paifilho_classico_pb.jpg';
import fatherSonColorImg from '@assets/paifilho_classico_color.jpg';
import fatherSonIntimoImg from '@assets/paifilho_intimo_pb.jpg';
import fatherSonIntimoColorImg from '@assets/paifilho_intimo_color.jpg';
import threePeopleImg1 from '@assets/familia3_e1_pb.jpg';
import threePeopleImg1Color from '@assets/familia3_e1_color.jpg';
import threePeopleImg2 from '@assets/familia3_e2_pb_v2.jpg';
import threePeopleImg2Color from '@assets/familia3_e2_color_v2.jpg';
import threePeopleImg3 from '@assets/familia3_e3_pb.jpg';
import threePeopleImg3Color from '@assets/familia3_e3_color.jpg';
import threePeopleImg4 from '@assets/familia3_e4_pb.jpg';
import threePeopleImg4Color from '@assets/familia3_e4_color.jpg';
import fourPeopleImg1 from '@assets/familia4_e1_pb.jpg';
import fourPeopleImg1Color from '@assets/familia4_e1_color.jpg';
import fourPeopleImg2 from '@assets/familia4_e2_pb.jpg';
import fourPeopleImg2Color from '@assets/familia4_e2_color.jpg';
import fourPeopleImg3 from '@assets/familia4_e3_pb.jpg';
import fourPeopleImg3Color from '@assets/familia4_e3_color.jpg';
import fourPeopleImg4 from '@assets/familia4_e4_pb.jpg';
import fourPeopleImg4Color from '@assets/familia4_e4_color.jpg';
import petImg1 from '@assets/pet1_pb.jpg';
import petImg1Color from '@assets/pet1_color.jpg';
import petImg2 from '@assets/pet2_pb.jpg';
import petImg2Color from '@assets/pet2_color.jpg';
import petImg3 from '@assets/pet3_pb.jpg';
import petImg3Color from '@assets/pet3_color.jpg';

const FRAME_COLORS: Record<string, string> = {
  'Preta de madeira':   '#111111',
  'Branca de madeira':  '#f0efeb',
  'Tabaco de madeira':  '#3a1206',
  'Natural de madeira': '#c8904a',
};

const FAQ = [
  { q: 'O retrato vai parecer mesmo com a pessoa?', a: 'Sim. Nossa tecnologia preserva os traços únicos de cada pessoa — rosto, expressão, postura — enquanto aplica o estilo artístico escolhido. Ocasionalmente o primeiro resultado pode precisar de um ajuste ou dois. Se ainda não ficar do seu agrado após a segunda tentativa, recomendamos enviar uma foto com melhor iluminação.' },
  { q: 'Como vou receber?', a: 'Após a confirmação do pagamento, seu retrato exclusivo chegará direto no seu WhatsApp em até 2 minutos. Caso tenha pedido o quadro impresso, ele será entregue na sua casa no prazo informado no momento da compra.' },
  { q: 'Que tipo de foto devo enviar?', a: 'Fotos com rosto visível e boa iluminação garantem o melhor resultado.' },
  { q: 'A qualidade do retrato é boa?', a: 'Sim. Nossa IA gera retratos em altíssima resolução, com detalhes refinados, cores ricas e acabamento artístico único. Cada retrato é criado especialmente para a sua família, com um nível de realismo e beleza que surpreende.' },
  { q: 'Como posso usar meu retrato?', a: 'Seu retrato digital pode ser usado como foto de perfil, wallpaper do celular, compartilhado com a família ou enviado como presente. E se quiser algo ainda mais especial, peça seu quadro impresso para decorar sua casa.' },
  { q: 'Posso pedir um quadro impresso?', a: 'Sim! Você escolhe o tamanho e o estilo da moldura. O quadro chega pronto para pendurar na sua casa.' },
  { q: 'E se eu não gostar?', a: 'Você tem uma tentativa adicional de geração incluída. Caso o resultado não esteja do seu agrado, recomendamos enviar uma foto com rosto mais visível e boa iluminação para garantir o melhor resultado.' },
];

const CATEGORIES = [
  {
    title: '💐 Especial Dias das Mães',
    slots: 2,
    roles: ['Mãe', 'Filho/Filha'],
    special: true,
    hidden: true,
    molds: [
      { id: 'mae_1', label: 'Mãe & Filha', headlineLabel: 'Mãe & Filha', image: motherDaughterImg,      intimoImage: motherDaughterImg,      colorImage: motherDaughterColorImg },
      { id: 'mae_2', label: 'Mãe & Filha', headlineLabel: 'Mãe & Filha', image: motherDaughterIntimoImg, intimoImage: motherDaughterIntimoImg, colorImage: motherDaughterIntimoColorImg },
      { id: 'mae_3', label: 'Mãe & Filho', headlineLabel: 'Mãe & Filho', image: motherSonImg,           intimoImage: motherSonImg,           colorImage: motherSonColorImg },
      { id: 'mae_4', label: 'Mãe & Filho', headlineLabel: 'Mãe & Filho', image: motherSonIntimoImg,     intimoImage: motherSonIntimoImg,     colorImage: motherSonIntimoColorImg },
    ],
  },
  {
    title: '2 Pessoas',
    slots: 2,
    roles: ['Pessoa 1', 'Pessoa 2'],
    molds: [
      { id: '2p_1',  label: 'Casal',              headlineLabel: 'Casal',        image: couple2pImg,              colorImage: couple2pColorImg },
      { id: '2p_2c', label: 'Mãe & Bebê',  headlineLabel: 'Mãe & Bebê',  image: motherBabyImg,           colorImage: motherBabyColorImg },
      { id: '2p_2i', label: 'Mãe & Bebê',  headlineLabel: 'Mãe & Bebê',  image: motherBabyIntimoImg,     colorImage: motherBabyIntimoColorImg },
      { id: '2p_3c', label: 'Mãe & Filha', headlineLabel: 'Mãe & Filha', image: motherDaughterImg,        colorImage: motherDaughterColorImg },
      { id: '2p_3i', label: 'Mãe & Filha', headlineLabel: 'Mãe & Filha', image: motherDaughterIntimoImg,  colorImage: motherDaughterIntimoColorImg },
      { id: '2p_4c', label: 'Pai & Filha', headlineLabel: 'Pai & Filha', image: fatherDaughterImg,        colorImage: fatherDaughterColorImg },
      { id: '2p_4i', label: 'Pai & Filha', headlineLabel: 'Pai & Filha', image: fatherDaughterIntimoImg,  colorImage: fatherDaughterIntimoColorImg },
      { id: '2p_5c', label: 'Mãe & Filho', headlineLabel: 'Mãe & Filho', image: motherSonImg,             colorImage: motherSonColorImg },
      { id: '2p_5i', label: 'Mãe & Filho', headlineLabel: 'Mãe & Filho', image: motherSonIntimoImg,       colorImage: motherSonIntimoColorImg },
      { id: '2p_6c', label: 'Pai & Filho', headlineLabel: 'Pai & Filho', image: fatherSonImg,             colorImage: fatherSonColorImg },
      { id: '2p_6i', label: 'Pai & Filho', headlineLabel: 'Pai & Filho', image: fatherSonIntimoImg,       colorImage: fatherSonIntimoColorImg },
    ],
  },
  {
    title: '3 Pessoas',
    slots: 3,
    roles: ['Pessoa 1', 'Pessoa 2', 'Pessoa 3'],
    molds: [
      { id: '3p_1', label: 'Abraço',  headlineLabel: 'Esse Abraço',   image: threePeopleImg1, intimoImage: threePeopleImg1, colorImage: threePeopleImg1Color },
      { id: '3p_3', label: 'Ternura', headlineLabel: 'Essa Ternura',  image: threePeopleImg3, intimoImage: threePeopleImg3, colorImage: threePeopleImg3Color },
      { id: '3p_4', label: 'Laço',    headlineLabel: 'Esse Laço',     image: threePeopleImg4, intimoImage: threePeopleImg4, colorImage: threePeopleImg4Color },
    ],
  },
  {
    title: '4 Pessoas',
    slots: 4,
    roles: ['Pessoa 1', 'Pessoa 2', 'Pessoa 3', 'Pessoa 4'],
    molds: [
      { id: '4p_1', label: 'Raízes',  headlineLabel: 'Suas Raízes',   image: fourPeopleImg1, intimoImage: fourPeopleImg1, colorImage: fourPeopleImg1Color },
      { id: '4p_2', label: 'Amor',    headlineLabel: 'Esse Amor',     image: fourPeopleImg2, intimoImage: fourPeopleImg2, colorImage: fourPeopleImg2Color },
      { id: '4p_3', label: 'Laços',   headlineLabel: 'Esses Laços',   image: fourPeopleImg3, intimoImage: fourPeopleImg3, colorImage: fourPeopleImg3Color },
      { id: '4p_4', label: 'Memória', headlineLabel: 'Essa Memória',  image: fourPeopleImg4, intimoImage: fourPeopleImg4, colorImage: fourPeopleImg4Color },
    ],
  },
  {
    title: 'Com Pet',
    slots: 2,
    roles: ['Pessoa', 'Pet'],
    molds: [
      { id: 'pet_1', label: 'Vocês Dois',      headlineLabel: 'Vocês Dois',      image: petImg1, intimoImage: petImg1, colorImage: petImg1Color },
      { id: 'pet_2', label: 'Amor Peludo',     headlineLabel: 'Esse Amor Peludo', image: petImg2, intimoImage: petImg2, colorImage: petImg2Color, roles: ['Pessoa 1', 'Pessoa 2', 'Pet'] },
      { id: 'pet_3', label: 'Família Completa', headlineLabel: 'Toda a Família',  image: petImg3, intimoImage: petImg3, colorImage: petImg3Color, roles: ['Pessoa 1', 'Pessoa 2', 'Pessoa 3', 'Pet'] },
    ],
  },
];

// Cupons que chegam por link do WhatsApp (#criar?promo=… ou #retomar?…&promo=…).
// Os preços valem também no servidor (VALID_PRICES / creditsFor em server/routes.ts).
const COUPONS: Record<string, { label: string; prices: Record<number, number> }> = {
  RETRA30: { label: '30% OFF', prices: { 1: 13, 3: 20, 6: 34 } }, // fotos futuras (pós-venda)
  VOLTA20: { label: '20% OFF', prices: { 1: 15, 3: 23, 6: 39 } }, // retomada do Pix expirado
};
function getPromoFromHash(): string | null {
  const q = new URLSearchParams((window.location.hash.split('?')[1] || ''));
  const code = (q.get('promo') || '').toUpperCase();
  if (COUPONS[code]) {
    try { sessionStorage.setItem('retravium_promo', code); } catch { /* sem armazenamento */ }
    return code;
  }
  try {
    const saved = (sessionStorage.getItem('retravium_promo') || '').toUpperCase();
    if (COUPONS[saved]) return saved;
  } catch { /* sem armazenamento */ }
  return null;
}

// IDs de exibição → molde real da API + subestilo
const MOLD_API_MAP: Record<string, { moldId: string; subStyle: string }> = {
  'mae_1': { moldId: '2p_3', subStyle: 'classico' },
  'mae_2': { moldId: '2p_3', subStyle: 'intimo' },
  'mae_3': { moldId: '2p_5', subStyle: 'classico' },
  'mae_4': { moldId: '2p_5', subStyle: 'intimo' },
  '2p_2c': { moldId: '2p_2', subStyle: 'classico' },
  '2p_2i': { moldId: '2p_2', subStyle: 'intimo' },
  '2p_3c': { moldId: '2p_3', subStyle: 'classico' },
  '2p_3i': { moldId: '2p_3', subStyle: 'intimo' },
  '2p_4c': { moldId: '2p_4', subStyle: 'classico' },
  '2p_4i': { moldId: '2p_4', subStyle: 'intimo' },
  '2p_5c': { moldId: '2p_5', subStyle: 'classico' },
  '2p_5i': { moldId: '2p_5', subStyle: 'intimo' },
  '2p_6c': { moldId: '2p_6', subStyle: 'classico' },
  '2p_6i': { moldId: '2p_6', subStyle: 'intimo' },
};

interface FaceSlot {
  role: string;
  file: File | null;
  preview: string | null;
}

// ── URL → molde direto (para anúncios) ──────────────────────────────────────
const URL_MOLD_MAP: Record<string, string> = {
  '/casal':       '2p_1',
  '/mae-bebe':    '2p_2c',
  '/mae-bebe-2':  '2p_2i',
  '/mae-filha':   '2p_3c',
  '/mae-filha-2': '2p_3i',
  '/pai-filha':   '2p_4c',
  '/pai-filha-2': '2p_4i',
  '/mae-filho':   '2p_5c',
  '/mae-filho-2': '2p_5i',
  '/pai-filho':   '2p_6c',
  '/pai-filho-2': '2p_6i',
  '/familia-3':         '3p_1',
  '/familia-3-ternura': '3p_3',
  '/familia-3-laco':    '3p_4',
  '/familia-4':         '4p_1',
  '/familia-4-amor':    '4p_2',
  '/familia-4-lacos':   '4p_3',
  '/familia-4-memoria': '4p_4',
  '/pet':               'pet_1',
  '/pet-amor-peludo':   'pet_2',
  '/pet-familia':       'pet_3',
};

// molde → URL (para atualizar a barra de endereço ao clicar na galeria)
const MOLD_URL_MAP: Record<string, string> = {
  '2p_1':  '/casal',
  '2p_2c': '/mae-bebe',    '2p_2i': '/mae-bebe-2',
  '2p_3c': '/mae-filha',   '2p_3i': '/mae-filha-2',
  '2p_4c': '/pai-filha',   '2p_4i': '/pai-filha-2',
  '2p_5c': '/mae-filho',   '2p_5i': '/mae-filho-2',
  '2p_6c': '/pai-filho',   '2p_6i': '/pai-filho-2',
  '3p_1': '/familia-3', '3p_3': '/familia-3-ternura', '3p_4': '/familia-3-laco',
  '4p_1': '/familia-4', '4p_2': '/familia-4-amor', '4p_3': '/familia-4-lacos', '4p_4': '/familia-4-memoria',
  'pet_1': '/pet', 'pet_2': '/pet-amor-peludo', 'pet_3': '/pet-familia',
  'mae_1': '/mae-filha', 'mae_2': '/mae-filha-2', 'mae_3': '/mae-filho', 'mae_4': '/mae-filho-2',
};

function getUrlMoldId(): string | null {
  return URL_MOLD_MAP[window.location.pathname] ?? null;
}

function FaceUploadSlot({ slot, onUpload, onRemove }: { slot: FaceSlot; onUpload: (files: File[]) => void; onRemove: () => void }) {
  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      onUpload([acceptedFiles[0]]);
    }
  }, [onUpload]);

  // Uma foto por espaço: o seletor do celular só deixa escolher uma, e ela entra direto.
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] },
    multiple: false,
  });

  return (
    <div className="flex flex-col items-start gap-1.5 flex-1 md:flex-none min-w-0">
      {slot.preview ? (
        <div className="relative w-full h-28 md:w-32 md:h-36 rounded-2xl overflow-hidden group">
          <img
            src={slot.preview}
            alt={slot.role}
            className="w-full h-full object-cover"
            data-testid={`img-face-${slot.role}`}
          />
          <button
            onClick={onRemove}
            data-testid={`button-remove-face-${slot.role}`}
            className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/55 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/75 transition-colors z-10"
            aria-label="Remover foto"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div
          {...getRootProps()}
          data-testid={`upload-face-${slot.role}`}
          className={cn(
            "relative w-full h-28 md:w-32 md:h-36 rounded-2xl border flex flex-col items-center justify-center cursor-pointer transition-all duration-200",
            isDragActive
              ? "border-[#C9A96E]/60 bg-[#C9A96E]/6 scale-[1.02]"
              : "border-[#2d2620]/12 bg-[#2d2620]/[0.025] hover:border-[#C9A96E]/40 hover:bg-[#C9A96E]/4"
          )}
        >
          <input {...getInputProps()} />
          {/* Icon card */}
          <div className="relative mb-3">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center"
              style={{ background: 'rgba(45,38,32,0.07)' }}>
              <User className="w-6 h-6" style={{ color: 'rgba(45,38,32,0.28)' }} />
            </div>
            <div className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center"
              style={{ background: 'rgba(45,38,32,0.13)' }}>
              <Plus className="w-2.5 h-2.5" style={{ color: 'rgba(45,38,32,0.55)' }} />
            </div>
          </div>
          <p className="text-sm font-semibold tracking-wide" style={{ color: 'rgba(45,38,32,0.65)' }}>
            Adicionar foto
          </p>
        </div>
      )}
    </div>
  );
}

const LOADING_REVIEWS = [
  { name: 'Patricia Nunes', location: 'Rio de Janeiro, RJ', initials: 'PN', color: '#4A6B5C', photo: reviewMaeFilha2Img, text: '"Presentei minha mãe com o retrato. Ela ficou sem palavras. Presente mais especial que já fiz!"' },
  { name: 'Rafael Mendes', location: 'São Paulo, SP', initials: 'RM', color: '#8B6F47', photo: reviewDogImg, text: '"Fiz do meu cachorro e ficou uma obra de arte! Todo mundo pergunta como eu consegui."' },
  { name: 'Fernanda Lima', location: 'Belo Horizonte, MG', initials: 'FL', color: '#7A5C8B', photo: reviewFamilia3Img, text: '"O retrato da minha família ficou perfeito. Já estou pedindo o segundo!"' },
  { name: 'Camila Rocha', location: 'Curitiba, PR', initials: 'CR', color: '#3D5C8B', photo: reviewFilhaPaiImg, text: '"Fiz de presente pro meu pai. Ele ficou emocionado, nunca vi ele assim!"' },
  { name: 'Juliana Ferreira', location: 'Florianópolis, SC', initials: 'JF', color: '#8B4A5C', photo: reviewMaeFilhaImg, text: '"Mandei pra minha mãe no WhatsApp e ela chorou na hora que viu. Melhor presente que já dei!"' },
];

const MOLD_BY_ID = (id: string) => CATEGORIES.flatMap(c => c.molds).find(m => m.id === id)!;
const MAIS_FEITOS = {
  title: '⭐ Mais feitos',
  slots: 2,
  roles: ['Pessoa 1', 'Pessoa 2'],
  molds: ['2p_1', '2p_3c', '2p_4c', '3p_1', '4p_1', 'pet_1'].map(MOLD_BY_ID),
};

// Símbolo do Pix (desenho do Simple Icons, CC0)
function PixIcon({ className = 'w-4 h-4', color = '#32BCAD' }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={color} aria-hidden="true">
      <path d="M5.283 18.36a3.505 3.505 0 0 0 2.493-1.032l3.6-3.6a.684.684 0 0 1 .946 0l3.613 3.613a3.504 3.504 0 0 0 2.493 1.032h.71l-4.56 4.56a3.647 3.647 0 0 1-5.156 0L4.85 18.36ZM18.428 5.627a3.505 3.505 0 0 0-2.493 1.032l-3.613 3.614a.67.67 0 0 1-.946 0l-3.6-3.6A3.505 3.505 0 0 0 5.283 5.64h-.434l4.573-4.572a3.646 3.646 0 0 1 5.156 0l4.559 4.559ZM1.068 9.422 3.79 6.699h1.492a2.483 2.483 0 0 1 1.744.722l3.6 3.6a1.73 1.73 0 0 0 2.443 0l3.614-3.613a2.482 2.482 0 0 1 1.744-.723h1.767l2.737 2.737a3.646 3.646 0 0 1 0 5.156l-2.736 2.736h-1.768a2.482 2.482 0 0 1-1.744-.722l-3.613-3.613a1.77 1.77 0 0 0-2.444 0l-3.6 3.6a2.483 2.483 0 0 1-1.744.722H3.791l-2.723-2.723a3.646 3.646 0 0 1 0-5.156" />
    </svg>
  );
}

// Prévia "bloqueada" no formato do retrato gerado (4:5). Não mostra nada da foto enviada.
function PortraitPlaceholder({ className = '', label = 'Seu retrato', image }: { className?: string; label?: string; image?: string | null }) {
  return (
    <div className={`relative aspect-[4/5] overflow-hidden rounded-2xl ${className}`}
      style={{ background: 'radial-gradient(120% 90% at 30% 20%, #f3e6c8 0%, #d9c08f 45%, #b8955a 100%)' }}>
      {/* Foto de exemplo do estilo escolhido, MUITO borrada: dá a ideia do retrato sem mostrar a pessoa do exemplo */}
      {image && (
        <img src={image} alt="" aria-hidden draggable={false}
          className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
          style={{ filter: 'blur(26px) saturate(1.1)', transform: 'scale(1.35)' }} />
      )}
      <div className="absolute -top-10 -left-8 w-40 h-40 rounded-full blur-2xl opacity-60" style={{ background: '#fff6e0' }} />
      <div className="absolute bottom-0 right-0 w-44 h-44 rounded-full blur-3xl opacity-40" style={{ background: '#8a6a2a' }} />
      <motion.div
        className="absolute inset-y-0 w-1/2"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)' }}
        initial={{ x: '-120%' }}
        animate={{ x: '260%' }}
        transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut', repeatDelay: 0.6 }}
      />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white">
        {label && <span className="font-serif italic text-lg drop-shadow">{label}</span>}
      </div>
    </div>
  );
}

type CategoryType = typeof CATEGORIES[0];
type MoldType = CategoryType['molds'][0];

function CategorySection({ category, onOpenStyle }: { category: CategoryType; onOpenStyle: (id: string, cat: CategoryType) => void }) {
  const [showColor, setShowColor] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    let interval: ReturnType<typeof setInterval> | null = null;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          interval = setInterval(() => setShowColor(prev => !prev), 3000);
        } else {
          if (interval) { clearInterval(interval); interval = null; }
          setShowColor(false);
        }
      },
      { threshold: 0.4 }
    );
    observer.observe(el);
    return () => { observer.disconnect(); if (interval) clearInterval(interval); };
  }, []);

  const getImgSrc = (mold: MoldType) => {
    if (showColor) {
      return (mold as any).colorImage || mold.image;
    }
    return mold.image;
  };

  return (
    <div ref={sectionRef} className={`relative group ${(category as any).special ? 'bg-gradient-to-r from-rose-50 to-pink-50 -mx-4 px-4 py-6 rounded-2xl border border-rose-100' : ''}`}>
      <h3 className={`font-serif text-xl mb-4 ${(category as any).special ? 'text-rose-700 text-2xl' : 'text-primary'}`}>{category.title}</h3>
      <div
        className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide cursor-grab active:cursor-grabbing scroll-smooth"
        onMouseDown={(e) => {
          const el = e.currentTarget;
          const startX = e.pageX - el.offsetLeft;
          const scrollLeft = el.scrollLeft;
          let dragged = false;
          const onMove = (ev: MouseEvent) => {
            ev.preventDefault();
            const x = ev.pageX - el.offsetLeft;
            const walk = (x - startX) * 1.5;
            if (Math.abs(x - startX) > 5) dragged = true;
            el.scrollLeft = scrollLeft - walk;
          };
          const onUp = () => {
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
            if (dragged) el.addEventListener('click', (ev) => ev.stopPropagation(), { once: true, capture: true });
          };
          document.addEventListener('mousemove', onMove);
          document.addEventListener('mouseup', onUp);
        }}
      >
        {category.molds.map((mold) => (
          <button
            key={mold.id}
            data-testid={`button-style-${mold.id}`}
            onClick={() => onOpenStyle(mold.id, category)}
            className="group flex-shrink-0 w-[200px] md:w-[240px] flex flex-col text-left hover-elevate active-elevate-2 transition-all duration-300"
          >
            <div className="w-full aspect-[3/4] bg-primary rounded-xl shadow-xl relative overflow-hidden mb-3">
              {mold.image ? (
                <>
                  <img
                    src={mold.image}
                    alt={mold.label}
                    className={`absolute inset-0 w-full h-full object-cover ${(mold.id === '3p_3' || mold.id === '4p_2') ? 'scale-110' : ''}`}
                  />
                  {(mold as any).colorImage && (
                    <img
                      src={(mold as any).colorImage}
                      alt=""
                      aria-hidden="true"
                      className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-[900ms] ${(mold.id === '3p_3' || mold.id === '4p_2') ? 'scale-110' : ''}`}
                      style={{ opacity: showColor ? 1 : 0 }}
                    />
                  )}
                </>
              ) : (
                <div className="absolute inset-4 border border-white/10 flex items-center justify-center">
                  <Camera className="w-6 h-6 text-white/20" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex items-end p-3">
                <span className="text-white/60 font-sans text-xs">{mold.label}</span>
              </div>
            </div>
          </button>
        ))}
      </div>
      <button
        onClick={(e) => {
          const container = e.currentTarget.previousElementSibling;
          if (container) container.scrollBy({ left: 200, behavior: 'smooth' });
        }}
        className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white/20 backdrop-blur-md text-white rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
}

// Pacotes de retratos digitais oferecidos no checkout.
// `description` é o nome que vai para a AppMax/planilha — manter estável.
type PackId = 1 | 3 | 6;
const PACKS: { id: PackId; credits: number; name: string; description: string; price: number; anchor: number; perUnit: string; badge?: string }[] = [
  { id: 1, credits: 1, name: '1 Retrato', description: 'Retrato Digital HD retravium', price: 19, anchor: 39, perUnit: 'R$ 19 por retrato' },
  { id: 3, credits: 3, name: '3 Retratos', description: 'Pack Família — 3 Retratos HD retravium', price: 29, anchor: 59, perUnit: 'R$ 9,67 por retrato', badge: 'Mais Popular' },
  { id: 6, credits: 6, name: '6 Retratos', description: 'Pack Memórias — 6 Retratos HD retravium', price: 49, anchor: 99, perUnit: 'R$ 8,17 por retrato', badge: 'Melhor Valor' },
];

// Página final — carrossel de exemplos e depoimentos (mesmo formato do RevivaFotos).
// Troque cada `null` por um import de imagem (ex.: import ex1 from '@assets/exemplo1.jpg').
const FINAL_SHOWCASE: (string | null)[] = [ex1, ex2, ex3, ex4, ex5, ex6];

// Tema Black Friday na faixa de urgência e no selo do botão fixo da página final.
// Depois da campanha, troque para false que volta para "Seu desconto de X% expira em".
const BLACK_FRIDAY = false;

// ⚠️ TESTE DE PAGAMENTO: o checkout cobra R$ 1,00 em qualquer pacote (a página continua mostrando
// os preços normais) — mas SÓ no localhost e no endereço de teste do Railway (*.up.railway.app).
// No domínio real (retravium.com) o valor é sempre o do pacote, sem precisar lembrar de desligar.
let TEST_PAYMENT_1_REAL =
  import.meta.env.DEV ||
  (typeof window !== 'undefined' && /(^localhost$|^127\.0\.0\.1$|\.up\.railway\.app$)/.test(window.location.hostname));
// Teste em produção: o servidor avisa se a variável TEST_PRICES=1 está ligada no Railway.
if (typeof window !== 'undefined') {
  fetch('/api/test-mode').then(r => r.json()).then(d => { if (d?.testPrices) TEST_PAYMENT_1_REAL = true; }).catch(() => {});
}
const FINAL_REVIEWS: { name: string; city: string; text: string; photo: string | null }[] = [
  { name: 'Maya J.', city: 'São Paulo, SP', text: 'É absolutamente incrível! Eu nunca esperei que ficasse tão bonito. Parece um retrato de estúdio de verdade!', photo: rev1 },
  { name: 'Sofia B.', city: 'Rio de Janeiro, RJ', text: 'Fiz um retrato com a foto da minha avó que já faleceu. Ver nós duas juntas assim me emocionou demais.', photo: rev2 },
  { name: 'David K.', city: 'Salvador, BA', text: 'Fiz o retrato da família inteira e ficou perfeito. Já estou ansioso para criar mais!', photo: rev3 },
];

export default function Home() {
  const [, navigate] = useLocation();
  const [openStyleId, setOpenStyleId] = useState<string | null>(() => getUrlMoldId());
  const [selectedSubStyle, setSelectedSubStyle] = useState<'classico' | 'intimo'>(() => {
    const id = getUrlMoldId();
    const intimoIds = ['2p_2i','2p_3i','2p_4i','2p_5i','2p_6i','mae_2','mae_4'];
    return (id && intimoIds.includes(id)) ? 'intimo' : 'classico';
  });
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [showStickyUpload, setShowStickyUpload] = useState(false);

  // ── Scroll refs para efeitos cinematográficos ──
  const overlayScrollRef = useRef<HTMLDivElement>(null);
  const quoteContainerRef = useRef<HTMLElement>(null);
  const { scrollYProgress: quoteScrollProgress } = useScroll({
    target: quoteContainerRef,
    container: overlayScrollRef,
    offset: ["start end", "end start"],
  });
  const quoteY = useTransform(quoteScrollProgress, [0, 1], [40, -40]);
  const quoteOpacity = useTransform(quoteScrollProgress, [0, 0.15, 0.85, 1], [0, 1, 1, 0]);
  const [faceSlots, setFaceSlots] = useState<FaceSlot[]>(() => {
    const id = getUrlMoldId();
    if (!id) return [];
    const cat = CATEGORIES.find(c => c.molds.some(m => m.id === id));
    const roles: string[] = cat ? ((cat.molds.find(m => m.id === id) as any)?.roles ?? cat.roles) : [];
    return roles.map(r => ({ role: r, file: null, preview: null }));
  });
  const [finish, setFinish] = useState<'bw' | 'color'>('color');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);
  const [showResultScreen, setShowResultScreen] = useState(false);
  // true só durante uma geração REAL (chamada de verdade à IA, pós-pagamento)
  const [isRealGeneration, setIsRealGeneration] = useState(false);
  const [timeLeft, setTimeLeft] = useState(15 * 60);

  // Checkout — só retrato digital (pacote 1/3/6, escolhido na página final).
  // O quadro em tela é oferecido depois, pelo WhatsApp, quando o cliente já viu a foto.
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [selectedPackId, setSelectedPackId] = useState<PackId>(3);
  const [promo, setPromo] = useState<string | null>(() => getPromoFromHash());
  const livePacks = PACKS.map(p => (promo && COUPONS[promo]
    ? { ...p, price: COUPONS[promo].prices[p.id] ?? p.price, perUnit: `R$ ${((COUPONS[promo].prices[p.id] ?? p.price) / p.credits).toFixed(2).replace('.', ',').replace(',00', '')} por retrato` }
    : p));
  const [checkoutStep, setCheckoutStep] = useState<'form' | 'pix' | 'card' | 'success'>('form');
  const [payMethod, setPayMethod] = useState<'PIX' | 'CREDIT_CARD'>('PIX');
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [pixData, setPixData] = useState<{ qrCode: string; pixCopyPaste: string } | null>(null);
  const [pixOrderId, setPixOrderId] = useState<number | null>(null);
  const [boletoUrl, setBoletoUrl] = useState('');
  const [form, setForm] = useState({ name: '', email: '', cpf: '', phone: '', cep: '', street: '', number: '', complement: '', neighborhood: '', city: '', state: '' });
  const [pixTimer, setPixTimer] = useState(0);
  const [pixCopied, setPixCopied] = useState(false);
  const [cardForm, setCardForm] = useState({ holderName: '', number: '', expiryMonth: '', expiryYear: '', ccv: '' });
  const [checkoutFormPage, setCheckoutFormPage] = useState(1);
  // CTA fixo da página final — aparece quando o botão "Liberar meu retrato" sai da tela (rolando pra baixo)
  const finalCtaRef = useRef<HTMLButtonElement>(null);
  const [showStickyCta, setShowStickyCta] = useState(false);
  const [genProgress, setGenProgress] = useState(0);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [packCredits, setPackCredits] = useState(0);
  const [packTotal, setPackTotal] = useState(0);
  const [packScreenOpen, setPackScreenOpen] = useState(false);
  const [packPortraits, setPackPortraits] = useState<(string | null)[]>([]);
  const [activePackSlot, setActivePackSlot] = useState<number | null>(null);
  const [packRegens, setPackRegens] = useState<number[]>([]);
  const [singleRegenCount, setSingleRegenCount] = useState(0);
  const [portraitId, setPortraitId] = useState<string | null>(null);
  const [whatsappStatus, setWhatsappStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [successPhone, setSuccessPhone] = useState('');
  const [showRetryPhone, setShowRetryPhone] = useState(false);
  const autoSentRef = useRef(false);
  // Pedido cujo retrato o servidor gera e entrega no WhatsApp sozinho (token só vale p/ este pedido)
  const [serverOrder, setServerOrder] = useState<{ id: number; token: string } | null>(null);
  const [serverDelivered, setServerDelivered] = useState(false);
  // Página dedicada de "Pedido confirmado" (aparece logo após pagar, no lugar do carregamento)
  const [orderPageOpen, setOrderPageOpen] = useState(false);
  const [uploadNote, setUploadNote] = useState('');
  // Modo "próximo retrato do pacote": aberto pelo link do WhatsApp (#proximo?orderId=…&token=…)
  const [packResume, setPackResume] = useState<{ id: number; token: string; name: string } | null>(null);
  const [packResumeError, setPackResumeError] = useState('');
  const [extraBusy, setExtraBusy] = useState(false);
  const [packStatuses, setPackStatuses] = useState<string[]>([]); // 'empty' | 'pending' | 'ready' | 'delivered' | 'failed'
  const [orderSlot, setOrderSlot] = useState<number | null>(null); // retrato do pacote mostrado na página de pedido
  const packImgRef = useRef<Record<number, string>>({});
  const orderHandle = serverOrder ?? (packResume ? { id: packResume.id, token: packResume.token } : null);
  const [showOrderRetry, setShowOrderRetry] = useState(false); // editando o número de envio
  const [orderPhoneInput, setOrderPhoneInput] = useState('');
  const [orderPhoneBusy, setOrderPhoneBusy] = useState(false);
  const [orderPhoneMsg, setOrderPhoneMsg] = useState('');

  // Busca a situação do pacote no servidor (quais retratos já existem) e baixa as imagens prontas
  const fetchPack = async (r: { id: number; token: string }) => {
    try {
      const res = await fetch(`/api/orders/${r.id}/pack?token=${encodeURIComponent(r.token)}`);
      const data = await res.json().catch(() => ({}));
      if (res.status === 402) return null; // pagamento ainda sendo confirmado
      if (!res.ok) { setPackResumeError(data.message || 'Link inválido.'); return null; }
      const slots: { n: number; status: string }[] = data.slots || [];
      setPackTotal(data.total);
      setPackStatuses(slots.map(x => x.status));
      setPackResume(prev => ({ id: r.id, token: r.token, name: data.name || prev?.name || '' }));
      if (data.phone) setForm(f => (f.phone ? f : { ...f, phone: data.phone }));
      setPackPortraits(Array.from({ length: data.total }, (_, i) => packImgRef.current[i] || null));
      for (const sl of slots) {
        if ((sl.status === 'ready' || sl.status === 'delivered') && !packImgRef.current[sl.n]) {
          try {
            const ir = await fetch(`/api/orders/${r.id}/pack/${sl.n}/image?token=${encodeURIComponent(r.token)}`);
            const id = await ir.json();
            if (id.status === 'ready') {
              packImgRef.current[sl.n] = `data:${id.mimeType};base64,${id.imageBase64}`;
              setPackPortraits(Array.from({ length: data.total }, (_, i) => packImgRef.current[i] || null));
            }
          } catch { /* tenta no próximo ciclo */ }
        }
      }
      return slots.map(x => x.status);
    } catch { return null; }
  };

  // Link de retomada do Pix expirado (#retomar?orderId=…&token=…&promo=VOLTA20): restaura fotos, estilo,
  // pacote e contato e abre direto a página final com o cupom aplicado.
  useEffect(() => {
    const m = /^#retomar\?(.*)$/.exec(window.location.hash);
    if (!m) return;
    const q = new URLSearchParams(m[1]);
    const id = parseInt(q.get('orderId') || '', 10);
    const token = q.get('token') || '';
    if (!id || !token) return;
    (async () => {
      try {
        const res = await fetch(`/api/orders/${id}/resume?token=${encodeURIComponent(token)}`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) { setPackResumeError(data.message || 'Não encontramos esse pedido.'); return; }
        const display = Object.entries(MOLD_API_MAP).find(([, v]) => v.moldId === data.moldId && v.subStyle === data.subStyle)?.[0] || data.moldId;
        setOpenStyleId(display);
        setSelectedSubStyle(data.subStyle === 'intimo' ? 'intimo' : 'classico');
        setFinish(data.finish === 'color' ? 'color' : 'bw');
        setFaceSlots((data.images as string[]).map((img, i) => ({ role: `Foto ${i + 1}`, file: null, preview: img })));
        setSelectedPackId(data.credits >= 6 ? 6 : data.credits >= 3 ? 3 : 1);
        setForm(f => ({ ...f, name: data.name || f.name, phone: data.phone || f.phone }));
        setShowResultScreen(true);
      } catch { setPackResumeError('Não consegui abrir seu pedido. Tente de novo.'); }
    })();
  }, []);

  // Link do WhatsApp (#proximo?orderId=…&token=…): abre direto a tela "Seu Pack"
  useEffect(() => {
    const m = /^#proximo\?(.*)$/.exec(window.location.hash);
    if (!m) return;
    const q = new URLSearchParams(m[1]);
    const id = parseInt(q.get('orderId') || '', 10);
    const token = q.get('token') || '';
    if (!id || !token) return;
    fetchPack({ id, token }).then(st => { if (st) setPackScreenOpen(true); else setPackResumeError(prev => prev || 'Não consegui abrir seu pacote. Tente de novo.'); });
  }, []);

  // Enquanto algum retrato do pacote estiver sendo criado, atualiza a cada 4 s
  useEffect(() => {
    if (!packResume || !packResume.token || packResumeError || !(packScreenOpen || orderPageOpen)) return;
    if (packStatuses.length > 0 && !packStatuses.some(st => st === 'pending' || st === 'ready')) return;
    const t = setInterval(() => fetchPack(packResume), 4000);
    return () => clearInterval(t);
  }, [packResume, packScreenOpen, orderPageOpen, packStatuses]); // eslint-disable-line react-hooks/exhaustive-deps

  // Envia as fotos do retrato escolhido; o servidor gera e manda no WhatsApp e a tela de "retrato pronto" acompanha
  const submitExtraPortrait = async (slot: number) => {
    if (!packResume || extraBusy) return;
    setExtraBusy(true);
    try {
      const generation = await buildGenerationPayload();
      if (!generation) { alert('Escolha o estilo e envie pelo menos uma foto.'); return; }
      const res = await fetch(`/api/orders/${packResume.id}/extra`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: packResume.token, slot, generation }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { alert(data.message || 'Não consegui enviar agora. Tente novamente.'); return; }
      setPackStatuses(prev => prev.map((st, i) => (i === slot ? 'pending' : st)));
      setActivePackSlot(null);
      setOpenStyleId(null);
      setFaceSlots(prev => prev.map(s => ({ ...s, file: null, preview: null })));
      setOrderSlot(slot);
      setDevOrderState(null);
      setOrderPageOpen(true);
      fetchPack(packResume);
    } catch {
      alert('Erro de conexão. Tente novamente.');
    } finally {
      setExtraBusy(false);
    }
  };

  // Cliente digitou o WhatsApp errado: troca o número do pedido e (se já enviou) reenvia no novo
  const changeOrderPhone = async () => {
    const phone = orderPhoneInput.trim();
    if (phone.replace(/\D/g, '').length < 10) { setOrderPhoneMsg('Digite o número com DDD.'); return; }
    setOrderPhoneBusy(true);
    setOrderPhoneMsg('');
    try {
      if (orderHandle) {
        const res = await fetch(`/api/orders/${orderHandle.id}/phone`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: orderHandle.token, phone }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) { setOrderPhoneMsg(data.message || 'Não consegui trocar o número. Tente novamente.'); return; }
        setForm(f => ({ ...f, phone }));
        setOrderPhoneMsg(data.resent ? 'Pronto! Enviamos o retrato para o novo número. ✅' : 'Número atualizado! O retrato chega nele. ✅');
      } else {
        setForm(f => ({ ...f, phone }));
        await sendPortraitToPhone(phone);
        setOrderPhoneMsg('Enviamos para o novo número. ✅');
      }
      setShowOrderRetry(false);
    } catch {
      setOrderPhoneMsg('Erro de conexão. Tente novamente.');
    } finally {
      setOrderPhoneBusy(false);
    }
  };
  const [devOrderState, setDevOrderState] = useState<null | 'loading' | 'ready'>(null); // só para mexer no layout (localhost)
  const [packPortraitIds, setPackPortraitIds] = useState<(string | null)[]>([]);
  const [packWhatsappStatus, setPackWhatsappStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  // ── Funil: cada etapa é registrada uma vez por visita (ver /painel) ──
  useEffect(() => { track('visita'); }, []);
  useEffect(() => { if (openStyleId) track('estilo'); }, [openStyleId]);
  useEffect(() => {
    if (!openStyleId || !faceSlots.length) return;
    if (faceSlots.some(s => s.file)) track('foto');
    if (faceSlots.every(s => s.file)) track('fotos_ok');
  }, [faceSlots, openStyleId]);
  useEffect(() => { if (isGenerating && !isRealGeneration) track('criar'); }, [isGenerating, isRealGeneration]);
  useEffect(() => { if (previewReady) track('previa'); }, [previewReady]);
  useEffect(() => { if (showResultScreen) track('oferta'); }, [showResultScreen]);
  useEffect(() => { if (checkoutOpen && checkoutFormPage >= 2) track('dados'); }, [checkoutOpen, checkoutFormPage]);
  useEffect(() => { if (pixCopied) track('pix_copiado'); }, [pixCopied]);


  const openCheckout = (packId: PackId = 3) => {
    const pack = livePacks.find(p => p.id === packId)!;
    setSelectedPackId(packId);
    setCheckoutOpen(true);
    setCheckoutStep('form');
    track('checkout', { pack: packId });
    (window as any).fbq?.('track', 'InitiateCheckout', { value: pack.price, currency: 'BRL', content_name: pack.description });
    setPayMethod('PIX');
    setCheckoutError('');
    setPixData(null);
    setBoletoUrl('');
    setForm({ name: '', email: '', cpf: '', phone: '', cep: '', street: '', number: '', complement: '', neighborhood: '', city: '', state: '' });
    setCardForm({ holderName: '', number: '', expiryMonth: '', expiryYear: '', ccv: '' });
    setCheckoutFormPage(1);
    setPixCopied(false);
    setPixTimer(0);
    setWhatsappStatus('idle');
    setSuccessPhone('');
    setShowRetryPhone(false);
    autoSentRef.current = false;
  };

  // ── Envio de retrato via WhatsApp (base64 direto, sem depender do Supabase) ──
  const sendPortraitToPhone = async (phone: string) => {
    if (!generatedImage) return;
    setWhatsappStatus('sending');
    setCheckoutError('');
    try {
      const res = await fetch('/api/whatsapp/portrait', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, imageBase64: generatedImage, name: form.name }),
      });
      if (res.ok) {
        setWhatsappStatus('sent');
      } else {
        const data = await res.json().catch(() => ({}));
        setWhatsappStatus('error');
        setCheckoutError(data.message || 'Erro ao enviar.');
      }
    } catch {
      setWhatsappStatus('error');
      setCheckoutError('Erro de conexão. Tente novamente.');
    }
  };

  // Auto-send: dispara assim que o pagamento é aprovado (não depende mais do portraitId)
  useEffect(() => {
    if (checkoutStep !== 'success') return;
    if (!generatedImage || autoSentRef.current) return;
    const phone = form.phone.trim();
    if (!phone) return;
    autoSentRef.current = true;
    sendPortraitToPhone(phone);
  }, [checkoutStep, generatedImage]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveOrderToSheet = async (orderId?: number) => {
    if (!checkoutProduct) return;
    try {
      await fetch('/api/orders/sheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: form.name,
          cpf: form.cpf,
          telefone: form.phone,
          produto: checkoutProduct.description,
          cep: form.cep,
          rua: form.street,
          numero: form.number,
          complemento: form.complement,
          cidade: form.city,
          estado: form.state,
          orderId,
        }),
      });
    } catch { /* silently ignore */ }
  };

  // Registra retrato + contato no servidor para entrega via webhook (sem precisar do site aberto)
  const registerDelivery = async (orderId: number) => {
    if (!generatedImage || !orderId) return;
    try {
      await fetch(`/api/deliveries/${orderId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: generatedImage, phone: form.phone, name: form.name, isPhysical: false }),
      });
    } catch { /* silently ignore */ }
  };

  const handlePayment = async () => {
    if (!checkoutProduct) return;
    setCheckoutLoading(true);
    setCheckoutError('');
    (window as any).fbq?.('track', 'AddPaymentInfo', { value: checkoutProduct.amount, currency: 'BRL' });
    try {
      // O retrato ainda não existe (só é gerado depois de pagar): manda as fotos junto para o servidor gerar
      const generation = generatedImage ? undefined : await buildGenerationPayload();
      if (payMethod === 'PIX') {
        const res = await fetch('/api/payments/pix', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...form, amount: checkoutProduct.amount, description: checkoutProduct.description, generation, sid: visitId() }),
        });
        const data = await res.json();
        if (!res.ok) { setCheckoutError(data.message || 'Erro ao gerar Pix.'); return; }
        setPixData({ qrCode: data.qrCode, pixCopyPaste: data.pixCopyPaste });
        setPixOrderId(data.orderId || null);
        if (data.serverGeneration && data.orderToken && data.orderId) {
          setServerOrder({ id: data.orderId, token: data.orderToken });
          setPackResume({ id: data.orderId, token: data.orderToken, name: form.name });
          packImgRef.current = {}; setPackStatuses([]); setOrderSlot(null);
          setServerDelivered(false);
          autoSentRef.current = true; // o servidor envia no WhatsApp; o navegador não envia em dobro
        }
        // Registra para entrega via webhook (pessoa pode fechar o site e ainda receber)
        if (data.orderId) registerDelivery(data.orderId);
        // Salva na planilha AQUI (enquanto form ainda é current) — não no polling, que usa stale closure
        saveOrderToSheet(data.orderId || undefined);
        setPixTimer(30 * 60);
        const totalPix = selectedPack.credits;
        const remainingPix = totalPix - 1;
        if (remainingPix > 0 && !(data.serverGeneration && data.orderToken && data.orderId)) {
          setPackCredits(remainingPix); setPackTotal(totalPix);
          savePackCredits(remainingPix, totalPix, form.phone);
          setPackPortraits([generatedImage, ...Array(remainingPix).fill(null)]);
          setPackRegens(Array(totalPix).fill(0));
        }
        setCheckoutStep('pix');
      } else {
        const res = await fetch('/api/payments/card', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...form, amount: checkoutProduct.amount, description: checkoutProduct.description, card: cardForm, generation, sid: visitId() }),
        });
        const data = await res.json();
        if (!res.ok) { setCheckoutError(data.message || 'Cartão recusado. Verifique os dados.'); return; }
        const serverGen = !!(data.serverGeneration && data.orderToken && data.orderId);
        if (serverGen) {
          setPackResume({ id: data.orderId, token: data.orderToken, name: form.name });
          packImgRef.current = {}; setPackStatuses([]); setOrderSlot(null);
          setServerOrder({ id: data.orderId, token: data.orderToken });
          setServerDelivered(false);
          autoSentRef.current = true;
        }
        // Registra para entrega via webhook
        if (data.orderId) registerDelivery(data.orderId);
        // Salva o pedido (inclui endereço do quadro, se houver) antes de qualquer desvio de tela
        await saveOrderToSheet(data.orderId || undefined);
        (window as any).fbq?.('track', 'Purchase', { value: checkoutProduct.amount, currency: 'BRL' });
        const total = selectedPack.credits;
        const remaining = total - 1;
        if (remaining > 0 && !serverGen) {
          setPackCredits(remaining); setPackTotal(total);
          savePackCredits(remaining, total, form.phone);
          setPackPortraits([generatedImage, ...Array(remaining).fill(null)]);
          setPackRegens(Array(total).fill(0));
        }
        // Pagamento aprovado: vai para a página de pedido confirmado (o servidor gera e envia no WhatsApp)
        setCheckoutStep('success');
        setCheckoutOpen(false);
        setOrderPageOpen(true);
        if (!generatedImage && !serverGen) handleGenerate(); // plano B: gera pelo navegador
      }
    } catch {
      setCheckoutError('Erro de conexão. Tente novamente.');
    } finally {
      setCheckoutLoading(false);
    }
  };

  // Pedido atual = pacote digital escolhido na página final.
  // `description` vai para AppMax e planilha.
  const selectedPack = livePacks.find(p => p.id === selectedPackId) ?? livePacks[1];
  const checkoutProduct = checkoutOpen ? {
    description: TEST_PAYMENT_1_REAL ? `${selectedPack.description} [TESTE R$1]` : selectedPack.description,
    amount: TEST_PAYMENT_1_REAL ? 1 : selectedPack.price,
  } : null;
  const resultScreenOpen = !!(generatedImage || showResultScreen) && !isGenerating && activePackSlot === null;
  // Funil: a pessoa rolou a página de oferta até os pacotes
  useEffect(() => {
    if (!resultScreenOpen) return;
    let obs: IntersectionObserver | null = null;
    const t = setTimeout(() => {
      const el = document.getElementById('pacotes');
      if (!el) return;
      obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { track('pacotes'); obs?.disconnect(); } }, { threshold: 0.3 });
      obs.observe(el);
    }, 500);
    return () => { clearTimeout(t); obs?.disconnect(); };
  }, [resultScreenOpen]);
  useEffect(() => {
    const el = finalCtaRef.current;
    if (!resultScreenOpen || !el) { setShowStickyCta(false); return; }
    const observer = new IntersectionObserver(
      ([entry]) => setShowStickyCta(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [resultScreenOpen]);
  const createOrder = useCreateOrder();

  // Progresso + reviews da tela de carregamento — mesma lógica/tempo do RevivaFotos:
  // 4 etapas de 5s (20s no total), barra em saltos irregulares que nunca volta atrás,
  // review sincronizado com a etapa (não solta mais depois da última).
  useEffect(() => {
    // Não zera ao terminar: a tela de carregamento ainda está sumindo (fade) e a barra voltaria a 0 na frente da pessoa.
    if (!isGenerating) return;
    setGenProgress(0); setReviewIndex(0);
    const STAGE_MS = 5000;
    const TOTAL_MS = STAGE_MS * loadingPhrases.length; // 20s
    const start = performance.now();
    let cancelled = false;

    const tick = () => {
      if (cancelled) return;
      const elapsed = performance.now() - start;
      const linear = Math.min(100, (elapsed / TOTAL_MS) * 100);
      const jitter = linear + (Math.random() * 3 - 1);
      setGenProgress(prev => Math.max(prev, Math.min(100, Math.round(jitter))));
      setReviewIndex(Math.min(Math.floor(elapsed / STAGE_MS), LOADING_REVIEWS.length - 1));

      if (elapsed < TOTAL_MS) {
        setTimeout(tick, 250 + Math.random() * 300);
      } else if (!isRealGeneration) {
        setGenProgress(100);
      }
      // se for geração real e já passou do TOTAL_MS, fica travado perto do fim
      // até a resposta real chegar (handleGenerate encerra isGenerating sozinho)
    };
    tick();

    return () => { cancelled = true; };
  }, [isGenerating]);

  // Contador de urgência da página final — começa quando a página abre
  // (antes dependia de generatedImage, que no fluxo real só existe pós-pagamento, e ficava parado em 20:00)
  useEffect(() => {
    if (!resultScreenOpen) return;
    setTimeLeft(15 * 60);
    const timer = setInterval(() => setTimeLeft(t => Math.max(0, t - 1)), 1000);
    return () => clearInterval(timer);
  }, [resultScreenOpen]);


  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  useEffect(() => {
    if (checkoutStep !== 'pix' || pixTimer <= 0) return;
    const t = setInterval(() => setPixTimer(p => Math.max(0, p - 1)), 1000);
    return () => clearInterval(t);
  }, [checkoutStep, pixTimer]);

  // Polling de confirmação do Pix
  useEffect(() => {
    if (checkoutStep !== 'pix' || !pixOrderId) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/payments/status/${pixOrderId}`);
        const data = await res.json();
        if (data.paid) {
          clearInterval(interval);
          (window as any).fbq?.('track', 'Purchase', { value: checkoutProduct?.amount, currency: 'BRL' });
          setCheckoutStep('success');
          setCheckoutOpen(false);
          setOrderPageOpen(true);
          if (!generatedImage && !serverOrder) handleGenerate();
        }
      } catch { /* silently ignore */ }
    }, 4000);
    return () => clearInterval(interval);
  }, [checkoutStep, pixOrderId, serverOrder]);

  // Retrato gerado no servidor: depois de pago, mostra na tela assim que ficar pronto.
  // (O envio para o WhatsApp é feito pelo servidor, com ou sem a página aberta.)
  useEffect(() => {
    if (checkoutStep !== 'success' || !serverOrder || serverDelivered) return;
    let stopped = false;
    const check = async () => {
      try {
        const res = await fetch(`/api/orders/${serverOrder.id}/portrait?token=${encodeURIComponent(serverOrder.token)}`);
        if (!res.ok || stopped) return;
        const data = await res.json();
        if (data.status !== 'ready') return;
        setGeneratedImage(prev => prev || `data:${data.mimeType};base64,${data.imageBase64}`);
        if (data.delivered) { setWhatsappStatus('sent'); setServerDelivered(true); }
        else setWhatsappStatus('sending');
      } catch { /* tenta de novo no próximo ciclo */ }
    };
    check();
    const interval = setInterval(check, 4000);
    return () => { stopped = true; clearInterval(interval); };
  }, [checkoutStep, serverOrder, serverDelivered]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('retravium_pack');
      if (saved) {
        const { credits, total } = JSON.parse(saved);
        if (credits > 0) { setPackCredits(credits); setPackTotal(total); }
      }
    } catch {}
  }, []);


  const savePackCredits = (remaining: number, total: number, phone: string) => {
    if (remaining <= 0) { localStorage.removeItem('retravium_pack'); return; }
    localStorage.setItem('retravium_pack', JSON.stringify({ credits: remaining, total, phone }));
  };

  const handleNextPortrait = (slotIndex: number) => {
    setActivePackSlot(slotIndex);
    setGeneratedImage(null);
    // Mantém os slots do mesmo estilo mas limpa as fotos — upload aparece pronto
    setFaceSlots(prev => prev.map(s => ({ ...s, file: null, preview: null })));
    setIsGenerating(false);
    setCheckoutOpen(false);
    setPackScreenOpen(false);
    setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50);
  };

  const handleSaveToPackSlot = () => {
    if (activePackSlot === null || !generatedImage) return;
    const updated = [...packPortraits];
    updated[activePackSlot] = generatedImage;
    setPackPortraits(updated);
    const newCredits = packCredits - 1;
    setPackCredits(newCredits);
    savePackCredits(newCredits, packTotal, form.phone);
    setActivePackSlot(null);
    setGeneratedImage(null);
    setPackScreenOpen(true);
  };

  const openMold = openStyleId
    ? CATEGORIES.flatMap(c => c.molds.map(m => ({ ...m, categoryTitle: c.title, slots: ((m as any).roles ?? c.roles).length, roles: (m as any).roles ?? c.roles }))).find(m => m.id === openStyleId) || null
    : null;

  // Foto de exemplo do estilo (a mesma do topo do estilo, na cor escolhida) — usada borrada nas telas antes do pagamento
  const styleExampleImage: string | null = openMold ? (finish === 'color' ? ((openMold as any).colorImage || openMold.image) : openMold.image) : null;

  const handleOpenStyle = (moldId: string, category: typeof CATEGORIES[number]) => {
    const roles: string[] = (category.molds.find(m => m.id === moldId) as any)?.roles ?? category.roles;
    setFaceSlots(roles.map(role => ({ role, file: null, preview: null })));
    setOpenStyleId(moldId);
    const intimoIds = ['2p_2i','2p_3i','2p_4i','2p_5i','2p_6i','mae_2','mae_4'];
    setSelectedSubStyle(intimoIds.includes(moldId) ? 'intimo' : 'classico');
    setGeneratedImage(null);
    setIsGenerating(false);
    setPreviewReady(false);
    setShowResultScreen(false);
    setSingleRegenCount(0);
    const url = MOLD_URL_MAP[moldId];
    if (url) navigate(url);
  };

  const handleCloseModal = () => {
    faceSlots.forEach(s => { if (s.preview) URL.revokeObjectURL(s.preview); });
    setOpenStyleId(null);
    setFaceSlots([]);
    setGeneratedImage(null);
    setIsGenerating(false);
    setPreviewReady(false);
    setShowResultScreen(false);
    setSingleRegenCount(0);
    navigate('/');
  };

  const handleGoHome = () => {
    handleCloseModal();
    setGeneratedImage(null);
    setPackScreenOpen(false);
    setCheckoutOpen(false);
    setActivePackSlot(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Converte qualquer src (blob URL, data URI, caminho de asset) para base64
  const imageToBase64 = async (src: string): Promise<string> => {
    if (src.startsWith('data:')) return src;
    const res = await fetch(src);
    const blob = await res.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  // Comprime imagem para JPEG (max 1024px) via Canvas — resolve fotos grandes e HEIC do iPhone
  const compressImageForApi = (src: string, maxPx = 1024, quality = 0.88): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width  = Math.round(img.width  * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = src; // aceita blob URL, data URI ou caminho de asset
    });
  };

  // Salva retrato no servidor e retorna o ID (falha silenciosa)
  const savePortraitToServer = async (imageSrc: string): Promise<string | null> => {
    try {
      const imageBase64 = await imageToBase64(imageSrc);
      const res = await fetch('/api/portraits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64 }),
      });
      if (!res.ok) throw new Error('save failed');
      const data = await res.json();
      return data.id as string;
    } catch {
      return null; // falha silenciosa — botão WhatsApp simplesmente não aparece
    }
  };

  // Clique em "Criar Meu Retrato" — NÃO gera nada de verdade ainda.
  // Só dispara a tela de carregamento falsa (igual RevivaFotos). A geração
  // real (handleGenerate) só roda depois que o pagamento é confirmado.
  const handleGenerateClick = () => {
    if (packResume && activePackSlot !== null && activePackSlot >= 1) { submitExtraPortrait(activePackSlot); return; }
    if (!openStyleId || !hasAtLeastOnePhoto || isGenerating) return;
    // Pacote no modo antigo (já pago): gera de verdade, sem a tela de carregamento "de mentira"
    if (activePackSlot !== null) { handleGenerate(); return; }
    if (generatedImage && singleRegenCount >= 1) return;
    setPreviewReady(false);
    setIsGenerating(true);
  };

  // Quando a barra falsa completa (20s, igual RevivaFotos) e não é uma geração
  // real, encerra o "carregamento" e mostra a prévia borrada.
  useEffect(() => {
    if (isGenerating && !generatedImage && !isRealGeneration && genProgress >= 100) {
      const t = setTimeout(() => {
        setIsGenerating(false);
        setPreviewReady(true);
      }, 700);
      return () => clearTimeout(t);
    }
  }, [isGenerating, generatedImage, isRealGeneration, genProgress]);

  // Mapeamento de IDs de display → moldId real da API + subStyle
  const resolveMold = () => {
    const mapped = MOLD_API_MAP[openStyleId || ''];
    return {
      moldId: mapped ? mapped.moldId : (openStyleId as string),
      subStyle: mapped ? mapped.subStyle : selectedSubStyle,
      finishParam: finish === 'color' ? 'color' : 'pb',
    };
  };

  // Fotos + estilo enviados junto com o pagamento: o SERVIDOR gera o retrato e manda no WhatsApp,
  // mesmo que o cliente feche a página. Se algo falhar aqui, o fluxo antigo (gerar no navegador) segue valendo.
  const buildGenerationPayload = async () => {
    try {
      if (!openStyleId || !hasAtLeastOnePhoto) return undefined;
      const images = await Promise.all(faceSlots.filter(s => s.preview).map(s => compressImageForApi(s.preview!)));
      const { moldId, subStyle, finishParam } = resolveMold();
      return { moldId, subStyle, finish: finishParam, images };
    } catch {
      return undefined;
    }
  };

  const handleGenerate = async () => {
    if (!openStyleId || !hasAtLeastOnePhoto || isGenerating) return;
    // Bloqueia segunda tentativa pelo botão principal (limite de 1 retry)
    if (generatedImage && singleRegenCount >= 1) return;
    if (generatedImage) setSingleRegenCount(c => c + 1);
    const currentPackSlot = activePackSlot;
    setIsRealGeneration(true);
    setPreviewReady(false);
    setIsGenerating(true);
    setGeneratedImage(null);
    setPortraitId(null);
    (window as any).fbq?.('trackCustom', 'GeneratePortrait');
    setWhatsappStatus('idle');

    try {
      // Comprime as fotos antes de enviar (resolve fotos grandes e HEIC do iPhone)
      const images = await Promise.all(
        faceSlots.filter(s => s.preview).map(s => compressImageForApi(s.preview!))
      );

      const { moldId, subStyle, finishParam } = resolveMold();

      // Inicia o job (resposta imediata — sem risco de timeout do Railway)
      const startRes = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moldId, subStyle, finish: finishParam, images }),
        signal: AbortSignal.timeout(30_000),
      });
      if (!startRes.ok) {
        const errData = await startRes.json().catch(() => ({}));
        throw new Error(errData.message || `Erro ${startRes.status} ao iniciar geração.`);
      }
      const { jobId } = await startRes.json();

      // Polling: consulta o status a cada 2 segundos até concluir
      let data: any = null;
      for (let attempt = 0; attempt < 250; attempt++) {
        await new Promise(r => setTimeout(r, 2_000));
        const pollRes = await fetch(`/api/generate/status/${jobId}`, { signal: AbortSignal.timeout(10_000) });
        const pollData = await pollRes.json();
        if (pollData.status === 'done')  { data = pollData; break; }
        if (pollData.status === 'error') throw new Error(pollData.message || 'Erro ao gerar retrato.');
        // 'pending' → continua polling
      }
      if (!data) throw new Error('Tempo esgotado aguardando o retrato. Tente novamente.');

      const newImage = `data:${data.mimeType};base64,${data.imageBase64}`;
      setIsGenerating(false);

      // Salva no servidor em background para envio via WhatsApp
      savePortraitToServer(newImage).then(id => {
        if (currentPackSlot !== null) {
          if (id) setPackPortraitIds(prev => {
            const updated = [...prev];
            updated[currentPackSlot] = id;
            return updated;
          });
        } else {
          if (id) setPortraitId(id);
        }
      });

      if (currentPackSlot !== null) {
        setPackPortraits(prev => {
          const updated = [...prev];
          updated[currentPackSlot] = newImage;
          return updated;
        });
        setActivePackSlot(null);
        setPackScreenOpen(true);
      } else {
        setGeneratedImage(newImage);
      }
    } catch (err: any) {
      console.error('[Geração] Erro:', err.message);
      setIsGenerating(false);
      alert(`Erro ao gerar retrato: ${err.message || 'Tente novamente.'}`);
    } finally {
      setIsRealGeneration(false);
    }
  };

  // Várias fotos de uma vez: a 1ª vai para o espaço clicado e as outras para os próximos espaços vazios.
  // O que passar da quantidade de fotos do estilo é ignorado, com um aviso.
  const handleFaceUpload = (index: number, files: File[]) => {
    const total = faceSlots.length;
    const order = [index, ...Array.from({ length: total }, (_, i) => i).filter(i => i !== index)];
    const targets = order.filter(i => i === index || !faceSlots[i].preview);
    const used = files.slice(0, targets.length);
    const assign = new Map<number, File>();
    used.forEach((f, k) => assign.set(targets[k], f));
    setFaceSlots(prev => prev.map((s, i) => {
      const f = assign.get(i);
      return f ? { ...s, file: f, preview: URL.createObjectURL(f) } : s;
    }));
    if (files.length > used.length) {
      setUploadNote(`Esse estilo aceita ${total === 1 ? '1 foto' : `até ${total} fotos`}. Usamos ${used.length === 1 ? 'a primeira' : `as primeiras ${used.length}`}.`);
      setTimeout(() => setUploadNote(''), 5000);
    } else setUploadNote('');
  };

  const handleFaceRemove = (index: number) => {
    setFaceSlots(prev => prev.map((s, i) => {
      if (i === index) {
        if (s.preview) URL.revokeObjectURL(s.preview);
        return { ...s, file: null, preview: null };
      }
      return s;
    }));
  };

  useEffect(() => {
    if (openStyleId) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [openStyleId]);

  // Botão sticky "Adicionar foto" — aparece ao rolar além da primeira tela
  useEffect(() => {
    const el = overlayScrollRef.current;
    if (!el || !openStyleId) return;
    const onScroll = () => setShowStickyUpload(el.scrollTop > window.innerHeight * 0.6);
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [openStyleId]);

  // Frases sincronizadas com o progresso da geração
  const loadingPhrases = [
    { minProgress: 0,  text: 'Analisando as fotos enviadas...' },
    { minProgress: 25, text: 'Gerando seu retrato exclusivo...' },
    { minProgress: 50, text: 'Aplicando o estilo escolhido...' },
    { minProgress: 75, text: 'Finalizando sua obra de arte...' },
  ];
  const currentLoadingPhrase = [...loadingPhrases].reverse().find(p => genProgress >= p.minProgress)?.text
    ?? loadingPhrases[0].text;

  const hasAtLeastOnePhoto = faceSlots.some(s => s.file !== null);

  // Checkout helpers
  const checkoutPages: ('dados' | 'pagamento')[] = ['dados', 'pagamento'];
  const checkoutStepLabels = ['Identificação', 'Pagamento'];
  const checkoutTotalPages = checkoutPages.length;
  const currentCheckoutPage = checkoutPages[checkoutFormPage - 1] ?? 'dados';
  const checkoutIsLastPage = checkoutFormPage === checkoutTotalPages;

  const handleSubmit = () => {
    if (!openStyleId || !hasAtLeastOnePhoto) return;
    createOrder.mutate({
      style: `${openStyleId}_${selectedSubStyle}`,
      finish,
      photos: faceSlots.map(s => ({ role: s.role, filename: s.file?.name }))
    });
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const fadeUp = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      <header className="w-full py-3 md:py-6 px-5 md:px-12 flex items-center justify-between z-10 relative">
        <div className="flex items-center">
          <span className="font-serif text-2xl md:text-3xl italic cursor-pointer hover:opacity-70 transition-opacity" style={{ color: '#C9A96E', letterSpacing: '0.05em', fontWeight: 400 }} onClick={handleGoHome}>retravium</span>
        </div>
        <nav className="hidden md:flex gap-8 text-sm font-medium tracking-wide text-foreground/80">
          <a href="#como-funciona" data-testid="link-como-funciona" className="hover-elevate">Como Funciona</a>
          <a href="#galeria" data-testid="link-galeria" className="hover-elevate">Galeria</a>
          <a href="#contato" data-testid="link-contato" className="hover-elevate">Contato</a>
        </nav>
      </header>

      {/* ── Faixa do cupom (link do WhatsApp) ── */}
      {promo && COUPONS[promo] && (
        <div className="sticky top-0 z-40 w-full px-4 py-2.5 flex items-center justify-center gap-2 text-center" style={{ background: '#2d2620' }}>
          <span className="text-base">🎁</span>
          <span className="text-xs sm:text-sm text-white">
            Cupom <strong style={{ color: '#C9A96E' }}>{promo}</strong> ativo: <strong>{COUPONS[promo].label}</strong> no seu retrato — já aplicado no pagamento
          </span>
        </div>
      )}

      {/* ── Faixa persistente do pack ── */}
      {packTotal > 0 && !packScreenOpen && (
        <div className="sticky top-0 z-50 w-full px-4 py-3 flex items-center justify-between gap-4" style={{ background: '#C9A96E' }}>
          <div className="flex items-center gap-3">
            <div className="flex gap-1">
              {Array.from({ length: packTotal }).map((_, i) => (
                <div
                  key={i}
                  className="w-2.5 h-2.5 rounded-full border-2 border-white/60 transition-all"
                  style={{ background: packPortraits[i] ? 'white' : 'transparent' }}
                />
              ))}
            </div>
            <span className="text-white text-sm font-medium">
              {activePackSlot !== null
                ? <>Escolha o estilo do <strong>retrato {activePackSlot + 1}</strong></>
                : <><strong>{packPortraits.filter(Boolean).length} de {packTotal}</strong> retratos gerados</>}
            </span>
          </div>
          <button
            onClick={() => setPackScreenOpen(true)}
            className="flex-shrink-0 bg-white text-sm font-bold px-4 py-1.5 rounded-lg hover:opacity-90 transition-opacity"
            style={{ color: '#C9A96E' }}
          >
            Ver meu Pack →
          </button>
        </div>
      )}

      <main className="flex-1">
        <section className="pt-5 pb-8 md:pt-16 md:pb-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="inline-block mb-4 md:mb-6 px-4 py-1.5 rounded-full border border-accent/30 bg-accent/5 text-accent text-xs font-semibold tracking-widest uppercase"
          >
            Eternize Quem Você Ama
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="text-[2.15rem] sm:text-5xl md:text-7xl lg:text-8xl font-serif text-primary text-balance leading-tight max-w-5xl italic"
          >
            <span className="text-accent">Imortalize</span><br />sua Família em uma<br />Obra Atemporal.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mt-2 font-sans text-foreground/70 text-sm md:text-base font-light"
          >
            Retratos ultrarrealistas. Receba no WhatsApp instantaneamente.
          </motion.p>
        </section>

        <section id="como-funciona" className="py-12 bg-white border-y border-border/50">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: "-100px" }}
              className="space-y-24"
            >
              <motion.div variants={fadeUp} className="space-y-8">
                <div className="border-b border-border pb-4">
                  <h2 className="text-3xl font-serif italic text-primary">Escolha o Estilo</h2>
                  <p className="text-sm text-muted-foreground mt-2">Clique em um estilo para começar.</p>
                </div>

                <div className="space-y-10">
                  {/* Mais feitos: os estilos que mais saem (casal em 1º), de várias categorias */}
                  <CategorySection
                    key="mais-feitos"
                    category={MAIS_FEITOS as any}
                    onOpenStyle={(id) => {
                      const real = CATEGORIES.find(c => c.molds.some(m => m.id === id));
                      if (real) handleOpenStyle(id, real);
                    }}
                  />
                  {CATEGORIES.filter(c => !(c as any).hidden).map((category) => (
                    <CategorySection
                      key={category.title}
                      category={category}
                      onOpenStyle={handleOpenStyle}
                    />
                  ))}
                </div>
              </motion.div>

            </motion.div>
          </div>
        </section>

        <section id="galeria" className="py-20 bg-background">
          <div className="max-w-4xl mx-auto px-4 text-center flex flex-col items-center">
            <div className="flex gap-1 text-accent mb-6">
              {[1, 2, 3, 4, 5].map(i => (
                <Star key={i} className="w-6 h-6 fill-current" />
              ))}
            </div>
            <h3 className="text-2xl md:text-3xl font-serif text-primary mb-4" data-testid="text-social-proof">
              "Mais de 10.000 famílias confiam na retravium para eternizar seus momentos."
            </h3>
            <p className="text-muted-foreground font-sans tracking-wide uppercase text-xs font-semibold">
              Avaliação de 4.9/5 no Reclame Aqui
            </p>
          </div>
        </section>

        <section className="py-20 bg-white">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <h3 className="text-3xl font-serif italic text-primary text-center mb-12" data-testid="text-faq-title">
              Perguntas Frequentes
            </h3>
            <div className="divide-y divide-border/50">
              {FAQ.map((item, i) => (
                <div key={i} data-testid={`faq-item-${i}`}>
                  <button
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    data-testid={`button-faq-${i}`}
                    className="w-full flex items-center justify-between py-5 text-left hover-elevate active-elevate-2"
                  >
                    <span className="font-serif text-lg text-primary pr-4">{item.q}</span>
                    <ChevronDown
                      className={cn(
                        "w-5 h-5 text-muted-foreground flex-shrink-0 transition-transform duration-300",
                        openFaq === i && "rotate-180"
                      )}
                    />
                  </button>
                  <AnimatePresence>
                    {openFaq === i && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                        className="overflow-hidden"
                      >
                        <p className="pb-5 text-muted-foreground font-sans text-sm leading-relaxed" data-testid={`text-faq-answer-${i}`}>
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          </div>
        </section>

      </main>

      <footer id="contato" className="border-t border-border/50 py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center">
            <span className="font-serif text-2xl italic" style={{ color: '#C9A96E', letterSpacing: '0.05em', fontWeight: 400 }}>retravium</span>
          </div>
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} retravium. Todos os direitos reservados.
          </p>
          <a href="mailto:suporte@retravium.com" data-testid="link-support-email" className="text-sm text-muted-foreground hover-elevate">
            suporte@retravium.com
          </a>
        </div>
      </footer>

      <AnimatePresence>
        {openMold && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-50 overflow-y-auto"
            style={{ background: '#faf8f4' }}
            data-testid="modal-style-overlay"
            ref={overlayScrollRef}
          >
            {/* Botão fechar (fixo) */}
            <button
              onClick={handleCloseModal}
              data-testid="button-close-modal"
              className="fixed top-4 right-4 md:top-6 md:right-6 z-[60] transition-all"
              style={{ color: 'rgba(45,38,32,0.4)' }}
              aria-label="Fechar"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Botão sticky — voltar ao topo para adicionar foto */}
            <AnimatePresence>
              {showStickyUpload && (
                <motion.button
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 24 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  onClick={() => overlayScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="md:hidden fixed bottom-6 left-6 right-6 z-[60] flex items-center justify-center gap-2.5 py-3.5 rounded-xl text-white text-sm font-semibold tracking-widest uppercase"
                  style={{ background: '#C9A96E', boxShadow: '0 8px 28px rgba(201,169,110,0.4)' }}
                >
                  <Camera className="w-4 h-4" />
                  Adicionar Foto
                </motion.button>
              )}
            </AnimatePresence>

            {/* ── Split-screen (ocupa a tela inteira) ── */}
            <div className="relative h-[100dvh] md:flex md:flex-row md:h-screen">

              {/* ── IMAGEM: full-screen no mobile, coluna esquerda no desktop ── */}
              <div className="absolute inset-0 md:relative md:inset-auto md:flex-shrink-0 md:w-[58%] md:h-full overflow-hidden" style={{ background: '#111' }}>
                <AnimatePresence mode="crossfade">
                  <motion.img
                    key={finish}
                    src={finish === 'color' ? ((openMold as any).colorImage || openMold.image) : openMold.image}
                    alt={openMold.label}
                    className={cn(
                      "absolute inset-0 w-full h-full object-cover object-center",
                      openMold.id === '4p_2'
                        ? "scale-[1.25] -translate-y-[14%] md:scale-[1.18] md:translate-y-0"
                        : (openMold.id.startsWith('3p_') || openMold.id.startsWith('4p_'))
                          ? "scale-[1.25] -translate-y-[14%] md:scale-100 md:translate-y-0"
                          : ""
                    )}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5 }}
                  />
                </AnimatePresence>
                {/* Gradiente mobile: imagem → creme (de cima pra baixo) */}
                <div className="absolute inset-0 pointer-events-none md:hidden"
                  style={{ background: 'linear-gradient(to bottom, transparent 28%, rgba(250,248,244,0.45) 44%, rgba(250,248,244,0.90) 58%, #faf8f4 70%)' }} />
              </div>

              {/* ── CONTEÚDO: direto sobre a imagem no mobile, coluna direita no desktop ── */}
              <div
                className="absolute inset-0 flex flex-col justify-between pt-4 px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] overflow-y-auto md:relative md:inset-auto md:overflow-visible md:flex-1 md:flex md:flex-col md:justify-center md:items-center md:px-14 md:py-16 md:bg-[#faf8f4]"
                data-testid="modal-style-content"
              >
                {/* Toggle no topo — mobile only */}
                <div className="flex justify-center md:hidden">
                  <div className="flex p-0.5 rounded-full border border-[#efe8d8] bg-white/90 shadow-sm">
                    <button
                      onClick={() => setFinish('color')}
                      data-testid="button-finish-color-top"
                      className={cn("px-4 py-1.5 rounded-full text-[10px] font-serif uppercase tracking-[0.12em] transition-all duration-300", finish === 'color' ? "shadow text-white" : "bg-transparent text-foreground/50")}
                      style={finish === 'color' ? { background: '#C9A96E' } : {}}
                    >Colorido</button>
                    <button
                      onClick={() => setFinish('bw')}
                      data-testid="button-finish-bw-top"
                      className={cn("px-4 py-1.5 rounded-full text-[10px] font-serif uppercase tracking-[0.12em] transition-all duration-300", finish === 'bw' ? "shadow text-white" : "bg-transparent text-foreground/50")}
                      style={finish === 'bw' ? { background: '#C9A96E' } : {}}
                    >Preto e Branco</button>
                  </div>
                </div>

                {/* Conteúdo inferior — empurrado pro fundo */}
                <div className="flex flex-col md:contents">


                {/* Toggle P&B / Colorido — desktop only (mobile fica no topo) */}
                <div className="hidden md:flex p-0.5 rounded-full border border-[#efe8d8] bg-white shadow-sm self-center mb-4">
                  <button
                    onClick={() => setFinish('color')}
                    data-testid="button-finish-color"
                    className={cn("px-4 py-1.5 rounded-full text-[10px] font-serif uppercase tracking-[0.12em] transition-all duration-300", finish === 'color' ? "shadow text-white" : "bg-transparent text-foreground/50 hover:text-foreground/80")}
                    style={finish === 'color' ? { background: '#C9A96E' } : {}}
                  >Colorido</button>
                  <button
                    onClick={() => setFinish('bw')}
                    data-testid="button-finish-bw"
                    className={cn("px-4 py-1.5 rounded-full text-[10px] font-serif uppercase tracking-[0.12em] transition-all duration-300", finish === 'bw' ? "shadow text-white" : "bg-transparent text-foreground/50 hover:text-foreground/80")}
                    style={finish === 'bw' ? { background: '#C9A96E' } : {}}
                  >Preto e Branco</button>
                </div>

                {/* Headline */}
                <h1 className="font-serif text-2xl [@media(max-height:700px)]:text-xl md:text-4xl lg:text-5xl leading-tight mb-1 text-center" style={{ color: '#2d2620' }}>
                  Eternize <em style={{ color: '#C9A96E' }}>{(openMold as any).headlineLabel ?? openMold.label}</em><br />
                  em uma Obra Atemporal.
                </h1>
                <p className="text-xs mb-4 [@media(max-height:700px)]:mb-2 font-light text-center" style={{ color: 'rgba(45,38,32,0.5)' }}>
                  Retrato ultrarrealista · receba no WhatsApp na hora
                </p>

                {/* Upload / Loading inline */}
                {!isGenerating && (
                  <p className="text-sm [@media(max-height:700px)]:text-xs mb-3 [@media(max-height:700px)]:mb-2 font-medium tracking-wide text-center" style={{ color: 'rgba(45,38,32,0.5)' }}>
                    Envie uma foto do grupo ou separada de cada pessoa.
                  </p>
                )}

                <AnimatePresence mode="wait">
                  {isGenerating ? (
                    <motion.div
                      key="loading-card"
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      className="w-full mb-4 rounded-2xl flex flex-col items-center justify-center gap-4 py-9 px-6"
                      style={{ border: '1px dashed rgba(45,38,32,0.2)', background: 'rgba(45,38,32,0.025)', minHeight: '112px' }}
                    >
                      <AnimatePresence mode="wait">
                        <motion.p
                          key={currentLoadingPhrase}
                          initial={{ opacity: 0, y: 7 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -7 }}
                          transition={{ duration: 0.38, ease: 'easeInOut' }}
                          className="font-serif italic text-base"
                          style={{ color: 'rgba(45,38,32,0.65)' }}
                        >
                          {currentLoadingPhrase}
                        </motion.p>
                      </AnimatePresence>
                      <div className="w-full max-w-[220px]">
                        <div className="h-px rounded-full overflow-hidden mb-2" style={{ background: 'rgba(45,38,32,0.1)' }}>
                          <motion.div
                            className="h-full rounded-full"
                            style={{ background: 'linear-gradient(90deg, #C9A96E, #e8c98a)' }}
                            initial={{ width: '0%' }}
                            animate={{ width: `${genProgress}%` }}
                            transition={{ duration: 0.7, ease: 'easeOut' }}
                          />
                        </div>
                        <p className="text-center text-xs font-medium" style={{ color: '#C9A96E' }}>
                          {Math.round(genProgress)}%
                        </p>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="upload-slots"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="flex gap-2.5 mb-4 w-full md:w-auto md:self-center"
                    >
                      {faceSlots.map((slot, index) => (
                        <FaceUploadSlot
                          key={slot.role}
                          slot={slot}
                          onUpload={(files) => handleFaceUpload(index, files)}
                          onRemove={() => handleFaceRemove(index)}
                        />
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
                {uploadNote && <p className="text-xs text-center mb-3" style={{ color: '#8a6a2a' }}>{uploadNote}</p>}

                {/* Botão gerar */}
                <button
                  disabled={!hasAtLeastOnePhoto || isGenerating || (!!generatedImage && singleRegenCount >= 1)}
                  onClick={handleGenerateClick}
                  data-testid="button-submit-order"
                  className={cn(
                    "w-full max-w-sm mx-auto block py-3.5 [@media(max-height:700px)]:py-3 font-sans font-semibold tracking-widest uppercase text-sm rounded-xl text-white transition-all",
                    hasAtLeastOnePhoto && !isGenerating && !(generatedImage && singleRegenCount >= 1) ? "cursor-pointer hover:opacity-90" : "opacity-40 cursor-not-allowed"
                  )}
                  style={{ background: '#C9A96E' }}
                >
                  {isGenerating ? "Criando..." : (generatedImage && singleRegenCount >= 1) ? "Limite Atingido" : generatedImage ? "Criar Novamente" : "Criar Meu Retrato"}
                </button>

                {/* Prova social */}
                <div className="mt-4 [@media(max-height:700px)]:mt-2 flex items-center justify-center gap-2">
                  <div className="flex gap-0.5">{[1,2,3,4,5].map(s => <span key={s} style={{ color: '#C9A96E', fontSize: '12px' }}>★</span>)}</div>
                  <span className="text-[11px] font-light tracking-wide" style={{ color: 'rgba(45,38,32,0.4)' }}>Mais de 10.000 retratos gerados</span>
                </div>
                </div>{/* fim conteúdo inferior */}
              </div>
            </div>{/* fim split-screen */}

          </motion.div>
        )}
      </AnimatePresence>

      {/* ── TELA DE CARREGAMENTO — tela cheia, mesmo padrão do RevivaFotos ── */}
      <AnimatePresence>
        {isGenerating && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="fixed inset-0 z-[65] overflow-y-auto"
            style={{ background: '#faf8f4' }}
          >
            <div className="max-w-lg mx-auto px-6 py-16 text-center min-h-[100dvh] flex flex-col justify-center">
              {/* Depoimento — troca a cada 5s */}
              <div
                className="rounded-2xl bg-white p-5 flex gap-4 text-left items-stretch shadow-sm"
                style={{ border: '1px solid rgba(45,38,32,0.08)' }}
              >
                <div className="w-24 self-stretch rounded-xl shrink-0 overflow-hidden">
                  <img
                    src={LOADING_REVIEWS[reviewIndex].photo}
                    alt={LOADING_REVIEWS[reviewIndex].name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div key={reviewIndex} className="flex-1">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-base font-semibold" style={{ color: '#2d2620' }}>{LOADING_REVIEWS[reviewIndex].name}</p>
                      <p className="text-xs" style={{ color: 'rgba(45,38,32,0.45)' }}>{LOADING_REVIEWS[reviewIndex].location}</p>
                    </div>
                    <span className="flex gap-0.5 text-sm leading-none" style={{ color: '#C9A96E' }}>
                      {[0,1,2,3,4].map(i => <span key={i}>★</span>)}
                    </span>
                  </div>
                  <p className="mt-2 font-serif italic text-sm leading-relaxed" style={{ color: '#2d2620' }}>
                    {LOADING_REVIEWS[reviewIndex].text}
                  </p>
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'rgba(45,38,32,0.55)' }}>
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-sky-500 text-white text-[9px]">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                    Usuário verificado
                  </p>
                </div>
              </div>

              <h1 className="mt-14 font-serif text-2xl md:text-3xl" style={{ color: '#2d2620' }}>
                Estamos dando vida ao seu retrato...
              </h1>
              <p className="mt-3 text-sm" style={{ color: 'rgba(45,38,32,0.6)' }}>
                Leva só um instante. Relaxe e prepare-se para algo especial.
              </p>

              {/* Barra de progresso — reaproveita genProgress já calculado */}
              <div className="mt-5 h-2 rounded-full overflow-hidden" style={{ background: 'rgba(45,38,32,0.12)' }}>
                <motion.div
                  className="h-full"
                  style={{ background: '#C9A96E' }}
                  animate={{ width: `${genProgress}%` }}
                  transition={{ duration: 0.7, ease: 'easeOut' }}
                />
              </div>

              {/* Checklist — reaproveita loadingPhrases já existentes */}
              <ul className="mt-8 space-y-3 text-sm text-left self-center">
                {loadingPhrases.map((p, i) => {
                  const done = genProgress >= p.minProgress;
                  const active = !done && (i === 0 || genProgress >= loadingPhrases[i - 1].minProgress);
                  return (
                    <motion.li
                      key={p.text}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.15 * i, duration: 0.4 }}
                      className="flex items-center gap-3"
                    >
                      <span
                        className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors duration-300"
                        style={{ background: done ? '#C9A96E' : 'transparent', border: done ? 'none' : '1.5px solid rgba(45,38,32,0.18)' }}
                      >
                        {done ? (
                          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 15 }}>
                            <Check className="w-3 h-3 text-white" />
                          </motion.span>
                        ) : active ? (
                          <span className="w-2 h-2 rounded-full animate-ping" style={{ background: '#C9A96E' }} />
                        ) : null}
                      </span>
                      <motion.span
                        className={done ? 'font-medium' : ''}
                        style={{ color: done || active ? '#2d2620' : 'rgba(45,38,32,0.35)' }}
                        animate={active ? { opacity: [0.45, 1, 0.45] } : { opacity: 1 }}
                        transition={active ? { repeat: Infinity, duration: 1.6, ease: 'easeInOut' } : { duration: 0.3 }}
                      >
                        {p.text}
                      </motion.span>
                    </motion.li>
                  );
                })}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── TELA "FICOU PRONTO" — intermediária, igual ReadyStep do RevivaFotos ── */}
      <AnimatePresence>
        {previewReady && !generatedImage && !showResultScreen && !isGenerating && activePackSlot === null && (
          <motion.div
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="fixed inset-0 z-[62] overflow-y-auto"
            style={{ background: '#faf8f4' }}
          >
            <main className="max-w-lg mx-auto px-6 py-12 text-center min-h-[100dvh] flex flex-col justify-center">
              <h1 className="font-serif italic text-2xl md:text-3xl" style={{ color: '#2d2620' }}>
                ✓ Seu Retrato Está Pronto!
              </h1>
              <p className="mt-3 text-sm whitespace-nowrap" style={{ color: 'rgba(45,38,32,0.6)' }}>
                Um momento de amor, guardado para sempre.
              </p>

              <div className="mt-10 flex justify-center">
                <PortraitPlaceholder className="w-56 sm:w-72 shadow-xl" image={styleExampleImage} />
              </div>

              <button
                onClick={() => setShowResultScreen(true)}
                className="mt-10 w-full py-3.5 font-sans font-semibold tracking-widest uppercase text-sm rounded-xl text-white transition-all hover:opacity-90"
                style={{ background: '#C9A96E' }}
              >
                Ver Meu Retrato
              </button>
            </main>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── TELA DE RESULTADO ── */}
      <AnimatePresence>
        {(generatedImage || showResultScreen) && !isGenerating && activePackSlot === null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="fixed inset-0 z-[60] bg-white overflow-y-auto"
          >
            {/* Header — logo centralizado; oferta + timer na 2ª linha (estrutura do RevivaFotos).
                Com BLACK_FRIDAY ligado, o topo fica preto e dourado. */}
            {(() => {
              const pk = livePacks.find(p => p.id === selectedPackId) ?? livePacks[1];
              const pct = Math.round((1 - pk.price / pk.anchor) * 100);
              const urgent = timeLeft <= 5 * 60;
              const bf = BLACK_FRIDAY;
              const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0');
              const ss = String(timeLeft % 60).padStart(2, '0');
              return (
                <header className="relative border-b-2" style={{ borderColor: '#C9A96E', background: '#faf8f4' }}>
                  {/* Nesta página o topo é só a faixa da oferta (sem a linha do logo) */}
                  <button
                    onClick={() => { setGeneratedImage(null); handleCloseModal(); }}
                    className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-10 transition-opacity hover:opacity-70"
                    style={{ color: bf ? 'rgba(255,255,255,0.6)' : 'rgba(45,38,32,0.5)' }}
                    aria-label="Fechar"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  <div className="px-10 py-3" style={{ background: bf ? '#141414' : 'transparent' }}>
                  <button
                    type="button"
                    onClick={() => document.getElementById('pacotes')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                    className="mx-auto flex items-center justify-center gap-5 sm:gap-8"
                    aria-label="Ver pacotes com desconto"
                  >
                    <span className="text-center">
                      <span className="block text-[11px] sm:text-xs font-semibold uppercase tracking-[0.25em]" style={{ color: bf ? '#ffffff' : 'rgba(45,38,32,0.6)' }}>
                        {bf ? 'Black Friday' : 'Oferta especial'}
                      </span>
                      <span className="block font-serif text-2xl sm:text-3xl font-bold leading-tight" style={{ color: '#C9A96E' }}>
                        {pct}% OFF
                      </span>
                    </span>

                    <span className="w-px h-10 sm:h-12" style={{ background: bf ? 'rgba(255,255,255,0.18)' : 'rgba(45,38,32,0.15)' }} />

                    <span className="text-center">
                      {timeLeft > 0 ? (
                        <>
                          <span
                            className="block font-serif text-2xl sm:text-3xl font-bold leading-tight tabular-nums whitespace-nowrap"
                            style={{ color: urgent ? '#ff7b6e' : bf ? '#ffffff' : '#2d2620' }}
                          >
                            {mm} : {ss}
                          </span>
                          <span className="block text-[10px] sm:text-xs font-semibold uppercase tracking-[0.2em] mt-0.5" style={{ color: bf ? 'rgba(255,255,255,0.5)' : 'rgba(45,38,32,0.5)' }}>
                            Min · Seg
                          </span>
                        </>
                      ) : (
                        <span className="block text-sm sm:text-base font-semibold uppercase tracking-widest" style={{ color: '#ff7b6e' }}>
                          Últimas horas
                        </span>
                      )}
                    </span>
                  </button>
                  </div>
                </header>
              );
            })()}

            <div className="max-w-[1380px] mx-auto px-4 pt-10 pb-14">
              {/* Imagem com marca d'água (ou borrada, se ainda não foi paga) */}
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.25 }}
                className="relative mx-auto max-w-[220px] sm:max-w-[260px] mb-6"
              >
                <div
                  className="relative overflow-hidden rounded-2xl shadow-2xl shadow-primary/10 select-none"
                  onContextMenu={e => e.preventDefault()}
                >
                  {generatedImage ? (
                    <img
                      src={generatedImage}
                      alt="Retrato Gerado"
                      className="w-full block pointer-events-none"
                      draggable={false}
                      onContextMenu={e => e.preventDefault()}
                    />
                  ) : (
                    <PortraitPlaceholder label="" image={styleExampleImage} />
                  )}
                  {/* Marca d'água tiled — só na prévia real (pós-pagamento seria removida) */}
                  {generatedImage && <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
                    {[0,1,2,3,4,5,6].map(row => (
                      <div key={row} className="flex justify-around items-center" style={{ marginTop: row === 0 ? '6%' : 0, height: '14%' }}>
                        {[0,1,2,3].map(col => (
                          <span
                            key={col}
                            className="font-serif text-sm tracking-[0.25em] uppercase font-bold"
                            style={{
                              transform: 'rotate(-30deg)',
                              color: 'rgba(201,169,110,0.55)',
                              textShadow: '0 1px 3px rgba(0,0,0,0.3)',
                              display: 'block',
                            }}
                          >
                            retravium
                          </span>
                        ))}
                      </div>
                    ))}
                  </div>}
                  {/* Overlay semi-transparente extra para dificultar captura */}
                  <div className="absolute inset-0 pointer-events-none" style={{ background: 'rgba(201,169,110,0.04)' }} />
                </div>
                {/* Prova social discreta logo abaixo da imagem */}
                <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px]" style={{ color: 'rgba(45,38,32,0.55)' }}>
                  <span className="flex gap-px leading-none" style={{ color: '#C9A96E', fontSize: '11px' }}>
                    {[0, 1, 2, 3, 4].map(n => <span key={n}>★</span>)}
                  </span>
                  <span className="whitespace-nowrap">4,9 · mais de 10.000 famílias atendidas</span>
                </div>
              </motion.div>

              {/* Título — abaixo da foto, em dourado */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="text-center mb-10"
              >
                <h2 className="text-3xl md:text-5xl font-serif italic mb-3" style={{ color: '#C9A96E' }}>Sua Obra está Pronta!</h2>
                <p className="text-muted-foreground text-sm tracking-wide">
                  Um abraço, um olhar, uma história — agora eternizados para sempre.
                </p>
              </motion.div>

              {/* O que está incluído */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="max-w-md md:max-w-2xl mx-auto mb-8 text-center"
              >
                <h3 className="font-serif italic text-xl md:text-2xl mb-6" style={{ color: '#2d2620' }}>O que está incluído?</h3>
                <ul className="space-y-4 text-left">
                  {[
                    { title: 'Retrato em Alta Resolução', text: 'Sua imagem transformada em uma obra de arte atemporal, sem marca d\'água' },
                    { title: 'Compartilhe com Quem Você Ama', text: 'Baixe e compartilhe seu retrato em alta qualidade quando quiser' },
                    { title: 'Receba no WhatsApp', text: 'Seu retrato pronto chega direto no seu WhatsApp — é só baixar e compartilhar' },
                  ].map(item => (
                    <li key={item.title} className="flex gap-2.5">
                      <span className="font-bold" style={{ color: '#C9A96E' }}>✓</span>
                      <div>
                        <p className="text-sm font-semibold" style={{ color: '#2d2620' }}>{item.title}</p>
                        <p className="text-xs" style={{ color: 'rgba(45,38,32,0.55)' }}>{item.text}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </motion.div>

              {/* Compra — lista compacta de pacotes + botão único (pacote de 3 já marcado) */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 }}
                className="max-w-md md:max-w-2xl mx-auto"
              >
                {/* Lembrete da oferta — cupom estilo "ticket", mesma estrutura do RevivaFotos.
                    Com BLACK_FRIDAY ligado fica preto e dourado; desligado, volta ao bege da marca. */}
                {(() => {
                  const bf = BLACK_FRIDAY;
                  const urgent = timeLeft <= 5 * 60;
                  const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0');
                  const ss = String(timeLeft % 60).padStart(2, '0');
                  const c = bf
                    ? { bg: '#141414', title: '#ffffff', iconBg: '#C9A96E', iconInk: '#141414', line: 'rgba(201,169,110,0.45)', codeBg: '#262626', codeInk: '#e8d3a8', timerBg: '#C9A96E', timerInk: '#141414' }
                    : { bg: '#efe8d8', title: '#2d2620', iconBg: '#2d2620', iconInk: '#efe8d8', line: 'rgba(45,38,32,0.3)', codeBg: '#ffffff', codeInk: '#6b6b6b', timerBg: '#2d2620', timerInk: '#faf8f4' };
                  return (
                    <div className="relative mb-5 rounded-2xl px-5 pt-4 pb-4 text-left overflow-hidden" style={{ background: c.bg }}>
                      <p className="flex items-center gap-2.5 text-[15px] font-bold whitespace-nowrap" style={{ color: c.title }}>
                        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg" style={{ background: c.iconBg }}>
                          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" aria-hidden="true">
                            <path d="M4 9 V6.5 A1.5 1.5 0 0 1 5.5 5 H18.5 A1.5 1.5 0 0 1 20 6.5 V9 a2 2 0 0 0 0 6 v2.5 A1.5 1.5 0 0 1 18.5 19 H5.5 A1.5 1.5 0 0 1 4 17.5 V15 a2 2 0 0 0 0-6 Z" fill={c.iconInk} />
                            <path d="M9.2 14.8 L14.8 9.2" stroke={c.iconBg} strokeWidth="1.6" strokeLinecap="round" />
                            <circle cx="9.6" cy="9.8" r="1.1" fill={c.iconBg} />
                            <circle cx="14.4" cy="14.2" r="1.1" fill={c.iconBg} />
                          </svg>
                        </span>
                        {promo ? `Cupom ${COUPONS[promo].label} aplicado!` : bf ? 'Cupom Black Friday aplicado!' : 'Cupom de boas-vindas aplicado!'}
                      </p>

                      {/* Divisor com os recortes de ticket nas laterais */}
                      <div className="relative mt-3 mb-4">
                        <div className="border-t" style={{ borderColor: c.line }} />
                        <span className="absolute -left-[30px] top-1/2 -translate-y-1/2 h-5 w-5 rounded-full bg-white" />
                        <span className="absolute -right-[30px] top-1/2 -translate-y-1/2 h-5 w-5 rounded-full bg-white" />
                      </div>

                      {/* Código + timer em uma linha */}
                      <div className="flex items-stretch gap-3">
                        <div className="flex-1 min-w-0 flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-sm" style={{ background: c.codeBg, color: c.codeInk }}>
                          <span>✓</span>
                          <span className="truncate">{promo ? promo : bf ? 'BLACKFRIDAY' : 'BEMVINDO'}</span>
                        </div>
                        {timeLeft > 0 ? (
                          <div className="rounded-lg px-4 py-1.5 text-center min-w-[96px]" style={{ background: urgent ? '#b42318' : c.timerBg, color: urgent ? '#ffffff' : c.timerInk }}>
                            <p className="font-bold text-xl leading-none tabular-nums">{mm} : {ss}</p>
                            <p className="text-[8px] font-semibold uppercase tracking-wider mt-1">Minutos&nbsp;&nbsp;Segundos</p>
                          </div>
                        ) : (
                          <div className="flex items-center rounded-lg px-4 text-sm font-semibold" style={{ background: '#b42318', color: '#ffffff' }}>
                            Últimas horas
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                <div id="pacotes" className="space-y-3" role="radiogroup" aria-label="Escolha seu pacote">
                  {livePacks.map(pack => {
                    const active = selectedPackId === pack.id;
                    return (
                      <button
                        key={pack.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setSelectedPackId(pack.id)}
                        className="relative w-full flex items-center justify-between gap-3 rounded-2xl bg-white px-5 py-4 text-left transition-colors duration-200"
                        style={{ border: `2px solid ${active ? '#f87171' : 'rgba(45,38,32,0.1)'}` }}
                      >
                        {pack.badge && (
                          <span
                            className="absolute -top-3 right-4 text-[11px] font-bold uppercase px-3 py-0.5 rounded-full"
                            style={pack.id === 3 ? { background: '#C9A96E', color: '#2d2620' } : { background: '#f87171', color: '#ffffff' }}
                          >
                            {pack.badge}
                          </span>
                        )}
                        <span className="flex items-center gap-3 min-w-0">
                          <span
                            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 text-[10px] text-white"
                            style={active ? { borderColor: '#f87171', background: '#f87171' } : { borderColor: 'rgba(45,38,32,0.2)', background: '#ffffff' }}
                          >
                            {active && '✓'}
                          </span>
                          <span className="min-w-0">
                            <span className="block font-bold leading-tight" style={{ color: '#2d2620' }}>{pack.name}</span>
                            <span className="block text-[11px] mt-0.5" style={{ color: 'rgba(45,38,32,0.5)' }}>
                              {pack.credits} {pack.credits > 1 ? 'retratos' : 'retrato'} em alta qualidade
                            </span>
                          </span>
                        </span>
                        <span className="text-right shrink-0">
                          <span className="block text-[11px] line-through" style={{ color: 'rgba(45,38,32,0.4)' }}>R$ {pack.anchor}</span>
                          <span className="block text-lg font-bold leading-tight" style={{ color: '#2d2620' }}>R$ {pack.price}</span>
                          {pack.credits > 1 && (
                            <span className="block text-[11px]" style={{ color: 'rgba(45,38,32,0.5)' }}>{pack.perUnit}</span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  ref={finalCtaRef}
                  onClick={() => openCheckout(selectedPackId)}
                  className="w-full mt-5 py-4 rounded-xl font-sans font-bold text-sm uppercase tracking-widest text-white transition-opacity hover:opacity-90 shadow-md flex items-center justify-center gap-2"
                  style={{ background: '#C9A96E' }}
                >
                  <Lock className="w-4 h-4" />
                  Liberar meu retrato · R$ {livePacks.find(p => p.id === selectedPackId)?.price}
                </button>

                {/* Garantia + métodos de pagamento — mesmo bloco do RevivaFotos */}
                <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold" style={{ color: '#2d2620' }}>
                  <span className="text-green-600">✓</span>
                  Compra segura e 7 dias de garantia de reembolso
                </p>
                <div className="mt-4 flex justify-center items-center gap-2.5">
                  <span className="inline-flex items-center justify-center h-9 min-w-[52px] px-3 rounded-xl" style={{ background: '#EEEBE3' }}>
                    <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden="true">
                      <rect x="9" y="9" width="14" height="14" rx="3.5" transform="rotate(45 16 16)" fill="#32BCAD" />
                    </svg>
                    <span className="ml-1 text-sm font-bold" style={{ color: '#32BCAD' }}>Pix</span>
                  </span>
                  <img src={visaLogo} alt="Visa" className="h-9" />
                  <img src={mastercardLogo} alt="Mastercard" className="h-9" />
                </div>
                <div className="mb-14" />
              </motion.div>

              {/* Carrossel automático de exemplos — largura total */}
              <div className="mt-6 md:mt-10 -mx-4">
                <h2 className="font-serif text-2xl md:text-4xl text-center px-6 leading-snug" style={{ color: '#2d2620' }}>
                  Famílias que já eternizaram quem amam
                </h2>
                <p className="mt-3 text-center text-sm px-6" style={{ color: 'rgba(45,38,32,0.55)' }}>
                  Retratos criados pela retravium a partir de fotos simples do celular
                </p>
                <div className="mt-8 md:mt-10 overflow-hidden">
                  <div className="flex w-max gap-4 md:gap-6 animate-marquee">
                    {[0, 1].map(dup =>
                      FINAL_SHOWCASE.map((img, i) => (
                        <div
                          key={`${dup}-${i}`}
                          className="relative w-56 sm:w-72 lg:w-96 aspect-square rounded-2xl overflow-hidden shrink-0 shadow-lg"
                          style={{ background: '#efe8d8' }}
                          aria-hidden={dup === 1}
                        >
                          {img
                            ? <img src={img} alt="" className="w-full h-full object-cover" draggable={false} />
                            : <div className="w-full h-full flex items-center justify-center text-xs uppercase tracking-widest" style={{ color: 'rgba(45,38,32,0.35)' }}>Exemplo {i + 1}</div>}
                        </div>
                      )),
                    )}
                  </div>
                </div>
              </div>

              {/* Depoimentos */}
              <div className="mt-14 md:mt-24 mb-2 max-w-3xl mx-auto">
                <h2 className="font-serif text-2xl md:text-4xl text-center leading-snug" style={{ color: '#2d2620' }}>
                  O que nossos clientes dizem
                  <br className="hidden sm:block" /> sobre seus retratos
                </h2>
                <div className="mt-6 flex flex-col gap-4">
                  {FINAL_REVIEWS.map(r => (
                    <div key={r.name} className="rounded-2xl p-5 flex gap-4 text-left items-stretch" style={{ background: '#f3ede3' }}>
                      <div className="w-24 min-h-[96px] self-stretch rounded-xl shrink-0 overflow-hidden" style={{ background: '#e6dccb' }}>
                        {r.photo && <img src={r.photo} alt={r.name} className="w-full h-full object-cover object-top" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-base font-semibold" style={{ color: '#2d2620' }}>{r.name}</p>
                            <p className="text-xs" style={{ color: 'rgba(45,38,32,0.5)' }}>{r.city}</p>
                          </div>
                          <span className="flex gap-0.5 text-sm leading-none" style={{ color: '#C9A96E' }}>
                            {[0, 1, 2, 3, 4].map(n => <span key={n}>★</span>)}
                          </span>
                        </div>
                        <p className="mt-2 text-sm italic" style={{ color: '#2d2620' }}>{r.text}</p>
                        <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold" style={{ color: '#2d2620' }}>
                          <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-sky-500 text-white text-[9px]">✓</span>
                          Cliente verificado
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* ── Prova social ── */}
            <div className="py-12 px-6 text-center" style={{ background: '#f3ede3', borderTop: '1px solid rgba(45,38,32,0.08)' }}>
              <p className="font-serif italic text-2xl md:text-3xl mb-4" style={{ color: '#2d2620' }}>
                Escolhido por mais de 10.000 famílias
              </p>
              <div className="flex items-center justify-center gap-1.5">
                {[1,2,3,4,5].map(i => (
                  <Star key={i} className="w-5 h-5" style={{ fill: '#C9A96E', color: '#C9A96E' }} />
                ))}
                <span className="ml-3 text-sm font-medium" style={{ color: 'rgba(45,38,32,0.45)' }}>4.9 · Avaliações verificadas</span>
              </div>
            </div>

            {/* ── FOOTER ── */}
            <footer style={{ background: '#faf8f4', borderTop: '1px solid rgba(45,38,32,0.10)' }}>
              {/* Wordmark centrado */}
              <div className="text-center pt-12 pb-8">
                <span className="font-serif italic" style={{ color: '#C9A96E', fontSize: '2rem', letterSpacing: '0.06em', fontWeight: 400 }}>
                  retravium
                </span>
                <p className="text-[10px] tracking-[0.35em] uppercase mt-2 font-sans" style={{ color: 'rgba(45,38,32,0.35)' }}>
                  por amor ao detalhe
                </p>
              </div>
              {/* Info grid */}
              <div className="max-w-3xl mx-auto px-6 pb-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-left" style={{ borderTop: '1px solid rgba(45,38,32,0.08)' }}>
                <div className="pt-8">
                  <p className="text-[9px] tracking-[0.3em] uppercase font-sans mb-3" style={{ color: 'rgba(45,38,32,0.35)' }}>Suporte</p>
                  <a href="mailto:suporte@retravium.com" className="text-sm transition-colors duration-200 hover:opacity-60 block" style={{ color: '#2d2620' }}>
                    suporte@retravium.com
                  </a>
                  <a href="https://wa.me/5511949344864" target="_blank" rel="noopener noreferrer" className="text-sm transition-colors duration-200 hover:opacity-60 block mt-1.5" style={{ color: '#2d2620' }}>
                    WhatsApp (11) 94934‑4864
                  </a>
                </div>
                <div className="pt-8">
                  <p className="text-[9px] tracking-[0.3em] uppercase font-sans mb-3" style={{ color: 'rgba(45,38,32,0.35)' }}>Sobre</p>
                  <p className="text-sm font-light leading-relaxed" style={{ color: 'rgba(45,38,32,0.5)' }}>
                    Retratos artísticos únicos, entregues direto no seu WhatsApp. Feitos com cuidado para cada família.
                  </p>
                </div>
                <div className="pt-8">
                  <p className="text-[9px] tracking-[0.3em] uppercase font-sans mb-3" style={{ color: 'rgba(45,38,32,0.35)' }}>Legal</p>
                  <div className="space-y-2">
                    <p className="text-sm cursor-pointer hover:opacity-60 transition-opacity" style={{ color: 'rgba(45,38,32,0.55)' }}>Termos de Uso</p>
                    <p className="text-sm cursor-pointer hover:opacity-60 transition-opacity" style={{ color: 'rgba(45,38,32,0.55)' }}>Política de Privacidade</p>
                  </div>
                </div>
              </div>
              {/* Copyright */}
              <div className="py-5 px-6" style={{ borderTop: '1px solid rgba(45,38,32,0.08)' }}>
                <p className="text-[9px] tracking-[0.2em] uppercase text-center" style={{ color: 'rgba(45,38,32,0.3)' }}>
                  &copy; {new Date().getFullYear()} retravium · Todos os direitos reservados
                </p>
              </div>
            </footer>

          </motion.div>
        )}
      </AnimatePresence>


      {/* ── CTA FIXO DA PÁGINA FINAL ── */}
      {resultScreenOpen && showStickyCta && !checkoutOpen && (
        <div className="fixed bottom-4 left-0 right-0 z-[70] px-4">
          {timeLeft > 0 && (
            <p className="mx-auto mb-2 w-fit flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold shadow-sm"
               style={BLACK_FRIDAY
                 ? { background: '#141414', color: timeLeft <= 5 * 60 ? '#ff7b6e' : '#e8d3a8' }
                 : timeLeft <= 5 * 60 ? { background: '#fdecea', color: '#b42318' } : { background: '#fdf3e7', color: '#8a5a14' }}>
              <Clock className="w-3.5 h-3.5" />
              {BLACK_FRIDAY ? 'Black Friday termina em' : 'Desconto expira em'} <span className="tabular-nums font-bold">{formatTime(timeLeft)}</span>
            </p>
          )}
          <button
            onClick={() => openCheckout(selectedPackId)}
            className="mx-auto w-full max-w-md py-4 rounded-full font-sans font-bold text-sm uppercase tracking-widest text-white shadow-lg transition-opacity hover:opacity-90 flex items-center justify-center gap-2"
            style={{ background: '#C9A96E' }}
          >
            <Lock className="w-4 h-4" />
            Liberar meu retrato · R$ {livePacks.find(p => p.id === selectedPackId)?.price}
          </button>
        </div>
      )}

      {/* ── MODAL DE CHECKOUT ── */}
      <AnimatePresence>
        {checkoutOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center"
            style={{ background: 'rgba(0,0,0,0.55)' }}
            onClick={() => setCheckoutOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 60 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 60 }}
              transition={{ duration: 0.32, ease: 'easeOut' }}
              className="bg-white w-full sm:max-w-xl sm:rounded-2xl rounded-t-3xl shadow-2xl max-h-[95vh] flex flex-col overflow-hidden"
              onClick={e => e.stopPropagation()}
            >

              {/* ── TOP BAR ── */}
              <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-gray-100 flex-shrink-0">
                <div className="flex items-center gap-3">
                  {checkoutStep === 'form' && checkoutFormPage > 1 ? (
                    <button
                      onClick={() => {
                        setCheckoutFormPage(checkoutFormPage - 1);
                        setCheckoutError('');
                      }}
                      className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 transition-colors font-medium"
                    >
                      ← Voltar
                    </button>
                  ) : (
                    <>
                      <span className="font-serif text-xl italic" style={{ color: '#C9A96E' }}>retravium</span>
                      <div className="flex items-center gap-1.5 pl-3 border-l border-gray-100">
                        <img
                          src="https://www.google.com/s2/favicons?domain=appmax.com.br&sz=32"
                          alt=""
                          className="w-4 h-4 grayscale opacity-50"
                        />
                        <span className="text-xs font-medium text-gray-300 tracking-tight">AppMax</span>
                      </div>
                    </>
                  )}
                </div>
                <button onClick={() => setCheckoutOpen(false)} className="text-gray-400 hover:text-gray-700 transition-colors p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* ── STEPPER ── */}
              {checkoutStep === 'form' && (
                <div className="px-6 pt-5 pb-2 flex-shrink-0">
                  <div className="relative flex justify-between items-start">
                    {/* Linha base */}
                    <div className="absolute top-4 left-4 right-4 h-0.5 bg-gray-100 rounded-full" />
                    {/* Linha progresso */}
                    <div
                      className="absolute top-4 left-4 h-0.5 rounded-full transition-all duration-500"
                      style={{
                        background: '#C9A96E',
                        width: `calc(${(checkoutFormPage - 1) / (checkoutTotalPages - 1)} * (100% - 2rem))`,
                      }}
                    />
                    {checkoutStepLabels.map((label, i) => {
                      const stepNum = i + 1;
                      const isDone = checkoutFormPage > stepNum;
                      const isCurrent = checkoutFormPage === stepNum;
                      return (
                        <div key={label} className="flex flex-col items-center gap-2 relative z-10">
                          <div
                            className="w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold transition-all duration-300"
                            style={isDone || isCurrent
                              ? {
                                  background: '#C9A96E',
                                  color: 'white',
                                  boxShadow: isCurrent ? '0 0 0 4px rgba(201,169,110,0.2)' : 'none',
                                }
                              : { background: '#f3f4f6', color: '#9ca3af' }
                            }
                          >
                            {isDone ? '✓' : stepNum}
                          </div>
                          <span
                            className="text-[11px] sm:text-sm font-semibold text-center leading-tight"
                            style={{ color: isCurrent ? '#111827' : isDone ? '#C9A96E' : '#9ca3af' }}
                          >
                            {label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ── RESUMO DO PEDIDO ── */}
              {checkoutStep === 'form' && (
                <div className="mx-5 mt-3 mb-1 flex-shrink-0">
                  <div className="flex items-start gap-3 px-4 py-3 rounded-xl" style={{ background: '#faf8f4', border: '1px solid #efe8d8' }}>
                    <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5" style={{ background: 'rgba(201,169,110,0.15)' }}>
                      <Download className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: '#C9A96E' }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-gray-600 leading-relaxed">{checkoutProduct?.description}</p>
                      <p className="text-sm sm:text-lg font-bold text-gray-900 mt-1">
                        {promo && COUPONS[promo] && (
                          <span className="mr-2 text-xs sm:text-sm font-medium line-through text-gray-400">
                            R$ {PACKS.find(p => p.id === selectedPackId)?.price},00
                          </span>
                        )}
                        R$ {checkoutProduct?.amount},00
                      </p>
                      {promo && COUPONS[promo] && (
                        <p className="mt-1 inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold px-2 py-0.5 rounded-full" style={{ background: '#eef7f0', color: '#3a7d52' }}>
                          🎁 Cupom {promo} aplicado ({COUPONS[promo].label})
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ── CONTEÚDO SCROLLÁVEL ── */}
              <div className="flex-1 overflow-y-auto">
                <div className="px-5 py-5">

                  {/* ETAPA 1 — Identificação */}
                  {checkoutStep === 'form' && currentCheckoutPage === 'dados' && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-lg sm:text-2xl font-serif text-gray-900">Identifique-se</h2>
                        <p className="text-sm sm:text-base text-gray-400 mt-0.5">Seus dados para emissão do pedido</p>
                      </div>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-sm sm:text-base font-medium text-gray-700 mb-1.5">Nome completo</label>
                          <input
                            value={form.name}
                            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                            onFocus={e => { e.currentTarget.style.borderColor = '#C9A96E'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(201,169,110,0.12)'; }}
                            onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.boxShadow = 'none'; }}
                            className="w-full border border-gray-200 rounded-xl px-4 py-3.5 sm:py-4 text-base sm:text-lg outline-none transition-all"
                            placeholder="João Silva"
                          />
                        </div>
                        <div>
                          <label className="block text-sm sm:text-base font-medium text-gray-700 mb-1.5">CPF</label>
                          <input
                            value={form.cpf}
                            onChange={e => setForm(f => ({ ...f, cpf: e.target.value }))}
                            onFocus={e => { e.currentTarget.style.borderColor = '#C9A96E'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(201,169,110,0.12)'; }}
                            onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.boxShadow = 'none'; }}
                            className="w-full border border-gray-200 rounded-xl px-4 py-3.5 sm:py-4 text-base sm:text-lg outline-none transition-all"
                            placeholder="000.000.000-00"
                          />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-1.5">
                            <label className="block text-sm sm:text-base font-medium text-gray-700">WhatsApp</label>
                            <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: '#eef7f0', color: '#3a7d52' }}>📲 Você receberá o retrato aqui</span>
                          </div>
                          <input
                            value={form.phone}
                            onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                            onFocus={e => { e.currentTarget.style.borderColor = '#C9A96E'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(201,169,110,0.12)'; }}
                            onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.boxShadow = 'none'; }}
                            type="tel"
                            className="w-full border border-gray-200 rounded-xl px-4 py-3.5 sm:py-4 text-base sm:text-lg outline-none transition-all"
                            placeholder="(11) 99999-9999"
                          />
                        </div>
                      </div>

                    </div>
                  )}

                  {/* ETAPA 2 — Pagamento */}
                  {checkoutStep === 'form' && checkoutIsLastPage && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-lg sm:text-2xl font-serif text-gray-900">Pagamento</h2>
                        <p className="text-sm sm:text-base text-gray-400 mt-0.5">Escolha como prefere pagar</p>
                      </div>

                      {/* Tabs */}
                      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-gray-100">
                        {(['PIX', 'CREDIT_CARD'] as const).map(m => (
                          <button
                            key={m}
                            onClick={() => setPayMethod(m)}
                            className={cn(
                              'flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-semibold transition-all duration-200',
                              payMethod === m ? 'bg-white shadow-sm' : 'text-gray-500 hover:text-gray-700'
                            )}
                            style={payMethod === m ? { color: '#C9A96E' } : {}}
                          >
                            {m === 'PIX' ? <PixIcon className="w-4 h-4" /> : <span className="text-base">💳</span>}
                            {m === 'PIX' ? 'Pix' : 'Crédito'}
                          </button>
                        ))}
                      </div>

                      {/* PIX info */}
                      {payMethod === 'PIX' && (
                        <div className="rounded-xl p-4" style={{ background: '#faf8f4', border: '1px solid #efe8d8' }}>
                          <div className="flex items-start gap-3 mb-3">
                            <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(201,169,110,0.15)' }}>
                              <PixIcon className="w-5 h-5" />
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900 text-sm">Pix — Instantâneo</p>
                              <p className="text-xs text-gray-500 mt-0.5">QR Code gerado na próxima tela. Válido por 30 min.</p>
                            </div>
                          </div>
                          <div className="space-y-2">
                            {['Funciona em qualquer banco 24h/7', 'Aprovação em segundos', 'Sem taxas adicionais'].map((t, i) => (
                              <div key={i} className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: '#C9A96E' }}>
                                  <Check className="w-2.5 h-2.5 text-white" />
                                </div>
                                <span className="text-xs text-gray-600">{t}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Cartão */}
                      {payMethod === 'CREDIT_CARD' && (
                        <div className="space-y-3">
                          <div>
                            <label className="block text-sm sm:text-base font-medium text-gray-700 mb-1.5">Nome no cartão</label>
                            <input
                              value={cardForm.holderName}
                              onChange={e => setCardForm(f => ({ ...f, holderName: e.target.value }))}
                              onFocus={e => { e.currentTarget.style.borderColor = '#C9A96E'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(201,169,110,0.12)'; }}
                              onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.boxShadow = 'none'; }}
                              className="w-full border border-gray-200 rounded-xl px-4 py-3.5 sm:py-4 text-base sm:text-lg outline-none transition-all"
                              placeholder="JOAO SILVA"
                            />
                          </div>
                          <div>
                            <label className="block text-sm sm:text-base font-medium text-gray-700 mb-1.5">Número do cartão</label>
                            <input
                              value={cardForm.number}
                              onChange={e => setCardForm(f => ({ ...f, number: e.target.value }))}
                              onFocus={e => { e.currentTarget.style.borderColor = '#C9A96E'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(201,169,110,0.12)'; }}
                              onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.boxShadow = 'none'; }}
                              className="w-full border border-gray-200 rounded-xl px-4 py-3.5 sm:py-4 text-base sm:text-lg outline-none transition-all"
                              placeholder="0000 0000 0000 0000" maxLength={19}
                            />
                          </div>
                          <div className="grid grid-cols-3 gap-3">
                            <div>
                              <label className="block text-sm sm:text-base font-medium text-gray-700 mb-1.5">Mês</label>
                              <input
                                value={cardForm.expiryMonth}
                                onChange={e => setCardForm(f => ({ ...f, expiryMonth: e.target.value }))}
                                onFocus={e => { e.currentTarget.style.borderColor = '#C9A96E'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(201,169,110,0.12)'; }}
                                onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.boxShadow = 'none'; }}
                                className="w-full border border-gray-200 rounded-xl px-4 py-3.5 sm:py-4 text-base sm:text-lg outline-none transition-all"
                                placeholder="MM" maxLength={2}
                              />
                            </div>
                            <div>
                              <label className="block text-sm sm:text-base font-medium text-gray-700 mb-1.5">Ano</label>
                              <input
                                value={cardForm.expiryYear}
                                onChange={e => setCardForm(f => ({ ...f, expiryYear: e.target.value }))}
                                onFocus={e => { e.currentTarget.style.borderColor = '#C9A96E'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(201,169,110,0.12)'; }}
                                onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.boxShadow = 'none'; }}
                                className="w-full border border-gray-200 rounded-xl px-4 py-3.5 sm:py-4 text-base sm:text-lg outline-none transition-all"
                                placeholder="AAAA" maxLength={4}
                              />
                            </div>
                            <div>
                              <label className="block text-sm sm:text-base font-medium text-gray-700 mb-1.5">CVV</label>
                              <input
                                value={cardForm.ccv}
                                onChange={e => setCardForm(f => ({ ...f, ccv: e.target.value }))}
                                onFocus={e => { e.currentTarget.style.borderColor = '#C9A96E'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(201,169,110,0.12)'; }}
                                onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.boxShadow = 'none'; }}
                                className="w-full border border-gray-200 rounded-xl px-4 py-3.5 sm:py-4 text-base sm:text-lg outline-none transition-all"
                                placeholder="123" maxLength={4}
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-sm sm:text-base font-medium text-gray-700 mb-1.5">Telefone</label>
                            <input
                              value={form.phone}
                              onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                              onFocus={e => { e.currentTarget.style.borderColor = '#C9A96E'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(201,169,110,0.12)'; }}
                              onBlur={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.boxShadow = 'none'; }}
                              className="w-full border border-gray-200 rounded-xl px-4 py-3.5 sm:py-4 text-base sm:text-lg outline-none transition-all"
                              placeholder="(11) 99999-9999"
                            />
                          </div>
                        </div>
                      )}

                      {checkoutError && (
                        <div className="flex items-start gap-2 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
                          <span className="text-red-400 flex-shrink-0 text-sm">⚠️</span>
                          <p className="text-red-600 text-sm">{checkoutError}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ── TELA PIX ── */}
                  {checkoutStep === 'pix' && pixData && (
                    <div className="space-y-4">
                      <div
                        className="flex items-center justify-between rounded-xl px-4 py-3"
                        style={pixTimer > 300
                          ? { background: '#f0fdf4', border: '1px solid #bbf7d0' }
                          : { background: '#fef2f2', border: '1px solid #fecaca' }}
                      >
                        <span className={cn('text-sm font-semibold', pixTimer > 300 ? 'text-green-700' : 'text-red-600')}>⏱ Expira em</span>
                        <span className={cn('font-bold text-lg tabular-nums', pixTimer > 300 ? 'text-green-700' : 'text-red-600')}>{formatTime(pixTimer)}</span>
                      </div>
                      <div className="text-center">
                        <p className="font-serif text-lg text-gray-900">Escaneie o QR Code</p>
                        <p className="text-sm sm:text-base text-gray-400 mt-0.5">ou copie o código abaixo</p>
                      </div>
                      <div className="flex justify-center">
                        <div className="w-52 h-52 p-3 bg-white border border-gray-200 rounded-2xl shadow-sm">
                          {pixData.qrCode
                            ? <img src={`data:image/png;base64,${pixData.qrCode}`} alt="QR Code Pix" className="w-full h-full object-contain" />
                            : <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">QR Code indisponível</div>
                          }
                        </div>
                      </div>
                      <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                        <p className="text-xs font-mono text-gray-500 break-all leading-relaxed line-clamp-3">{pixData.pixCopyPaste}</p>
                      </div>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(pixData.pixCopyPaste || '');
                          setPixCopied(true);
                          setTimeout(() => setPixCopied(false), 3000);
                        }}
                        className="w-full py-4 rounded-2xl font-bold text-base text-white transition-all duration-300 shadow-md"
                        style={{ background: pixCopied ? '#22c55e' : '#C9A96E' }}
                      >
                        {pixCopied ? '✅ Copiado!' : '📋 Copiar código Pix'}
                      </button>
                      <div className="rounded-xl p-4 space-y-2.5" style={{ background: '#faf8f4', border: '1px solid #efe8d8' }}>
                        <p className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: '#C9A96E' }}>Como pagar</p>
                        {['Abra o app do seu banco', 'Vá em Pix → Pagar com código', 'Cole o código e confirme'].map((step, i) => (
                          <div key={i} className="flex items-center gap-3">
                            <div className="w-5 h-5 rounded-full text-white text-xs font-bold flex items-center justify-center flex-shrink-0" style={{ background: '#C9A96E' }}>{i + 1}</div>
                            <p className="text-sm text-gray-700">{step}</p>
                          </div>
                        ))}
                      </div>
                      <button onClick={() => setCheckoutStep('form')} className="w-full text-center text-sm text-gray-400 hover:text-gray-600 transition-colors py-1">
                        ← Voltar
                      </button>
                    </div>
                  )}

                  {/* ── SUCESSO ── */}
                  {checkoutStep === 'success' && (
                    <div className="flex flex-col items-center gap-5 py-8 text-center">
                      <div>
                        <p className="font-serif text-2xl mb-2" style={{ color: '#2d2620' }}>Pagamento Aprovado! 🎉</p>
                        <p className="text-sm leading-relaxed" style={{ color: '#7a6a5a' }}>
                          {serverOrder && !generatedImage
                            ? 'Estamos liberando o seu retrato. Ele chega no seu WhatsApp em instantes — você já pode fechar esta página, a entrega é automática.'
                            : packCredits > 0
                              ? `Seu 1º retrato está pronto. Você ainda tem ${packCredits} retrato${packCredits > 1 ? 's' : ''} no seu pack!`
                              : 'Seu retrato está pronto! Estamos enviando para seu WhatsApp.'}
                        </p>
                      </div>

                      {generatedImage ? (
                        <motion.div
                          initial={{ scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 200, damping: 18 }}
                          className="relative w-full rounded-2xl overflow-hidden shadow-xl"
                        >
                          <img src={generatedImage} alt="Seu retrato" className="w-full h-full object-cover" />
                          <div className="absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center shadow-md" style={{ background: '#C9A96E' }}>
                            <Check className="w-4 h-4 text-white" />
                          </div>
                        </motion.div>
                      ) : (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                          className="w-20 h-20 rounded-full flex items-center justify-center"
                          style={{ background: '#fdf6ec' }}
                        >
                          <Check className="w-10 h-10" style={{ color: '#C9A96E' }} />
                        </motion.div>
                      )}

                      {serverOrder && !generatedImage && (
                        <p className="text-xs animate-pulse" style={{ color: '#8a6a2a' }}>⏳ Liberando seu retrato…</p>
                      )}

                      {generatedImage && (
                        <a
                          href={generatedImage}
                          download="retrato-retravium.jpg"
                          className="w-full py-4 rounded-2xl font-bold text-base text-white shadow-lg flex items-center justify-center gap-2"
                          style={{ background: '#C9A96E' }}
                        >
                          <Download className="w-5 h-5" />
                          Baixar Retrato
                        </a>
                      )}

                      {/* ── WhatsApp: auto-envio + fallback (digital e físico) ── */}
                      {generatedImage && (
                        <div className="w-full space-y-2 text-center">
                          {whatsappStatus === 'sending' && (
                            <div className="w-full py-3 rounded-2xl text-sm flex items-center justify-center gap-2" style={{ background: '#fdf6ec', color: '#8a6a2a' }}>
                              ⏳ Enviando para seu WhatsApp…
                            </div>
                          )}

                          {whatsappStatus === 'sent' && (
                            <>
                              <div className="w-full py-3 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2" style={{ background: '#fdf6ec', color: '#8a6a2a' }}>
                                ✅ Retrato enviado para seu WhatsApp!
                              </div>
                              {!showRetryPhone ? (
                                <button
                                  onClick={() => setShowRetryPhone(true)}
                                  className="text-xs underline"
                                  style={{ color: '#aaa' }}
                                >
                                  Não recebeu a foto? Clique aqui
                                </button>
                              ) : (
                                <div className="space-y-2 text-left">
                                  <p className="text-xs font-medium" style={{ color: '#7a6a5a' }}>Digite seu WhatsApp para reenviar:</p>
                                  <input
                                    type="tel"
                                    placeholder="(11) 99999-9999"
                                    autoFocus
                                    className="w-full border rounded-xl px-4 py-3 text-base outline-none"
                                    style={{ borderColor: '#e8d5b0' }}
                                    value={successPhone}
                                    onChange={e => setSuccessPhone(e.target.value)}
                                  />
                                  <button
                                    onClick={() => {
                                      const phone = successPhone.trim();
                                      if (!phone) return;
                                      setShowRetryPhone(false);
                                      sendPortraitToPhone(phone);
                                    }}
                                    className="w-full py-3 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-2"
                                    style={{ background: '#25D366' }}
                                  >
                                    📲 Enviar para este número
                                  </button>
                                </div>
                              )}
                            </>
                          )}

                          {(whatsappStatus === 'idle' || whatsappStatus === 'error') && (
                            <div className="space-y-2 text-left">
                              {whatsappStatus === 'error' && (
                                <p className="text-xs text-red-500">{checkoutError || 'Erro ao enviar automaticamente.'}</p>
                              )}
                              <p className="text-xs font-medium" style={{ color: '#7a6a5a' }}>
                                {whatsappStatus === 'error' ? 'Informe seu WhatsApp para enviar:' : 'WhatsApp para receber o retrato:'}
                              </p>
                              <input
                                type="tel"
                                placeholder="(11) 99999-9999"
                                className="w-full border rounded-xl px-4 py-3 text-base outline-none"
                                style={{ borderColor: '#e8d5b0' }}
                                value={successPhone || form.phone}
                                onChange={e => setSuccessPhone(e.target.value)}
                              />
                              <button
                                onClick={() => {
                                  const phone = (successPhone || form.phone).trim();
                                  if (!phone) return;
                                  autoSentRef.current = true;
                                  sendPortraitToPhone(phone);
                                }}
                                className="w-full py-3 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-2"
                                style={{ background: '#25D366' }}
                              >
                                📲 Enviar para o WhatsApp
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {packCredits > 0 && (
                        <button
                          onClick={handleNextPortrait}
                          className="w-full py-4 rounded-2xl font-bold text-base text-white shadow-lg"
                          style={{ background: '#C9A96E' }}
                        >
                          Gerar Próximo Retrato ({packCredits} restante{packCredits > 1 ? 's' : ''}) →
                        </button>
                      )}
                      <button
                        onClick={() => setCheckoutOpen(false)}
                        className="w-full py-3 rounded-2xl font-bold text-sm text-gray-500 border border-gray-200"
                      >
                        Fechar
                      </button>
                    </div>
                  )}

                </div>
              </div>

              {/* ── FOOTER FIXO — CTA ── */}
              {checkoutStep === 'form' && (
                <div className="flex-shrink-0 px-5 pt-3 pb-6 border-t border-gray-100 space-y-3 bg-white">
                  <button
                    onClick={() => {
                      if (currentCheckoutPage === 'dados') {
                        if (!form.name.trim()) { setCheckoutError('Informe seu nome completo.'); return; }
                        const cpfDigits = form.cpf.replace(/\D/g, '');
                        if (cpfDigits.length !== 11) { setCheckoutError('CPF inválido — deve ter 11 dígitos.'); return; }
                        const phoneDigits = form.phone.replace(/\D/g, '');
                        if (phoneDigits.length < 10 || phoneDigits.length > 11) { setCheckoutError('WhatsApp inválido — informe DDD + número (ex: 11 99999-9999).'); return; }
                        setCheckoutError('');
                      }
                      if (!checkoutIsLastPage) {
                        setCheckoutError('');
                        setCheckoutFormPage(checkoutFormPage + 1);
                      } else {
                        handlePayment();
                      }
                    }}
                    disabled={checkoutLoading}
                    className="w-full py-4 sm:py-5 rounded-2xl font-bold text-base sm:text-lg text-white transition-all duration-200 disabled:opacity-60 shadow-md"
                    style={{ background: checkoutLoading ? '#d4b483' : '#C9A96E' }}
                  >
                    {checkoutLoading
                      ? '⏳ Processando...'
                      : !checkoutIsLastPage
                        ? 'Continuar →'
                        : payMethod === 'PIX'
                          ? <span className="inline-flex items-center gap-2"><PixIcon className="w-4 h-4" color="#ffffff" />Gerar QR Code Pix</span>
                          : `💳 Pagar R$ ${checkoutProduct?.amount},00`
                    }
                  </button>
                  <div className="flex items-center justify-center gap-4 text-gray-400">
                    <div className="flex items-center gap-1">
                      <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      <span className="text-xs sm:text-sm">SSL Seguro</span>
                    </div>
                    <div className="w-px h-3 bg-gray-200" />
                    <div className="flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      <span className="text-xs sm:text-sm">Antifraude</span>
                    </div>
                    <div className="w-px h-3 bg-gray-200" />
                    <div className="flex items-center gap-1">
                      <CheckCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      <span className="text-xs sm:text-sm">100% Seguro</span>
                    </div>
                  </div>
                </div>
              )}

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="py-12 px-6 border-t border-white/5 flex flex-col items-center">
        <div className="text-white/20 font-serif text-2xl mb-8 text-center">Retratos de Família</div>
        <div className="flex flex-wrap justify-center gap-8 mb-8">
          <a href="#" className="text-white/40 hover:text-white transition-colors text-sm uppercase tracking-widest">Instagram</a>
          <a href="#" className="text-white/40 hover:text-white transition-colors text-sm uppercase tracking-widest">WhatsApp</a>
          <a href="/lumina_export.zip" download className="text-white hover:text-white transition-colors text-sm uppercase tracking-widest underline font-bold">Download do Projeto</a>
        </div>
        <div className="text-white/10 text-[10px] uppercase tracking-[0.2em] text-center">© 2026 Retratos de Família. Todos os direitos reservados.</div>
      </footer>

      {/* ── TELA DO PACK ── */}
      <AnimatePresence>
        {packScreenOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[70] bg-[#faf8f4] overflow-y-auto"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-[#efe8d8] bg-[#faf8f4]/90 backdrop-blur-md">
              <span className="font-serif text-3xl italic cursor-pointer hover:opacity-70 transition-opacity" style={{ color: '#C9A96E', fontWeight: 400 }} onClick={handleGoHome}>retravium</span>
              <div className="text-sm font-medium text-foreground/50">
                {packPortraits.filter(Boolean).length} de {packTotal} retratos concluídos
              </div>
            </div>

            <div className="max-w-4xl mx-auto px-6 py-10">
              {/* Título */}
              <div className="text-center mb-10">
                <h2 className="font-serif text-4xl text-gray-900 mb-2">Seu Pack de {packTotal} Retratos</h2>
                <p className="text-foreground/50 text-base">Gere cada retrato no seu ritmo — seus créditos ficam salvos aqui.</p>
              </div>

              {/* Barra de progresso */}
              <div className="flex items-center gap-3 mb-10">
                <div className="flex-1 h-2 rounded-full bg-[#efe8d8] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ background: '#C9A96E', width: `${(packPortraits.filter(Boolean).length / packTotal) * 100}%` }}
                  />
                </div>
                <span className="text-sm font-bold text-[#C9A96E] whitespace-nowrap">
                  {packPortraits.filter(Boolean).length}/{packTotal}
                </span>
              </div>

              {/* Grid de slots */}
              <div className={`grid gap-6 ${packTotal === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3'}`}>
                {packPortraits.map((portrait, i) => (
                  <div key={i} className="flex flex-col gap-3">
                    <div
                      className="relative aspect-[3/4] rounded-2xl overflow-hidden border-2"
                      style={{ borderColor: portrait ? '#C9A96E' : '#efe8d8', background: portrait ? 'transparent' : '#f5f0e8' }}
                    >
                      {portrait ? (
                        <img src={portrait} alt={`Retrato ${i + 1}`} className="w-full h-full object-cover" />
                      ) : (packResume && packStatuses[i] && packStatuses[i] !== 'empty') ? (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-3" style={{ background: '#efe7d8' }}>
                          <div className="w-9 h-9 rounded-full border-4 border-t-transparent animate-spin" style={{ borderColor: '#C9A96E', borderTopColor: 'transparent' }} />
                          <p className="text-xs font-semibold" style={{ color: '#6b5530' }}>Criando o retrato {i + 1}…</p>
                        </div>
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-foreground/30">
                          <div className="w-12 h-12 rounded-full border-2 border-dashed border-foreground/20 flex items-center justify-center">
                            <span className="text-xl font-serif text-foreground/25">{i + 1}</span>
                          </div>
                          <p className="text-xs font-medium">Retrato {i + 1}</p>
                        </div>
                      )}
                      {portrait && (
                        <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#C9A96E] flex items-center justify-center shadow">
                          <Check className="w-3.5 h-3.5 text-white" />
                        </div>
                      )}
                    </div>
                    {portrait ? (
                      <div className="flex flex-col gap-2">
                        <a
                          href={portrait}
                          download={`retrato-retravium-${i + 1}.jpg`}
                          className="w-full py-2.5 rounded-xl text-sm font-bold text-center border-2 border-[#C9A96E] text-[#C9A96E] hover:bg-[#C9A96E] hover:text-white transition-all flex items-center justify-center gap-2"
                        >
                          <Download className="w-4 h-4" />
                          Baixar
                        </a>
                        {!packResume && (packRegens[i] ?? 0) < 1 && (
                          <button
                            onClick={() => {
                              setPackRegens(prev => { const r = [...prev]; r[i] = (r[i] ?? 0) + 1; return r; });
                              handleNextPortrait(i);
                            }}
                            className="w-full py-2 rounded-xl text-xs font-semibold text-foreground/45 border border-foreground/15 hover:border-foreground/30 hover:text-foreground/60 transition-all"
                          >
                            Gerar novamente
                          </button>
                        )}
                      </div>
                    ) : (packResume && packStatuses[i] && packStatuses[i] !== 'empty') ? (
                      <p className="text-xs text-center font-medium" style={{ color: '#8a6a2a' }}>📲 Chega no seu WhatsApp quando ficar pronto</p>
                    ) : (
                      <button
                        onClick={() => handleNextPortrait(i)}
                        className="w-full py-2.5 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90"
                        style={{ background: '#C9A96E' }}
                      >
                        Gerar retrato {i + 1} →
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {packResume && (
                <div className="mt-10 p-5 rounded-2xl text-center text-sm" style={{ background: '#fdf6ec', border: '1px solid #e8d5b0', color: '#6b5530' }}>
                  📲 Cada retrato chega no seu WhatsApp assim que fica pronto — não precisa esperar aqui.
                </div>
              )}
              {/* Botão WhatsApp — sempre visível, bloqueado até completar */}
              {!packResume && <div className="mt-10 p-6 rounded-2xl border-2 space-y-4" style={{ borderColor: packPortraits.every(Boolean) ? '#C9A96E' : '#e5e7eb', background: 'white' }}>
                {packPortraits.every(Boolean)
                  ? <p className="font-serif text-xl text-gray-900 text-center">🎉 Pack completo! Receba tudo no WhatsApp.</p>
                  : <p className="text-sm text-gray-400 text-center">Gere todos os retratos para receber no WhatsApp<br/>({packPortraits.filter(Boolean).length}/{packTotal} prontos)</p>
                }

                {/* Campo de WhatsApp se não tiver número */}
                {!form.phone.trim() && packWhatsappStatus !== 'sent' && packPortraits.every(Boolean) && (
                  <input
                    type="tel"
                    placeholder="(11) 99999-9999"
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-base outline-none"
                    value={successPhone}
                    onChange={e => setSuccessPhone(e.target.value)}
                  />
                )}

                {packWhatsappStatus === 'sent' ? (
                  <div className="w-full py-4 rounded-2xl font-bold text-base flex items-center justify-center gap-2 text-green-700" style={{ background: '#dcfce7' }}>
                    ✅ Todos os retratos enviados no WhatsApp!
                  </div>
                ) : (
                  <button
                    disabled={!packPortraits.every(Boolean) || packWhatsappStatus === 'sending'}
                    onClick={async () => {
                      const phoneToSend = form.phone.trim() || successPhone.trim();
                      if (!phoneToSend) { alert('Informe seu WhatsApp.'); return; }
                      setPackWhatsappStatus('sending');
                      const ids = packPortraitIds.filter(Boolean) as string[];
                      let allOk = true;
                      for (let i = 0; i < ids.length; i++) {
                        try {
                          const res = await fetch(`/api/portraits/${ids[i]}/send`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            // Só a primeira foto leva o texto, as demais vão sem legenda
                            body: JSON.stringify({ phone: phoneToSend, name: i === 0 ? form.name : '', caption: i === 0 }),
                          });
                          if (!res.ok) allOk = false;
                        } catch { allOk = false; }
                      }
                      setPackWhatsappStatus(allOk ? 'sent' : 'error');
                    }}
                    className="w-full py-4 rounded-2xl font-bold text-base text-white shadow-lg flex items-center justify-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{ background: '#25D366' }}
                  >
                    {packWhatsappStatus === 'sending'
                      ? '⏳ Enviando retratos...'
                      : packWhatsappStatus === 'error'
                        ? '📲 Tentar novamente'
                        : `📲 Receber todos no WhatsApp (${packPortraits.filter(Boolean).length}/${packTotal})`}
                  </button>
                )}
              </div>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {packResumeError && !packResume && (
        <div className="fixed top-0 left-0 right-0 z-[80] px-4 py-2.5 text-center text-sm font-semibold text-white" style={{ background: '#b91c1c' }}>{packResumeError}</div>
      )}

      {/* ── PEDIDO CONFIRMADO — página dedicada pós-pagamento ── */}
      <AnimatePresence>
        {orderPageOpen && (() => {
          const sample = 'https://picsum.photos/seed/r1/600/800';
          const slotView = orderSlot !== null;
          const img = devOrderState === 'ready' ? sample : devOrderState === 'loading' ? null : (slotView ? packPortraits[orderSlot!] : generatedImage);
          const blurSrc = faceSlots.find(s => s.preview)?.preview || sample;
          const sent = devOrderState === 'ready' ? true : (devOrderState === 'loading' ? false : (slotView ? packStatuses[orderSlot!] === 'delivered' : whatsappStatus === 'sent'));
          const firstName = (form.name || '').trim().split(' ')[0];
          const nextSlot = Math.max(1, packPortraits.findIndex(p => !p));
          const serverPack = !!(serverOrder || packResume);
          const emptyCount = packStatuses.filter(st => st === 'empty').length;
          const extrasLeft = serverPack ? (packStatuses.length ? emptyCount : (serverOrder ? selectedPack.credits - 1 : 0)) : packCredits;
          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="fixed inset-0 z-[90] overflow-y-auto"
              style={{ background: '#faf8f4' }}
            >
              <main className="max-w-lg mx-auto px-5 py-10 text-center">
                <p className="font-serif text-2xl md:text-3xl" style={{ color: '#2d2620' }}>
                  {slotView ? (img ? `Retrato ${orderSlot! + 1} de ${packTotal} pronto! 🎉` : `Retrato ${orderSlot! + 1} de ${packTotal} a caminho! ✨`) : <>Pedido confirmado{firstName ? `, ${firstName}` : ''}! 🎉</>}
                </p>
                <p className="mt-2 text-sm" style={{ color: '#7a6a5a' }}>
                  {img ? 'Seu retrato está pronto.' : packResumeError ? 'Não conseguimos atualizar esta tela agora, mas o seu retrato chega no seu WhatsApp normalmente.' : slotView ? 'Estamos criando o seu retrato. Pode fechar esta página: ele chega no seu WhatsApp.' : 'Estamos liberando o seu retrato em alta qualidade. Pode fechar esta página: ele chega no seu WhatsApp.'}
                </p>

                {/* Imagem: borrada enquanto o retrato não fica pronto */}
                <div className="mt-8 flex justify-center">
                  <div className="relative w-64 sm:w-80 aspect-[4/5] rounded-2xl overflow-hidden shadow-xl" style={{ background: '#efe7d8' }}>
                    {img ? (
                      <motion.img
                        key="ready"
                        initial={{ opacity: 0, filter: 'blur(16px)' }}
                        animate={{ opacity: 1, filter: 'blur(0px)' }}
                        transition={{ duration: 0.8 }}
                        src={img}
                        alt="Seu retrato"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <>
                        <PortraitPlaceholder label="" />
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3" style={{ background: 'rgba(250,248,244,0.35)' }}>
                          <div className="w-9 h-9 rounded-full border-4 border-t-transparent animate-spin" style={{ borderColor: '#C9A96E', borderTopColor: 'transparent' }} />
                          <span className="text-xs font-semibold tracking-wide" style={{ color: '#6b5530' }}>{slotView ? 'Criando seu retrato…' : 'Liberando seu retrato…'}</span>
                        </div>
                      </>
                    )}
                    {img && (
                      <div className="absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center shadow-md" style={{ background: '#C9A96E' }}>
                        <Check className="w-4 h-4 text-white" />
                      </div>
                    )}
                  </div>
                </div>

                {img && (
                  <a
                    href={img}
                    download="retrato-retravium.png"
                    className="mt-8 w-full py-4 rounded-2xl font-bold text-base text-white shadow-lg flex items-center justify-center gap-2"
                    style={{ background: '#C9A96E' }}
                  >
                    <Download className="w-5 h-5" />
                    Baixar Retrato
                  </a>
                )}

                {/* WhatsApp de entrega — com opção de trocar o número */}
                <div className="mt-6 w-full rounded-2xl px-4 py-4 text-center" style={{ background: '#fdf6ec', border: '1px solid #e8d5b0' }}>
                  <p className="text-sm font-semibold" style={{ color: '#2d2620' }}>
                    {sent ? '✅ Enviado para o WhatsApp' : '📲 Vai chegar no WhatsApp'}
                  </p>
                  <p className="text-lg font-bold mt-0.5" style={{ color: '#6b5530' }}>{form.phone || '(11) 99999-9999'}</p>
                  {!showOrderRetry ? (
                    <button
                      onClick={() => { setOrderPhoneInput(''); setOrderPhoneMsg(''); setShowOrderRetry(true); }}
                      className="mt-3 w-full py-3 rounded-xl font-bold text-sm border-2 bg-white"
                      style={{ color: '#6b5530', borderColor: '#C9A96E' }}
                    >
                      Trocar telefone e enviar
                    </button>
                  ) : (
                    <div className="mt-3 space-y-2 text-left">
                      <p className="text-xs font-medium" style={{ color: '#7a6a5a' }}>Novo número de WhatsApp:</p>
                      <input
                        type="tel"
                        inputMode="tel"
                        autoFocus
                        placeholder="(11) 99999-9999"
                        className="w-full border rounded-xl px-4 py-3 text-base outline-none bg-white"
                        style={{ borderColor: '#e8d5b0' }}
                        value={orderPhoneInput}
                        onChange={e => setOrderPhoneInput(e.target.value)}
                      />
                      <button
                        onClick={changeOrderPhone}
                        disabled={orderPhoneBusy}
                        className="w-full py-3 rounded-xl font-bold text-sm text-white disabled:opacity-60"
                        style={{ background: '#25D366' }}
                      >
                        {orderPhoneBusy ? 'Enviando…' : '📲 Enviar para este número'}
                      </button>
                      <button onClick={() => setShowOrderRetry(false)} className="w-full text-xs text-gray-400">Cancelar</button>
                    </div>
                  )}
                  {orderPhoneMsg && <p className="mt-2 text-xs" style={{ color: '#6b5530' }}>{orderPhoneMsg}</p>}
                </div>

                {serverPack && packTotal > 1 && (
                  <div className="mt-8 rounded-2xl p-4 text-center" style={{ background: '#fdf6ec', border: '1px solid #e8d5b0' }}>
                    <p className="text-sm font-semibold" style={{ color: '#6b5530' }}>
                      {extrasLeft > 0
                        ? `Você ainda tem ${extrasLeft} retrato${extrasLeft > 1 ? 's' : ''} no seu pacote!`
                        : '🎉 Você já usou todos os retratos do seu pacote!'}
                    </p>
                    {extrasLeft > 0 && !slotView && <p className="text-xs mt-1" style={{ color: '#8a6a2a' }}>Mandamos o link no seu WhatsApp pra você criar quando quiser.</p>}
                    <button
                      onClick={() => { setOrderPageOpen(false); setOrderSlot(null); setPackScreenOpen(true); if (packResume) fetchPack(packResume); }}
                      className="mt-3 w-full py-3 rounded-xl font-bold text-sm text-white"
                      style={{ background: '#C9A96E' }}
                    >
                      {extrasLeft > 0 ? 'Ver meu pack e criar o próximo →' : 'Ver meu pack →'}
                    </button>
                  </div>
                )}
                {!serverPack && extrasLeft > 0 && (
                  <div className="mt-8 rounded-2xl p-4 text-center" style={{ background: '#fdf6ec', border: '1px solid #e8d5b0' }}>
                    <p className="text-sm font-semibold" style={{ color: '#6b5530' }}>
                      Você ainda tem {extrasLeft} retrato{extrasLeft > 1 ? 's' : ''} no seu pacote!
                    </p>
                    <button
                      onClick={() => { setOrderPageOpen(false); handleNextPortrait(nextSlot); }}
                      className="mt-3 w-full py-3 rounded-xl font-bold text-sm text-white"
                      style={{ background: '#C9A96E' }}
                    >
                      Criar próximo retrato →
                    </button>
                  </div>
                )}

                <button
                  onClick={() => { setOrderPageOpen(false); setDevOrderState(null); if (slotView) { setOrderSlot(null); setPackScreenOpen(true); } }}
                  className="mt-6 w-full py-3 rounded-2xl font-bold text-sm text-gray-500 border border-gray-200"
                >
                  {slotView ? 'Voltar ao meu pack' : 'Fechar'}
                </button>
              </main>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* ── DEV ONLY: simulador de pós-pagamento ── */}
      {import.meta.env.DEV && (
        <div className="fixed bottom-4 left-4 z-[999] flex flex-col gap-2">
          <button
            onClick={() => { setDevOrderState('loading'); setOrderPageOpen(true); }}
            className="px-3 py-2 rounded-lg text-xs font-bold text-white shadow-lg"
            style={{ background: '#16a34a' }}
          >
            🧪 Pedido (criando)
          </button>
          <button
            onClick={() => { setDevOrderState('ready'); setOrderPageOpen(true); }}
            className="px-3 py-2 rounded-lg text-xs font-bold text-white shadow-lg"
            style={{ background: '#16a34a' }}
          >
            🧪 Pedido (pronto)
          </button>
          <button
            onClick={() => {
              const total = 3;
              const remaining = total - 1;
              setPackCredits(remaining); setPackTotal(total);
              savePackCredits(remaining, total, '11999999999');
              setPackPortraits([generatedImage ?? 'https://picsum.photos/seed/r1/400/400', null, null]);
              setPackRegens([0, 0, 0]);
              setPackScreenOpen(true);
            }}
            className="px-3 py-2 rounded-lg text-xs font-bold text-white shadow-lg"
            style={{ background: '#7c3aed' }}
          >
            🧪 Pack 3
          </button>
          <button
            onClick={() => {
              const total = 6;
              const remaining = total - 1;
              setPackCredits(remaining); setPackTotal(total);
              savePackCredits(remaining, total, '11999999999');
              setPackPortraits([generatedImage ?? 'https://picsum.photos/seed/r1/400/400', null, null, null, null, null]);
              setPackRegens([0, 0, 0, 0, 0, 0]);
              setPackScreenOpen(true);
            }}
            className="px-3 py-2 rounded-lg text-xs font-bold text-white shadow-lg"
            style={{ background: '#7c3aed' }}
          >
            🧪 Pack 6
          </button>
          <button
            onClick={() => { setPackCredits(0); setPackTotal(0); setPackPortraits([]); setPackScreenOpen(false); setActivePackSlot(null); localStorage.removeItem('retravium_pack'); }}
            className="px-3 py-2 rounded-lg text-xs font-bold text-white shadow-lg"
            style={{ background: '#dc2626' }}
          >
            🗑 Reset
          </button>
          <button
            onClick={() => openCheckout()}
            className="px-3 py-2 rounded-lg text-xs font-bold text-white shadow-lg"
            style={{ background: '#0891b2' }}
          >
            🧪 Ver Checkout
          </button>
          <button
            onClick={() => {
              // Abre a página final (resultado + oferta) com uma foto de exemplo, sem chamar a IA
              setCheckoutOpen(false);
              setPackScreenOpen(false);
              setActivePackSlot(null);
              setIsGenerating(false);
              setGeneratedImage(reviewMaeFilhaImg);
            }}
            className="px-3 py-2 rounded-lg text-xs font-bold text-white shadow-lg"
            style={{ background: '#16a34a' }}
          >
            🧪 Página Final
          </button>
          <button
            onClick={() => {
              // Abre a tela intermediária "Seu Retrato Está Pronto!" (antes da página final), com foto de exemplo
              setCheckoutOpen(false);
              setPackScreenOpen(false);
              setActivePackSlot(null);
              setIsGenerating(false);
              setGeneratedImage(null);
              setShowResultScreen(false);
              setFaceSlots([{ role: 'Foto', file: null, preview: reviewMaeFilhaImg }]);
              setPreviewReady(true);
            }}
            className="px-3 py-2 rounded-lg text-xs font-bold text-white shadow-lg"
            style={{ background: '#ca8a04' }}
          >
            🧪 Retrato Pronto
          </button>
        </div>
      )}
    </div>
  );
}
