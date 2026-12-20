import { useState } from "react";
import { Link } from "react-router-dom";
import SkinCard from "../components/SkinCard";
import { skinService } from "../service/service";

export default function SavedPage({ onSavedChange }) {
	const [items, setItems] = useState(() => skinService.getSaved());
	const [viewMode, setViewMode] = useState("2d");

	function handleToggleSave(skin) {
		const next = skinService.toggleSaved(skin);
		setItems(next);
		if (onSavedChange) onSavedChange(next.length);
	}

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<p className="text-[11px] font-bold uppercase tracking-[0.16em] text-blue-600">Koleksi pribadimu</p>
					<h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">Skin Tersimpan</h1>
					<p className="mt-1 text-sm text-slate-500">
						Disimpan lokal di browser kamu ({items.length} item).
					</p>
				</div>

				<div className="flex items-center gap-2">
					<div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
						<button
							type="button"
							onClick={() => setViewMode("2d")}
							className={`rounded-md px-3 py-1 text-xs font-bold ${
								viewMode === "2d" ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"
							}`}
						>
							2D
						</button>
						<button
							type="button"
							onClick={() => setViewMode("3d")}
							className={`rounded-md px-3 py-1 text-xs font-bold ${
								viewMode === "3d" ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"
							}`}
						>
							3D
						</button>
					</div>

					<Link
						to="/"
						className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
					>
						+ Cari Skin
					</Link>
				</div>
			</div>

			{items.length === 0 ? (
				<div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-sm">
					<div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-2xl text-blue-600">♡</div>
					<p className="mt-4 text-base font-bold text-slate-800">Koleksimu masih kosong</p>
					<p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-slate-500">
						Jelajahi katalog dan simpan skin yang kamu suka. Koleksi ini hanya tersimpan di browser ini.
					</p>
					<Link to="/" className="mt-5 inline-flex rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700">
						Jelajahi skin
					</Link>
				</div>
			) : (
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
					{items.map((skin) => (
						<SkinCard
							key={skin.id}
							skin={skin}
							viewMode={viewMode}
							saved={true}
							savedLabel="Hapus"
							onToggleSave={handleToggleSave}
						/>
					))}
				</div>
			)}
		</div>
	);
}
