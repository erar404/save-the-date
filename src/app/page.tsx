import Link from "next/link";
import { Colophon } from "@/components/ui";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col justify-end gap-4 bg-marigold p-8">
      <h1 className="text-6xl leading-none font-extrabold">Save the date</h1>
      <p>To reply to an invitation, open the personal link your host sent you.</p>
      <Link href="/signin" className="link self-start">Organizer sign in</Link>
      <Colophon />
    </main>
  );
}
