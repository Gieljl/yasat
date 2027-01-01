/** A name that fits in an avatar: whole up to six letters, and "Jan de Vries" as "Jan V". */
export function shortName(name: string): string {
  const words = name.trim().split(/\s+/);
  const letters = (word: string, count: number) => [...word].slice(0, count).join("");
  if (words.length > 1) {
    return `${letters(words[0], 4)} ${letters(words[words.length - 1], 1).toUpperCase()}`;
  }
  return [...words[0]].length <= 6 ? words[0] : letters(words[0], 5);
}
