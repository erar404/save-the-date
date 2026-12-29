"use client";

import { useEffect, useRef, useState } from "react";
import { Spinner } from "@/components/Loading";
import { VenueMap } from "@/components/VenueMap";

type Suggestion = { id: string; title: string; detail: string; choose: () => Promise<unknown> };

/** The small part of the Maps JavaScript API used here. */
type Prediction = {
  placeId: string;
  text: { text: string };
  mainText?: { text: string };
  secondaryText?: { text: string };
  toPlace: () => { fetchFields: (options: { fields: string[] }) => Promise<unknown> };
};
type Places = {
  AutocompleteSessionToken: new () => object;
  AutocompleteSuggestion: {
    fetchAutocompleteSuggestions: (request: object) => Promise<{ suggestions: { placePrediction: Prediction | null }[] }>;
  };
};
declare global {
  interface Window {
    google?: { maps: { importLibrary: (name: string) => Promise<unknown> } };
    onMapsReady?: () => void;
    gm_authFailure?: () => void;
  }
}

let loading: Promise<Places> | null = null;

/** Loads Google's script once, the first time someone searches. */
function loadPlaces(apiKey: string) {
  loading ??= new Promise<void>((ready, failed) => {
    window.onMapsReady = ready;
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?${new URLSearchParams({ key: apiKey, loading: "async", v: "weekly", callback: "onMapsReady" })}`;
    script.async = true;
    script.onerror = () => failed(new Error("Google Maps didn't load"));
    document.head.append(script);
  })
    .then(() => window.google!.maps.importLibrary("places") as Promise<Places>)
    .catch((error) => {
      loading = null; // so the next search tries again
      throw error;
    });
  return loading;
}

const REFUSED = "Google Maps refused the search. Check the API key and its restrictions.";

export function VenueField({
  apiKey,
  name,
  placeId,
  onChange,
}: {
  apiKey: string;
  /** The venue name guests see. */
  name: string;
  placeId: string;
  onChange: (next: { venue?: string; venue_place_id?: string }) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Suggestion[]>([]);
  const [status, setStatus] = useState("");
  /** What Google calls the chosen place, to offer as the name. */
  const [picked, setPicked] = useState("");
  const session = useRef<object | null>(null);

  useEffect(() => {
    window.gm_authFailure = () => setStatus(REFUSED);
  }, []);

  useEffect(() => {
    const input = query.trim();
    if (input.length < 3) return;
    let current = true;
    const timer = setTimeout(async () => {
      setStatus("Searching…");
      try {
        const places = await loadPlaces(apiKey);
        session.current ??= new places.AutocompleteSessionToken();
        const { suggestions } = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input,
          sessionToken: session.current,
          region: "ph",
        });
        if (!current) return;
        const found = suggestions.flatMap(({ placePrediction: p }) =>
          p
            ? [{
                id: p.placeId,
                title: p.mainText?.text ?? p.text.text,
                detail: p.secondaryText?.text ?? "",
                // Fetching the place ends the billing session.
                choose: () => p.toPlace().fetchFields({ fields: ["id"] }),
              }]
            : [],
        );
        setResults(found);
        setStatus(found.length ? `${found.length} places found.` : "No places found. Try a different spelling.");
      } catch (error) {
        console.error(error);
        if (current) setStatus(REFUSED);
      }
    }, 350);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [query, apiKey]);

  function choose(place: Suggestion) {
    const title = place.title.slice(0, 160);
    // A name the organizer wrote themselves is kept; an empty or copied one follows the map.
    onChange({ venue_place_id: place.id, ...(!name || name === picked ? { venue: title } : {}) });
    setPicked(title);
    setQuery("");
    setResults([]);
    setStatus(`${place.title} is on the map.`);
    session.current = null;
    place.choose().catch(() => {});
  }

  return (
    <fieldset className="grid min-w-0 gap-3">
      <legend className="mb-1 text-[0.9375rem] font-bold">Venue (optional)</legend>
      {apiKey ? (
        <>
          <label className="field">
            Find it on Google Maps
            <input
              className="input"
              type="search"
              autoComplete="off"
              placeholder="Search a place or address"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (e.target.value.trim().length < 3) {
                  setResults([]);
                  setStatus("");
                }
              }}
              // Enter would otherwise save the whole invitation.
              onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
            />
          </label>
          <p role="status" className="hint flex items-center gap-2">
            {status === "Searching…" && <Spinner />}
            {status}
          </p>
          {results.length > 0 && (
            <div className="rounded-sm border border-edge">
              <ul>
                {results.map((place) => (
                  <li key={place.id} className="border-b border-edge">
                    <button type="button" className="block min-h-12 w-full px-4 py-2 text-left hover:bg-mist" onClick={() => choose(place)}>
                      <span className="block font-bold">{place.title}</span>
                      <span className="hint block">{place.detail}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {/* Required by Google when its results are shown without its map. */}
              <p className="hint px-4 py-1 text-right" translate="no">Google Maps</p>
            </div>
          )}
        </>
      ) : (
        <p className="hint">Map search is off until NEXT_GOOGLE_API_KEY is set on the server.</p>
      )}

      {placeId && (
        <div className="grid gap-1">
          {apiKey && <VenueMap apiKey={apiKey} placeId={placeId} name={name} />}
          <button
            type="button"
            className="link justify-self-start"
            onClick={() => {
              onChange({ venue_place_id: "" });
              setPicked("");
              setStatus("");
            }}
          >
            Remove the map
          </button>
        </div>
      )}

      <label className="field">
        Venue name shown to guests
        <input className="input" name="venue" maxLength={160} value={name} onChange={(e) => onChange({ venue: e.target.value })} />
      </label>
      {picked && placeId && name !== picked && (
        <button type="button" className="link justify-self-start" onClick={() => onChange({ venue: picked })}>
          Use &ldquo;{picked}&rdquo; as the name
        </button>
      )}
      <input type="hidden" name="venue_place_id" value={placeId} />
    </fieldset>
  );
}
