import Link from "next/link";
import { Colophon } from "@/components/ui";
import { TearStub } from "./TearStub";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col overflow-hidden bg-marigold">
      <div className="mx-auto grid w-full max-w-7xl flex-1 content-between gap-10 p-6 sm:p-10 lg:grid-cols-[1fr_1fr] lg:content-center lg:items-center lg:gap-16">
        <div className="grid gap-5">
          <h1 className="text-[clamp(4.5rem,23vw,11rem)] leading-[0.86] font-extrabold tracking-[-0.035em] lg:text-[clamp(6rem,13vw,13rem)]">
            Save
            <br />
            the date
          </h1>
          <p className="max-w-[34ch] text-xl">To reply to an invitation, open the personal link your host sent you.</p>
          <Link href="/signin" className="link justify-self-start">
            Organizer sign in
          </Link>
        </div>

        <TearStub>
          <h2 className="mb-3 text-2xl">How it works</h2>
          <ol className="grid list-decimal gap-3 pl-6 text-xl marker:font-display marker:font-extrabold">
            <li>Your host makes an invitation for one night.</li>
            <li>You get a link with your name on it.</li>
            <li>You say if you can make it, and who you are bringing.</li>
          </ol>
        </TearStub>
      </div>
      <Colophon className="mx-auto w-full max-w-7xl px-6 pb-4 sm:px-10" />
    </main>
  );
}
