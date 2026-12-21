import { Link, NavLink } from "react-router-dom";

const navLinkClass = ({ isActive }) =>
	`inline-flex min-h-10 items-center gap-1 rounded-lg px-1.5 py-1.5 text-xs font-medium transition sm:gap-1.5 sm:px-3 sm:text-sm ${
		isActive
			? "bg-blue-50 text-blue-800"
			: "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
	}`;

export default function Navbar({ savedCount = 0 }) {
	return (
		<header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
			<div className="mx-auto flex min-h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:h-14 sm:px-6">
				<Link
					to="/"
					className="shrink-0 text-base font-bold tracking-tight text-slate-950 transition hover:text-blue-800 sm:text-lg"
					aria-label="AlzSkinz beranda"
				>
					AlzSkinz
				</Link>

				<nav aria-label="Navigasi utama" className="flex min-w-0 items-center justify-end gap-0.5 overflow-x-auto sm:gap-1">
					<NavLink to="/" end className={navLinkClass}>
						Jelajahi
					</NavLink>
					<NavLink to="/saved" className={navLinkClass}>
						Tersimpan
						<span className="hidden min-w-4 items-center justify-center rounded-full bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 sm:inline-flex">
							{savedCount}
						</span>
					</NavLink>
					<NavLink to="/editor" className={navLinkClass}>
						<span className="sm:hidden">Editor</span>
						<span className="hidden sm:inline">Editor Skin</span>
					</NavLink>
					<NavLink to="/skin-to-url" className={navLinkClass}>
						<span className="sm:hidden">Skin URL</span>
						<span className="hidden sm:inline">Skin to URL</span>
					</NavLink>
					<NavLink to="/wallpaper-3d" className={navLinkClass}>
						<span className="sm:hidden">Wallpaper</span>
						<span className="hidden sm:inline">Wallpaper 3D</span>
					</NavLink>
				</nav>
			</div>
		</header>
	);
}
