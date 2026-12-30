import type { Metadata } from "next";
import { requireEvent } from "@/lib/auth";

/** A tab title that says which screen of which event this is. */
export const eventTitle =
  (screen: string) =>
  async ({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> => {
    const { event } = await requireEvent((await params).id);
    return { title: `${screen} · ${event.name}` };
  };
