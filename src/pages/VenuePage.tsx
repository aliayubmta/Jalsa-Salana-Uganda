import React, { useEffect, useState } from 'react';
import { Bus, Car, ExternalLink, MapPin, ShieldCheck } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { VenueItem } from '../types/platform';

export function VenuePage() {
  const { data, editionSlug } = usePlatform();
  const [venues, setVenues] = useState<VenueItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`/api/public/venues?edition=${encodeURIComponent(editionSlug)}`)
      .then((r) => r.json())
      .then((json) => {
        if (active) setVenues(json.venues || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [editionSlug]);

  const primaryVenue = venues[0] || null;
  const hasCoords = Boolean(primaryVenue?.latitude && primaryVenue?.longitude);

  // Kiboga District regional map area when named venue is announced without exact GPS pin
  const lat = hasCoords ? Number(primaryVenue!.latitude) : primaryVenue ? 0.916 : 0.3476;
  const lng = hasCoords ? Number(primaryVenue!.longitude) : primaryVenue ? 31.783 : 32.5825;
  const delta = hasCoords ? 0.015 : primaryVenue ? 0.25 : 0.08;
  const bbox = `${lng - delta}%2C${lat - delta}%2C${lng + delta}%2C${lat + delta}`;
  const markerParam = hasCoords ? `&marker=${lat}%2C${lng}` : '';
  const googleMapsUrl = hasCoords
    ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
    : primaryVenue
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${primaryVenue.name}, ${primaryVenue.city}, ${primaryVenue.country}`
      )}`
    : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-10">
      <header className="max-w-3xl space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#0B5944]">
          Location & Travel
        </p>
        <h1 className="font-display text-4xl font-bold text-[#063C30]">Venue & Directions</h1>
        <p className="text-base text-[#172A26]/75">
          {primaryVenue
            ? `${primaryVenue.name} — ${primaryVenue.city}, ${primaryVenue.country}`
            : data?.edition.venueSummary || 'Official venue details to be announced.'}
        </p>
      </header>

      {/* Interactive OpenStreetMap */}
      <div className="bg-white border border-[#063C30]/12 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-[#063C30]/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-medium text-[#063C30]">
            <MapPin className="w-4 h-4 text-[#C5A24F]" />
            <span>
              {hasCoords
                ? `Official Venue Coordinates: ${lat.toFixed(5)}, ${lng.toFixed(5)}`
                : primaryVenue
                ? `${primaryVenue.address} — Exact GPS Pin To Be Added`
                : 'Uganda Overview Map — Exact Venue Pin To Be Announced'}
            </span>
          </div>

          {googleMapsUrl && (
            <div className="flex flex-wrap gap-2">
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 bg-[#063C30] text-[#F7F4EA] text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 hover:bg-[#0B5944]"
              >
                <span>{hasCoords ? 'Open in Google Maps' : 'Search on Google Maps'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              {hasCoords && (
                <a
                  href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-1.5 bg-[#F7F4EA] text-[#063C30] border border-[#063C30]/15 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 hover:bg-[#E7EEE8]"
                >
                  <span>OpenStreetMap</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}
        </div>

        <div className="aspect-[16/9] max-h-[460px] w-full bg-[#E7EEE8]">
          <iframe
            title="Jalsa Salana Uganda Venue Map"
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik${markerParam}`}
            className="w-full h-full border-0"
            loading="lazy"
          />
        </div>
      </div>

      {loading ? (
        <div className="h-40 bg-white rounded-2xl animate-pulse border border-[#063C30]/10" />
      ) : !primaryVenue ? (
        <div className="bg-white border border-[#063C30]/12 rounded-2xl p-8 text-center space-y-2">
          <h2 className="font-display text-2xl font-semibold text-[#063C30]">
            Venue Coordinates & Transport Information Pending Confirmation
          </h2>
          <p className="text-sm text-[#172A26]/75 max-w-xl mx-auto leading-relaxed">
            Once the Organising Committee finalises the official venue for{' '}
            {data?.edition.title || 'Jalsa Salana Uganda 2027'}, the exact GPS pin, shuttle
            pickup points, parking areas, and on-site facility directory will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-[#063C30]/12 rounded-2xl p-6 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0B5944]">
              <Bus className="w-4 h-4 text-[#C5A24F]" />
              <span>Directions & Transport</span>
            </div>
            <p className="text-sm text-[#172A26]/80 leading-relaxed">
              {primaryVenue.directionsSummary ||
                primaryVenue.transportInfo ||
                'Transport guidance to be updated.'}
            </p>
          </div>

          <div className="bg-white border border-[#063C30]/12 rounded-2xl p-6 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0B5944]">
              <Car className="w-4 h-4 text-[#C5A24F]" />
              <span>Parking & Arrivals</span>
            </div>
            <p className="text-sm text-[#172A26]/80 leading-relaxed">
              {primaryVenue.parkingInfo || 'Parking marshals will direct vehicles upon arrival.'}
            </p>
          </div>

          <div className="bg-white border border-[#063C30]/12 rounded-2xl p-6 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0B5944]">
              <ShieldCheck className="w-4 h-4 text-[#C5A24F]" />
              <span>On-Site Facilities</span>
            </div>
            {primaryVenue.facilities.length > 0 ? (
              <ul className="text-sm text-[#172A26]/80 space-y-1">
                {primaryVenue.facilities.map((fac, idx) => (
                  <li key={idx}>· {fac}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#172A26]/75">Facility directory to be announced.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
