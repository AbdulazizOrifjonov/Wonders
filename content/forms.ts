// Forms of English words that no rule gives, and pairs of opposites. Everything else is made by the rules in lib/forms.ts.

/** Irregular verbs: base, past simple, past participle. "a/b": both are used, the usual one first. */
export const IRREGULAR = `be was/were been
beat beat beaten
become became become
begin began begun
bend bent bent
bet bet bet
bind bound bound
bite bit bitten
bleed bled bled
blow blew blown
break broke broken
breed bred bred
bring brought brought
broadcast broadcast broadcast
build built built
burn burnt/burned burnt/burned
burst burst burst
buy bought bought
cast cast cast
catch caught caught
choose chose chosen
cling clung clung
come came come
cost cost cost
creep crept crept
cut cut cut
deal dealt dealt
dig dug dug
do did done
draw drew drawn
dream dreamt/dreamed dreamt/dreamed
drink drank drunk
drive drove driven
eat ate eaten
fall fell fallen
feed fed fed
feel felt felt
fight fought fought
find found found
flee fled fled
fly flew flown
forbid forbade forbidden
forecast forecast forecast
foresee foresaw foreseen
forget forgot forgotten
forgive forgave forgiven
freeze froze frozen
get got got/gotten
give gave given
go went gone
grind ground ground
grow grew grown
hang hung hung
have had had
hear heard heard
hide hid hidden
hit hit hit
hold held held
hurt hurt hurt
keep kept kept
kneel knelt knelt
know knew known
lay laid laid
lead led led
lean leant/leaned leant/leaned
leap leapt/leaped leapt/leaped
learn learnt/learned learnt/learned
leave left left
lend lent lent
let let let
lie lay lain
light lit lit
lose lost lost
make made made
mean meant meant
meet met met
mistake mistook mistaken
overcome overcame overcome
overtake overtook overtaken
pay paid paid
prove proved proved/proven
put put put
quit quit quit
read read read
ride rode ridden
ring rang rung
rise rose risen
run ran run
say said said
see saw seen
seek sought sought
sell sold sold
send sent sent
set set set
sew sewed sewn
shake shook shaken
shed shed shed
shine shone shone
shoot shot shot
show showed shown
shrink shrank shrunk
shut shut shut
sing sang sung
sink sank sunk
sit sat sat
sleep slept slept
slide slid slid
smell smelt/smelled smelt/smelled
speak spoke spoken
speed sped sped
spell spelt/spelled spelt/spelled
spend spent spent
spill spilt/spilled spilt/spilled
spin spun spun
spit spat spat
split split split
spoil spoilt/spoiled spoilt/spoiled
spread spread spread
spring sprang sprung
stand stood stood
steal stole stolen
stick stuck stuck
sting stung stung
stink stank stunk
strike struck struck
swear swore sworn
sweep swept swept
swell swelled swollen
swim swam swum
swing swung swung
take took taken
teach taught taught
tear tore torn
tell told told
think thought thought
throw threw thrown
understand understood understood
undertake undertook undertaken
upset upset upset
wake woke woken
wear wore worn
weave wove woven
weep wept wept
win won won
wind wound wound
withdraw withdrew withdrawn
write wrote written`.split("\n").map((line) => line.split(" ") as [base: string, past: string, participle: string]);

/** One and many. */
export const PLURALS: Record<string, string> = Object.fromEntries(`child children, man men, woman women, person people, foot feet, tooth teeth, goose geese, mouse mice, ox oxen, sheep sheep, fish fish, deer deer, aircraft aircraft, series series, species species, crisis crises, analysis analyses, basis bases, thesis theses, hypothesis hypotheses, phenomenon phenomena, criterion criteria, cactus cacti, bacterium bacteria, leaf leaves, life lives, knife knives, wife wives, half halves, shelf shelves, self selves, wolf wolves, thief thieves, loaf loaves, calf calves, scarf scarves, potato potatoes, tomato tomatoes, hero heroes, echo echoes, quiz quizzes`.split(", ").map((x) => x.split(" ") as [string, string]));
/** They have no plural: "some advice", "a piece of news". */
export const UNCOUNTED = new Set("water information advice money furniture homework housework news bread rice luggage baggage knowledge weather traffic equipment progress music milk sugar salt butter coffee tea air research electricity rain snow happiness love luck work".split(" "));

