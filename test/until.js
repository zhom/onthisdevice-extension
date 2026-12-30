/** @template T @param {() => Promise<T | null | undefined | false>} read @returns {Promise<T>} */
export async function until(read, timeout = 15_000) {
  for (const end = Date.now() + timeout; Date.now() < end; ) {
    const value = await read();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("No answer in time");
}
