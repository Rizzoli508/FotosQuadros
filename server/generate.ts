/**
 * generate.ts — prompts dos estilos de retrato.
 *
 * Cada retrato é gerado com:
 *   1. a imagem do card do estilo, BORRADA, como referência de composição (pose, luz, fundo — nunca gênero nem roupa);
 *   2. as fotos da cliente, que servem SÓ para saber quem é cada pessoa;
 *   3. este texto: referência + identidade + cena do estilo + acabamento (P&B ou colorido).
 *
 * A expressão de cada pessoa vem da cena (é a "reação" fixa do estilo) e precisa sair visivelmente
 * diferente da foto enviada — senão o rosto parece recortado da selfie.
 */
import fs from 'fs';
import path from 'path';

const REF_NOTE = `The FIRST image is a deliberately blurred COMPOSITION REFERENCE. Copy from it only the pose, body positions, framing, lighting and background. Never take any face, identity, gender, hair, skin tone or age from it — the people in it are placeholders: if a position there looks like a girl but the client sent a boy for it, portray the boy (and vice versa). The other images are the real people to portray. `;

// Quem aparece no retrato: exatamente as pessoas das fotos, cada uma com o próprio gênero (caso Maria Luiza, 01/12/2026:
// família de 3 homens e 1 mulher virou 2 e 2 porque a referência tinha um menino e uma menina na frente).
const WHO_RULE = `WHO IS IN THE PORTRAIT: show EXACTLY the people (and pets) from the uploaded photos — no one more, no one less; never invent a person or an animal to fill the composition. Keep each person's real gender, hair length and hairstyle, and facial hair exactly as in their photo: men stay men, women stay women, short hair stays short. Each uploaded person appears exactly once and must not be merged with anyone else. If the composition has more positions than people, adapt the pose to the real number of people. `;

const IDENTITY_PEOPLE = `Use the uploaded photos of the people ONLY to learn who they are: face structure, eye shape and color, nose, lip shape, skin tone, freckles and marks, hair color and texture, facial hair, apparent age and body type. Each person must remain clearly recognizable as themselves. If several people appear in one photo, use each of them. Do NOT copy anything else from those photos — not the clothes, background, lighting, head angle or gaze. `;

const IDENTITY_PET = `Use the uploaded photos ONLY to learn who the people and the pet are. For each person: face structure, eye shape and color, nose, lip shape, skin tone, marks, hair, facial hair, apparent age — keep them clearly recognizable. For the pet: same breed, size, fur color and texture, markings and face. Do NOT copy anything else from those photos — not the clothes, background, lighting, head angle or gaze. `;

const WARDROBE_RULE = `CLOTHING IS NEW: dress every person ONLY in the outfit described in the scene below (if the scene does not describe someone's outfit, use plain solid-color clothing in neutral tones: black, white, cream, beige or gray). Never reuse any garment, print, logo or clothing color from the uploaded photos — if someone wears a red, green or printed shirt in their photo, it must NOT appear in the portrait. `;

const EXPRESSION_RULE = `EXPRESSIONS ARE NEW AND DIRECTED: each person's expression, smile, eye openness, eyebrows and head tilt must follow ONLY the scene description below. The final expression must look clearly DIFFERENT from the one in their uploaded photo — re-pose the face naturally (different mouth shape, different gaze, different head angle), as a photographer directing a new shot would. If someone has a wide toothy grin in their photo, give them the closed or softer smile the scene asks for; if someone looks neutral or serious in their photo, give them visible warmth (softened eyes, raised cheeks, a gentle smile) and a slight head tilt. Nobody should keep the exact same face they have in their photo. Never paste or reproduce the face exactly as it appears in the uploaded photo. If a person wears glasses, a cap or a hat in their photo, keep it. `;

const FINISH: Record<'color' | 'pb', string> = {
  color: `Clean light gray seamless studio background. Large soft frontal key light, natural skin with real texture and pores, gentle shadows, elegant cinematic full-color grading. Ultra-realistic photograph, sharp focus on the eyes, vertical 4:5 framing.`,
  pb: `Clean light gray seamless studio background. Large soft frontal key light, natural skin with real texture and pores, gentle shadows, elegant cinematic black and white grading with rich tonal separation. Ultra-realistic photograph, sharp focus on the eyes, vertical 4:5 framing.`,
};

