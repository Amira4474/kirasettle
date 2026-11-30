import { describe, expect, it } from 'vitest'
import { buildSubdomainUrl, getAppContext, isValidTenantSlug } from './appContext'

describe('getAppContext', () => {
  // it.each runs the same test for every row: a compact way to cover many inputs.
  it.each([
    ['localhost', { kind: 'landing' }],
    ['www.localhost', { kind: 'landing' }],
    ['admin.localhost', { kind: 'platform' }],
    ['ADMIN.LOCALHOST', { kind: 'platform' }],
    ['acme.localhost', { kind: 'tenant', tenantSlug: 'acme' }],
    ['acme-mart-2.localhost', { kind: 'tenant', tenantSlug: 'acme-mart-2' }],
  ])('maps %s to the right context', (hostname, expected) => {
    expect(getAppContext(hostname, 'localhost')).toEqual(expected)
  })

  it.each([
    'example.com', // a different domain
    'notlocalhost', // ends with the text but isn't a subdomain
    'api.localhost', // reserved
    'shop.acme.localhost', // nested subdomain
    '-acme.localhost', // starts with a hyphen
    'acme_mart.localhost', // underscore not allowed
  ])('treats %s as unknown', (hostname) => {
    expect(getAppContext(hostname, 'localhost')).toEqual({ kind: 'unknown', hostname })
  })

  it('works with a production domain', () => {
    expect(getAppContext('acme.kirasettle.app', 'kirasettle.app')).toEqual({ kind: 'tenant', tenantSlug: 'acme' })
    expect(getAppContext('admin.kirasettle.app', 'kirasettle.app')).toEqual({ kind: 'platform' })
  })
})

describe('isValidTenantSlug', () => {
  it('accepts DNS-safe names and rejects reserved or malformed ones', () => {
    expect(isValidTenantSlug('acme')).toBe(true)
    expect(isValidTenantSlug('a')).toBe(true)
    expect(isValidTenantSlug('admin')).toBe(false)
    expect(isValidTenantSlug('acme-')).toBe(false)
    expect(isValidTenantSlug('Acme')).toBe(false)
    expect(isValidTenantSlug('a'.repeat(50))).toBe(true)
    expect(isValidTenantSlug('a'.repeat(51))).toBe(false) // same 50-char limit as the backend
  })
})

describe('buildSubdomainUrl', () => {
  it('keeps the protocol and includes the port only when there is one', () => {
    expect(buildSubdomainUrl('admin', 'localhost', { protocol: 'http:', port: '' })).toBe('http://admin.localhost/')
    expect(buildSubdomainUrl('acme', 'localhost', { protocol: 'http:', port: '8080' })).toBe(
      'http://acme.localhost:8080/',
    )
  })
})
