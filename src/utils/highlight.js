const PATTERNS = [
  { re: /cancell?ation\s+polic(?:y|ies)/gi, label: 'Cancellation policy' },
  { re: /\d+%\s+(?:deposit|of\s+cancelled?\s+revenue)[^.;,]*/gi, label: 'Financial term' },
  { re: /(?:check-?in|check-?out)[^.;,]*/gi, label: 'Stay policy' },
  { re: /force\s+majeure[^.;,]*/gi, label: 'Force majeure' },
  { re: /(?:VAT|city\s+tax|sales\s+tax)[^.;,]*/gi, label: 'Tax clause' },
  { re: /rooming\s+list[^.;,]*/gi, label: 'Rooming list' },
  { re: /payment\s+(?:deposit|schedule|terms?)[^.;,]*/gi, label: 'Payment term' },
  { re: /€[\d,]+(?:\.\d+)?/g, label: 'Amount (EUR)' },
  { re: /\$[\d,]+(?:\.\d+)?/g, label: 'Amount (USD)' },
  { re: /\d{4}-\d{2}-\d{2}/g, label: 'Date' },
  { re: /no.show[^.;,]*/gi, label: 'No-show policy' },
  { re: /early\s+departure[^.;,]*/gi, label: 'Early departure' },
  { re: /(?:option|offer)\s+(?:valid|expires?)[^.;,]*/gi, label: 'Offer validity' },
  { re: /(?:bed\s+and\s+breakfast|half\s+board|all\s+inclusive)/gi, label: 'Board basis' },
]

export function highlightClauses(text) {
  if (!text) return ''
  if (typeof text !== 'string') return String(text) 
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br/>')

  let result = escaped
  const seen = new Set()

  for (const { re, label } of PATTERNS) {
    result = result.replace(re, (match) => {
      const key = match.toLowerCase().trim()
      if (seen.has(key)) return match
      seen.add(key)
      return `<span class="clause-hl" title="${label}">${match}</span>`
    })
  }
  return result
}
