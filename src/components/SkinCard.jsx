import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import SkinPreview from "./SkinPreview";
import SkinViewer3D from "./SkinViewer3D";

export default function SkinCard({
	skin,
	viewMode = "2d",
	saved = false,
	onToggleSave,
}) {
	const cardRef = useRef(null);
	const viewerPointerRef = useRef({ pointerId: null, x: 0, y: 0, dragged: false });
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

	function handleViewerPointerDown(event) {
		if (event.target.tagName !== "CANVAS") return;
		viewerPointerRef.current = {
			pointerId: event.pointerId,
			x: event.clientX,
			y: event.clientY,
			dragged: false,
		};
	}

	function handleViewerPointerMove(event) {
		const pointer = viewerPointerRef.current;
		if (pointer.pointerId !== event.pointerId || pointer.dragged) return;
		if (Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) >= 6) {
			pointer.dragged = true;
		}
	}

	function handleViewerPointerUp(event) {
		if (viewerPointerRef.current.pointerId === event.pointerId) {
			viewerPointerRef.current.pointerId = null;
		}
	}

	function handleViewerPointerCancel(event) {
		if (viewerPointerRef.current.pointerId === event.pointerId) {
			viewerPointerRef.current = { pointerId: null, x: 0, y: 0, dragged: false };
		}
	}

	function handleViewerClick(event) {
		if (event.detail === 0 || !viewerPointerRef.current.dragged) return;
		event.preventDefault();
		event.stopPropagation();
		viewerPointerRef.current.dragged = false;
	}

	return (
		<article ref={cardRef} className="group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_10px_28px_-24px_rgba(15,23,42,0.45)] transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_18px_36px_-26px_rgba(37,99,235,0.35)]">
			<Link
				to={`/skin/${encodeURIComponent(skin.username)}`}
				state={{ skin }}
				draggable={false}
				onDragStart={(event) => event.preventDefault()}
				className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
			>
				<div className="relative aspect-[4/5] overflow-hidden bg-slate-100">
					<span className="absolute left-2.5 top-2.5 z-10 rounded-lg border border-white/70 bg-white/90 px-2 py-1 text-[10px] font-semibold text-slate-700 shadow-sm backdrop-blur">
						{skin.tag || skin.category}
					</span>

					<span className="absolute right-2.5 top-2.5 z-10 rounded-lg border border-white/70 bg-white/90 px-2 py-1 text-[10px] font-semibold text-slate-700 shadow-sm backdrop-blur">
						★ {Number(skin.rating || 4.8).toFixed(1)}
					</span>

					{viewMode === "3d" && isNearViewport ? (
						<div
							className="absolute inset-0 flex items-center justify-center"
							onPointerDownCapture={handleViewerPointerDown}
							onPointerMoveCapture={handleViewerPointerMove}
							onPointerUpCapture={handleViewerPointerUp}
							onPointerCancelCapture={handleViewerPointerCancel}
							onClickCapture={handleViewerClick}
						>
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

				<div className="flex flex-1 flex-col justify-between p-3 pr-12 sm:p-3.5 sm:pr-12">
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
						<div className="mt-2 flex items-center gap-2 text-[10px] text-slate-500">
							<span>{(skin.downloads || 0).toLocaleString("id-ID")} unduhan</span>
						</div>
					</div>
				</div>
			</Link>
			<button
				type="button"
				aria-label={`${saved ? "Hapus dari" : "Simpan ke"} koleksi ${skin.username}`}
				aria-pressed={saved}
				title={`${saved ? "Hapus dari" : "Simpan ke"} koleksi`}
				onClick={(event) => {
					event.preventDefault();
					event.stopPropagation();
					onToggleSave?.(skin);
				}}
				className={`absolute bottom-2.5 right-2.5 z-10 flex h-10 w-10 items-center justify-center rounded-full border shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
					saved
						? "border-amber-300 bg-amber-50 text-amber-500 hover:bg-amber-100"
						: "border-slate-200 bg-white text-slate-400 hover:border-amber-300 hover:text-amber-500"
				}`}
			>
				<svg aria-hidden="true" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} className="h-4 w-4">
					<path d="m12 3 2.78 5.63 6.21.9-4.5 4.39 1.06 6.19L12 17.19l-5.55 2.92 1.06-6.19-4.5-4.39 6.21-.9L12 3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
				</svg>
			</button>
		</article>
	);
}
