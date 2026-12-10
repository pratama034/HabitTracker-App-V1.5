import { ApiResponse, DailyQuote } from '../types/api';
import { delay } from '../utils/delay';

const QUOTES_API_URL = 'https://dummyjson.com/quotes/random';

/**
 * Mengambil kutipan harian dari External API publik menggunakan
 * konstruktor eksplisit `new Promise`, `resolve`, `reject`, dan chaining `.then()`.
 */
export function fetchQuoteWithPromise(): Promise<DailyQuote> {
  return new Promise<DailyQuote>((resolve, reject) => {
    fetch(QUOTES_API_URL)
      .then((response) => {
        if (response.ok) {
          return response.json();
        }
        reject('Gagal mengambil kutipan harian dari server');
        return null;
      })
      .then((data) => {
        if (!data) return;
        resolve({
          id: Number(data.id ?? 0),
          quote: String(data.quote ?? ''),
          author: String(data.author ?? 'Anonim'),
        });
      })
      .catch((err) => {
        reject(
          err instanceof Error
            ? err.message
            : 'Gagal terhubung ke server kutipan harian'
        );
      });
  });
}

/**
 * Custom async function menggunakan `async` / `await`, `delay(300)`,
 * dan `.then()` untuk memformat hasil menjadi `ApiResponse<DailyQuote>`.
 */
export async function getDailyMotivation(): Promise<ApiResponse<DailyQuote>> {
  try {
    await delay(300);

    const formattedResponse = await fetchQuoteWithPromise().then((quote) => ({
      success: true,
      data: quote,
      message: 'Kutipan fokus berhasil dimuat.',
    }));

    return formattedResponse;
  } catch (err) {
    const errorText =
      typeof err === 'string'
        ? err
        : err instanceof Error
          ? err.message
          : 'Gagal mengambil kutipan harian dari server';

    return {
      success: false,
      data: {
        id: 0,
        quote: '',
        author: '',
      },
      message: errorText,
    };
  }
}
