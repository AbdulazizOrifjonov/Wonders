// The tasks of the level test (lib/level.ts draws thirty of them). Written for Wonders. They are in English for everybody: only what is said about them is translated.
/** `rule`: the page of the grammar that explains it. The right option always stands first here; the test mixes them. */
type Base = { id: string; rule?: string };
export type Task = Base & (
  | { kind: "pick" | "near"; /** ___ is the gap, **word** the word that is asked about */ text: string; options: readonly string[] }
  | { kind: "read"; text: string; ask: string; options: readonly string[] }
  | { kind: "gap"; text: string; answers: readonly string[] }
  | { kind: "order"; words: readonly string[]; /** . or ? */ end: string }
  | { kind: "wrong"; parts: readonly string[]; /** which part is wrong, and how it should be */ bad: number; fix: string });
export type Kind = Task["kind"];
/** What is to be done, as English tests say it. The learner's own language stands below it (do_pick and so on in lib/ui-more.ts). */
export const DO: Record<Kind, string> = { pick: "Select the correct option", gap: "Fill in the gap", order: "Put the words in the right order", wrong: "Find the mistake", near: "Choose the closest meaning", read: "Read the text and answer" };

/** Ten for each level: four to pick, two gaps, and two of each of two other kinds. Half of every kind goes into one test. */
export const TASKS: Record<"A1" | "A2" | "B1" | "B2" | "C1" | "C2", readonly Task[]> = {
  A1: [
    { id: "a1-1", kind: "pick", rule: "to-be", text: "My sister ___ a doctor.", options: ["is", "are", "am", "be"] },
    { id: "a1-2", kind: "pick", rule: "questions", text: "___ you like music?", options: ["Do", "Does", "Are", "Is"] },
    { id: "a1-3", kind: "pick", rule: "there-is", text: "There ___ two cats in the garden.", options: ["are", "is", "am", "be"] },
    { id: "a1-4", kind: "pick", rule: "possessive", text: "This is my brother. ___ name is Tom.", options: ["His", "He", "Him", "Her"] },
    { id: "a1-5", kind: "gap", rule: "present-simple", text: "She ___ (go) to school every day.", answers: ["goes"] },
    { id: "a1-6", kind: "gap", rule: "plurals", text: "I have one dog and two ___ (cat).", answers: ["cats"] },
    { id: "a1-7", kind: "order", rule: "questions", words: ["Where", "do", "you", "live"], end: "?" },
    { id: "a1-8", kind: "order", rule: "present-simple", words: ["I", "don't", "like", "cold", "tea"], end: "." },
    { id: "a1-9", kind: "read", text: "Anna gets up at seven. She has breakfast and goes to work by bus. She comes home at six.", ask: "How does Anna go to work?", options: ["By bus", "By car", "By train", "On foot"] },
    { id: "a1-10", kind: "read", text: "Hi! I'm Ben. I'm from Canada, but I live in London now. I have two brothers and no sisters.", ask: "Where does Ben live now?", options: ["In London", "In Canada", "In Paris", "In New York"] },
  ],
  A2: [
    { id: "a2-1", kind: "pick", rule: "past-simple", text: "We ___ a great film last night.", options: ["watched", "watch", "have watched", "are watching"] },
    { id: "a2-2", kind: "pick", rule: "comparison", text: "My car is ___ than yours.", options: ["faster", "fast", "fastest", "more fast"] },
    { id: "a2-3", kind: "pick", rule: "present-continuous", text: "Take an umbrella. It ___ right now.", options: ["is raining", "rains", "rained", "rain"] },
    { id: "a2-4", kind: "pick", rule: "quantity", text: "There isn't ___ milk in the fridge.", options: ["any", "some", "many", "a"] },
    { id: "a2-5", kind: "gap", rule: "past-simple", text: "Yesterday I ___ (buy) a new jacket.", answers: ["bought"] },
    { id: "a2-6", kind: "gap", rule: "comparison", text: "Everest is the ___ (high) mountain in the world.", answers: ["highest"] },
    { id: "a2-7", kind: "order", rule: "present-perfect", words: ["Have", "you", "ever", "been", "to", "Italy"], end: "?" },
    { id: "a2-8", kind: "order", rule: "going-to", words: ["She", "is", "going", "to", "visit", "her", "grandmother"], end: "." },
    { id: "a2-9", kind: "wrong", rule: "time-prepositions", parts: ["I usually", "drink coffee", "at the morning", "with my sister."], bad: 2, fix: "in the morning" },
    { id: "a2-10", kind: "wrong", rule: "past-simple", parts: ["He", "didn't went", "to work", "on Monday."], bad: 1, fix: "didn't go" },
  ],
  B1: [
    { id: "b1-1", kind: "pick", rule: "first-conditional", text: "If it rains tomorrow, we ___ at home.", options: ["will stay", "stayed", "would stay", "have stayed"] },
    { id: "b1-2", kind: "pick", rule: "present-perfect", text: "I ___ in this town since 2019.", options: ["have lived", "live", "am living", "lived"] },
    { id: "b1-3", kind: "pick", rule: "passive", text: "This bridge ___ in 1890.", options: ["was built", "built", "is built", "has built"] },
    { id: "b1-4", kind: "pick", rule: "modals", text: "You ___ smoke here. It is not allowed.", options: ["mustn't", "don't have to", "needn't", "might not"] },
    { id: "b1-5", kind: "gap", rule: "past-continuous", text: "While I ___ (cook) dinner, the phone rang.", answers: ["was cooking"] },
    { id: "b1-6", kind: "gap", rule: "gerund", text: "She enjoys ___ (read) in bed.", answers: ["reading"] },
    { id: "b1-7", kind: "order", rule: "used-to", words: ["My", "father", "used", "to", "play", "football", "when", "he", "was", "young"], end: "." },
    { id: "b1-8", kind: "order", rule: "reported", words: ["He", "asked", "me", "where", "I", "worked"], end: "." },
    { id: "b1-9", kind: "read", text: "Tom wanted to take the 8:15 train, but he overslept and got to the station at half past eight. The next train was an hour later, so he took a taxi.", ask: "Why did Tom take a taxi?", options: ["He had missed his train", "The train was too expensive", "There were no trains that day", "He had lost his ticket"] },
    { id: "b1-10", kind: "read", text: "The library is open every day except Sunday. Members can borrow up to five books for three weeks. If you return a book late, you pay a small fine for each day.", ask: "What happens if you keep a book for four weeks?", options: ["You have to pay", "You must buy the book", "You can't come back", "Nothing happens"] },
  ],
  B2: [
    { id: "b2-1", kind: "pick", rule: "third-conditional", text: "If I ___ about the meeting, I would have come.", options: ["had known", "knew", "would know", "have known"] },
    { id: "b2-2", kind: "pick", rule: "past-perfect", text: "By the time we arrived, the film ___.", options: ["had already started", "has already started", "already starts", "would already start"] },
    { id: "b2-3", kind: "pick", rule: "gerund", text: "I'm looking forward to ___ you next week.", options: ["seeing", "see", "be seeing", "have seen"] },
    { id: "b2-4", kind: "pick", rule: "gerund", text: "She suggested ___ a break.", options: ["taking", "to take", "to taking", "us to take"] },
    { id: "b2-5", kind: "gap", rule: "wish", text: "I wish I ___ (can) speak French, but I can't.", answers: ["could"] },
    { id: "b2-6", kind: "gap", rule: "passive", text: "The report must ___ (finish) before next Friday.", answers: ["be finished"] },
    { id: "b2-7", kind: "wrong", parts: ["Despite of the heavy rain,", "the match", "went ahead", "as planned."], bad: 0, fix: "Despite the heavy rain," },
    { id: "b2-8", kind: "wrong", parts: ["The number of", "people who work", "from home", "have increased."], bad: 3, fix: "has increased." },
    { id: "b2-9", kind: "near", text: "They had to **postpone** the meeting.", options: ["put off", "call off", "set up", "carry out"] },
    { id: "b2-10", kind: "near", text: "The results were **remarkable**.", options: ["extraordinary", "predictable", "disappointing", "similar"] },
  ],
  C1: [
    { id: "c1-1", kind: "pick", text: "Not only ___ late, but he also forgot the documents.", options: ["did he arrive", "he arrived", "he did arrive", "arrived he"] },
    { id: "c1-2", kind: "pick", text: "I'd rather you ___ anyone about this.", options: ["didn't tell", "not tell", "won't tell", "haven't told"] },
    { id: "c1-3", kind: "pick", text: "___ hard she tried, she couldn't open the door.", options: ["However", "Whatever", "Although", "Despite"] },
    { id: "c1-4", kind: "pick", text: "The project was a success, ___ largely to her efforts.", options: ["thanks", "because", "despite", "according"] },
    { id: "c1-5", kind: "gap", rule: "third-conditional", text: "Had I ___ (know) about the problem, I would have helped.", answers: ["known"] },
    { id: "c1-6", kind: "gap", text: "It's high time we ___ (leave).", answers: ["left", "were leaving"] },
    { id: "c1-7", kind: "wrong", parts: ["Hardly", "had we sat down", "than the lights", "went out."], bad: 2, fix: "when the lights" },
    { id: "c1-8", kind: "wrong", rule: "gerund", parts: ["There is no point", "to argue", "with someone", "who won't listen."], bad: 1, fix: "in arguing" },
    { id: "c1-9", kind: "near", text: "Her argument was **compelling**.", options: ["convincing", "confusing", "aggressive", "brief"] },
    { id: "c1-10", kind: "near", text: "The company has **scrapped** the plan.", options: ["abandoned", "approved", "delayed", "improved"] },
  ],
  C2: [
    { id: "c2-1", kind: "pick", text: "He was ___ to admit his mistake, so he blamed everyone else.", options: ["loath", "loathe", "loathsome", "loathing"] },
    { id: "c2-2", kind: "pick", text: "The negotiations were ___ with difficulties from the start.", options: ["fraught", "abundant", "crowded", "dense"] },
    { id: "c2-3", kind: "pick", text: "___ it not for his help, we would never finish on time.", options: ["Were", "Was", "Had", "If"] },
    { id: "c2-4", kind: "pick", text: "He has a ___ for saying the wrong thing at the wrong time.", options: ["knack", "custom", "manner", "tendency"] },
    { id: "c2-5", kind: "gap", text: "She took his silence as tantamount ___ an admission of guilt.", answers: ["to"] },
    { id: "c2-6", kind: "gap", text: "He is, to all intents and ___, the head of the company.", answers: ["purposes"] },
    { id: "c2-7", kind: "near", text: "The review was **scathing**.", options: ["severely critical", "deeply moving", "rather long", "very funny"] },
    { id: "c2-8", kind: "near", text: "She gave a **perfunctory** nod.", options: ["quick and without interest", "warm and friendly", "slow and respectful", "nervous and shy"] },
    { id: "c2-9", kind: "read", text: "The critic called the novel “a triumph of ambition over ability”, adding that few first novels dare so much and that fewer still should.", ask: "What does the critic think of the novel?", options: ["It aims higher than the writer can reach", "It is the best first novel for years", "It is too modest in its aims", "It should have come out earlier"] },
    { id: "c2-10", kind: "read", text: "Far from settling the matter, the report merely gave each side fresh ammunition. Those who had called for reform found their case in its opening pages; their opponents found theirs in its footnotes.", ask: "What was the effect of the report?", options: ["The disagreement went on", "Both sides agreed on reform", "The opponents changed their minds", "Nobody read it to the end"] },
  ],
};
