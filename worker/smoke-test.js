import { chromium } from "playwright";

async function runSmokeTest() {
    const browser = await chromium.launch({
        headless: true
    });

    try {
        const page = await browser.newPage();

        const response = await page.goto(
            "https://example.com",
            {
                waitUntil: "domcontentloaded",
                timeout: 30000
            }
        );

        const title = await page.title();

        console.log("Website status:", response?.status());
        console.log("Website title", title);

        await page.screenshot({
            path: "example-screenshot.png",
            fullPage: true
        });

        console.log("Playwright is working successfully!");
    
    } catch (error) {
        console.error("Browser test failed:", error.message);
        process.exitCode = 1;

    } finally {
        await browser.close();
    }
}

runSmokeTest();