type Kind = 'people' | 'pet';
type Scene = { kind: Kind; text: string };

// Cenas escritas uma vez só (P&B e colorido saem do mesmo texto). Batem com a imagem do card.
const SCENES: Record<string, Record<string, Scene>> = {
  '2p_1': {
    classico: { kind: 'people', text: `Couple portrait. One partner is seated in front facing the camera, wearing a fitted plain black t-shirt, head very slightly tilted, with a calm, confident look and a subtle closed-mouth smile. The other partner stands directly behind, taller in the frame, leaning slightly forward with both arms wrapped around the seated partner's chest and hands resting on their torso, their head gently tilted to one side and resting close to the seated partner's head, looking softly at the camera with a tender, gentle closed-mouth smile. The standing partner wears an oversized white button-up shirt with sleeves slightly rolled, hair natural and loose. Medium portrait from mid-torso up.` },
    intimo: { kind: 'people', text: `Couple portrait in an extremely intimate close-up. The two partners face each other, noses almost touching, foreheads nearly together, eyes closed, calm, tender and romantic expressions with relaxed closed lips. Both wear plain solid dark tops. Tight close-up with both faces filling the frame.` },
  },
  '2p_2': {
    classico: { kind: 'people', text: `Mother and baby portrait, both in profile facing each other. The mother is on the LEFT holding the baby with both arms; the baby is on the RIGHT, wearing a soft plain white cotton bodysuit, small hands resting on the mother's chest. Their foreheads and noses almost touch. The mother has a serene, loving expression, eyes softly half-closed, a faint peaceful smile with closed lips. The baby looks at the mother with a calm, curious expression. The mother wears a simple dark top. Medium close-up showing both faces and upper bodies.` },
    intimo: { kind: 'people', text: `Mother and baby portrait, cheek to cheek. The mother holds the baby against her chest, one arm under the baby and the other around the baby's back, both hands visible. The mother's face is on the LEFT, head tilted toward the baby, looking at the camera with a soft, serene closed-mouth smile. The baby is on the RIGHT facing the camera with a sweet, curious expression. The baby wears a delicate white linen dress with lace trim and an ivory wide-brim linen bonnet. The mother wears a simple dark short-sleeve top. Do not add any hat to the mother. Medium portrait from mid-torso up.` },
  },
  '2p_3': {
    classico: { kind: 'people', text: `Portrait of an older mother and her adult daughter standing close, shoulders gently touching, heads slightly inclined toward each other. Both look at the camera with soft, serene closed-mouth smiles — calm and elegant, no teeth showing. The mother wears a black tailored jacket; the daughter wears a white blouse. Medium portrait from mid-torso up.` },
    intimo: { kind: 'people', text: `Intimate portrait of an older mother and her adult daughter. The mother stands on the RIGHT facing the camera with a warm, reassuring closed-mouth smile, cheeks gently raised. The daughter is on the LEFT, leaning her head against the mother's upper chest with eyes closed and a peaceful, content expression, one hand resting softly on the mother's chest. The mother rests one hand lightly on the daughter's back. The daughter wears a light knitted sweater; the mother wears a dark elegant blazer. Medium portrait from mid-torso up.` },
  },
  '2p_4': {
    classico: { kind: 'people', text: `Portrait of an older father and his adult daughter standing side by side, shoulders gently touching, the father leaning very slightly toward her with one arm resting lightly behind her back. Both look at the camera with warm, subtle closed-mouth smiles and relaxed eyes. The father wears a dark tailored blazer over a dark shirt; the daughter wears an elegant white blouse. Medium portrait from mid-torso up.` },
    intimo: { kind: 'people', text: `Portrait of an older father and his adult daughter. The father stands slightly behind her with one arm wrapped around her shoulders. The father looks at the camera with a proud, warm closed-mouth smile. The daughter turns her face up toward him, looking at him with admiration and a gentle smile. The father wears a simple dark t-shirt; the daughter wears a light gray sweater. Medium portrait from mid-torso up.` },
  },
  '2p_5': {
    classico: { kind: 'people', text: `Portrait of an older mother and her adult son standing close. The son has one arm around her shoulders; the mother leans slightly into him. Both look at the camera with soft, warm closed-mouth smiles. The son wears a white shirt; the mother wears a black top. Medium portrait from mid-torso up.` },
    intimo: { kind: 'people', text: `Intimate portrait of an older mother and her adult son, bodies angled toward each other, foreheads close but not touching. The mother gently places one hand on her son's cheek; he softly holds her wrist. They look at each other, eyes softened — she with a peaceful, proud smile, he with a restrained, tender micro-smile. Neither looks at the camera. The son wears a white structured shirt; the mother wears an elegant dark blouse. Framing from mid-torso up, clearly showing the hand-to-face gesture.` },
  },
  '2p_6': {
    classico: { kind: 'people', text: `Portrait of an older father and his adult son. The father stands slightly in front on the LEFT; the son stands half a step behind on the RIGHT. No physical contact, arms down along their bodies, upright and grounded posture. Both look at the camera with calm, dignified expressions and a restrained closed-mouth micro-smile. The father wears a refined dark blazer; the son wears a premium white shirt. Medium portrait from mid-torso up.` },
    intimo: { kind: 'people', text: `Intimate portrait of an older father and his adult son standing close. The father rests one hand on the son's forearm and looks at the camera with a contained, proud smile. The son looks down at his father with calm admiration and a soft closed-mouth smile. The father wears a dark blazer over a light shirt; the son wears a white shirt. Medium portrait from mid-torso up.` },
  },
  '3p_1': {
    classico: { kind: 'people', text: `Family portrait of three people in a vertical layered composition, all facing the camera. The tallest adult stands at the back, the other adult in the middle, and the youngest person in front and lowest — keep each person's real age from their photos. Each head covers only the chin of the person behind, so all three faces stay nearly complete. Expressions: the adult at the back has a calm, confident look with a faint closed-mouth smile and the head very slightly tilted; the adult in the middle has a soft, warm closed-mouth smile with gently raised cheeks and the head tilted a little to one side; the youngest has a sweet, relaxed closed-mouth smile and big attentive eyes. Wardrobe: everyone wears coordinated plain soft knitwear and simple tops in cream, beige, oatmeal and light gray tones, no prints, no logos. Medium-wide portrait showing heads, shoulders and upper chest of all three.` },
  },
  '3p_3': {
    classico: { kind: 'people', text: `Portrait of three people lying on their backs on a light gray floor, seen from above, their faces arranged in a diagonal cascade from the top to the bottom of the frame, heads touching. The tallest adult at the top, the other adult in the middle, the youngest person at the bottom closest to the camera — keep each person's real age. Expressions: the top adult laughs with a big open smile and crinkled eyes; the middle adult has a joyful open smile; the youngest laughs happily looking straight up at the camera. Wardrobe: everyone wears coordinated plain soft knitwear and simple tops in cream, beige, oatmeal and light gray tones, no prints, no logos. Soft top-down light illuminating all faces evenly.` },
  },
  '3p_4': {
    classico: { kind: 'people', text: `Family portrait. The youngest person is at the center bottom of the frame, facing the camera with a bright, natural smile — the only one looking at the camera. The two adults are on the LEFT and RIGHT, each tilting their head inward and down so their cheek or temple gently rests against the youngest's head, eyes looking down at them, almost closed, with tender, loving expressions and soft closed-mouth smiles. The three heads form a triangle. Wardrobe: everyone wears coordinated plain soft knitwear and simple tops in cream, beige, oatmeal and light gray tones, no prints, no logos. Medium portrait from mid-torso up.` },
  },
  '4p_1': {
    classico: { kind: 'people', text: `Family portrait of four people in a close vertical cascade, all facing the camera. One adult at the top and back, the other adult in the middle, the two youngest in front and lowest — keep each person's real age. Each head covers only the chin of the person behind, all four faces nearly complete. Expressions: the top adult has a calm, confident look with a faint closed-mouth smile; the middle adult a soft, warm closed-mouth smile with the head slightly tilted; the two youngest have gentle, relaxed closed-mouth smiles, one with the head tilted toward the other. Wardrobe: everyone wears coordinated plain soft knitwear and simple tops in cream, beige, oatmeal and light gray tones, no prints, no logos. Camera pulled back to show all four heads and upper shoulders.` },
  },
  '4p_2': {
    classico: { kind: 'people', text: `Portrait of four people in side profile, all facing the same direction as in the reference, heads arranged on a diagonal line from the upper corner to the lower corner of the frame: one adult highest and furthest back, the other adult next, then the two youngest, the youngest lowest and closest to the camera — keep each person's real age. Minimal overlap so all four profiles are clearly visible. Calm, serene expressions, eyes open looking ahead to the horizon, lips relaxed, the youngest with a small hopeful smile. Wardrobe: coordinated plain tops in charcoal, taupe, beige and light gray tones, no prints, no logos. Soft rim light outlining the profiles.` },
  },
  '4p_3': {
    classico: { kind: 'people', text: `Family portrait of four people facing the camera. One adult stands at the back in the center. The other adult stands in front of them with both hands resting on the shoulders of the two youngest. The two youngest stand at the front side by side, arms crossed over their own chests — keep each person's real age. Expressions: the back adult has a proud, calm closed-mouth smile; the adult with hands on the shoulders has a warm, gentle smile with a slight head tilt; the two youngest have confident, playful smiles, one with closed lips. Wardrobe: everyone wears coordinated plain soft knitwear and simple tops in cream, beige, oatmeal and light gray tones, no prints, no logos. Medium portrait.` },
  },
  '4p_4': {
    classico: { kind: 'people', text: `Portrait of four people lying on their backs on a light gray floor, seen from above, faces arranged in a diagonal cascade from top to bottom, heads touching. The adults at the top, the two youngest below, the youngest closest to the camera — keep each person's real age. Expressions: all four laugh together with joyful, open smiles and crinkled eyes, looking up at the camera. Wardrobe: everyone wears coordinated plain soft knitwear and simple tops in cream, beige, oatmeal and light gray tones, no prints, no logos. Soft top-down light illuminating all faces evenly.` },
  },
  'pet_1': {
    classico: { kind: 'pet', text: `Portrait of one person and their pet in strict side profile facing each other. The person is on the LEFT, standing and looking down at the pet; the pet is on the RIGHT, positioned lower and looking up at the person. Their noses almost touch in the center of the frame. The person has a soft, affectionate closed-mouth smile, eyes gently lowered toward the pet. The person wears a plain dark charcoal t-shirt. Medium shot from the top of the head to mid-torso. Gentle rim light outlining the person's profile and the pet's fur.` },
  },
  'pet_2': {
    classico: { kind: 'pet', text: `Playful portrait taken from floor level. Two people and their dog stacked in a diagonal pile: one person lies at the bottom on their side, cheek resting on their hand, facing the camera with a relaxed, confident smile; the second person lies on top of them, chin resting on the first person's head, facing the camera with a warm, happy smile; the dog is at the top, chin resting on the second person's head and front paws draped forward, looking at the camera with a happy open mouth. The bottom person wears a soft gray sweater, the second person a cream knit sweater. All faces fully visible.` },
  },
  'pet_3': {
    classico: { kind: 'pet', text: `Playful family portrait taken from floor level. Three people and their dog in a diagonal cascade: the dog at the bottom front lying on the floor facing the camera with a happy expression; the youngest person lying just behind and above the dog; one adult above them; the other adult at the top, resting an arm on the floor — keep each person's real age. All three people look at the camera with warm, joyful smiles, the adults with heads slightly tilted. Wardrobe: one adult in a plain navy button-up shirt, the other adult in a plain terracotta button-up shirt, the youngest in a soft light top — no prints, no logos. All faces fully visible.` },
  },
};

