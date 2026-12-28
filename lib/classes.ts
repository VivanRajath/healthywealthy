import type { LucideIcon } from "lucide-react";
import {
  Brain,
  Wind,
  HeartPulse,
  Heart,
  Smile,
  Moon,
  Sun,
  Sparkles,
  Waves,
  Droplets,
  Target,
  Compass,
  PersonStanding,
  Feather,
  Zap,
} from "lucide-react";
import { img } from "./content";

/*
  Health classes: the words and photos for each class page. Live times, pauses, teachers and
  Meet links come from the admin's Google Sheet (lib/sessions.ts, lib/useTimetable.ts), and nowhere
  else: the pages never show made-up times or lengths.
*/

export type HealthClass = {
  slug: string;
  name: string;
  tagline: string;
  summary: string;
  hero: string;
  heroAlt: string;
  gallery: { src: string; alt: string }[];
  facts: { where: string; level: string; equipment: string; intensity: number };
  about: string[];
  flow: { minutes: string; title: string; text: string }[];
  benefits: { icon: LucideIcon; title: string; text: string }[];
  goodFor: string[];
  note?: string;
};

export const classes: HealthClass[] = [
  {
    slug: "yoga",
    name: "Yoga",
    tagline: "Strength, balance and calm, one breath at a time.",
    summary: "A steady morning flow that builds strength and mobility and leaves your mind quieter than it found it.",
    hero: img("1575052814086-f385e2e2ad1b"),
    heroAlt: "A woman holding a yoga pose on a mat in a bright room",
    gallery: [
      { src: img("1588286840104-8957b019727f", 1400), alt: "A group holding a warrior pose together in a studio" },
      { src: img("1545389336-cf090694435e", 1400), alt: "A person in tree pose on a misty mountain" },
      { src: img("1544367567-0f2fcb009e0b", 1400), alt: "A yoga pose silhouetted against the sea at dusk" },
    ],
    facts: { where: "Live on Google Meet", level: "All levels", equipment: "A mat", intensity: 2 },
    about: [
      "Every session moves through the same shape: arrive and breathe, warm the spine, build heat with standing poses, then slow right down. The coach offers an easier and a harder option for every pose, so beginners and regulars share the same class.",
      "Over a few weeks you will notice it first in small places. Getting out of bed, carrying the shopping, sitting at a desk all afternoon. That is the 1% at work.",
    ],
    flow: [
      { minutes: "3 min", title: "Arrive and breathe", text: "Settle in, check in with your body, slow breathing to start." },
      { minutes: "6 min", title: "Warm up", text: "Spine rolls, sun salutations and gentle mobility." },
      { minutes: "14 min", title: "Main flow", text: "Standing poses, balance and strength, building gently." },
      { minutes: "5 min", title: "Cool down", text: "Hips, hamstrings and twists to release the work." },
      { minutes: "2 min", title: "Rest", text: "A quiet moment before meditation begins." },
    ],
    benefits: [
      { icon: PersonStanding, title: "Better posture", text: "A stronger back and core make long days at a desk easier." },
      { icon: Feather, title: "Mobility", text: "Hips, shoulders and spine that move freely again." },
      { icon: Brain, title: "Calmer mind", text: "Breath-led movement brings your stress down before the day starts." },
      { icon: Moon, title: "Better sleep", text: "Members often say they sleep more deeply within a few weeks." },
    ],
    goodFor: ["Complete beginners", "Desk workers with stiff backs", "Runners and lifters who need mobility", "Anyone who wants a calmer start to the day"],
  },
  {
    slug: "meditation",
    name: "Meditation",
    tagline: "Fifteen minutes that make the rest of the day easier.",
    summary: "Guided meditation and breathwork to steady your attention and quieten a busy mind. No experience needed.",
    hero: img("1508672019048-805c876b67e2"),
    heroAlt: "A person meditating at the end of a wooden dock on a still mountain lake",
    gallery: [
      { src: img("1510894347713-fc3ed6fdf539", 1400), alt: "A woman meditating on a mat at home" },
      { src: img("1506126613408-eca07ce68773", 1400), alt: "A person meditating on a wooden deck in morning light" },
      { src: img("1552196563-55cd4e45efb3", 1400), alt: "A woman sitting cross-legged on a mat in a quiet studio" },
    ],
    facts: { where: "Live on Google Meet", level: "All levels", equipment: "A cushion or chair", intensity: 1 },
    about: [
      "Each session pairs one breathing technique with one guided practice: body scan, focused attention or loving kindness. The coach talks you through every minute, so there is nothing to get right.",
      "It follows straight on from yoga every morning at 6:00, while the body is warm and the mind is already slowing down.",
    ],
    flow: [
      { minutes: "2 min", title: "Settle", text: "Find a comfortable seat and let the day go for a moment." },
      { minutes: "4 min", title: "Breathwork", text: "A simple, timed breathing pattern to slow the body down." },
      { minutes: "7 min", title: "Guided practice", text: "Body scan or focused attention." },
      { minutes: "2 min", title: "Close", text: "A short pause to carry into the rest of the day." },
    ],
    benefits: [
      { icon: Brain, title: "Focus", text: "Training attention makes it easier to stay with one task." },
      { icon: Wind, title: "Less stress", text: "Slow breathing calms the body's stress response." },
      { icon: Moon, title: "Better sleep", text: "A calmer mind in the morning often means an easier night." },
      { icon: Sparkles, title: "Clarity", text: "A pause that helps you respond rather than react." },
    ],
    goodFor: ["Busy minds and racing thoughts", "Anyone struggling to switch off at night", "Complete beginners", "Following straight on from yoga"],
  },
  {
    slug: "gratitude",
    name: "Gratitude",
    tagline: "Notice what is already going well.",
    summary: "Fifteen quiet minutes to name the people and moments you are thankful for, before the day gets busy.",
    hero: img("1484480974693-6ca0a78fb36b"),
    heroAlt: "A hand writing a list in an open notebook",
    gallery: [
      { src: img("1455390582262-044cdead277a", 1400), alt: "A fountain pen writing on lined paper" },
      { src: img("1517842645767-c639042777db", 1400), alt: "An open notebook with a pen and glasses on a desk" },
      { src: img("1470252649378-9c29740c9fa8", 1400), alt: "The sun rising over a misty field" },
    ],
    facts: { where: "Live on Google Meet", level: "All levels", equipment: "A notebook and pen", intensity: 1 },
    about: [
      "The coach guides you through a short reflection: three things from yesterday you are thankful for, one person you appreciate, and one thing you are looking forward to today. You can write them down or simply think them through.",
      "It takes a few minutes, and it changes where your attention goes for the rest of the morning.",
    ],
    flow: [
      { minutes: "2 min", title: "Settle", text: "A few slow breaths to arrive." },
      { minutes: "8 min", title: "Guided reflection", text: "Naming what you are thankful for, small and large." },
      { minutes: "5 min", title: "Carry it forward", text: "One person to thank and one thing to look forward to today." },
    ],
    benefits: [
      { icon: Smile, title: "Brighter mood", text: "Starting with what went well sets a lighter tone for the day." },
      { icon: Heart, title: "Closer relationships", text: "Noticing the people who help you makes it easier to tell them." },
      { icon: Sun, title: "Positive start", text: "A calm, hopeful first thought before the phone and the news." },
      { icon: Brain, title: "Perspective", text: "Small problems feel smaller next to what is going right." },
    ],
    goodFor: ["Anyone who wakes up already worrying", "Building a journaling habit", "Complete beginners", "Pairing with meditation"],
  },
  {
    slug: "hooponopono",
    name: "Ho'oponopono",
    tagline: "I'm sorry. Please forgive me. Thank you. I love you.",
    summary: "A Hawaiian practice of forgiveness and letting go, built around four simple phrases repeated with intention.",
    hero: img("1544027993-37dbfe43562a"),
    heroAlt: "Two hands reaching towards each other between grey walls",
    gallery: [
      { src: img("1518199266791-5375a83190b7", 1400), alt: "Soft heart-shaped lights out of focus" },
      { src: img("1502139214982-d0ad755818d8", 1400), alt: "The word breathe in neon on a wall of leaves" },
      { src: img("1506126613408-eca07ce68773", 1400), alt: "A person sitting quietly on a wooden deck in morning light" },
    ],
    facts: { where: "Live on Google Meet", level: "All levels", equipment: "A quiet place to sit", intensity: 1 },
    about: [
      "Ho'oponopono comes from Hawaii and means, roughly, to make things right. The practice is to bring a person, a memory or a situation to mind and repeat four phrases: I'm sorry, please forgive me, thank you, I love you.",
      "The coach guides you through it step by step, so there is nothing to learn beforehand. Many people find it helps them let go of old resentment and start the day lighter.",
    ],
    flow: [
      { minutes: "2 min", title: "Settle", text: "Sit comfortably and slow the breath down." },
      { minutes: "3 min", title: "Bring it to mind", text: "Choose a person, memory or situation to work with." },
      { minutes: "8 min", title: "The four phrases", text: "Repeating them slowly, with the coach guiding the pace." },
      { minutes: "2 min", title: "Release", text: "A few quiet breaths to let it go." },
    ],
    benefits: [
      { icon: Feather, title: "Letting go", text: "A simple way to put down what you have been carrying." },
      { icon: Heart, title: "Forgiveness", text: "For others and for yourself, at your own pace." },
      { icon: Wind, title: "Calm", text: "Slow repetition and breathing settle a busy mind." },
      { icon: Sparkles, title: "A lighter start", text: "Beginning the day without yesterday's weight." },
    ],
    goodFor: ["Holding on to old arguments or regrets", "Anyone new to mindfulness", "People who find silent meditation hard", "Pairing with gratitude"],
  },
  {
    slug: "visualization",
    name: "Visualization",
    tagline: "See the day, and the goal, before you live it.",
    summary: "A guided practice that has you picture your goals and your day clearly, so you start with direction.",
    hero: img("1519681393784-d120267933ba"),
    heroAlt: "Snowy mountains under a starry night sky",
    gallery: [
      { src: img("1506905925346-21bda4d32df4", 1400), alt: "Mountain peaks rising above a sea of clouds at dawn" },
      { src: img("1500530855697-b586d89ba3ee", 1400), alt: "A road running between red rock towards a mountain" },
      { src: img("1490750967868-88aa4486c946", 1400), alt: "Orange flowers under a clear blue sky" },
    ],
    facts: { where: "Live on Google Meet", level: "All levels", equipment: "A quiet place to sit", intensity: 1 },
    about: [
      "With eyes closed, the coach walks you through picturing one goal as already done: where you are, what you see, how it feels. Then you picture today going well, step by step.",
      "It is a short practice that helps you start the morning clear about what matters, instead of reacting to whatever comes first.",
    ],
    flow: [
      { minutes: "2 min", title: "Settle", text: "Close your eyes and slow the breath." },
      { minutes: "7 min", title: "Your goal", text: "Picturing one goal in clear, specific detail." },
      { minutes: "4 min", title: "Your day", text: "Walking through today going the way you want it to." },
      { minutes: "2 min", title: "One step", text: "Choosing one action to take today." },
    ],
    benefits: [
      { icon: Target, title: "Clear goals", text: "Knowing exactly what you are working towards." },
      { icon: Compass, title: "Direction", text: "Starting the day with a plan instead of a to-do pile." },
      { icon: Brain, title: "Focus", text: "Attention on what matters, not on what is loudest." },
      { icon: Zap, title: "Motivation", text: "A clear picture of the result makes the first step easier." },
    ],
    goodFor: ["Working towards a big goal", "Mornings that feel scattered", "Students and professionals", "Pairing with gratitude"],
  },
  {
    slug: "water-therapy",
    name: "Water therapy",
    tagline: "Start the day with water, before anything else.",
    summary: "A simple morning habit of drinking water slowly on waking, guided and done together.",
    hero: img("1548839140-29a749e1cf4d"),
    heroAlt: "Water pouring into a clear glass",
    gallery: [
      { src: img("1559839914-17aae19cec71", 1400), alt: "A glass bottle of water and a glass on a white table" },
      { src: img("1523362628745-0c100150b504", 1400), alt: "A bottle of water on a table by a window" },
      { src: img("1471922694854-ff1b63b20054", 1400), alt: "Waves on a beach under a bright morning sky" },
    ],
    facts: { where: "Live on Google Meet", level: "All levels", equipment: "A glass of water at room temperature", intensity: 1 },
    about: [
      "Water therapy is the habit of drinking water before tea, coffee or breakfast. The coach takes you through it at an easy pace, with slow breathing between glasses, so it becomes something you look forward to rather than a chore.",
      "Keep to an amount that is comfortable for you. If you have a kidney or heart condition, or have been told to limit fluids, check with your doctor first.",
    ],
    flow: [
      { minutes: "2 min", title: "Ready", text: "Water at room temperature, sitting comfortably." },
      { minutes: "8 min", title: "Slow sips", text: "Drinking slowly, with breathing between glasses." },
      { minutes: "5 min", title: "Gentle movement", text: "Light stretches to finish." },
    ],
    benefits: [
      { icon: Droplets, title: "Hydration", text: "Replacing the water your body uses overnight." },
      { icon: Sun, title: "Wake up", text: "A gentle, clear-headed start without reaching for the phone." },
      { icon: Waves, title: "A steady habit", text: "One simple thing done every morning, without fail." },
      { icon: HeartPulse, title: "Feel fresh", text: "Many people find they feel more alert after a glass of water." },
    ],
    goodFor: ["Anyone who forgets to drink water", "Building a simple morning habit", "Complete beginners", "Pairing with yoga"],
    note: "Drink only as much as is comfortable. Check with your doctor first if you have been told to limit fluids.",
  },
];

export const getClass = (slug: string) => classes.find((c) => c.slug === slug);
