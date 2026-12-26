// Written for Wonders. Listening scripts are read aloud by the browser, so every gap must be heard in the script.
import { moreTopics } from "./topics-more.ts";
export type Text3 = { uz: string; ru: string; en: string };
export type TopicWord = { en: string; uz: string; ru: string; icon: string };
export type Topic = {
  id: string; icon: string; title: Text3; words: TopicWord[];
  listening: { title: string; script: string; gaps: { before: string; answer: string; after: string }[] };
  reading: { title: string; text: string[]; questions: { ask: string; options: string[]; correct: number }[] };
  speaking: { question: string; answer: string }[];
  essay: { task: string; text: string[] };
};

export const topics: Topic[] = [
  {
    id: "market", icon: "basket", title: { uz: "Bozor va taom", ru: "Рынок и еда", en: "Market and food" },
    words: [
      { en: "stall", uz: "rasta", ru: "прилавок", icon: "🏪" }, { en: "melon", uz: "qovun", ru: "дыня", icon: "🍈" },
      { en: "spice", uz: "ziravor", ru: "специя", icon: "🌶️" }, { en: "scales", uz: "tarozi", ru: "весы", icon: "⚖️" },
      { en: "ripe", uz: "pishgan", ru: "спелый", icon: "🍑" }, { en: "bargain", uz: "savdolashmoq", ru: "торговаться", icon: "handshake" },
      { en: "dough", uz: "xamir", ru: "тесто", icon: "🥣" }, { en: "honey", uz: "asal", ru: "мёд", icon: "🍯" },
    ],
    listening: {
      title: "A morning at the stall",
      script: "Good morning, everyone. My name is Dilnoza and I sell fruit at the old market. I open my stall at six, before the sun is up. The first thing I do is clean the scales, because customers trust a clean stall. In summer most people ask for melons. To choose a ripe one, smell it near the stem. If it smells like honey, buy it. My brother helps me on Friday, since that is our busiest day.",
      gaps: [
        { before: "Dilnoza sells", answer: "fruit", after: "at the old market." }, { before: "She opens at", answer: "six", after: "in the morning." },
        { before: "First she cleans the", answer: "scales", after: "." }, { before: "A ripe melon smells like", answer: "honey", after: "." },
        { before: "Her busiest day is", answer: "Friday", after: "." },
      ],
    },
    reading: {
      title: "Why markets still matter",
      text: [
        "Supermarkets are quick, yet open-air markets are far from finished. In many towns they are the one place where a shopper can ask the grower how a tomato was watered or when a cheese was made.",
        "Markets also waste less. A seller who sees that peaches are getting soft can lower the price by noon, while a large shop often throws the same fruit away because it no longer looks perfect.",
        "There is a social side as well. Regular customers are greeted by name, and older people say that a short talk at a stall can be the warmest part of their day.",
      ],
      questions: [
        { ask: "What can shoppers do at a market that is hard elsewhere?", options: ["Pay by card", "Talk to the grower", "Shop at night"], correct: 1 },
        { ask: "Why do large shops throw soft fruit away?", options: ["It does not look perfect", "It is too cheap", "It is unsafe"], correct: 0 },
        { ask: "What do older people value?", options: ["Lower prices", "Free delivery", "A short talk"], correct: 2 },
      ],
    },
    speaking: [
      { question: "Do you prefer markets or supermarkets?", answer: "I'd choose a market most of the time. The fruit is fresher, and I enjoy bargaining a little. I only go to a supermarket when I'm in a hurry." },
      { question: "Describe a meal you cooked for other people.", answer: "Last winter I made noodle soup for my cousins. I rolled the dough myself, so it took all afternoon. The noodles came out uneven, but nobody complained, and there was nothing left in the pot." },
    ],
    essay: {
      task: "Some people think cities should protect open-air markets. Others believe the land should be used for housing. What is your view?",
      text: [
        "Growing cities need homes, and a market can look like an easy place to build them. I believe, however, that markets give a city more than the land they stand on.",
        "To begin with, they support small producers. A family with a few fruit trees cannot supply a supermarket chain, but it can rent a stall for a morning. If the market closes, that income disappears.",
        "Housing is certainly urgent, and I accept that a half-empty market may be too large. In that case part of the site could become flats while the busiest rows remain.",
        "In short, cities should make room for both, because a neighbourhood needs places to meet as well as places to sleep.",
      ],
    },
  },
  {
    id: "journeys", icon: "airplane", title: { uz: "Sayohat", ru: "Путешествия", en: "Journeys" },
    words: [
      { en: "luggage", uz: "yuk, bagaj", ru: "багаж", icon: "🧳" }, { en: "platform", uz: "perron", ru: "платформа", icon: "🚉" },
      { en: "delay", uz: "kechikish", ru: "задержка", icon: "⏳" }, { en: "map", uz: "xarita", ru: "карта", icon: "🗺️" },
      { en: "border", uz: "chegara", ru: "граница", icon: "🛂" }, { en: "guide", uz: "yo'lboshlovchi", ru: "гид", icon: "🚩" },
      { en: "desert", uz: "cho'l", ru: "пустыня", icon: "🏜️" }, { en: "bridge", uz: "ko'prik", ru: "мост", icon: "🌉" },
    ],
    listening: {
      title: "A message from the station",
      script: "Attention, passengers for the eastern line. The nine fifteen train has a delay of twenty minutes because of snow near the bridge. It will now leave from platform four, not platform two. Please keep your luggage with you. Hot tea is free in the waiting room for anyone with a ticket for this train. Thank you for your patience.",
      gaps: [
        { before: "The delay is", answer: "twenty", after: "minutes." }, { before: "The reason is", answer: "snow", after: "near the bridge." },
        { before: "The train leaves from platform", answer: "four", after: "." }, { before: "Passengers should keep their", answer: "luggage", after: "with them." },
        { before: "In the waiting room", answer: "tea", after: "is free." },
      ],
    },
    reading: {
      title: "The slow way across",
      text: [
        "Aziza had two weeks and a cheap flight in her basket when she closed the page and bought a train ticket instead. The trip would take three days rather than five hours.",
        "On the first evening the desert turned from yellow to violet, and strangers in her carriage began to share bread. By the second day she knew who was visiting a new grandson and who was going home for good.",
        "She arrived tired, with sand in her shoes. A plane, she wrote later, takes you to a place, but a train shows you how far away it is.",
      ],
      questions: [
        { ask: "What did Aziza decide not to buy?", options: ["A train ticket", "A flight", "A map"], correct: 1 },
        { ask: "What did people in the carriage share?", options: ["Bread", "Maps", "Blankets"], correct: 0 },
        { ask: "What did the train help her understand?", options: ["The price", "The timetable", "The distance"], correct: 2 },
      ],
    },
    speaking: [
      { question: "Do you like travelling by train?", answer: "Yes, very much. You can walk around, look out of the window and talk to people. The only thing I don't like is waiting on a cold platform." },
      { question: "Describe a place you would like to see.", answer: "I'd love to see Petra in Jordan. I once saw a photo of it at sunrise, and the rock looked pink. I would go with my sister, because she reads maps far better than I do." },
    ],
    essay: {
      task: "Tourism brings money to historic places but can also damage them. Do the advantages outweigh the disadvantages?",
      text: [
        "Every year more people want to stand in front of the same famous walls. This brings real income, though it also wears those walls down.",
        "The main benefit is that visitors pay for care. Ticket sales can fund repairs, train local guides and give young people a reason to stay in their town.",
        "On the other hand, crowds leave marks. Old steps become smooth, and rents rise until residents move out. These problems grow quickly when nobody limits numbers.",
        "I would say the advantages are greater, but only where daily tickets are limited and part of the money stays with the people who live there.",
      ],
    },
  },
  ...moreTopics,
];
