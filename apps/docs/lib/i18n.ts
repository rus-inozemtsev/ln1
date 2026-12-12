import { defineI18n } from 'fumadocs-core/i18n';

export const i18n = defineI18n({
  defaultLanguage: 'en',
  languages: ['en', 'ru'],
  // `/docs` for English, `/ru/docs` for Russian
  hideLocale: 'default-locale',
});
