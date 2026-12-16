import { describe, expect, it } from "vitest";
import {
	chartNodeTemplate,
	escapeChartText,
} from "../lib/common/chart-template";

describe("chart HTML", () => {
	it("escapes untrusted text and attributes and encodes person links", () => {
		const html = chartNodeTemplate({
			content: `<img src=x onerror="alert(1)"> & family`,
			id: `x" onclick="alert(1)`,
			imageUrl: `/api/photo/x" onerror="alert(1)`,
			faceLabel: `face" onload="alert(1)`,
			moreLabel: "<more>",
			highlighted: false,
		});
		expect(html).toContain(
			"&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; family",
		);
		expect(html).toContain('data-person-id="x&quot; onclick=&quot;alert(1)"');
		expect(html).toContain('href="?person=x%22%20onclick%3D%22alert(1)"');
		expect(html).toContain('src="/api/photo/x&quot; onerror=&quot;alert(1)"');
		expect(html).not.toContain("<img src=x");
		expect(escapeChartText("<script>")).toBe("&lt;script&gt;");
	});

	it("does not render a remote image URL", () => {
		const html = chartNodeTemplate({
			content: "Name",
			id: "p1",
			imageUrl: "//evil.example/photo",
			faceLabel: "Face",
			moreLabel: "more",
			highlighted: false,
		});
		expect(html).not.toContain("evil.example");
	});
});
