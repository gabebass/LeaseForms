type Piece = { text: string; changed: boolean };

export function compare(oldText: string, newText: string) {
  const tokenize = (text: string) => text.match(/\s+|[\p{L}\p{N}]+|[^\s]/gu) ?? [];
  const a = tokenize(oldText), b = tokenize(newText);
  if (a.length * b.length > 4_000_000) {
    return { previous: [{ text: oldText, changed: true }], current: [{ text: newText, changed: true }] };
  }
  const grid = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      grid[i][j] = a[i] === b[j] ? 1 + grid[i + 1][j + 1] : Math.max(grid[i + 1][j], grid[i][j + 1]);
    }
  }
  const previous: Piece[] = [], current: Piece[] = [];
  function add(side: Piece[], text: string, changed: boolean) {
    const last = side.at(-1);
    if (last?.changed === changed) last.text += text;
    else side.push({ text, changed });
  }
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      add(previous, a[i++], false); add(current, b[j++], false);
    } else if (i < a.length && (j === b.length || grid[i + 1][j] >= grid[i][j + 1])) {
      add(previous, a[i++], true);
    } else {
      add(current, b[j++], true);
    }
  }
  return { previous, current };
}
