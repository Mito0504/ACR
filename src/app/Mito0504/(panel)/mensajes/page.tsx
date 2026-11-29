import { getJson, storage } from "@/lib/storage";
import { deleteMessageAction } from "@/lib/admin-actions";
import { formatDate } from "@/lib/text";

type Message = { at: string; name: string; email: string; subject: string; message: string };

export default async function Mensajes() {
  const keys = (await storage().list("mensajes/")).reverse().slice(0, 200);
  const messages = (await Promise.all(keys.map(async (key) => ({ key, m: await getJson<Message>(key) })))).filter((x) => x.m);
  return (
    <>
      <h1 className="font-display text-4xl">Mensajes</h1>
      <ul className="mt-6 grid gap-4">
        {messages.map(({ key, m }) => (
          <li key={key} className="rounded-[2px] border border-rule bg-card p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 font-sans text-sm">
              <p><strong>{m!.name}</strong> · <a href={`mailto:${m!.email}`} className="link">{m!.email}</a></p>
              <time className="text-muted tnum">{formatDate(m!.at)}</time>
            </div>
            {m!.subject && <p className="mt-2 font-display text-xl">{m!.subject}</p>}
            <p className="mt-2 whitespace-pre-wrap font-serif text-ink-2">{m!.message}</p>
            <form action={deleteMessageAction} className="mt-3">
              <input type="hidden" name="clave" value={key} />
              <button className="btn !py-1">Archivar</button>
            </form>
          </li>
        ))}
      </ul>
      {!messages.length && <p className="mt-6 font-serif text-ink-2">No hay mensajes.</p>}
    </>
  );
}
