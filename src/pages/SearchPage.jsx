import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import SkinCard from "../components/SkinCard";
import SkinSearchSection from "../components/SkinSearchSection";
import { searchSkins, skinService } from "../service/service";

export default function SearchPage({ onSavedChange }) {
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const searchTerm = searchParams.get("q") || "";
	const [query, setQuery] = useState(searchTerm);
	const [results, setResults] = useState([]);
	const [savedIds, setSavedIds] = useState(() => skinService.getSaved().map((item) => item.id));
	const [viewMode, setViewMode] = useState("2d");
	const [loading, setLoading] = useState(Boolean(searchTerm));
	const [lookupError, setLookupError] = useState("");

	useEffect(() => {
		setQuery(searchTerm);
		setResults([]);
		setLookupError("");
		if (!searchTerm.trim()) {
			setLoading(false);
			return undefined;
		}

		let active = true;
		setLoading(true);
		searchSkins(searchTerm)
			.then((matches) => {
				if (!active) return;
				setResults(matches);
				setSavedIds(skinService.getSaved().map((item) => item.id));
			})
			.catch((lookupError) => {
				if (active) {
					setLookupError(lookupError.message || "Gagal mencari skin. Periksa username atau UUID.");
				}
			})
			.finally(() => {
				if (active) setLoading(false);
			});

		return () => {
			active = false;
		};
	}, [searchTerm]);

	function handleSearch(event) {
		event.preventDefault();
		const target = query.trim();
		if (!target) {
			navigate("/");
			return;
		}
		navigate(`/search?q=${encodeURIComponent(target)}`);
	}

	function handleToggleSave(skin) {
		const next = skinService.toggleSaved(skin);
		setSavedIds(next.map((item) => item.id));
		onSavedChange?.(next.length);
	}

	return (
		<div className="space-y-7 sm:space-y-8">
			<SkinSearchSection
				value={query}
				onChange={(event) => setQuery(event.target.value)}
				onSubmit={handleSearch}
			/>

			{results.length > 0 && (
				<div className="glass-surface flex items-center justify-between gap-3 rounded-2xl p-4">
					<div>
						<p className="text-sm font-semibold text-slate-900">Skin yang cocok</p>
						<p className="mt-0.5 text-xs text-slate-500">{results.length} hasil paling relevan</p>
					</div>
					<div aria-label="Mode preview" className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1">
						{["2d", "3d"].map((mode) => (
							<button
								key={mode}
								type="button"
								aria-pressed={viewMode === mode}
								onClick={() => setViewMode(mode)}
								className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
									viewMode === mode ? "bg-white text-blue-800 shadow-sm" : "text-slate-600 hover:text-slate-900"
								}`}
							>
								{mode.toUpperCase()}
							</button>
						))}
					</div>
				</div>
			)}

			{loading ? (
				<div className="glass-surface rounded-2xl px-5 py-14 text-center text-sm text-slate-500">
					Mencari skin...
				</div>
			) : lookupError ? (
				<div role="alert" className="glass-surface rounded-2xl border-red-200 px-5 py-10 text-center">
					<p className="text-sm font-semibold text-red-700">{lookupError}</p>
				</div>
			) : results.length > 0 ? (
				<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
					{results.map((skin) => (
						<SkinCard
							key={skin.id}
							skin={skin}
							viewMode={viewMode}
							saved={savedIds.includes(skin.id)}
							onToggleSave={handleToggleSave}
						/>
					))}
				</div>
			) : (
				<div className="glass-surface rounded-2xl px-5 py-14 text-center">
					<p className="text-sm font-semibold text-slate-800">Masukkan username atau UUID</p>
					<p className="mt-1 text-sm text-slate-500">Hasil pencarian akan tampil di halaman ini.</p>
				</div>
			)}
		</div>
	);
}
