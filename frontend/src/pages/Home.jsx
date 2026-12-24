import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UsersRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { Button, EmptyState, Field, Photo, SectionTitle, Spinner } from "../components/UI";

const majorIndianCities = [
  "Ahmedabad",
  "Bengaluru",
  "Bhopal",
  "Chandigarh",
  "Chennai",
  "Coimbatore",
  "Delhi",
  "Hyderabad",
  "Indore",
  "Jaipur",
  "Kochi",
  "Kolkata",
  "Kurnool",
  "Lucknow",
  "Mumbai",
  "Nagpur",
  "Pune",
  "Secunderabad",
  "Surat",
  "Vijayawada",
  "Visakhapatnam",
  "Warangal",
];

const pageSize = 12;
const directoryRequestTimeout = 30000;
const catalogRequests = new Map();

const getCatalogRequest = (resource, params = {}) => {
  const key = JSON.stringify([resource, params]);
  if (!catalogRequests.has(key)) {
    const request = api.get(resource, { params, timeout: directoryRequestTimeout })
      .finally(() => catalogRequests.delete(key));
    catalogRequests.set(key, request);
  }
  return catalogRequests.get(key);
};

const getDirectoryErrorMessage = (requestError) => {
  if (requestError.code === "ECONNABORTED" || requestError.code === "ETIMEDOUT") {
    return "The care directory is taking longer than expected. Please try again.";
  }
  return requestError.response?.data?.message || "The care directory could not be loaded. Check your connection and try again.";
};

const filterKey = (filters = {}) => JSON.stringify([
  filters.city?.trim() || "",
  filters.specialization || "",
]);

