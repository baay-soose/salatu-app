import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { Logo } from '@/components/branding/Logo'

describe('Logo', () => {
  it('affiche le texte Niyya quand showText=true (défaut)', () => {
    render(<Logo />)
    expect(screen.getByText('Niyya')).toBeInTheDocument()
  })

  it("n'affiche pas le texte quand showText=false", () => {
    render(<Logo showText={false} />)
    expect(screen.queryByText('Niyya')).not.toBeInTheDocument()
  })

  it('applique la taille via width/height sur l\'image', () => {
    render(<Logo size={80} />)
    const img = screen.getByRole('img', { name: /niyya/i })
    expect(img).toHaveAttribute('width', '80')
    expect(img).toHaveAttribute('height', '80')
  })

  it('applique une className personnalisée au conteneur', () => {
    const { container } = render(<Logo className="custom-class" />)
    expect(container.firstChild).toHaveClass('custom-class')
  })
})
