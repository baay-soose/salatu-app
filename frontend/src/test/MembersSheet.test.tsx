import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { MembersSheet } from '@/components/communities/MembersSheet'
import type { CommunityDetail } from '@/api/types'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

vi.mock('@/hooks/useCommunities', () => ({
  useRemoveMember: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
  usePromoteMember: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
  useDemoteMember: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
}))

const COMMUNITY: CommunityDetail = {
  id: 'comm-1',
  name: 'Famille Diallo',
  description: null,
  admin_id: 'u1',
  invitation_code: 'ABCDEFGH',
  created_at: new Date().toISOString(),
  current_user_role: 'admin',
  member_count: 2,
  members: [
    { user_id: 'u1', full_name: 'Fatou Diallo', role: 'admin', joined_at: new Date().toISOString() },
    { user_id: 'u2', full_name: 'Moussa Diallo', role: 'membre', joined_at: new Date().toISOString() },
  ],
}

function actionTriggers() {
  return screen.queryAllByRole('button').filter(
    (b) => b.getAttribute('aria-haspopup') === 'menu',
  )
}

describe('MembersSheet', () => {
  beforeEach(() => vi.clearAllMocks())

  it('est fermé quand open=false', () => {
    render(
      <MembersSheet
        open={false}
        onOpenChange={vi.fn()}
        community={COMMUNITY}
        currentUserId="u1"
        isCurrentUserAdmin={true}
      />,
    )
    expect(screen.queryByText('Fatou Diallo')).not.toBeInTheDocument()
  })

  it('affiche tous les membres quand open=true', () => {
    render(
      <MembersSheet
        open={true}
        onOpenChange={vi.fn()}
        community={COMMUNITY}
        currentUserId="u1"
        isCurrentUserAdmin={true}
      />,
    )
    expect(screen.getByText('Fatou Diallo')).toBeInTheDocument()
    expect(screen.getByText('Moussa Diallo')).toBeInTheDocument()
  })

  it('affiche le titre avec le nom de la communauté', () => {
    render(
      <MembersSheet
        open={true}
        onOpenChange={vi.fn()}
        community={COMMUNITY}
        currentUserId="u1"
        isCurrentUserAdmin={true}
      />,
    )
    expect(screen.getByText('Membres de Famille Diallo')).toBeInTheDocument()
  })

  it('affiche le menu d\'actions pour admin sur les autres membres', () => {
    render(
      <MembersSheet
        open={true}
        onOpenChange={vi.fn()}
        community={COMMUNITY}
        currentUserId="u1"
        isCurrentUserAdmin={true}
      />,
    )
    // Moussa (not self) → 1 dropdown trigger
    expect(actionTriggers()).toHaveLength(1)
  })

  it("n'affiche pas le menu d'actions sur soi-même", () => {
    render(
      <MembersSheet
        open={true}
        onOpenChange={vi.fn()}
        community={COMMUNITY}
        currentUserId="u1"
        isCurrentUserAdmin={true}
      />,
    )
    // Only 1 action trigger (Moussa) — none for Fatou (self)
    expect(actionTriggers()).toHaveLength(1)
  })

  it("n'affiche pas le menu d'actions pour un non-admin", () => {
    render(
      <MembersSheet
        open={true}
        onOpenChange={vi.fn()}
        community={COMMUNITY}
        currentUserId="u2"
        isCurrentUserAdmin={false}
      />,
    )
    expect(actionTriggers()).toHaveLength(0)
  })

  it('affiche le bouton Quitter si onLeaveCommunity est fourni', () => {
    render(
      <MembersSheet
        open={true}
        onOpenChange={vi.fn()}
        community={COMMUNITY}
        currentUserId="u2"
        isCurrentUserAdmin={false}
        onLeaveCommunity={vi.fn()}
      />,
    )
    expect(screen.getByRole('button', { name: /quitter la communauté/i })).toBeInTheDocument()
  })

  it("n'affiche pas le bouton Quitter si onLeaveCommunity est absent", () => {
    render(
      <MembersSheet
        open={true}
        onOpenChange={vi.fn()}
        community={COMMUNITY}
        currentUserId="u2"
        isCurrentUserAdmin={false}
      />,
    )
    expect(screen.queryByRole('button', { name: /quitter la communauté/i })).not.toBeInTheDocument()
  })

  it('appelle onLeaveCommunity au clic sur le bouton Quitter', async () => {
    const onLeave = vi.fn()
    render(
      <MembersSheet
        open={true}
        onOpenChange={vi.fn()}
        community={COMMUNITY}
        currentUserId="u2"
        isCurrentUserAdmin={false}
        onLeaveCommunity={onLeave}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: /quitter la communauté/i }))
    expect(onLeave).toHaveBeenCalledOnce()
  })

  it('affiche le texte aide sous le bouton Quitter', () => {
    render(
      <MembersSheet
        open={true}
        onOpenChange={vi.fn()}
        community={COMMUNITY}
        currentUserId="u2"
        isCurrentUserAdmin={false}
        onLeaveCommunity={vi.fn()}
      />,
    )
    expect(screen.getByText(/contributions resteront visibles/i)).toBeInTheDocument()
  })

  it("trie l'admin en premier, puis les autres par nom alphabétique", () => {
    const community = {
      ...COMMUNITY,
      name: 'Club Test',
      members: [
        { user_id: 'u3', full_name: 'Zineb Sy', role: 'membre' as const, joined_at: new Date().toISOString() },
        { user_id: 'u2', full_name: 'Moussa Traore', role: 'membre' as const, joined_at: new Date().toISOString() },
        { user_id: 'u1', full_name: 'Fatou Sall', role: 'admin' as const, joined_at: new Date().toISOString() },
      ],
    }
    render(
      <MembersSheet
        open={true}
        onOpenChange={vi.fn()}
        community={community}
        currentUserId="u1"
        isCurrentUserAdmin={true}
      />,
    )
    const fatou = screen.getByText('Fatou Sall')
    const moussa = screen.getByText('Moussa Traore')
    expect(fatou.compareDocumentPosition(moussa) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
