import { Link } from 'react-router-dom'
import { Logo } from '@/components/branding/Logo'
import { Button } from '@/components/ui/button'

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      {/* Background illustration */}
      <div className="absolute inset-0 -z-10">
        <picture>
          <source
            media="(min-width: 1024px)"
            srcSet="/illustrations/landing-illustration-desktop.webp"
            type="image/webp"
          />
          <source
            media="(min-width: 768px)"
            srcSet="/illustrations/landing-illustration-tablet.webp"
            type="image/webp"
          />
          <source
            srcSet="/illustrations/landing-illustration-mobile.webp"
            type="image/webp"
          />
          <img
            src="/illustrations/landing-illustration-fallback.png"
            alt=""
            className="w-full h-full object-cover object-center opacity-60"
            loading="eager"
            fetchPriority="high"
          />
        </picture>
      </div>

      {/* Gradient overlay for text readability */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-white/75 via-white/55 to-white/85" />

      {/* Header */}
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm border-b border-emerald-100/60">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5 md:px-12 md:py-6">
          <Logo size={36} showText />
          <Link
            to="/login"
            className="text-emerald-700 hover:text-emerald-800 font-medium transition-colors text-sm md:text-base"
          >
            Se connecter
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center relative z-10 px-6 py-16 md:py-24">
        <h1 className="animate-fade-in-up text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight text-emerald-900 text-center leading-tight max-w-4xl">
          Vos intentions collectives,
          <br />
          en un seul endroit.
        </h1>

        <p className="animate-fade-in-up delay-100 text-base md:text-xl text-slate-700 text-center max-w-2xl mx-auto mt-6 leading-relaxed">
          Coordonnez vos prières en communauté. Fixez un objectif commun,
          et avancez ensemble.
        </p>

        <div className="animate-fade-in-up delay-200 flex flex-col items-center mt-10">
          <Button
            asChild
            size="lg"
            className="px-10 py-6 text-base shadow-xl shadow-emerald-200/60 hover:shadow-emerald-300/70 transition-shadow"
          >
            <Link to="/register">Commencer gratuitement</Link>
          </Button>
          <p className="text-xs text-slate-600 mt-3">
            Gratuit · Aucune carte requise
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 py-6 text-sm text-slate-500 text-center">
        © {new Date().getFullYear()} BSN, Inc. Tous les droits sont réservés.
      </footer>
    </div>
  )
}
