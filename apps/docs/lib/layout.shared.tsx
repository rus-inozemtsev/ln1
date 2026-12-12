import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { uiTranslations } from 'fumadocs-ui/i18n';
import { i18n } from '@/lib/i18n';
import { appName, gitConfig } from './shared';

// shortcut: Fumadocs ships no Russian pack, so only the most visible strings are translated.
export const translations = i18n
  .translations()
  .extend(uiTranslations())
  .add({
    en: { displayName: 'English' },
    ru: {
      displayName: 'Русский',
      'Search(search trigger)': 'Поиск',
      'No results found(search dialog)': 'Ничего не найдено',
      'On this page(table of contents)': 'На этой странице',
      'No Headings(table of contents)': 'Нет заголовков',
      'Next Page(pagination)': 'Следующая',
      'Previous Page(pagination)': 'Предыдущая',
      'Choose a language(language switcher)': 'Выберите язык',
      'Language(language switcher)': 'Язык',
      'Copy Markdown(page actions)': 'Копировать Markdown',
      'Copied Markdown(page actions)': 'Скопировано',
      'Last updated on(page footer)': 'Обновлено',
      'Back to Home(404 not found page)': 'На главную',
    },
  });

export function baseOptions(locale: string): BaseLayoutProps {
  return {
    nav: {
      // JSX supported
      title: appName,
      url: locale === i18n.defaultLanguage ? '/' : `/${locale}`,
    },
    githubUrl: `https://github.com/${gitConfig.user}/${gitConfig.repo}`,
  };
}
