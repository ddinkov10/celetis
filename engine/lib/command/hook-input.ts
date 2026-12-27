const hookLimit = 16 * 1024 * 1024;
export async function hookInput(): Promise<string> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of Bun.stdin.stream()) {
    chunks.push(chunk);
    size += chunk.byteLength;
    if (size > hookLimit) break;
  }
  return Buffer.concat(chunks).toString('utf8');
}
