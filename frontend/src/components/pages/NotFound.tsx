import { Link } from 'react-router-dom'
import { FileQuestion } from 'lucide-react'
import { Button } from '../ui/Button'

export function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="w-12 h-12 rounded-md bg-bg-card border border-border flex items-center justify-center mb-4">
        <FileQuestion size={22} className="text-text-muted" />
      </div>
      <h1 className="text-xl font-semibold text-text mb-1">Page not found</h1>
      <p className="text-sm text-text-muted mb-6">
        The page you're looking for doesn't exist or was moved.
      </p>
      <Link to="/">
        <Button>Back to dashboard</Button>
      </Link>
    </div>
  )
}
