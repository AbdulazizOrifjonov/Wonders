/** Outlines that stand where something is still on its way. They come after a short moment (.bones in globals.css), so whatever is quick never shows them. */
export const Bone = ({ className = "" }: { className?: string }) => <span aria-hidden className={`bone ${className}`} />;
/** Lines of a list: a picture, a name and what stands below it. */
export const RowBones = ({ n = 5, picture = false }: { n?: number; picture?: boolean }) => <div aria-busy className="bones space-y-3">{Array.from({ length: n }, (_, i) => <div key={i} className="tile flex items-center gap-4 p-4">{picture && <Bone className="size-12 shrink-0 rounded-full" />}<span className="min-w-0 flex-1 space-y-2.5"><Bone className={`h-4 ${["w-1/2", "w-2/5", "w-3/5"][i % 3]}`} /><Bone className={`h-3 ${["w-3/4", "w-4/5", "w-2/3"][i % 3]}`} /></span><Bone className="size-11 shrink-0 rounded-full" /></div>)}</div>;
export const TileBones = ({ n = 6 }: { n?: number }) => <div aria-busy className="bones grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">{Array.from({ length: n }, (_, i) => <div key={i} className="tile flex flex-col items-center gap-3 p-4 sm:p-5"><Bone className="size-20 rounded-3xl" /><Bone className="h-4 w-3/4" /><Bone className="h-3 w-1/2" /></div>)}</div>;
/** One large card with a question and its answers. */
export const CardBones = () => <div aria-busy className="bones mx-auto max-w-2xl"><Bone className="mb-5 h-2.5 w-full" /><div className="tile flex min-h-52 flex-col items-center justify-center gap-4 p-6"><Bone className="h-7 w-1/2" /><Bone className="h-4 w-1/3" /></div><div className="mt-4 grid gap-3 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <Bone key={i} className="h-15 rounded-2xl" />)}</div></div>;
const WordBones = () => <div aria-busy className="bones mx-auto max-w-3xl"><Bone className="mb-5 size-11 rounded-full" /><Bone className="h-56 rounded-[2rem]" /><div className="tile mt-4 space-y-4 p-6"><Bone className="h-6 w-2/3" /><Bone className="h-4 w-5/6" /><Bone className="h-4 w-3/5" /></div></div>;
const TalkBones = () => <div aria-busy className="bones mx-auto max-w-3xl"><div className="flex items-center gap-4"><Bone className="size-20 rounded-3xl" /><span className="flex-1 space-y-2.5"><Bone className="h-5 w-1/3" /><Bone className="h-4 w-1/2" /></span></div><div className="mt-8 space-y-4"><Bone className="h-20 w-4/5 rounded-3xl" /><Bone className="ml-auto h-12 w-1/2 rounded-3xl" /><Bone className="h-28 w-5/6 rounded-3xl" /></div></div>;
const Head = () => <div className="bones mb-7 grid grid-cols-[2.75rem_1fr_2.75rem] items-center gap-3"><Bone className="size-11 rounded-full" /><Bone className="mx-auto h-6 w-2/5" /><Bone className="size-14 justify-self-end rounded-2xl" /></div>;

const CARD = /^\/(practice|lesson|translate|start|writing|speaking)(\/|$)/, TILES = /^\/(library|topics|pictures|frequent|battle\/stars)(\/|$)/;
/** The outline of the page at an address. */
export function PageBones({ path }: { path: string }) {
  if (path.startsWith("/word")) return <WordBones />;
  if (path.startsWith("/tutor")) return <TalkBones />;
  if (path === "/" || path === "/battle" || path === "/profile") return <div className="bones"><Bone className="mb-5 h-56 rounded-[2rem]" /><TileBones /></div>;
  return <><Head />{CARD.test(path) ? <CardBones /> : TILES.test(path) ? <TileBones /> : <RowBones n={6} picture={path.startsWith("/battle")} />}</>;
}
