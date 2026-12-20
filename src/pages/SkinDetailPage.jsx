import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import SkinPreview from "../components/SkinPreview";
import SkinViewer3D from "../components/SkinViewer3D";
import { skinService } from "../service/service";

function formatUploadDate(value) {
	const date = new Date(`${value || "2025-06-01"}T00:00:00`);
	return new Intl.DateTimeFormat("id-ID", {
		day: "numeric",
		month: "long",
		year: "numeric",
	}).format(date);
}

export default function SkinDetailPage({ onSavedChange }) {
	const { username } = useParams();
	const location = useLocation();
	const [skin, setSkin] = useState(location.state?.skin || null);
	const [loading, setLoading] = useState(!location.state?.skin);
	const [error, setError] = useState("");
	const [mode, setMode] = useState("3d");
	const [animation, setAnimation] = useState("walk");
	const [autoRotate, setAutoRotate] = useState(false);
	const [editedTextureUrl] = useState(location.state?.editedTextureUrl || "");
	const [saved, setSaved] = useState(false);
	const [copied, setCopied] = useState("");
	const [copyError, setCopyError] = useState("");
	const [downloadError, setDownloadError] = useState("");
	const [downloading, setDownloading] = useState(false);
	const previewSkin = useMemo(() => {
		if (!skin || !editedTextureUrl) return skin;
		return { ...skin, skinUrl: editedTextureUrl, skinUrls: [editedTextureUrl] };
	}, [skin, editedTextureUrl]);

	useEffect(() => {
		let active = true;
		async function load() {
			if (location.state?.skin) {
				setSaved(skinService.isSaved(location.state.skin.id));
				if (!location.state.skin.uuid) {
					try {
						const fresh = await skinService.lookup(location.state.skin.username);
						if (active) {
							setSkin(fresh);
							setSaved(skinService.isSaved(fresh.id));
						}
					} catch {
						// Keep the catalog entry available when profile lookup is unavailable.
					}
				}
				return;
			}

			setLoading(true);
			setError("");
			try {
				const data = await skinService.lookup(username);
				if (!active) return;
				setSkin(data);
				setSaved(skinService.isSaved(data.id));
			} catch (err) {
				if (!active) return;
				setError(err.message || "Gagal memuat detail skin.");
			} finally {
				if (active) setLoading(false);
			}
		}
		load();
		return () => {
			active = false;
		};
	}, [username, location.state]);

	async function copyText(text, label) {
		setCopyError("");
		if (!navigator.clipboard?.writeText) {
			setCopyError("Clipboard tidak tersedia di browser ini.");
			return;
		}

		try {
			await navigator.clipboard.writeText(text);
			setCopied(label);
			setTimeout(() => setCopied(""), 1500);
		} catch {
			setCopyError("Gagal menyalin. Periksa izin clipboard browser kamu.");
		}
	}

	async function downloadSkin() {
		setDownloading(true);
		setDownloadError("");
		try {
			const response = await fetch(previewSkin.skinUrl);
			if (!response.ok) throw new Error("Skin image request failed.");
			const blob = await response.blob();
			if (!blob.size) throw new Error("Skin image is empty.");

			const downloadUrl = URL.createObjectURL(blob);
			const link = document.createElement("a");
			const filename = `${String(skin.username || "skin").replace(/[<>:"/\\|?*]/g, "_")}.png`;
			link.href = downloadUrl;
			link.download = filename;
			document.body.append(link);
			link.click();
			link.remove();
			window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
		} catch {
			setDownloadError("PNG gagal diunduh. Coba lagi atau gunakan Salin URL.");
		} finally {
			setDownloading(false);
		}
	}

	function handleToggleSave() {
		if (!skin) return;
		const next = skinService.toggleSaved(skin);
		setSaved(next.some((item) => item.id === skin.id));
		onSavedChange?.(next.length);
	}

	if (loading) {
		return (
			<div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
				Memuat detail skin...
			</div>
		);
	}

	if (error) {
		return (
			<div className="rounded-lg border border-red-200 bg-white p-6 text-red-700">
				<p className="text-sm font-semibold">{error}</p>
				<Link to="/" className="mt-3 inline-block text-sm font-medium underline">
					Kembali ke katalog
				</Link>
			</div>
		);
	}

	if (!skin) return null;

	const metadata = [
		{ label: "Username", value: skin.username },
		{ label: "UUID", value: skin.uuid || "Belum tersedia" },
		{ label: "Kategori", value: skin.category },
		{ label: "Model", value: skin.model || "Classic" },
		{ label: "Format", value: "PNG · 64 × 64 px" },
		{ label: skin.tag ? "Diperiksa" : "Diunggah", value: formatUploadDate(skin.uploadedAt) },
	];

	return (
		<div className="space-y-5">
			<Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-950">
				<span aria-hidden="true">←</span> Kembali ke katalog
			</Link>

			<section className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
				<div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
					<div className="flex h-[58px] items-center justify-between border-b border-slate-200 px-4">
						<h2 className="text-sm font-semibold text-slate-900">Preview skin</h2>
						<div aria-label="Mode preview" className="inline-flex rounded-md border border-slate-300 p-1">
							{[
								{ id: "3d", label: "3D" },
								{ id: "2d", label: "2D PNG" },
							].map((item) => (
								<button
									key={item.id}
									type="button"
									aria-pressed={mode === item.id}
									onClick={() => setMode(item.id)}
									className={`min-h-10 rounded px-3 py-1.5 text-xs font-semibold transition ${
										mode === item.id
											? "bg-slate-900 text-white"
											: "text-slate-600 hover:bg-slate-100"
									}`}
								>
									{item.label}
								</button>
							))}
						</div>
					</div>

					<div className="relative flex aspect-[4/5] w-full items-center justify-center overflow-hidden bg-[#f1f2f3] p-5">
						{mode === "3d" ? (
							<SkinViewer3D
								skinUrl={previewSkin.skinUrl}
								skinUrls={previewSkin.skinUrls}
								width={300}
								height={375}
								animation={animation}
								autoRotate={autoRotate}
								zoom={0.85}
							/>
						) : (
							<SkinPreview
								skin={previewSkin}
								mode="skin"
								className="h-[72%] w-[72%] object-contain [image-rendering:pixelated]"
							/>
						)}
					</div>

					<div className="flex min-h-[68px] flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-2.5 py-2.5 sm:px-4">
						{mode === "3d" ? (
							<>
								<div className="flex min-w-0 flex-wrap gap-0.5 sm:gap-1">
									{[
										{ id: "walk", label: "Jalan" },
										{ id: "run", label: "Lari" },
										{ id: "idle", label: "Diam" },
										{ id: "none", label: "Stop" },
									].map((item) => (
										<button
											key={item.id}
											type="button"
											aria-pressed={animation === item.id}
											onClick={() => setAnimation(item.id)}
											className={`min-h-10 rounded px-1.5 py-1.5 text-[11px] font-medium sm:px-2 sm:text-xs ${
												animation === item.id
													? "bg-slate-200 text-slate-900"
													: "text-slate-500 hover:bg-slate-100"
											}`}
										>
											{item.label}
										</button>
									))}
								</div>
								<button
									type="button"
									onClick={() => setAutoRotate((previous) => !previous)}
									className="min-h-10 rounded px-2 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100 sm:text-xs"
								>
									Rotasi {autoRotate ? "aktif" : "nonaktif"}
								</button>
							</>
						) : (
							<p className="px-1 text-xs text-slate-500">
								Tekstur mentah PNG · Klik unduh untuk menyimpan
							</p>
						)}
					</div>
				</div>

				<div className="rounded-lg border border-slate-200 bg-white">
					<div className="border-b border-slate-200 p-4 sm:p-5">
						<div className="flex flex-wrap items-center gap-2">
							<span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
								{skin.category}
							</span>
							{skin.tag && (
								<span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
									{skin.tag}
								</span>
							)}
						</div>
						<div className="mt-2 flex flex-wrap items-start justify-between gap-3">
							<div className="min-w-0">
								<h1 className="break-words text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
									{skin.username}
								</h1>
							</div>
							<div className="flex shrink-0 gap-2">
								<Link
									to={`/skin/${encodeURIComponent(skin.username)}/edit`}
									state={{ skin, editedTextureUrl }}
									className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
								>
									Edit skin
								</Link>
								<button
									type="button"
									onClick={handleToggleSave}
									className={`rounded-md border px-3 py-2 text-sm font-semibold ${
										saved
											? "border-slate-300 bg-slate-100 text-slate-800"
											: "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
									}`}
								>
									{saved ? "Tersimpan" : "Simpan"}
								</button>
							</div>
						</div>
					</div>

					<div className="grid grid-cols-3 divide-x divide-slate-200 border-b border-slate-200">
						<div className="px-3 py-3.5 sm:px-5">
							<span className="block text-xs text-slate-500">Rating</span>
							<strong className="mt-1 block text-sm font-semibold text-slate-900">
								★ {Number(skin.rating || 4.7).toFixed(1)}
							</strong>
						</div>
						<div className="px-3 py-3.5 sm:px-5">
							<span className="block text-xs text-slate-500">Unduhan</span>
							<strong className="mt-1 block text-sm font-semibold text-slate-900">
								{(skin.downloads || 0).toLocaleString("id-ID")}
							</strong>
						</div>
						<div className="px-3 py-3.5 sm:px-5">
							<span className="block text-xs text-slate-500">Model</span>
							<strong className="mt-1 block text-sm font-semibold text-slate-900">
								{skin.model || "Classic"}
							</strong>
						</div>
					</div>

					<div className="border-b border-slate-200 p-4 sm:p-5">
						<h2 className="text-sm font-semibold text-slate-900">Informasi skin</h2>
						<dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
							{metadata.map((item) => (
								<div key={item.label} className="min-w-0">
									<dt className="text-xs text-slate-500">{item.label}</dt>
									<dd className="mt-1 break-all text-sm font-medium text-slate-800">{item.value}</dd>
								</div>
							))}
						</dl>
					</div>

					<div className="flex items-center gap-3 border-b border-slate-200 p-4 sm:px-5">
						<div aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
							{(skin.uploadedBy || "S").slice(0, 1).toUpperCase()}
						</div>
						<div className="min-w-0">
							<p className="text-xs text-slate-500">{skin.tag ? "Sumber profil" : "Diunggah oleh"}</p>
							<p className="truncate text-sm font-semibold text-slate-900">{skin.uploadedBy || "SkinCreator"}</p>
						</div>
						<p className="ml-auto shrink-0 text-right text-xs text-slate-500">
							{formatUploadDate(skin.uploadedAt)}
						</p>
					</div>

					<div className="space-y-3 p-4 sm:p-5">
						<div className="flex flex-col gap-2 sm:flex-row">
							<button
								type="button"
								onClick={downloadSkin}
								disabled={downloading}
								className="inline-flex min-h-10 items-center justify-center rounded-md bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-wait disabled:opacity-70"
							>
								{downloading ? "Mengunduh..." : "Unduh skin PNG"}
							</button>
							<button
								type="button"
								onClick={() => copyText(skin.skinUrl, "url")}
								className="min-h-10 rounded-md border border-slate-300 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
							>
								{copied === "url" ? "URL tersalin" : "Salin URL"}
							</button>
							<button
								type="button"
								onClick={() => copyText(`/skin set ${skin.username}`, "cmd")}
								className="min-h-10 rounded-md border border-slate-300 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
							>
								{copied === "cmd" ? "Perintah tersalin" : "Salin /skin"}
							</button>
						</div>
						{copyError && <p role="status" className="text-xs font-medium text-red-600">{copyError}</p>}
						{downloadError && <p role="alert" className="text-xs font-medium text-red-600">{downloadError}</p>}
					</div>
				</div>
			</section>

		</div>
	);
}
