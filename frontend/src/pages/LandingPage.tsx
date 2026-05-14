import { Link } from 'react-router-dom'
import { Logo } from '@/components/branding/Logo'
import { Button } from '@/components/ui/button'

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      {/* Background fill — visible behind the illustration on wide screens */}
      <div className="absolute inset-0 -z-20 bg-gradient-to-b from-emerald-50/30 via-white to-emerald-50/40" />

      {/* Background illustration — entièrement visible, sans rogner */}
      <div className="absolute inset-0 -z-10 flex items-center justify-center overflow-hidden">
        <picture className="w-full h-full flex items-center justify-center">
          <source
            media="(min-width: 1280px)"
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
            className="max-w-full max-h-full w-auto h-auto object-contain opacity-50"
            loading="eager"
            fetchPriority="high"
          />
        </picture>
      </div>

      {/* Overlay pour lisibilité du texte */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-white/40 via-white/20 to-white/60" />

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