const scrollToDoctors = () => {
  window.requestAnimationFrame(() => {
    document.getElementById("doctors")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
};

const fetchCatalog = async (filters = {}) => {
  const clinicParams = {};
  const doctorParams = {};
  if (filters.city) {
    clinicParams.city = filters.city;
    doctorParams.city = filters.city;
  }
  if (filters.specialization) doctorParams.specialization = filters.specialization;
  const [clinicResponse, doctorResponse] = await Promise.all([
    getCatalogRequest("/clinics", clinicParams),
    getCatalogRequest("/doctors", doctorParams),
  ]);
  return {
    clinics: clinicResponse.data.clinics || [],
    doctors: doctorResponse.data.doctors || [],
  };
};

export default function Home() {
  const [clinics, setClinics] = useState([]);
  const [networkClinics, setNetworkClinics] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [specializations, setSpecializations] = useState([]);
  const [liveCities, setLiveCities] = useState([]);
  const [networkStats, setNetworkStats] = useState({ cityCount: 0, clinicCount: 0, doctorCount: 0 });
  const [city, setCity] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [cityOpen, setCityOpen] = useState(false);
  const [activeCityIndex, setActiveCityIndex] = useState(0);
  const [clinicLimit, setClinicLimit] = useState(pageSize);
  const [doctorLimit, setDoctorLimit] = useState(pageSize);
  const [showAllCities, setShowAllCities] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const cityInputRef = useRef(null);
  const cityContainerRef = useRef(null);
  const lastLoadedFilters = useRef(null);

  const citySuggestions = useMemo(() => {
    const optionsByValue = new Map(
      majorIndianCities.map((name) => [name.toLowerCase(), { label: name, value: name }])
    );
    optionsByValue.set("vizag", { label: "Vizag (Visakhapatnam)", value: "Visakhapatnam" });
    liveCities.forEach((value) => {
      const normalizedValue = value.trim();
      if (normalizedValue && !optionsByValue.has(normalizedValue.toLowerCase())) {
        optionsByValue.set(normalizedValue.toLowerCase(), {
          label: normalizedValue,
          value: normalizedValue,
        });
      }
    });

    const query = city.trim().toLocaleLowerCase();
    return [...optionsByValue.values()]
      .filter((option) => !query || option.label.toLocaleLowerCase().includes(query))
      .slice(0, 8);
  }, [city, liveCities]);

  const cityCounts = useMemo(() => {
    const counts = new Map();
    networkClinics.forEach((clinic) => {
      counts.set(clinic.city, (counts.get(clinic.city) || 0) + 1);
    });
    return counts;
  }, [networkClinics]);

  const loadCatalog = async (filters = {}) => {
    const requestedFilters = filterKey(filters);
    if (lastLoadedFilters.current === requestedFilters) {
      scrollToDoctors();
      return;
    }

    setSearching(true);
    setClinicLimit(pageSize);
    setDoctorLimit(pageSize);
    setError("");
    try {
      const { clinics: clinicResults, doctors: doctorResults } = await fetchCatalog(filters);
      setClinics(clinicResults);
      setDoctors(doctorResults);
      lastLoadedFilters.current = requestedFilters;
      scrollToDoctors();
      if (!filters.city && !filters.specialization) {
        setNetworkClinics(clinicResults);
        setLiveCities([...new Set(clinicResults.map((clinic) => clinic.city).filter(Boolean))]);
        setNetworkStats({
          cityCount: new Set(clinicResults.map((clinic) => clinic.city).filter(Boolean)).size,
          clinicCount: clinicResults.length,
          doctorCount: doctorResults.length,
        });
      }
    } catch (requestError) {
      setError(getDirectoryErrorMessage(requestError));
    } finally {
      setLoading(false);
      setSearching(false);
    }
  };

  useEffect(() => {
    let active = true;
    const loadInitialCatalog = async () => {
      try {
        const { clinics: clinicResults, doctors: doctorResults } = await fetchCatalog();
        if (!active) return;
        setClinics(clinicResults);
        setDoctors(doctorResults);
        lastLoadedFilters.current = filterKey();
        setNetworkClinics(clinicResults);
        setLiveCities([...new Set(clinicResults.map((clinic) => clinic.city).filter(Boolean))]);
        setNetworkStats({
          cityCount: new Set(clinicResults.map((clinic) => clinic.city).filter(Boolean)).size,
          clinicCount: clinicResults.length,
          doctorCount: doctorResults.length,
        });
      } catch (requestError) {
        if (active) {
          setError(getDirectoryErrorMessage(requestError));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadInitialCatalog();
    getCatalogRequest("/clinics/specializations")
      .then(({ data }) => {
        if (active) setSpecializations(data.specializations || []);
      })
      .catch((requestError) => {
        if (active) setError(getDirectoryErrorMessage(requestError));
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const closeWhenOutside = (event) => {
      if (!cityContainerRef.current?.contains(event.target)) setCityOpen(false);
    };
    document.addEventListener("pointerdown", closeWhenOutside);
    return () => document.removeEventListener("pointerdown", closeWhenOutside);
  }, []);

  const handleSearch = (event) => {
    event.preventDefault();
    setCityOpen(false);
    loadCatalog({ city: city.trim(), specialization });
  };

  const selectCity = (selectedCity) => {
    setCity(selectedCity);
    setCityOpen(false);
    setActiveCityIndex(0);
    cityInputRef.current?.blur();
    loadCatalog({ city: selectedCity, specialization });
  };

  const handleCityKeyDown = (event) => {
    if (event.key === "Escape") {
      setCityOpen(false);
      return;
    }
    if (!cityOpen || citySuggestions.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveCityIndex((index) => (index + 1) % citySuggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveCityIndex((index) => (index - 1 + citySuggestions.length) % citySuggestions.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      selectCity(citySuggestions[activeCityIndex]?.value || citySuggestions[0].value);
    }
  };

  const chooseSpecialization = (name) => {
    setSpecialization(name);
    loadCatalog({ city: city.trim(), specialization: name });
  };

  const jumpToCity = (name) => {
    setCity(name);
    setSpecialization("");
    loadCatalog({ city: name });
    document.getElementById("clinics")?.scrollIntoView({ behavior: "smooth" });
  };

  const exploreList = showAllCities ? majorIndianCities : majorIndianCities.slice(0, 12);
  const visibleClinics = clinics.slice(0, clinicLimit);
  const visibleDoctors = doctors.slice(0, doctorLimit);

  return (
    <main>
      <section className="relative min-h-[650px] overflow-visible bg-slate-950 md:min-h-[690px]">
        <Photo
          src="https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=2400&q=90"
          alt="Modern hospital campus and emergency entrance"
          className="absolute inset-0"
          imageClassName="object-[center_45%]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-slate-950/15" />
        <div className="relative mx-auto flex min-h-[650px] max-w-[1440px] flex-col justify-center px-4 pb-24 pt-16 md:min-h-[690px] lg:px-8">
          <div className="max-w-4xl text-white">
            <div className="mb-5 inline-flex items-center gap-2 border-l-2 border-teal-300 pl-3 text-xs font-bold uppercase tracking-[0.18em] text-teal-100">
              <ShieldCheck className="h-4 w-4" />
              MediBook · India care network
            </div>
            <h1 className="max-w-3xl font-heading text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl md:text-7xl">
              Find care.<br />Move forward.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-white/85 md:text-lg">
              Compare trusted hospitals and specialists, then book a confirmed appointment online.
            </p>
            <div className="mt-8 flex flex-wrap gap-x-7 gap-y-3 border-t border-white/25 pt-5 text-sm font-semibold text-white">
              <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4 text-teal-300" /> {networkStats.cityCount || "—"} cities</span>
              <span className="inline-flex items-center gap-2"><Building2 className="h-4 w-4 text-teal-300" /> {networkStats.clinicCount || "—"} hospitals</span>
              <span className="inline-flex items-center gap-2"><UsersRound className="h-4 w-4 text-teal-300" /> {networkStats.doctorCount || "—"} doctors</span>
              <span className="inline-flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-teal-300" /> Live slot booking</span>
            </div>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 translate-y-1/2 px-4">
          <form onSubmit={handleSearch} className="mx-auto grid max-w-5xl gap-3 border border-slate-200 bg-white p-3 shadow-2xl md:grid-cols-[1fr_1fr_auto] md:items-end md:gap-3 md:p-4">
            <div className="relative" ref={cityContainerRef}>
              <Field
                label="City"
                placeholder="Search any Indian city"
                value={city}
                onChange={(event) => {
                  setCity(event.target.value);
                  setActiveCityIndex(0);
                  setCityOpen(true);
                }}
                onFocus={() => setCityOpen(true)}
                onKeyDown={handleCityKeyDown}
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={cityOpen}
                aria-controls="city-suggestions"
                aria-activedescendant={cityOpen && citySuggestions[activeCityIndex] ? `city-option-${activeCityIndex}` : undefined}
                inputRef={cityInputRef}
              />
              {cityOpen && (
                <div id="city-suggestions" role="listbox" aria-label="Indian cities" className="absolute left-0 right-0 top-full z-40 mt-2 max-h-72 overflow-y-auto border border-slate-200 bg-white p-1.5 shadow-xl">
                  {citySuggestions.length ? citySuggestions.map((suggestion, index) => (
                    <button
                      type="button"
                      role="option"
                      aria-selected={index === activeCityIndex}
                      id={`city-option-${index}`}
                      key={suggestion.label}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => selectCity(suggestion.value)}
                      className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-sm transition ${index === activeCityIndex ? "bg-teal-50 text-teal-900" : "text-slate-700 hover:bg-slate-50"}`}
                    >
                      <MapPin className="h-4 w-4 shrink-0 text-teal-700" />
                      <span>{suggestion.label}</span>
                    </button>
                  )) : <p className="px-3 py-3 text-sm text-slate-500">No matching cities found.</p>}
                </div>
              )}
            </div>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Specialty</span>
              <select value={specialization} onChange={(event) => setSpecialization(event.target.value)} className="w-full border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15">
                <option value="">All specialties</option>
                {specializations.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
              </select>
            </label>
            <Button type="submit" className="h-[46px] rounded-none px-6" disabled={searching}>
              <Search className="h-4 w-4" /> {searching ? "Searching" : "Find care"}
            </Button>
          </form>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 pb-16 pt-28 lg:px-8">
        <section className="mb-14">
          <SectionTitle
            eyebrow="The MediBook network"
            title="Explore by city"
            description="See verified hospitals and available specialists near you."
            action={<span className="text-sm font-bold text-slate-600">{networkStats.cityCount || 0} cities · {networkStats.clinicCount || 0} hospitals</span>}
          />
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {exploreList.map((name) => (
              <button
                type="button"
                key={name}
                onClick={() => jumpToCity(name)}
                className="group flex items-center justify-between border border-slate-200 bg-white px-4 py-3 text-left transition hover:border-teal-700 hover:bg-teal-50"
              >
                <span className="flex items-center gap-2.5 font-heading text-sm font-bold text-slate-900">
                  <MapPin className="h-4 w-4 text-teal-700" /> {name}
                </span>
                <span className="text-xs font-semibold text-slate-500">{cityCounts.get(name) || 0} hospitals</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setShowAllCities((current) => !current)} className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-teal-800 hover:text-teal-900">
            {showAllCities ? "Show fewer cities" : "Explore all cities"} <ArrowRight className="h-4 w-4" />
          </button>
        </section>

        <section className="mb-14">
          <div className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-700"><Sparkles className="h-4 w-4 text-teal-700" /> Browse by specialty</div>
          <div className="flex flex-wrap gap-2">
            {(specializations.length ? specializations : [{ id: "general", name: "General Medicine" }, { id: "cardio", name: "Cardiology" }, { id: "derm", name: "Dermatology" }, { id: "pedia", name: "Pediatrics" }]).map((item) => (
              <button key={item.id} onClick={() => chooseSpecialization(item.name)} className={`border px-4 py-2 text-sm font-semibold transition ${specialization === item.name ? "border-teal-800 bg-teal-800 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-teal-600 hover:bg-teal-50"}`}>
                {item.name}
              </button>
            ))}
          </div>
        </section>

        <section id="clinics" className="mb-16 scroll-mt-24">
          <SectionTitle
            eyebrow="Hospitals"
            title="Hospitals in the network"
            description={`${clinics.length} approved facilities${city ? ` in ${city}` : ""}.`}
          />
          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-[350px] animate-pulse border border-slate-200 bg-white"><div className="h-48 bg-slate-100" /><div className="space-y-3 p-5"><div className="h-4 w-2/3 bg-slate-100" /><div className="h-3 w-1/2 bg-slate-100" /></div></div>)}</div>
          ) : visibleClinics.length ? (
            <>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visibleClinics.map((clinic) => (
                  <article key={clinic._id} className="group overflow-hidden border border-slate-200 bg-white transition hover:border-teal-700 hover:shadow-lg">
                    <Link to={`/clinics/${clinic._id}`} className="block">
                      <div className="relative h-52 bg-slate-200">
                        <Photo src={clinic.imageUrl || clinic.logoUrl} alt={`${clinic.name} hospital`} fallbackLabel={clinic.name} className="absolute inset-0" />
                        <span className="absolute left-3 top-3 bg-white px-3 py-1 text-xs font-bold text-slate-800">{clinic.city}</span>
                        <span className="absolute right-3 top-3 inline-flex items-center gap-1 bg-teal-800 px-2.5 py-1 text-xs font-bold text-white"><BadgeCheck className="h-3.5 w-3.5" /> Approved</span>
                      </div>
                      <div className="p-5">
                        <h3 className="font-heading text-lg font-extrabold leading-snug text-slate-950 group-hover:text-teal-800">{clinic.name}</h3>
                        <p className="mt-2 line-clamp-1 text-sm text-slate-600">{clinic.address}</p>
                        <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 text-sm">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700"><Stethoscope className="h-4 w-4 text-teal-700" /> {clinic.doctorCount || 0} available doctors</span>
                          <span className="inline-flex items-center gap-1 font-bold text-teal-800">View hospital &amp; doctors <ArrowRight className="h-4 w-4" /></span>
                        </div>
                      </div>
                    </Link>
                  </article>
                ))}
              </div>
              {clinics.length > clinicLimit && (
                <div className="mt-7 text-center">
                  <Button variant="secondary" className="rounded-none border-slate-400 px-7" onClick={() => setClinicLimit((limit) => limit + pageSize)}>Load more hospitals</Button>
                </div>
              )}
            </>
          ) : (
            <EmptyState title="No hospitals found" description="Try a different city or specialty filter." />
          )}
        </section>

        <section id="doctors" className="mb-14 scroll-mt-24">
          <SectionTitle
            eyebrow="Care teams"
            title="Book a doctor"
            description={`${doctors.length} available specialists${city ? ` in ${city}` : ""}.`}
          />
          {error && <div role="alert" className="mb-5 border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">{error}</div>}
          {loading ? <Spinner label="Loading available doctors" /> : visibleDoctors.length ? (
            <>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visibleDoctors.map((doctor) => (
                  <article key={doctor._id} className="flex min-h-[190px] gap-4 border border-slate-200 bg-white p-4 transition hover:border-teal-700 hover:shadow-md">
                    <Photo
                      src={doctor.avatarUrl}
                      alt={doctor.userId?.name || "Doctor"}
                      fallbackLabel={doctor.userId?.name}
                      imageClassName="object-top"
                      className="h-24 w-24 shrink-0 rounded-xl border border-slate-200 bg-slate-100"
                    />
                    <div className="flex min-w-0 flex-1 flex-col items-start">
                      <span className="bg-teal-50 px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-teal-900">{doctor.specialization}</span>
                      <div className="mt-2 flex min-w-0 items-center gap-1.5">
                        <h3 className="truncate font-heading text-base font-extrabold text-slate-950">{doctor.userId?.name || "MediBook Doctor"}</h3>
                        <span title="Verified doctor" className="inline-flex shrink-0 text-emerald-700"><BadgeCheck className="h-4 w-4" /><span className="sr-only">Verified</span></span>
                      </div>
                      <p className="mt-1 w-full truncate text-xs font-medium text-slate-600">{doctor.clinicId?.name} · {doctor.clinicId?.city}</p>
                      <p className="mt-1 text-xs text-slate-500">{doctor.experienceYears} yrs · ₹{doctor.consultationFee}</p>
                      <Link to={`/doctors/${doctor._id}/book`} className="mt-auto inline-flex w-full items-center justify-center gap-2 bg-teal-700 px-3 py-2 text-sm font-bold text-white transition-colors hover:bg-teal-800">
                        Book Slot <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
              {doctors.length > doctorLimit && (
                <div className="mt-7 text-center">
                  <Button variant="secondary" className="rounded-none border-slate-400 px-7" onClick={() => setDoctorLimit((limit) => limit + pageSize)}>Load more doctors</Button>
                </div>
              )}
            </>
          ) : (
            <EmptyState title="No doctors found" description="There are no available doctors matching your current filters." />
          )}
        </section>
      </div>
    </main>
  );
}
