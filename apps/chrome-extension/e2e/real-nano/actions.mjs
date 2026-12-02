import { runCase, extensionId, MODEL_DOWNLOAD_TIMEOUT_MS, REAL_NANO } from "../harness.mjs";

const RESULT_TIMEOUT_MS = 180_000;
const ERROR_MESSAGE = "Couldn't get a result. Your text is unchanged.";
const VIETNAMESE_LETTERS = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹàáèéìíòóùúýõãĩũ]/i;

const ENGLISH_PROMPT = "make contact button sticky but dont change existing design";
const GRAMMAR_PROMPT = "i has went to the store yesterday and buyed three apple for my mom";
const LONG_PROMPT =
  "I would really like you to please help me write a short and friendly email to my whole team telling them that the weekly planning meeting that we normally hold every Monday morning at nine o'clock is going to be moved to Tuesday afternoon at two o'clock for this week only because of the public holiday";
const VIETNAMESE_PROMPT = "làm cho nút liên hệ luôn hiển thị khi cuộn trang nhưng không thay đổi thiết kế hiện tại";
const ENGLISH_PARAGRAPH = "The weather is lovely today, so we are going to have lunch in the park.";
const VIETNAMESE_PARAGRAPH = "Hôm nay trời rất đẹp nên chúng tôi sẽ ăn trưa trong công viên.";

const MODEL_REQUIREMENTS = [
  ["language detector", `LanguageDetector.create(MONITOR("language detector"))`],
  ["en→vi translator", `Translator.create({ sourceLanguage: "en", targetLanguage: "vi", ...MONITOR("en→vi") })`],
  ["vi→en translator", `Translator.create({ sourceLanguage: "vi", targetLanguage: "en", ...MONITOR("vi→en") })`],
  ["Gemini Nano", `LanguageModel.create(MONITOR("Gemini Nano"))`],
];

function wordCount(text) {
  return text.trim().split(/\s+/).length;
}

function keepsMostOfTheContent(source, translation, minimumWordRatio) {
  return wordCount(translation) >= wordCount(source) * minimumWordRatio;
}

function isEnglishOnly(text) {
  return /[a-z]/i.test(text) && !VIETNAMESE_LETTERS.test(text);
}

async function ensureOnDeviceModels(browser) {
  const extensionPage = await browser.newPage();
  await extensionPage.goto(`chrome-extension://${extensionId()}/popup.html`);
  const cdp = await extensionPage.createCDPSession();
  await extensionPage.exposeFunction("reportDownload", (line) => console.log(`  downloading ${line}`));
  const statuses = [];
  for (const [label, create] of MODEL_REQUIREMENTS) {
    const { result } = await cdp.send("Runtime.evaluate", {
      expression: `(() => {
        const MONITOR = (name) => ({
          monitor: (m) => m.addEventListener("downloadprogress", (e) => reportDownload(name + " " + Math.round(e.loaded * 100) + "%")),
        });
        return ${create}.then((created) => { created.destroy?.(); return "ready"; }).catch((error) => String(error));
      })()`,
      userGesture: true,
      awaitPromise: true,
      returnByValue: true,
      timeout: MODEL_DOWNLOAD_TIMEOUT_MS,
    });
    statuses.push([label, result.value]);
  }
  await extensionPage.close();
  return statuses;
}

async function firstShown(page, selectors, timeoutMs) {
  const controller = new AbortController();
  try {
    return await Promise.any(
      selectors.map((selector) => page.waitForSelector(selector, { timeout: timeoutMs, signal: controller.signal })),
    );
  } catch {
    return null;
  } finally {
    controller.abort();
  }
}

function textInSameShadowRoot(handle, selector) {
  return handle.evaluate((node, wanted) => node.getRootNode().querySelector(wanted)?.textContent ?? null, selector);
}

