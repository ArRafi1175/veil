import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const baseURL = process.env.VEIL_RECORD_URL ?? "http://127.0.0.1:4187";
const directory = "media/development/raw";
await mkdir(directory, { recursive: true });
const browser = await chromium.launch();
try {
	if (process.argv.includes("--lab")) {
		const viewport = { width: 1440, height: 1080 };
		const context = await browser.newContext({
			baseURL,
			viewport,
			recordVideo: { dir: directory, size: viewport },
		});
		const page = await context.newPage();
		const video = page.video();
		await page.goto("/#lab");
		await page.getByRole("heading", { name: "Protection Lab" }).waitFor();
		await page.waitForTimeout(2200);
		await page.getByText("See the controlled inpainting result").click();
		await page
			.getByText("Edit from DiffVax output", { exact: true })
			.scrollIntoViewIfNeeded();
		await page.screenshot({ path: "media/screenshots/protection-lab.png" });
		await page.waitForTimeout(5600);
		await page
			.getByRole("link", { name: "View editor configuration and measurements" })
			.click();
		await page.waitForTimeout(3000);
		await context.close();
		await video.saveAs(directory + "/protection-lab.webm");
		await video.delete();
		process.exitCode = 0;
	} else {
		for (const [name, viewport] of [
			["desktop-workspace", { width: 1440, height: 1080 }],
			["mobile-workspace", { width: 412, height: 892 }],
		]) {
			const context = await browser.newContext({
				baseURL,
				viewport,
				isMobile: name.startsWith("mobile"),
				hasTouch: name.startsWith("mobile"),
				recordVideo: { dir: directory, size: viewport },
			});
			const page = await context.newPage();
			const video = page.video();
			const workspace = page.locator("#workspace");
			await page.goto("/");
			await page.getByText("DiffVax ready").waitFor();
			await page.waitForTimeout(2200);
			await page
				.locator("#image-picker")
				.setInputFiles("public/lab/original.png");
			await workspace.getByRole("button", { name: "Apply protection" }).click();
			await workspace.getByText("SSIM").waitFor();
			await workspace.getByRole("slider").scrollIntoViewIfNeeded();
			for (const key of ["Home", "ArrowRight", "ArrowRight", "End", "Home"]) {
				await workspace.getByRole("slider").press(key);
				await page.waitForTimeout(540);
			}
			await workspace.getByRole("button", { name: "Side by side" }).click();
			await page.waitForTimeout(1800);
			await workspace.getByRole("button", { name: "Show difference" }).click();
			await workspace
				.getByText(/Absolute RGB differences/)
				.scrollIntoViewIfNeeded();
			await page.waitForTimeout(1700);
			await workspace.getByText("Review and clean metadata").click();
			await workspace
				.getByRole("button", { name: "Download clean copy" })
				.scrollIntoViewIfNeeded();
			await page.waitForTimeout(2000);
			await context.close();
			await video.saveAs(directory + "/" + name + ".webm");
			await video.delete();
		}
	}
} finally {
	await browser.close();
}
