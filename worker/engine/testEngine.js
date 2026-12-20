import { chromium } from "playwright";
import fs from "node:fs/promises";
import path from "node:path";

import {
  validatePublicHostname,
  validateBrowserRequest
} from "./networkGuard.js";

const MAX_ISSUES = 100;

export async function runWebsiteTest(testRun) {
  const browser = await chromium.launch({
    headless: true
  });

  const targetUrl = new URL(testRun.normalizedUrl);
  const allowedOrigin = targetUrl.origin;

  const maxPages = Number(process.env.MAX_PAGES_PER_TEST || 5);
  const pageTimeout = Number(process.env.PAGE_TIMEOUT || 20000);

  const results = {
    pagesVisited: 0,
    linksChecked: 0,
    buttonsChecked: 0,
    formsChecked: 0,
    errorsFound: 0
  };

  const issues = [];
  const screenshots = [];

  const visited = new Set();
  const queue = [targetUrl.toString()];

  const artifactFolder = path.join(
    process.cwd(),
    "artifacts",
    String(testRun._id)
  );

  await fs.mkdir(artifactFolder, { recursive: true });

  let currentPageUrl = targetUrl.toString();

  function addIssue(type, message, pageUrl = currentPageUrl) {
    if (issues.length >= MAX_ISSUES) return;

    issues.push({
      type,
      message: String(message).slice(0, 1000),
      pageUrl
    });
  }

  try {
    // Validate the initial destination before launching navigation.
    await validatePublicHostname(targetUrl.hostname);

    const context = await browser.newContext({
      viewport: {
        width: 1366,
        height: 768
      },
      ignoreHTTPSErrors: false
    });

    const page = await context.newPage();

    page.setDefaultNavigationTimeout(pageTimeout);
    page.setDefaultTimeout(10000);

    // Only allow requests to the original website's origin.
    await page.route("**/*", async (route) => {
      try {
        await validateBrowserRequest(
          route.request().url(),
          allowedOrigin
        );

        await route.continue();
      } catch {
        await route.abort("blockedbyclient").catch(() => {});
      }
    });

    // Detect JavaScript console errors.
    page.on("console", (message) => {
      if (message.type() === "error") {
        addIssue("console_error", message.text());
      }
    });

    // Detect uncaught page JavaScript errors.
    page.on("pageerror", (error) => {
      addIssue("javascript_error", error.message);
    });

    // Detect failed requests to the allowed origin.
    page.on("requestfailed", (request) => {
      try {
        const requestUrl = new URL(request.url());

        if (requestUrl.origin === allowedOrigin) {
          addIssue(
            "request_failed",
            `${request.url()} - ${
              request.failure()?.errorText || "Unknown error"
            }`
          );
        }
      } catch {
        // Ignore malformed request URLs.
      }
    });

    while (queue.length > 0 && results.pagesVisited < maxPages) {
      const nextUrl = queue.shift();

      if (!nextUrl || visited.has(nextUrl)) {
        continue;
      }

      visited.add(nextUrl);
      currentPageUrl = nextUrl;

      console.log(`Inspecting: ${nextUrl}`);

      try {
        const response = await page.goto(nextUrl, {
          waitUntil: "domcontentloaded",
          timeout: pageTimeout
        });

        results.pagesVisited += 1;

        if (!response) {
          addIssue(
            "navigation_error",
            "No HTTP response received."
          );
        } else if (response.status() >= 400) {
          addIssue(
            "http_error",
            `Website returned HTTP ${response.status()}.`
          );
        }

        // Allow a short time for initial page scripts to run.
        await page.waitForTimeout(500);

        // Inspect links without clicking them.
        const links = await page.locator("a[href]").evaluateAll(
          (anchors) => anchors.map((anchor) => anchor.href)
        );

        results.linksChecked += links.length;

        for (const link of links) {
          try {
            const linkUrl = new URL(link);

            if (
              linkUrl.origin === allowedOrigin &&
              ["http:", "https:"].includes(linkUrl.protocol)
            ) {
              linkUrl.hash = "";

              const normalizedLink = linkUrl.toString();

              if (
                !visited.has(normalizedLink) &&
                !queue.includes(normalizedLink) &&
                visited.size + queue.length < maxPages
              ) {
                queue.push(normalizedLink);
              }
            }
          } catch {
            // Ignore malformed links.
          }
        }

        // Inspect visible buttons without clicking them.
        const buttonCount = await page
          .locator(
            'button:visible, input[type="button"]:visible, input[type="submit"]:visible, [role="button"]:visible'
          )
          .count();

        results.buttonsChecked += buttonCount;

        // Inspect forms without submitting them.
        const formCount = await page.locator("form").count();

        results.formsChecked += formCount;

        // Capture screenshot.
        const screenshotName = `page-${results.pagesVisited}.png`;

        const screenshotPath = path.join(
          artifactFolder,
          screenshotName
        );

        try {
          await page.screenshot({
            path: screenshotPath,
            fullPage: true,
            timeout: 10000
          });

          screenshots.push({
            pageUrl: nextUrl,
            filePath: path.join(
              "artifacts",
              String(testRun._id),
              screenshotName
            ).replaceAll("\\", "/")
          });
        } catch (error) {
          addIssue(
            "screenshot_error",
            error.message,
            nextUrl
          );
        }

      } catch (error) {
        results.pagesVisited += 1;

        addIssue(
          "navigation_error",
          error.message,
          nextUrl
        );
      }
    }

    results.errorsFound = issues.length;

    return {
      results,
      issues,
      screenshots
    };

  } finally {
    await browser.close();
  }
}