// Direção de rosto concreta (ângulo da cabeça, olhos, boca). "Calmo, sorriso leve" sozinho faz o modelo
// repetir o rosto da selfie; instruções físicas forçam um rosto novo sem perder a identidade (testado em 01/12/2026).
const FACES: Record<string, string> = {
  '2p_1/classico': `the seated partner turns the head about 10 degrees toward the other partner, chin slightly lowered, eyes softened and a little narrowed, a relaxed half smile with one corner of the mouth slightly higher. The standing partner tilts the head clearly toward the seated partner's head, eyes warm with gently raised cheeks, a soft closed-mouth smile.`,
  '2p_1/intimo': `both have eyes fully closed with relaxed eyelids, brows soft, lips gently closed with the faintest smile at the corners, faces turned in profile toward each other.`,
  '2p_2/classico': `the mother's eyes are lowered to the baby and half-closed, brows relaxed, lips closed in a faint tender smile. The baby looks at the mother's face with wide curious eyes and slightly parted lips.`,
  '2p_2/intimo': `the mother tilts her head clearly toward the baby, chin slightly down, eyes soft and slightly narrowed by a closed-mouth smile with gently raised cheeks. The baby looks at the camera with wide bright eyes and a small open-mouth curious expression.`,
  '2p_3/classico': `the mother turns the head about 10 degrees toward her daughter, eyes warm with soft crow's feet, a closed-mouth smile with raised cheeks. The daughter tilts her head toward her mother's shoulder, chin slightly down, a gentle closed-mouth smile with one corner slightly higher.`,
  '2p_3/intimo': `the mother looks at the camera with chin slightly lowered, eyes warm and slightly narrowed, a reassuring closed-mouth smile with raised cheeks. The daughter has eyes fully closed, brows relaxed, lips softly closed in a peaceful faint smile, cheek pressed to her mother.`,
  '2p_4/classico': `the father turns his head about 15 degrees toward his daughter, chin slightly lowered, eyes softened with crow's feet, a proud smile showing a hint of upper teeth. The daughter tilts her head toward her father, closed-mouth smile with gently raised cheeks, bright calm eyes.`,
  '2p_4/intimo': `the father looks at the camera with chin slightly up, eyes narrowed by a proud warm smile showing a hint of teeth. The daughter's face is turned up toward him in three-quarter view, eyes looking at him, a soft admiring smile with parted lips.`,
  '2p_5/classico': `the son tilts his head toward his mother, eyes slightly narrowed, a warm half smile showing a hint of teeth. The mother leans her head toward his shoulder, chin slightly down, a soft closed-mouth smile with raised cheeks.`,
  '2p_5/intimo': `both faces in three-quarter view toward each other, eyes lowered and softened. The mother has a peaceful proud closed-mouth smile; the son a restrained micro-smile with relaxed brows.`,
  '2p_6/classico': `the father turns his head about 15 degrees toward his son, chin slightly lowered, eyes softened with crow's feet, a small proud smile showing a hint of teeth. The son tilts his head slightly toward his father, a closed-mouth half smile with one corner of the mouth slightly higher, calm eyes.`,
  '2p_6/intimo': `the father looks at the camera with chin slightly lowered, a contained proud smile with closed lips and softened eyes. The son's face is turned down toward his father in three-quarter view, eyes looking at him, a soft closed-mouth smile.`,
  '3p_1/classico': `the adult at the back turns the head slightly to one side (about 15 degrees), chin a little lowered, eyes warm and slightly narrowed, smiling with a hint of upper teeth showing. The adult in the middle tilts the head clearly toward one shoulder, smiling softly with closed lips, eyes bright. The youngest has the chin slightly up, a closed-mouth shy smile, eyebrows gently raised.`,
  '3p_3/classico': `the top adult laughs with the mouth open and eyes crinkled almost shut; the middle adult smiles widely with teeth, head tilted toward the others; the youngest laughs with an open mouth and bright wide eyes.`,
  '3p_4/classico': `both adults have eyes lowered toward the youngest, almost closed, brows relaxed, soft closed-mouth smiles with raised cheeks. The youngest looks at the camera with chin slightly up and a bright smile.`,
  '4p_1/classico': `the top adult turns the head about 15 degrees, chin slightly lowered, eyes warm and narrowed, a smile showing a hint of teeth. The middle adult tilts the head toward one shoulder, a soft closed-mouth smile with raised cheeks. One of the youngest tilts the head toward the other; both have gentle smiles, one with closed lips and one showing a little teeth.`,
  '4p_2/classico': `all four in strict profile, chins slightly raised, eyes open and focused on the distance, lips relaxed; the adults with a calm faint smile at the corner of the mouth, the youngest with a small hopeful smile.`,
  '4p_3/classico': `the back adult has the chin slightly lowered and a proud closed-mouth smile with softened eyes. The adult in front tilts the head to one side with a warm smile showing a hint of teeth. The two youngest have confident playful looks: one with a closed-mouth smirk, the other smiling with teeth and the head tilted.`,
  '4p_4/classico': `all four laugh with open mouths and eyes crinkled, heads tilted toward each other, looking up at the camera.`,
  'pet_1/classico': `the person's eyes are lowered to the pet, eyelids soft, a tender closed-mouth smile with raised cheeks.`,
  'pet_2/classico': `the bottom person tilts the head on the hand, eyes slightly narrowed with a relaxed, playful smile showing teeth. The second person tilts the head to one side, laughing softly with eyes crinkled.`,
  'pet_3/classico': `each adult tilts the head toward the family with eyes crinkled by a wide smile showing teeth; the youngest laughs with an open mouth and bright eyes.`,
};

