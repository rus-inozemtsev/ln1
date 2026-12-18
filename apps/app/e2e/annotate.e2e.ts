import { expect, test } from "@playwright/test";

const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;
// The UI may be in English or Russian.
const ANNOTATE = /Annotate|Аннотировать/u;
const SAVE = /^(?:Save|Сохранить)$/u;
const TEXT_TOOL = /^(?:Text|Текст)$/u;

test("an image in a document is annotated, saved and shown over the original", async ({
  page,
  baseURL,
}) => {
  test.skip(
    !(email && password),
    "Set E2E_EMAIL and E2E_PASSWORD in apps/app/.env"
  );
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));

  const signIn = await page.request.post("/api/auth/sign-in/email", {
    data: { email, password },
    headers: { origin: baseURL ?? "" },
  });
  expect(signIn.ok(), await signIn.text()).toBe(true);

  const organizations = (await (
    await page.request.get("/api/organization")
  ).json()) as { id: string }[];
  const organizationId =
    organizations[0]?.id ??
    (
      (await (
        await page.request.post("/api/organization", { data: { title: "E2E" } })
      ).json()) as { id: string }
    ).id;

  // A 480×320 PNG with a diagonal, drawn by the browser.
  await page.goto("/");
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 480;
    c.height = 320;
    const g = c.getContext("2d") as CanvasRenderingContext2D;
    g.fillStyle = "#e0f2fe";
    g.fillRect(0, 0, 480, 320);
    g.strokeStyle = "#0369a1";
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(480, 320);
    g.stroke();
    return c.toDataURL("image/png").split(",")[1];
  });
  const upload = await page.request.post(
    `/api/organization/${organizationId}/file`,
    {
      multipart: {
        file: {
          name: "e2e.png",
          mimeType: "image/png",
          buffer: Buffer.from(png, "base64"),
        },
      },
    }
  );
  expect(upload.ok(), await upload.text()).toBe(true);
  const { id: fileId, url } = (await upload.json()) as {
    id: string;
    url: string;
  };

  const created = await page.request.post(
    `/api/drive/${organizationId}/document`,
    {
      data: { title: "E2E annotate" },
    }
  );
  expect(created.ok(), await created.text()).toBe(true);
  const { id: documentId } = (await created.json()) as { id: string };

  try {
    await page.request.patch(
      `/api/drive/${organizationId}/document/${documentId}`,
      {
        data: { content: `![e2e](${url})` },
      }
    );
    await page.goto(`/${organizationId}/document/${documentId}`);

    const image = page.locator(`img[src^="${url}"]`);
    await expect(image).toBeVisible();
    await image.hover();
    const annotate = page.getByRole("button", {
      name: ANNOTATE,
    });
    await expect(annotate).toBeVisible();
    await annotate.click();

    const dialog = page.getByRole("dialog", { name: ANNOTATE });
    await expect(dialog).toBeVisible();
    const canvas = dialog.locator("canvas").first();
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    if (!box) {
      throw new Error("No canvas");
    }
    // Arrow is the default tool.
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.7);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.3, {
      steps: 8,
    });
    await page.mouse.up();

    // A text: pick the tool, click where it goes, type, then Escape finishes it and keeps the editor open.
    await dialog.getByRole("button", { name: TEXT_TOOL }).click();
    await page.mouse.click(box.x + box.width * 0.1, box.y + box.height * 0.15);
    await page.keyboard.type("Hello e2e");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeVisible();

    await dialog.getByRole("button", { name: SAVE }).click();
    await expect(dialog).toBeHidden();

    const overlay = page.locator("svg line");
    await expect(overlay).toHaveCount(1);

    // The link now carries the annotation, and it survives a reload.
    await expect
      .poll(async () => {
        const doc = await page.request.get(
          `/api/drive/${organizationId}/document/${documentId}`
        );
        return ((await doc.json()) as { content: string | null }).content ?? "";
      })
      .toContain("#annotation=");
    await expect(page.locator("svg text")).toHaveText("Hello e2e");
    await page.reload();
    await expect(page.locator("svg line")).toHaveCount(1);
    await expect(page.locator("svg text")).toHaveText("Hello e2e");

    // Escape closes the editor without saving.
    await image.hover();
    await annotate.click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.locator("svg line")).toHaveCount(1);
    expect(errors).toEqual([]);
  } finally {
    await page.request.delete(
      `/api/drive/${organizationId}/document/${documentId}`
    );
    await page.request.delete(
      `/api/organization/${organizationId}/file/${fileId}`
    );
  }
});
