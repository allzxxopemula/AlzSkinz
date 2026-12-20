import { useEffect, useRef, useState } from "react";
import * as skinview3d from "skinview3d";

const EMPTY_SKIN_URLS = [];

export default function SkinViewer3D({
	skinUrl,
	skinUrls = EMPTY_SKIN_URLS,
	width = 240,
	height = 300,
	animation = "walk",
	autoRotate = false,
	zoom = 0.85,
	className = "",
	onViewerReady,
}) {
	const containerRef = useRef(null);
	const canvasRef = useRef(null);
	const viewerRef = useRef(null);
	const [loadError, setLoadError] = useState(false);

	useEffect(() => {
		if (!canvasRef.current) return;

		const viewer = new skinview3d.SkinViewer({
			canvas: canvasRef.current,
			width,
			height,
		});

		// WebGL clamps lower texture-bias values to -16, so use that limit without changing FXAA output.
		const fxaaMaterial = viewer.fxaaPass.material;
		fxaaMaterial.fragmentShader = fxaaMaterial.fragmentShader.replace(/-100\.0/g, "-16.0");
		fxaaMaterial.needsUpdate = true;
		viewer.zoom = 0.85;
		viewer.autoRotateSpeed = 0.8;
		viewer.controls.enableZoom = true;
		viewer.controls.enableRotate = true;
		viewer.controls.enablePan = false;
		viewerRef.current = viewer;
		onViewerReady?.(viewer);

		const resizeViewer = () => {
			const container = containerRef.current;
			if (!container) return;
			const nextWidth = Math.min(width, Math.floor(container.getBoundingClientRect().width));
			if (nextWidth < 1) return;
			const nextHeight = Math.max(1, Math.round((nextWidth / width) * height));
			if (viewer.width !== nextWidth || viewer.height !== nextHeight) {
				viewer.setSize(nextWidth, nextHeight);
				viewer.controls.update();
			}
		};
		resizeViewer();
		const resizeObserver =
			typeof ResizeObserver === "undefined" || !containerRef.current
				? null
				: new ResizeObserver(resizeViewer);
		resizeObserver?.observe(containerRef.current);
		window.addEventListener("resize", resizeViewer);

		return () => {
			resizeObserver?.disconnect();
			window.removeEventListener("resize", resizeViewer);
			onViewerReady?.(null);
			viewer.dispose();
			viewerRef.current = null;
		};
	}, [height, onViewerReady, width]);

	useEffect(() => {
		const viewer = viewerRef.current;
		if (!viewer) return;
		let active = true;
		const candidates = [...new Set([skinUrl, ...skinUrls].filter(Boolean))];
		setLoadError(false);

		function loadCandidate(index) {
			return viewer.loadSkin(candidates[index]).catch((error) => {
				if (index + 1 < candidates.length) {
					return loadCandidate(index + 1);
				}
				throw error;
			});
		}

		if (candidates.length > 0) {
			loadCandidate(0).catch(() => {
				if (!active) return;
				setLoadError(true);
			});
		} else {
			setLoadError(true);
		}

		return () => {
			active = false;
		};
	}, [skinUrl, skinUrls]);

	useEffect(() => {
		const viewer = viewerRef.current;
		if (!viewer) return;
		viewer.autoRotate = autoRotate;
	}, [autoRotate]);

	useEffect(() => {
		const viewer = viewerRef.current;
		if (!viewer) return;
		viewer.zoom = zoom;
	}, [zoom]);

	useEffect(() => {
		const viewer = viewerRef.current;
		if (!viewer) return;

		if (animation === "walk") {
			viewer.animation = new skinview3d.WalkingAnimation();
		} else if (animation === "run") {
			viewer.animation = new skinview3d.RunningAnimation();
		} else if (animation === "idle") {
			viewer.animation = new skinview3d.IdleAnimation();
		} else {
			viewer.animation = null;
		}
	}, [animation]);

	return (
		<div
			ref={containerRef}
			className={`relative mx-auto ${className}`}
			style={{ width: `min(100%, ${width}px)`, aspectRatio: `${width} / ${height}` }}
		>
			<canvas
				ref={canvasRef}
				className="block h-full w-full touch-none cursor-grab active:cursor-grabbing"
			/>
			{loadError && (
				<div className="absolute inset-0 flex items-center justify-center bg-white/80 px-4 text-center text-xs font-medium text-slate-500">
					Preview 3D tidak tersedia. Coba lagi nanti.
				</div>
			)}
		</div>
	);
}
