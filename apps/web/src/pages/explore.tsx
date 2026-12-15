import { Link } from "react-router-dom";
import { Search, Star, SlidersHorizontal } from "lucide-react";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Container } from "@/layouts/container";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchNearbyPlaces, type PlaceSummary } from "@/lib/api-client";

const PLACE_KINDS = [
  "hotel",
  "restaurant",
  "attraction",
  "beach",
  "shopping",
  "entertainment",
  "historical",
  "nature",
] as const;

const PAGE_SIZE = 20;

export function ExplorePage() {
  const [query, setQuery] = useState("");
  const [selectedKind, setSelectedKind] = useState<string | null>(null);
  const [places, setPlaces] = useState<PlaceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      setPage(1);
      try {
        const result = await fetchNearbyPlaces(
          { q: query.trim() || undefined, kind: selectedKind ?? undefined, page: 1, limit: PAGE_SIZE },
          controller.signal,
        );
        if (!active) return;
        setPlaces(result.items);
        setTotal(result.total);
      } catch (cause) {
        if (!active || (cause instanceof DOMException && cause.name === "AbortError")) return;
        setError(cause instanceof Error ? cause.message : "Unable to load places.");
        setPlaces([]);
        setTotal(0);
      } finally {
        if (active) setLoading(false);
      }
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, selectedKind]);

  async function loadMore() {
    if (loadingMore || loading || places.length >= total) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    setError(null);
    try {
      const result = await fetchNearbyPlaces({
        q: query.trim() || undefined,
        kind: selectedKind ?? undefined,
        page: nextPage,
        limit: PAGE_SIZE,
      });
      setPlaces((current) => [...current, ...result.items]);
      setPage(nextPage);
      setTotal(result.total);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load more places.");
    } finally {
      setLoadingMore(false);
    }
  }

  function clearFilters() {
    setQuery("");
    setSelectedKind(null);
  }

  return (
    <Container className="py-section-mobile md:py-section">
      <div className="max-w-3xl">
        <p className="text-overline text-clay-700">Discovery</p>
        <h1 className="text-display-sm text-foreground">Explore the catalogue</h1>
        <p className="mt-3 text-body-md text-muted-foreground">
          Find hotels, restaurants and places worth adding to your next trip.
        </p>
      </div>

      <section aria-label="Search and filter places" className="mt-8 space-y-4">
        <div className="relative max-w-2xl">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle-foreground" />
          <Input
            placeholder="Search places, cities and destinations…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoComplete="off"
            aria-label="Search places, cities and destinations"
            className="pl-10"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 inline-flex items-center gap-2 text-caption text-muted-foreground">
            <SlidersHorizontal aria-hidden className="size-4" /> Category
          </span>
          <Button
            size="sm"
            variant={selectedKind === null ? "primary" : "secondary"}
            aria-pressed={selectedKind === null}
            onClick={() => setSelectedKind(null)}
          >
            All places
          </Button>
          {PLACE_KINDS.map((kind) => (
            <Button
              key={kind}
              size="sm"
              variant={selectedKind === kind ? "primary" : "secondary"}
              aria-pressed={selectedKind === kind}
              onClick={() => setSelectedKind(selectedKind === kind ? null : kind)}
            >
              {kind.charAt(0).toUpperCase() + kind.slice(1)}
            </Button>
          ))}
          {(query || selectedKind) && (
            <Button size="sm" variant="ghost" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </div>
      </section>

      <section aria-live="polite" aria-busy={loading} className="mt-8">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-title-md text-foreground">
            {loading ? "Finding places…" : `${total} places found`}
          </h2>
          {selectedKind && <Badge variant="outline">{selectedKind}</Badge>}
        </div>

        {loading && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="space-y-3 rounded-md border border-border p-4">
                <Skeleton className="h-40 w-full" />
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        )}

        {error && (
          <div role="alert" className="rounded-md border border-danger/30 bg-background-sunken p-4">
            <p className="text-body-sm text-foreground">{error}</p>
            <Button className="mt-3" size="sm" variant="secondary" onClick={() => setQuery((value) => value)}>
              Retry
            </Button>
          </div>
        )}

        {!loading && !error && places.length === 0 && (
          <div className="rounded-md border border-dashed border-border px-6 py-14 text-center">
            <Search aria-hidden className="mx-auto size-7 text-subtle-foreground" />
            <h3 className="mt-3 text-title-sm text-foreground">No matching places</h3>
            <p className="mt-1 text-body-sm text-muted-foreground">
              Try another search or remove a category filter.
            </p>
            <Button className="mt-4" variant="secondary" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        )}

        {!loading && places.length > 0 && (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {places.map((place) => (
                <article key={place.id} className="overflow-hidden rounded-md border border-border bg-background transition-shadow hover:shadow-md">
                  <Link to={`/place/${encodeURIComponent(place.slug)}`} className="block h-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                    {place.hero_image_path ? (
                      <div
                        role="img"
                        aria-label={place.name}
                        className="h-44 bg-cover bg-center"
                        style={{ backgroundImage: `url("${place.hero_image_path.replace(/"/g, "%22")}")` }}
                      />
                    ) : (
                      <div className="flex h-44 items-center justify-center bg-background-sunken">
                        <Search aria-hidden className="size-8 text-subtle-foreground" />
                      </div>
                    )}
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-title-sm text-foreground">{place.name}</h3>
                        <Badge variant="outline">{place.kind}</Badge>
                      </div>
                      <p className="mt-1 text-body-sm text-muted-foreground">
                        {[place.city, place.country_code].filter(Boolean).join(", ") || "Location not listed"}
                      </p>
                      <div className="mt-3 flex items-center gap-2 text-caption text-muted-foreground">
                        {place.rating_count > 0 ? (
                          <>
                            <Star aria-hidden className="size-3 fill-current text-star" />
                            <span className="font-medium text-foreground">{Number(place.rating_avg).toFixed(1)}</span>
                            <span>({place.rating_count} reviews)</span>
                          </>
                        ) : (
                          <span>No reviews yet</span>
                        )}
                        {place.featured && <Badge>Featured</Badge>}
                      </div>
                    </div>
                  </Link>
                </article>
              ))}
            </div>

            {places.length < total && (
              <div className="mt-8 text-center">
                <Button onClick={loadMore} disabled={loadingMore}>
                  {loadingMore ? "Loading…" : "Load more places"}
                </Button>
              </div>
            )}
          </>
        )}
      </section>
    </Container>
  );
}
