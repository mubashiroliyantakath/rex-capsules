import { useState } from 'react'
import { AGENT_PROMPT, INSTALL_COMMAND } from '../lib/install'

function useCopyFeedback() {
  const [copied, setCopied] = useState(false)

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
      return true
    } catch {
      setCopied(false)
      return false
    }
  }

  return { copied, copy }
}

/** CLI install row — copies `npx shadcn@latest add @capsules/capsules`. */
export function InstallCommand({
  className = '',
  block = false,
}: {
  className?: string
  block?: boolean
}) {
  const { copied, copy } = useCopyFeedback()

  return (
    <button
      type="button"
      className={`install-cmd${block ? ' install-cmd--block' : ''} ${className}`.trim()}
      onClick={() => void copy(INSTALL_COMMAND)}
      aria-label="Copy install command"
    >
      <span className="install-cmd__text">{INSTALL_COMMAND}</span>
      <span className="install-cmd__action">{copied ? 'Copied' : 'Copy'}</span>
    </button>
  )
}

/** Agent path — copies a ready-to-paste install prompt. */
export function AgentPromptButton({
  className = '',
  block = false,
}: {
  className?: string
  block?: boolean
}) {
  const { copied, copy } = useCopyFeedback()

  return (
    <button
      type="button"
      className={`install-cmd install-cmd--agent${block ? ' install-cmd--block' : ''} ${className}`.trim()}
      onClick={() => void copy(AGENT_PROMPT)}
      aria-label="Copy agent install prompt"
    >
      <span className="install-cmd__action">
        {copied ? 'Copied' : 'Copy prompt'}
      </span>
    </button>
  )
}

/** CLI + agent install actions stacked. */
export function InstallActions({
  className = '',
  block = false,
}: {
  className?: string
  block?: boolean
}) {
  return (
    <div className={`install-actions${block ? ' install-actions--block' : ''} ${className}`.trim()}>
      <InstallCommand block={block} />
      <p className="install-actions__or">or let your agent do it</p>
      <AgentPromptButton block={block} />
    </div>
  )
}
