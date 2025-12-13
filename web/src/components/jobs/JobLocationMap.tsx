"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useRouter } from "next/navigation";
import { apiClient } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MapPin, Loader2 } from "lucide-react";

interface AddressSuggestion {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  address: {
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    country?: string;
  };
}

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

const createIcon = (color: string) =>
  new L.Icon({
    iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
    shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
  });

const icons = {
  on_site: createIcon("blue"),
  hybrid: createIcon("yellow"),
  remote: createIcon("green"),
  home: createIcon("red"),
};

interface CommuteInfo {
  distanceKm: number;
  distanceMiles: number;
  estimatedDriveMinutes: number;
  estimatedTransitMinutes: number;
  estimatedFlightMinutes?: number;
  requiresFlight: boolean;
}

interface JobLocation {
  id: string;
  title: string;
  company: string;
  location: string;
  locationType: string | null;
  status: string;
  latitude: number | null;
  longitude: number | null;
  timezone: string | null;
  commute: CommuteInfo | null;
}

interface HomeLocation {
  latitude: number | null;
  longitude: number | null;
  timezone: string | null;
  city: string | null;
  state: string | null;
}

function FitBounds({ locations, homeLocation }: { locations: JobLocation[]; homeLocation: HomeLocation | null }) {
  const map = useMap();

  useEffect(() => {
    const jobBounds: [number, number][] = [];

    locations.forEach((job) => {
      if (job.latitude && job.longitude) {
        jobBounds.push([job.latitude, job.longitude]);
      }
    });

    if (jobBounds.length > 0) {
      const allBounds = [...jobBounds];
      if (homeLocation?.latitude && homeLocation?.longitude) {
        allBounds.push([homeLocation.latitude, homeLocation.longitude]);
      }
      map.fitBounds(allBounds, { padding: [50, 50] });
    } else if (homeLocation?.latitude && homeLocation?.longitude) {
      map.setView([homeLocation.latitude, homeLocation.longitude], 10);
    }
  }, [locations, homeLocation, map]);

  return null;
}

