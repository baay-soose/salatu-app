import { Link } from 'react-router-dom'
import { Logo } from '@/components/branding/Logo'
import { MosqueSilhouette } from '@/components/branding/MosqueSilhouette'
import { Button } from '@/components/ui/button'

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-emerald-50/40 via-white to-emerald-50/30">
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
      <main className="flex-1 flex flex-col items-center justify-center relative overflow-hidden px-6 py-16 md:py-24">
        {/* Logo grand */}
        <div className="animate-fade-in mb-8 md:mb-10">
          <Logo size={80} showText={false} />
        </div>

        {/* Titre */}
        <h1 className="animate-fade-in-up delay-100 text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight text-emerald-900 text-center leading-tight">
          Vos intentions collectives,
          <br />
          en un seul endroit.
        </h1>

        {/* Sous-titre */}
        <p className="animate-fade-in-up delay-200 text-base md:text-xl text-slate-600 text-center max-w-2xl mx-auto mt-6 leading-relaxed">
          Coordonnez vos prières en communauté. Fixez un objectif commun,
          et avancez ensemble.
        </p>

        {/* CTA */}
        <div className="animate-fade-in-up delay-300 flex flex-col items-center mt-10">
          <Button
            asChild
            size="lg"
            className="px-10 py-6 text-base shadow-lg shadow-emerald-200/60 hover:shadow-emerald-300/60 transition-shadow"
          >
            <Link to="/register">Commencer gratuitement</Link>
          </Button>
          <p className="text-xs text-slate-500 mt-3">
            Aucune carte bancaire · 100% gratuit
          </p>
        </div>

        {/* Silhouette mosquée */}
        <div className="animate-fade-in-up delay-400 absolute bottom-0 left-0 right-0 pointer-events-none">
          <MosqueSilhouette className="w-full text-emerald-700 opacity-[15%]" />
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 text-sm text-slate-500 text-center">
        Construit avec ❤️ pour les communautés qui prient ensemble · {new Date().getFullYear()}
      </footer>
    </div>
  )
}
