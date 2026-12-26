// Written for Wonders. Six more topics, in the same shape as the first two.
import type { Topic } from "./topics.ts";

export const moreTopics: Topic[] = [
  {
    id: "home", icon: "house", title: { uz: "Uy va oila", ru: "Дом и семья", en: "Home and family" },
    words: [
      { en: "roof", uz: "tom", ru: "крыша", icon: "🏠" }, { en: "key", uz: "kalit", ru: "ключ", icon: "🔑" },
      { en: "garden", uz: "bog'", ru: "сад", icon: "🌷" }, { en: "neighbour", uz: "qo'shni", ru: "сосед", icon: "houses" },
      { en: "grandmother", uz: "buvi", ru: "бабушка", icon: "grandmother" }, { en: "sofa", uz: "divan", ru: "диван", icon: "🛋️" },
      { en: "candle", uz: "sham", ru: "свеча", icon: "🕯️" }, { en: "broom", uz: "supurgi", ru: "веник", icon: "🧹" },
    ],
    listening: {
      title: "Moving day",
      script: "Hi Kamol, it's Nargiza. We finally have the key to the new flat. It is on the third floor, and there is no lift, so please bring strong friends. The kitchen is small, but the balcony is wide and gets the sun until evening. The only problem is the sofa. It did not fit through the door, so we left it with a neighbour. Come on Sunday for lunch. My grandmother is making soup for everybody.",
      gaps: [
        { before: "The flat is on the", answer: "third", after: "floor." }, { before: "The kitchen is", answer: "small", after: "." },
        { before: "The", answer: "sofa", after: "did not fit through the door." }, { before: "Kamol is invited on", answer: "Sunday", after: "." },
        { before: "Grandmother is making", answer: "soup", after: "." },
      ],
    },
    reading: {
      title: "Three generations, one yard",
      text: [
        "In Rustam's street many houses are built around a yard. Grandparents take the warm rooms on the south side, parents sleep near the gate, and children sleep wherever the stories are being told.",
        "Living this way is not always peaceful. Everyone has an opinion about how rice should be cooked, and a private phone call usually means a walk to the end of the road.",
        "Still, when Rustam broke his leg last spring, nobody had to be asked for help. One person brought tea, another brought homework, and his grandfather brought a chessboard and refused to let him win.",
      ],
      questions: [
        { ask: "Where do the grandparents sleep?", options: ["Near the gate", "On the south side", "At the end of the road"], correct: 1 },
        { ask: "What is difficult in such a house?", options: ["Having privacy", "Finding food", "Keeping warm"], correct: 0 },
        { ask: "What did the grandfather bring?", options: ["Tea", "Homework", "A chessboard"], correct: 2 },
      ],
    },
    speaking: [
      { question: "What is your favourite room at home?", answer: "It has to be the kitchen. It's the warmest room, and somebody is always there to talk to. I even do my homework at the kitchen table." },
      { question: "Describe a person in your family you admire.", answer: "I admire my aunt. She raised three children and learned to drive at fifty. When she failed the test the first time, she laughed and booked another one the same day." },
    ],
    essay: {
      task: "In some countries young adults live with their parents until marriage, while in others they leave at eighteen. Which is better?",
      text: [
        "The age at which people leave home says a lot about a culture, but it also depends on rent, work and family size. Neither habit is right for everyone.",
        "Staying at home saves money and keeps generations close. A young worker who pays no rent can study longer, and older relatives are less likely to be lonely.",
        "Leaving early, however, teaches lessons that are hard to learn in a parent's house. Paying a bill late once is often enough to make a person careful for life.",
        "In my opinion the best moment to leave is when a person can support themselves, whether that happens at eighteen or at twenty-eight.",
      ],
    },
  },
  {
    id: "health", icon: "first-aid", title: { uz: "Salomatlik", ru: "Здоровье", en: "Health" },
    words: [
      { en: "medicine", uz: "dori", ru: "лекарство", icon: "💊" }, { en: "bandage", uz: "bint", ru: "бинт", icon: "🩹" },
      { en: "tooth", uz: "tish", ru: "зуб", icon: "🦷" }, { en: "sleep", uz: "uyqu", ru: "сон", icon: "moon" },
      { en: "fever", uz: "isitma", ru: "жар", icon: "thermometer" }, { en: "exercise", uz: "jismoniy mashq", ru: "упражнение", icon: "barbell" },
      { en: "heart", uz: "yurak", ru: "сердце", icon: "❤️" }, { en: "nurse", uz: "hamshira", ru: "медсестра", icon: "nurse" },
    ],
    listening: {
      title: "At the clinic",
      script: "Good afternoon, Mister Karimov. Please sit down. You say the cough started five days ago, and it is worse at night. Your heart sounds fine, and you have no fever. I think the problem is the dust in your workshop. Wear a mask when you cut wood, and drink warm water during the day. Take this medicine twice a day after food. If you still cough next Tuesday, come back and we will take a picture of your chest.",
      gaps: [
        { before: "The cough started", answer: "five", after: "days ago." }, { before: "It is worse at", answer: "night", after: "." },
        { before: "The doctor blames the", answer: "dust", after: "in the workshop." }, { before: "The medicine is taken after", answer: "food", after: "." },
        { before: "If needed, he should return on", answer: "Tuesday", after: "." },
      ],
    },
    reading: {
      title: "The cheapest medicine",
      text: [
        "Ask ten people how to become healthier and most will talk about food or sport. Few mention the thing we do every night, although poor sleep makes both of the others harder.",
        "A tired person feels hungrier, moves less and loses patience sooner. The effect is easy to miss, because after a week of short nights being tired begins to feel normal.",
        "The advice is simple and free: go to bed at the same time, keep the room dark and cool, and leave the phone in another room. The hard part is doing it on a Friday.",
      ],
      questions: [
        { ask: "What do most people forget to mention?", options: ["Food", "Sleep", "Sport"], correct: 1 },
        { ask: "Why is the effect easy to miss?", options: ["Tiredness starts to feel normal", "It is very rare", "Doctors hide it"], correct: 0 },
        { ask: "What should be left in another room?", options: ["The lamp", "The clock", "The phone"], correct: 2 },
      ],
    },
    speaking: [
      { question: "How do you stay healthy?", answer: "I walk to work instead of taking the bus, which gives me about forty minutes a day. I'm less careful about food, to be honest, especially in the evening." },
      { question: "Describe a time when you were ill.", answer: "Two years ago I caught flu just before an exam. I slept for three days, and my mother kept bringing me lemon tea. In the end I took the exam a month later and did better than I expected." },
    ],
    essay: {
      task: "Should governments tax sugary drinks to improve public health?",
      text: [
        "Sweet drinks are cheap, and the illnesses linked to them are not. For this reason some countries have added a small tax to every bottle.",
        "Supporters say that price changes habits. When a drink costs a little more, some families buy water instead, and producers may reduce the sugar to avoid paying.",
        "Critics reply that the tax hurts poorer families most and that people should choose for themselves. This is a fair point, especially where clean water is hard to find.",
        "I support the tax on one condition: the money should pay for school meals and drinking water, so that the healthy choice also becomes the easy one.",
      ],
    },
  },
  {
    id: "learning", icon: "graduation-cap", title: { uz: "O'qish va maktab", ru: "Учёба и школа", en: "School and learning" },
    words: [
      { en: "notebook", uz: "daftar", ru: "тетрадь", icon: "📓" }, { en: "pencil", uz: "qalam", ru: "карандаш", icon: "✏️" },
      { en: "library", uz: "kutubxona", ru: "библиотека", icon: "📚" }, { en: "exam", uz: "imtihon", ru: "экзамен", icon: "📝" },
      { en: "ruler", uz: "chizg'ich", ru: "линейка", icon: "📏" }, { en: "teacher", uz: "o'qituvchi", ru: "учитель", icon: "teacher" },
      { en: "backpack", uz: "ryukzak", ru: "рюкзак", icon: "🎒" }, { en: "bell", uz: "qo'ng'iroq", ru: "звонок", icon: "🔔" },
    ],
    listening: {
      title: "Rules of the library",
      script: "Welcome to the city library. Before you start, here are a few simple rules. You may take home four books at a time and keep them for three weeks. If somebody else is waiting for your book, we will send you a message. Food is not allowed, but water is fine. The quiet room is on the second floor, next to the maps. On Saturday we close early, at two o'clock. If you lose your card, tell us at once. A new one is free.",
      gaps: [
        { before: "You may borrow", answer: "four", after: "books at a time." }, { before: "You can keep them for three", answer: "weeks", after: "." },
        { before: "You may bring", answer: "water", after: "but no food." }, { before: "The quiet room is next to the", answer: "maps", after: "." },
        { before: "The library closes early on", answer: "Saturday", after: "." },
      ],
    },
    reading: {
      title: "Learning to forget",
      text: [
        "Students often feel guilty about forgetting, yet forgetting is part of how memory works. The brain keeps what it meets again and lets the rest go.",
        "This explains why reading a page five times in one evening helps so little. The words feel familiar, and we mistake that feeling for knowledge.",
        "A better method is to close the book and try to remember, first after a day, then after a few days, then after two weeks. Each effort is slightly uncomfortable, and that small discomfort is what makes the memory last.",
      ],
      questions: [
        { ask: "What does the brain keep?", options: ["Whatever is read last", "What it meets again", "Only pictures"], correct: 1 },
        { ask: "Why does reading a page many times in one evening mislead us?", options: ["The words feel familiar", "The text changes", "We read too fast"], correct: 0 },
        { ask: "What makes a memory last?", options: ["Long evenings", "A quiet room", "The effort to remember"], correct: 2 },
      ],
    },
    speaking: [
      { question: "What subject did you enjoy most at school?", answer: "I enjoyed geography, mostly because of the teacher. He used to hide the map and ask us to draw it from memory. We were terrible at it, but we never forgot the rivers." },
      { question: "Describe a skill you would like to learn.", answer: "I'd like to learn to play the dutar. My grandfather played it at weddings, and we still have his instrument on the wall. I would probably need a patient teacher, since I've never read music." },
    ],
    essay: {
      task: "Some people say that homework should be banned in primary schools. Do you agree?",
      text: [
        "Homework for young children is one of those topics on which every parent has a firm opinion. I agree that much of it could disappear, but I would not ban it.",
        "Long written tasks help small children very little. After a day at school they are tired, and the work often ends up being done by a parent.",
        "Reading at home is different. Fifteen minutes with a book builds vocabulary, and it gives a family a calm moment together.",
        "Schools should therefore stop giving worksheets to the youngest pupils and ask for one thing only: a story before bed.",
      ],
    },
  },
  {
    id: "work", icon: "briefcase", title: { uz: "Ish va kasblar", ru: "Работа и профессии", en: "Work and jobs" },
    words: [
      { en: "farmer", uz: "dehqon", ru: "фермер", icon: "farmer" }, { en: "tailor", uz: "tikuvchi", ru: "портной", icon: "🧵" },
      { en: "salary", uz: "maosh", ru: "зарплата", icon: "💵" }, { en: "meeting", uz: "yig'ilish", ru: "собрание", icon: "users" },
      { en: "tool", uz: "asbob", ru: "инструмент", icon: "🛠️" }, { en: "office", uz: "idora", ru: "офис", icon: "🏢" },
      { en: "cook", uz: "oshpaz", ru: "повар", icon: "chef-hat" }, { en: "contract", uz: "shartnoma", ru: "договор", icon: "📄" },
    ],
    listening: {
      title: "The first day",
      script: "Hello, Madina, and welcome to the bakery. My name is Olim, and I will show you around. We start at five in the morning, so go to bed early. Your apron is behind the door. Wash your hands before you touch the dough, and again after you touch money. The big oven is very hot, so use the long gloves. We have a break at nine, and the bread for the break is free. Your salary is paid on the last day of each month. Any questions?",
      gaps: [
        { before: "Madina will work in a", answer: "bakery", after: "." }, { before: "Work begins at", answer: "five", after: "in the morning." },
        { before: "Her apron is behind the", answer: "door", after: "." }, { before: "For the oven she needs long", answer: "gloves", after: "." },
        { before: "The break is at", answer: "nine", after: "." },
      ],
    },
    reading: {
      title: "A shop the size of a wardrobe",
      text: [
        "Between a bank and a phone shop, Sobir repairs shoes in a space so narrow that customers have to stand outside. He has been there for thirty-one years.",
        "People told him to retire when cheap shoes arrived from abroad. For a while he agreed with them. Then customers began to return with boots they loved and could not replace.",
        "Now a student comes twice a week to learn the trade. Sobir makes her sew each line again until it is straight. A machine is faster, he says, but it does not look at the shoe.",
      ],
      questions: [
        { ask: "Why do customers stand outside?", options: ["The shop is closed", "The space is too narrow", "They like the sun"], correct: 1 },
        { ask: "Why did customers come back?", options: ["To repair boots they loved", "To buy cheap shoes", "To visit the bank"], correct: 0 },
        { ask: "How often does the student come?", options: ["Every day", "Once a month", "Twice a week"], correct: 2 },
      ],
    },
    speaking: [
      { question: "What job did you want to do as a child?", answer: "I wanted to drive a train. There was a railway behind our house, and the drivers used to wave at us. I gave up the idea when I found out how early they start." },
      { question: "Would you rather work alone or in a team?", answer: "It depends on the task. If I have to write something, I'd rather be alone. For anything with a deadline, though, I prefer a team, because other people notice my mistakes." },
    ],
    essay: {
      task: "More and more people work from home. Is this a positive development?",
      text: [
        "Not long ago working from home was a rare favour. Today it is part of many contracts, and I consider the change mostly positive.",
        "The clearest gain is time. Someone who used to spend two hours on a bus can now have breakfast with their children or finish a course.",
        "The danger is that work never ends. When the office is the kitchen table, it is tempting to answer one more message at midnight, and new employees may feel forgotten.",
        "These problems can be solved with fixed hours and one or two days together each week. With such limits, working from home is a real improvement.",
      ],
    },
  },
  {
    id: "nature", icon: "leaf", title: { uz: "Tabiat va ob-havo", ru: "Природа и погода", en: "Nature and weather" },
    words: [
      { en: "river", uz: "daryo", ru: "река", icon: "🏞️" }, { en: "storm", uz: "bo'ron", ru: "буря", icon: "⛈️" },
      { en: "leaf", uz: "barg", ru: "лист", icon: "🍃" }, { en: "mountain", uz: "tog'", ru: "гора", icon: "🏔️" },
      { en: "rainbow", uz: "kamalak", ru: "радуга", icon: "🌈" }, { en: "seed", uz: "urug'", ru: "семя", icon: "🌱" },
      { en: "eagle", uz: "burgut", ru: "орёл", icon: "🦅" }, { en: "drought", uz: "qurg'oqchilik", ru: "засуха", icon: "🌵" },
    ],
    listening: {
      title: "The weekend forecast",
      script: "Here is the weather for the weekend. Saturday starts with fog in the valley, so drive slowly before ten. In the afternoon the sky clears, and it will be warm, about twenty degrees. The mountain villages should expect wind in the evening. On Sunday everything changes. Heavy rain arrives from the west, and there may be a storm after lunch. Do not leave your car near the river. Monday will be cold but dry.",
      gaps: [
        { before: "On Saturday morning there is", answer: "fog", after: "in the valley." }, { before: "The afternoon will be about", answer: "twenty", after: "degrees." },
        { before: "Mountain villages will have", answer: "wind", after: "in the evening." }, { before: "Cars should not be left near the", answer: "river", after: "." },
        { before: "Monday will be cold but", answer: "dry", after: "." },
      ],
    },
    reading: {
      title: "The sea that walked away",
      text: [
        "In Moynaq old fishing boats stand on sand. Visitors take photographs of them and look around for the water, which is now many kilometres away.",
        "The Aral Sea shrank because the rivers that fed it were turned towards cotton fields. As the water left, salt and dust stayed behind, and the wind carried them over nearby villages.",
        "People have begun to plant saxaul, a tough desert tree whose roots hold the sand in place. It will not bring the sea back, but where the trees grow the air is easier to breathe.",
      ],
      questions: [
        { ask: "What stands on the sand in Moynaq?", options: ["Houses", "Fishing boats", "Cotton"], correct: 1 },
        { ask: "Why did the sea shrink?", options: ["Its rivers were used for fields", "The weather became colder", "Too many fish were caught"], correct: 0 },
        { ask: "What do the saxaul trees do?", options: ["Bring the sea back", "Feed the fish", "Hold the sand in place"], correct: 2 },
      ],
    },
    speaking: [
      { question: "What is your favourite season?", answer: "Autumn, without a doubt. The heat is over, the markets are full, and the evenings are cool enough for a long walk. I only wish it lasted longer." },
      { question: "Describe a beautiful natural place you have visited.", answer: "A few years ago we drove up to a mountain lake. The water was so clear that I could count the stones on the bottom. We planned to swim, but it was freezing, so we made tea instead." },
    ],
    essay: {
      task: "Individuals can do little to protect the environment; only governments and large companies can. To what extent do you agree?",
      text: [
        "One person who turns off a tap does not save a river. It is easy to conclude that ordinary people do not matter, but I agree with this only in part.",
        "It is true that the largest decisions are made elsewhere. A government can change how a whole region uses water, and one factory may use more electricity than a town.",
        "However, governments and companies react to people. Rules about plastic bags appeared because voters and customers asked for them, often for years.",
        "Large organisations hold the tools, then, but individuals decide when those tools are used. Neither side can do the work alone.",
      ],
    },
  },
  {
    id: "technology", icon: "desktop", title: { uz: "Texnologiya", ru: "Технологии", en: "Technology" },
    words: [
      { en: "screen", uz: "ekran", ru: "экран", icon: "🖥️" }, { en: "battery", uz: "batareya", ru: "батарея", icon: "🔋" },
      { en: "password", uz: "parol", ru: "пароль", icon: "🔒" }, { en: "keyboard", uz: "klaviatura", ru: "клавиатура", icon: "⌨️" },
      { en: "robot", uz: "robot", ru: "робот", icon: "🤖" }, { en: "satellite", uz: "sun'iy yo'ldosh", ru: "спутник", icon: "🛰️" },
      { en: "camera", uz: "kamera", ru: "камера", icon: "📷" }, { en: "charger", uz: "zaryadlagich", ru: "зарядное устройство", icon: "🔌" },
    ],
    listening: {
      title: "Help with a phone",
      script: "Thank you for calling the repair shop. I understand that your phone turns off by itself. Let us try something simple. First, check the battery in the settings. If the number is below eighty, the battery is old and we can change it in one hour. Second, remove the case, because some cases make a phone too hot. Never put a wet phone in rice. It does not help, and small pieces get inside. If you visit us, bring your charger too, and write down your password before you come.",
      gaps: [
        { before: "The phone turns", answer: "off", after: "by itself." }, { before: "A battery below", answer: "eighty", after: "is old." },
        { before: "Changing it takes one", answer: "hour", after: "." }, { before: "A wet phone should not be put in", answer: "rice", after: "." },
        { before: "The customer should also bring the", answer: "charger", after: "." },
      ],
    },
    reading: {
      title: "The village that built its own network",
      text: [
        "For years the phone companies gave the same answer: the village was too small and the hills were too high. So a schoolteacher and two of her former pupils decided to do it themselves.",
        "They fixed an old antenna to the water tower and learned the rest from manuals. The first signal lasted eleven minutes. By the end of summer forty houses were connected.",
        "The money that families pay goes into a shared box. It buys spare parts and, once a year, a large cake. When the signal disappears, nobody waits for a company. Someone simply climbs the tower.",
      ],
      questions: [
        { ask: "Why did the companies refuse?", options: ["The village had no school", "It was small, and the hills were high", "Nobody had a phone"], correct: 1 },
        { ask: "Where was the antenna fixed?", options: ["To the water tower", "To the school", "To a hill"], correct: 0 },
        { ask: "What happens when the signal disappears?", options: ["They call a company", "They wait a year", "Someone climbs the tower"], correct: 2 },
      ],
    },
    speaking: [
      { question: "How often do you use your phone?", answer: "Far too often, I'm afraid. I use it as an alarm, a map and a camera, so it's hard to put away. Lately I've started leaving it in the hall during dinner, and I don't miss it at all." },
      { question: "Describe a useful device you own.", answer: "I have a small electronic scale in the kitchen. It cost almost nothing, and it changed the way I bake. My bread used to be different every time, and now it's the same every Sunday." },
    ],
    essay: {
      task: "Children today spend a lot of time in front of screens. Should parents set strict limits?",
      text: [
        "A screen can be a teacher, a toy or a way to stop a child from crying. Because it is all three, counting hours alone does not tell parents much.",
        "Limits are useful for small children, who cannot yet stop by themselves. Sleep, movement and conversation come first, and a clear rule protects them.",
        "With older children strict limits often fail. A teenager who is only forbidden learns to hide the phone, not to use it well.",
        "I would therefore set firm rules in the early years and slowly replace them with trust, provided that adults follow the same rules at the table.",
      ],
    },
  },
];
