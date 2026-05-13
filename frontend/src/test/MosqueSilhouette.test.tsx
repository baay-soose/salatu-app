import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { MosqueSilhouette } from '@/components/branding/MosqueSilhouette'

describe('MosqueSilhouette', () => {
  it('rend un élément SVG', () => {
    const { container } = render(<MosqueSilhouette />)
    expect(container.querySelector('svg')).toBeInTheDocument()
  })

  it('possède le bon viewBox (800×160)', () => {
    const { container } = render(<MosqueSilhouette />)
    expect(container.querySelector('svg')).toHaveAttribute('viewBox', '0 0 800 160')
  })

  it('applique la prop className au SVG', () => {
    const { container } = render(<MosqueSilhouette className="opacity-15 text-emerald-700" />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveClass('opacity-15')
    expect(svg).toHaveClass('text-emerald-700')
  })

  it('est masqué aux lecteurs d\'écran (aria-hidden)', () => {
    const { container } = render(<MosqueSilhouette />)
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
})
