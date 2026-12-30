export const MULTICALL_AUTHOR_SOCIAL_PAYMENT_CHUNK = 300;

export const MULTICALL_PARALLEL_WAVE_SIZE = 2;

const sliceIntoChunks = <T>(items: T[], chunkSize: number): T[][] => {
  if (items.length === 0 || chunkSize <= 0) {
    return [];
  }

  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += chunkSize) {
    chunks.push(items.slice(index, index + chunkSize));
  }
  return chunks;
};

export const runChunkedTasksInParallelWaves = async <T, R>(
  items: T[],
  chunkSize: number,
  waveSize: number,
  runChunk: (chunk: T[]) => Promise<R[]>
): Promise<R[]> => {
  const chunks = sliceIntoChunks(items, chunkSize);
  if (chunks.length === 0) {
    return [];
  }

  const resolvedWaveSize = Math.max(1, waveSize);
  const results: R[] = [];

  for (
    let waveStart = 0;
    waveStart < chunks.length;
    waveStart += resolvedWaveSize
  ) {
    const wave = chunks.slice(waveStart, waveStart + resolvedWaveSize);
    const waveResults = await Promise.all(wave.map((chunk) => runChunk(chunk)));

    for (const chunkResults of waveResults) {
      results.push(...chunkResults);
    }
  }

  return results;
};

export const forEachChunkInParallelWaves = async <T>(
  items: T[],
  chunkSize: number,
  waveSize: number,
  runChunk: (chunk: T[]) => Promise<void>
): Promise<void> => {
  const chunks = sliceIntoChunks(items, chunkSize);
  if (chunks.length === 0) {
    return;
  }

  const resolvedWaveSize = Math.max(1, waveSize);

  for (
    let waveStart = 0;
    waveStart < chunks.length;
    waveStart += resolvedWaveSize
  ) {
    const wave = chunks.slice(waveStart, waveStart + resolvedWaveSize);
    await Promise.all(wave.map((chunk) => runChunk(chunk)));
  }
};
