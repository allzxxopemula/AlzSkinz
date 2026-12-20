import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import SkinCard from "../components/SkinCard";
import SkinSearchSection from "../components/SkinSearchSection";
import {
	CATEGORIES,
	dedupeSkinProfiles,
	resolveLiveSkins,
	skinService,
	YOUTUBER_SUBCATEGORIES,
} from "../service/service";

export default function HomePage({ onSavedChange }) {
	const navigate = useNavigate();
	const [query, setQuery] = useState("");
	const [category, setCategory] = useState("Semua");
	const [subCategory, setSubCategory] = useState("Semua");
	const [sortBy, setSortBy] = useState("trending");
	const [viewMode, setViewMode] = useState("2d");
	const [skins, setSkins] = useState(() => skinService.getFeatured());
	const [savedIds, setSavedIds] = useState(() => skinService.getSaved().map((item) => item.id));
	const [verificationError, setVerificationError] = useState("");

	useEffect(() => {
		if (category !== "YouTuber Indonesia") return;

		let active = true;
		setVerificationError("");
		const candidates = skinService
			.getFeatured()
			.filter((skin) => skin.group === "YouTuber Indonesia" && !skin.isLiveVerified);

		resolveLiveSkins(candidates)
			.then((resolved) => {
				if (!active) return;
				const skinsById = new Map(resolved.map((skin) => [skin.id, skin]));
				setSkins((current) =>
					current.map((skin) => skinsById.get(skin.id) || skin)
				);
			})
			.catch(() => {
				if (active) setVerificationError("Gagal memuat verifikasi creator. Coba muat ulang halaman.");
			});

		return () => {
			active = false;
		};
	}, [category]);

	function handleLookup(e) {
		e.preventDefault();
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
		if (onSavedChange) onSavedChange(next.length);
	}

	function handleCategoryChange(nextCategory) {
		setCategory(nextCategory);
		if (nextCategory !== "YouTuber Indonesia") {
			setSubCategory("Semua");
		}
	}

	const filteredSkins = useMemo(() => {
		const matchesFilters = (skin) => {
			const isTeamGroup = skin.group === "YouTuber Indonesia";
			const isTeamCategory = category === "YouTuber Indonesia";
			const matchCat =
				category === "Semua" ||
				(isTeamCategory && isTeamGroup) ||
				skin.category === category;
			const matchSubCategory =
				!isTeamCategory || subCategory === "Semua" || skin.subCategory === subCategory;
			return matchCat && matchSubCategory;
		};

		const matchedSkins = dedupeSkinProfiles(skins.filter(matchesFilters));
		if (sortBy === "rating") {
			return matchedSkins.sort((a, b) => (b.rating || 0) - (a.rating || 0));
		}
		if (sortBy === "name") {
			return matchedSkins.sort((a, b) => a.username.localeCompare(b.username));
		}
		return matchedSkins.sort((a, b) => (b.downloads || 0) - (a.downloads || 0));
	}, [skins, category, subCategory, sortBy]);
	const resultCount = filteredSkins.length;
	const showSubCategory = category === "YouTuber Indonesia";

	return (
		<div className="space-y-7 sm:space-y-8">
			<SkinSearchSection
				value={query}
				onChange={(event) => setQuery(event.target.value)}
				onSubmit={handleLookup}
			/>

			<section id="skin-catalog" className="space-y-3">
				<div className="flex flex-wrap items-end justify-between gap-2">
					<div>
						<h2 className="text-lg font-bold tracking-tight text-slate-950">Jelajahi kategori</h2>
					</div>
					<p className="text-xs text-slate-500">{resultCount} skin</p>
				</div>

				<nav aria-label="Filter kategori" className="horizontal-filter-scroll -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
					<div className="flex min-w-max gap-2 border-b border-slate-200">
						{CATEGORIES.map((cat) => (
							<button
								key={cat}
								type="button"
								aria-pressed={category === cat}
								onClick={() => handleCategoryChange(cat)}
								className={`border-b-2 px-1 py-2.5 text-xs font-medium transition sm:px-2 sm:text-sm ${
									category === cat
										? "border-blue-700 text-blue-800"
										: "border-transparent text-slate-500 hover:text-slate-900"
								}`}
							>
								{cat}
							</button>
						))}
					</div>
				</nav>
			</section>

			{showSubCategory && (
				<nav aria-label="Filter geng dan tim" className="horizontal-filter-scroll -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
					<div className="flex min-w-max items-center gap-2 border-b border-slate-200 pb-2">
						<span className="mr-1 text-xs font-medium text-slate-500">Geng / Tim</span>
						{YOUTUBER_SUBCATEGORIES.map((item) => (
							<button
								key={item}
								type="button"
								aria-pressed={subCategory === item}
								onClick={() => setSubCategory(item)}
								className={`rounded-full border px-3.5 py-2 text-xs font-medium transition ${
									subCategory === item
										? "border-blue-700 bg-blue-50 text-blue-800"
										: "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
								}`}
							>
								{item}
							</button>
						))}
					</div>
				</nav>
			)}
			{showSubCategory && verificationError && (
				<p role="alert" className="text-xs font-medium text-red-600">
					{verificationError}
				</p>
			)}

			<section aria-label="Pengaturan katalog" className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">Koleksi pilihan</p>
					<h2 className="mt-1 text-lg font-bold text-slate-900">Skin untuk dijelajahi</h2>
					<p className="mt-0.5 text-xs text-slate-500">Menampilkan {resultCount} hasil</p>
				</div>
				<div className="flex flex-wrap items-center gap-3">
					<label className="flex items-center gap-2 text-xs font-medium text-slate-600">
						Urutkan
						<select
							value={sortBy}
							onChange={(e) => setSortBy(e.target.value)}
							className="rounded-lg border border-slate-200 bg-white/90 px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
						>
							<option value="trending">Terpopuler</option>
							<option value="rating">Rating tertinggi</option>
							<option value="name">Nama (A–Z)</option>
						</select>
					</label>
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
			</section>

			{resultCount === 0 ? (
				<div className="rounded-xl border border-slate-200 bg-white px-5 py-14 text-center">
					<p className="text-sm font-semibold text-slate-800">Skin tidak ditemukan</p>
					<p className="mt-1 text-sm text-slate-500">
						Coba kata kunci lain atau pilih kategori yang berbeda.
					</p>
				</div>
			) : (
				<div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
					{filteredSkins.map((skin) => (
						<SkinCard
							key={skin.id}
							skin={skin}
							viewMode={viewMode}
							saved={savedIds.includes(skin.id)}
							onToggleSave={handleToggleSave}
						/>
					))}
				</div>
			)}
		</div>
	);
}
