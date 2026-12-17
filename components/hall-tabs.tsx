import Link from "next/link";
import { GAMES } from "@/lib/games";

/** Pestañas del Salón: enlaces a /salon?juego=… (la selección vive en la URL). */
export function HallTabs({ activeId }: { activeId: string }) {
  return (
    <div className="hall-tabs">
      {GAMES.map((g) => (
        <Link
          key={g.id}
          href={`/salon?juego=${g.id}`}
          scroll={false}
          className={"chip" + (activeId === g.id ? " active" : "")}
          aria-current={activeId === g.id ? "page" : undefined}
        >
          {g.title}
        </Link>
      ))}
    </div>
  );
}
