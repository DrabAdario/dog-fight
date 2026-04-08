export function getDogApiBase(): string {
  return import.meta.env.DEV ? '/dog-api' : 'https://dog.ceo'
}

export interface RandomImageResponse {
  message: string
  status: string
}

export async function fetchRandomDogImage(): Promise<string> {
  const base = getDogApiBase()
  const res = await fetch(`${base}/api/breeds/image/random`)
  if (!res.ok) {
    throw new Error(`Dog API returned ${res.status}`)
  }
  const data: RandomImageResponse = await res.json()
  if (data.status !== 'success' || !data.message) {
    throw new Error('Unexpected Dog API response')
  }
  return data.message
}

export function parseBreedFromUrl(imageUrl: string): string {
  try {
    const u = new URL(imageUrl)
    const parts = u.pathname.split('/').filter(Boolean)
    const breedsIndex = parts.indexOf('breeds')
    if (breedsIndex >= 0 && parts[breedsIndex + 1]) {
      const breed = parts[breedsIndex + 1]
      return breed
        .split('-')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ')
    }
  } catch {
    /* ignore */
  }
  return 'Mystery Dog'
}
