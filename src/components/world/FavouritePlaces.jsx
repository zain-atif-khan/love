import React, { useState } from 'react';
import { FAVOURITE_PLACES_CONFIG } from '../../config/memoriesConfig';

export function FavouritePlaces({
  theme = { burgundy: '#f498b0', gold: '#d4ac86', brown: '#e8d8d0' },
  config = FAVOURITE_PLACES_CONFIG,
  onBack,
}) {
  const places = config.places || [];
  const futurePlaces = config.futurePlaces || [];
  const verifiedPlaces = places.filter(
    (p) => p.coordinates && typeof p.coordinates.lat === 'number' && typeof p.coordinates.lng === 'number'
  );
  const [selectedId, setSelectedId] = useState(verifiedPlaces[0]?.id || null);
  const selectedPlace = verifiedPlaces.find((p) => p.id === selectedId) || null;

  return (
    <section className="max-w-5xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <button
        type="button"
        onClick={onBack}
        className="bg-transparent border-0 p-0 mb-8 text-sm cursor-pointer opacity-60 hover:opacity-100 transition-opacity"
        style={{ color: theme.brown }}
      >
        ← Back to Our Little World
      </button>

      <header className="text-center max-w-2xl mx-auto mb-14">
        <h1
          className="text-4xl sm:text-5xl font-normal m-0 mb-3"
          style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.burgundy }}
        >
          {config.heading}
        </h1>
        <p className="text-base sm:text-lg m-0 opacity-75">{config.subtitle}</p>
      </header>

      {/* Verified Map Area (renders ONLY when real coordinates are configured — zero fake maps) */}
      {verifiedPlaces.length > 0 ? (
        <div
          className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-16 pb-12 border-b items-center"
          style={{ borderColor: 'rgba(194, 155, 117, 0.32)' }}
        >
          <div className="md:col-span-7 border overflow-hidden aspect-[4/3]" style={{ borderColor: 'rgba(194, 155, 117, 0.45)' }}>
            <iframe
              title={selectedPlace ? selectedPlace.placeName : 'Our Favourite Places Map'}
              className="w-full h-full border-0"
              loading="lazy"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${selectedPlace.coordinates.lng - 0.02}%2C${selectedPlace.coordinates.lat - 0.02}%2C${selectedPlace.coordinates.lng + 0.02}%2C${selectedPlace.coordinates.lat + 0.02}&layer=mapnik&marker=${selectedPlace.coordinates.lat}%2C${selectedPlace.coordinates.lng}`}
            />
          </div>
          <div className="md:col-span-5">
            <div className="flex flex-wrap gap-3 mb-5">
              {verifiedPlaces.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className="bg-transparent border-0 p-0 text-xs uppercase tracking-[0.14em] cursor-pointer"
                  style={{
                    color: p.id === selectedId ? theme.burgundy : theme.brown,
                    opacity: p.id === selectedId ? 1 : 0.5,
                    textDecoration: p.id === selectedId ? 'underline' : 'none',
                    textUnderlineOffset: '4px',
                  }}
                >
                  {p.placeName}
                </button>
              ))}
            </div>
            {selectedPlace && (
              <>
                <h2 className="text-3xl font-normal m-0 mb-2" style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.burgundy }}>
                  {selectedPlace.title}
                </h2>
                <p className="text-xs opacity-55 mb-4">{selectedPlace.date}</p>
                <p className="text-base leading-relaxed opacity-85">{selectedPlace.memory}</p>
              </>
            )}
          </div>
        </div>
      ) : (
        <div
          className="mb-14 p-6 border text-center"
          style={{ borderColor: 'rgba(194, 155, 117, 0.35)', backgroundColor: 'rgba(235, 209, 213, 0.16)' }}
        >
          <p className="text-sm m-0 opacity-70">
            Interactive map markers appear here once verified customer coordinates are added to{' '}
            <code className="text-xs">FAVOURITE_PLACES_CONFIG</code> in <code className="text-xs">memoriesConfig.js</code>.
          </p>
        </div>
      )}

      {/* Editorial Travel Journal Entries (alternating layout) */}
      <div className="space-y-16">
        {places.map((place, idx) => {
          const reversed = idx % 2 === 1;
          return (
            <article
              key={place.id}
              className={`grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-center ${reversed ? 'md:[&>*:first-child]:order-2' : ''}`}
            >
              <div
                className="md:col-span-6 aspect-[4/3] border flex items-center justify-center overflow-hidden"
                style={{
                  backgroundColor: 'rgba(235, 209, 213, 0.20)',
                  borderColor: 'rgba(194, 155, 117, 0.38)',
                }}
              >
                {place.photo ? (
                  <img src={place.photo} alt={place.title} loading="lazy" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-lg italic opacity-55" style={{ fontFamily: "'Caveat', cursive", color: theme.burgundy }}>
                    {place.placeName}
                  </span>
                )}
              </div>

              <div className="md:col-span-6">
                <p className="text-xs uppercase tracking-[0.2em] m-0 mb-2 opacity-60" style={{ color: theme.gold }}>
                  {place.category}
                  {place.date ? ` · ${place.date}` : ''}
                </p>
                <h3
                  className="text-3xl font-normal m-0 mb-2"
                  style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.burgundy }}
                >
                  {place.title}
                </h3>
                <p className="text-sm m-0 mb-4 opacity-60">{place.placeName}</p>
                <p className="text-base leading-relaxed m-0 opacity-85">{place.memory}</p>
                {place.mapUrl && (
                  <a
                    href={place.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block mt-4 text-xs underline underline-offset-4 opacity-70 hover:opacity-100"
                    style={{ color: theme.burgundy }}
                  >
                    Open location
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Future Dream Destinations */}
      {futurePlaces.length > 0 && (
        <div className="mt-20 pt-12 border-t" style={{ borderColor: 'rgba(194, 155, 117, 0.32)' }}>
          <h2
            className="text-3xl sm:text-4xl font-normal text-center m-0 mb-8"
            style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.burgundy }}
          >
            {config.futurePlacesHeading}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
            {futurePlaces.map((fp) => (
              <div key={fp.id} className="border-b pb-4" style={{ borderColor: 'rgba(194, 155, 117, 0.28)' }}>
                <p className="text-2xl m-0 mb-1" style={{ fontFamily: "'Caveat', cursive", color: theme.burgundy }}>
                  {fp.placeName}
                </p>
                <p className="text-xs opacity-55 m-0">{fp.note}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
