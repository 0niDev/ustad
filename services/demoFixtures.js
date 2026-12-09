/**
 * TEMPORARY demo content. This file exists only so the UI can be reviewed
 * before the Gemini sections are wired. Every response is marked meta.demo and
 * the UI shows a "demo content" badge. Delete once M1–M3 are live.
 */

const PHOTOSYNTHESIS = {
  overview:
    'Photosynthesis is how green plants turn sunlight, water and air into food. It feeds the plant, feeds us, and puts oxygen into the air. Once you see it as a recipe with three ingredients and one source of energy, it stops feeling like a difficult word.',
  sections: [
    {
      heading: 'Leaves are tiny solar panels',
      body: 'A leaf is flat and thin so sunlight can reach every cell inside it. Inside those cells are small green parts called chloroplasts. They catch the sunlight and use its energy to start making food. Without light the whole process stops, even if the plant has water and air.',
      example:
        'Look at the maize in a field near your house. The plants standing in the sun grow taller and greener than the ones stuck in the shade of a wall.',
    },
    {
      heading: 'Water comes up, air comes in',
      body: 'Roots pull water from the soil and send it up through thin tubes in the stem. Leaves have tiny holes, called stomata, that open to take in carbon dioxide from the air. Water and carbon dioxide meet inside the leaf. This is the raw material for making food.',
      example:
        'A wet cloth wrapped around a water pot cools it as the water dries. Leaves also lose water through their tiny holes, which is why a plant wilts in the afternoon sun.',
    },
    {
      heading: 'Sugar is made, oxygen comes out',
      body: 'Using sunlight as energy, the leaf joins water and carbon dioxide to make glucose, a kind of sugar. The plant uses the sugar to grow and stores the extra as starch. Oxygen is left over and released into the air — the same oxygen we breathe.',
      example:
        'Taste a piece of sugarcane or a ripe mango. That sweetness is sugar the plant made from sunlight, water and air, not from anything in the soil.',
    },
    {
      heading: 'Why the whole village depends on it',
      body: 'Plants are the first step in almost every food chain. They turn sunlight into food that animals and people eat. They also clean the air and hold soil in place with their roots. Fewer plants means less food, less shade and more dust.',
      example:
        'The vegetables in the weekly market — spinach, tomatoes, onions — are all stored sunlight. The farmer’s work is mostly making sure the plants get light, water and healthy soil.',
    },
  ],
  takeaways: [
    'Sunlight is the energy; water and carbon dioxide are the ingredients.',
    'The leaf makes sugar for the plant and releases oxygen for us.',
    'No light, no food — shade and dust can quietly reduce a crop.',
  ],
  shortSummary:
    'Plants use sunlight to turn water and air into sugar. The sugar feeds the plant; the oxygen feeds us. Light is the fuel, so shade and dust reduce the crop.',
};

function genericLesson(topic) {
  return {
    overview: `This lesson breaks ${topic} into four small parts, with one example from village life for each.`,
    sections: [
      {
        heading: `What ${topic} is`,
        body: `${topic} is easiest to learn one small step at a time. Start with the main idea, then see how it works in something you already know. Once the first idea is clear, the rest fits around it like bricks in a wall.`,
        example: `Think of a shopkeeper learning a new price list. First he learns one price, then the pattern behind it. ${topic} works the same way.`,
      },
      {
        heading: 'Why it matters',
        body: 'This topic appears in exams, but it also appears in daily work: in a field, at a market stall, in the kitchen, or on the road. Knowing it helps you explain what you see instead of only memorising words.',
        example:
          'A farmer who understands the reason behind a rule can adapt when the weather changes. Memorising alone cannot do that.',
      },
      {
        heading: 'How it works',
        body: `Break ${topic} into its parts. Ask what goes in, what changes, and what comes out. Draw it once on paper with arrows. If you can explain the arrows to a younger cousin, you understand it.`,
        example: `When you explain a bus route to a visitor, you name the stops and the direction. Explaining ${topic} needs the same simple map.`,
      },
      {
        heading: 'Where you see it',
        body: 'Look for one real example today. Notice the details, then connect them back to the lesson. A single concrete example is worth more than ten definitions, because it gives your memory something to hold.',
        example:
          'In the weekly market, prices, weights and change all follow rules. Find the rule, and the topic stops being abstract.',
      },
    ],
    takeaways: [
      `${topic} is easier once you can name its parts and their order.`,
      'One real example from daily life beats ten definitions.',
      'If you can explain it simply, you know it.',
    ],
    shortSummary: `A short introduction to ${topic}: what it is, why it matters, how it works, and where you can see it in daily life.`,
  };
}

export function demoLesson({ topic, level, language }) {
  const isPhoto = /photosynth/i.test(topic);
  const content = isPhoto ? PHOTOSYNTHESIS : genericLesson(topic);
  return {
    version: 1,
    topic,
    level,
    // Demo content is English-only for now; the real pipeline honours `language`.
    language: 'simple_en',
    ...content,
  };
}

function question(id, text, correct, distractors, explanation, sectionRef, position) {
  const options = distractors.slice(0, 3);
  options.splice(position, 0, correct);
  return { id, question: text, options, correctIndex: position, explanation, sectionRef };
}

