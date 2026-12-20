export default function SkinSearchBar({ value, onChange, onSubmit, className = "" }) {
	return (
		<form onSubmit={onSubmit} className={`mx-auto flex w-full flex-col gap-2 sm:flex-row ${className}`}>
			<label className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-lg border border-slate-300 bg-white px-3.5 transition focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100">
				<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5 shrink-0 text-slate-400">
					<circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.8" />
					<path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
				</svg>
				<input
					type="text"
					value={value}
					onChange={onChange}
					placeholder="Username atau UUID Minecraft"
					aria-label="Username atau UUID Minecraft"
					className="min-w-0 flex-1 bg-transparent py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400"
				/>
			</label>
			<button
				type="submit"
				className="min-h-11 shrink-0 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
			>
				Cari skin
			</button>
		</form>
	);
}
