import { defineI18n } from "fumadocs-core/i18n";
import { loader } from "fumadocs-core/source";
import { metaSchema, pageSchema } from "fumadocs-core/source/schema";
import { defineDocs } from "fumadocs-mdx/macro";
import { uiTranslations } from "fumadocs-ui/i18n";

// The locale comes from the app's `locale` cookie, never from the URL: `/[lang]` would clash with `/[organizationId]`.
export const docsI18n = defineI18n({
  defaultLanguage: "en",
  languages: ["en", "ru"],
  hideLocale: "always",
});

const docs = defineDocs({
  dir: "content/docs",
  docs: { schema: pageSchema },
  meta: { schema: metaSchema },
});

export const source = loader({
  i18n: docsI18n,
  baseUrl: "/docs",
  source: docs.toFumadocsSource(),
});

// shortcut: Fumadocs ships no Russian pack, so only the most visible strings are translated.
export const translations = docsI18n
  .translations()
  .extend(uiTranslations())
  .add({
    en: { displayName: "English" },
    ru: {
      displayName: "Русский",
      "Search(search trigger)": "Поиск",
      "No results found(search dialog)": "Ничего не найдено",
      "On this page(table of contents)": "На этой странице",
      "No Headings(table of contents)": "Нет заголовков",
      "Next Page(pagination)": "Следующая",
      "Previous Page(pagination)": "Предыдущая",
      "Back to Home(404 not found page)": "На главную",
    },
  });
