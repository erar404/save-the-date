import { LoadingFrame } from "./LoadingMedia";
import { mapEmbedUrl } from "@/lib/maps";

export function VenueMap({ apiKey, placeId, name }: { apiKey: string; placeId: string; name: string }) {
  return (
    <LoadingFrame
      title={name ? `Map of ${name}` : "Map of the venue"}
      src={mapEmbedUrl(apiKey, placeId)}
      // Google needs the site's address to check the key. Only the origin is sent, never the guest's code.
      referrerPolicy="strict-origin-when-cross-origin"
      loading="lazy"
      allowFullScreen
      className="h-64 w-full max-w-xl rounded-md border-0 bg-mist"
    />
  );
}
