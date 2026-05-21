import { useEffect } from 'react'
import { useAssistantStore } from '../store/assistant'
import type { PageContext } from '../types'

export function usePageContext(ctx: PageContext) {
  const setPageContext = useAssistantStore((s) => s.setPageContext)
  useEffect(() => {
    setPageContext(ctx)
    return () => setPageContext(null)
  }, [ctx.page, ctx.certId, ctx.domain, ctx.agency, setPageContext])
}