const REFS_DIR = path.join(process.cwd(), 'server', 'refs');

/** Caminho da referência borrada do card (ou null se o estilo não tem card). */
export function referenceFor(moldId: string, subStyle: string, finish: string): string | null {
  const p = path.join(REFS_DIR, `${moldId}_${subStyle}_${finish === 'color' ? 'color' : 'pb'}.jpg`);
  return fs.existsSync(p) ? p : null;
}

/** Quantas pessoas/pets (= espaços de foto no site) cada estilo foi escrito para mostrar. */
export function expectedSubjects(moldId: string): number {
  if (moldId === 'pet_1') return 2;
  if (moldId === 'pet_2') return 3;
  if (moldId === 'pet_3') return 4;
  const m = /^(\d)p_/.exec(moldId);
  return m ? Number(m[1]) : 0;
}

/** Quem realmente aparece nas fotos (contado por um modelo de visão antes de gerar). */
export type RealSubjects = { people: number; pets: number };

/** Cena genérica para quando a família tem menos gente que o estilo. Texto do estilo NÃO entra: com ele, a IA
 *  completava quem faltava mesmo mandando não completar (caso Josef, 01/12/2026: casal virou casal + filha + cachorro). */
function genericScene(kind: Kind, r: RealSubjects) {
  const who = `exactly ${r.people} ${r.people === 1 ? 'person' : 'people'}${r.pets ? ` and ${r.pets} ${r.pets === 1 ? 'pet' : 'pets'}` : ''}`;
  const pose = r.people + r.pets === 1
    ? 'a medium portrait facing the camera with a warm, natural smile, head very slightly tilted.'
    : `close together${r.pets ? ', the pet held or resting close to the people' : ''}, heads gently leaning toward each other, looking at the camera with warm, natural smiles.`;
  return `Warm, elegant ${kind === 'pet' ? 'family and pet' : 'family'} portrait of ${who} from the uploaded photos — nobody else: no extra adult, no child and no animal that is not in the photos. They are ${pose} Wardrobe: plain soft knitwear and simple tops in cream, beige, oatmeal and light gray tones, no prints, no logos. Medium portrait from mid-torso up. `;
}

