import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Input } from './Input'

describe('Input', () => {
  it('is reachable by its label (label and input are linked)', async () => {
    const user = userEvent.setup()
    render(<Input label="Product name" />)

    // getByLabelText only succeeds if <label htmlFor> matches the input's id.
    const input = screen.getByLabelText('Product name')
    await user.type(input, 'Teh Tarik')

    expect(input).toHaveValue('Teh Tarik')
  })

  it('shows the error and marks the field invalid for assistive technology', () => {
    render(<Input label="SKU" error="SKU is already in use." />)
    const input = screen.getByLabelText('SKU')

    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('SKU is already in use.')
  })

  it('shows the hint when there is no error', () => {
    render(<Input label="Barcode" hint="Optional" />)
    expect(screen.getByLabelText('Barcode')).toHaveAccessibleDescription('Optional')
  })
})
