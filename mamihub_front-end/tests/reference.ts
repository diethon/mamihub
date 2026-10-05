import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import type { Page } from "@playwright/test";

const css = readFileSync("node_modules/.tmp/stitch-reference.css", "utf8");
const fonts = readFileSync("src/styles/fonts.css", "utf8");
const iconCss = readFileSync("tests/fixtures/material-symbols.css", "utf8");
const images = readdirSync("public/assets/images");

export async function referenceHtml(page: Page, source: string) {
  let html = readFileSync(
    resolve("../stitch-export/5210084887839302255", source),
    "utf8",
  );
  html = html.replaceAll("rgba(161,57,90,", "rgba(199,68,107,");
  html = html
    .replace(/<script\b[\s\S]*?<\/script>/g, "")
    .replace(/<link\b[^>]*>/g, "");
  html = html.replace(
    /https:\/\/lh3\.googleusercontent\.com\/[^"')\s<]+/g,
    (url) => {
      const hash = createHash("sha256")
        .update(url.replaceAll("&amp;", "&"))
        .digest("hex")
        .slice(0, 16);
      const local = images.find((image) => image.startsWith(hash + "."));
      return local ? "/assets/images/" + local : "";
    },
  );
  html = html.replace(
    "</head>",
    `<style>${fonts}\n${css}\n${iconCss}\n*,::before,::after{border-color:#E2E8F0}</style></head>`,
  );
  await page.route("**/__stitch-reference", (route) =>
    route.fulfill({ contentType: "text/html", body: html }),
  );
  await page.goto("/__stitch-reference");
  await page.evaluate((source) => {
    // Only the user's approved typography/palette adaptations are applied here.
    if (
      [
        "03-home",
        "04-order-success-tracking",
        "11-login",
        "12-register",
        "14-guest-explore",
        "15-forgot-password",
      ].some((folder) => source.startsWith(folder))
    ) {
      document.querySelectorAll("h1,h2").forEach((heading) => {
        if (
          [...heading.classList].some((name) =>
            name.startsWith("font-headline"),
          )
        )
          heading.classList.add("font-display");
      });
    }
    document.querySelectorAll("button,a").forEach((button) => {
      [...button.classList].forEach((name) => {
        if (name.startsWith("bg-primary-container"))
          button.classList.replace(
            name,
            name.replace("bg-primary-container", "bg-action"),
          );
      });
      if ([...button.classList].some((name) => name.startsWith("bg-action")))
        button.classList.replace(
          "text-on-primary-container",
          "text-on-primary",
        );
    });
    document
      .querySelectorAll('img[src=""]')
      .forEach((image) => image.removeAttribute("src"));
  }, source);
  await page.evaluate(() => document.fonts.ready);
}

export async function screenContent(page: Page) {
  return page
    .locator("main")
    .first()
    .evaluate((main) => {
      const text = (node: Element) => {
        const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        const parts: string[] = [];
        while (walker.nextNode()) {
          if (
            walker.currentNode.parentElement?.closest(
              ".material-symbols-outlined,.app-icon,svg",
            )
          )
            continue;
          const value = walker.currentNode.textContent
            ?.replace(/\s+/g, " ")
            .trim();
          if (value) parts.push(value);
        }
        return parts.join(" ");
      };
      return {
        headings: [...main.querySelectorAll("h1,h2,h3,h4")].map((node) =>
          text(node),
        ),
        images: [...main.querySelectorAll("img")].map((image) =>
          image.getAttribute("src"),
        ),
        buttons: [...main.querySelectorAll("button")].map((node) => text(node)),
        inputs: main.querySelectorAll("input,textarea,select").length,
        text: [...main.querySelectorAll("*")].flatMap((element) =>
          [...element.childNodes]
            .filter(
              (node) =>
                !element.closest(".material-symbols-outlined,.app-icon,svg") &&
                node.nodeType === Node.TEXT_NODE &&
                node.textContent?.trim(),
            )
            .map((node) => node.textContent?.replace(/\s+/g, " ").trim()),
        ),
      };
    });
}

export async function screenGeometry(page: Page) {
  return page
    .locator("main")
    .first()
    .evaluate((main) =>
      [
        ...main.querySelectorAll("h1,h2,h3,img,article,input,textarea,select"),
      ].map((node) => {
        const box = node.getBoundingClientRect();
        const style = getComputedStyle(node);
        return {
          tag: node.tagName,
          x: box.x,
          y: box.y,
          width: box.width,
          height: box.height,
          color: style.color,
          background: style.backgroundColor,
          font: style.fontFamily,
          size: style.fontSize,
          radius: style.borderRadius,
          shadow: style.boxShadow,
        };
      }),
    );
}
