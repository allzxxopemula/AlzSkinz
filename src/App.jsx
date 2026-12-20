import { useState } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import HomePage from "./pages/HomePage";
import SearchPage from "./pages/SearchPage";
import SavedPage from "./pages/SavedPage";
import SkinDetailPage from "./pages/SkinDetailPage";
import SkinEditorPage from "./pages/SkinEditorPage";
import SkinToUrlPage from "./pages/SkinToUrlPage";
import { skinService } from "./service/service";

function AppLayout({ savedCount, setSavedCount }) {
	const location = useLocation();
	const isEditorPage = location.pathname === "/editor" || location.pathname.endsWith("/edit");
	return (
		<div className="flex min-h-screen flex-col text-slate-900">
			{!isEditorPage && <Navbar savedCount={savedCount} />}
			<main className={isEditorPage ? "w-full flex-1" : "mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-9"}>
				<Routes>
					<Route path="/" element={<HomePage onSavedChange={setSavedCount} />} />
					<Route path="/search" element={<SearchPage onSavedChange={setSavedCount} />} />
					<Route path="/editor" element={<SkinEditorPage />} />
					<Route path="/skin-to-url" element={<SkinToUrlPage />} />
					<Route path="/skin/:username/edit" element={<SkinEditorPage />} />
					<Route
						path="/skin/:username"
						element={<SkinDetailPage onSavedChange={setSavedCount} />}
					/>
					<Route path="/saved" element={<SavedPage onSavedChange={setSavedCount} />} />
				</Routes>
			</main>
			{!isEditorPage && (
				<footer className="mt-12 border-t border-slate-200/80 bg-white/80 py-6 backdrop-blur-sm">
					<div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-center text-xs text-slate-500 sm:flex-row sm:px-6 sm:text-left">
						<p>
							<span className="font-bold text-slate-800">AlzSkinz</span>
							<span className="mx-2 text-slate-300">·</span>
							Temukan skin, tampilkan gayamu.
						</p>
						<p>Dibuat untuk komunitas Minecraft.</p>
					</div>
				</footer>
			)}
		</div>
	);
}

export default function App() {
	const [savedCount, setSavedCount] = useState(() => skinService.getSaved().length);

	return (
		<BrowserRouter>
			<AppLayout savedCount={savedCount} setSavedCount={setSavedCount} />
		</BrowserRouter>
	);
}
