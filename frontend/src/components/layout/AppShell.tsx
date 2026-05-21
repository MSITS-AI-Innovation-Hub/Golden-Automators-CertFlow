import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { AIAssistant } from '../AIAssistant'
import { AutopilotController } from '../AutopilotController'
import { AutopilotOverlay } from '../AutopilotOverlay'
import { AutopilotCursor } from '../AutopilotCursor'
import { AutopilotSpotlight } from '../AutopilotSpotlight'
import { SlackToast } from '../SlackToast'
import { useAssistantStore } from '../../store/assistant'

export function AppShell() {
  const open = useAssistantStore((s) => s.open)
  return (
    <div
      className="h-screen overflow-hidden bg-bg grid transition-[grid-template-columns] duration-200"
      style={{
        gridTemplateRows: '56px minmax(0, 1fr)',
        gridTemplateColumns: open
          ? '240px minmax(0, 1fr) 380px'
          : '240px minmax(0, 1fr)',
        gridAutoFlow: 'column',
      }}
    >
      <Sidebar />
      <TopBar />
      <main className="overflow-y-auto overflow-x-hidden min-w-0">
        <div className="max-w-[1400px] mx-auto px-8 py-6">
          <Outlet />
        </div>
      </main>
      <AIAssistant />
      <AutopilotController />
      <AutopilotOverlay />
      <AutopilotCursor />
      <AutopilotSpotlight />
      <SlackToast />
    </div>
  )
}
