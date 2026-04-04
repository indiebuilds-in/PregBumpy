import { Goal } from "../types";

export const PREGNANCY_DATA = [
  {
    week: 1,
    fruit: "Poppy Seed",
    fruitEmoji: "🌱",
    size: "0.1 mm",
    weight: "0 g",
    description: "Your body is preparing for ovulation and potential fertilization.",
    visual: "A tiny speck, barely visible."
  },
  {
    week: 2,
    fruit: "Poppy Seed",
    fruitEmoji: "✨",
    size: "0.1 mm",
    weight: "0 g",
    description: "Fertilization occurs. The egg and sperm meet to form a zygote.",
    visual: "A rapidly dividing cluster of cells."
  },
  {
    week: 3,
    fruit: "Poppy Seed",
    fruitEmoji: "🥚",
    size: "0.1 mm",
    weight: "0 g",
    description: "The blastocyst implants in the uterine lining.",
    visual: "A tiny ball of cells finding its home."
  },
  {
    week: 4,
    fruit: "Strawberry Seed",
    fruitEmoji: "🍓",
    size: "2 mm",
    weight: "0.1 g",
    description: "The embryo is now the size of a poppy seed. The neural tube is forming.",
    visual: "A tiny tadpole-like shape with a developing nervous system."
  },
  {
    week: 5,
    fruit: "Orange Seed",
    fruitEmoji: "🍊",
    size: "3 mm",
    weight: "0.2 g",
    description: "The heart begins to beat and the circulatory system starts to form.",
    visual: "A tiny heart tube pulsing rhythmically."
  },
  {
    week: 6,
    fruit: "Sweet Pea",
    fruitEmoji: "🫛",
    size: "5 mm",
    weight: "0.5 g",
    description: "Facial features like eyes and nostrils begin to appear.",
    visual: "C-shaped embryo with tiny buds for limbs."
  },
  {
    week: 7,
    fruit: "Blueberry",
    fruitEmoji: "🫐",
    size: "1.2 cm",
    weight: "1 g",
    description: "The brain is developing rapidly, and the arm and leg buds are growing.",
    visual: "Distinct head and body with paddle-like hands and feet."
  },
  {
    week: 8,
    fruit: "Raspberry",
    fruitEmoji: "🍇",
    size: "1.6 cm",
    weight: "1.5 g",
    description: "Fingers and toes are forming, and the tail at the end of the spinal cord is disappearing.",
    visual: "Looking more human, with tiny movements starting."
  },
  {
    week: 9,
    fruit: "Green Olive",
    fruitEmoji: "🫒",
    size: "2.3 cm",
    weight: "2 g",
    description: "The embryo is now a fetus. The heart is fully formed with four chambers.",
    visual: "Eyelids are forming and the neck is straightening."
  },
  {
    week: 10,
    fruit: "Prune",
    fruitEmoji: "🫐",
    size: "3.1 cm",
    weight: "4 g",
    description: "Vital organs like the liver, kidneys, and intestines are starting to function.",
    visual: "Tiny movements are more coordinated, though you can't feel them yet."
  },
  {
    week: 11,
    fruit: "Lime",
    fruitEmoji: "🍋",
    size: "4.1 cm",
    weight: "7 g",
    description: "The fetus is almost fully formed. Tiny tooth buds are appearing under the gums.",
    visual: "The head is about half the length of the body."
  },
  {
    week: 12,
    fruit: "Plum",
    fruitEmoji: "🍑",
    size: "5.4 cm",
    weight: "14 g",
    description: "The digestive system is starting to practice contraction movements.",
    visual: "Reflexes are developing; the fetus can open and close its hands."
  },
  {
    week: 13,
    fruit: "Lemon",
    fruitEmoji: "🍋",
    size: "7.4 cm",
    weight: "23 g",
    description: "The vocal cords are forming, and the fetus can make sucking motions.",
    visual: "Fingerprints are now unique to your baby."
  },
  {
    week: 14,
    fruit: "Nectarine",
    fruitEmoji: "🍑",
    size: "8.7 cm",
    weight: "43 g",
    description: "The fetus can now squint, frown, and grimace. The kidneys are producing urine.",
    visual: "Fine hair called lanugo covers the body for warmth."
  },
  {
    week: 15,
    fruit: "Apple",
    fruitEmoji: "🍎",
    size: "10.1 cm",
    weight: "70 g",
    description: "The fetus is sensitive to light and can sense light through your belly.",
    visual: "The skeleton is starting to harden from cartilage to bone."
  },
  {
    week: 16,
    fruit: "Avocado",
    fruitEmoji: "🥑",
    size: "11.6 cm",
    weight: "100 g",
    description: "The fetus can now hold its head up. The eyes are moving to their final position.",
    visual: "The legs are becoming more developed and the head is more erect."
  },
  {
    week: 17,
    fruit: "Pear",
    fruitEmoji: "🍐",
    size: "13 cm",
    weight: "140 g",
    description: "Fat is starting to form under the skin, which will help with warmth after birth.",
    visual: "The sweat glands are starting to develop."
  },
  {
    week: 18,
    fruit: "Sweet Potato",
    fruitEmoji: "🍠",
    size: "14.2 cm",
    weight: "190 g",
    description: "The fetus can now hear sounds from outside your body, like your voice.",
    visual: "The fetus is very active, tumbling and kicking."
  },
  {
    week: 19,
    fruit: "Mango",
    fruitEmoji: "🥭",
    size: "15.3 cm",
    weight: "240 g",
    description: "A protective coating called vernix caseosa is forming on the skin.",
    visual: "The sensory areas of the brain are developing rapidly."
  },
  {
    week: 20,
    fruit: "Banana",
    fruitEmoji: "🍌",
    size: "25.6 cm",
    weight: "300 g",
    description: "You are halfway there! The fetus is swallowing more amniotic fluid to practice digestion.",
    visual: "The fetus is now measured from head to heel."
  },
];

