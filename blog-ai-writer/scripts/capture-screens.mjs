// 현재 UI 화면 캡처용 일회성 스크립트 (Claude 디자인 참고자료 생성)
// 사용: GENERATION_MODE=mock 으로 띄운 dev 서버(:3010) 대상.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = "http://localhost:3010";
const OUT = "design-screenshots";
mkdirSync(OUT, { recursive: true });

const SAMPLE = {
  keywords: "성수동 카페, 디저트 맛집",
  emphasis: "조용한 분위기와 가성비를 강조하고 싶어요",
  restaurant: {
    placeName: "성수동 로스터리 카페",
    region: "서울 성동구 성수동",
    menus: "바닐라 라떼, 바스크 치즈케이크, 수제 스콘",
    visitPurpose: "주말 오후 친구와 카공 겸 디저트",
    atmosphere: "노출 콘크리트 인테리어에 조용하고 아늑한 분위기",
    highlights: "디저트가 직접 구운 수제라 신선함, 좌석 간격 넓음",
    recommendedFor: "조용한 카페를 찾는 직장인, 카공족",
  },
};

async function fillById(page, id, value) {
  const el = page.locator(`#${id}`);
  if (await el.count()) await el.fill(value);
}

async function shot(page, name) {
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  console.log("saved", name);
}

const CHROME_EXE =
  "C:/Users/001kw/AppData/Local/ms-playwright/chromium-1228/chrome-win64/chrome.exe";

async function run(label, viewport) {
  const browser = await chromium.launch({ executablePath: CHROME_EXE });
  const page = await browser.newPage({ viewport, deviceScaleFactor: 2 });

  // 1) 유형 선택
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await shot(page, `${label}-01-type-select`);

  // 맛집 카드 선택 → 폼
  await page.getByRole("button").first().click();
  await page.waitForTimeout(300);

  // 2) 입력 폼 (샘플 채움)
  await fillById(page, "keywords", SAMPLE.keywords);
  await page.locator('input[name="tone"]').first().check();
  await fillById(page, "emphasis", SAMPLE.emphasis);
  for (const [k, v] of Object.entries(SAMPLE.restaurant)) {
    await fillById(page, `restaurant-${k}`, v);
  }
  await page.waitForTimeout(300);
  await shot(page, `${label}-02-form`);

  // 3) 생성 → 결과 (mock 이라 빠름)
  await page.getByRole("button", { name: /생성하기/ }).first().click();
  await page.getByRole("heading", { name: "제목 후보" }).waitFor({ timeout: 20000 });
  await page.waitForTimeout(500);
  await shot(page, `${label}-03-result`);

  await browser.close();
}

await run("desktop", { width: 1440, height: 900 });
await run("mobile", { width: 390, height: 844 });
console.log("DONE");
