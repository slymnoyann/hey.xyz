const trimify = (value: string): string =>
  value?.replace(/^[^\S\n]+/, "").replace(/[^\S\n]+$/, "") ?? "";

export default trimify;
