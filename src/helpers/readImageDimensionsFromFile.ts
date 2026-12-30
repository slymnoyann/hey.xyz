export const readImageDimensionsFromFile = async (
  file: File
): Promise<{ height?: number; width?: number }> => {
  if (!file.type.startsWith("image/")) {
    return {};
  }

  if (typeof createImageBitmap !== "function") {
    return {};
  }

  try {
    const bitmap = await createImageBitmap(file);

    const dimensions = {
      height: bitmap.height,
      width: bitmap.width
    };

    bitmap.close();

    return dimensions;
  } catch {
    return {};
  }
};