export function buildPrompt(moldId: string, subStyle: string, finish: string, withReference: boolean, realSubjects?: RealSubjects): string {
  const scene = SCENES[moldId]?.[subStyle];
  if (!scene) throw new Error(`Estilo não encontrado: ${moldId}/${subStyle}`);
  const fin = finish === 'color' ? 'color' : 'pb';
  return (withReference ? REF_NOTE : '')
    + (scene.kind === 'pet' ? IDENTITY_PET : IDENTITY_PEOPLE)
    + WHO_RULE
    + WARDROBE_RULE
    + EXPRESSION_RULE
    + (realSubjects
      ? genericScene(scene.kind, realSubjects)
      : scene.text + ' '
        + (FACES[`${moldId}/${subStyle}`] ? `FACE DIRECTION (follow exactly): ${FACES[`${moldId}/${subStyle}`]} ` : ''))
    + FINISH[fin];
}

// Mapa compatível com o resto do código (validação de estilo em routes.ts): PROMPTS[moldId][subStyle][finish]
export const PROMPTS: Record<string, Record<string, Record<string, string>>> = Object.fromEntries(
  Object.entries(SCENES).map(([moldId, subs]) => [
    moldId,
    Object.fromEntries(Object.keys(subs).map((sub) => [
      sub,
      { pb: buildPrompt(moldId, sub, 'pb', false), color: buildPrompt(moldId, sub, 'color', false) },
    ])),
  ]),
);
