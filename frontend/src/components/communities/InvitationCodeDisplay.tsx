import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface Props {
  code: string
}

// Formate le code en groupes de 4 : "ABCDEFGH" → "ABCD EFGH"
function formatCode(code: string): string {
  return code.replace(/(.{4})/g, '$1 ').trim()
}

export function InvitationCodeDisplay({ code }: Props) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex items-center gap-3 rounded-lg border bg-muted/30 px-4 py-3">
      <span className="flex-1 font-mono text-lg font-semibold tracking-[0.2em] text-foreground select-all">
        {formatCode(code)}
      </span>
      <Button
        variant="ghost"
        size="icon"
        onClick={handleCopy}
        className="h-8 w-8 shrink-0"
        title="Copier le code"
        aria-label="Copier le code d'invitation"
      >
        {copied ? (
          <Check className="h-4 w-4 text-emerald-600" />
        ) : (
          <Copy className="h-4 w-4 text-muted-foreground" />
        )}
      </Button>
    </div>
  )
}