async function waitForTextInSameShadowRoot(handle, selector, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const text = await textInSameShadowRoot(handle, selector);
    if (text !== null) {
      return text;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return null;
}

async function replaceComposerText(page, text) {
  await page.$eval("#composer", (composer) => {
    composer.textContent = "";
  });
  await page.click("#composer");
  await page.keyboard.sendCharacter(text);
  await new Promise((resolve) => setTimeout(resolve, 300));
}

async function runRailAction(page, { input, group, leaf }) {
  await replaceComposerText(page, input);
  await (await page.waitForSelector("aria/Promptizer actions", { timeout: 5000 })).click();
  if (group !== undefined) {
    await (await page.waitForSelector(`aria/${group}`, { timeout: 5000 })).click();
  }
  await (await page.waitForSelector(`aria/${leaf}`, { timeout: 5000 })).click();
  const startedAt = Date.now();
  const settled = await firstShown(page, ["aria/Replace text", "aria/Try again"], RESULT_TIMEOUT_MS);
  const text = settled === null ? null : await textInSameShadowRoot(settled, ".pz-win__body");
  const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
  await (await page.waitForSelector("aria/Close", { timeout: 5000 })).click();
  await new Promise((resolve) => setTimeout(resolve, 300));
  return { text: text?.trim() ?? null, seconds };
}

async function translateSelection(page, paragraph) {
  await page.evaluate((text) => {
    document.querySelector("#reading")?.remove();
    const element = document.createElement("p");
    element.id = "reading";
    element.textContent = text;
    document.body.append(element);
  }, paragraph);
  await page.click("#reading", { count: 3 });
  await (await page.waitForSelector("aria/Translate selection", { timeout: 5000 })).click();
  const startedAt = Date.now();
  const bubble = await page.waitForSelector('aria/Translation[role="dialog"]', { timeout: 5000 });
  const text = await waitForTextInSameShadowRoot(bubble, ".pz-translate-text, .pz-translate-status", RESULT_TIMEOUT_MS);
  const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
  await page.keyboard.press("Escape");
  await page.mouse.click(5, 5);
  await new Promise((resolve) => setTimeout(resolve, 300));
  return { text: text?.trim() ?? null, seconds };
}

const RAIL_CASES = [
  {
    leaf: "Refine prompt",
    input: ENGLISH_PROMPT,
    expect: (text) => text !== ENGLISH_PROMPT && isEnglishOnly(text),
  },
  {
    leaf: "Fix grammar",
    input: GRAMMAR_PROMPT,
    expect: (text) => text !== GRAMMAR_PROMPT && !/\bbuyed\b/i.test(text) && !/\bhas went\b/i.test(text),
  },
  { leaf: "Shorten", input: LONG_PROMPT, expect: (text) => wordCount(text) < wordCount(LONG_PROMPT) },
  {
    group: "Translate",
    leaf: "Vietnamese",
    input: ENGLISH_PROMPT,
    expect: (text) => VIETNAMESE_LETTERS.test(text) && keepsMostOfTheContent(ENGLISH_PROMPT, text, 0.8),
  },
  {
    group: "Translate",
    leaf: "English",
    input: VIETNAMESE_PROMPT,
    expect: (text) => isEnglishOnly(text) && keepsMostOfTheContent(VIETNAMESE_PROMPT, text, 0.4),
  },
  { group: "Change tone", leaf: "Professional", input: ENGLISH_PROMPT, expect: (text) => isEnglishOnly(text) },
  { group: "Change tone", leaf: "Friendly", input: ENGLISH_PROMPT, expect: (text) => isEnglishOnly(text) },
  { group: "Change tone", leaf: "Direct", input: ENGLISH_PROMPT, expect: (text) => isEnglishOnly(text) },
];

if (!REAL_NANO) {
  console.log("Set PROMPTIZER_E2E_REAL_NANO=1 (pnpm run test:e2e:real-nano) to run against real Gemini Nano.");
  process.exitCode = 1;
} else {
  await runCase("real-nano", async (page, check, browser) => {
    const statuses = await ensureOnDeviceModels(browser);
    for (const [label, status] of statuses) {
      check(`${label} is ready on this device`, status === "ready", status);
    }
    await page.bringToFront();

    for (const railCase of RAIL_CASES) {
      const { text, seconds } = await runRailAction(page, railCase);
      console.log(`  ${railCase.leaf} (${seconds}s): ${JSON.stringify(text)}`);
      check(
        `${railCase.leaf} returns a real Nano result`,
        text !== null && text.length > 0 && text !== ERROR_MESSAGE && railCase.expect(text),
        JSON.stringify(text),
      );
    }

    const toVietnamese = await translateSelection(page, ENGLISH_PARAGRAPH);
    console.log(`  Translate selection en→vi (${toVietnamese.seconds}s): ${JSON.stringify(toVietnamese.text)}`);
    check(
      "selecting English page text translates it to Vietnamese",
      toVietnamese.text !== null &&
        VIETNAMESE_LETTERS.test(toVietnamese.text) &&
        keepsMostOfTheContent(ENGLISH_PARAGRAPH, toVietnamese.text, 0.8),
      JSON.stringify(toVietnamese.text),
    );
    const toEnglish = await translateSelection(page, VIETNAMESE_PARAGRAPH);
    console.log(`  Translate selection vi→en (${toEnglish.seconds}s): ${JSON.stringify(toEnglish.text)}`);
    check(
      "selecting Vietnamese page text translates it to English",
      toEnglish.text !== null &&
        isEnglishOnly(toEnglish.text) &&
        keepsMostOfTheContent(VIETNAMESE_PARAGRAPH, toEnglish.text, 0.4),
      JSON.stringify(toEnglish.text),
    );
  });
}
