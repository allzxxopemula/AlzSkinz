import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import SkinPreview from "./SkinPreview";
import SkinViewer3D from "./SkinViewer3D";

export default function SkinCard({
	skin,
	viewMode = "2d",
	saved = false,
	savedLabel = "✓ Tersimpan",
	onToggleSave,
}) {
	const cardRef = useRef(null);
	const [isNearViewport, setIsNearViewport] = useState(false);

	useEffect(() => {
		const card = cardRef.current;
		if (!card) return;
		if (typeof IntersectionObserver === "undefined") {
			setIsNearViewport(true);
			return;
		}

		const observer = new IntersectionObserver(
			([entry]) => setIsNearViewport(entry.isIntersecting),
			{ rootMargin: "150px" }
		);
		observer.observe(card);
		return () => observer.disconnect();
	}, []);

	return (
		<article ref={cardRef} className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_10px_28px_-24px_rgba(15,23,42,0.45)] transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_18px_36px_-26px_rgba(37,99,235,0.35)]">
			<div className="relative aspect-[4/5] overflow-hidden bg-slate-100">
				<span className="absolute left-2.5 top-2.5 z-10 rounded-lg border border-white/70 bg-white/90 px-2 py-1 text-[10px] font-semibold text-slate-700 shadow-sm backdrop-blur">
					{skin.tag || skin.category}
				</span>

				<span className="absolute right-2.5 top-2.5 z-10 rounded-lg border border-white/70 bg-white/90 px-2 py-1 text-[10px] font-semibold text-slate-700 shadow-sm backdrop-blur">
					★ {Number(skin.rating || 4.8).toFixed(1)}
				</span>

				{viewMode === "3d" && isNearViewport ? (
					<div className="absolute inset-0 flex items-center justify-center">
						<SkinViewer3D
							skinUrl={skin.skinUrl}
							skinUrls={skin.skinUrls}
							width={170}
							height={210}
							animation="none"
							zoom={0.8}
						/>
					</div>
				) : (
					<SkinPreview
						skin={skin}
						mode="body"
						className="h-full w-full object-contain [image-rendering:auto]"
					/>
				)}
			</div>

			<div className="flex flex-1 flex-col justify-between p-3 sm:p-3.5">
				<div className="min-w-0">
					<h2 className="truncate text-sm font-semibold text-slate-900">{skin.username}</h2>
					<p className="mt-1 truncate text-[11px] text-slate-500">
						{skin.tag ? "Sumber profil " : "Diunggah oleh "}
						<span className="font-medium text-slate-700">{skin.uploadedBy}</span>
					</p>
					<div className="mt-1.5 flex min-w-0 items-center gap-1">
						{skin.subCategory && (
							<span
								title={`Geng/Tim: ${skin.subCategory}`}
								className="min-w-0 truncate rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-medium text-slate-600"
							>
								Geng/Tim · {skin.subCategory}
							</span>
						)}
					</div>
					<div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-slate-500">
						<span>{(skin.downloads || 0).toLocaleString("id-ID")} unduhan</span>
						<span>{skin.model || "Classic"}</span>
					</div>
				</div>

				<div className="mt-3 flex items-center gap-1.5">
					<Link
						to={`/skin/${encodeURIComponent(skin.username)}`}
						state={{ skin }}
						className="flex-1 rounded-lg bg-blue-700 px-2 py-2.5 text-center text-[11px] font-semibold text-white transition hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
					>
						Lihat skin
					</Link>
					<button
						type="button"
						aria-label={`${saved ? "Hapus dari" : "Simpan ke"} koleksi ${skin.username}`}
						onClick={() => onToggleSave?.(skin)}
						className={`rounded-lg border px-2 py-2.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
							saved
								? "border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100"
								: "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
						}`}
					>
						{saved ? savedLabel : "Simpan"}
					</button>
				</div>
			</div>
		</article>
	);
}
