import { useEffect, useRef, useState } from "react";
import SkinViewer3D from "../components/SkinViewer3D";

const IMGBB_API_KEY = import.meta.env.VITE_IMGBB_API_KEY;
const MAX_IMAGE_SIZE = 32 * 1024 * 1024;

export default function SkinToUrlPage() {
	const fileInputRef = useRef(null);
	const fileReadRef = useRef(0);
	const [file, setFile] = useState(null);
	const [previewUrl, setPreviewUrl] = useState("");
	const [viewMode, setViewMode] = useState("2d");
	const [uploadResult, setUploadResult] = useState(null);
	const [urlType, setUrlType] = useState("direct");
	const [uploading, setUploading] = useState(false);
	const [error, setError] = useState("");
	const [copyMessage, setCopyMessage] = useState("");

	useEffect(() => {
		if (!previewUrl) return undefined;
		return () => URL.revokeObjectURL(previewUrl);
	}, [previewUrl]);

	const selectedUrl = uploadResult
		? urlType === "direct"
			? uploadResult.directUrl
			: uploadResult.pageUrl
		: "";

	async function handleFileChange(event) {
		const input = event.currentTarget;
		const nextFile = input.files?.[0];
		input.value = "";
		if (!nextFile) return;

		setError("");
		setCopyMessage("");
		const operation = ++fileReadRef.current;
		setFile(null);
		setPreviewUrl("");
		setUploadResult(null);
		if (nextFile.type !== "image/png") {
			setError("Pilih skin PNG berukuran 64 × 64 piksel.");
			return;
		}
		if (nextFile.size > MAX_IMAGE_SIZE) {
			setError("Ukuran file melebihi batas maksimum 32 MB.");
			return;
		}

		let bitmap;
		try {
			bitmap = await createImageBitmap(nextFile);
			if (operation !== fileReadRef.current) {
				return;
			}
			if (bitmap.width !== 64 || bitmap.height !== 64) {
				setError("Ukuran skin harus tepat 64 × 64 piksel.");
				return;
			}

			setFile(nextFile);
			setPreviewUrl(URL.createObjectURL(nextFile));
			setUploadResult(null);
		} catch {
			if (operation === fileReadRef.current) {
				setError("File PNG tidak dapat dibuka. Coba pilih file skin lain.");
			}
		} finally {
			bitmap?.close();
		}
	}

	async function handleUpload() {
		if (!file) {
			setError("Pilih skin PNG terlebih dahulu.");
			return;
		}
		if (!IMGBB_API_KEY) {
			setError("Konfigurasi upload belum tersedia. Tambahkan kunci API di .env.local lalu restart Vite.");
			return;
		}

		setUploading(true);
		setError("");
		setCopyMessage("");
		try {
			const formData = new FormData();
			formData.append("image", file);
			const response = await fetch(
				`https://api.imgbb.com/1/upload?key=${encodeURIComponent(IMGBB_API_KEY)}`,
				{ method: "POST", body: formData },
			);
			let result;
			try {
				result = await response.json();
			} catch {
				throw new Error("Respons server tidak dapat dibaca. Coba unggah lagi.");
			}

			if (!response.ok || result?.success !== true) {
				throw new Error("Upload gagal. Periksa file dan koneksi, lalu coba lagi.");
			}

			const pageUrl = result.data?.url_viewer;
			const directUrl = result.data?.image?.url;
			if (!pageUrl || !directUrl) {
				throw new Error("Server tidak mengembalikan URL skin yang valid.");
			}
			setUploadResult({ pageUrl, directUrl });
		} catch (uploadError) {
			setError(uploadError.message || "Skin gagal diunggah. Periksa koneksi lalu coba lagi.");
		} finally {
			setUploading(false);
		}
	}

	async function handleCopyUrl() {
		try {
			await navigator.clipboard.writeText(selectedUrl);
			setCopyMessage("URL berhasil disalin.");
		} catch {
			setCopyMessage("Clipboard tidak tersedia. Salin URL dari kolom di atas.");
		}
	}

	function clearFile() {
		fileReadRef.current += 1;
		setFile(null);
		setPreviewUrl("");
		setUploadResult(null);
		setError("");
		setCopyMessage("");
	}

	return (
		<div className="mx-auto w-full max-w-5xl space-y-6 sm:space-y-8">
			<header className="space-y-2">
				<p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">Alat skin</p>
				<h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Skin to URL</h1>
				<p className="max-w-2xl text-sm leading-6 text-slate-600">
					Pilih skin PNG 64 × 64, cek preview 2D atau 3D, lalu unggah untuk mendapatkan URL yang bisa disalin.
				</p>
			</header>

			{error && (
				<p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
					{error}
				</p>
			)}

			<div className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-6">
				<section aria-labelledby="skin-file-title" className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
					<h2 id="skin-file-title" className="text-base font-semibold text-slate-900">File skin</h2>
					<p className="mt-1 text-xs leading-5 text-slate-500">PNG transparan, 64 × 64 piksel, maksimal 32 MB.</p>

					<input
						ref={fileInputRef}
						type="file"
						accept="image/png"
						onChange={handleFileChange}
						disabled={uploading}
						className="sr-only"
					/>
					<div className="mt-5 flex flex-col gap-2 sm:flex-row">
						<button
							type="button"
							onClick={() => fileInputRef.current?.click()}
							disabled={uploading}
							className="min-h-11 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
						>
							{file ? "Pilih PNG lain" : "Pilih skin PNG"}
						</button>
						{file && (
							<button
								type="button"
								onClick={clearFile}
								disabled={uploading}
								className="min-h-11 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
							>
								Hapus
							</button>
						)}
					</div>

					{file ? (
						<div className="mt-4 rounded-lg bg-slate-50 p-3">
							<p className="truncate text-sm font-medium text-slate-800">{file.name}</p>
							<p className="mt-1 text-xs text-slate-500">{(file.size / 1024).toFixed(1)} KB · PNG 64 × 64</p>
						</div>
					) : (
						<div className="mt-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center">
							<p className="text-sm font-medium text-slate-700">Belum ada skin dipilih</p>
							<p className="mt-1 text-xs text-slate-500">File tetap di perangkat sampai tombol unggah ditekan.</p>
						</div>
					)}

					<button
						type="button"
						onClick={handleUpload}
						disabled={!file || uploading}
						className="mt-4 min-h-11 w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300"
					>
						{uploading ? "Mengunggah..." : uploadResult ? "Unggah ulang" : "Unggah skin"}
					</button>

					<p className="mt-3 text-[11px] leading-5 text-slate-500">
						Upload dilakukan setelah kamu menekan tombol di atas. Gambar akan disimpan online dan menghasilkan link publik.
					</p>

					{uploadResult && (
						<section aria-labelledby="skin-url-title" className="mt-5 border-t border-slate-200 pt-4">
							<h2 id="skin-url-title" className="text-base font-semibold text-slate-900">URL skin siap</h2>
							<p className="mt-1 text-xs leading-5 text-slate-500">Pilih jenis link, salin URL, atau unduh file PNG-nya.</p>

							<div role="group" aria-label="Jenis URL skin" className="mt-4 grid gap-2 sm:grid-cols-2">
								<button
									type="button"
									aria-pressed={urlType === "direct"}
									onClick={() => {
										setUrlType("direct");
										setCopyMessage("");
									}}
									className={`min-h-12 rounded-lg border px-3 py-2 text-left transition ${
										urlType === "direct" ? "border-blue-700 bg-blue-50 text-blue-900" : "border-slate-200 text-slate-700 hover:bg-slate-50"
									}`}
								>
									<span className="block text-sm font-semibold">URL gambar langsung</span>
									<span className="mt-0.5 block text-[11px] text-slate-500">Link file PNG untuk skin/game</span>
								</button>
								<button
									type="button"
									aria-pressed={urlType === "page"}
									onClick={() => {
										setUrlType("page");
										setCopyMessage("");
									}}
									className={`min-h-12 rounded-lg border px-3 py-2 text-left transition ${
										urlType === "page" ? "border-blue-700 bg-blue-50 text-blue-900" : "border-slate-200 text-slate-700 hover:bg-slate-50"
									}`}
								>
									<span className="block text-sm font-semibold">Link halaman</span>
									<span className="mt-0.5 block text-[11px] text-slate-500">Link halaman untuk melihat gambar</span>
								</button>
							</div>

							<div className="mt-3 flex flex-col gap-2 sm:flex-row">
								<input
									readOnly
									aria-label="URL skin hasil upload"
									value={selectedUrl}
									className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-700 outline-none"
								/>
								<button
									type="button"
									onClick={handleCopyUrl}
									className="min-h-11 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
								>
									Salin URL
								</button>
								<a
									href={previewUrl}
									download={file?.name || "skin.png"}
									className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
								>
									Unduh PNG
								</a>
							</div>
							{copyMessage && <p role="status" className="mt-2 text-xs font-medium text-emerald-700">{copyMessage}</p>}
						</section>
					)}
				</section>

				<section aria-labelledby="skin-preview-title" className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div>
							<h2 id="skin-preview-title" className="text-base font-semibold text-slate-900">Preview skin</h2>
							<p className="mt-1 text-xs text-slate-500">Bandingkan tekstur asli dan tampilan model.</p>
						</div>
						<div aria-label="Mode preview skin" className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
							{[
								{ id: "2d", label: "2D Pixel" },
								{ id: "3d", label: "3D" },
							].map((mode) => (
								<button
									key={mode.id}
									type="button"
									aria-pressed={viewMode === mode.id}
									onClick={() => setViewMode(mode.id)}
									className={`min-h-9 rounded-md px-3 text-xs font-semibold transition ${
										viewMode === mode.id ? "bg-white text-blue-800 shadow-sm" : "text-slate-600 hover:text-slate-900"
									}`}
								>
									{mode.label}
								</button>
							))}
						</div>
					</div>

					<div className="mt-4 flex min-h-[300px] items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-4 sm:min-h-[380px]">
						{previewUrl ? (
							viewMode === "2d" ? (
								<div className="flex max-h-full max-w-full items-center justify-center">
									<img
										src={previewUrl}
										alt="Preview tekstur skin 64 × 64"
										className="max-h-[min(70vw,340px)] w-full max-w-[340px] object-contain [image-rendering:pixelated]"
									/>
								</div>
							) : (
								<SkinViewer3D
									skinUrl={previewUrl}
									skinUrls={[]}
									width={300}
									height={360}
									animation="none"
									autoRotate={false}
									zoom={0.85}
								/>
							)
						) : (
							<div className="text-center">
								<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-slate-200 bg-white text-xl text-slate-400">＋</div>
								<p className="mt-3 text-sm font-medium text-slate-700">Preview akan muncul di sini</p>
								<p className="mt-1 text-xs text-slate-500">Pilih PNG untuk mulai melihat skin.</p>
							</div>
						)}
					</div>
					{viewMode === "3d" && previewUrl && (
						<p className="mt-2 text-center text-[11px] text-slate-500">Seret model untuk memutar, scroll atau pinch untuk zoom.</p>
					)}
				</section>
			</div>

		</div>
	);
}
