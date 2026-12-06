import { notFound } from "next/navigation";

// Always a 404, so instant-navigation validation does not apply here.
export const instant = false;

/** Catches unknown paths inside a locale so the localized not-found page is shown. */
export default function CatchAllPage() {
  notFound();
}
