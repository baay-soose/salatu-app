import { Link } from 'react-router-dom'
import { Logo } from '@/components/branding/Logo'
import { Button } from '@/components/ui/button'

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-white via-emerald-50/20 to-white dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
      {/* Header */}
      <header className="px-6 py-5 md:px-12 md:py-6 flex items-center justify-between">
        <Logo size={36} showText />
        <Link
          to="/login"
          className="text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 font-medium transition-colors text-sm md:text-base"
        >
          Se connecter
        </Link>
      </header>

      {/* Hero — deux colonnes desktop, empilé mobile */}
      <main className="flex-1 flex items-center">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-8 md:py-16 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">

            {/* Colonne texte — dessus sur mobile, gauche sur desktop */}
            <div className="order-1 text-center lg:text-left">
              <h1 className="animate-fade-in-up text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-emerald-900 dark:text-emerald-100 leading-tight">
                Vos intentions collectives,
                <br />
                en un seul endroit.
              </h1>
              <p className="animate-fade-in-up delay-100 mt-6 text-base md:text-lg text-slate-600 dark:text-slate-400 max-w-xl mx-auto lg:mx-0">
                Coordonnez vos prières en communauté. Fixez un objectif commun,
                et avancez ensemble.
              </p>
              <div className="animate-fade-in-up delay-200 mt-8">
                <Button
                  asChild
                  size="lg"
                  className="px-8 py-6 text-base shadow-xl shadow-emerald-700/20"
                >
                  <Link to="/register">Commencer gratuitement</Link>
                </Button>
                
              </div>
            </div>

            {/* Colonne illustration — dessous sur mobile, droite sur desktop */}
            <div className="order-2 flex items-center justify-center animate-fade-in-up delay-100">
              <picture className="w-full max-w-md lg:max-w-full">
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
                  alt="Illustration : Coran ouvert sur rehal devant une mosquée"
                  className="w-full h-auto rounded-2xl"
                  loading="eager"
                  fetchPriority="high"
                />
              </picture>
            </div>

          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-6 text-center text-sm text-slate-500 dark:text-gray-500 border-t border-slate-100 dark:border-gray-800">
        © {new Date().getFullYear()} BSN, Inc. Tous les droits sont réservés.
      </footer>
    </div>
  )
}
