/**
 * CodeMirror 6 integration service.
 * Bundled via npm — no CDN, works offline.
 */
import { EditorView, lineNumbers, highlightSpecialChars, drawSelection, highlightActiveLine, keymap } from '@codemirror/view'
import { EditorState } from '@codemirror/state'
import { foldGutter, syntaxHighlighting, defaultHighlightStyle, HighlightStyle, bracketMatching, foldKeymap } from '@codemirror/language'
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { highlightSelectionMatches, searchKeymap } from '@codemirror/search'
import { json as jsonLang } from '@codemirror/lang-json'
import { tags } from '@lezer/highlight'

export const appTheme = EditorView.theme({
  '&': {
    backgroundColor: 'var(--color-background-secondary)',
    color: 'var(--color-text-primary)',
    fontFamily: 'var(--font-mono)',
    borderRadius: 'var(--border-radius-md)',
  },
  '.cm-content': {
    caretColor: 'var(--color-text-primary)',
    fontFamily: 'var(--font-mono)',
    padding: '4px 0',
  },
  '.cm-cursor': { borderLeftColor: 'var(--color-text-primary)' },
  '.cm-activeLine': { backgroundColor: 'transparent' },
  '.cm-gutters': {
    backgroundColor: 'var(--color-background-secondary)',
    color: 'var(--color-text-tertiary)',
    border: 'none',
    borderRight: '0.5px solid var(--color-border-tertiary)',
  },
  '.cm-activeLineGutter': { backgroundColor: 'transparent' },
  '.cm-lineNumbers .cm-gutterElement': {
    fontSize: '10px',
    padding: '0 6px 0 4px',
    minWidth: '2.5em',
    color: 'var(--color-text-tertiary)',
  },
  '.cm-foldGutter .cm-gutterElement': {
    fontSize: '10px',
    padding: '0 2px',
    color: 'var(--color-text-tertiary)',
  },
  '.cm-selectionBackground': {
    backgroundColor: 'var(--color-background-info) !important',
    opacity: '.35',
  },
  '&.cm-focused .cm-selectionBackground': {
    backgroundColor: 'var(--color-background-info) !important',
    opacity: '.35',
  },
  '.cm-matchingBracket': {
    backgroundColor: 'var(--color-background-info)',
    opacity: '.3',
    outline: '1px solid var(--color-border-secondary)',
  },
  '.cm-searchMatch': {
    backgroundColor: 'rgba(255,210,0,0.25)',
    outline: '1px solid rgba(255,210,0,0.5)',
  },
  '.cm-foldPlaceholder': {
    backgroundColor: 'var(--color-background-secondary)',
    border: '0.5px solid var(--color-border-secondary)',
    color: 'var(--color-text-tertiary)',
    borderRadius: 'var(--border-radius-md)',
    padding: '0 4px',
    margin: '0 2px',
  },
  '.cm-scroller': {
    overflow: 'auto',
    scrollbarWidth: 'thin',
    scrollbarColor: 'var(--color-border-secondary) var(--color-background-secondary)',
  },
  '.cm-scroller::-webkit-scrollbar': { width: '8px', height: '8px' },
  '.cm-scroller::-webkit-scrollbar-track': { background: 'var(--color-background-secondary)' },
  '.cm-scroller::-webkit-scrollbar-thumb': {
    background: 'var(--color-border-secondary)',
    borderRadius: '4px',
  },
  '.cm-scroller::-webkit-scrollbar-thumb:hover': { background: 'var(--color-border-primary)' },
})

export const minimalSetup = [
  lineNumbers(),
  highlightSpecialChars(),
  history(),
  foldGutter(),
  drawSelection(),
  syntaxHighlighting(
    HighlightStyle.define([
      { tag: tags.propertyName, color: '#e06c75' },
      { tag: tags.string, color: '#98c379' },
    ])
  ),
  syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
  bracketMatching(),
  highlightActiveLine(),
  highlightSelectionMatches(),
  keymap.of([...defaultKeymap, ...searchKeymap, ...historyKeymap, ...foldKeymap]),
]

/** Create a read-only CodeMirror 6 editor instance */
export function createCMEditor(container: HTMLElement, jsonStr: string): EditorView {
  const extensions = [
    appTheme,
    minimalSetup,
    jsonLang(),
    EditorView.editable.of(false),
    EditorState.readOnly.of(true),
    EditorView.lineWrapping,
  ]
  return new EditorView({ doc: jsonStr, extensions, parent: container })
}

/** Update the document of an existing CM editor via a single transaction */
export function updateCMEditor(view: EditorView, nextDoc: string): void {
  const cur = view.state.doc.toString()
  if (cur === nextDoc) return
  view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: nextDoc } })
}
