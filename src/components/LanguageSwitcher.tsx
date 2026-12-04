import { useTranslation, type Locale } from '../i18n'

const languages: Locale[] = ['ar', 'en']

export default function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { t, locale, setLocale } = useTranslation()

  return (
    <div className={`segmented ${className}`} role="group" aria-label={t('lang.switchTo')}>
      {languages.map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLocale(code)}
          aria-pressed={locale === code}
          className="!px-2.5 !py-1 !text-xs"
        >
          {code === 'ar' ? 'ع' : 'EN'}
          <span className="sr-only">{t(`lang.${code}`)}</span>
        </button>
      ))}
    </div>
  )
}
