import { useState } from "react";

const FALLBACK_IMAGE =
	"data:image/svg+xml;utf8," +
	encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="200" viewBox="0 0 160 200"><rect width="160" height="200" rx="12" fill="#eff6ff"/><path d="M56 70h48v54H56zM44 78h12v42H44zm60 0h12v42h-12zM60 124h16v38H60zm24 0h16v38H84z" fill="#bfdbfe"/><path d="M60 38h40v32H60z" fill="#93c5fd"/><text x="50%" y="184" dominant-baseline="middle" text-anchor="middle" fill="#64748b" font-family="sans-serif" font-size="11">Preview unavailable</text></svg>`
	);

export default function SkinPreview({ skin, mode = "body", className = "" }) {
	const sources =
		mode === "skin"
			? skin.skinUrls || [skin.skinUrl]
			: mode === "avatar"
				? skin.avatarUrls || [skin.avatarUrl, skin.previewUrl, skin.bodyUrl]
				: skin.previewUrls || [skin.previewUrl, skin.bodyUrl];
	const candidates = [...new Set([...sources.filter(Boolean), FALLBACK_IMAGE])];
	const sourceKey = `${skin.id}-${mode}-${candidates.join("|")}`;
	const [failedSources, setFailedSources] = useState({ key: "", index: 0 });
	const sourceIndex = failedSources.key === sourceKey ? failedSources.index : 0;

	return (
		<img
			src={candidates[sourceIndex] || FALLBACK_IMAGE}
			alt={`${skin.username} ${mode === "skin" ? "skin texture" : "skin preview"}`}
			onError={() =>
				setFailedSources((current) => ({
					key: sourceKey,
					index: Math.min(
						(current.key === sourceKey ? current.index : 0) + 1,
						candidates.length - 1
					),
				}))
			}
			className={className}
		/>
	);
}
