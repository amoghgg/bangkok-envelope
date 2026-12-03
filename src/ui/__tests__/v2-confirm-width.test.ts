// Ruling V2 (3 Dec): when the front width must be confirmed, the panel asks "Is the road still N m wide?"
// with Yes and Change, and the headline asks for it instead of a result or "Computing".
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ConfirmWidth } from '../ConfirmWidth'
import { headlineFor } from '../deadEnds'

describe('V2: confirm the front width', () => {
  it('asks the question with the number and two answers', () => {
    const html = renderToStaticMarkup(createElement(ConfirmWidth, { width: 12, side: 'the south side', onYes: () => {}, onChange: () => {} }))
    expect(html).toMatch(/Is the road along the south side still 12\.0 m wide\?/)
    expect(html).toMatch(/>Yes</)
    expect(html).toMatch(/>Change</)
  })
  it('the headline asks for the width, not a result and not "Computing"', () => {
    const h = headlineFor({ ready: true, site: null, err: null, computing: true, step: 'X', confirmWidth: 12 })
    expect(h).toMatch(/Confirm the road width/)
    expect(h).not.toMatch(/Computing/)
  })
})
