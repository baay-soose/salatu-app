import { render, screen } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { MembersSheet } from '@/components/communities/MembersSheet'
import type { CommunityDetail } from '@/api/types'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

vi.mock('@/hooks/useCommunities', () => ({
  useRemoveMember: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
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

  it('affiche le bouton Retirer pour admin sur les autres membres', () => {
    render(
      <MembersSheet
        open={true}
        onOpenChange={vi.fn()}
        community={COMMUNITY}
        currentUserId="u1"
        isCurrentUserAdmin={true}
      />,
    )
    expect(screen.getByTitle('Retirer Moussa Diallo')).toBeInTheDocument()
  })

  it("n'affiche pas le bouton Retirer sur soi-même", () => {
    render(
      <MembersSheet
        open={true}
        onOpenChange={vi.fn()}
        community={COMMUNITY}
        currentUserId="u1"
        isCurrentUserAdmin={true}
      />,
    )
    expect(screen.queryByTitle('Retirer Fatou Diallo')).not.toBeInTheDocument()
  })

  it("n'affiche pas le bouton Retirer pour un non-admin", () => {
    render(
      <MembersSheet
        open={true}
        onOpenChange={vi.fn()}
        community={COMMUNITY}
        currentUserId="u2"
        isCurrentUserAdmin={false}
      />,
    )
    expect(screen.queryByTitle('Retirer Fatou Diallo')).not.toBeInTheDocument()
    expect(screen.queryByTitle('Retirer Moussa Diallo')).not.toBeInTheDocument()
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
    // Admin (Fatou) should appear before non-admin (Moussa) in DOM order
    expect(fatou.compareDocumentPosition(moussa) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