export const COMPARED: Record<string, [string, string]> = { good: ["better", "best"], well: ["better", "best"], bad: ["worse", "worst"], badly: ["worse", "worst"], far: ["farther/further", "farthest/furthest"], little: ["less", "least"], much: ["more", "most"], many: ["more", "most"], old: ["older/elder", "oldest/eldest"], clever: ["cleverer", "cleverest"], simple: ["simpler", "simplest"], narrow: ["narrower", "narrowest"], quiet: ["quieter", "quietest"], gentle: ["gentler", "gentlest"], fun: ["more fun", "most fun"] };

const OPPOSITES = `big small, large small, good bad, hot cold, warm cool, new old, young old, happy sad, fast slow, quick slow, easy difficult, easy hard, simple complicated, long short, tall short, high low, rich poor, strong weak, heavy light, dark light, bright dark, full empty, open closed, clean dirty, dry wet, early late, near far, close far, right wrong, right left, true false, beautiful ugly, cheap expensive, safe dangerous, loud quiet, noisy quiet, thick thin, fat thin, wide narrow, deep shallow, sharp blunt, soft hard, smooth rough, brave cowardly, clever stupid, polite rude, kind cruel, generous mean, lazy hardworking, patient impatient, possible impossible, important unimportant, interesting boring, modern ancient, public private, alive dead, asleep awake, healthy ill, first last, same different, many few, much little, more less, always never, often rarely, before after, above below, up down, inside outside, in out, on off, here there, everything nothing, everybody nobody, love hate, like dislike, begin end, start finish, start stop, buy sell, give take, lend borrow, come go, arrive leave, open close, push pull, win lose, find lose, remember forget, laugh cry, live die, build destroy, increase decrease, rise fall, accept refuse, allow forbid, agree disagree, appear disappear, succeed fail, teach learn, ask answer, save spend, day night, morning evening, summer winter, friend enemy, peace war, success failure, beginning end, question answer, truth lie, life death, north south, east west, husband wife, man woman, boy girl, king queen, advantage disadvantage, strength weakness`;
/** Opposites of a word, both ways. */
export const opposites = (word: string) => [...new Set(OPPOSITES.split(", ").map((p) => p.split(" ")).flatMap(([a, b]) => (a === word ? [b] : b === word ? [a] : [])))];

/** Words that can often stand for each other, the plainest first. */
const ALIKE = `big large huge enormous, small little tiny, happy glad pleased cheerful, sad unhappy upset, beautiful pretty lovely attractive gorgeous, good great excellent wonderful, bad awful terrible poor, wonderful amazing fantastic, fast quick rapid, important essential significant key vital, interesting fascinating engaging, difficult hard challenging tough, easy simple straightforward, clever smart intelligent bright, stupid silly foolish, rich wealthy, angry annoyed furious, afraid scared frightened, tired exhausted sleepy, old ancient elderly, new modern recent fresh, strange unusual odd weird, funny amusing humorous, nice pleasant lovely, kind friendly caring, brave courageous, quiet silent calm, famous well-known popular, sick ill unwell, correct right accurate, wrong incorrect false, rude impolite, cold chilly freezing, thin slim slender, boring dull tedious, dangerous risky unsafe, begin start, end finish, help assist support aid, buy purchase, get receive obtain, speak talk, say state mention, think believe consider, like enjoy, want wish desire, need require, show demonstrate display, choose select pick, use apply utilise, make create produce, change alter modify, improve develop enhance, increase grow rise, decrease reduce fall drop, answer reply respond, fix repair mend, try attempt, understand realise grasp, explain clarify describe, allow permit let, stop quit cease, happen occur, very extremely really, many numerous, often frequently, almost nearly, maybe perhaps possibly, also too, however but yet, therefore so thus, job work occupation, mistake error, child kid, friend mate buddy, house home, street road, idea thought, problem issue difficulty, chance opportunity, trip journey, gift present, advice suggestion tip, aim goal purpose, result outcome consequence, part piece section`;
export const alike = (word: string) => [...new Set(ALIKE.split(", ").map((g) => g.split(" ")).filter((g) => g.includes(word)).flat())].filter((w) => w !== word);
