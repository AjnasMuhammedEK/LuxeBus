
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MapPin, Loader2, Search, X } from "lucide-react";
import toast from "react-hot-toast";

import type { IRouteLocation } from "@/types/route.types";

interface RouteLocationPickerProps {
  label: string;
  value: IRouteLocation | null;
  onChange: (location: IRouteLocation | null) => void;
  placeholder?: string;
  disabled?: boolean;
  variant?: "default" | "hero";
}

interface PhotonFeature {
  properties: {
    osm_type?: string;
    osm_id?: number | string;
    name?: string;
    street?: string;
    housenumber?: string;
    postcode?: string;
    city?: string;
    district?: string;
    county?: string;
    state?: string;
    country?: string;
    locality?: string;
  };
  geometry: {
    coordinates: [number, number];
  };
}

interface PhotonResponse {
  features: PhotonFeature[];
}

interface DropdownPosition {
  top: number;
  left: number;
  width: number;
}

interface InputState {
  sourcePlaceId: string | null;
  query: string;
  selected: boolean;
}

interface SearchState {
  query: string;
  results: PhotonFeature[];
  loading: boolean;
}

const PHOTON_API_URL = "https://photon.komoot.io/api/";

const RouteLocationPicker = ({
  label,
  value,
  onChange,
  placeholder = "Search for a location...",
  disabled = false,
  variant = "default",
}: RouteLocationPickerProps) => {
  const isHero = variant === "hero";

  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const currentPlaceId = value?.placeId ?? null;

  const [inputState, setInputState] = useState<InputState>(() => ({
    sourcePlaceId: currentPlaceId,
    query: value?.name ?? "",
    selected: Boolean(value),
  }));

  // Derive the input value from the latest parent value when it changes externally.
  const inputStateIsCurrent =
    inputState.sourcePlaceId === currentPlaceId;

  const query = inputStateIsCurrent
    ? inputState.query
    : value?.name ?? "";

  const selected = inputStateIsCurrent
    ? inputState.selected
    : Boolean(value);

  const [searchState, setSearchState] = useState<SearchState>({
    query: "",
    results: [],
    loading: false,
  });

  const [isOpen, setIsOpen] = useState(false);

  const [dropdownPosition, setDropdownPosition] =
    useState<DropdownPosition | null>(null);

  const canSearch =
    !disabled && !selected && query.trim().length >= 3;

  const results = useMemo(
    () =>
      canSearch && searchState.query === query.trim()
        ? searchState.results
        : [],
    [canSearch, searchState.query, searchState.results, query],
  );

  const loading =
    canSearch &&
    searchState.query === query.trim() &&
    searchState.loading;

  // Search Photon after the user pauses typing.
  useEffect(() => {
    const searchQuery = query.trim();

    if (disabled || selected || searchQuery.length < 3) {
      return;
    }

    const controller = new AbortController();

    const timeoutId = window.setTimeout(async () => {
      setSearchState({
        query: searchQuery,
        results: [],
        loading: true,
      });

      try {
        const params = new URLSearchParams({
          q: searchQuery,
          limit: "7",
          lang: "en",
          countrycode: "IN",
        });

        const response = await fetch(
          `${PHOTON_API_URL}?${params.toString()}`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error(
            response.status === 429
              ? "Location search is temporarily busy. Please try again shortly."
              : "Unable to search locations. Please try again.",
          );
        }

        const data: PhotonResponse = await response.json();

        if (controller.signal.aborted) return;

        const features = data.features ?? [];

        setSearchState({
          query: searchQuery,
          results: features,
          loading: false,
        });

        setIsOpen(features.length > 0);
      } catch (error) {
        if (controller.signal.aborted) return;

        console.error("Photon location search failed:", error);

        setSearchState({
          query: searchQuery,
          results: [],
          loading: false,
        });

        setIsOpen(false);

        toast.error(
          error instanceof Error
            ? error.message
            : "Location search failed",
        );
      }
    }, 450);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [query, selected, disabled]);

  // Update dropdown position and listen for viewport changes.
  useEffect(() => {
    if (!isOpen || results.length === 0) {
      return;
    }

    let animationFrameId = 0;

    const updatePosition = () => {
      const rect = wrapperRef.current?.getBoundingClientRect();

      if (!rect) return;

      const width = isHero
        ? Math.min(Math.max(rect.width, 300), window.innerWidth - 16)
        : rect.width;

      const left = isHero
        ? Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))
        : rect.left;

      setDropdownPosition({
        top: rect.bottom + 6,
        left,
        width,
      });
    };

    animationFrameId = window.requestAnimationFrame(updatePosition);

    const handleViewportChange = () => {
      updatePosition();
    };

    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [isOpen, results, isHero]);

  const getLocationDetails = (
    feature: PhotonFeature,
  ): IRouteLocation | null => {
    const properties = feature.properties;
    const [longitude, latitude] = feature.geometry.coordinates;

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180 ||
      !properties.osm_type ||
      !properties.osm_id
    ) {
      return null;
    }

    const name =
      properties.name ||
      properties.locality ||
      properties.street ||
      properties.city ||
      properties.district;

    if (!name) return null;

    const street = [
      properties.housenumber,
      properties.street,
    ]
      .filter(Boolean)
      .join(" ");

    const addressParts = [
      street,
      properties.locality,
      properties.city,
      properties.district,
      properties.county,
      properties.state,
      properties.postcode,
      properties.country,
    ].filter(
      (part, index, array) =>
        Boolean(part) && array.indexOf(part) === index,
    );

    return {
      name,
      address: addressParts.join(", ") || name,
      placeId: `osm:${properties.osm_type}:${properties.osm_id}`,
      latitude,
      longitude,
    };
  };

  const handleSelect = (feature: PhotonFeature) => {
    const location = getLocationDetails(feature);

    if (!location) {
      toast.error("This location does not have valid coordinates");
      return;
    }

    setInputState({
      sourcePlaceId: location.placeId,
      query: location.name,
      selected: true,
    });

    setSearchState({
      query: "",
      results: [],
      loading: false,
    });

    setIsOpen(false);
    setDropdownPosition(null);

    onChange(location);
  };

  const handleInputChange = (newValue: string) => {
    setInputState({
      sourcePlaceId: null,
      query: newValue,
      selected: false,
    });

    setIsOpen(true);

    // A previous selection is no longer valid after editing the text.
    if (value) {
      onChange(null);
    }
  };

  const clearLocation = () => {
    setInputState({
      sourcePlaceId: null,
      query: "",
      selected: false,
    });

    setSearchState({
      query: "",
      results: [],
      loading: false,
    });

    setIsOpen(false);
    setDropdownPosition(null);

    onChange(null);

    inputRef.current?.focus();
  };

  const LeadingIcon = isHero ? MapPin : Search;

  return (
    <div className={`w-full ${isHero ? "space-y-1" : "space-y-2"}`}>
      <label
        className={
          isHero
            ? "block text-[11px] font-semibold uppercase tracking-wider text-slate-400"
            : "block text-sm font-medium text-slate-700"
        }
      >
        {label}
      </label>

      <div
        ref={wrapperRef}
        className={`relative w-full transition ${
          isHero
            ? "bg-transparent"
            : "rounded-lg border border-slate-200 bg-white focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100"
        } ${disabled ? "pointer-events-none opacity-60" : ""}`}
      >
        <div
          className={`flex items-center gap-2 ${
            isHero ? "min-h-[40px]" : "min-h-[44px] px-3"
          }`}
        >
          <LeadingIcon
            className={`h-4 w-4 shrink-0 ${
              isHero ? "text-amber-500" : "text-slate-400"
            }`}
          />

          <input
            ref={inputRef}
            type="text"
            value={query}
            disabled={disabled}
            placeholder={placeholder}
            autoComplete="off"
            onChange={(event) =>
              handleInputChange(event.target.value)
            }
            onFocus={() => {
              if (!selected && query.trim().length >= 3) {
                setIsOpen(true);
              }
            }}
            className={`min-w-0 flex-1 bg-transparent outline-none placeholder:text-slate-400 ${
              isHero
                ? "h-[40px] text-[15px] font-semibold text-slate-800 placeholder:font-medium"
                : "h-[42px] text-sm text-slate-700"
            }`}
          />

          {loading && (
            <Loader2
              className={`h-4 w-4 animate-spin ${
                isHero ? "text-amber-500" : "text-blue-500"
              }`}
            />
          )}

          {query && !loading && (
            <button
              type="button"
              onClick={clearLocation}
              disabled={disabled}
              aria-label="Clear location"
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {isOpen &&
        dropdownPosition &&
        results.length > 0 &&
        createPortal(
          <div
            style={{
              position: "fixed",
              top: dropdownPosition.top,
              left: dropdownPosition.left,
              width: dropdownPosition.width,
              zIndex: 9999,
            }}
            className={`max-h-64 overflow-y-auto border border-slate-200 bg-white py-1 shadow-xl ${
              isHero ? "rounded-xl" : "rounded-lg"
            }`}
          >
            {results.map((feature) => {
              const location = getLocationDetails(feature);

              if (!location) return null;

              return (
                <button
                  key={location.placeId}
                  type="button"
                  onClick={() => handleSelect(feature)}
                  className={`flex w-full items-start gap-3 px-3 py-3 text-left transition ${
                    isHero ? "hover:bg-amber-50" : "hover:bg-blue-50"
                  }`}
                >
                  <MapPin
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      isHero ? "text-amber-500" : "text-blue-500"
                    }`}
                  />

                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-slate-800">
                      {location.name}
                    </span>

                    <span className="mt-0.5 block text-xs text-slate-500">
                      {location.address}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>,
          document.body,
        )}

      {!loading &&
        !selected &&
        query.trim().length >= 3 &&
        searchState.query === query.trim() &&
        results.length === 0 &&
        !isOpen && (
          <p className="text-xs text-slate-500">
            No matching locations found. Try another search.
          </p>
        )}

      {/* Hero: one-line address under the field */}
      {isHero && value && (
        <p
          className="truncate pl-6 text-xs text-slate-400"
          title={value.address}
        >
          {value.address}
        </p>
      )}

      {/* Default: original selected-location box */}
      {!isHero && value && (
        <div className="flex items-start gap-2 rounded-lg border border-blue-100 bg-blue-50/50 p-3">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />

          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-800">
              {value.name}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              {value.address}
            </p>

            <button
              type="button"
              disabled={disabled}
              onClick={clearLocation}
              className="mt-2 text-xs font-semibold text-red-600 hover:text-red-700"
            >
              Clear location
            </button>
          </div>
        </div>
      )}

      {/* In the hero, the parent shows this attribution once */}
      {!isHero && (
        <p className="text-[10px] text-slate-400">
          Location data © OpenStreetMap contributors
        </p>
      )}
    </div>
  );
};

export default RouteLocationPicker;
