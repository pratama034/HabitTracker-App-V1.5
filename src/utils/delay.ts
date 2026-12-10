/**
 * Custom helper berbasis Promise untuk memberi jeda asinkron (milidetik).
 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