function AddressAutocomplete({
  value,
  onChange,
  onSelect,
  placeholder = "Start typing an address...",
}: {
  value: string;
  onChange: (value: string) => void;
  onSelect: (address: string) => void;
  placeholder?: string;
}) {
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const searchAddresses = useCallback(async (query: string) => {
    if (query.length < 3) {
      setSuggestions([]);
      return;
    }

    setIsLoading(true);
    try {
      const url = new URL("https://nominatim.openstreetmap.org/search");
      url.searchParams.set("q", query);
      url.searchParams.set("format", "json");
      url.searchParams.set("addressdetails", "1");
      url.searchParams.set("limit", "5");

      const response = await fetch(url.toString(), {
        headers: { "Accept": "application/json" },
      });

      if (response.ok) {
        const data = await response.json();
        setSuggestions(data);
        setShowSuggestions(true);
      }
    } catch (error) {
      console.error("Address search error:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      searchAddresses(newValue);
    }, 300);
  };

  const handleSelectSuggestion = (suggestion: AddressSuggestion) => {
    onChange(suggestion.display_name);
    onSelect(suggestion.display_name);
    setSuggestions([]);
    setShowSuggestions(false);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative">
        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={value}
          onChange={handleInputChange}
          onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
          placeholder={placeholder}
          className="pl-9"
        />
        {isLoading && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>

      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute z-50 mt-1 w-full min-w-[350px] bg-white border border-gray-200 rounded-md shadow-lg max-h-80 overflow-y-auto">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion.place_id}
              type="button"
              className="w-full px-4 py-3 text-left text-sm hover:bg-gray-100 focus:bg-gray-100 focus:outline-none flex items-start gap-2 border-b border-gray-100 last:border-b-0"
              onClick={() => handleSelectSuggestion(suggestion)}
            >
              <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
              <span className="break-words">{suggestion.display_name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function JobLocationMap() {
  const router = useRouter();

  const [jobs, setJobs] = useState<JobLocation[]>([]);
  const [homeLocation, setHomeLocation] = useState<HomeLocation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [locationType, setLocationType] = useState<string>("all");
  const [maxDistance, setMaxDistance] = useState<string>("");

  const [homeAddress, setHomeAddress] = useState("");
  const [settingHome, setSettingHome] = useState(false);

  const [selectedJobs, setSelectedJobs] = useState<string[]>([]);
  const [groupedJobIndex, setGroupedJobIndex] = useState<Record<string, number>>({});
  const [geocodingJobId, setGeocodingJobId] = useState<string | null>(null);

  const viewJobDetails = (jobId: string) => {
    const currentPath = window.location.pathname;
    router.push(`${currentPath}?jobId=${jobId}`);
  };

  const fetchHomeLocation = useCallback(async () => {
    try {
      const response = await apiClient.fetch<{ success: boolean; data: HomeLocation }>("/locations/home");
      if (response.success) {
        setHomeLocation(response.data);
      }
    } catch (err) {
      console.log("No home location set");
    }
  }, []);

  const fetchJobs = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set("locationType", locationType);
      if (maxDistance) {
        const maxDistanceKm = parseFloat(maxDistance) * 1.60934;
        params.set("maxDistanceKm", maxDistanceKm.toString());
      }

      const response = await apiClient.fetch<{ success: boolean; data: JobLocation[] }>(
        `/locations/jobs?${params.toString()}`
      );

      if (response.success) {
        setJobs(response.data);
      }
    } catch (err: any) {
      setError(err.message || "Failed to fetch job locations");
    } finally {
      setLoading(false);
    }
  }, [locationType, maxDistance]);

  useEffect(() => {
    fetchHomeLocation();
    fetchJobs();
  }, [fetchHomeLocation, fetchJobs]);

  const handleSetHomeLocation = async () => {
    if (!homeAddress.trim()) return;

    try {
      setSettingHome(true);
      const response = await apiClient.fetch<{ success: boolean; data: any }>("/locations/home", {
        method: "POST",
        body: JSON.stringify({ address: homeAddress }),
      });

      if (response.success) {
        await fetchHomeLocation();
        await fetchJobs();
        setHomeAddress("");
      }
    } catch (err: any) {
      setError(err.message || "Failed to set home location");
    } finally {
      setSettingHome(false);
    }
  };

  const handleGeocodeAllJobs = async () => {
    try {
      setLoading(true);
      await apiClient.fetch("/locations/jobs/geocode-all", { method: "POST" });
      await fetchJobs();
    } catch (err: any) {
      setError(err.message || "Failed to geocode jobs");
    } finally {
      setLoading(false);
    }
  };

  const handleGeocodeJob = async (jobId: string) => {
    try {
      setGeocodingJobId(jobId);
      await apiClient.fetch(`/locations/jobs/${jobId}/geocode`, { method: "POST" });
      await fetchJobs();
    } catch (err: any) {
      setError(err.message || "Failed to geocode job");
    } finally {
      setGeocodingJobId(null);
    }
  };

  const toggleJobSelection = (jobId: string) => {
    setSelectedJobs((prev) =>
      prev.includes(jobId) ? prev.filter((id) => id !== jobId) : [...prev, jobId]
    );
  };

  const getLocationTypeBadge = (type: string | null) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      on_site: "default",
      hybrid: "secondary",
      remote: "outline",
    };
    return (
      <Badge variant={variants[type || "default"] || "default"}>
        {type?.replace("_", " ") || "Not Set"}
      </Badge>
    );
  };

  const formatCommute = (commute: CommuteInfo | null) => {
    if (!commute) return "N/A";

    const distance = `${commute.distanceMiles.toFixed(1)} mi`;

    if (commute.requiresFlight && commute.estimatedFlightMinutes) {
      const flightHours = Math.floor(commute.estimatedFlightMinutes / 60);
      const flightMins = commute.estimatedFlightMinutes % 60;
      const flightTime = flightHours > 0 ? `${flightHours}h ${flightMins}m` : `${flightMins} min`;
      return `${distance} / ~${flightTime} flight`;
    }

    return `${distance} / ~${commute.estimatedDriveMinutes} min drive`;
  };

  const mappableJobs = jobs.filter((job) => job.latitude !== null && job.longitude !== null);

  const groupedByLocation = mappableJobs.reduce((acc, job) => {
    const key = `${job.latitude},${job.longitude}`;
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(job);
    return acc;
  }, {} as Record<string, JobLocation[]>);

  const defaultCenter: [number, number] = [39.8283, -98.5795];
  const center: [number, number] =
    homeLocation?.latitude && homeLocation?.longitude
      ? [homeLocation.latitude, homeLocation.longitude]
      : mappableJobs.length > 0 && mappableJobs[0].latitude && mappableJobs[0].longitude
      ? [mappableJobs[0].latitude, mappableJobs[0].longitude]
      : defaultCenter;

  if (loading && jobs.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p>Loading job locations...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Job Location Map</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Home Location</Label>
              <div className="flex gap-2">
                <div className="flex-1">
                  <AddressAutocomplete
                    value={homeAddress}
                    onChange={setHomeAddress}
                    onSelect={(address) => setHomeAddress(address)}
                    placeholder="Start typing your address..."
                  />
                </div>
                <Button
                  onClick={handleSetHomeLocation}
                  disabled={settingHome || !homeAddress.trim()}
                  size="sm"
                  className="shrink-0"
                >
                  {settingHome ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-1" />
                      Setting...
                    </>
                  ) : (
                    "Set"
                  )}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Location Type</Label>
              <Select value={locationType} onValueChange={setLocationType}>
                <SelectTrigger>
                  <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent className="z-[9999]">
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="on_site">On-Site</SelectItem>
                  <SelectItem value="hybrid">Hybrid</SelectItem>
                  <SelectItem value="remote">Remote</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Max Distance (miles)</Label>
              <Input
                type="number"
                placeholder="No limit"
                value={maxDistance}
                onChange={(e) => setMaxDistance(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>&nbsp;</Label>
              <div className="flex items-center gap-2">
                <Button onClick={fetchJobs} variant="outline" size="sm">
                  Refresh
                </Button>
                <button
                  onClick={handleGeocodeAllJobs}
                  className="text-xs text-muted-foreground hover:text-foreground hover:underline"
                >
                  Map all jobs
                </button>
              </div>
            </div>
          </div>

          {error && <p className="mt-2 text-sm text-red-500">{error}</p>}

          <div className="mt-4 flex gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 bg-blue-500 rounded-full"></span>
              On-Site
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 bg-yellow-500 rounded-full"></span>
              Hybrid
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 bg-green-500 rounded-full"></span>
              Remote
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 bg-red-500 rounded-full"></span>
              Home
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="h-[500px] rounded-lg overflow-hidden">
            <MapContainer center={center} zoom={10} style={{ height: "100%", width: "100%" }}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {homeLocation?.latitude && homeLocation?.longitude && (
                <Marker position={[homeLocation.latitude, homeLocation.longitude]} icon={icons.home}>
                  <Popup>
                    <div className="p-2">
                      <h3 className="font-bold">Home</h3>
                      <p className="text-sm">{homeLocation.city}, {homeLocation.state}</p>
                    </div>
                  </Popup>
                </Marker>
              )}

              {Object.entries(groupedByLocation).map(([locationKey, jobsAtLocation]) => {
                const currentIndex = groupedJobIndex[locationKey] || 0;
                const currentJob = jobsAtLocation[currentIndex];
                const hasMultiple = jobsAtLocation.length > 1;

                return (
                  <Marker
                    key={locationKey}
                    position={[currentJob.latitude!, currentJob.longitude!]}
                    icon={icons[currentJob.locationType as keyof typeof icons] || icons.on_site}
                  >
                    <Popup>
                      <div className="p-2 min-w-[220px]">
                        {hasMultiple && (
                          <div className="flex items-center justify-between mb-2 pb-2 border-b">
                            <button
                              className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded disabled:opacity-50"
                              onClick={() => setGroupedJobIndex(prev => ({
                                ...prev,
                                [locationKey]: Math.max(0, currentIndex - 1)
                              }))}
                              disabled={currentIndex === 0}
                            >
                              ← Prev
                            </button>
                            <span className="text-xs text-muted-foreground">
                              {currentIndex + 1} of {jobsAtLocation.length} jobs
                            </span>
                            <button
                              className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded disabled:opacity-50"
                              onClick={() => setGroupedJobIndex(prev => ({
                                ...prev,
                                [locationKey]: Math.min(jobsAtLocation.length - 1, currentIndex + 1)
                              }))}
                              disabled={currentIndex === jobsAtLocation.length - 1}
                            >
                              Next →
                            </button>
                          </div>
                        )}
                        <h3 className="font-bold">{currentJob.title}</h3>
                        <p className="text-sm text-muted-foreground">{currentJob.company}</p>
                        <p className="text-sm">{currentJob.location}</p>
                        <div className="mt-2">
                          <Badge variant="outline">{currentJob.status}</Badge>
                        </div>
                        {currentJob.commute && (
                          <p className="mt-2 text-sm">
                            <strong>Commute:</strong> {formatCommute(currentJob.commute)}
                          </p>
                        )}
                        <div className="mt-2 flex gap-2">
                          <Button size="sm" variant="default" className="flex-1" onClick={() => viewJobDetails(currentJob.id)}>
                            View Job
                          </Button>
                          <Button size="sm" variant="outline" className="flex-1" onClick={() => toggleJobSelection(currentJob.id)}>
                            {selectedJobs.includes(currentJob.id) ? "Deselect" : "Compare"}
                          </Button>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}

              <FitBounds locations={mappableJobs} homeLocation={homeLocation} />
            </MapContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Jobs ({jobs.length} total, {mappableJobs.length} on map)</CardTitle>
        </CardHeader>
        <CardContent>
          {jobs.length === 0 && locationType !== "all" && (
            <div className="text-center py-4 text-muted-foreground">
              <p>No jobs match the "{locationType.replace("_", " ")}" filter.</p>
            </div>
          )}
          {locationType === "remote" && jobs.length > 0 && mappableJobs.length === 0 && (
            <div className="text-center py-2 mb-4 text-muted-foreground bg-muted/50 rounded-lg">
              <p className="text-sm">Remote jobs don't have map locations - they're listed below.</p>
            </div>
          )}
          {jobs.length > 0 && jobs.some(j => !j.latitude && j.locationType !== "remote") && (
            <div className="text-center py-2 mb-4 text-amber-600 bg-amber-50 rounded-lg">
              <p className="text-sm">Some jobs need geocoding. Click "Map all jobs" to find their locations.</p>
            </div>
          )}
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {jobs.map((job) => (
              <div
                key={job.id}
                className={`p-3 border rounded-lg flex justify-between items-center ${
                  selectedJobs.includes(job.id) ? "border-blue-500 bg-blue-50" : ""
                }`}
              >
                <div>
                  <h4 className="font-medium">{job.title}</h4>
                  <p className="text-sm text-muted-foreground">{job.company} - {job.location}</p>
                  <div className="mt-1 flex gap-2 items-center">
                    {getLocationTypeBadge(job.locationType)}
                    {job.commute && (
                      <span className="text-sm text-muted-foreground">{formatCommute(job.commute)}</span>
                    )}
                    {!job.latitude && job.locationType !== "remote" && (
                      <button
                        onClick={() => handleGeocodeJob(job.id)}
                        disabled={geocodingJobId === job.id}
                        className="text-xs text-blue-600 hover:text-blue-800 hover:underline disabled:opacity-50"
                      >
                        {geocodingJobId === job.id ? "Finding..." : "Find on map"}
                      </button>
                    )}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant={selectedJobs.includes(job.id) ? "default" : "outline"}
                  onClick={() => toggleJobSelection(job.id)}
                >
                  {selectedJobs.includes(job.id) ? "Selected" : "Compare"}
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {selectedJobs.length >= 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Location Comparison ({selectedJobs.length} jobs)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {jobs
                .filter((job) => selectedJobs.includes(job.id))
                .map((job) => (
                  <div key={job.id} className="p-4 border rounded-lg">
                    <h4 className="font-bold">{job.title}</h4>
                    <p className="text-sm">{job.company}</p>
                    <p className="text-sm text-muted-foreground">{job.location}</p>
                    <div className="mt-2 space-y-1 text-sm">
                      <p><strong>Type:</strong> {job.locationType?.replace("_", " ") || "Unknown"}</p>
                      {job.commute && (
                        <>
                          <p><strong>Distance:</strong> {job.commute.distanceMiles.toFixed(1)} miles</p>
                          <p><strong>Drive Time:</strong> ~{job.commute.estimatedDriveMinutes} min</p>
                          <p><strong>Transit:</strong> ~{job.commute.estimatedTransitMinutes} min</p>
                        </>
                      )}
                      {job.timezone && <p><strong>Timezone:</strong> {job.timezone}</p>}
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-2 w-full"
                      onClick={() => toggleJobSelection(job.id)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