const PHOTO_QUIZ = [
  question(
    'q1',
    'What are the three ingredients a leaf needs to make food?',
    'Sunlight, water and carbon dioxide',
    ['Sunlight, soil and salt', 'Water, sugar and oxygen', 'Air, shade and fertiliser'],
    'Light is the energy; water and carbon dioxide are the raw materials. Soil supplies water and minerals, but not the sugar itself.',
    'Leaves are tiny solar panels',
    0,
  ),
  question(
    'q2',
    'Where does the water a leaf uses come from?',
    'From the soil, pulled up by the roots',
    ['From the air through the stomata', 'From the sun', 'From the sugar the leaf makes'],
    'Roots take water from the soil and thin tubes carry it up the stem. The stomata take in carbon dioxide, not water.',
    'Water comes up, air comes in',
    1,
  ),
  question(
    'q3',
    'What does the plant do with the sugar it makes?',
    'Uses it to grow and stores the extra as starch',
    ['Releases all of it into the air', 'Turns it back into sunlight', 'Sends it down to the roots as oxygen'],
    'Glucose feeds growth; surplus is stored as starch. Oxygen is the leftover gas released, not the sugar.',
    'Sugar is made, oxygen comes out',
    1,
  ),
  question(
    'q4',
    'Why does a plant in deep shade grow poorly even when watered?',
    'It cannot get enough light energy to make food',
    ['It has too much carbon dioxide', 'Its roots stop working at night', 'The soil is always too wet'],
    'Water alone is not enough — light is the energy source. Without enough light the leaf cannot make sugar, so growth slows.',
    'Why the whole village depends on it',
    2,
  ),
  question(
    'q5',
    'Which statement about photosynthesis and food chains is correct?',
    'Plants are the first step that turns sunlight into food',
    ['Animals make their own sugar from sunlight', 'Fungi replace plants in every food chain', 'Oxygen is only used by plants'],
    'Plants convert sunlight into food that other living things eat. Animals depend on that first step, directly or indirectly.',
    'Why the whole village depends on it',
    1,
  ),
];

function genericQuiz(topic, lesson) {
  const s = lesson.sections;
  const t = lesson.takeaways;
  return [
    question('q1', 'What is this lesson mainly about?', topic,
      ['The history of cricket', 'How to repair a bicycle tyre', 'Cooking rice without water'],
      `The lesson introduces ${topic} in four short parts.`, s[0].heading, 0),
    question('q2', "Which of these is one of the lesson's key points?", t[0],
      [t[1], t[2], 'Nothing in this lesson can be seen in daily life.'],
      'That point is stated in the takeaways at the end of the lesson.', s[0].heading, 1),
    question('q3', `Which section of the lesson covers "${s[1].heading}"?`, s[1].heading,
      [s[0].heading, s[2].heading, s[3].heading],
      'The heading names the section directly.', s[1].heading, 2),
    question('q4', 'Which example comes from this lesson?', s[2].example,
      [s[0].example, s[1].example, s[3].example],
      'Only one of these examples appears in the lesson.', s[2].heading, 3),
    question('q5', 'What should you do if you get stuck on this topic?', 'Ask the tutor a follow-up question',
      ['Memorise the whole page', 'Skip the topic forever', 'Only read the headings'],
      'The tutor can explain a weak spot and give a new example.', s[3].heading, 1),
  ];
}

export function demoQuiz({ topic, difficulty, lesson }) {
  const isPhoto = /photosynth/i.test(topic);
  const questions = isPhoto ? PHOTO_QUIZ : genericQuiz(topic, lesson);
  return { version: 1, topic, difficulty, questions };
}

function checkFromAnchor(anchor) {
  const summary = anchor?.shortSummary ?? 'The lesson summary states the main idea.';
  return {
    question: 'Which of these matches the lesson?',
    options: [
      summary,
      'A recipe for making tea without milk.',
      'A description of a cricket match.',
      'A list of bus routes in the city.',
    ],
    correctIndex: 0,
    explanation: 'The first option restates the lesson summary; the others come from unrelated topics.',
  };
}

export function demoChat({ topic, question, missedQuestion, anchor }) {
  const summary = anchor?.shortSummary ?? `This lesson introduces ${topic}.`;

  if (missedQuestion) {
    return {
      answer: `You chose "${missedQuestion.chosenOption}". The better answer is "${missedQuestion.correctOption}". ${missedQuestion.explanation} Keep the main idea in mind: ${summary} Try the quick check below — same idea, different wording.`,
      checkQuestion: checkFromAnchor(anchor),
    };
  }

  const lower = question.toLowerCase();
  let extra = 'The lesson keeps it to four parts so you can hold the whole idea in your head.';
  if (lower.includes('example')) {
    extra =
      'Here is one from daily life: a farmer checks the shade on his field before deciding where to plant. The same idea shows up in the kitchen and at the market.';
  } else if (lower.includes('exam')) {
    extra = 'For exams, remember the order of the steps and one example for each step.';
  } else if (lower.includes('why')) {
    extra =
      'It matters because it connects to work you can see around you — a field, a market stall, a kitchen.';
  }

  return {
    answer: `Good question. ${summary} ${extra} If one word is still unclear, tell me which one and I will unpack just that part.`,
    checkQuestion: checkFromAnchor(anchor),
  };
}
