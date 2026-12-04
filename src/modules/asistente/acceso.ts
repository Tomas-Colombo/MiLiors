import 'server-only'
import { cache } from 'react'
import { createAdminClient } from '@/lib/supabase/server-admin'
import { getReclutadorId } from '@/modules/empresas/queries'

/**
 * Whether the current recruiter may consult the AI assistant about a candidate:
 * the candidate must have applied to at least one of the recruiter's job posts.
 * Same rule as consultarAsistente and the assistant page; the candidate profile
 * uses it to avoid offering the assistant for candidates found via search.
 */
export const puedeConsultarAsistente = cache(async (postulanteId: string): Promise<boolean> => {
  const reclutadorId = await getReclutadorId()
  if (!reclutadorId) return false

  const admin = createAdminClient()
  const { data } = await admin
    .from('postulacion')
    .select('id, puesto!inner(reclutador_id)')
    .eq('postulante_id', postulanteId)
    .eq('puesto.reclutador_id', reclutadorId)
    .limit(1)
    .maybeSingle()

  return !!data
})