export const CLINICAL_MILESTONES = [
  { week: 4, title: "Pregnancy Confirmation", description: "Home test or blood test to confirm pregnancy.", type: "lab" },
  { week: 8, title: "First Prenatal Visit", description: "Initial checkup, medical history, and physical exam.", type: "checkup" },
  { week: 10, title: "NIPT Screening", description: "Non-invasive prenatal testing for genetic conditions.", type: "lab" },
  { week: 12, title: "Nuchal Translucency Scan", description: "Ultrasound to screen for chromosomal abnormalities.", type: "ultrasound" },
  { week: 16, title: "Second Trimester Checkup", description: "Routine monitoring of growth and heartbeat.", type: "checkup" },
  { week: 20, title: "Anatomy Scan", description: "Detailed ultrasound to check baby's organs and development.", type: "ultrasound" },
  { week: 24, title: "Glucose Screening", description: "Test for gestational diabetes.", type: "lab" },
  { week: 28, title: "Third Trimester Checkup", description: "Monitoring for preeclampsia and growth.", type: "checkup" },
  { week: 32, title: "Growth Scan", description: "Ultrasound to check baby's position and size.", type: "ultrasound" },
  { week: 36, title: "Group B Strep Test", description: "Swab test to check for GBS bacteria.", type: "lab" },
  { week: 38, title: "Weekly Checkups Start", description: "Frequent monitoring as the due date approaches.", type: "checkup" },
  { week: 40, title: "Estimated Due Date", description: "The big day! Monitoring for signs of labor.", type: "checkup" },
];

export interface SuggestedGoal {
  text: string;
  type: 'daily' | 'once';
}

export const SUGGESTED_GOALS: Record<number, SuggestedGoal[]> = {
  4: [
    { text: "Take prenatal vitamins", type: 'daily' },
    { text: "Stay hydrated", type: 'daily' },
    { text: "Schedule first doctor visit", type: 'once' }
  ],
  5: [
    { text: "Avoid raw fish/meat", type: 'once' },
    { text: "Get plenty of rest", type: 'daily' },
    { text: "Start a pregnancy journal", type: 'once' }
  ],
  6: [
    { text: "Eat small, frequent meals", type: 'daily' },
    { text: "Manage morning sickness", type: 'once' },
    { text: "Gentle walking", type: 'daily' }
  ],
  7: [
    { text: "Research prenatal classes", type: 'once' },
    { text: "Check skin care products", type: 'once' },
    { text: "Increase fiber intake", type: 'daily' }
  ],
  8: [
    { text: "Prepare for first ultrasound", type: 'once' },
    { text: "Talk to your partner about plans", type: 'once' },
    { text: "Stay active", type: 'daily' }
  ],
};

export function calculatePregnancyStats(dueDateStr: string) {
  const today = new Date();
  const due = new Date(dueDateStr);
  const diffTime = due.getTime() - today.getTime();
  const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const daysPregnant = 280 - daysRemaining;
  const currentWeek = Math.max(1, Math.min(42, Math.floor(daysPregnant / 7)));
  const currentDayOfWeek = daysPregnant % 7;
  
  return {
    daysRemaining: Math.max(0, daysRemaining),
    daysPregnant: Math.max(0, daysPregnant),
    currentWeek,
    currentDayOfWeek,
    progress: Math.min(100, Math.max(0, Math.round((daysPregnant / 280) * 100)))
  };
}

export function getDueDateFromLMP(lmpDateStr: string) {
  const lmp = new Date(lmpDateStr);
  const dueDate = new Date(lmp.getTime() + 280 * 24 * 60 * 60 * 1000);
  return dueDate.toISOString().split('T')[0];
}

export function getMilestoneDate(dueDateStr: string, milestoneWeek: number) {
  const due = new Date(dueDateStr);
  const conception = new Date(due.getTime() - 280 * 24 * 60 * 60 * 1000);
  const milestoneDate = new Date(conception.getTime() + milestoneWeek * 7 * 24 * 60 * 60 * 1000);
  return milestoneDate;
}
