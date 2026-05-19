import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { vi, describe, it, expect } from 'vitest'
import { MemberRow } from '@/components/communities/MemberRow'
import type { CommunityMember } from '@/api/types'

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))
vi.mock('@/api/communities', () => ({
  communitiesApi: {
    removeMember: vi.fn(),
    promoteMember: vi.fn(),
    demoteMember: vi.fn(),
  },
  extractErrorMessage: vi.fn((_, f) => f),
}))

const ADMIN: CommunityMember = {
  user_id: 'admin-1',
  full_name: 'Fatou Diallo',
  role: 'admin',
  joined_at: new Date().toISOString(),
}

const MEMBER: CommunityMember = {
  user_id: 'member-2',
  full_name: 'Moussa Diallo',
  role: 'membre',
  joined_at: new Date().toISOString(),
}

function renderRow(props: Partial<Parameters<typeof MemberRow>[0]> = {}) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <MemberRow
          member={MEMBER}
          communityId="comm-1"
          currentUserId="admin-1"
          isCurrentUserAdmin={true}
          adminCount={1}
          {...props}
        />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('MemberRow', () => {
  it('affiche le menu d\'actions si admin et pas soi-même', () => {
    renderRow()
    expect(screen.getByRole('button')).toBeInTheDocument()
  })

  it("cache le menu d'actions si l'utilisateur courant n'est pas admin", () => {
    renderRow({ isCurrentUserAdmin: false })
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('cache le menu d\'actions sur soi-même même si admin', () => {
    renderRow({ member: ADMIN, currentUserId: 'admin-1' })
    expect(screen.queryByRole('button')).toBeNull()
  })

  it("affiche (vous) à côté du nom pour l'utilisateur courant", () => {
    renderRow({ member: MEMBER, currentUserId: 'member-2' })
    expect(screen.getByText('(vous)')).toBeInTheDocument()
  })
})
