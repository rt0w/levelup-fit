// Exercise library. Add an exercise by adding one line; `muscle` drives the "swap" list.
import type { Exercise, Muscle } from './types'

const E = (id: string, name: string, en: string, muscle: Muscle, equipment: Exercise['equipment'], compound: boolean, step: number, tip?: string): Exercise =>
  ({ id, name, en, muscle, equipment, compound, step, tip })

export const EXERCISES: Exercise[] = [
  // chest
  E('bench', 'بنش برس بالبار', 'Barbell Bench Press', 'chest', 'barbell', true, 2.5, 'كتوفك لورا وتحت، والبار ينزل على أسفل الصدر'),
  E('incline_db', 'بنش مائل دمبل', 'Incline Dumbbell Press', 'chest', 'dumbbell', true, 2, 'الميل 30° تقريباً'),
  E('machine_chest', 'تشست برس جهاز', 'Machine Chest Press', 'chest', 'machine', true, 5),
  E('incline_smith', 'بنش مائل سميث', 'Incline Smith Press', 'chest', 'machine', true, 2.5),
  E('dips', 'متوازي (ديبس)', 'Dips', 'chest', 'bodyweight', true, 2.5),
  E('cable_fly', 'تفتيح كيبل', 'Cable Fly', 'chest', 'cable', false, 2.5, 'ثني خفيف في الكوع، ضم لين تحس بالعصر'),
  E('pec_deck', 'تفتيح جهاز (بك دك)', 'Pec Deck', 'chest', 'machine', false, 5),
  // shoulders
  E('db_shoulder', 'ضغط أكتاف دمبل جالس', 'Seated DB Shoulder Press', 'shoulders', 'dumbbell', true, 2),
  E('ohp', 'ضغط أكتاف بالبار واقف', 'Overhead Press', 'shoulders', 'barbell', true, 2.5),
  E('machine_shoulder', 'ضغط أكتاف جهاز', 'Machine Shoulder Press', 'shoulders', 'machine', true, 5),
  E('lateral', 'رفرفة جانبي دمبل', 'Lateral Raise', 'shoulders', 'dumbbell', false, 1, 'ارفع لين مستوى الكتف، بدون مرجحة'),
  E('cable_lateral', 'رفرفة جانبي كيبل', 'Cable Lateral Raise', 'shoulders', 'cable', false, 1.25),
  // triceps
  E('pushdown', 'تراي كيبل حبل', 'Triceps Rope Pushdown', 'triceps', 'cable', false, 2.5, 'الكوع ثابت جنبك'),
  E('oh_ext', 'تراي خلف الراس كيبل', 'Overhead Cable Extension', 'triceps', 'cable', false, 2.5),
  E('skull', 'سكل كرشر', 'Skull Crusher', 'triceps', 'barbell', false, 2.5),
  E('close_bench', 'بنش قبضة ضيقة', 'Close-Grip Bench', 'triceps', 'barbell', true, 2.5),
  // back
  E('pulldown', 'سحب أمامي (لات)', 'Lat Pulldown', 'back', 'cable', true, 5, 'اسحب للصدر، الكوع لتحت'),
  E('pullup', 'عقلة', 'Pull-up', 'back', 'bodyweight', true, 2.5),
  E('bb_row', 'تجديف بالبار', 'Barbell Row', 'back', 'barbell', true, 2.5, 'ظهرك مستقيم، اسحب للسرة'),
  E('cable_row', 'تجديف كيبل جالس', 'Seated Cable Row', 'back', 'cable', true, 5),
  E('tbar', 'تي بار رو', 'T-Bar Row', 'back', 'machine', true, 2.5),
  E('db_row', 'تجديف دمبل يد وحدة', 'One-Arm DB Row', 'back', 'dumbbell', true, 2),
  E('deadlift', 'ديدلفت', 'Deadlift', 'back', 'barbell', true, 5),
  // rear delts
  E('face_pull', 'فيس بول', 'Face Pull', 'rear_delts', 'cable', false, 2.5, 'اسحب للوجه وافتح الكوعين'),
  E('rear_fly', 'تفتيح خلفي جهاز', 'Reverse Pec Deck', 'rear_delts', 'machine', false, 2.5),
  // biceps
  E('db_curl', 'بايسبس دمبل', 'Dumbbell Curl', 'biceps', 'dumbbell', false, 1),
  E('hammer', 'بايسبس هامر', 'Hammer Curl', 'biceps', 'dumbbell', false, 1),
  E('bb_curl', 'بايسبس بالبار', 'Barbell Curl', 'biceps', 'barbell', false, 2.5),
  E('preacher', 'بايسبس بريتشر', 'Preacher Curl', 'biceps', 'machine', false, 2.5),
  E('cable_curl', 'بايسبس كيبل', 'Cable Curl', 'biceps', 'cable', false, 2.5),
  // quads
  E('squat', 'سكوات بالبار', 'Back Squat', 'quads', 'barbell', true, 2.5, 'انزل لين الفخذ موازي، الركبة مع اتجاه الأصابع'),
  E('hack', 'هاك سكوات', 'Hack Squat', 'quads', 'machine', true, 5),
  E('leg_press', 'دفع رجل (ليق برس)', 'Leg Press', 'quads', 'machine', true, 10),
  E('bulgarian', 'سكوات بلغاري', 'Bulgarian Split Squat', 'quads', 'dumbbell', true, 2),
  E('leg_ext', 'رفرفة أمامي (ليق اكستنشن)', 'Leg Extension', 'quads', 'machine', false, 5),
  // hamstrings / glutes
  E('rdl', 'ديدلفت روماني', 'Romanian Deadlift', 'hamstrings', 'barbell', true, 2.5, 'ادفع الورك لورا، الظهر مستقيم'),
  E('leg_curl', 'رفرفة خلفي (ليق كيرل)', 'Leg Curl', 'hamstrings', 'machine', false, 5),
  E('hip_thrust', 'هب ثرست', 'Hip Thrust', 'glutes', 'barbell', true, 5),
  // calves & core
  E('calf', 'سمانة واقف', 'Standing Calf Raise', 'calves', 'machine', false, 5, 'وقفة سريعة تحت، وارفع لآخر شي'),
  E('seated_calf', 'سمانة جالس', 'Seated Calf Raise', 'calves', 'machine', false, 5),
  E('cable_crunch', 'بطن كيبل', 'Cable Crunch', 'core', 'cable', false, 2.5),
  E('leg_raise', 'رفع رجول معلّق', 'Hanging Leg Raise', 'core', 'bodyweight', false, 0),
  E('plank', 'بلانك (ثواني)', 'Plank (seconds)', 'core', 'bodyweight', false, 0),
]

export const MUSCLE_LABEL: Record<Muscle, string> = {
  chest: 'صدر', shoulders: 'أكتاف', triceps: 'تراي', back: 'ظهر', biceps: 'بايسبس', rear_delts: 'كتف خلفي',
  quads: 'فخذ أمامي', hamstrings: 'فخذ خلفي', glutes: 'مؤخرة', calves: 'سمانة', core: 'بطن',
}

const BY_ID = new Map(EXERCISES.map((e) => [e.id, e]))
export const exercise = (id: string): Exercise =>
  BY_ID.get(id) ?? { id, name: id, en: id, muscle: 'core', equipment: 'machine', compound: false, step: 2.5 }
