import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('server-only', () => ({}))

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>()
  return { ...actual, cache: (fn: unknown) => fn }
})

vi.mock('@/lib/supabase/server-admin', () => ({
  createAdminClient: vi.fn(),
}))

vi.mock('@/modules/empresas/queries', () => ({
  getReclutadorId: vi.fn(),
}))

import { createAdminClient } from '@/lib/supabase/server-admin'
import { getReclutadorId } from '@/modules/empresas/queries'
import { puedeConsultarAsistente } from './acceso'

function mockPostulacion(data: unknown) {
  const builder = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue({ data, error: null }),
  }
  const from = vi.fn().mockReturnValue(builder)
  vi.mocked(createAdminClient).mockReturnValue({ from } as never)
  return { from, builder }
}

describe('asistente/acceso — puedeConsultarAsistente', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('permite consultar si el postulante se postuló a un puesto del reclutador', async () => {
    vi.mocked(getReclutadorId).mockResolvedValue('rec-1')
    const { from, builder } = mockPostulacion({ id: 'post-1' })

    await expect(puedeConsultarAsistente('pos-1')).resolves.toBe(true)
    expect(from).toHaveBeenCalledWith('postulacion')
    // Without !inner the reclutador filter would only trim the embedded puesto,
    // not the postulacion rows, and any postulación would enable the assistant.
    expect(builder.select).toHaveBeenCalledWith(expect.stringContaining('puesto!inner(reclutador_id)'))
    expect(builder.eq).toHaveBeenCalledWith('postulante_id', 'pos-1')
    expect(builder.eq).toHaveBeenCalledWith('puesto.reclutador_id', 'rec-1')
  })

  it('no permite consultar si el postulante no se postuló a ningún puesto del reclutador', async () => {
    vi.mocked(getReclutadorId).mockResolvedValue('rec-1')
    mockPostulacion(null)

    await expect(puedeConsultarAsistente('pos-1')).resolves.toBe(false)
  })

  it('no permite consultar sin reclutador y no consulta la base', async () => {
    vi.mocked(getReclutadorId).mockResolvedValue(null)

    await expect(puedeConsultarAsistente('pos-1')).resolves.toBe(false)
    expect(createAdminClient).not.toHaveBeenCalled()
  })
})
