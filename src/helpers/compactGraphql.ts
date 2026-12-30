/**
 * The same query in half the bytes: no indentation, short fragment names.
 *
 * Every request carries its whole query, and Lens takes neither a stored query
 * nor a compressed body. The post page sent 20 KB up a phone's line before its
 * first answer, which on a new connection is one more round trip. Fragment
 * names mean something only inside the text, so the answer is the same (a test
 * reads every document of the app back from its short form).
 */
export const compactGraphql = (text: string): string => {
  const names = new Map<string, string>();
  const shorten = (name: string): string => {
    const known = names.get(name);

    if (known) {
      return known;
    }

    const short = `f${names.size.toString(36)}`;
    names.set(name, short);
    return short;
  };

  return text
    .replace(
      /(\bfragment |\.\.\.)(?!on\b)(\w+)/g,
      (_match, lead: string, name: string) => lead + shorten(name)
    )
    .replace(/\s+/g, " ")
    .replace(/ ?([{}()[\]:!=|,&@]|\.\.\.) ?/g, "$1")
    .trim();
};
