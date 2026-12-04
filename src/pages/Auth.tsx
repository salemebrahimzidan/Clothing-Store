import { Ban, Eye, EyeOff, Loader2, MailCheck, MessageCircle, Shirt } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from '../i18n'
import { signIn, signUp, useAuth, type AuthErrorCode } from '../lib/auth'
import { createWhatsAppOrderUrl } from '../utils/whatsapp'

// Only same-site paths are accepted as the page to return to after signing in.
function safeNext(value: string | null) {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : '/account'
}

export default function Auth({ mode }: { mode: 'login' | 'register' }) {
  const { t } = useTranslation()
  const { user, ready } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<AuthErrorCode | null>(params.get('blocked') ? 'blocked' : null)
  const [showPassword, setShowPassword] = useState(false)
  const [confirmEmail, setConfirmEmail] = useState('')
  const isLogin = mode === 'login'
  const blocked = error === 'blocked'
  const query = params.get('next') ? `?next=${encodeURIComponent(next)}` : ''

  if (ready && user && !confirmEmail) return <Navigate to={next} replace />

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    setBusy(true)
    setError(null)
    if (isLogin) {
      const failure = await signIn(email, password)
      setBusy(false)
      if (failure) setError(failure)
      else navigate(next, { replace: true })
      return
    }
    const outcome = await signUp(String(form.get('name') ?? ''), email, password)
    setBusy(false)
    if ('error' in outcome) setError(outcome.error)
    else if (outcome.result === 'confirm') setConfirmEmail(email)
    else navigate(next, { replace: true })
  }

  return (
    <section className="container-x flex justify-center py-12 md:py-20">
      <div className="w-full max-w-md" style={{ animation: 'rise-in 0.4s both' }}>
        <div className="mb-6 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-accent text-white shadow-lg shadow-accent/25">
            <Shirt size={22} />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight">
            {blocked ? t('auth.blockedHeading') : confirmEmail ? t('auth.checkEmailTitle') : isLogin ? t('auth.signInTitle') : t('auth.signUpTitle')}
          </h1>
          {!confirmEmail && !blocked ? (
            <p className="mt-1 text-sm text-muted">{isLogin ? t('auth.signInBody') : t('auth.signUpBody')}</p>
          ) : null}
        </div>

        <div className="card p-6 md:p-8">
          {blocked ? (
            <div role="alert" className="text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-danger-soft text-danger">
                <Ban size={30} />
              </span>
              <h2 className="mt-4 text-xl font-extrabold">{t('auth.blockedTitle')}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{t('auth.blockedBody')}</p>
              <a
                href={createWhatsAppOrderUrl(t('auth.blockedWhatsapp'))}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary mt-6 h-11 w-full"
              >
                <MessageCircle size={17} /> {t('auth.blockedContact')}
              </a>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Link to="/" className="btn btn-ghost">{t('auth.blockedHome')}</Link>
                <button type="button" onClick={() => { setError(null); navigate('/account/login', { replace: true }) }} className="btn btn-ghost">
                  {t('auth.blockedOther')}
                </button>
              </div>
            </div>
          ) : confirmEmail ? (
            <div className="text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-accent-soft text-accent">
                <MailCheck size={26} />
              </span>
              <p className="mt-4 text-sm leading-relaxed text-ink-2">{t('auth.checkEmailBody', { email: confirmEmail })}</p>
              <Link to={`/account/login${query}`} className="btn btn-primary mt-6 w-full">
                {t('auth.signInLink')}
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              {!isLogin ? (
                <label className="block">
                  <span className="label">{t('auth.fullName')}</span>
                  <input required name="name" maxLength={200} autoComplete="name" className="field" />
                </label>
              ) : null}
              <label className="block">
                <span className="label">{t('auth.email')}</span>
                <input required name="email" type="email" dir="ltr" autoComplete="email" className="field text-start" />
              </label>
              <label className="block">
                <span className="label">{t('auth.password')}</span>
                <span className="relative block">
                  <input
                    required
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    minLength={isLogin ? undefined : 8}
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                    className="field pe-11 text-start"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={t('auth.password')}
                    aria-pressed={showPassword}
                    className="absolute end-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-sand hover:text-ink"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </span>
                {!isLogin ? <span className="mt-1 block text-xs text-muted">{t('auth.passwordHint')}</span> : null}
              </label>

              {error ? (
                <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2.5 text-sm text-danger">
                  {t(`auth.errors.${error}`)}
                  {error === 'exists' ? (
                    <>
                      {' '}
                      <Link to={`/account/login${query}`} className="font-semibold underline">
                        {t('auth.signInLink')}
                      </Link>
                    </>
                  ) : null}
                </p>
              ) : null}

              <button type="submit" disabled={busy} className="btn btn-primary h-11 w-full">
                {busy ? <Loader2 size={16} className="animate-spin" /> : null}
                {busy ? t('auth.working') : isLogin ? t('auth.signIn') : t('auth.signUp')}
              </button>
            </form>
          )}
        </div>

        {!confirmEmail && !blocked ? (
          <p className="mt-5 text-center text-sm text-muted">
            {isLogin ? t('auth.noAccount') : t('auth.haveAccount')}{' '}
            <Link to={`${isLogin ? '/account/register' : '/account/login'}${query}`} className="font-semibold text-accent hover:underline">
              {isLogin ? t('auth.createOne') : t('auth.signInLink')}
            </Link>
          </p>
        ) : null}
      </div>
    </section>
  )
}
