import 'highlight.js/styles/github.css'
import hljs from 'highlight.js/lib/core'
import bash from 'highlight.js/lib/languages/bash'
import css from 'highlight.js/lib/languages/css'
import java from 'highlight.js/lib/languages/java'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import kotlin from 'highlight.js/lib/languages/kotlin'
import python from 'highlight.js/lib/languages/python'
import sql from 'highlight.js/lib/languages/sql'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'
import yaml from 'highlight.js/lib/languages/yaml'
import Markdown, { type Components, type Options } from 'react-markdown'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'

// highlight.js core + only the languages we write cards in. The full set (what rehype-highlight
// bundles) adds ~450 kB. Add a language here when needed; unknown ones fall back to auto-detect.
const LANGUAGES = { bash, css, java, javascript, json, kotlin, python, sql, typescript, xml, yaml }
for (const [name, grammar] of Object.entries(LANGUAGES)) hljs.registerLanguage(name, grammar)

function highlight(code: string, lang: string | undefined): string {
  if (lang && hljs.getLanguage(lang)) return hljs.highlight(code, { language: lang, ignoreIllegals: true }).value
  return hljs.highlightAuto(code).value
}

// remark-breaks: a single newline is a line break, like people type in a textarea.
// Raw HTML in card text is NOT rendered (no rehype-raw), so cards cannot inject markup.
const remarkPlugins: Options['remarkPlugins'] = [remarkGfm, remarkBreaks]

const components: Components = {
  a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
  code({ node: _node, className, children, ...props }) {
    const text = String(children ?? '')
    const lang = /language-([\w+-]+)/.exec(className ?? '')?.[1]
    // Inline code has no language class and no newline; leave it alone
    if (!lang && !text.includes('\n')) return <code {...props}>{children}</code>
    // hljs escapes the source, so its HTML output is safe to inject
    return (
      <code {...props} className={`hljs ${className ?? ''}`} dangerouslySetInnerHTML={{ __html: highlight(text.replace(/\n$/, ''), lang) }} />
    )
  },
}

export function CardMarkdown({ text, className = '' }: { text: string; className?: string }) {
  return (
    <div className={`card-md ${className}`}>
      <Markdown remarkPlugins={remarkPlugins} components={components}>
        {text}
      </Markdown>
    </div>
  )
}
