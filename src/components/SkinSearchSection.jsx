import SkinSearchBar from "./SkinSearchBar";

export default function SkinSearchSection({ value, onChange, onSubmit }) {
	return (
		<section className="space-y-4">
			<div>
				<h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
					Cari skin Minecraft favoritmu
				</h1>
				<p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
					Temukan skin YouTuber dan kreator favorit, atau cari langsung lewat username pemain.
				</p>
			</div>
			<SkinSearchBar value={value} onChange={onChange} onSubmit={onSubmit} />
		</section>
	);
}
